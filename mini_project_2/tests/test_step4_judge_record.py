from helpers.records import ContextItem, Verdict
from mini_project_2.src.step4_judge_record import judge_record
from mini_project_2.tests.conftest import FakeStructuredLLM, gold, record


def test_judge_prompt_holds_everything_it_needs():
    llm = FakeStructuredLLM(Verdict(correct=True, grounded=True, reason="Podaje CFO."))
    rec = record("Zatwierdza CFO [TST-001].", ["TST-001"], context_text="Wyjazdy zagraniczne wymagają zgody CFO.")
    g = gold(reference="Wzorzec: wyjazdy zagraniczne zatwierdza CFO.")
    v = judge_record(rec, g, llm)
    assert v == {"correct": True, "grounded": True, "reason": "Podaje CFO.", "error": None}
    assert llm.schemas == [Verdict], "użyj structured output z gotowym schematem Verdict"
    prompt = llm.prompts[0]
    for part, name in [(rec.question, "pytanie"), ("Wyjazdy zagraniczne wymagają zgody CFO.", "zapisany kontekst"),
                       ("Zatwierdza CFO [TST-001].", "odpowiedź"), (g.reference, "odpowiedź wzorcową")]:
        assert part in prompt, f"prompt sędziego musi zawierać {name}"


def test_only_answered_records_are_judged():
    llm = FakeStructuredLLM(Verdict(correct=True, grounded=True, reason="x"))
    empty = {"correct": None, "grounded": None, "reason": None, "error": None}
    assert judge_record(record("Brak tej informacji w dokumentach.", answerable=False), gold(), llm) == empty
    assert judge_record(record(error="bad JSON"), gold(), llm) == empty
    assert llm.prompts == [], "nie wywołuj LLM-a dla odmów ani nieudanych rekordów"


def test_a_judge_failure_is_recorded_not_raised():
    v = judge_record(record("CFO.", ["TST-001"]), gold(), FakeStructuredLLM(error=ValueError("bad JSON")))
    assert v["error"] and v["correct"] is None
    v = judge_record(record("CFO.", ["TST-001"]), gold(), FakeStructuredLLM(result=None))
    assert v["error"] and v["correct"] is None


def test_an_error_record_with_an_answer_does_not_call_the_judge():
    llm = FakeStructuredLLM(Verdict(correct=True, grounded=True, reason="x"))

    result = judge_record(record("CFO.", error="timeout"), gold(), llm)

    assert result == {"correct": None, "grounded": None, "reason": None, "error": None}
    assert llm.schemas == []
    assert llm.prompts == []


def test_all_context_items_are_preserved_in_order_without_changing_the_record():
    rec = record("CFO.", ["TST-001"])
    rec.context.append(
        ContextItem(
            doc_id="TST-002",
            chunk_id="TST-002#ctx001",
            text="Drugi dokument.\n\nDokładny tekst ze spacjami.  ",
        )
    )
    before = rec.model_copy(deep=True)
    llm = FakeStructuredLLM(Verdict(correct=True, grounded=True, reason="Poprawna."))

    result = judge_record(rec, gold(), llm)

    assert result["error"] is None
    assert len(llm.prompts) == 1
    prompt = llm.prompts[0]
    assert prompt.index(rec.context[0].text) < prompt.index(rec.context[1].text)
    assert all(item.doc_id in prompt and item.chunk_id in prompt for item in rec.context)
    assert rec == before


def test_false_verdicts_are_preserved():
    llm = FakeStructuredLLM(
        Verdict(correct=False, grounded=False, reason="Odpowiedź przeczy dokumentom.")
    )

    result = judge_record(record("CEO.", ["TST-001"]), gold(), llm)

    assert result == {
        "correct": False,
        "grounded": False,
        "reason": "Odpowiedź przeczy dokumentom.",
        "error": None,
    }


def test_a_dictionary_is_not_accepted_as_a_verdict():
    llm = FakeStructuredLLM(
        result={"correct": True, "grounded": True, "reason": "x"}
    )

    result = judge_record(record("CFO."), gold(), llm)

    assert result["error"]
    assert result["correct"] is None
    assert result["grounded"] is None
    assert result["reason"] is None


def test_unsupported_structured_output_is_recorded_as_an_error():
    class UnsupportedStructuredLLM:
        def with_structured_output(self, schema):
            raise NotImplementedError("structured output niedostępny")

    result = judge_record(record("CFO."), gold(), UnsupportedStructuredLLM())

    assert result == {
        "correct": None,
        "grounded": None,
        "reason": None,
        "error": "NotImplementedError: structured output niedostępny",
    }
