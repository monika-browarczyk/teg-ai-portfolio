# TEG — moje miniprojekty AI

Repozytorium do rozwijania własnych rozwiązań z przedmiotu **Technologie Generatywne** i dokumentowania postępów w portfolio.

**Źródło materiałów:** [wodecki/TEG_PL_Project_2026](https://github.com/wodecki/TEG_PL_Project_2026), autor repozytorium źródłowego: Andrzej Wodecki. Materiały kursowe, dane, testy i szkielety zadań pochodzą z tego repozytorium. Implementacje ukończonych kroków znajdują się w folderach `mini_project_1/src/`, `mini_project_2/src/` oraz `mini_project_3/src/`. Oryginalna instrukcja kursowa znajduje się poniżej.

## Aktualny stan

**Kod Miniprojektów 1–3 jest ukończony i sprawdzony lokalnie.** Łącznie przechodzi 285 testów; opcjonalny moduł testów DeepEval jest pominięty bez tego dodatku. Programy `check.py` zaliczają odpowiednio 14/14, 11/11 i 8/8 sprawdzeń. Rzeczywiste wywołania LLM-a pozostają do weryfikacji. Miniprojekty 4–5 nadal zawierają niezaimplementowane funkcje, więc pełny zestaw testów całego repozytorium nie jest jeszcze zaliczony.

| Projekt | Zakres | Stan |
|---|---|---|
| [1](mini_project_1/README.md) | Dokumenty, tokeny, embeddingi i wyszukiwanie semantyczne | Kod ukończony; 50/50 testów; rzeczywisty LLM do sprawdzenia |
| [2](mini_project_2/README.md) | RAG i ewaluacja odpowiedzi | Kod ukończony; 52 testy zaliczone; rzeczywisty LLM do sprawdzenia |
| [3](mini_project_3/README.md) | Grafy, rozmowa i akceptacja decyzji | Kod ukończony; 183 testy zaliczone; rzeczywisty LLM do sprawdzenia |
| [4](mini_project_4/README.md) | Agent z narzędziami | Do realizacji |
| [5](mini_project_5/README.md) | MCP i asystent | Do realizacji |

## Quiz do nauki

Otwórz [interaktywny quiz RAG](quiz/index.html) w przeglądarce. Zawiera 180 pytań z 12 tematów RAG na trzech poziomach: podstawowym, średnim i zaawansowanym (po 60 pytań na poziom). Obejmuje przygotowanie danych, chunking, embeddingi, indeksowanie, wyszukiwanie, reranking, generowanie, ewaluację, bezpieczeństwo i utrzymanie produkcyjne. Możesz wybrać poziom, temat, długość sesji oraz tryb nauki lub egzaminu. Quiz zapisuje postęp lokalnie i pozwala powtórzyć błędne pytania. Działa bez serwera, API i płatnego modelu; odnośniki do zewnętrznych źródeł wymagają internetu. Jest materiałem do ćwiczeń, nie oficjalnym testem Edux.

## Miniprojekt 1 — implementacja i wyniki

Zaimplementowano wczytywanie dokumentów z walidacją metadanych, liczenie tokenów i kosztów, podział na chunki, embeddingi z cache dokumentów i pytań, bazę wektorową z filtrowaniem oraz podobieństwo kosinusowe. Integracja LLM obsługuje OpenAI, OpenRouter i Ollamę oraz odczytuje zużycie tokenów z odpowiedzi dostawcy.

Weryfikacja lokalna: **2026-11-21**, Python 3.12.8 i zależności z `uv.lock`.

| Sprawdzenie | Wynik |
|---|---|
| Wszystkie testy `mini_project_1/tests` | **50/50 zaliczonych** |
| Program `check.py`, w tym pipeline i raport | **14/14 zaliczonych** |
| Dokumenty / tokeny dokumentów łącznie | 18 / 8762 |
| Chunki / średnia długość / maksymalna długość | 47 / 603,7 znaku / 798 znaków |
| Wektory chunków i pytań dostępne w cache | 47 + 10, po 1536 wymiarów |
| Hit@1 / hit@3 dla 10 pytań kursowych | 0,9 / 0,9 |
| Szacowany koszt miesięczny: wyszukany kontekst / cały korpus | 17,78 USD / 69,86 USD |

Hit@k oznacza obecność właściwego dokumentu wśród pierwszych k wyników wyszukiwania. Nie mierzy poprawności odpowiedzi LLM-a. Q10, wskazujące dostawcę samym kodem `SUP-114`, nie znajduje właściwego dokumentu w top 3 — to ograniczenie wyszukiwania semantycznego widoczne także w przebiegu referencyjnym.

Koszty są symulacją scenariusza z `config.yaml`: 400 pytań dziennie, 21 dni roboczych, 350 tokenów odpowiedzi i ustalone ceny kursowe z października 2026 r. Nie są poniesionym wydatkiem ani aktualnym cennikiem dostawcy.

Testy LLM-a korzystają z atrap. Odczyt wszystkich 47 wektorów chunków i 10 wektorów pytań potwierdzono modelem zabraniającym nowych obliczeń. Nie wykonano prawdziwego wywołania LLM-a; brak potwierdzenia odpowiedzi dostawcy i rzeczywistego zużycia tokenów. Zaliczenie Edux pozostaje niepotwierdzone.

Pipeline zapisuje lokalnie `mini_project_1/output/report.json` oraz `chunks.jsonl`. Wyniki można odtworzyć poleceniami poniżej; folder `output/` jest wykluczony z Gita.

## Miniprojekt 2 — implementacja i wyniki

Zaimplementowano cztery kroki: chunki z tytułem dokumentu i nazwą sekcji, odpowiedzi w schemacie `Answer` z zapisem dokładnego kontekstu w `RunRecord`, deterministyczną ocenę dowodów, faktów, cytowań i odmów oraz sędziego LLM ze schematem `Verdict`. Błędy modelu są zapisywane w rekordzie lub werdykcie, a nie traktowane jako trafne odmowy.

Weryfikacja lokalna: **2026-12-05**, Python 3.12.8 i zależności z `uv.lock`.

| Sprawdzenie | Wynik |
|---|---|
| Testy `mini_project_2/tests` | **52 zaliczone**; opcjonalny moduł DeepEval pominięty |
| Łączne testy Miniprojektów 1–2 | **102 zaliczone**, 1 pominięcie modułu DeepEval |
| Program `mini_project_2/src/check.py` | **11/11 zaliczonych sprawdzeń** |
| Dane porównania wyszukiwania | 18 dokumentów, 10 pytań z odpowiedzią w korpusie, top 3 |

| Metryka porównania offline | Chunki MP1 | Sekcje z tytułem i kontekstem |
|---|---|---|
| Liczba chunków | 47 | 87 |
| Hit@1 / hit@3 | 9/10 / 9/10 | 9/10 / 9/10 |
| Komplet fraz dowodowych | 9/10 | 8/10 |
| Średnia liczba tokenów promptu | 850,3 | 610,4 |

Zmiana podziału skróciła prompty, ale nie poprawiła hit@k. M03 nadal nie znajduje umowy wskazanej kodem `SUP-114`. Przy M10 wyszukiwanie znajduje właściwy dokument, lecz pomija sekcję wymieniającą dostarczane produkty. To pokazuje, dlaczego obecność trafnego dokumentu i komplet dowodów mierzymy osobno.

Testy odpowiedzi i sędziego używają atrap. Potwierdzają schematy, zapis kontekstu i obsługę błędów; nie potwierdzają jakości ocen ani odpowiedzi rzeczywistego LLM-a. Nie wykonano przebiegu `answer_questions.py` z prawdziwym dostawcą, porównania na żywo z DeepEval ani weryfikacji zaliczenia Edux. Pominięcie DeepEval wynika z braku opcjonalnego dodatku, nie z nieudanego testu.

Raport porównania powstaje lokalnie w `mini_project_2/output/retrieval_report.json`. Przebieg na żywo zapisuje osobno `answers.json` i `live_report.json` ze wspólnym `run_id`. Folder `output/` pozostaje wykluczony z Gita. Szczegóły i polecenia: [Miniprojekt 2](mini_project_2/README.md).

## Miniprojekt 3 — implementacja i wyniki

Zaimplementowano wszystkie pięć kroków: deterministyczną politykę rabatową, interpretację wiadomości w schemacie `Turn`, aktualizację i wersjonowanie wniosku, graf rozmowy w LangGraph, doprecyzowanie marży oraz akceptację kolejno przez wymagane role. Graf wykorzystuje `interrupt()` i `Command(resume=...)`, zachowuje stan osobnych wątków i nie powtarza wywołania LLM-a przy wznowieniu pauzy. Zmiana warunków oraz ponowienie po odrzuceniu lub anulowaniu rozpoczynają nowy cykl zgód; niezmieniony, w pełni zatwierdzony wniosek kończy się bez nowych pauz.

Ocena transkryptu porównuje osobno kierowanie, pola interpretacji, końcowy wniosek, wymagane role, pauzy i status z ręcznie przygotowanym wzorcem. Błędne tury pozostają w mianownikach, kolejność ról i pauz ma znaczenie, a tolerancja liczb jest ściśle mniejsza niż 0,01.

Weryfikacja lokalna: **2026-12-15**, Python 3.12.8 i zależności projektu.

| Sprawdzenie | Wynik |
|---|---|
| Krok 1 — polityka rabatowa | **42 testy zaliczone** |
| Krok 2 — interpretacja i aktualizacja wniosku | **21 testów zaliczonych** |
| Krok 3 — graf rozmowy | **24 testy zaliczone** |
| Krok 4 — doprecyzowanie i akceptacja | **43 testy zaliczone** |
| Krok 5 — ocena transkryptu | **33 testy zaliczone** |
| Gotowe testy integracji, polskiego wejścia i dialogów | **20 testów zaliczonych** |
| Wszystkie testy `mini_project_3/tests` | **183 zaliczone** |
| Łączne testy Miniprojektów 1–3 | **285 zaliczonych**, 1 pominięcie modułu DeepEval |
| Program `mini_project_3/src/check.py` | **8/8 zaliczonych sprawdzeń** |
| Odtworzenie dialogów wzorcowych | **8 dialogów, 13 tur; wszystkie etapy zgodne ze wzorcem, 0 błędów** |

Testy używają atrap LLM-a, kursowego cache embeddingów i symulowanych odpowiedzi człowieka. Odtworzenie potwierdza logikę workflow i polityki przy idealnej interpretacji wiadomości; nie mierzy jakości rzeczywistego modelu. Nie wykonano przebiegu `run_dialogues.py` z prawdziwym dostawcą ani weryfikacji zaliczenia Edux. Role zatwierdzających są odgrywane w symulacji.

Gotowy program `run_dialogues.py` zapisuje przebieg na żywo i ocenę do `mini_project_3/output/dialogues.json`. Folder `output/` pozostaje wykluczony z Gita. Szczegóły: [Miniprojekt 3](mini_project_3/README.md).

## Uruchomienie na macOS / Linux

Wymagane: Git, Python 3 do instalacji narzędzi i dostęp do internetu podczas pierwszej instalacji. Projekt korzysta z **Pythona 3.12**, którego `uv` dobierze lub pobierze automatycznie.

```bash
sh scripts/setup.sh
PYTHONPATH="$PWD" .venv/bin/python -m mini_project_1.src.check
PYTHONPATH="$PWD" .venv/bin/python -m mini_project_2.src.check
PYTHONPATH="$PWD" .venv/bin/python -m mini_project_3.src.check
```

Skrypt instaluje zależności z `uv.lock`, tworzy `.venv` i pusty plik konfiguracyjny `.env` na podstawie przykładu, jeżeli plik jeszcze nie istnieje. Przy braku `uv` instaluje je lokalnie w `.tools/`. Ponowne uruchomienie zachowuje istniejący `.env`.

Programy `check.py` uruchamiają testy kroków i weryfikują pipeline'y oraz dialogi. Instrukcje i szczegółowe wyniki: [Miniprojekt 1](mini_project_1/README.md), [Miniprojekt 2](mini_project_2/README.md), [Miniprojekt 3](mini_project_3/README.md). Możesz aktywować środowisko poleceniem `source .venv/bin/activate`, a następnie używać `python` zamiast `.venv/bin/python`.

Klucz API wpisz wyłącznie do lokalnego `.env`, gdy dojdziesz do wywołań modelu. Testy jednostkowe działają bez klucza. `.env`, środowisko i lokalne narzędzia są wykluczone z Gita.

## Sprawdzanie i publikowanie postępów

```bash
# Testy gotowej konfiguracji i pomocników; działają przed realizacją zadań:
.venv/bin/python -m pytest -q mini_project_1/tests/test_provided_config.py mini_project_1/tests/test_provided_llm_notice.py mini_project_1/tests/test_provided_prompt.py

# Wszystkie 50 testów ukończonego kodu Miniprojektu 1:
.venv/bin/python -m pytest -q mini_project_1/tests

# Pipeline i 14 sprawdzeń, bez prawdziwego wywołania LLM-a:
PYTHONPATH="$PWD" .venv/bin/python -m mini_project_1.src.check

# Testy Miniprojektów 1–3: 285 zaliczonych, opcjonalny moduł DeepEval pominięty:
PYTEST_DISABLE_PLUGIN_AUTOLOAD=1 .venv/bin/python -m pytest -q mini_project_1/tests mini_project_2/tests mini_project_3/tests

# Porównanie wyszukiwania i 11 sprawdzeń Miniprojektu 2, bez LLM-a:
PYTHONPATH="$PWD" .venv/bin/python -m mini_project_2.src.check

# Testy Miniprojektu 3: 183 zaliczone:
PYTEST_DISABLE_PLUGIN_AUTOLOAD=1 .venv/bin/python -m pytest -q mini_project_3/tests

# Workflow i 8 sprawdzeń Miniprojektu 3, z dialogami odtwarzanymi bez LLM-a:
PYTEST_DISABLE_PLUGIN_AUTOLOAD=1 PYTHONPATH="$PWD" .venv/bin/python -m mini_project_3.src.check

# Wszystkie testy — wynik zależy od postępu w pięciu miniprojektach:
.venv/bin/python -m pytest -q

# Po sprawdzeniu własnych zmian:
git status
git add mini_project_1/src/step1_load_documents.py
git diff --cached
git commit -m "Implement document loading for mini project 1"
git push origin main
```

GitHub Actions automatycznie sprawdza instalację środowiska, składnię Pythona, testy Miniprojektów 1–3 oraz wszystkie trzy programy `check.py`. Opcjonalny moduł testów DeepEval jest pomijany bez dodatku. Testy nie wywołują prawdziwego LLM-a. Zielony wynik nie potwierdza ukończenia Miniprojektów 4–5 ani połączenia z dostawcą modelu. Pełne testy całego repozytorium można dodatkowo uruchomić ręcznie w zakładce Actions → Sprawdzenie środowiska → Run workflow → zaznaczając `Uruchom pełne testy ćwiczeń`.

Polecenia z `PYTEST_DISABLE_PLUGIN_AUTOLOAD=1` oraz automatyczne sprawdzanie ukończonych projektów wyłączają zewnętrzne wtyczki pytest, które nie są potrzebne w tych testach. Ustawienie ogranicza opóźnienia importowania zależności i nie zmienia konfiguracji LLM-a.

Do portfolio warto po każdym ukończonym miniprojekcie dopisać: własny zakres prac, sposób uruchomienia, wynik testów i przykład działania. Repozytorium źródłowe nie zawiera pliku licencji; ten projekt nie nadaje nowej licencji materiałom autora.

---

# Laboratorium TEG

W tym repozytorium znajdziesz materiały na ćwiczenia z kursu Technologie Generatywne.

W pięciu miniprojektach zbudujesz asystenta sztucznej inteligencji (ang. artificial intelligence, AI) dla menedżerów **Kovalo Distribution**, fikcyjnego polskiego dystrybutora żywności ([scenariusz biznesowy](business_scenario.md)). Skróty i pojęcia biznesowe z dokumentów firmy (CEO, CFO, OTIF, DSO, marża brutto, nota uznaniowa…) wyjaśnia [słownik pojęć biznesowych](slownik.md).

Realizacja tych mini-projektów przygotuje Cię do 5 testów cząstkowych. Testy te zawierają po 10 pytań, korespondujących zarówno z treściami wykładu, jak i zadaniami w mini-projektach. 

Zarówno firma, jak i dane źródłowe (folder `data/`) są fikcyjne. Projekt został opracowany z wykorzystaniem narzędzi i modeli sztucznej inteligencji (Anthropic i OpenAI).

## Od czego zacząć

```bash
uv sync                          # raz: instaluje wszystko, łącznie z Pythonem
cp .env.example .env             # potem wpisz klucz OpenAI (zobacz „Który LLM?”)
uv run python mini_project_1/src/check.py   # pokazuje, co zrobić dalej
```

Program sprawdzający wypisuje PASS albo FAIL przy każdym kroku (`Krok 1`, `Krok 2`…), a na końcu wiersz `SUMMARY: zaliczone sprawdzenia: X/Y`.

Potem otwórz **[mini_project_1/README.md](mini_project_1/README.md)**.

### Na Windowsie

Polecenia z tego projektu działają w **PowerShellu** (albo w Windows Terminal) dokładnie tak, jak są zapisane, łącznie z ukośnikami `/`. Kilka rzeczy wygląda inaczej:

- **Instalacja uv** w PowerShellu: `powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"`, a potem otwórz nowy terminal.
- **Umieść projekt w krótkiej ścieżce poza OneDrive**, np. `C:\dev\kovalo`. Synchronizacja OneDrive potrafi blokować pliki w `.venv`, a bardzo długie ścieżki sprawiają kłopoty.
- **`.env`:** w PowerShellu działa `cp .env.example .env`. W starym wierszu polecenia (cmd) użyj `copy .env.example .env`. Jeśli tworzysz plik w Notatniku, sprawdź, czy nazywa się `.env`, a nie `.env.txt` (włącz „Rozszerzenia nazw plików” w Eksploratorze).
- **Ollama:** zainstaluj ją z [ollama.com](https://ollama.com). Działa w tle (ikona w zasobniku systemowym), więc `ollama serve` nie jest potrzebne.
- **Pierwsze `uv sync` może trwać długo**, bo antywirus skanuje nowe pliki. To normalne.


## Który LLM?

Skrypty wykorzystane w mini-projektach zawierają odwołania do modeli językowych. Osobiście rekomenduję **modele OpenAI: `gpt-5.4-mini` do generowania odpowiedzi i `text-embedding-3-small` do tworzenia wektorowych reprezentacji tekstu (ang. embeddings).** Modele te wykorzystamy zarówno do uruchomień, jak i sprawdzania każdego miniprojektu. W efekcie, potrzebne będą  biblioteka [uv](https://docs.astral.sh/uv/) i klucz API OpenAI (ten sam co w demach z kursu).

Według moich pomiarów z LLM-em referencyjnym uruchomienie na żywo wszystkich opisanych programów z pięciu miniprojektów powinno kosztować nie więcej niż 1 USD. README każdego miniprojektu wymienia jego programy i ich koszt. Całkowity koszt zależy od liczby ponownych uruchomień; przy opisanym sposobie pracy powinien być znacznie niższy niż 5 USD. Przyjęte ceny (cennik OpenAI, październik 2026 r., zapisane na stałe w `config.yaml`): 0,75 USD za milion tokenów wejściowych i 4,50 USD za milion tokenów wyjściowych dla `gpt-5.4-mini`, 0,02 USD za milion tokenów dla embeddingów. Embeddingi, których potrzebujesz, są dołączone do projektu, więc nic nie kosztują.

W naszym porównaniu te same dokumenty po polsku zajmują około 1,6 raza więcej tokenów — jednostek tekstu przetwarzanych przez model — niż ich angielskie odpowiedniki. Przy tej samej cenie za token oznacza to wyższy koszt przetworzenia tych dokumentów. W Miniprojekcie 1 przyjrzysz się temu pomiarowi.

**Dostępne są również dwa inne warianty pracy:**

- **Inny LLM:** OpenRouter albo model na własnym komputerze w Ollamie (za darmo). Miniprojekt 1 pokazuje, jak go podłączyć („Podłącz swój LLM”). Kod obsługuje tych dostawców, ale zgodność z wymaganiami poszczególnych miniprojektów zależy od wybranego modelu. Odpowiedzi, wyniki i koszty będą inne niż nasze. Małe modele lokalne częściej zwracają odpowiedź, której programy nie potrafią odczytać, a programy uruchamiane na żywo o tym przypominają. Kilka opcjonalnych porównań, oznaczonych w README, wymaga OpenAI. Testy jednostkowe nie wywołują LLM-a, więc ich wyniki nie zależą od dostawcy modelu.
- **Bez LLM-a:** każdy quiz da się zaliczyć bez uruchamiania kodu. Przeczytaj README, CONCEPTS.md i przebieg referencyjny każdego miniprojektu; pytania z quizu podają wszystkie potrzebne dane. Zbudowanie projektu to najlepsze przygotowanie, ale nie wymóg.

## Język projektu

Dokumentacja, dane i komunikaty programów są po polsku. Identyfikatory w kodzie, klucze konfiguracji i wartości statusów (np. `answered`, `pending_approval`) zostają po angielsku, a jeden dokument firmy (PL-601) jest celowo po angielsku.

## Foldery

| Folder | Co zawiera | Czy go edytujesz? |
|---|---|---|
| `mini_project_1/` … `mini_project_5/` | jeden folder na miniprojekt: instrukcje, twój kod, testy, program sprawdzający | **tak**: tylko pliki `step` w `src/` |
| `data/` | dokumenty Kovalo, pytania testowe, gotowe embeddingi | nie |
| `helpers/` | wspólny kod, z którego korzystają miniprojekty | nie |
| `config.yaml` | ustawienia projektu | tylko sekcję `llm` (twój LLM, Miniprojekt 1, krok 6) |
| `business_scenario.md`, `slownik.md` | scenariusz biznesowy i słownik pojęć biznesowych | nie |

## Korzystaj z frameworków z kursu

Korzystaj z bibliotek używanych w przykładach z kursu: **LangChain** do obsługi dokumentów, podziału na fragmenty (ang. chunks), tworzenia embeddingów i baz wektorowych (ang. vector stores), a **LangGraph** do definiowania przepływów pracy (ang. workflows) i agentów w miniprojektach 3–4. Gotowe komponenty ograniczają ilość kodu pomocniczego. Pozwalają skupić się na tym, co system ma wyszukiwać, jak oceniać wyniki i jakie decyzje powierzyć agentowi.

Praktyczne zasady:
- Zanim napiszesz pętlę albo parser, sprawdź, czy LangChain nie ma do tego gotowego komponentu: do wczytywania dokumentów (ang. loader), podziału tekstu (ang. splitter), przechowywania wektorów lub wyszukiwania fragmentów (ang. retriever).
- Przekazuj między krokami obiekty `Document` z LangChain (`page_content` + `metadata`), a nie własne struktury danych.
- Opisy na początku plików kroków (ang. docstrings) wskazują, którego komponentu użyć. Przykłady z kursu (`src/3. Retrieval Augmented Generation`, `src/4. Graphs`, `src/5. Tools and Agents`) pokazują każdy z nich w działaniu.

## Pięć miniprojektów

| Miniprojekt | Budujesz | Moduł kursu |
|---|---|---|
| **1** | wyszukiwanie po znaczeniu w dokumentach, szacowanie tokenów i kosztów, podłączenie twojego LLM-a | 1–2 LLM-y, tokeny, embeddingi |
| **2** | odpowiedzi z odwołaniami do źródeł i ich ewaluację na czterech poziomach | 3 RAG |
| **3** | workflow decyzyjny i rozmowę | 4 Graphs |
| **4** | agenta z narzędziami i badanie zespołu wielu agentów | 5 Tools and Agents |
| **5** | serwer MCP i finalnego asystenta | 6 MCP |

Każdy miniprojekt jest publikowany po zamknięciu poprzedniego i korzysta z twojego kodu z wcześniejszych miniprojektów.

## Zaliczenie

Każdy miniprojekt kończy się testem z 10 pytań na platformie **Edux** (4 odpowiedzi, 1 poprawna, 48 h, 3 podejścia):
- pytania 1–5: teoria (przeczytaj `CONCEPTS.md` w folderze miniprojektu),
- pytania 6–10: te same pojęcia zastosowane do Kovalo. Pokazują wyniki, liczby albo krótki fragment kodu i pytają, co z nich wynika albo co jest nie tak.

Odpowiedzi na pytania testowe nie wymagają dostępu do wyników twojego programu: każde pytanie zawiera potrzebne dane. Da się go zaliczyć bez uruchamiania projektu, np. bez dostępu do płatnego LLM-a. Samodzielne wykonanie projektu ułatwia jednak przygotowanie do testu, ponieważ pytania dotyczą sytuacji pojawiających się podczas pracy nad systemem.

