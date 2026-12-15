import math

import pytest
from langchain_core.messages import HumanMessage
from langgraph.types import Command

from helpers.workflow import CopilotDeps, run_turn, new_checkpointer

from mini_project_3.src.step4_copilot_graph import build_copilot_graph
from mini_project_3.tests.conftest import NoStore, ReplayLLM, turn


def graph_with(config, turns):
    llm = ReplayLLM(turns)
    return build_copilot_graph(CopilotDeps(llm=llm, store=NoStore(), config=config), new_checkpointer()), llm


def answers(*values):
    it = iter(values)
    return lambda payload: next(it)


def resume_pause(graph, cfg, output, answer):
    pause = output["__interrupt__"][0]
    return graph.invoke(Command(resume={pause.id: answer}), cfg)


def test_clarification_then_role_by_role_approval(config):
    graph, llm = graph_with(config, [turn(kind="approval_request", request_action="new", discount_pct=8)])
    t = run_turn(graph, "t", "Prześlij rabat 8% na chipsy.", answers("nie wiem", 7, "approved", "approved"))
    assert t["pauses"] == [["clarification", "margin_after_pct"], ["clarification", "margin_after_pct"],
                           ["approval", "Regionalny kierownik sprzedaży"], ["approval", "CFO"]], \
        "zapytaj o marżę (ponownie, jeśli odpowiedź nie jest liczbą), a potem jedna pauza akceptacji na każdą rolę"
    assert t["status"] == "approved" and t["request"]["margin_after_pct"] == 7 and t["request"]["revision"] == 1
    assert llm.calls["Turn"] == 1, "wznowienie nie może ponownie uruchomić zrozumienia wiadomości"


def test_rejection_ends_and_cancel_cancels(config):
    graph, _ = graph_with(config, [turn(kind="approval_request", request_action="new", discount_pct=22, margin_after_pct=10),
                                   turn(kind="approval_request", request_action="new", discount_pct=22, margin_after_pct=10)])
    t = run_turn(graph, "t", "Prześlij rabat 22%.", answers("approved", "rejected"))
    assert t["pauses"] == [["approval", "CEO"], ["approval", "CFO"]] and t["status"] == "rejected"
    t = run_turn(graph, "t", "Prześlij ponownie rabat 22%.", answers("cancel"))
    assert t["pauses"] == [["approval", "CEO"]] and t["status"] == "cancelled"


def test_an_update_needs_new_approval(config):
    graph, _ = graph_with(config, [turn(kind="approval_request", request_action="new", discount_pct=14, margin_after_pct=10),
                                   turn(kind="approval_request", request_action="update", discount_pct=18)])
    first = run_turn(graph, "t", "Prześlij rabat 14%.", answers("approved"))
    assert first["status"] == "approved"
    second = run_turn(graph, "t", "Zmień na 18%.", answers("approved"))
    assert second["request"]["revision"] == 2 and second["pauses"] == [["approval", "Dyrektor handlowy"]], \
        "zmieniony wniosek (nowa wersja) trzeba zatwierdzić ponownie"


def test_clearance_without_margin_needs_no_clarification(config):
    graph, _ = graph_with(config, [turn(kind="approval_request", request_action="new", discount_pct=30, clearance=True)])
    t = run_turn(graph, "t", "Prześlij rabat 30% na wyprzedaż końcówek.", answers("approved"))
    assert t["pauses"] == [["approval", "Regionalny kierownik sprzedaży"]], "minimalna marża nie dotyczy wyprzedaży końcówek"


def test_policy_questions_never_pause(config):
    graph, _ = graph_with(config, [turn(kind="policy_question", discount_pct=22, margin_after_pct=7)])
    t = run_turn(graph, "t", "Kto zatwierdza rabat 22% przy marży 7%?", answers())
    assert t["pauses"] == [] and t["status"] == "answered" and t["approvers"] == ["CEO", "CFO"]


# --- Przejścia cyklu życia: każdy wynik approved musi znaczyć,
# --- że każda wymagana rola zatwierdziła BIEŻĄCY wniosek.

def assert_fully_approved(t):
    assert t["status"] == "approved"
    assert t["approvers"] and all(t["approvals"].get(role) == "approved" for role in t["approvers"]), \
        f"'approved' wymaga, żeby wartość każdej wymaganej roli była 'approved'; jest {t['approvals']}"


