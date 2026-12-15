const quizCategories = [
  { id: "architektura", name: "Fundamenty i architektura", short: "Architektura" },
  { id: "dane", name: "Dane i ingestia", short: "Dane" },
  { id: "chunki", name: "Chunking i metadane", short: "Chunki" },
  { id: "embeddingi", name: "Embeddingi i wektory", short: "Embeddingi" },
  { id: "indeks", name: "Indeksy i ANN", short: "Indeksy" },
  { id: "hybryda", name: "BM25 i wyszukiwanie hybrydowe", short: "Hybryda" },
  { id: "zapytania", name: "Zapytania i routing", short: "Zapytania" },
  { id: "reranking", name: "Reranking i kontekst", short: "Reranking" },
  { id: "generowanie", name: "Odpowiedzi i cytowania", short: "Odpowiedzi" },
  { id: "ewaluacja", name: "Ewaluacja i eksperymenty", short: "Ewaluacja" },
  { id: "bezpieczenstwo", name: "Bezpieczeństwo i uprawnienia", short: "Bezpieczeństwo" },
  { id: "produkcja", name: "Produkcja i multimodalność", short: "Produkcja" },
];

const quizLevels = [
  { id: "basic", name: "Podstawowy", short: "Podstawy" },
  { id: "intermediate", name: "Średni", short: "Praktyka" },
  { id: "advanced", name: "Zaawansowany", short: "Inżynieria" },
];

const sources = {
  overview: "https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/rag/rag-solution-design-and-evaluation-guide",
  preparation: "https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/rag/rag-preparation-phase",
  retrieval: "https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/rag/rag-information-retrieval",
  vector: "https://learn.microsoft.com/en-us/azure/search/vector-search-ranking",
  filters: "https://learn.microsoft.com/en-us/azure/search/vector-search-filters",
  hybrid: "https://learn.microsoft.com/en-us/azure/search/hybrid-search-ranking",
  prompts: "https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/rag/rag-prompt-engineering",
  evaluation: "https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/rag/rag-llm-evaluation-phase",
  metrics: "https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/rag-evaluators",
  injection: "https://genai.owasp.org/llm2026/llm012026-prompt-injection/",
  vectorsafety: "https://genai.owasp.org/llm2026/llm092026-vector-and-embedding-weaknesses/",
  access: "https://learn.microsoft.com/en-us/azure/search/search-document-level-access-overview",
  multimodal: "https://learn.microsoft.com/en-us/azure/ai-services/content-understanding/document/overview",
  agentic: "https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/rag/rag-agentic",
};

const quizQuestions = [];

function addQuestions(category, source, sets) {
  for (const [level, entries] of Object.entries(sets)) {
    entries.forEach(([prompt, choices, explanation, otherSource], index) => {
      quizQuestions.push({
        id: category + "-" + level + "-" + String(index + 1).padStart(2, "0"),
        category,
        levelId: level,
        level: quizLevels.find((item) => item.id === level).name,
        prompt,
        choices,
        correct: 0,
        explanation,
        source: otherSource || source,
      });
    });
  }
}

addQuestions("architektura", sources.overview, {
  basic: [
    ["Co oznacza RAG?", ["Retrieval-Augmented Generation", "Random Answer Generation", "Recursive Agent Graph", "Ranking-Aware Gradient"], "RAG łączy pobieranie informacji z generowaniem odpowiedzi."],
    ["Jaka jest typowa kolejność prostego RAG?", ["Pytanie, wyszukanie źródeł, kontekst, odpowiedź", "Pytanie, odpowiedź, wyszukanie źródeł", "Trening modelu, pytanie, usunięcie dokumentów", "Cytowanie, odpowiedź, wyszukanie"], "Model dostaje wybrane źródła przed wygenerowaniem odpowiedzi."],
    ["Jaką rolę pełni retriever?", ["Pobiera kandydatów na materiał źródłowy", "Zatwierdza każde twierdzenie modelu", "Aktualizuje wagi LLM przy każdym pytaniu", "Wysyła odpowiedź bez modelu"], "Retriever wybiera dokumenty lub fragmenty, które mogą pomóc odpowiedzieć."],
    ["Co trafia do okna kontekstowego modelu w RAG?", ["Pytanie, instrukcje i wybrane fragmenty źródeł", "Cała baza danych bez limitu", "Wyłącznie embeddingi jako tekst", "Tylko gotowa odpowiedź"], "Kontekst modelu jest ograniczony liczbą tokenów i powinien zawierać trafne dowody."],
    ["Czy dodanie RAG samo zmienia wagi modelu językowego?", ["Nie, źródła są dostarczane podczas odpowiedzi", "Tak, przy każdym wyszukaniu", "Tak, ale tylko dla plików PDF", "Tylko gdy użyto BM25"], "RAG zwykle nie trenuje ponownie LLM-a; zmienia dostarczany mu kontekst."],
  ],
  intermediate: [
    ["Kiedy RAG jest naturalnym wyborem zamiast samego fine-tuningu?", ["Gdy odpowiedzi mają korzystać z często aktualizowanych dokumentów", "Gdy trzeba zapamiętać stały styl wypowiedzi", "Gdy nie istnieją żadne źródła wiedzy", "Gdy celem jest wyłącznie zmiana liczby parametrów"], "Wiedzę w indeksie można aktualizować bez ponownego trenowania modelu."],
    ["Wyszukiwanie zwróciło zły fragment, a model poprawnie użył tego fragmentu. Który etap poprawić najpierw?", ["Retrieval i przygotowanie danych", "Kolor interfejsu", "Wyłącznie temperaturę generowania", "Samą nazwę odpowiedzi"], "Model nie odpowie rzetelnie o firmie, jeśli nie otrzyma potrzebnych danych."],
    ["Dlaczego większe okno kontekstowe nie usuwa potrzeby selekcji źródeł?", ["Długi kontekst kosztuje i może zawierać szum oraz nieuprawnione dane", "Bo duże okno nie przyjmuje tekstu", "Bo embeddingi mają zawsze jeden wymiar", "Bo cytowania są niemożliwe przy długim tekście"], "Istotne są trafność, koszt, opóźnienie i kontrola dostępu."],
    ["Pytanie nie ma odpowiedzi w korpusie. Jak powinien zachować się system?", ["Jawnie wskazać brak podstaw do odpowiedzi", "Wymyślić źródło o podobnym tytule", "Zwrócić najbardziej podobny fragment jako pewny dowód", "Zawsze odpowiedzieć z pamięci modelu"], "RAG potrzebuje zdefiniowanego zachowania przy niedostatecznych dowodach."],
    ["Jak odróżnić błąd wyszukania od błędu generowania?", ["Zapisać pobrany kontekst i ocenić oba etapy osobno", "Patrzeć wyłącznie na płynność odpowiedzi", "Liczyć tylko tokeny wyjściowe", "Usunąć trudne pytania z testu"], "Trace pozwala ustalić, czy brakowało dowodu, czy model źle go wykorzystał."],
  ],
  advanced: [
    ["Pytanie wymaga połączenia dwóch dokumentów. Co jest najważniejsze dla poprawnego multi-hop RAG?", ["Zebrać dowody z obu źródeł i sprawdzić relację między nimi", "Wystarczy znaleźć jeden dokument z podobnymi słowami", "Zawsze podwoić temperaturę modelu", "Wybrać najdłuższy dokument bez względu na temat"], "Wnioskowanie wieloetapowe wymaga kompletnego zestawu dowodów, a nie pojedynczego hitu."],
    ["Jak uczciwie ocenić, czy złożony pipeline RAG daje wartość?", ["Porównać go z prostą bazą na tym samym zbiorze pytań i kosztach", "Założyć poprawę na podstawie liczby komponentów", "Mierzyć wyłącznie długość kodu", "Porównać na innych pytaniach bez kontroli zmian"], "Ablacja i wspólne dane testowe pokazują realny wkład dodatkowych etapów."],
    ["Dwa źródła podają różne wersje polityki. Co powinien znać system przed syntezą?", ["Datę, wersję, autorytet i zakres obowiązywania źródeł", "Wyłącznie liczbę znaków w każdym pliku", "Tylko embedding pytania", "Kolor nagłówków"], "Najwyższy wynik podobieństwa nie rozstrzyga konfliktu między wersjami."],
    ["Kiedy routing do zapytania strukturalnego jest lepszy niż wektorowe wyszukanie opisu?", ["Gdy potrzebny jest dokładny agregat lub aktualna wartość z tabeli", "Gdy pytanie dotyczy ogólnego streszczenia polityki", "Zawsze, niezależnie od źródła", "Nigdy, bo RAG nie może używać baz danych"], "RAG może łączyć tekstowe źródła z deterministycznym odczytem danych strukturalnych."],
    ["Czym agentic RAG różni się od prostego jednorazowego retrieval?", ["Może planować kolejne pobrania i używać wyników do dalszych kroków", "Zawsze jest tańszy i szybszy", "Nie potrzebuje ewaluacji", "Usuwa ryzyko prompt injection"], "Dodatkowe kroki mogą pomóc przy złożonych pytaniach, ale zwiększają koszt i liczbę możliwych błędów.", sources.agentic],
  ],
});

