from __future__ import annotations

import asyncio

import discord
from discord import app_commands, ui
from discord.ext import commands

from database.core import async_session
from services.secret_santa import (
    ADDRESS_LIMIT, CHANNEL_ID, GUILD_ID, INSTRUCTIONS, PARTICIPANTS,
    Addresses, get_or_create_draw, load_assignments, mark_announced, save_addresses,
)

NO_MENTIONS = discord.AllowedMentions.none()


def draw_message(recipient: discord.Member) -> str:
    name = discord.utils.escape_markdown(recipient.display_name)
    return (
        "🎅 **Тайный Санта 2026**\n\n"
        f"Ты стал тайным Сантой для **{name}**.\n\n"
        f"👤 [Профиль получателя](https://discord.com/users/{recipient.id})\n\n"
        f"📖 [Инструкция – часть 1]({INSTRUCTIONS[0]}) · [Часть 2]({INSTRUCTIONS[1]})\n\n"
        "Если ваша цель внесет свои адреса, они будут отправлены вам серверным ботом.\n\n"
        "📦 Чтобы помочь Тайному Санте, который дарит подарок вам, "
        f"воспользуйтесь командой `/santa_adress` в канале <#{CHANNEL_ID}>. "
        "Открывшееся окно и введённые данные будут скрыты от остальных участников."
    )


def address_input(label: str, value: str, description: str | None = None) -> ui.Label:
    return ui.Label(
        text=label, description=description,
        component=ui.TextInput(
            default=value or None, required=False, max_length=ADDRESS_LIMIT,
            style=discord.TextStyle.paragraph,
        ),
    )


class SantaAddressModal(ui.Modal, title="Адреса для Тайного Санты"):
    def __init__(self, cog: SecretSanta, addresses: Addresses):
        super().__init__()
        self.cog = cog
        self.add_item(ui.TextDisplay("Введите адреса, по которым вам можно доставить подарок"))
        self.fields = (
            address_input("Wildberries", addresses.wildberries),
            address_input("Яндекс.Маркет", addresses.yandex_market),
            address_input("Альтернативный", addresses.alternative, "До адреса укажите площадку/маркетплейс"),
            address_input("Steam (ссылка на страницу)", addresses.steam),
        )
        for field in self.fields:
            self.add_item(field)

    async def on_submit(self, interaction: discord.Interaction) -> None:
        values = []
        for field in self.fields:
            component = field.component
            if isinstance(component, ui.TextInput):
                values.append(component.value.strip())
        await self.cog.update_addresses(interaction, Addresses(*values))


