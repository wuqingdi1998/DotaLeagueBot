from types import SimpleNamespace

import pytest

from services.secret_santa import Addresses, PARTICIPANTS, draw_cycle


def test_draw_is_single_cycle():
    roster = (*PARTICIPANTS, 42)
    for _ in range(50):
        pairs = draw_cycle(roster)
        assert set(pairs) == set(pairs.values()) == set(roster)
        current = roster[0]
        visited = set()
        while current not in visited:
            visited.add(current)
            current = pairs[current]
        assert current == roster[0]
        assert visited == set(roster)


def test_duplicate_roster_rejected():
    with pytest.raises(ValueError):
        draw_cycle([1, 1])


def test_optional_addresses():
    message = Addresses(steam="https://steamcommunity.com/id/example").message()
    assert "https://steamcommunity.com/id/example" in message
    assert message.count("Не указан") == 3


@pytest.fixture
def cog_module(monkeypatch):
    for setting in ("POSTGRES_USER", "POSTGRES_PASSWORD", "POSTGRES_DB"):
        monkeypatch.setenv(setting, "test")
    from cogs import secret_santa
    return secret_santa


def test_access_is_limited_to_owner_and_roster(cog_module):
    from services.secret_santa import GUILD_ID
    guild = SimpleNamespace(id=GUILD_ID, owner_id=42)
    owner = SimpleNamespace(guild=guild, user=SimpleNamespace(id=42))
    member = SimpleNamespace(guild=guild, user=SimpleNamespace(id=PARTICIPANTS[0]))
    outsider = SimpleNamespace(guild=guild, user=SimpleNamespace(id=99))
    assert cog_module.SecretSanta.allowed(owner, admin=True)
    assert cog_module.SecretSanta.allowed(owner)
    assert cog_module.SecretSanta.allowed(member)
    assert not cog_module.SecretSanta.allowed(member, admin=True)
    assert not cog_module.SecretSanta.allowed(outsider)


def test_modal_is_private_and_optional_fields_are_prefilled(cog_module):
    addresses = Addresses(steam="https://steamcommunity.com/id/example")
    modal = cog_module.SantaAddressModal(None, addresses)
    components = modal.to_dict()["components"]
    assert len(components) == 5
    assert components[0]["type"] == 10
    assert all(not label["component"]["required"] for label in components[1:])
    assert components[-1]["component"]["value"] == addresses.steam


def test_draw_message_contains_private_address_instructions(cog_module):
    recipient = SimpleNamespace(id=123, display_name="Стас (Fayde) 1/2")
    message = cog_module.draw_message(recipient)
    assert "Ты стал тайным Сантой для **Стас (Fayde) 1/2**" in message
    assert "https://discord.com/users/123" in message
    assert "/santa_adress" in message
    assert all(link in message for link in cog_module.INSTRUCTIONS)
