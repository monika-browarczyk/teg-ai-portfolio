"""KROK 1: Polityka rabatowa jako kod

CEL
    Ustal, kto musi zatwierdzić rabat, dokładnie według kursowej interpretacji
    polityki rabatowej POL-001. Zwykłym kodem, bez LLM: model tylko odczyta
    wiadomość menedżera (krok 2), a reguły stosujesz tutaj, za każdym razem
    tak samo i z wypisanym uzasadnieniem.

WYNIK
    required_approvers(request, config) zwraca Decision (helpers/workflow.py):

        required_approvers(DiscountRequest(discount_pct=7, margin_after_pct=8), config)
        -> Decision(approvers=['Regionalny kierownik sprzedaży', 'CFO'],
                    reasons=['rabat 7% mieści się w przedziale do 12%; zatwierdza: Regionalny kierownik sprzedaży (tabela POL-001)',
                             'marża 8% jest niższa od minimalnej (9%); dochodzi: CFO (minimalna marża, POL-001)'],
                    margin_checked=True, version='course-v1')

    (brzmienie uzasadnień zależy od ciebie; testy sprawdzają osoby zatwierdzające)

WYMAGANIA (sprawdzają je testy) – kursowa interpretacja „course-v1”
    Wartości odczytaj z config.get("policy"): bands, exceptions, margin_floor,
    floor_role, version. Potem, w tej kolejności:
    1. Zwykły przedział: pierwszy przedział, którego up_to jest >= rabatu
       (5% -> przedział do 5%; 5,01% -> następny). Jego role to podstawowe
       osoby zatwierdzające.
    2. Wyjątki, które mają zastosowanie: flaga ma wartość True ORAZ rabat
       nie przekracza limitu wyjątku (cap).
    3. Wybierany jest najniższy uprawniony poziom. Porównaj podstawowy przedział z rolami
       każdego mającego zastosowanie wyjątku według poziomu uprawnień, czyli pozycji
       ich przedziału w config["bands"] (przedstawiciel handlowy najniżej, CEO + CFO
       najwyżej). Wyjątek może obniżyć poziom uprawnień, ale nigdy go nie podnosi:
       rabat 3% dla klienta strategicznego nadal zatwierdza przedstawiciel handlowy.
    4. Minimalna marża: jeśli margin_after_pct jest niższa niż margin_floor (równo
       9% wystarcza), a towar NIE jest objęty wyprzedażą końcówek, dodaj floor_role (CFO)
       na końcu listy, o ile jeszcze go na niej nie ma. Wyprzedaż końcówek jest
       zwolniona z minimalnej marży także powyżej swojego limitu rabatu.
    5. margin_checked ma wartość False, gdy margin_after_pct to None (nie dało się
       sprawdzić minimalnej marży); wtedy reguła minimalnej marży nie dodaje osoby zatwierdzającej.
    6. Każda reguła, która wpłynęła na wynik, dodaje jedną pozycję do reasons
       (marża poniżej minimalnej jest zawsze wyjaśniona, nawet gdy floor_role
       i tak jest już na liście); version to config["version"].
    Nieprawidłowe dane: ValueError z nazwą pola. Dotyczy to rabatu, którego brak,
    który nie jest skończoną liczbą albo wychodzi poza zakres 0–100, oraz marży
    spoza zakresu -100–100 lub nieskończonej.

ZALECANE NARZĘDZIA
    Zwykły Python; math.isfinite. Przykłady: „Przybornik” w mini_project_3/README.md.

NA KONIEC SPRAWDŹ KOD POLECENIEM
    uv run pytest mini_project_3/tests/test_step1_required_approvers.py -v
"""

import math

from helpers.config import Config
from helpers.text_pl import number
from helpers.workflow import Decision, DiscountRequest

EXCEPTION_NAMES = {
    "clearance": "wyprzedaż końcówek",
    "strategic_account": "klient strategiczny",
    "competitor_offer": "oferta konkurencji",
}


def _validate_percentage(value: float | None, field: str, minimum: float) -> None:
    if value is None or not math.isfinite(value) or not minimum <= value <= 100:
        raise ValueError(
            f"{field} musi być skończoną liczbą z zakresu {number(minimum)}–100"
        )


def required_approvers(request: DiscountRequest, config: Config) -> Decision:
    discount = request.discount_pct
    margin = request.margin_after_pct
    _validate_percentage(discount, "discount_pct", 0)
    if margin is not None:
        _validate_percentage(margin, "margin_after_pct", -100)

    policy = config.get("policy")
    bands = policy["bands"]
    base_level, base_band = next(
        (level, band)
        for level, band in enumerate(bands)
        if discount <= band["up_to"]
    )
    role_levels = {
        role: level for level, band in enumerate(bands) for role in band["roles"]
    }
    choices = [(base_level, None, base_band)]
    for name, exception in policy["exceptions"].items():
        if getattr(request, name) and discount <= exception["cap"]:
            level = max(role_levels[role] for role in exception["roles"])
            choices.append((level, name, exception))

    _, exception_name, selected_rule = min(choices, key=lambda choice: choice[0])
    approvers = list(selected_rule["roles"])
    reasons = [
        f"rabat {number(discount)}% mieści się w przedziale do "
        f"{number(base_band['up_to'])}%; zatwierdza: "
        f"{', '.join(base_band['roles'])} (tabela POL-001)"
    ]
    if exception_name is not None:
        reasons.append(
            f"{EXCEPTION_NAMES[exception_name]} pozwala na rabat do "
            f"{number(selected_rule['cap'])}%; zatwierdza: "
            f"{', '.join(approvers)} (wyjątek POL-001)"
        )

    if margin is None:
        reasons.append("brak margin_after_pct; minimalna marża nie została sprawdzona")
    elif margin < policy["margin_floor"]:
        if request.clearance:
            reasons.append("wyprzedaż końcówek jest zwolniona z minimalnej marży (POL-001)")
        else:
            floor_role = policy["floor_role"]
            if floor_role not in approvers:
                approvers.append(floor_role)
            reasons.append(
                f"marża {number(margin)}% jest niższa od minimalnej "
                f"({number(policy['margin_floor'])}%); wymagana zgoda: "
                f"{floor_role} (minimalna marża, POL-001)"
            )

    return Decision(
        approvers=approvers,
        reasons=reasons,
        margin_checked=margin is not None,
        version=policy["version"],
    )