class SecretSanta(commands.Cog):
    def __init__(self, bot: commands.Bot):
        self.bot = bot
        self.lock = asyncio.Lock()

    @staticmethod
    def allowed(interaction: discord.Interaction, *, admin: bool = False) -> bool:
        guild = interaction.guild
        if guild is None or guild.id != GUILD_ID:
            return False
        return (
            interaction.user.id == guild.owner_id
            if admin else interaction.user.id in (*PARTICIPANTS, guild.owner_id)
        )

    @staticmethod
    async def deny(interaction: discord.Interaction) -> None:
        await interaction.response.send_message("Команда вам недоступна.", ephemeral=True)

    @app_commands.command(name="santa_roll", description="Провести жеребьёвку Тайного Санты")
    @app_commands.default_permissions(administrator=True)
    async def santa_roll(self, interaction: discord.Interaction) -> None:
        if not self.allowed(interaction, admin=True):
            await self.deny(interaction)
            return
        await interaction.response.defer(ephemeral=True)
        guild = interaction.guild
        assert guild is not None
        async with self.lock:
            participants = (*PARTICIPANTS, interaction.user.id)
            members = {}
            for participant_id in participants:
                try:
                    members[participant_id] = guild.get_member(participant_id) or await guild.fetch_member(participant_id)
                except discord.HTTPException:
                    await interaction.followup.send("Один из участников недоступен. Проверьте состав.", ephemeral=True)
                    return
            async with async_session.begin() as session:
                assignments = await get_or_create_draw(session, participants)

            failed = []
            sent = 0
            for assignment in assignments:
                if assignment.announcement_sent:
                    continue
                giver = members[assignment.giver_id]
                try:
                    await giver.send(draw_message(members[assignment.recipient_id]), allowed_mentions=NO_MENTIONS)
                except discord.HTTPException:
                    failed.append(giver.display_name)
                    continue
                async with async_session.begin() as session:
                    await mark_announced(session, giver.id)
                sent += 1
            reply = f"Жеребьёвка сохранена. Отправлено новых сообщений: {sent}."
            if failed:
                reply += "\nНе удалось доставить: " + ", ".join(failed) + ". Повторите команду для доставки."
            await interaction.followup.send(reply, ephemeral=True, allowed_mentions=NO_MENTIONS)

    @app_commands.command(name="santa_adress", description="Указать адреса доставки подарка")
    async def santa_adress(self, interaction: discord.Interaction) -> None:
        if not self.allowed(interaction) or interaction.channel_id != CHANNEL_ID:
            await self.deny(interaction)
            return
        async with async_session() as session:
            assignments = await load_assignments(session)
        own = next((item for item in assignments if item.giver_id == interaction.user.id), None)
        if own is None:
            await interaction.response.send_message("Жеребьёвка ещё не проведена.", ephemeral=True)
            return
        await interaction.response.send_modal(SantaAddressModal(self, own.addresses))

    async def update_addresses(self, interaction: discord.Interaction, addresses: Addresses) -> None:
        if not self.allowed(interaction) or interaction.channel_id != CHANNEL_ID:
            await self.deny(interaction)
            return
        await interaction.response.defer(ephemeral=True)
        async with self.lock:
            async with async_session.begin() as session:
                assignments = await load_assignments(session)
                santa = next((item for item in assignments if item.recipient_id == interaction.user.id), None)
                if santa is None:
                    await interaction.followup.send("Жеребьёвка ещё не проведена.", ephemeral=True)
                    return
                await save_addresses(session, interaction.user.id, addresses)
            try:
                recipient = await self.bot.fetch_user(santa.giver_id)
                await recipient.send(
                    f"📦 **Адреса доставки для {discord.utils.escape_markdown(interaction.user.display_name)}**\n\n{addresses.message()}",
                    allowed_mentions=NO_MENTIONS,
                )
            except discord.HTTPException:
                await interaction.followup.send(
                    "Адреса сохранены, но доставить их Санте пока не удалось. "
                    "Повторите команду позже и сохраните их ещё раз.", ephemeral=True,
                )
                return
            await interaction.followup.send("Адреса сохранены и отправлены вашему Тайному Санте.", ephemeral=True)

    @app_commands.command(name="santa_reveal", description="Раскрыть пары Тайного Санты")
    @app_commands.default_permissions(administrator=True)
    async def santa_reveal(self, interaction: discord.Interaction) -> None:
        if not self.allowed(interaction, admin=True):
            await self.deny(interaction)
            return
        await interaction.response.defer(ephemeral=True)
        async with self.lock:
            async with async_session() as session:
                assignments = await load_assignments(session)
            if not assignments:
                await interaction.followup.send("Жеребьёвка ещё не проведена.", ephemeral=True)
                return
            channel = self.bot.get_channel(CHANNEL_ID) or await self.bot.fetch_channel(CHANNEL_ID)
            if not isinstance(channel, discord.TextChannel):
                await interaction.followup.send("Канал Санта недоступен.", ephemeral=True)
                return
            pairs = "\n".join(f"<@{item.giver_id}> → <@{item.recipient_id}>" for item in assignments)
            await channel.send(f"🎁 **Итоги Тайного Санты 2026**\n\n{pairs}", allowed_mentions=NO_MENTIONS)
            await interaction.followup.send("Список пар опубликован.", ephemeral=True)


async def setup(bot: commands.Bot) -> None:
    await bot.add_cog(SecretSanta(bot))
