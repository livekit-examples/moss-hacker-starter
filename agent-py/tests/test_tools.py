"""Unit tests for the agent's credentials check and order tools.

Unlike the LLM-judged evals in `test_agent.py`, these are deterministic. They
call the tool methods directly, with no credentials and no network access.
"""

import pytest
from livekit.agents import ToolError

from agent import Assistant


@pytest.fixture
def assistant(monkeypatch) -> Assistant:
    """An `Assistant` with placeholder credentials. Its LLM is never called."""
    monkeypatch.setenv("MOSS_PROJECT_ID", "placeholder")
    monkeypatch.setenv("MOSS_PROJECT_KEY", "placeholder")
    return Assistant()


@pytest.mark.parametrize("name", ["MOSS_PROJECT_ID", "MOSS_PROJECT_KEY"])
@pytest.mark.parametrize("blank", [True, False])
def test_assistant_requires_moss_credentials(monkeypatch, name, blank) -> None:
    monkeypatch.setenv("MOSS_PROJECT_ID", "placeholder")
    monkeypatch.setenv("MOSS_PROJECT_KEY", "placeholder")
    if blank:
        monkeypatch.setenv(name, "")
    else:
        monkeypatch.delenv(name)

    with pytest.raises(RuntimeError, match="MOSS_PROJECT_ID and MOSS_PROJECT_KEY"):
        Assistant()


async def test_update_order_returns_the_whole_order(assistant) -> None:
    await assistant.update_order(None, "latte", 2)
    result = await assistant.update_order(None, "croissant", 1)

    assert result == "2 latte, 1 croissant. Total: 14 dollars."


async def test_update_order_replaces_the_quantity(assistant) -> None:
    await assistant.update_order(None, "latte", 2)
    result = await assistant.update_order(None, "latte", 1)

    assert result == "1 latte. Total: 5 dollars."


async def test_update_order_removes_an_item_at_zero(assistant) -> None:
    await assistant.update_order(None, "latte", 2)
    result = await assistant.update_order(None, "latte", 0)

    assert result == "The order is empty."


async def test_update_order_ignores_case(assistant) -> None:
    result = await assistant.update_order(None, "Cold Brew", 1)

    assert result == "1 cold brew. Total: 4 dollars."


async def test_update_order_rejects_an_item_off_the_menu(assistant) -> None:
    with pytest.raises(ToolError, match="not on the menu"):
        await assistant.update_order(None, "pizza", 1)


async def test_update_order_rejects_a_negative_quantity(assistant) -> None:
    with pytest.raises(ToolError, match="negative"):
        await assistant.update_order(None, "latte", -1)


async def test_place_order_confirms_and_starts_a_new_order(assistant) -> None:
    await assistant.update_order(None, "tea", 3)
    result = await assistant.place_order(None)

    assert result == "Order placed: 3 tea. Total: 9 dollars."
    with pytest.raises(ToolError, match="empty"):
        await assistant.place_order(None)


async def test_place_order_rejects_an_empty_order(assistant) -> None:
    with pytest.raises(ToolError, match="empty"):
        await assistant.place_order(None)