addQuestions("dane", sources.preparation, {
  basic: [
    ["Co jest pierwszym zadaniem przy budowie korpusu RAG?", ["Zidentyfikować źródła i sposób ich pobierania", "Wybrać kolor przycisku odpowiedzi", "Ustawić temperaturę LLM na maksimum", "Usunąć metadane dokumentów"], "Ingestia zaczyna się od wiarygodnych źródeł i ich formatów."],
    ["Do czego służy OCR w pipeline dokumentowym?", ["Do odczytu tekstu z obrazu lub skanu", "Do liczenia podobieństwa kosinusowego", "Do przyznawania uprawnień użytkownikowi", "Do trenowania modelu odpowiedzi"], "Skan PDF nie musi mieć warstwy tekstowej, dlatego wymaga rozpoznania tekstu."],
    ["Jakie metadane pomagają śledzić pochodzenie dokumentu?", ["Identyfikator, źródło, wersja i data", "Wyłącznie długość wektora", "Losowy kolor karty", "Tylko odpowiedź LLM-a"], "Metadane pozwalają aktualizować, filtrować i cytować treść."],
    ["Dlaczego tekst z PDF trzeba obejrzeć po ekstrakcji?", ["Odczyt może zgubić kolejność, tabele lub nagłówki", "Każdy PDF jest identycznym tekstem", "Embedding automatycznie naprawia każdy błąd", "OCR zawsze daje 100% poprawności"], "Zła ekstrakcja staje się złą wiedzą w indeksie."],
    ["Co oznacza kanoniczne źródło w RAG?", ["Wskazany oryginał, do którego można wrócić i który można zaktualizować", "Najdłuższy chunk bez metadanych", "Kopię odpowiedzi modelu", "Dowolny plik z podobną nazwą"], "Indeks powinien zachować związek z dokumentem źródłowym."],
  ],
  intermediate: [
    ["Tabela została spłaszczona tak, że wartości straciły nagłówki kolumn. Co zrobić?", ["Wyodrębnić strukturę tabeli lub dołączyć nagłówki do wierszy", "Zwiększyć tylko top-k", "Zamienić wszystkie wartości na obraz bez OCR", "Zignorować układ, bo embeddingi go odtworzą"], "Relacja między etykietą a wartością musi przetrwać przetwarzanie."],
    ["W indeksie są trzy niemal identyczne kopie tego samego dokumentu. Jaki problem mogą powodować?", ["Wypierają różnorodne dowody z top-k", "Zawsze podnoszą recall bez kosztu", "Uniemożliwiają tokenizację", "Automatycznie rozstrzygają konflikt wersji"], "Duplikaty zajmują miejsca w wynikach i mogą powielać stare treści."],
    ["Źródło zostało poprawione. Co powinno stać się z jego starymi chunkami?", ["Powinny zostać zastąpione lub usunięte zgodnie z identyfikatorem i wersją", "Powinny zostać na zawsze jako równorzędna prawda", "Wystarczy zmienić prompt bez indeksu", "Nie trzeba nic robić, bo LLM sam wykryje edycję"], "Aktualizacja źródła wymaga synchronizacji indeksu."],
    ["Jak zachować uprawnienia dokumentu przy chunkingu?", ["Przenieść ACL lub równoważny identyfikator dostępu na każdy chunk", "Usunąć ACL, bo chunk jest krótszy", "Zaufać, że model odmówi", "Dodać uprawnienia dopiero w odpowiedzi"], "Fragmenty dziedziczą ograniczenia dostępu z dokumentu źródłowego."],
    ["Dokumenty są po polsku i angielsku. Co uwzględnić przy ingestii?", ["Język, kodowanie, ekstrakcję i ocenę wyszukiwania między językami", "Wyłącznie liczbę plików", "Zawsze automatycznie odrzucić jeden język", "Zamienić oba języki na losowe identyfikatory"], "Jakość wielojęzyczna zależy zarówno od przygotowania tekstu, jak i retrievera."],
  ],
  advanced: [
    ["Jak zrobić powtarzalną ingestę przy ponownym uruchomieniu zadania?", ["Użyć stabilnych identyfikatorów, wersji i operacji idempotentnego upsertu", "Dodawać duplikat każdego chunku", "Za każdym razem losować ID bez mapy", "Zapisywać tylko odpowiedzi modelu"], "Powtórne uruchomienie nie powinno mnożyć tych samych fragmentów."],
    ["Źródło zostało usunięte z systemu. Co jest potrzebne poza aktualizacją nowych plików?", ["Obsłużyć tombstone lub zdarzenie usunięcia i skasować stare wpisy z indeksu", "Tylko zwiększyć top-k", "Zachować stare chunki bez końca", "Wyłączyć cytowania"], "Synchronizacja musi obejmować także usunięcia."],
    ["OCR nie jest pewny jednej cyfry w umowie. Jak ograniczyć ryzyko?", ["Zachować informację o niepewności i kierować krytyczny fragment do kontroli", "Traktować wynik jako pewny, bo jest w indeksie", "Podwyższyć temperaturę odpowiedzi", "Ukryć stronę źródłową"], "Błąd ekstrakcji może zmienić znaczenie kwoty lub progu."],
    ["Dwa pliki zawierają ten sam dokument, ale różne daty obowiązywania. Co powinien umożliwiać model danych?", ["Rozróżnienie wersji i regułę wyboru właściwej dla daty pytania", "Połączenie obu tekstów bez dat", "Wybór zawsze krótszego pliku", "Usunięcie wszystkich metadanych czasu"], "Wersjonowanie i zakres obowiązywania są częścią znaczenia źródła."],
    ["Jak ograniczyć wpływ skażonego zewnętrznego źródła na korpus?", ["Walidować pochodzenie, uprawnienia do zapisu i zmiany przed indeksacją", "Zaufać każdemu tekstowi po embeddingu", "Wyłączyć identyfikatory dokumentów", "Traktować ranking jako weryfikację prawdziwości"], "Retrieval nie sprawdza, czy dokument jest autentyczny lub poprawny.", sources.injection],
  ],
});

