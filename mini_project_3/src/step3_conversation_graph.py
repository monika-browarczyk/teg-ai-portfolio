"""KROK 3: Graf rozmowy (punkt kontrolny 3a: kierowanie, stan, odpowiedzi)

CEL
    Połącz swoje kroki w przepływ pracy (ang. workflow) w LangGraph, który prowadzi rozmowę. Każda wiadomość
    użytkownika przechodzi przez jeden węzeł „understand”, a potem krawędź warunkowa
    kieruje ją dalej: pytania o dokumenty do answer_question z Miniprojektu 2, pytania
    o politykę do twojego silnika reguł (tylko do odczytu: wyjaśnia, nigdy nie
    rozpoczyna akceptacji), wnioski o akceptację do stanu wniosku, a wszystko inne do
    krótkiej odpowiedzi. Mechanizm zapisu stanu (ang. checkpointer) przechowuje każdą rozmowę
    jako osobny wątek (ang. thread).

WYNIK
    conversation_nodes(deps) zwraca twoje funkcje węzłów jako słownik {nazwa: funkcja},
    żeby krok 4 mógł ich użyć ponownie. build_conversation_graph(deps, checkpointer)
    łączy je i zwraca skompilowany graf:

        graph = build_conversation_graph(deps, new_checkpointer())
        cfg = {"configurable": {"thread_id": "manager-1"}}
        graph.invoke({"messages": [HumanMessage("Kto zatwierdza rabat 15% dla zwykłego klienta?")]}, cfg)
        graph.get_state(cfg).values["decision"].approvers   -> ['Dyrektor handlowy']
        graph.get_state(cfg).values["status"]                -> 'answered'

WYMAGANIA (sprawdzają je testy)
    - Stan: helpers.workflow.CopilotState. Wejście w każdej turze rozmowy:
      {"messages": [HumanMessage(...)]}.
    - understand: understand_turn(<wcześniejsze wiadomości>, <tekst ostatniej wiadomości>,
      deps.llm, deps.config); zapisz wynik w "turn" i wyczyść pola dotyczące jednej tury
      ("decision", "record", "error").
    - Kieruj według turn.kind:
      document_question -> answer_question(turn.standalone, deps.store, deps.llm,
          deps.config) (Miniprojekt 2); zachowaj RunRecord w "record"
          (record.model_dump()); odpowiedz treścią odpowiedzi; status "answered".
          Nieudana odpowiedź (record.error albo wyjątek z wyszukiwania) -> status
          "error", nigdy awaria programu.
      policy_question -> required_approvers dla DiscountRequest zbudowanego z Turn
          (flagi o wartości None liczą się jako False); zapisz wynik w "decision";
          odpowiedz listą osób zatwierdzających i uzasadnieniami; status "answered".
          NIE wolno zmienić "request" ani "approvals". Brak podanego rabatu ->
          odpowiedź z pytaniem o rabat.
      approval_request -> update_request(state["request"], turn) rozpoczyna albo
          wznawia CYKL ŻYCIA wniosku, w jednym miejscu:
          - zachowaj "approvals" tylko wtedy, gdy wniosek się nie zmienił ORAZ każda
            wymagana rola już zatwierdziła (role wymagane dla tego wniosku policz
            ponownie przez required_approvers: "decision" z poprzedniej tury jest już
            wyczyszczona w understand); w przeciwnym razie (nowe warunki albo
            ponowne złożenie po odrzuceniu lub anulowaniu) "approvals" staje się {}
            – nowy cykl;
          - ustaw "status" od nowa: "pending_clarification", gdy brakuje marży (a towar
            nie jest wyprzedażą końcówek), w przeciwnym razie "pending_approval";
          potem (krok 3) required_approvers -> "decision". ValueError z update_request
          albo z reguł -> status "error" z komunikatem jako odpowiedzią; nic innego
          się nie zmienia.
      other -> krótka odpowiedź, bez wyszukiwania i bez wywołania LLM-a; status
          "answered".
      error -> odpowiedź z prośbą o przeformułowanie; status "error".
    - Każda gałąź dodaje do "messages" jedną odpowiedź AIMessage i kończy turę.
    - Skompiluj graf z podanym checkpointerem (do wypróbowania grafu: new_checkpointer()
      z helpers/workflow.py, checkpointer w pamięci, który zna typy workflow).
    Wskazówka projektowa (krok 4 od niej zależy): krok 4 używa tych węzłów ponownie
    i pyta o brakującą marżę PO aktualizacji wniosku, a PRZED decyzją (do podjęcia decyzji
    potrzebna jest marża). Dlatego aktualizacja wniosku powinna być jednym węzłem, który
    NIE dodaje odpowiedzi, a decyzja z odpowiedzią – drugim. W kroku 4 tura z wnioskiem
    o akceptację może wtedy mieć więcej niż jedną odpowiedź (decyzję, a potem wynik
    akceptacji); zasada jednej odpowiedzi powyżej dotyczy tego grafu.

ZALECANE NARZĘDZIA
    StateGraph, START, END, add_conditional_edges z langgraph.graph;
    AIMessage. Przykłady: „Przybornik” w mini_project_3/README.md.

NA KONIEC SPRAWDŹ KOD POLECENIEM
    uv run pytest mini_project_3/tests/test_step3_conversation_graph.py -v
"""

