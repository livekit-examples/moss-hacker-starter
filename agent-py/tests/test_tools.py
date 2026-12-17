"""Unit tests for the agent's credentials check and order tools.

Unlike the LLM-judged evals in `test_agent.py`, these are deterministic. They
call the tool methods directly, with no credentials and no network access.
"""

import json
from unittest.mock import AsyncMock, Mock

import pytest
from livekit import rtc
from livekit.agents import ToolError

import agent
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


async def test_check_out_returns_the_order_number(assistant) -> None:
    await assistant.update_order(None, "tea", 3)
    result = await assistant.check_out(None)

    number = assistant._order_number
    assert result == (
        f"Waiting for payment. Order number {number}: 3 tea. Total: 9 dollars."
    )


async def test_check_out_rejects_an_empty_order(assistant) -> None:
    with pytest.raises(ToolError, match="empty"):
        await assistant.check_out(None)


async def test_search_shop_info_returns_the_matching_documents(assistant) -> None:
    moss = Mock(load_index=AsyncMock(), query=AsyncMock())
    moss.query.return_value.docs = [Mock(text="Contains milk."), Mock(text="Whole.")]
    assistant._moss = moss
    await assistant.on_enter()

    result = await assistant.search_shop_info(None, "Does the latte have milk?")

    assert result == "Contains milk.\nWhole."
    moss.load_index.assert_awaited_once_with(agent.SHOP_INFO_INDEX)


async def test_web_page_shows_the_order(assistant, monkeypatch) -> None:
    job = Mock()
    job.room.local_participant.set_attributes = AsyncMock()
    monkeypatch.setattr(agent, "get_job_context", lambda **_: job)

    def shown_order() -> dict:
        (attributes,) = job.room.local_participant.set_attributes.call_args.args
        return json.loads(attributes["order"])

    await assistant.update_order(None, "latte", 2)
    assert shown_order() == {
        "items": [{"name": "latte", "quantity": 2, "price": 5}],
        "total": 10,
        "number": assistant._order_number,
        "status": "open",
    }

    await assistant.check_out(None)
    assert shown_order()["status"] == "checkout"

    # Changing the order after checkout reopens it
    await assistant.update_order(None, "latte", 1)
    assert shown_order()["status"] == "open"


async def test_paying_says_goodbye_and_ends_the_call(assistant, monkeypatch) -> None:
    session = Mock(interrupt=AsyncMock())
    monkeypatch.setattr(Assistant, "session", session)
    await assistant.update_order(None, "latte", 1)

    # The order has to be checked out first
    with pytest.raises(rtc.RpcError, match="no order waiting"):
        await assistant.pay_order(None)
    session.shutdown.assert_not_called()

    await assistant.check_out(None)
    assert json.loads(await assistant.pay_order(None)) == {"status": "placed"}
    session.say.assert_called_once()
    session.shutdown.assert_called_once()

    # A second tap does nothing
    with pytest.raises(rtc.RpcError, match="no order waiting"):
        await assistant.pay_order(None)
    session.shutdown.assert_called_once()
