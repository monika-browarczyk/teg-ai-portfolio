"""KROK 4: Graf copilota (punkt kontrolny 3b: doprecyzowanie, akceptacja, wznowienie)

CEL
    Rozbuduj obsługę statusu "pending_approval" w pełny przepływ pracy (ang. workflow).
    Najpierw uzupełnij wniosek o brakujące informacje (marżę po rabacie), a następnie
    poproś kolejno o decyzję osoby pełniące role wskazane przez politykę. Graf się ZATRZYMUJE
    (interrupt() z LangGraph) i kontynuuje działanie, gdy program wznowi go odpowiedzią.
    To symulacja do nauki: osoba, która odpowiada, odgrywa rolę; nic nie trafia do
    CRM-u i nikt nic nie obiecuje klientowi.

WYNIK
    build_copilot_graph(deps, checkpointer) zwraca skompilowany graf:

        out = graph.invoke({"messages": [HumanMessage(
            "Prześlij do akceptacji rabat 22% dla naszego klienta strategicznego "
            "Carrefour Express; marża po rabacie wynosi 7%.")]}, cfg)
        out["__interrupt__"][0].value
        -> {'type': 'approval', 'role': 'Dyrektor handlowy', 'revision': 1,
            'approvers': ['Dyrektor handlowy', 'CFO'], 'request': {...}}
        out = graph.invoke(Command(resume="approved"), cfg)      # następna pauza: CFO
        out = graph.invoke(Command(resume="approved"), cfg)
        graph.get_state(cfg).values["status"]                     -> 'approved'

WYMAGANIA (sprawdzają je testy)
    - Do wszystkiego, co robi krok 3, użyj ponownie węzłów z kroku 3 (conversation_nodes).
    - Po aktualizacji wniosku: jeśli margin_after_pct to None, a towar nie jest
      wyprzedażą końcówek, ZATRZYMAJ graf przed decyzją, żeby doprecyzować marżę:
          interrupt({"type": "clarification", "field": "margin_after_pct", "question": ...})
      Wartość wznowienia: liczba (marża) albo "cancel". Cokolwiek innego: zapytaj ponownie.
      Liczba uzupełnia bieżącą wersję wniosku (to brakująca informacja, nie zmiana),
      ustawia status "pending_approval" i trafia do "messages" jako wiadomość człowieka
      („Marża po rabacie: 7%”), żeby kolejne tury były rozumiane z jej
      uwzględnieniem.
      Kieruj według wyniku TEJ pauzy: cancel -> koniec; nadal brak -> zapytaj ponownie;
      w przeciwnym razie -> decyzja.
    - Po decyzji: ZATRZYMAJ graf raz dla każdej wymaganej roli, w kolejności
      decision.approvers, z pominięciem ról, które już są w "approvals":
          interrupt({"type": "approval", "role": <rola>, "revision": <revision>,
                     "approvers": <wszystkie role>, "request": <wniosek jako dict>})
      Wartość wznowienia: "approved", "rejected" albo "cancel"; cokolwiek innego:
      zapytaj ponownie. "rejected" -> status "rejected"; "cancel" -> status "cancelled".
      Status to "approved" tylko wtedy, gdy wartość KAŻDEJ wymaganej roli to dokładnie
      "approved" (jeśli tak jest już na starcie, zakończ bez pauzy, z odpowiedzią
      zawierającą „Już zatwierdzone”).
      Każde zakończenie dodaje odpowiedź.
    - Doprecyzowanie i akceptacja to osobne węzły. Wewnątrz nich przed interrupt() nie
      może się wykonać nic, co wywołuje LLM-a albo wywołuje skutki zewnętrzne, np. zapisuje dane: przy wznowieniu
      LangGraph uruchamia zatrzymany węzeł od początku, a zrozumienie wiadomości NIE
      może się wykonać ponownie.
    - Skompiluj graf z podanym mechanizmem zapisu stanu (ang. checkpointer), wymaganym do wznawiania po pauzie.

ZALECANE NARZĘDZIA
    interrupt z langgraph.types; add_conditional_edges; krawędź warunkowa, która
    prowadzi z węzła z powrotem do niego samego. Przykłady: „Przybornik”
    w mini_project_3/README.md.

NA KONIEC SPRAWDŹ KOD POLECENIEM
    uv run pytest mini_project_3/tests/test_step4_copilot_graph.py -v
"""