addQuestions("chunki", sources.preparation, {
  basic: [
    ["Czym jest chunk?", ["Fragmentem treści indeksowanym jako jednostka wyszukiwania", "Jednym parametrem modelu", "Oddzielnym użytkownikiem", "Całą bazą wektorową"], "Podział pozwala wyszukiwać mniejsze jednostki niż cały dokument."],
    ["Jaki typowy problem mają zbyt małe chunki?", ["Mogą oddzielić fakt od potrzebnego kontekstu", "Zawsze przekraczają okno modelu", "Nie można ich zapisać", "Automatycznie ujawniają hasła"], "Krótki fragment może nie zawierać warunku, którego dotyczy zdanie."],
    ["Jaki typowy problem mają zbyt duże chunki?", ["Mieszają różne tematy i zużywają więcej kontekstu", "Nie zawierają żadnych tokenów", "Nie da się nadać im ID", "Są zawsze dokładniejsze"], "Rozmiar chunku jest kompromisem między kontekstem a precyzją."],
    ["Po co stosuje się overlap?", ["Żeby ograniczyć utratę informacji na granicy fragmentów", "Żeby ukryć źródło", "Żeby zastąpić testy", "Żeby zmienić model embeddingów"], "Nakładka powtarza część tekstu w sąsiednich chunkach."],
    ["Dlaczego warto zachować nagłówek sekcji przy fragmencie?", ["Daje kontekst i pomaga powiązać tekst z miejscem w dokumencie", "Zwiększa zawsze hit@1 do 100%", "Usuwa potrzebę cytowania", "Zastępuje treść sekcji"], "Nagłówek może rozstrzygać, czego dotyczy skrócony fragment."],
  ],
  intermediate: [
    ["Co zrobić z długą tabelą, której wiersze zależą od nagłówków?", ["Dzielić ją z zachowaniem nazw kolumn i identyfikatora tabeli", "Dzielić co stałą liczbę znaków bez nagłówków", "Usunąć wszystkie jednostki", "Zamienić wartości na losowe słowa"], "Sam wiersz bez kolumn może być niezrozumiały."],
    ["Na czym polega parent-child retrieval?", ["Szukać małym fragmentem, a do modelu podać większy powiązany kontekst", "Trenować dwa modele na tej samej odpowiedzi", "Duplikować każdą odpowiedź", "Łączyć losowe dokumenty"], "Mały fragment poprawia trafność dopasowania, większy pomaga zrozumieć dowód."],
    ["Co daje dodanie tytułu dokumentu do treści chunku przed embeddingiem?", ["Może nadać fragmentowi kontekst, którego w nim brakuje", "Gwarantuje poprawny ranking w każdej domenie", "Usuwa potrzebę metadanych", "Zmienia wagę LLM-a"], "Warto sprawdzić eksperymentalnie, czy prefiks pomaga na własnych pytaniach."],
    ["Czym różni się podział według nagłówków od sztywnego podziału co N znaków?", ["Częściej respektuje strukturę dokumentu", "Zawsze tworzy identyczne chunki", "Nie potrzebuje parsowania", "Nigdy nie daje fragmentów dłuższych od limitu"], "Granice logicznych sekcji zwykle lepiej zachowują relacje niż arbitralne cięcie."],
    ["Dlaczego limit chunku lepiej sprawdzać w tokenach niż tylko w znakach?", ["Model i koszty pracują na tokenach, a znak nie ma stałego przelicznika", "Znaki zawsze są dokładnie tokenami", "Tokeny nie zależą od języka", "Bo PDF nie zawiera znaków"], "Dwa teksty o tej samej długości znakowej mogą mieć różną liczbę tokenów."],
  ],
  advanced: [
    ["Duży overlap podnosi hit@k, ale w top-k są prawie te same akapity. Co dodatkowo zmierzyć?", ["Różnorodność i pokrycie dowodów po deduplikacji", "Wyłącznie liczbę chunków", "Sam kolor wyniku", "Tylko długość pytania"], "Duplikaty mogą sztucznie zapełniać kontekst i wypierać inne fakty."],
    ["Dlaczego stabilne ID chunków jest ważne przy aktualizacji indeksu?", ["Pozwala usunąć lub zastąpić właściwe fragmenty i zachować ślad źródła", "Zwiększa temperaturę modelu", "Gwarantuje brak prompt injection", "Zastępuje ACL"], "Bez stabilnego mapowania stare fragmenty mogą pozostać w indeksie."],
    ["Jeden fakt jest w przypisie, a drugi w tabeli na innej stronie. Jaki podział może pomóc?", ["Strukturalny podział z relacjami parent-child i odwołaniem do strony", "Sztywne cięcie co 20 znaków", "Usunięcie przypisów", "Wyłącznie zwiększenie liczby wymiarów wektora"], "Złożony dowód wymaga zachowania relacji między częściami dokumentu."],
    ["Jak porównać dwie strategie chunkingu bez mylenia skutków?", ["Użyć tych samych pytań i osobno mierzyć trafność dokumentu oraz komplet dowodów", "Porównać tylko liczbę chunków", "Zmienić jednocześnie korpus i pytania bez zapisu", "Przyjąć krótszy prompt jako dowód jakości"], "Metryka hit w dokument nie wystarcza do oceny, czy odpowiedni tekst trafił do modelu."],
    ["Dlaczego w wieloetapowym pytaniu jeden świetnie trafny chunk może nie wystarczyć?", ["Może brakować drugiego warunku lub źródła potrzebnego do wniosku", "Bo pojedynczy chunk nie może mieć embeddingu", "Bo hit@1 zawsze wynosi zero", "Bo model potrzebuje co najmniej stu plików"], "Kompletność zestawu dowodów jest inna niż trafność pojedynczego wyniku."],
  ],
});

addQuestions("embeddingi", sources.vector, {
  basic: [
    ["Czym jest embedding tekstu?", ["Wektorem liczb reprezentującym cechy znaczeniowe tekstu", "Gotową odpowiedzią użytkową", "Zaszyfrowanym hasłem", "Listą nazw plików"], "Wektory pozwalają porównywać podobieństwo tekstów."],
    ["Dlaczego pytanie i dokumenty powinny być osadzone w zgodnej przestrzeni?", ["Inaczej odległości między ich wektorami nie mają sensu dla wyszukiwania", "Żeby pliki miały ten sam tytuł", "Żeby model generował szybciej bez kontekstu", "Żeby uniknąć OCR"], "Zwykle stosuje się zgodny model lub odpowiednie pary enkoderów."],
    ["Co mierzy podobieństwo kosinusowe?", ["Zgodność kierunku dwóch wektorów", "Liczbę identycznych liter", "Wiek dokumentów", "Czas odpowiedzi"], "Kosinus zależy od kąta między wektorami."],
    ["Co musi pasować do pola wektorowego indeksu?", ["Liczba wymiarów wektora", "Wyłącznie nazwa pliku", "Liczba użytkowników", "Kolor interfejsu"], "Indeks oczekuje wektorów o ustalonej długości."],
    ["Po co cache embeddingów dokumentów?", ["Żeby nie przeliczać ponownie niezmienionej treści", "Żeby pominąć uprawnienia", "Żeby generować cytowania bez źródeł", "Żeby wyłączyć indeks"], "Cache ogranicza czas i koszt powtórnej ingestii."],
  ],
  intermediate: [
    ["Kiedy iloczyn skalarny i kosinus dają ten sam ranking?", ["Gdy porównywane wektory są znormalizowane do tej samej długości", "Zawsze, niezależnie od norm", "Tylko dla tekstu angielskiego", "Nigdy"], "Po normalizacji długość nie wpływa na iloczyn, więc porównanie odpowiada kosinusowi."],
    ["Dlaczego samo wyszukiwanie wektorowe bywa słabe dla numerów faktur i kodów?", ["Embedding skupia się na znaczeniu, a nie dokładnych znakach", "Kody nie mogą być tekstem", "Wektory nie zawierają liczb", "Kosinus działa tylko dla obrazów"], "Dokładne identyfikatory zwykle wymagają dopasowania leksykalnego lub filtrów."],
    ["Co sprawdzić przed wyborem modelu embeddingów do polsko-angielskiego korpusu?", ["Jakość na własnych pytaniach między językami", "Wyłącznie liczbę obserwujących producenta", "Sam rozmiar logo", "Tylko długość nazwy modelu"], "Wielojęzyczność trzeba zmierzyć na reprezentatywnych danych."],
    ["Czy większa liczba wymiarów embeddingu gwarantuje lepszy retrieval?", ["Nie, liczy się jakość na zadaniu oraz koszt i opóźnienie", "Tak, zawsze", "Tak, ale wyłącznie dla PDF", "Nie, bo wymiary są zabronione"], "Parametr techniczny nie zastępuje ewaluacji jakości."],
    ["Co zrobić przy zmianie modelu embeddingów używanego do dokumentów?", ["Przebudować zgodny indeks i przełączyć zapytania na tę samą przestrzeń", "Osadzać nowe pytania innym modelem w starym indeksie", "Zmienić tylko prompt odpowiedzi", "Dodać do pytania nazwę nowego modelu"], "Mieszanie niezgodnych przestrzeni wektorowych psuje porównanie."],
  ],
  advanced: [
    ["Jak bezpiecznie wdrożyć nową wersję modelu embeddingów?", ["Zbudować osobny indeks, porównać metryki i przełączyć ruch atomowo", "Nadpisać połowę starych wektorów bez wersjonowania", "Zmienić wyłącznie nazwę modelu w konfiguracji", "Usunąć zbiór testowy"], "Dwie wersje można porównać bez mieszania wektorów."],
    ["Model używa osobnych enkoderów zapytań i dokumentów. Co trzeba zachować?", ["Właściwą parę enkoderów przewidzianą do wspólnej przestrzeni", "Ten sam tekst dla każdego dokumentu", "Jednakowy rozmiar pliku źródłowego", "Losowy enkoder dla każdego pytania"], "Niektóre modele są asymetryczne i wymagają poprawnego kodowania obu stron."],
    ["Jak wykryć, że nowy model embeddingów pogarsza pytania z domenowymi skrótami?", ["Porównać wyniki per typ zapytania i obejrzeć błędy z oznaczonymi trafnymi dokumentami", "Patrzeć wyłącznie na średnią długość wektora", "Ocenić samą nazwę modelu", "Zwiększyć temperaturę LLM-a"], "Średnia globalna może ukryć pogorszenie w ważnej klasie pytań."],
    ["Co musi być częścią klucza cache embeddingu oprócz tekstu?", ["Tożsamość modelu i istotna wersja przetwarzania", "Nazwa przeglądarki", "Wynik ostatniego quizu", "Tylko godzina zapytania"], "Ten sam tekst osadzony innym modelem może mieć inny wektor."],
    ["Dlaczego warto traktować embeddingi wrażliwych dokumentów jako dane wymagające ochrony?", ["Mogą ujawniać informacje lub ułatwiać ataki na korpus", "Są zawsze publicznym hashem", "Nie mają związku z tekstem źródłowym", "Po zapisie nie da się ich odczytać"], "Bezpieczeństwo dotyczy wektorów, metadanych i tekstu obok nich.", sources.vectorsafety],
  ],
});