def test_rejection_then_unchanged_resubmission_starts_a_fresh_cycle(config):
    graph, _ = graph_with(config, [turn(kind="approval_request", request_action="new", discount_pct=22, margin_after_pct=10),
                                   turn(kind="approval_request", request_action="update", discount_pct=22)])
    first = run_turn(graph, "t", "Prześlij rabat 22%, marża 10%.", answers("approved", "rejected"))
    assert first["status"] == "rejected"
    again = run_turn(graph, "t", "Prześlij go ponownie, 22%.", answers("approved", "approved"))
    assert again["pauses"] == [["approval", "CEO"], ["approval", "CFO"]], "odrzucenie nigdy nie zamienia się w akceptację"
    assert again["request"]["revision"] == 1
    assert_fully_approved(again)


def test_rejection_by_the_first_role_ends_the_attempt(config):
    graph, _ = graph_with(config, [turn(kind="approval_request", request_action="new", discount_pct=22, margin_after_pct=10)])
    t = run_turn(graph, "t", "Prześlij rabat 22%.", answers("rejected"))
    assert t["pauses"] == [["approval", "CEO"]] and t["status"] == "rejected"


def test_cancel_after_one_approval_then_retry_starts_fresh(config):
    graph, _ = graph_with(config, [turn(kind="approval_request", request_action="new", discount_pct=22, margin_after_pct=10),
                                   turn(kind="approval_request", request_action="update", discount_pct=22)])
    assert run_turn(graph, "t", "Prześlij rabat 22%.", answers("approved", "cancel"))["status"] == "cancelled"
    retry = run_turn(graph, "t", "Prześlij go ponownie.", answers("approved", "approved"))
    assert retry["pauses"] == [["approval", "CEO"], ["approval", "CFO"]], "akceptacje z anulowanej próby nie przechodzą dalej"
    assert_fully_approved(retry)


def test_approved_unchanged_resubmission_needs_no_new_pause(config):
    graph, _ = graph_with(config, [turn(kind="approval_request", request_action="new", discount_pct=14, margin_after_pct=10),
                                   turn(kind="approval_request", request_action="update", discount_pct=14)])
    run_turn(graph, "t", "Prześlij rabat 14%.", answers("approved"))
    again = run_turn(graph, "t", "Prześlij ponownie rabat 14%.", answers())
    assert again["pauses"] == [] and "Już zatwierdzone" in again["reply"]
    assert_fully_approved(again)


def test_cancellation_does_not_leak_into_the_next_request(config):
    graph, _ = graph_with(config, [turn(kind="approval_request", request_action="new", discount_pct=8, margin_after_pct=10),
                                   turn(kind="approval_request", request_action="new", discount_pct=8)])
    assert run_turn(graph, "t", "Prześlij rabat 8%, marża 10%.", answers("cancel"))["status"] == "cancelled"
    t = run_turn(graph, "t", "Nowe zamówienie: rabat 8% na chipsy.", answers(10, "approved"))
    assert t["pauses"] == [["clarification", "margin_after_pct"], ["approval", "Regionalny kierownik sprzedaży"]], \
        "poprawne doprecyzowanie NOWEGO wniosku musi przejść do akceptacji niezależnie od statusu poprzedniego wniosku"
    assert_fully_approved(t)


def test_cancel_at_the_clarification_itself(config):
    graph, _ = graph_with(config, [turn(kind="approval_request", request_action="new", discount_pct=8)])
    t = run_turn(graph, "t", "Prześlij rabat 8%.", answers("cancel"))
    assert t["pauses"] == [["clarification", "margin_after_pct"]] and t["status"] == "cancelled"


def test_the_clarification_answer_is_in_the_next_prompt(config):
    graph, llm = graph_with(config, [turn(kind="approval_request", request_action="new", discount_pct=22),
                                     turn(kind="policy_question", discount_pct=18, margin_after_pct=7.37)])
    run_turn(graph, "t", "Prześlij rabat 22%.", answers(7.37, "approved", "approved"))
    run_turn(graph, "t", "Kto zatwierdziłby rabat 18% przy tej samej marży?", answers())
    human_lines = [m.content for m in llm.prompts[-1] if m.type == "human"]
    assert any("7,37" in line for line in human_lines[:-1]), \
        "odpowiedź z doprecyzowania musi trafić do rozmowy jako wiadomość menedżera, żeby następne zrozumienie wiadomości ją widziało"