from langchain_core.messages import AIMessage
from langgraph.graph import END, START, StateGraph

from helpers.workflow import CopilotDeps, CopilotState, Decision, DiscountRequest
from mini_project_2.src.step2_answer_question import answer_question
from mini_project_3.src.step1_required_approvers import required_approvers
from mini_project_3.src.step2_understand_turn import FIELDS, understand_turn, update_request


def _reply(text: str, *, status: str = "answered", **updates) -> dict:
    return {"messages": [AIMessage(text)], "status": status, **updates}


def _validation_error(error: ValueError) -> dict:
    return _reply(str(error), status="error", error=str(error))


def _decision_text(decision: Decision) -> str:
    return "\n".join(
        [f"Wymagane zgody: {', '.join(decision.approvers)}.", *decision.reasons]
    )


def conversation_nodes(deps: CopilotDeps) -> dict:
    def understand(state: CopilotState) -> dict:
        messages = state["messages"]
        interpreted = understand_turn(
            messages[:-1], messages[-1].content, deps.llm, deps.config
        )
        return {"turn": interpreted, "decision": None, "record": None, "error": None}

    def answer_documents(state: CopilotState) -> dict:
        failure = "Nie udało się odpowiedzieć na pytanie o dokumenty. Spróbuj ponownie."
        try:
            record = answer_question(
                state["turn"].standalone, deps.store, deps.llm, deps.config
            )
        except Exception as exc:
            return _reply(failure, status="error", error=str(exc))

        if record.error or record.output is None:
            return _reply(
                failure,
                status="error",
                error=record.error or "Model nie zwrócił odpowiedzi",
                record=record.model_dump(),
            )
        return _reply(record.output.answer, record=record.model_dump())

    def answer_policy(state: CopilotState) -> dict:
        request = DiscountRequest(
            **state["turn"].model_dump(include=FIELDS, exclude_none=True)
        )
        if request.discount_pct is None:
            return _reply("Jaki rabat mam sprawdzić? Podaj jego wysokość w procentach.")
        try:
            decision = required_approvers(request, deps.config)
        except ValueError as exc:
            return _validation_error(exc)
        return _reply(_decision_text(decision), decision=decision)

    def update(state: CopilotState) -> dict:
        current = state.get("request")
        try:
            request = update_request(current, state["turn"])
            decision = required_approvers(request, deps.config)
        except ValueError as exc:
            return _validation_error(exc)

        approvals = state.get("approvals", {})
        unchanged = state["turn"].request_action != "new" and request == current
        fully_approved = all(
            approvals.get(role) == "approved" for role in decision.approvers
        )
        needs_margin = request.margin_after_pct is None and not request.clearance
        return {
            "request": request,
            "approvals": approvals if unchanged and fully_approved else {},
            "status": "pending_clarification" if needs_margin else "pending_approval",
        }

    def decide(state: CopilotState) -> dict:
        try:
            decision = required_approvers(state["request"], deps.config)
        except ValueError as exc:
            return _validation_error(exc)
        return _reply(
            _decision_text(decision), status=state["status"], decision=decision
        )

    def other(state: CopilotState) -> dict:
        return _reply("W czym mogę pomóc w sprawie dokumentów lub rabatów?")

    def error(state: CopilotState) -> dict:
        message = "Nie udało się zrozumieć wiadomości. Przeformułuj ją."
        return _reply(message, status="error", error=message)

    return {
        "understand": understand,
        "answer_documents": answer_documents,
        "answer_policy": answer_policy,
        "update_request": update,
        "decide": decide,
        "other": other,
        "error": error,
    }


def build_conversation_graph(deps: CopilotDeps, checkpointer):
    nodes = conversation_nodes(deps)
    graph = StateGraph(CopilotState)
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
    graph.add_conditional_edges(
        "update_request",
        lambda state: "error" if state["status"] == "error" else "decide",
        {"error": END, "decide": "decide"},
    )
    for name in nodes:
        if name not in {"understand", "update_request"}:
            graph.add_edge(name, END)

    return graph.compile(checkpointer=checkpointer)