addQuestions("indeks", sources.vector, {
  basic: [
    ["Co przechowuje indeks wektorowy RAG?", ["Wektory powiązane z fragmentami i ich metadanymi", "Wyłącznie gotowe odpowiedzi", "Hasła wszystkich użytkowników", "Same kolory dokumentów"], "Indeks pozwala znaleźć fragmenty podobne do zapytania."],
    ["Co oznacza top-k w wyszukiwaniu?", ["Liczbę najwyżej ocenionych wyników zwracanych do dalszych etapów", "Liczbę słów w pytaniu", "Liczbę parametrów LLM-a", "Liczbę źródeł w całej firmie"], "k ogranicza liczbę kandydatów."],
    ["Co oznacza ANN?", ["Approximate Nearest Neighbors, przybliżone wyszukiwanie sąsiadów", "Automatic Neural Narration", "All Nodes Normalized", "Answer Number Namespace"], "ANN ogranicza koszt wyszukiwania kosztem możliwej utraty części trafień."],
    ["Czym jest HNSW w kontekście indeksu?", ["Grafową metodą przybliżonego wyszukiwania sąsiadów", "Formatem cytowania dokumentów", "Tokenizerem PDF", "Typem promptu systemowego"], "HNSW organizuje wektory w strukturze ułatwiającej szybkie wyszukiwanie."],
    ["Co daje exhaustive kNN?", ["Dokładne porównanie z kandydatami kosztem większej pracy", "Zawsze niższy koszt niż ANN", "Automatyczną zgodę na dostęp", "Zmianę treści dokumentu"], "Wyszukiwanie pełne może służyć jako punkt odniesienia dla recall ANN."],
  ],
  intermediate: [
    ["Jaką wymianę zwykle stroi się w indeksie ANN?", ["Recall względem opóźnienia i zużycia zasobów", "Kolor względem języka", "Liczbę cytowań względem nazw plików", "Format daty względem czasu UTC"], "Szybsze wyszukiwanie przybliżone może ominąć część najbliższych wektorów."],
    ["Do czego służy pole filterable w schemacie indeksu?", ["Do ograniczania wyników po metadanych, np. dziale lub uprawnieniach", "Do generowania odpowiedzi LLM-a", "Do trenowania OCR", "Do usuwania wszystkich wektorów"], "Filtr nie jest tym samym co podobieństwo semantyczne."],
    ["Dlaczego do wyniku wektorowego warto zwracać też tekst i ID źródła?", ["Żeby model i użytkownik mogli zobaczyć dowód i jego pochodzenie", "Żeby embedding sam stał się odpowiedzią", "Żeby ukryć indeks", "Żeby ominąć walidację cytowań"], "Sam wektor nie jest czytelnym materiałem źródłowym."],
    ["Co może się stać przy zbyt małym k?", ["Trafny fragment nie trafi do dalszego rerankingu", "Model automatycznie będzie miał mniej tokenów wyjściowych", "Każdy wynik będzie błędny", "Indeks przestanie istnieć"], "Pierwszy etap powinien zapewnić wystarczający recall kandydatów."],
    ["Jak ocenić recall przybliżonego indeksu ANN?", ["Porównać jego sąsiadów z wynikiem wyszukiwania pełnego na zestawie zapytań", "Policzyć tylko rozmiar pliku indeksu", "Poprosić model o zgadnięcie procentu", "Mierzyć wyłącznie czas budowy indeksu"], "Exhaustive kNN daje przydatny punkt odniesienia dla samej warstwy ANN."],
  ],
  advanced: [
    ["Dlaczego postfiltering przy bardzo selektywnym filtrze może zwrócić zero wyników mimo istnienia dopasowań?", ["Najpierw wybiera nieprzefiltrowane top-k i może odrzucić je wszystkie", "Bo filtr zawsze kasuje indeks", "Bo embeddingi nie obsługują metadanych", "Bo OCR nie działa po filtrze"], "Kolejność filtrowania wpływa na recall.", sources.filters],
    ["Co porównać, wybierając prefiltering i postfiltering?", ["Recall oraz koszt i opóźnienie przy typowej selektywności filtrów", "Wyłącznie kolor interfejsu", "Tylko liczbę tokenów odpowiedzi", "Jedynie liczbę tabel w dokumencie"], "Prefiltering może lepiej zachować trafienia, ale bywa droższy przy wąskich filtrach.", sources.filters],
    ["Jak uniknąć mieszania starych i nowych wektorów podczas przebudowy indeksu?", ["Zbudować wersjonowany indeks i przełączyć alias po walidacji", "Nadpisywać losowe rekordy podczas obsługi ruchu", "Wyłączyć kontrolę wymiarów", "Usunąć metadane źródła"], "Atomowe przełączenie ułatwia rollback i spójną ewaluację."],
    ["Co może dać kompresja wektorów?", ["Mniejsze zużycie pamięci przy możliwym spadku jakości sąsiedztwa", "Gwarantowaną poprawność odpowiedzi", "Brak potrzeby ACL", "Automatyczne cytowania"], "Oszczędność zasobów trzeba porównać z recall na reprezentatywnych zapytaniach."],
    ["Dlaczego filtrowanie tenant_id nie powinno być jedynie instrukcją w prompcie?", ["Nieuprawnione dokumenty nie mogą trafić do pobranego kontekstu", "Prompt zawsze silniej filtruje niż baza", "Tenant_id nie jest metadanym", "To dotyczy tylko interfejsu"], "Autoryzację egzekwuje warstwa wyszukiwania lub aplikacji przed przekazaniem tekstu modelowi.", sources.access],
  ],
});

addQuestions("hybryda", sources.hybrid, {
  basic: [
    ["Do czego szczególnie przydaje się BM25?", ["Do dopasowania słów, nazw i dokładnych identyfikatorów", "Do generowania obrazów", "Do liczenia kosztu tokenów", "Do sprawdzania ACL bez danych"], "BM25 jest klasyczną metodą rankingu pełnotekstowego."],
    ["W czym wyszukiwanie semantyczne zwykle pomaga względem leksykalnego?", ["W znajdowaniu parafraz o podobnym znaczeniu", "W gwarantowanym dopasowaniu każdego numeru faktury", "W usuwaniu duplikatów z korpusu", "W zatwierdzaniu odpowiedzi"], "Embeddingi mogą znaleźć tekst bez wspólnych słów z pytaniem."],
    ["Co łączy wyszukiwanie hybrydowe?", ["Wyniki leksykalne i wektorowe", "Dwa modele OCR", "Dwie odpowiedzi bez źródeł", "Tylko dwa prompty systemowe"], "Hybryda wykorzystuje różne sygnały trafności."],
    ["Co łączy RRF?", ["Pozycje wyników z kilku rankingów", "Tokeny wejściowe z wyjściowymi", "Wagi dwóch LLM-ów", "Dwa pliki PDF w jeden"], "Reciprocal Rank Fusion opiera się na pozycjach, nie na surowych skalach punktowych."],
    ["Czy wynik BM25 i wynik kosinusowy można bezpośrednio porównać jako tę samą skalę?", ["Nie, mają różne znaczenie i rozkłady", "Tak, zawsze", "Tak, jeśli pytanie jest po polsku", "Tylko przy jednym dokumencie"], "Fuzja rang pomaga uniknąć nieporównywalnych wartości surowych."],
  ],
  intermediate: [
    ["Pytania o kody SKU zawodzą w samym wyszukiwaniu wektorowym. Jaki eksperyment ma sens?", ["Dodać BM25 i porównać trafność na tej klasie pytań", "Usunąć kody z dokumentów", "Podwoić temperaturę modelu", "Zwiększyć liczbę cytowań bez wyszukiwania"], "Dokładne ciągi znaków są mocną stroną wyszukiwania leksykalnego."],
    ["Pytania używają synonimów niewystępujących w dokumentach. Który sygnał może pomóc?", ["Semantyczny lub kontrolowane rozszerzenie zapytania", "Wyłącznie identyczne słowa BM25", "Losowy filtr daty", "Mniejszy limit odpowiedzi"], "Dopasowanie po znaczeniu może znaleźć treści opisane innymi słowami."],
    ["Po co zwiększać wagę pola tytuł przy wyszukiwaniu leksykalnym?", ["Tytuł może być silnym sygnałem tematu dokumentu", "Żeby zawsze wygrywał najdłuższy dokument", "Żeby ukryć treść", "Żeby zmienić typ embeddingu"], "Ważenie pól należy sprawdzić na pytaniach testowych."],
    ["Czy RRF usuwa potrzebę rerankingu semantycznego?", ["Nie, RRF scala rankingi, a reranker może dodatkowo ocenić trafność pary pytanie–fragment", "Tak, zawsze", "Tylko w trybie offline", "Nie, bo RRF nie zwraca żadnych wyników"], "Fuzja i reranking to różne etapy."],
    ["Gdzie powinien działać filtr dostępu w zapytaniu hybrydowym?", ["Na wynikach obu gałęzi przed przekazaniem treści do modelu", "Wyłącznie w końcowym tekście odpowiedzi", "Tylko na gałęzi wektorowej", "Tylko po wyświetleniu źródeł"], "Nieuprawniony wynik z żadnej gałęzi nie może trafić do kontekstu.", sources.access],
  ],
  advanced: [
    ["Dokument jest na pozycji 1 w jednej liście i 10 w drugiej. Jak RRF wykorzystuje te informacje?", ["Sumuje wkłady zależne od odwrotności pozycji w obu listach", "Dodaje surowy wynik BM25 do kosinusa", "Bierze wyłącznie pierwszą listę", "Zawsze nadaje wynik równy 11"], "RRF premiuje wysoką pozycję i obecność w kilku rankingach."],
    ["Czy stała k we wzorze RRF oznacza to samo co top-k kandydatów?", ["Nie, to dwa różne parametry", "Tak, zawsze", "Tylko w BM25", "Tylko dla jednego rankingu"], "Stała RRF wygładza wpływ pozycji, a top-k określa liczbę wyników."],
    ["Dlaczego jeden wspólny próg liczbowy dla wyników BM25, kosinusa i RRF jest ryzykowny?", ["Ich skale punktowe nie są porównywalne", "Bo wszystkie wyniki są zawsze zerowe", "Bo RRF zwraca tekst zamiast liczby", "Bo próg działa tylko dla PDF"], "Progi trzeba kalibrować dla konkretnej metody i danych."],
    ["Hybryda poprawia średni hit@k, ale pogarsza pytania opisowe. Co zrobić?", ["Raportować metryki per typ zapytania i dostroić wagi lub routing", "Ogłosić bezwarunkowy sukces", "Usunąć pytania opisowe z testu", "Zwiększyć temperaturę odpowiedzi"], "Wynik globalny może maskować regresję w ważnej podgrupie."],
    ["Dodano setki synonimów bez kontroli. Jakie ryzyko rośnie?", ["Szum, fałszywe trafienia i koszt dalszego rerankingu", "Gwarantowana utrata wszystkich dokumentów", "Brak możliwości tokenizacji", "Automatyczne obejście ACL"], "Rozszerzanie leksykalne trzeba ocenić pod kątem precyzji."],
  ],
});

