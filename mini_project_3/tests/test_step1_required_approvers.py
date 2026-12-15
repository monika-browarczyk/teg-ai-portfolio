import copy
import math

import pytest

from helpers.workflow import DiscountRequest
from mini_project_3.src.step1_required_approvers import required_approvers
from mini_project_3.tests.conftest import config_with_policy

R = DiscountRequest

# Sprawdzone ręcznie według kursowej interpretacji course-v1 (README, „Polityka rabatowa jako kod”).
CASES = [
    (R(discount_pct=5, margin_after_pct=10), ["Przedstawiciel handlowy"]),
    (R(discount_pct=5.01, margin_after_pct=10), ["Regionalny kierownik sprzedaży"]),
    (R(discount_pct=12, margin_after_pct=10), ["Regionalny kierownik sprzedaży"]),
    (R(discount_pct=12.01, margin_after_pct=10), ["Dyrektor handlowy"]),
    (R(discount_pct=20, margin_after_pct=10), ["Dyrektor handlowy"]),
    (R(discount_pct=20.01, margin_after_pct=10), ["CEO", "CFO"]),
    (R(discount_pct=8, margin_after_pct=9), ["Regionalny kierownik sprzedaży"]),
    (R(discount_pct=8, margin_after_pct=8.99), ["Regionalny kierownik sprzedaży", "CFO"]),
    (R(discount_pct=3, margin_after_pct=7), ["Przedstawiciel handlowy", "CFO"]),
    (R(discount_pct=15, competitor_offer=True, margin_after_pct=10), ["Regionalny kierownik sprzedaży"]),
    (R(discount_pct=15.01, competitor_offer=True, margin_after_pct=10), ["Dyrektor handlowy"]),
    (R(discount_pct=25, strategic_account=True, margin_after_pct=10), ["Dyrektor handlowy"]),
    (R(discount_pct=25.01, strategic_account=True, margin_after_pct=10), ["CEO", "CFO"]),
    (R(discount_pct=35, clearance=True, margin_after_pct=4), ["Regionalny kierownik sprzedaży"]),
    (R(discount_pct=35.01, clearance=True, margin_after_pct=10), ["CEO", "CFO"]),
    (R(discount_pct=3, strategic_account=True, margin_after_pct=10), ["Przedstawiciel handlowy"]),
    (R(discount_pct=22, margin_after_pct=10), ["CEO", "CFO"]),
    (R(discount_pct=22, strategic_account=True, margin_after_pct=7), ["Dyrektor handlowy", "CFO"]),
    (R(discount_pct=14, strategic_account=True, competitor_offer=True, margin_after_pct=7), ["Regionalny kierownik sprzedaży", "CFO"]),
    (R(discount_pct=30, clearance=True, margin_after_pct=4), ["Regionalny kierownik sprzedaży"]),
    (R(discount_pct=36, clearance=True, margin_after_pct=4), ["CEO", "CFO"]),
    (R(discount_pct=25, margin_after_pct=5), ["CEO", "CFO"]),
]


@pytest.mark.parametrize("request_, expected", CASES, ids=[f"{c[0].discount_pct}%-{i}" for i, c in enumerate(CASES)])
def test_hand_checked_cases(request_, expected, config):
    decision = required_approvers(request_, config)
    assert decision.approvers == expected, f"{request_.model_dump()} -> oczekiwano {expected}, jest {decision.approvers}"


def test_decision_carries_reasons_and_version(config):
    decision = required_approvers(R(discount_pct=22, strategic_account=True, margin_after_pct=7), config)
    assert decision.version == config.get("policy.version")
    assert len(decision.reasons) >= 3, "jedno uzasadnienie na każdą regułę, która wpłynęła na wynik (przedział, wyjątek, minimalna marża)"
    assert decision.margin_checked is True


def test_missing_margin_means_floor_not_checked(config):
    decision = required_approvers(R(discount_pct=8), config)
    assert decision.approvers == ["Regionalny kierownik sprzedaży"] and decision.margin_checked is False


@pytest.mark.parametrize(
    "field, value",
    [
        ("discount_pct", None),
        ("discount_pct", math.nan),
        ("discount_pct", math.inf),
        ("discount_pct", -math.inf),
        ("discount_pct", 101),
        ("discount_pct", -1),
        ("margin_after_pct", 150),
        ("margin_after_pct", -101),
        ("margin_after_pct", math.nan),
        ("margin_after_pct", math.inf),
    ],
)
def test_invalid_input_raises(field, value, config):
    fields = {"discount_pct": 10, "margin_after_pct": 10, field: value}
    with pytest.raises(ValueError, match=field):
        required_approvers(R(**fields), config)


def test_numbers_come_from_config(config):
    stricter = config_with_policy(config, margin_floor=10)
    assert required_approvers(R(discount_pct=8, margin_after_pct=9.5), stricter).approvers == ["Regionalny kierownik sprzedaży", "CFO"], \
        "czytaj margin_floor (a także przedziały i wyjątki) z config.get('policy')"


@pytest.mark.parametrize(
    "discount, margin, expected",
    [
        (0, -100, ["Przedstawiciel handlowy", "CFO"]),
        (100, 100, ["CEO", "CFO"]),
    ],
)
def test_percentage_bounds_are_inclusive(discount, margin, expected, config):
    decision = required_approvers(R(discount_pct=discount, margin_after_pct=margin), config)
    assert decision.approvers == expected


@pytest.mark.parametrize(
    "discount, expected",
    [(4.01, ["Kierownik", "Finanse"]), (22, ["Dyrektor", "Finanse"])],
)
def test_custom_policy_roles_limits_and_version(discount, expected, config):
    custom = config_with_policy(
        config,
        bands=[
            {"up_to": 4, "roles": ["Sprzedawca"]},
            {"up_to": 10, "roles": ["Kierownik"]},
            {"up_to": 18, "roles": ["Dyrektor"]},
            {"up_to": 100, "roles": ["Zarząd", "Finanse"]},
        ],
        exceptions={"strategic_account": {"cap": 22, "roles": ["Dyrektor"]}},
        margin_floor=11,
        floor_role="Finanse",
        version="test-v2",
    )
    decision = required_approvers(
        R(discount_pct=discount, margin_after_pct=10, strategic_account=True), custom
    )
    assert decision.approvers == expected
    assert decision.version == "test-v2"


def test_clearance_margin_exemption_survives_discount_cap(config):
    bands = copy.deepcopy(config.get("policy.bands"))
    bands[-1]["roles"] = ["CEO"]
    custom = config_with_policy(config, bands=bands)
    decision = required_approvers(
        R(discount_pct=36, margin_after_pct=4, clearance=True), custom
    )
    assert decision.approvers == ["CEO"]
    assert decision.margin_checked is True


def test_low_margin_is_explained_when_cfo_already_required(config):
    decision = required_approvers(R(discount_pct=25, margin_after_pct=5), config)
    assert decision.approvers == ["CEO", "CFO"]
    assert any("marża" in reason and "CFO" in reason for reason in decision.reasons)


def test_request_and_policy_are_not_mutated(config):
    request_ = R(discount_pct=8, margin_after_pct=7)
    original_request = request_.model_dump()
    original_policy = copy.deepcopy(config.get("policy"))
    required_approvers(request_, config)
    assert request_.model_dump() == original_request
    assert config.get("policy") == original_policy
    decision = required_approvers(R(discount_pct=8, margin_after_pct=10), config)
    assert decision.approvers == ["Regionalny kierownik sprzedaży"]
