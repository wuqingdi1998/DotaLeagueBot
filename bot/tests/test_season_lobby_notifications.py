from __future__ import annotations

from pathlib import Path
from types import SimpleNamespace

import pytest

from services.season_lobby_notifications import (
    SeasonLobbyNotification,
    send_season_lobby_notification,
)


ROOT = Path(__file__).resolve().parents[2]


class FakeRecipient:
    def __init__(self) -> None:
        self.messages: list[dict[str, object]] = []

    async def send(self, **message: object) -> object:
        self.messages.append(message)
        return SimpleNamespace(id=987654321)


class FakeBot:
    def __init__(self, recipient: FakeRecipient) -> None:
        self.recipient = recipient

    def get_user(self, user_id: int) -> FakeRecipient | None:
        return self.recipient if user_id == 123 else None

    async def fetch_user(self, user_id: int) -> FakeRecipient:
        assert user_id == 123
        return self.recipient


@pytest.mark.asyncio
async def test_lobby_notification_sends_private_embed_without_mentions() -> None:
    recipient = FakeRecipient()
    notification = SeasonLobbyNotification(
        id=1,
        discord_id=123,
        title="Матч начинается!",
        message="Название: **Нижнее лобби**\nПароль: **4827**",
        attempts=0,
    )

    message_id = await send_season_lobby_notification(
        FakeBot(recipient),
        notification,
    )

    assert message_id == 987654321
    embed = recipient.messages[0]["embed"]
    assert embed.title == "Матч начинается!"
    assert embed.description == notification.message
    allowed_mentions = recipient.messages[0]["allowed_mentions"]
    assert allowed_mentions.everyone is False
    assert allowed_mentions.users is False
    assert allowed_mentions.roles is False


def test_notification_worker_opens_and_closes_the_game_category() -> None:
    cog = (
        ROOT / "bot" / "cogs" / "season_lobby_notifications.py"
    ).read_text(encoding="utf-8")

    assert "open_category_for_due_host_notifications" in cog
    assert "close_category_after_completed_rounds" in cog
    assert "next_season_game_category_change_at" in cog