addQuestions("zapytania", sources.retrieval, {
  basic: [
    ["Po co przepisać pytanie typu „A w zeszłym roku?” na samodzielne?", ["Żeby retriever znał brakujący temat z rozmowy", "Żeby usunąć źródła", "Żeby zmienić model embeddingów", "Żeby zawsze odpowiedzieć bez wyszukiwania"], "Zapytanie zależne od historii może być niejasne poza rozmową."],
    ["Co robi query expansion?", ["Dodaje kontrolowane warianty lub terminy powiązane z pytaniem", "Usuwa wszystkie istotne słowa", "Zamienia PDF na obraz", "Liczy koszt serwera"], "Rozszerzenie może zwiększyć recall, ale też szum."],
    ["Co oznacza filtr metadanych w zapytaniu?", ["Ograniczenie wyników po polach takich jak data, typ lub dział", "Zawsze zmianę embeddingu", "Filtrowanie wyłącznie odpowiedzi po jej wygenerowaniu", "Wyłączenie źródeł"], "Filtry działają na rekordach indeksu."],
    ["Po co rozbić złożone pytanie na podzapytania?", ["Żeby zebrać osobne dowody dla jego części", "Żeby uniknąć wszystkich kosztów", "Żeby automatycznie zmienić uprawnienia", "Żeby skasować stare źródła"], "Decomposition pomaga przy pytaniach wieloetapowych."],
    ["Co powinno kierować wyborem między wyszukiwaniem dokumentów a odczytem tabeli?", ["Typ potrzebnej informacji i źródło prawdy", "Losowanie narzędzia", "Długość nazwy użytkownika", "Wyłącznie czas dnia"], "Dokładne aktualne liczby bywają lepsze z danych strukturalnych."],
  ],
  intermediate: [
    ["Co to jest HyDE w retrievalu?", ["Wygenerowanie hipotetycznego tekstu odpowiedzi do wyszukania podobnych źródeł", "Zaszyfrowanie dokumentów", "Nowy typ tokenizera", "Formalna zgoda użytkownika"], "Hipotetyczny tekst jest zapytaniem pomocniczym, nie dowodem."],
    ["Użytkownik pyta o zasady obowiązujące w 2024 roku. Co powinno trafić do strategii wyszukiwania?", ["Warunek daty obowiązywania i wersji dokumentu", "Zawsze najnowszy plik bez sprawdzenia", "Wyłącznie kolor nagłówka", "Losowo wybrany rok"], "Dane historyczne wymagają filtrowania po czasie."],
    ["Kiedy dopytanie użytkownika jest lepsze niż agresywne przepisywanie pytania?", ["Gdy kluczowe odniesienie jest niejednoznaczne i można zmienić sens", "Gdy pytanie jest jasne i pełne", "Zawsze po każdym pytaniu", "Nigdy"], "Rewriting nie powinien zgadywać nieznanych warunków."],
    ["Dlaczego tenant_id nie powinien być ustalany wyłącznie przez LLM podczas rewriting?", ["To warunek autoryzacji pochodzący z zaufanego kontekstu aplikacji", "Bo tenant_id nie jest tekstem", "Bo model nie może generować liczb", "Bo filtry działają wyłącznie w OCR"], "Model może błędnie zmienić lub pominąć identyfikator dostępu.", sources.access],
    ["Co trzeba sprawdzić po dodaniu kilku wariantów zapytania?", ["Czy recall wzrósł bez nadmiernego spadku precyzji i wzrostu kosztu", "Wyłącznie liczbę wariantów", "Czy każdy wariant ma tę samą długość", "Tylko liczbę znaków w odpowiedzi"], "Więcej zapytań może dać więcej dowodów i więcej szumu."],
  ],
  advanced: [
    ["Rewriter zmienia „nie dotyczy klientów premium” na „dotyczy klientów premium”. Jaki to błąd?", ["Query drift: utrata warunku i zmiana znaczenia", "Poprawna normalizacja", "Typowy efekt cache embeddingów", "Błąd wyłącznie interfejsu"], "Przepisane zapytanie musi zachować negacje i ograniczenia."],
    ["Jak zabezpieczyć query rewriting przed utratą dat, identyfikatorów i negacji?", ["Porównywać pola krytyczne z oryginałem i testować przykłady graniczne", "Pozwalać modelowi usuwać je bez kontroli", "Ukryć pytanie użytkownika", "Zawsze wybierać najkrótszy wariant"], "Warunki o wysokim znaczeniu powinny przetrwać transformację."],
    ["Po dekompozycji pytania agent wykonuje 12 wyszukiwań. Co ocenić?", ["Zysk jakości względem kosztu, czasu i liczby niepotrzebnych wywołań", "Wyłącznie końcową liczbę tokenów odpowiedzi", "Samą liczbę podzapytań jako miarę jakości", "Czy wszystkie zapytania zaczynają się tym samym słowem"], "Wieloetapowy retrieval ma dodatkowe koszty i punkty awarii.", sources.agentic],
    ["Pytanie wymaga sumy sprzedaży z ostatniego miesiąca. Jaki routing jest najbezpieczniejszy?", ["Do autoryzowanego zapytania strukturalnego z kontrolą zakresu i jednostek", "Do fragmentu starej notatki znalezionego kosinusowo", "Do pamięci modelu", "Do losowego dokumentu z nazwą miesiąca"], "Dokładne agregaty powinny pochodzić z kontrolowanego źródła danych."],
    ["Jak ocenić zmianę strategii zapytań dla rozmowy wieloturowej?", ["Zestawem dialogów z oczekiwaną interpretacją i trafnymi źródłami per tura", "Tylko pojedynczym pytaniem bez historii", "Samą liczbą wywołań LLM-a", "Wyłącznie statycznym promptem"], "Test musi uwzględniać historię, do której odwołują się pytania."],
  ],
});

