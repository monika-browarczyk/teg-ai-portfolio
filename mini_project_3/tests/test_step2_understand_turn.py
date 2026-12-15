from unittest.mock import Mock

import pytest
from langchain_core.messages import AIMessage, HumanMessage, SystemMessage

from helpers.workflow import DiscountRequest, Turn
from mini_project_3.src.step2_understand_turn import understand_turn, update_request
from mini_project_3.tests.conftest import ReplayLLM, turn


def test_messages_are_system_history_message(config):
    expected = turn(
        kind="policy_question",
        standalone="Kto zatwierdza rabat 22%?",
        discount_pct=22,
    )
    llm = ReplayLLM([expected])
    history = [HumanMessage("Kto zatwierdza rabat 15%?"), AIMessage("Dyrektor handlowy.")]
    original_history = list(history)
    result = understand_turn(history, "A rabat 22%?", llm, config)
    assert result is expected
    assert history == original_history
    assert llm.calls["Turn"] == 1
    sent = llm.prompts[0]
    assert isinstance(sent[0], SystemMessage) and sent[0].content == config.get("prompts.understand_system")
    assert sent[1:3] == history, "przekaż historię bez zmian, między wiadomością systemową a nową wiadomością"
    assert isinstance(sent[-1], HumanMessage) and sent[-1].content == "A rabat 22%?"


def test_model_failure_gives_an_error_turn(config):
    result = understand_turn([], "Prześlij rabat 10%.", ReplayLLM(fail=True), config)
    assert result.kind == "error" and result.request_action == "none" and result.standalone == "Prześlij rabat 10%."


@pytest.mark.parametrize("output", [None, "niepoprawna odpowiedź", {"kind": "other"}])
def test_missing_or_invalid_output_gives_an_error_turn(output, config):
    llm = ReplayLLM([output])
    result = understand_turn([], "A 22%?", llm, config)
    assert result == Turn(kind="error", request_action="none", standalone="A 22%?")
    assert llm.calls["Turn"] == 1


def test_structured_output_setup_failure_gives_an_error_turn(config):
    llm = Mock()
    llm.with_structured_output.side_effect = RuntimeError("Brak obsługi schematu")
    result = understand_turn([], "Prześlij rabat 10%.", llm, config)
    assert result == Turn(
        kind="error", request_action="none", standalone="Prześlij rabat 10%."
    )
    llm.with_structured_output.assert_called_once_with(Turn)


@pytest.mark.parametrize("clearance", [None, True])
def test_new_request_does_not_inherit_previous_data(clearance):
    old = DiscountRequest(
        revision=3,
        discount_pct=30,
        margin_after_pct=4,
        clearance=True,
        strategic_account=True,
        competitor_offer=True,
        customer="Poprzedni klient",
        product="woda",
    )
    new = update_request(
        old,
        turn(
            kind="approval_request",
            request_action="new",
            discount_pct=30,
            margin_after_pct=11,
            clearance=clearance,
        ),
    )
    assert new == DiscountRequest(
        discount_pct=30, margin_after_pct=11, clearance=clearance is True
    )
    assert old.revision == 3 and old.margin_after_pct == 4


def test_update_patches_only_given_fields():
    old = DiscountRequest(revision=1, discount_pct=14, margin_after_pct=10, strategic_account=True)
    original = old.model_dump()
    new = update_request(old, turn(kind="approval_request", request_action="update", discount_pct=18))
    assert (new.revision, new.discount_pct, new.margin_after_pct, new.strategic_account) == (2, 18, 10, True)
    reset = update_request(new, turn(kind="approval_request", request_action="update", strategic_account=False))
    assert reset.strategic_account is False and reset.revision == 3, "jawne False zeruje flagę"
    assert old.model_dump() == original
    assert new.strategic_account is True


def test_unchanged_update_keeps_the_revision():
    old = DiscountRequest(revision=2, discount_pct=18, margin_after_pct=10)
    assert update_request(old, turn(kind="approval_request", request_action="update", discount_pct=18)).revision == 2


@pytest.mark.parametrize("kind", ["policy_question", "document_question", "other", "error"])
def test_only_approval_requests_change_the_request(kind):
    old = DiscountRequest(revision=1, discount_pct=14)
    interpreted = turn(kind=kind, request_action="update", discount_pct=22)
    assert update_request(old, interpreted) is old
    assert update_request(None, interpreted) is None


@pytest.mark.parametrize("current", [None, DiscountRequest(discount_pct=8)])
def test_an_approval_request_must_say_new_or_update(current):
    with pytest.raises(ValueError, match="nowy wniosek.*zmiana obecnego"):
        update_request(
            current,
            turn(kind="approval_request", request_action="none", discount_pct=22),
        )


def test_update_without_a_current_request_starts_one():
    new = update_request(None, turn(kind="approval_request", request_action="update", discount_pct=8, margin_after_pct=10))
    assert new.revision == 1 and new.discount_pct == 8


@pytest.mark.parametrize("field", ["discount_pct", "margin_after_pct"])
def test_zero_is_an_explicit_update(field):
    old = DiscountRequest(discount_pct=14, margin_after_pct=10)
    new = update_request(
        old, turn(kind="approval_request", request_action="update", **{field: 0})
    )
    assert getattr(new, field) == 0
    assert getattr(old, field) > 0
    assert new.revision == 2


def test_update_without_fields_keeps_the_request_values():
    old = DiscountRequest(revision=3, discount_pct=14, margin_after_pct=10)
    new = update_request(old, turn(kind="approval_request", request_action="update"))
    assert new == old


def test_multiple_changes_increment_revision_once():
    old = DiscountRequest(revision=5, discount_pct=14, margin_after_pct=10)
    new = update_request(
        old,
        turn(
            kind="approval_request",
            request_action="update",
            discount_pct=22,
            margin_after_pct=7,
        ),
    )
    assert (new.revision, new.discount_pct, new.margin_after_pct) == (6, 22, 7)
    assert (old.revision, old.discount_pct, old.margin_after_pct) == (5, 14, 10)
