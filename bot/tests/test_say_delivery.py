from types import SimpleNamespace
from unittest.mock import AsyncMock, Mock, patch

import discord
import pytest

from cogs.admin import Admin, ConfirmSendView


REPLY_MESSAGE_ID = 1234567890123456789


@pytest.mark.parametrize("body,has_embed,files,mentions", [
    ("hello", False, [], "@everyone"),
    ("x" * 4100, False, [("image.png", b"image")], "@everyone"),
    ("", False, [("image.png", b"image")], ""),
    ("text", True, [("image.png", b"image")], "@everyone"),
])
async def test_confirm_delivers_text_embed_and_attachments(body, has_embed, files, mentions):
    channel = SimpleNamespace(mention="#news")
    embed = discord.Embed(title="Title", description=body) if has_embed else None
    view = ConfirmSendView(channel, "Name", "https://example.com/a.png", mentions, body, embed, files)
    webhook = SimpleNamespace(send=AsyncMock(return_value=SimpleNamespace(id=123)))
    interaction = SimpleNamespace(
        response=SimpleNamespace(defer=AsyncMock()),
        followup=SimpleNamespace(send=AsyncMock()),
    )
    with patch("services.announcement_delivery.get_or_create_webhook", AsyncMock(return_value=webhook)):
        await view.confirm.callback(interaction)
    calls = webhook.send.call_args_list
    assert len(calls) == (3 if len(body) > 4000 else 1)
    assert calls[0].kwargs["allowed_mentions"].everyone
    assert all(len(call.kwargs.get("content") or "") <= 2000 for call in calls)
    assert calls[-1].kwargs["username"] == "Name"
    assert len(calls[-1].kwargs["files"]) == len(files)
    assert "123" in interaction.followup.send.call_args.args[0]


@pytest.mark.parametrize("body, title, part_count", [
    ("x" * 4100, None, 3),
    ("Текст", "Заголовок", 1),
    ("", None, 1),
])
async def test_say_previews_and_sends_a_native_reply(body, title, part_count):
    reference = discord.MessageReference(message_id=REPLY_MESSAGE_ID, channel_id=22)
    target = SimpleNamespace(id=REPLY_MESSAGE_ID, jump_url=reference.jump_url, is_system=lambda: False)
    partial_message = SimpleNamespace(to_reference=Mock(return_value=reference))
    channel = SimpleNamespace(
        mention="#news", fetch_message=AsyncMock(return_value=target),
        get_partial_message=Mock(return_value=partial_message),
        send=AsyncMock(return_value=SimpleNamespace(id=456)),
    )
    attachment = SimpleNamespace(filename="image.png", read=AsyncMock(return_value=b"image"))
    user_message = SimpleNamespace(content=body, attachments=[attachment], delete=AsyncMock())
    bot = SimpleNamespace(
        wait_for=AsyncMock(return_value=user_message), emojis=[],
        user=SimpleNamespace(display_avatar=SimpleNamespace(url="avatar")),
    )
    interaction = SimpleNamespace(
        response=SimpleNamespace(defer=AsyncMock(), send_message=AsyncMock()),
        followup=SimpleNamespace(send=AsyncMock()), user=SimpleNamespace(id=7),
    )

    await Admin.say.callback(
        Admin(bot), interaction, channel=channel, title=title, reply=str(REPLY_MESSAGE_ID),
        ping_everyone=True,
    )

    channel.fetch_message.assert_awaited_once_with(REPLY_MESSAGE_ID)
    channel.send.assert_not_awaited()
    preview_calls = interaction.followup.send.call_args_list
    assert target.jump_url in preview_calls[1].kwargs["content"]
    view = preview_calls[-1].kwargs["view"]
    assert view.reply_message_id == REPLY_MESSAGE_ID

    await view.confirm.callback(interaction)

    channel.get_partial_message.assert_called_once_with(REPLY_MESSAGE_ID)
    partial_message.to_reference.assert_called_once_with(fail_if_not_exists=True)
    calls = channel.send.call_args_list
    assert len(calls) == part_count
    assert calls[0].kwargs["reference"] is reference
    assert not calls[0].kwargs["mention_author"]
    assert bool(calls[0].kwargs["embed"]) == bool(title)
    assert calls[0].kwargs["content"].startswith("@everyone")
    assert calls[0].kwargs["allowed_mentions"].everyone
    assert all(call.kwargs["reference"] is None for call in calls[1:])
    assert all(not call.kwargs["allowed_mentions"].everyone for call in calls[1:])
    assert all(not call.kwargs["files"] for call in calls[:-1])
    assert calls[-1].kwargs["files"][0].filename == "image.png"
    assert "456" in interaction.followup.send.call_args.args[0]


@pytest.mark.parametrize("reply", ["", "abc", "0", str(2**64)])
async def test_say_rejects_malformed_reply_id_before_waiting_for_text(reply):
    channel = SimpleNamespace(fetch_message=AsyncMock())
    bot = SimpleNamespace(wait_for=AsyncMock())
    interaction = SimpleNamespace(response=SimpleNamespace(send_message=AsyncMock()))

    await Admin(bot)._say_impl(interaction, channel, reply=reply)

    channel.fetch_message.assert_not_awaited()
    bot.wait_for.assert_not_awaited()
    assert "ID сообщения" in interaction.response.send_message.call_args.args[0]


async def test_say_rejects_a_reply_target_missing_from_the_selected_channel():
    response = SimpleNamespace(status=404, reason="Not Found")
    channel = SimpleNamespace(
        mention="#news", fetch_message=AsyncMock(side_effect=discord.NotFound(response, "Unknown Message")),
    )
    bot = SimpleNamespace(wait_for=AsyncMock())
    interaction = SimpleNamespace(
        response=SimpleNamespace(defer=AsyncMock(), send_message=AsyncMock()),
        followup=SimpleNamespace(send=AsyncMock()),
    )

    await Admin(bot)._say_impl(interaction, channel, reply=str(REPLY_MESSAGE_ID))

    bot.wait_for.assert_not_awaited()
    assert "В канале #news нет сообщения" in interaction.followup.send.call_args.args[0]