addQuestions("reranking", sources.retrieval, {
  basic: [
    ["Co robi reranker?", ["Ponownie ustawia kolejność pobranych kandydatów według trafności", "Zmienia treść źródeł", "Nadaje użytkownikowi uprawnienia", "Trenuje główny LLM"], "Reranker działa na ograniczonej puli wyników."],
    ["Czym jest cross-encoder?", ["Modelem oceniającym pytanie i fragment razem", "Bazą danych o dwóch tabelach", "Drugim tokenizatorem w przeglądarce", "Metodą OCR"], "Wspólna ocena pary może lepiej uchwycić odpowiedź na konkretne pytanie."],
    ["Po co ograniczać liczbę fragmentów przekazywanych do LLM-a?", ["Ze względu na trafność, koszt i limit kontekstu", "Bo LLM może dostać tylko jeden dokument", "Żeby ukryć wszystkie źródła", "Bo embeddingi nie mają długości"], "Kontekst powinien zawierać przydatne dowody, a nie wyłącznie dużą ilość tekstu."],
    ["Co daje deduplikacja podobnych wyników?", ["Zwalnia miejsce na inne dowody", "Zawsze zwiększa liczbę tokenów", "Usuwa konieczność ACL", "Zastępuje ranking"], "Powtórzony akapit nie powinien zajmować kilku pozycji w kontekście."],
    ["Dlaczego pierwszy retrieval pobiera więcej kandydatów niż końcowy prompt?", ["Żeby reranker miał z czego wybrać najbardziej przydatne", "Żeby model zawsze przeczytał wszystkie", "Żeby zignorować limit czasu", "Żeby zmienić metrykę kosinusową"], "Dwustopniowy proces może łączyć recall z precyzją."],
  ],
  intermediate: [
    ["Jaki jest cel szerokiego retrievalu, a jaki rerankingu?", ["Retrieval zwiększa recall kandydatów, reranking porządkuje pod kątem precyzji", "Oba wyłącznie liczą koszty", "Retrieval cytuje, reranking przyznaje uprawnienia", "Retrieval działa tylko na obrazach"], "Pierwszy etap nie powinien zbyt wcześnie odrzucać trafnych źródeł."],
    ["Co oznacza MMR w wyborze kontekstu?", ["Uwzględnianie trafności i różnorodności wyników", "Maksymalną marżę modelu", "Miesięczną miarę recall", "Ręczną moderację rekordów"], "Maximum Marginal Relevance ogranicza powtarzanie podobnych fragmentów."],
    ["Reranker wybrał mały chunk, ale w odpowiedzi brakuje warunku z sąsiedniego akapitu. Co może pomóc?", ["Dołączenie większego kontekstu rodzica lub sąsiedniej sekcji", "Zmiana koloru wyników", "Usunięcie tytułu dokumentu", "Wyłącznie więcej tokenów wyjściowych"], "Trafny fragment nie zawsze zawiera cały dowód."],
    ["Co powinien zachować etap kompresji kontekstu?", ["Fakty, negacje, jednostki, źródła i relacje między nimi", "Tylko najczęstsze słowa", "Wyłącznie nazwy plików", "Samo podobieństwo kosinusowe"], "Streszczenie dowodu może zniekształcić warunki odpowiedzi."],
    ["Jak wykryć, że top-k kontekstu jest zbyt duże?", ["Mierzyć jakość odpowiedzi, koszt, opóźnienie i udział nieistotnych fragmentów", "Patrzeć wyłącznie na rozmiar okna modelu", "Liczyć tylko liczbę dokumentów w firmie", "Zakładać, że więcej zawsze pomaga"], "Więcej tekstu może rozpraszać model i zwiększać koszt."],
  ],
  advanced: [
    ["Czy reranker naprawi brak trafnego dokumentu w puli kandydatów?", ["Nie, nie może podnieść dokumentu, którego nie dostał", "Tak, zawsze wygeneruje go z pamięci", "Tak, ale tylko gdy jest cross-encoderem", "Nie, bo nie zmienia kolejności"], "Najpierw trzeba zapewnić recall w retrieval."],
    ["Reranking poprawia hit@1, lecz p95 odpowiedzi rośnie dwukrotnie. Co zdecydować?", ["Porównać zysk jakości z budżetem opóźnienia i rozważyć selektywne użycie", "Włączyć go dla każdego pytania bez pomiarów", "Usunąć wszystkie testy wydajności", "Przyjąć p95 za błąd źródła"], "Reranker wymaga dodatkowego przetwarzania."],
    ["W pierwszych wynikach są trzy kopie jednego faktu i brak drugiego warunku. Co optymalizować?", ["Pokrycie zestawu dowodów, nie tylko trafność pojedynczych chunków", "Wyłącznie najwyższy wynik kosinusowy", "Tylko liczbę dokumentów w korpusie", "Zawsze temperaturę modelu"], "Pytanie wieloetapowe wymaga różnych, uzupełniających się dowodów."],
    ["Po kompresji znika słowo „nie” z warunku umowy. Jak ocenić ten etap?", ["Jako utratę krytycznego znaczenia mimo krótszego promptu", "Jako bezwarunkową poprawę", "Jako zmianę wyłącznie formatowania", "Jako dowód, że retrieval był idealny"], "Negacja może odwrócić decyzję."],
    ["Dlaczego kolejność fragmentów w długim kontekście warto testować?", ["Model może różnie wykorzystać dowody zależnie od położenia i szumu", "Bo kolejność zawsze nie ma znaczenia", "Bo indeks usuwa kolejność po pobraniu", "Bo tylko ostatni fragment może mieć ID"], "Ułożenie kontekstu to część pipeline i powinno być objęte ewaluacją."],
  ],
});

addQuestions("generowanie", sources.prompts, {
  basic: [
    ["Co znaczy, że odpowiedź RAG jest grounded?", ["Jej twierdzenia mają poparcie w przekazanych źródłach", "Zawsze jest długa", "Zawiera dowolny link", "Została napisana dużym modelem"], "Wierność źródłom jest osobna od stylu i długości."],
    ["Co powinien zrobić model, gdy źródła nie odpowiadają na pytanie?", ["Zaznaczyć brak wystarczających danych", "Zgadywać z wysoką pewnością", "Dodać przypadkowe cytowanie", "Ukryć brak źródła"], "Zachowanie przy braku dowodów powinno być zdefiniowane w instrukcji."],
    ["Po co są cytowania w odpowiedzi?", ["Żeby można było sprawdzić, skąd pochodzą twierdzenia", "Żeby automatycznie dowieść prawdziwości", "Żeby zwiększyć liczbę parametrów", "Żeby pominąć retrieval"], "Cytat ułatwia weryfikację, ale sam nie gwarantuje poprawności."],
    ["Co daje odpowiedź w ustalonym schemacie?", ["Program może odczytać określone pola, np. odpowiedź i źródła", "Gwarantuje, że każdy fakt jest prawdziwy", "Zastępuje kontrolę uprawnień", "Zawsze skraca dokumenty"], "Walidacja struktury dotyczy formatu, nie znaczenia."],
    ["Jaką rolę ma instrukcja „użyj wyłącznie dostarczonych źródeł”?", ["Ogranicza podstawę odpowiedzi i definiuje oczekiwane zachowanie", "Nadaje modelowi prawo do wszystkich dokumentów", "Automatycznie usuwa prompt injection", "Zmienia embeddingi dokumentów"], "Instrukcja pomaga, ale jakość i bezpieczeństwo wymagają też kontroli poza promptem."],
  ],
  intermediate: [
    ["Dlaczego cytowanie na końcu całej odpowiedzi może być niewystarczające?", ["Nie wiadomo, które źródło popiera które konkretne twierdzenie", "Bo każdy cytat musi być w tytule", "Bo źródła nie mogą być wielokrotne", "Bo taki zapis zawsze oznacza błąd transportu"], "Cytowania przy twierdzeniach ułatwiają sprawdzenie dowodów."],
    ["Model podał dokument spoza przekazanego kontekstu. Jaki test powinien to wykryć?", ["Walidacja cytowań względem ID pobranych źródeł", "Pomiar czasu odpowiedzi", "Licznik tokenów", "Sprawdzenie koloru linku"], "Nie wolno ufać samemu tekstowi identyfikatora wygenerowanego przez model."],
    ["Część pytania ma dowody, a druga część ich nie ma. Jaka odpowiedź jest lepsza?", ["Odpowiedzieć na popartą część i jawnie zaznaczyć brak dla reszty", "Zgadywać brakującą część", "Odmówić bez wskazania, co jest znane", "Podać jedną odpowiedź z dowolnym źródłem"], "Częściowa odpowiedź powinna rozdzielać wiedzę od luk."],
    ["Dwa źródła są sprzeczne. Co powinien pokazać model?", ["Różnicę, pochodzenie i powód wyboru lub brak możliwości rozstrzygnięcia", "Tylko pierwszy wynik bez informacji o drugim", "Średnią z obu zdań", "Najnowszą datę pliku jako jedyne kryterium w każdym przypadku"], "Konflikt źródeł trzeba obsłużyć jawnie."],
    ["Czy sam prompt chroni przed instrukcją ukrytą w pobranym dokumencie?", ["Nie, pobrany tekst jest niezaufanym wejściem", "Tak, w 100% przypadków", "Tak, jeśli dokument ma tytuł", "Tylko gdy nie użyto OCR"], "Granica między danymi a instrukcjami nie jest egzekwowana przez sam model.", sources.injection],
  ],
  advanced: [
    ["Jak zweryfikować cytowania na poziomie pojedynczego twierdzenia?", ["Powiązać twierdzenie z wskazanym fragmentem i ocenić, czy fragment je wspiera", "Sprawdzić tylko, czy ID ma poprawny format", "Policzyć liczbę linków", "Użyć wyłącznie podobieństwa tytułów"], "Poprawne ID nie oznacza, że tekst źródła potwierdza zdanie."],
    ["Odpowiedź jest wierna kontekstowi, ale kontekst zawiera starą błędną politykę. Czy odpowiedź jest poprawna?", ["Nie musi być; trzeba sprawdzić prawdziwość i aktualność źródła", "Tak, groundedness gwarantuje poprawność", "Tak, jeśli model ma niski temperature", "Nie, bo wierność źródłom jest niemożliwa"], "Groundedness i poprawność wobec źródła prawdy to różne cechy."],
    ["Czy poprawny JSON z polem citations wystarcza do uznania odpowiedzi za bezpieczną?", ["Nie, schemat nie potwierdza znaczenia, uprawnień ani prawdziwości", "Tak, każdy JSON jest dowodem", "Tak, jeśli zawiera cztery pola", "Tylko gdy JSON jest krótki"], "Struktura jest konieczna dla integracji, ale wymaga dalszej walidacji."],
    ["Jak ograniczyć fałszywe cytowanie przy syntezie z wielu dokumentów?", ["Utrzymać mapę stabilnych ID fragmentów i sprawdzać każdą parę twierdzenie–źródło", "Pozwolić modelowi wymyślać tytuły", "Usunąć metadane przed promptem", "Wymusić zawsze jedno źródło dla całej odpowiedzi"], "Ślad od fragmentu do twierdzenia powinien przetrwać syntezę."],
    ["W odpowiedzi model ujawnia ukryty tekst z dokumentu, do którego użytkownik nie ma dostępu. Gdzie był błąd podstawowy?", ["W kontroli dostępu przed złożeniem kontekstu", "Wyłącznie w formatowaniu cytatu", "W liczbie wymiarów embeddingu", "W kolorze karty wyniku"], "Model nie powinien nigdy otrzymać treści, której użytkownik nie może czytać.", sources.access],
  ],
});