@pytest.mark.parametrize(
    "invalid",
    [None, "7", True, False, math.nan, math.inf, -math.inf, -101, 101, 2**63 - 1, [], {}],
    ids=[
        "null", "text", "true", "false", "nan", "inf", "negative-inf",
        "too-low", "too-high", "large-integer", "list", "dict",
    ],
)
def test_invalid_margin_repeats_clarification_without_changing_request(invalid, config):
    graph, llm = graph_with(
        config, [turn(kind="approval_request", request_action="new", discount_pct=8)]
    )
    cfg = {"configurable": {"thread_id": "t"}}
    output = graph.invoke({"messages": [HumanMessage("Prześlij rabat 8%.")]}, cfg)
    output = resume_pause(graph, cfg, output, invalid)
    assert output["__interrupt__"][0].value["type"] == "clarification"
    assert output["request"].margin_after_pct is None
    assert output["request"].revision == 1
    assert output["decision"] is None
    assert len(output["messages"]) == 1

    output = resume_pause(graph, cfg, output, 10)
    assert output["__interrupt__"][0].value["role"] == "Regionalny kierownik sprzedaży"
    output = resume_pause(graph, cfg, output, "approved")
    assert output["status"] == "approved"
    assert output["request"].margin_after_pct == 10
    assert output["request"].revision == 1
    assert llm.calls == {"Turn": 1, "Answer": 0}


@pytest.mark.parametrize("margin", [-100, 0, 100, 7.37])
def test_valid_margin_preserves_revision_and_is_added_to_history(margin, config):
    graph, llm = graph_with(
        config, [turn(kind="approval_request", request_action="new", discount_pct=8)]
    )
    transcript = run_turn(
        graph,
        "t",
        "Prześlij rabat 8%.",
        lambda payload: margin if payload["type"] == "clarification" else "approved",
    )
    assert_fully_approved(transcript)
    assert transcript["request"]["margin_after_pct"] == margin
    assert transcript["request"]["revision"] == 1
    state = graph.get_state({"configurable": {"thread_id": "t"}}).values
    human_lines = [m.content for m in state["messages"] if m.type == "human"]
    assert len(human_lines) == 2
    assert human_lines[1].startswith("Marża po rabacie: ")
    assert llm.calls == {"Turn": 1, "Answer": 0}


@pytest.mark.parametrize("invalid", ["może", None, True, {}, [], "approved "])
def test_invalid_approval_repeats_the_same_role_without_losing_progress(invalid, config):
    graph, llm = graph_with(
        config,
        [
            turn(
                kind="approval_request",
                request_action="new",
                discount_pct=22,
                margin_after_pct=10,
            )
        ],
    )
    cfg = {"configurable": {"thread_id": "t"}}
    output = graph.invoke({"messages": [HumanMessage("Prześlij rabat 22%.")]}, cfg)
    output = resume_pause(graph, cfg, output, "approved")
    assert output["__interrupt__"][0].value["role"] == "CFO"
    output = resume_pause(graph, cfg, output, invalid)
    assert output["__interrupt__"][0].value["role"] == "CFO"
    assert output["approvals"] == {"CEO": "approved"}
    assert output["status"] == "pending_approval"

    output = resume_pause(graph, cfg, output, "approved")
    assert output["status"] == "approved"
    assert output["approvals"] == {"CEO": "approved", "CFO": "approved"}
    assert llm.calls == {"Turn": 1, "Answer": 0}


def test_new_identical_request_starts_a_new_approval_cycle(config):
    fields = dict(
        kind="approval_request",
        request_action="new",
        discount_pct=14,
        margin_after_pct=10,
    )
    graph, _ = graph_with(config, [turn(**fields), turn(**fields)])
    run_turn(graph, "t", "Prześlij rabat 14%, marża 10%.", answers("approved"))
    again = run_turn(graph, "t", "Nowy wniosek z tymi samymi warunkami.", answers("approved"))
    assert again["pauses"] == [["approval", "Dyrektor handlowy"]]
    assert again["request"]["revision"] == 1
    assert_fully_approved(again)