import math

from langchain_core.messages import AIMessage, HumanMessage
from langgraph.graph import END, START, StateGraph
from langgraph.types import interrupt

from helpers.text_pl import number
from helpers.workflow import CopilotDeps, CopilotState
from mini_project_3.src.step3_conversation_graph import conversation_nodes


def _finish(text: str, *, status: str, **updates) -> dict:
    return {"messages": [AIMessage(text)], "status": status, **updates}


def _valid_margin(value: object) -> bool:
    return (
        isinstance(value, (int, float))
        and not isinstance(value, bool)
        and -100 <= value <= 100
        and math.isfinite(value)
    )


def build_copilot_graph(deps: CopilotDeps, checkpointer):
    def clarify(state: CopilotState) -> dict:
        answer = interrupt(
            {
                "type": "clarification",
                "field": "margin_after_pct",
                "question": "Podaj marżę po rabacie od -100% do 100% albo anuluj wniosek.",
            }
        )
        if isinstance(answer, str) and answer == "cancel":
            return _finish("Wniosek anulowany.", status="cancelled")
        if not _valid_margin(answer):
            return {"status": "pending_clarification"}

        return {
            "request": state["request"].model_copy(
                update={"margin_after_pct": float(answer)}
            ),
            "messages": [HumanMessage(f"Marża po rabacie: {number(answer)}%")],
            "status": "pending_approval",
        }

    def approve(state: CopilotState) -> dict:
        request = state["request"]
        roles = state["decision"].approvers
        approvals = state.get("approvals", {})
        role = next(
            (role for role in roles if approvals.get(role) != "approved"), None
        )
        if role is None:
            return _finish("Już zatwierdzone.", status="approved")

        answer = interrupt(
            {
                "type": "approval",
                "role": role,
                "revision": request.revision,
                "approvers": roles,
                "request": request.model_dump(),
            }
        )
        if not isinstance(answer, str) or answer not in {
            "approved", "rejected", "cancel"
        }:
            return {"status": "pending_approval"}
        if answer == "cancel":
            return _finish("Wniosek anulowany.", status="cancelled")

        approvals = {**approvals, role: answer}
        if answer == "rejected":
            return _finish(
                f"Wniosek odrzucony przez: {role}.",
                status="rejected",
                approvals=approvals,
            )
        if all(approvals.get(role) == "approved" for role in roles):
            return _finish(
                "Wniosek zatwierdzony przez wszystkie wymagane role.",
                status="approved",
                approvals=approvals,
            )
        return {"approvals": approvals, "status": "pending_approval"}

    graph = StateGraph(CopilotState)
    nodes = {**conversation_nodes(deps), "clarify": clarify, "approve": approve}
    for name, node in nodes.items():
        graph.add_node(name, node)

    graph.add_edge(START, "understand")
    graph.add_conditional_edges(
        "understand",
        lambda state: state["turn"].kind,
        {
            "document_question": "answer_documents",
            "policy_question": "answer_policy",
            "approval_request": "update_request",
            "other": "other",
            "error": "error",
        },
    )
    for name in ("update_request", "clarify"):
        graph.add_conditional_edges(
            name,
            lambda state: state["status"],
            {
                "error": END,
                "cancelled": END,
                "pending_clarification": "clarify",
                "pending_approval": "decide",
            },
        )
    graph.add_conditional_edges(
        "decide",
        lambda state: "error" if state["status"] == "error" else "approve",
        {"error": END, "approve": "approve"},
    )
    graph.add_conditional_edges(
        "approve",
        lambda state: state["status"],
        {
            "pending_approval": "approve",
            "approved": END,
            "rejected": END,
            "cancelled": END,
        },
    )
    for name in ("answer_documents", "answer_policy", "other", "error"):
        graph.add_edge(name, END)

    return graph.compile(checkpointer=checkpointer)