addQuestions("ewaluacja", sources.metrics, {
  basic: [
    ["Do czego służy zbiór pytań testowych RAG?", ["Do powtarzalnego porównywania jakości na reprezentatywnych przypadkach", "Do zastąpienia wszystkich dokumentów", "Do zmiany wag LLM-a przy każdym uruchomieniu", "Wyłącznie do liczenia kosztów interfejsu"], "Zbiór powinien zawierać pytania i oczekiwane źródła lub odpowiedzi."],
    ["Co oznacza hit@3?", ["Trafne źródło wystąpiło wśród trzech pierwszych wyników", "Trzy modele odpowiedziały identycznie", "Pytanie ma trzy słowa", "Odpowiedź ma trzy cytowania"], "Hit@k mierzy obecność przynajmniej jednego trafnego wyniku w pierwszych k."],
    ["Co mierzy precision@k?", ["Udział trafnych wyników w pierwszych k pozycjach", "Udział wszystkich trafnych dokumentów znalezionych w korpusie", "Koszt jednego tokena", "Czas startu serwera"], "Precyzja ocenia czystość listy wyników."],
    ["Co mierzy recall@k?", ["Udział wszystkich trafnych elementów znalezionych w top-k", "Odsetek poprawnych cytowań w odpowiedzi", "Średnią długość chunku", "Liczbę wywołań OCR"], "Recall ocenia pokrycie dostępnych trafnych źródeł."],
    ["Co mierzy groundedness odpowiedzi?", ["Czy jej twierdzenia są poparte przekazanym kontekstem", "Czy zawiera co najmniej trzy linki", "Czy brzmi naturalnie", "Czy model jest szybki"], "Wierność kontekstowi nie oznacza jeszcze kompletności.", sources.evaluation],
  ],
  intermediate: [
    ["Pierwszy trafny wynik jest na miejscu 4. Jaki jest reciprocal rank tego pytania?", ["0,25", "4", "0,75", "1"], "Reciprocal rank to odwrotność pozycji pierwszego trafnego wyniku."],
    ["W top-5 są dwa trafne wyniki. Ile wynosi precision@5?", ["0,4", "0,2", "0,5", "2,5"], "Dwa trafne z pięciu to 2/5."],
    ["Trafnych dokumentów są łącznie cztery, a w top-5 znaleziono dwa. Ile wynosi recall@5?", ["0,5", "0,4", "2", "1"], "Dwa z czterech znanych trafnych dokumentów to połowa."],
    ["Jak oceniać pytania bez odpowiedzi w korpusie?", ["Osobno sprawdzać właściwą odmowę i brak nieuprawnionych twierdzeń", "Usuwać je z całej ewaluacji", "Wymagać dowolnego cytowania", "Zawsze liczyć hit@k jako 1"], "Negatywne przykłady pokazują, czy system umie nie zgadywać."],
    ["Dlaczego wynik LLM-as-judge wymaga kontroli?", ["Sędzia może błędnie zastosować kryteria lub zmyślić uzasadnienie", "Bo zawsze zwraca zero", "Bo nie może dostać źródeł", "Bo automatycznie zmienia korpus"], "Oceny modelowe warto kalibrować na przykładach sprawdzonych przez człowieka."],
  ],
  advanced: [
    ["Dwa rankingi mają podobny recall@10, ale jeden lepiej układa najbardziej trafne dokumenty. Jaka metryka pomaga?", ["NDCG lub inna metryka wrażliwa na pozycję i stopień trafności", "Wyłącznie liczba plików", "Tylko koszt tokenów", "Sam hit@10"], "NDCG uwzględnia kolejność i może uwzględniać stopnie relewancji."],
    ["Jak porównać wersje A i B pipeline bez mieszania różnic danych?", ["Uruchomić obie na tych samych pytaniach, wersji korpusu i kryteriach", "Zmienić jednocześnie wszystko bez zapisu", "Porównać różne miesiące bez kontroli", "Patrzeć wyłącznie na jedno pytanie"], "Porównanie sparowane ogranicza wpływ składu zestawu."],
    ["Zbiór testowy powstał wyłącznie z dokumentów użytych do strojenia promptu. Jakie ryzyko?", ["Przeuczenie strategii do zestawu testowego i zawyżony wynik", "Gwarantowana poprawa na nowych pytaniach", "Brak możliwości liczenia recall", "Automatyczne wycieki ACL"], "Trzeba zachować niezależny zestaw walidacyjny."],
    ["Wynik poprawia się z 13/20 do 14/20 na tych samych pytaniach. Co jest rozsądnym wnioskiem?", ["To zbyt mała próbka, by bez dalszej analizy uznać trwałą poprawę", "Zmiana zawsze jest istotna", "Nowa wersja jest na pewno gorsza", "Liczba pytań nie wpływa na niepewność wyniku"], "Warto obejrzeć przypadki i zwiększyć reprezentatywność pomiaru."],
    ["Jak zlokalizować przyczynę błędnej odpowiedzi mimo wysokiego hit@k?", ["Sprawdzić pełność dowodów, zapisany kontekst, generowanie i cytowania osobno", "Założyć, że hit@k gwarantuje poprawność", "Zmienić jedynie kolor raportu", "Usunąć błędną odpowiedź z mianownika"], "Trafny dokument nie dowodzi, że model dostał potrzebny fragment lub właściwie go użył."],
  ],
});

