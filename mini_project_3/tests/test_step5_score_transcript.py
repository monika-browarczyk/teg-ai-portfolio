import copy
import math

import pytest

from mini_project_3.src.step5_score_transcript import score_transcript


def entry(kind="approval_request", request=None, approvers=None, pauses=(), status="approved", **turn_fields):
    return {"user": "u", "turn": {"kind": kind, **turn_fields}, "request": request, "approvers": approvers,
            "pauses": [list(p) for p in pauses], "status": status}


def test_each_stage_is_scored_separately():
    turns = [entry(request={"revision": 1, "discount_pct": 14.0}, approvers=["Dyrektor handlowy"],
                   pauses=[["approval", "Dyrektor handlowy"]], discount_pct=14.0),
             entry(kind="policy_question", approvers=["CEO", "CFO"], status="answered", discount_pct=22.0)]
    gold = [{"kind": "approval_request", "fields": {"discount_pct": 14}, "request": {"revision": 1, "discount_pct": 14},
             "approvers": ["Dyrektor handlowy"], "pauses": [["approval", "Dyrektor handlowy"]], "status": "approved"},
            {"kind": "approval_request", "fields": {"discount_pct": 22.004}, "approvers": ["CEO", "CFO"], "pauses": [],
             "status": "answered"}]
    s = score_transcript(turns, gold)
    assert s["route"] == [1, 2], "druga tura trafiła do pytań o politykę zamiast do wniosków o akceptację"
    assert s["fields"] == [2, 2], "22.0 i 22.004 są równe (różnica < 0.01)"
    assert s["request"] == [1, 1], "ocenia się tylko tury, których wzorzec zawiera 'request'"
    assert s["approvers"] == [2, 2] and s["pauses"] == [2, 2] and s["status"] == [2, 2]
    assert s["details"][1]["wrong"] == ["route"]


def test_failures_stay_in_the_denominators():
    turns = [entry(kind="error", request=None, approvers=None, pauses=(), status="error")]
    gold = [{"kind": "approval_request", "request": {"revision": 1}, "approvers": ["CFO"], "pauses": [["approval", "CFO"]],
             "status": "approved"}]
    s = score_transcript(turns, gold)
    assert s["route"] == [0, 1] and s["request"] == [0, 1] and s["approvers"] == [0, 1]
    assert s["errors"] == 1


@pytest.mark.parametrize("turns, gold", [([entry()], []), ([], [{}])])
def test_lengths_must_match(turns, gold):
    with pytest.raises(ValueError):
        score_transcript(turns, gold)


@pytest.mark.parametrize(
    "actual, expected, matches",
    [
        (22, 22.004, True),
        (22, 22.009, True),
        (9, 9.01, False),
        (9.01, 9, False),
        (0, 0.01, False),
        (0, 0.009, True),
        (-7, -7.005, True),
        (14, 14.011, False),
        (math.nan, 14, False),
        (math.inf, math.inf, False),
        (-math.inf, -math.inf, False),
    ],
)
def test_numeric_tolerance_is_strict_and_rejects_nonfinite_values(
    actual, expected, matches
):
    turns = [entry(request={"margin_after_pct": actual}, margin_after_pct=actual)]
    gold = [
        {
            "fields": {"margin_after_pct": expected},
            "request": {"margin_after_pct": expected},
        }
    ]
    score = score_transcript(turns, gold)
    assert score["fields"] == [int(matches), 1]
    assert score["request"] == [int(matches), 1]


@pytest.mark.parametrize(
    "actual, expected, matches",
    [
        (True, 1, False),
        (False, 0, False),
        (1, True, False),
        (0, False, False),
        (True, True, True),
        (False, False, True),
    ],
)
def test_boolean_flags_are_not_numeric_values(actual, expected, matches):
    score = score_transcript(
        [entry(strategic_account=actual)],
        [{"fields": {"strategic_account": expected}}],
    )
    assert score["fields"] == [int(matches), 1]


