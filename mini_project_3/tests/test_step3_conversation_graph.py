from unittest.mock import Mock

import pytest
from langchain_core.messages import HumanMessage

from helpers.workflow import CopilotDeps, new_checkpointer
from mini_project_3.src.step3_conversation_graph import build_conversation_graph
from mini_project_3.tests.conftest import NoStore, ReplayLLM, turn


def ask(graph, thread, text):
    cfg = {"configurable": {"thread_id": thread}}
    graph.invoke({"messages": [HumanMessage(text)]}, cfg)
    return graph.get_state(cfg).values


def test_policy_question_answers_without_touching_the_request(config):
    llm = ReplayLLM([turn(kind="policy_question", discount_pct=22)])
    graph = build_conversation_graph(CopilotDeps(llm=llm, store=NoStore(), config=config), new_checkpointer())
    state = ask(graph, "t", "Kto zatwierdza rabat 22%?")
    assert state["decision"].approvers == ["CEO", "CFO"] and state["status"] == "answered"
    assert state.get("request") is None, "pytanie o politykę nie może utworzyć ani zmienić wniosku"
    assert state["messages"][-1].type == "ai", "każda tura kończy się jedną odpowiedzią"


def test_document_question_keeps_the_run_record(config, toy_store):
    llm = ReplayLLM([turn(kind="document_question", standalone="Co komitet postanowił w sprawie wody?")])
    graph = build_conversation_graph(CopilotDeps(llm=llm, store=toy_store, config=config), new_checkpointer())
    state = ask(graph, "t", "A ceny wody?")
    assert state["status"] == "answered" and state["record"]["question"] == "Co komitet postanowił w sprawie wody?", \
        "odpowiedz na pytanie STANDALONE funkcją answer_question z Miniprojektu 2 i zachowaj jej RunRecord w 'record'"


def test_other_and_error_never_search(config):
    llm = ReplayLLM([turn(kind="other"), turn(kind="error")])
    graph = build_conversation_graph(CopilotDeps(llm=llm, store=NoStore(), config=config), new_checkpointer())
    assert ask(graph, "t", "Dzięki!")["status"] == "answered"
    assert ask(graph, "t", "???")["status"] == "error"


def test_approval_request_updates_state_and_decides(config):
    llm = ReplayLLM([turn(kind="approval_request", request_action="new", discount_pct=14, margin_after_pct=10),
                     turn(kind="approval_request", request_action="update", discount_pct=22)])
    graph = build_conversation_graph(CopilotDeps(llm=llm, store=NoStore(), config=config), new_checkpointer())
    state = ask(graph, "t", "Prześlij rabat 14%, marża 10%.")
    assert state["status"] == "pending_approval" and state["decision"].approvers == ["Dyrektor handlowy"]
    assert state["request"].revision == 1
    state = ask(graph, "t", "Zmień na 22%.")
    assert state["request"].revision == 2 and state["request"].margin_after_pct == 10, "aktualizacja zachowuje pozostałe pola"
    assert state["decision"].approvers == ["CEO", "CFO"]


def test_threads_do_not_share_state(config):
    llm = ReplayLLM([turn(kind="approval_request", request_action="new", discount_pct=14, margin_after_pct=10),
                     turn(kind="policy_question", discount_pct=3)])
    graph = build_conversation_graph(CopilotDeps(llm=llm, store=NoStore(), config=config), new_checkpointer())
    ask(graph, "manager-a", "Prześlij rabat 14%.")
    other = ask(graph, "manager-b", "Kto zatwierdza rabat 3%?")
    assert other.get("request") is None and len(other["messages"]) == 2, "wątek manager-b nie może widzieć wniosku z wątku manager-a"


def test_an_ambiguous_approval_request_changes_nothing(config):
    llm = ReplayLLM([turn(kind="approval_request", request_action="new", discount_pct=8, margin_after_pct=10),
                     turn(kind="approval_request", request_action="none", discount_pct=22)])
    graph = build_conversation_graph(CopilotDeps(llm=llm, store=NoStore(), config=config), new_checkpointer())
    ask(graph, "t", "Prześlij rabat 8%, marża 10%.")
    state = ask(graph, "t", "22%?")
    assert state["status"] == "error" and state["request"].discount_pct == 8 and state["request"].revision == 1, \
        "request_action 'none' przy wniosku o akceptację nie może zmienić wniosku"