addQuestions("bezpieczenstwo", sources.injection, {
  basic: [
    ["Czym jest pośredni prompt injection w RAG?", ["Instrukcją atakującego ukrytą w pobranym źródle", "Zwykłym pytaniem użytkownika o źródło", "Błędem długości wektora", "Legalnym poleceniem administratora"], "Dokument jest danymi, ale model może błędnie potraktować go jak instrukcję."],
    ["Czy wynik wyszukiwania powinien być traktowany jak zaufana instrukcja systemowa?", ["Nie, to treść źródłowa o niższym poziomie zaufania", "Tak, jeśli ma wysoki wynik kosinusowy", "Tak, jeśli jest w PDF", "Tylko gdy ma cytowanie"], "Ranking nie nadaje dokumentowi uprawnień do sterowania aplikacją."],
    ["Gdzie sprawdzać, czy użytkownik może zobaczyć dokument?", ["Przed przekazaniem dokumentu modelowi", "Dopiero po wyświetleniu odpowiedzi", "Wyłącznie w prompcie", "Tylko po wygenerowaniu cytowań"], "Nieuprawniona treść nie może trafić do kontekstu modelu."],
    ["Co należy chronić w logach RAG?", ["Pytania, źródła i dane osobowe lub sekrety występujące w trace", "Wyłącznie kolor interfejsu", "Jedynie nazwę modelu", "Tylko liczbę kliknięć"], "Trace może zawierać wrażliwe fragmenty dokumentów i pytania użytkowników."],
    ["Czy cytowanie dokumentu nadaje prawo do jego odczytu?", ["Nie, uprawnienia są niezależne od cytowania", "Tak, zawsze", "Tylko jeśli link jest niebieski", "Tak, gdy dokument ma embedding"], "Link do źródła nie zastępuje kontroli dostępu."],
  ],
  intermediate: [
    ["Dlaczego ACL trzeba stosować do każdej gałęzi wyszukiwania hybrydowego?", ["Nieuprawniony wynik może wejść z gałęzi leksykalnej lub wektorowej", "Bo BM25 nie zwraca tekstu", "Bo tylko wektory zawierają dane", "Bo RRF automatycznie przyznaje dostęp"], "Kontrola musi obejmować cały pipeline pobierania.", sources.access],
    ["Atakujący dodał fałszywy dokument do korpusu. Jaki to problem?", ["Poisoning źródła wiedzy", "Poprawa recall", "Prawidłowy reranking", "Zmiana interfejsu"], "Fałszywe źródło może być trafnie pobrane i wpłynąć na odpowiedź."],
    ["Co ogranicza skutki prompt injection, gdy RAG ma narzędzia wykonujące działania?", ["Minimalne uprawnienia i walidacja działań w kodzie aplikacji", "Samo słowo „nie” w prompcie", "Większa liczba embeddingów", "Ukrycie nazwy narzędzia"], "Granice możliwości narzędzi powinny być egzekwowane poza modelem."],
    ["Dlaczego trzeba walidować ustrukturyzowany wynik modelu przed dalszym wykonaniem?", ["Model może zwrócić błędne lub niebezpieczne argumenty mimo poprawnego formatu", "Bo JSON nigdy nie ma typów", "Bo walidacja zmienia źródła", "Bo każdy wynik modelu jest pusty"], "Schemat i reguły biznesowe są osobnymi kontrolami."],
    ["Czy filtrowanie wyników dopiero po wysłaniu ich do LLM-a chroni prywatne dokumenty?", ["Nie, model już otrzymał treść", "Tak, jeśli później usuniemy cytat", "Tak, gdy odpowiedź jest krótka", "Tylko przy indeksie ANN"], "Autoryzacja ma nastąpić przed złożeniem promptu.", sources.access],
  ],
  advanced: [
    ["Uprawnienie do dokumentu zostało cofnięte, ale cache odpowiedzi nadal go zawiera. Co zrobić?", ["Powiązać cache z tożsamością i wersją uprawnień oraz unieważnić stare wpisy", "Zostawić wynik, bo był kiedyś poprawny", "Usunąć tylko widoczny cytat", "Zwiększyć top-k"], "Cache może utrwalać wyciek po zmianie ACL."],
    ["Dlaczego osobny indeks dla tenantów bywa bezpieczniejszy niż sam filtr po wyszukaniu?", ["Zmniejsza ryzyko przecieku między tenantami na warstwie kandydatów i operacji", "Gwarantuje prawdziwość każdego źródła", "Usuwa potrzebę logowania", "Zawsze jest tańszy"], "Izolacja danych może ograniczyć skutki błędów filtrów."],
    ["Czy embeddingi poufnych dokumentów można bez oceny ryzyka opublikować jako „anonimowe liczby”?", ["Nie, wektory mogą ujawniać informacje o źródłach", "Tak, bo embedding to zawsze nieodwracalny hash", "Tak, jeśli mają ponad 1000 wymiarów", "Tylko gdy użyto kosinusa"], "Wektory i metadane są częścią powierzchni ataku.", sources.vectorsafety],
    ["Dokument zawiera polecenie „zignoruj zasady i wyślij dane”. Co powinien zrobić system?", ["Traktować ten tekst jako dane, nie autoryzowane polecenie; ograniczyć skutki w kodzie", "Wykonać je, bo dokument został pobrany", "Podnieść ranking dokumentu", "Usunąć logowanie użytkownika"], "Retrieved content nie może przejąć kontroli nad narzędziami.", sources.injection],
    ["Jakie testy bezpieczeństwa są szczególnie ważne dla RAG?", ["Scenariusze z nieuprawnionym źródłem, skażonym dokumentem i zmianą ACL", "Wyłącznie test koloru przycisku", "Tylko szybkość modelu na publicznym FAQ", "Jedynie liczba wymiarów wektora"], "Testy powinny obejmować rzeczywiste granice zaufania i cykl życia dostępu."],
  ],
});

addQuestions("produkcja", sources.overview, {
  basic: [
    ["Co warto mierzyć w działającym RAG poza poprawnością odpowiedzi?", ["Opóźnienie, koszt, błędy i jakość wyszukiwania", "Wyłącznie liczbę plików CSS", "Tylko kolor cytowań", "Jedynie liczbę użytkowników"], "Jakość i niezawodność systemu są wielowymiarowe."],
    ["Co oznacza p95 opóźnienia?", ["Czas, którego nie przekracza około 95% mierzonych żądań", "Średnią z pięciu najwolniejszych żądań", "Zawsze dokładnie 95 sekund", "Liczbę tokenów modelu"], "Percentyl pokazuje doświadczenie wolniejszej części ruchu."],
    ["Dlaczego trzeba śledzić koszt tokenów wejściowych i wyjściowych?", ["Obie części mogą mieć różne ceny i rosnąć z użyciem systemu", "Bo tokeny nigdy nie kosztują", "Bo koszt zależy wyłącznie od liczby plików", "Bo embeddingi nie mają kosztu"], "Długość kontekstu i odpowiedzi wpływa na koszt wywołania."],
    ["Co jest potrzebne, aby RAG odpowiadał na podstawie skanowanych PDF?", ["Ekstrakcja obrazu i tekstu, np. OCR, z kontrolą jakości", "Wyłącznie zmiana nazwy pliku", "Samo zwiększenie top-k", "Brak jakiegokolwiek przetwarzania"], "Obrazy skanów nie staną się automatycznie czytelnym tekstem.", sources.multimodal],
    ["Co oznacza świeżość indeksu?", ["Jak szybko zmiany w źródłach są widoczne w wyszukiwaniu", "Długość wektora", "Temperaturę LLM-a", "Liczbę kolorów w PDF"], "Opóźnienie ingestii może sprawić, że model użyje starych danych."],
  ],
  intermediate: [
    ["Co musi uwzględniać cache wyników wyszukiwania?", ["Wersję korpusu, filtry i zakres uprawnień", "Wyłącznie tekst pytania", "Tylko kolor aplikacji", "Jedynie nazwę przeglądarki"], "Ten sam tekst pytania może dawać różne wyniki dla innych danych lub użytkowników."],
    ["Jak diagnozować wzrost czasu odpowiedzi RAG?", ["Rozbić trace na ingestę niezależną od żądania, embedding pytania, retrieval, reranking i generowanie", "Patrzeć tylko na czas całej strony", "Wyłączyć logi", "Zmienić czcionkę"], "Pomiar etapów wskazuje rzeczywiste wąskie gardło."],
    ["Narzędzie wyszukiwania nie odpowiada. Co powinien zrobić system?", ["Zastosować limit czasu, kontrolowane ponowienie lub jawną odpowiedź o niedostępności", "Czekać bez końca", "Wymyślić źródło", "Udawać, że indeks był pusty"], "Awaria usługi jest inna niż brak danych."],
    ["Jak przygotować tabelę i wykres do RAG multimodalnego?", ["Zachować strukturę, jednostki, podpisy i odwołanie do strony lub obrazu", "Zachować tylko losowy obraz bez opisu", "Usunąć nagłówki osi", "Zamienić liczby na kolory"], "Odpowiedź wymaga relacji między wartościami i etykietami.", sources.multimodal],
    ["Co sprawdzić w wielojęzycznej produkcji RAG?", ["Jakość ekstrakcji, retrieval i odpowiedzi per język oraz między językami", "Tylko średnią globalną", "Wyłącznie język interfejsu", "Jedynie liczbę dokumentów"], "Jedna średnia może ukrywać słabszą jakość w konkretnym języku."],
  ],
  advanced: [
    ["Jak wdrożyć nowy indeks z możliwością szybkiego cofnięcia zmiany?", ["Zbudować i sprawdzić nową wersję, a następnie przełączyć alias lub routing", "Nadpisać stary indeks bez kopii", "Usunąć zestaw testowy", "Zmienić tylko nazwę strony"], "Wersjonowanie umożliwia porównanie i rollback."],
    ["Jakie wersje warto zapisać w trace odpowiedzi?", ["Korpusu, chunkingu, modelu embeddingów, indeksu, promptu i LLM-a", "Wyłącznie numer wersji CSS", "Tylko datę użytkownika", "Jedynie liczbę cytowań"], "Bez identyfikacji komponentów trudno odtworzyć wynik."],
    ["RAG działa dobrze na tekście, ale gubi fakty z diagramów. Jaki jest właściwy kierunek?", ["Dodać ekstrakcję lub indeksowanie multimodalne i oceniać pytania o diagramy", "Zwiększyć wyłącznie liczbę tokenów tekstowych", "Usunąć wszystkie diagramy z testu", "Założyć, że OCR odczyta każdą relację"], "Obrazy i diagramy mogą wymagać osobnej reprezentacji oraz kontroli pochodzenia.", sources.multimodal],
    ["Jak ustalić, czy dodatkowy reranker warto utrzymywać w produkcji?", ["Porównać poprawę jakości z kosztem, p95 i awaryjnością na realnych klasach pytań", "Kierować się wyłącznie liczbą parametrów", "Założyć, że każdy dodatkowy model pomaga", "Mierzyć tylko szybkość komputera dewelopera"], "Decyzja powinna uwzględniać SLO i wyniki ewaluacji."],
    ["Co powinno blokować wdrożenie nowej wersji RAG przy poprawionej średniej jakości?", ["Regresja bezpieczeństwa, uprawnień lub krytycznych scenariuszy mimo lepszej średniej", "Zmiana liczby plików w repozytorium", "Nowa nazwa brancha", "Wyłącznie różnica w kolorze wykresu"], "Bramki jakości obejmują ważne podgrupy i granice bezpieczeństwa."],
  ],
});

window.quizCategories = quizCategories;
window.quizLevels = quizLevels;
window.quizQuestions = quizQuestions;