def test_pause_payload_and_history_describe_the_current_request(config):
    graph, llm = graph_with(
        config,
        [
            turn(
                kind="approval_request",
                request_action="new",
                discount_pct=22,
                strategic_account=True,
                customer="Klient A",
                product="woda",
            )
        ],
    )
    cfg = {"configurable": {"thread_id": "t"}}
    output = graph.invoke({"messages": [HumanMessage("Prześlij rabat 22%.")]}, cfg)
    payload = output["__interrupt__"][0].value
    assert payload["type"] == "clarification"
    assert payload["field"] == "margin_after_pct"
    assert payload["question"]
    assert output["decision"] is None

    output = resume_pause(graph, cfg, output, 7.37)
    payload = output["__interrupt__"][0].value
    assert payload == {
        "type": "approval",
        "role": "Dyrektor handlowy",
        "revision": 1,
        "approvers": ["Dyrektor handlowy", "CFO"],
        "request": output["request"].model_dump(),
    }
    assert payload["request"]["customer"] == "Klient A"
    assert payload["request"]["product"] == "woda"
    assert payload["request"]["margin_after_pct"] == 7.37
    output = resume_pause(graph, cfg, output, "approved")
    assert output["__interrupt__"][0].value["role"] == "CFO"
    assert output["approvals"] == {"Dyrektor handlowy": "approved"}
    output = resume_pause(graph, cfg, output, "approved")
    assert output["status"] == "approved"
    assert [m.content for m in output["messages"] if m.type == "human"] == [
        "Prześlij rabat 22%.", "Marża po rabacie: 7,37%"
    ]
    assert llm.calls == {"Turn": 1, "Answer": 0}


@pytest.mark.parametrize(
    "kind, status",
    [
        ("document_question", "answered"),
        ("policy_question", "answered"),
        ("other", "answered"),
        ("error", "error"),
    ],
)
def test_nonapproval_routes_finish_without_interrupts(kind, status, config, toy_store):
    llm = ReplayLLM([turn(kind=kind, discount_pct=22)])
    graph = build_copilot_graph(
        CopilotDeps(
            llm=llm,
            store=toy_store if kind == "document_question" else NoStore(),
            config=config,
        ),
        new_checkpointer(),
    )
    transcript = run_turn(graph, "t", "Wiadomość testowa.", answers())
    assert transcript["pauses"] == []
    assert transcript["status"] == status
    assert transcript["request"] is None
    assert llm.calls["Turn"] == 1
    assert llm.calls["Answer"] == (1 if kind == "document_question" else 0)


@pytest.mark.parametrize("action, discount", [("none", 22), ("new", 101)])
def test_invalid_request_finishes_before_any_pause(action, discount, config):
    graph, _ = graph_with(
        config,
        [
            turn(
                kind="approval_request",
                request_action=action,
                discount_pct=discount,
                margin_after_pct=10,
            )
        ],
    )
    transcript = run_turn(graph, "t", "Prześlij wniosek.", answers())
    assert transcript["pauses"] == []
    assert transcript["status"] == "error"
    assert transcript["request"] is None
    assert transcript["reply"]


def test_one_paused_thread_does_not_block_another_conversation(config):
    graph, llm = graph_with(
        config,
        [
            turn(kind="approval_request", request_action="new", discount_pct=8),
            turn(kind="policy_question", discount_pct=22),
        ],
    )
    cfg = {"configurable": {"thread_id": "manager-a"}}
    output = graph.invoke({"messages": [HumanMessage("Prześlij rabat 8%.")]}, cfg)
    other = run_turn(graph, "manager-b", "Kto zatwierdza 22%?", answers())
    assert other["status"] == "answered"
    assert other["request"] is None
    assert graph.get_state(cfg).values["request"].margin_after_pct is None

    output = resume_pause(graph, cfg, output, 10)
    output = resume_pause(graph, cfg, output, "approved")
    assert output["status"] == "approved"
    assert output["request"].discount_pct == 8
    assert llm.calls == {"Turn": 2, "Answer": 0}