def test_policy_question_preserves_an_existing_request_and_approvals(config):
    llm = ReplayLLM(
        [
            turn(
                kind="approval_request",
                request_action="new",
                discount_pct=14,
                margin_after_pct=10,
            ),
            turn(kind="policy_question", discount_pct=22),
            turn(kind="approval_request", request_action="update", discount_pct=14),
        ]
    )
    graph = build_conversation_graph(
        CopilotDeps(llm=llm, store=NoStore(), config=config), new_checkpointer()
    )
    original = ask(graph, "t", "Prześlij rabat 14%, marża 10%.")["request"]
    approvals = {"Dyrektor handlowy": "approved"}
    graph.update_state(
        {"configurable": {"thread_id": "t"}},
        {"approvals": approvals, "status": "approved"},
    )

    state = ask(graph, "t", "Kto zatwierdza rabat 22%?")
    assert state["request"] == original
    assert state["approvals"] == approvals
    assert state["decision"].approvers == ["CEO", "CFO"]
    assert state["status"] == "answered"

    state = ask(graph, "t", "Prześlij ponownie niezmieniony wniosek 14%.")
    assert state["request"] == original
    assert state["approvals"] == approvals
    assert state["decision"].approvers == ["Dyrektor handlowy"]


def test_next_understanding_receives_the_previous_conversation(config):
    llm = ReplayLLM(
        [
            turn(kind="policy_question", discount_pct=14),
            turn(kind="policy_question", discount_pct=22),
        ]
    )
    graph = build_conversation_graph(
        CopilotDeps(llm=llm, store=NoStore(), config=config), new_checkpointer()
    )
    previous = ask(graph, "t", "Kto zatwierdza rabat 14%?")["messages"]
    ask(graph, "t", "A 22%?")
    sent = llm.prompts[-1]
    assert [(m.type, m.content) for m in sent[1:-1]] == [
        (m.type, m.content) for m in previous
    ]
    assert sent[-1].content == "A 22%?"
    assert llm.calls == {"Turn": 2, "Answer": 0}


@pytest.mark.parametrize(
    "initial_discount, action, discount, status, approvals, expected",
    [
        (
            14, "update", 14, "approved",
            {"Dyrektor handlowy": "approved"},
            {"Dyrektor handlowy": "approved"},
        ),
        (22, "update", 22, "pending_approval", {"CEO": "approved"}, {}),
        (
            22, "update", 22, "rejected",
            {"CEO": "approved", "CFO": "rejected"}, {},
        ),
        (22, "update", 22, "cancelled", {"CEO": "approved"}, {}),
        (14, "new", 14, "approved", {"Dyrektor handlowy": "approved"}, {}),
        (14, "update", 18, "approved", {"Dyrektor handlowy": "approved"}, {}),
    ],
    ids=["approved", "partial", "rejected", "cancelled", "new", "changed"],
)
def test_request_lifecycle_preserves_only_complete_current_approvals(
    initial_discount, action, discount, status, approvals, expected, config
):
    llm = ReplayLLM(
        [
            turn(
                kind="approval_request",
                request_action="new",
                discount_pct=initial_discount,
                margin_after_pct=10,
            ),
            turn(
                kind="approval_request",
                request_action=action,
                discount_pct=discount,
                margin_after_pct=10,
            ),
        ]
    )
    graph = build_conversation_graph(
        CopilotDeps(llm=llm, store=NoStore(), config=config), new_checkpointer()
    )
    ask(graph, "t", "Prześlij wniosek, marża 10%.")
    graph.update_state(
        {"configurable": {"thread_id": "t"}},
        {"approvals": approvals, "status": status},
    )
    state = ask(graph, "t", "Prześlij wniosek ponownie.")
    assert state["approvals"] == expected
    assert state["status"] == "pending_approval"


@pytest.mark.parametrize(
    "fields, invalid_field",
    [
        ({"discount_pct": 101}, "discount_pct"),
        ({"discount_pct": None}, "discount_pct"),
        ({"discount_pct": 8, "margin_after_pct": 150}, "margin_after_pct"),
    ],
)
def test_invalid_new_request_preserves_the_previous_request_and_approvals(
    fields, invalid_field, config
):
    llm = ReplayLLM(
        [
            turn(
                kind="approval_request",
                request_action="new",
                discount_pct=14,
                margin_after_pct=10,
            ),
            turn(kind="approval_request", request_action="new", **fields),
        ]
    )
    graph = build_conversation_graph(
        CopilotDeps(llm=llm, store=NoStore(), config=config), new_checkpointer()
    )
    original = ask(graph, "t", "Prześlij rabat 14%, marża 10%.")["request"]
    approvals = {"Dyrektor handlowy": "approved"}
    graph.update_state(
        {"configurable": {"thread_id": "t"}},
        {"approvals": approvals, "status": "approved"},
    )
    state = ask(graph, "t", "Prześlij nowy wniosek.")
    assert state["status"] == "error"
    assert invalid_field in state["error"]
    assert state["request"] == original
    assert state["approvals"] == approvals
    assert state["decision"] is None
    assert len(state["messages"]) == 4


