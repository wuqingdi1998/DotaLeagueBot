from __future__ import annotations

import random
from collections.abc import Sequence
from dataclasses import dataclass

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

CHANNEL_ID = 1585670377646989352
GUILD_ID = 328205360466755584
PARTICIPANTS = (
    633658516560674839, 656899242593484823, 271189900622168065,
    293102431196413953, 812035664131391489, 422790934632202256,
    483372983797284864, 556558172257517578, 541220099080716288,
)
INSTRUCTIONS = (
    f"https://discord.com/channels/{GUILD_ID}/{CHANNEL_ID}/1586105649593581699",
    f"https://discord.com/channels/{GUILD_ID}/{CHANNEL_ID}/1586105661832429653",
)
ADDRESS_LIMIT = 350


@dataclass(frozen=True)
class Addresses:
    wildberries: str = ""
    yandex_market: str = ""
    alternative: str = ""
    steam: str = ""

    def message(self) -> str:
        fields = (
            ("Wildberries", self.wildberries),
            ("Яндекс.Маркет", self.yandex_market),
            ("Альтернативный", self.alternative),
            ("Steam", self.steam),
        )
        return "\n\n".join(f"**{label}**\n{value or 'Не указан'}" for label, value in fields)


@dataclass(frozen=True)
class Assignment:
    giver_id: int
    recipient_id: int
    announcement_sent: bool
    addresses: Addresses


def draw_cycle(participants: Sequence[int]) -> dict[int, int]:
    if len(participants) < 2 or len(set(participants)) != len(participants):
        raise ValueError("Invalid Secret Santa roster")
    order = list(participants)
    random.SystemRandom().shuffle(order)
    return dict(zip(order, order[1:] + order[:1], strict=True))


async def load_assignments(session: AsyncSession) -> list[Assignment]:
    rows = (await session.execute(text("SELECT * FROM santa_2026_assignments"))).mappings()
    return [
        Assignment(
            row["giver_id"], row["recipient_id"], row["announcement_sent"],
            Addresses(row["wildberries"], row["yandex_market"], row["alternative"], row["steam"]),
        )
        for row in rows
    ]


async def get_or_create_draw(
    session: AsyncSession, participants: Sequence[int]
) -> list[Assignment]:
    await session.execute(text("LOCK TABLE santa_2026_assignments IN EXCLUSIVE MODE"))
    existing = await load_assignments(session)
    if existing:
        return existing
    await session.execute(
        text("INSERT INTO santa_2026_assignments (giver_id, recipient_id) VALUES (:giver, :recipient)"),
        [{"giver": giver, "recipient": recipient} for giver, recipient in draw_cycle(participants).items()],
    )
    return await load_assignments(session)


async def mark_announced(session: AsyncSession, giver_id: int) -> None:
    await session.execute(
        text("UPDATE santa_2026_assignments SET announcement_sent = true WHERE giver_id = :id"),
        {"id": giver_id},
    )


async def save_addresses(session: AsyncSession, participant_id: int, addresses: Addresses) -> None:
    await session.execute(
        text("""
            UPDATE santa_2026_assignments
            SET wildberries = :wildberries, yandex_market = :yandex_market,
                alternative = :alternative, steam = :steam
            WHERE giver_id = :id
        """),
        {"id": participant_id, **vars(addresses)},
    )