@pytest.mark.parametrize(
    "values, matches", [({}, False), ({"margin_after_pct": None}, True)]
)
def test_missing_field_does_not_equal_explicit_null(values, matches):
    score = score_transcript(
        [entry(request=values, **values)],
        [
            {
                "fields": {"margin_after_pct": None},
                "request": {"margin_after_pct": None},
            }
        ],
    )
    assert score["fields"] == [int(matches), 1]
    assert score["request"] == [int(matches), 1]


def test_missing_objects_fail_even_an_empty_field_projection():
    score = score_transcript(
        [{"user": "pominięta tura", "turn": None, "request": None, "status": "error"}],
        [{"fields": {}, "request": {}}],
    )
    assert score["fields"] == [0, 1]
    assert score["request"] == [0, 1]
    assert score["errors"] == 1


def test_all_expected_fields_must_match_and_extra_fields_are_ignored():
    score = score_transcript(
        [
            entry(
                discount_pct=14,
                strategic_account=False,
                request={"revision": 1, "discount_pct": 14, "customer": "Klient A"},
            )
        ],
        [
            {
                "fields": {"discount_pct": 14, "strategic_account": True},
                "request": {"revision": 1},
            }
        ],
    )
    assert score["fields"] == [0, 1]
    assert score["request"] == [1, 1]
    assert score["details"][0]["wrong"] == ["fields"]


def test_approvers_and_pauses_must_preserve_order():
    score = score_transcript(
        [
            entry(
                approvers=["CFO", "CEO"],
                pauses=[["approval", "CFO"], ["approval", "CEO"]],
            )
        ],
        [
            {
                "approvers": ["CEO", "CFO"],
                "pauses": [["approval", "CEO"], ["approval", "CFO"]],
            }
        ],
    )
    assert score["approvers"] == [0, 1]
    assert score["pauses"] == [0, 1]
    assert score["details"][0]["wrong"] == ["approvers", "pauses"]


@pytest.mark.parametrize(
    "kind, status, errors",
    [
        ("error", "error", 1),
        ("error", "answered", 1),
        ("other", "error", 1),
        ("other", "answered", 0),
    ],
)
def test_errors_are_counted_once_even_without_scored_dimensions(kind, status, errors):
    score = score_transcript([entry(kind=kind, status=status)], [{}])
    assert score["errors"] == errors
    for dimension in ("route", "fields", "request", "approvers", "pauses", "status"):
        assert score[dimension] == [0, 0]
    assert score["details"] == [{"user": "u", "wrong": []}]


def test_details_include_every_turn_and_only_its_failed_dimensions():
    failed = entry(kind="other", discount_pct=7, approvers=[], status="error")
    failed["user"] = "Błędnie obsłużona wiadomość"
    score = score_transcript(
        [failed, entry(kind="other", status="answered")],
        [
            {
                "kind": "approval_request",
                "fields": {"discount_pct": 8},
                "request": {"revision": 1},
                "approvers": ["CFO"],
                "pauses": [["approval", "CFO"]],
                "status": "approved",
            },
            {"status": "answered"},
        ],
    )
    assert score["details"] == [
        {
            "user": "Błędnie obsłużona wiadomość",
            "wrong": ["route", "fields", "request", "approvers", "pauses", "status"],
        },
        {"user": "u", "wrong": []},
    ]
    assert score["route"] == [0, 1]
    assert score["status"] == [1, 2]
    assert score["errors"] == 1


def test_scoring_does_not_mutate_inputs_or_score_unspecified_dimensions():
    turns = [entry(discount_pct=14, request={"revision": 1, "discount_pct": 14})]
    gold = [{"fields": {"discount_pct": 14}, "note": "Nieoceniane metadane"}]
    original_turns = copy.deepcopy(turns)
    original_gold = copy.deepcopy(gold)
    score = score_transcript(turns, gold)
    assert turns == original_turns
    assert gold == original_gold
    assert score["fields"] == [1, 1]
    assert score["request"] == [0, 0]
    assert "note" not in score


def test_empty_transcript_has_zero_counts():
    assert score_transcript([], []) == {
        "route": [0, 0],
        "fields": [0, 0],
        "request": [0, 0],
        "approvers": [0, 0],
        "pauses": [0, 0],
        "status": [0, 0],
        "errors": 0,
        "details": [],
    }