@pytest.mark.parametrize(
    "clearance, margin, status",
    [
        (False, None, "pending_clarification"),
        (True, None, "pending_approval"),
        (False, 0, "pending_approval"),
    ],
)
def test_missing_margin_and_clearance_determine_request_status(
    clearance, margin, status, config
):
    llm = ReplayLLM(
        [
            turn(
                kind="approval_request",
                request_action="new",
                discount_pct=8,
                margin_after_pct=margin,
                clearance=clearance,
            )
        ]
    )
    graph = build_conversation_graph(
        CopilotDeps(llm=llm, store=NoStore(), config=config), new_checkpointer()
    )
    state = ask(graph, "t", "Prześlij rabat 8%.")
    assert state["status"] == status
    assert state["request"].margin_after_pct == margin
    assert state["decision"].margin_checked is (margin is not None)
    assert len(state["messages"]) == 2


def test_retrieval_failure_becomes_an_error_response(config):
    store = Mock()
    store.similarity_search_with_score.side_effect = RuntimeError("Baza niedostępna")
    llm = ReplayLLM([turn(kind="document_question")])
    graph = build_conversation_graph(
        CopilotDeps(llm=llm, store=store, config=config), new_checkpointer()
    )
    state = ask(graph, "t", "Co mówi umowa?")
    assert state["status"] == "error"
    assert state["error"] == "Baza niedostępna"
    assert state["record"] is None
    assert len(state["messages"]) == 2
    assert llm.calls == {"Turn": 1, "Answer": 0}
    store.similarity_search_with_score.assert_called_once()


def test_answer_failure_keeps_the_failed_run_record(config, toy_store):
    llm = ReplayLLM([turn(kind="document_question")], answer="niepoprawna odpowiedź")
    graph = build_conversation_graph(
        CopilotDeps(llm=llm, store=toy_store, config=config), new_checkpointer()
    )
    state = ask(graph, "t", "Co komitet postanowił w sprawie wody?")
    assert state["status"] == "error"
    assert state["record"]["error"] == state["error"]
    assert state["record"]["output"] is None
    assert state["record"]["context"]
    assert len(state["messages"]) == 2
    assert llm.calls == {"Turn": 1, "Answer": 1}


def test_each_turn_clears_transient_data_and_adds_one_reply(config, toy_store):
    llm = ReplayLLM(
        [
            turn(kind="document_question"),
            turn(kind="policy_question", discount_pct=22),
            turn(kind="other"),
            turn(kind="error"),
            turn(
                kind="approval_request",
                request_action="new",
                discount_pct=8,
                margin_after_pct=10,
            ),
        ]
    )
    graph = build_conversation_graph(
        CopilotDeps(llm=llm, store=toy_store, config=config), new_checkpointer()
    )
    cases = [
        ("Co mówi dokument?", True, False, "answered"),
        ("Kto zatwierdza 22%?", False, True, "answered"),
        ("Dzięki!", False, False, "answered"),
        ("???", False, False, "error"),
        ("Prześlij 8%, marża 10%.", False, True, "pending_approval"),
    ]
    for index, (text, has_record, has_decision, status) in enumerate(cases, start=1):
        state = ask(graph, "t", text)
        assert (state["record"] is not None) is has_record
        assert (state["decision"] is not None) is has_decision
        assert (state["error"] is not None) is (status == "error")
        assert state["status"] == status
        assert len(state["messages"]) == 2 * index
        assert state["messages"][-1].type == "ai"
    assert llm.calls == {"Turn": 5, "Answer": 1}


def test_policy_question_without_a_discount_asks_for_it(config):
    llm = ReplayLLM([turn(kind="policy_question")])
    graph = build_conversation_graph(
        CopilotDeps(llm=llm, store=NoStore(), config=config), new_checkpointer()
    )
    state = ask(graph, "t", "Kto zatwierdza rabat?")
    assert state["status"] == "answered"
    assert state["decision"] is None
    assert state.get("request") is None
    assert "rabat" in state["messages"][-1].content.lower()
