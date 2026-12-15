const app = document.getElementById("app");
const storageKey = "teg-rag-quiz-v2";
const questionsById = new Map(window.quizQuestions.map((question) => [question.id, question]));
const categoriesById = new Map(window.quizCategories.map((category) => [category.id, category]));
const levelsById = new Map(window.quizLevels.map((level) => [level.id, level]));
let state = restoreState();
let reviewFilter = "mistakes";

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;",
  })[character]);
}

function shuffle(items) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swap]] = [shuffled[swap], shuffled[index]];
  }
  return shuffled;
}

function saveState() {
  try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch (_) { }
}

function restoreState() {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey));
    if (!stored || stored.version !== 2 || !["question", "results"].includes(stored.phase)) return null;
    if (!Array.isArray(stored.items) || stored.items.length === 0) return null;
    if (!["practice", "exam"].includes(stored.mode)) return null;
    if (stored.category !== "all" && !categoriesById.has(stored.category)) return null;
    if (stored.levelFilter !== "all" && !levelsById.has(stored.levelFilter)) return null;
    if (!Number.isInteger(stored.position) || stored.position < 0 || stored.position > stored.items.length) return null;
    if (stored.phase === "question" && stored.position === stored.items.length) return null;
    if (stored.phase === "results" && stored.position !== stored.items.length) return null;
    if (new Set(stored.items.map((item) => item.id)).size !== stored.items.length) return null;
    if (!stored.items.every((item) => {
      const question = questionsById.get(item.id);
      return question && Array.isArray(item.order) && item.order.length === 4 &&
        new Set(item.order).size === 4 && item.order.every((choice) => Number.isInteger(choice) && choice >= 0 && choice < 4) &&
        (item.selected === null || (Number.isInteger(item.selected) && item.selected >= 0 && item.selected < 4)) &&
        typeof item.submitted === "boolean";
    })) return null;
    return stored;
  } catch (_) { return null; }
}

function sourceLink(question) {
  const label = new URL(question.source).hostname.includes("owasp") ? "OWASP" : "Microsoft Learn";
  return `<a href="${escapeHtml(question.source)}" target="_blank" rel="noopener noreferrer">Zobacz źródło: ${label} ↗</a>`;
}

function categoryName(id) {
  return categoriesById.get(id)?.name || "Wszystkie tematy RAG";
}

function renderSetup() {
  const levelCards = [
    { id: "all", name: "Wszystkie poziomy", count: window.quizQuestions.length },
    ...window.quizLevels.map((level) => ({
      ...level,
      count: window.quizQuestions.filter((question) => question.levelId === level.id).length,
    })),
  ].map((level, index) => `
    <label class="choice-card">
      <input type="radio" name="level" value="${level.id}" ${index === 0 ? "checked" : ""}>
      <span class="choice-card-inner"><strong>${escapeHtml(level.name)}</strong><small>${level.count} pytań</small></span>
    </label>
  `).join("");
  const topicOptions = [
    `<option value="all">Wszystkie 12 tematów</option>`,
    ...window.quizCategories.map((category) => `<option value="${category.id}">${escapeHtml(category.name)}</option>`),
  ].join("");

  app.innerHTML = `
    <section class="hero" aria-labelledby="page-title">
      <div>
        <span class="eyebrow">Quiz dla AI Engineera</span>
        <h1 id="page-title">Poznaj RAG <em>od podstaw do produkcji.</em></h1>
        <p class="hero-copy">Sprawdź projektowanie danych, wyszukiwanie, generowanie, ewaluację i bezpieczeństwo. Pytania sprawdzają pojęcia oraz decyzje, które podejmuje inżynier AI.</p>
        <div class="hero-stats" aria-label="Zawartość quizu">
          <div><strong>180</strong><span>pytań w puli</span></div>
          <div><strong>12</strong><span>tematów RAG</span></div>
          <div><strong>3</strong><span>poziomy trudności</span></div>
        </div>
      </div>
      <div class="hero-card" aria-label="Jak działa quiz">
        <span class="card-kicker">Twój plan nauki</span>
        <h2>Wybierz poziom. Sprawdź wiedzę. Wracaj do błędów.</h2>
        <ol class="step-list">
          <li><span>01</span> Wybierz poziom i temat</li>
          <li><span>02</span> Rozwiąż pytania</li>
          <li><span>03</span> Przejrzyj wyjaśnienia i źródła</li>
        </ol>
      </div>
    </section>
    <section class="panel" aria-labelledby="setup-title">
      <div class="section-heading"><div><span class="eyebrow">Personalizacja</span><h2 id="setup-title">Ustaw swoją sesję</h2></div><p>Przy mieszanym zakresie pytania są rozkładane między tematy i poziomy. Postęp zapisuje się lokalnie.</p></div>
      <form id="setup-form">
        <fieldset class="form-group"><legend>1. Wybierz poziom trudności</legend><div class="category-grid">${levelCards}</div></fieldset>
        <div class="setup-bottom">
          <fieldset class="form-group"><legend>2. Wybierz temat</legend><div class="select-wrap"><select name="category" id="question-topic">${topicOptions}</select></div></fieldset>
          <fieldset class="form-group"><legend>3. Ile pytań?</legend><div class="select-wrap"><select name="count" id="question-count"><option value="5">5 pytań · mikrotrening</option><option value="10">10 pytań · szybka powtórka</option><option value="20">20 pytań</option><option value="30" selected>30 pytań · przekrój tematów</option><option value="60">60 pytań · dłuższy trening</option><option value="all">Wszystkie dostępne</option></select></div></fieldset>
        </div>
        <fieldset class="form-group"><legend>4. Wybierz tryb</legend><div class="mode-grid"><label class="mode-card"><input type="radio" name="mode" value="practice" checked><span class="mode-card-inner"><strong>Tryb nauki</strong><small>Wyjaśnienie po każdej odpowiedzi</small></span></label><label class="mode-card"><input type="radio" name="mode" value="exam"><span class="mode-card-inner"><strong>Tryb egzaminu</strong><small>Wynik i odpowiedzi na końcu</small></span></label></div></fieldset>
        <div class="setup-actions"><p id="available-count" aria-live="polite"></p><button class="primary-btn" type="submit">Rozpocznij quiz <span aria-hidden="true">→</span></button></div>
      </form>
    </section>
  `;

  const form = document.getElementById("setup-form");
  const availablePool = () => window.quizQuestions.filter((question) =>
    (form.elements.category.value === "all" || question.category === form.elements.category.value) &&
    (form.elements.level.value === "all" || question.levelId === form.elements.level.value));
  const updateAvailability = () => {
    const available = availablePool().length;
    const countSelect = form.elements.count;
    Array.from(countSelect.options).forEach((option) => {
      if (option.value !== "all") option.disabled = Number(option.value) > available;
    });
    if (countSelect.value !== "all" && Number(countSelect.value) > available) countSelect.value = "all";
    document.getElementById("available-count").textContent = `Dostępnych pytań: ${available}. Quiz działa bez API; odnośniki do źródeł wymagają internetu.`;
  };
  form.addEventListener("change", updateAvailability);
  updateAvailability();
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const category = form.elements.category.value;
    const levelFilter = form.elements.level.value;
    const mode = form.elements.mode.value;
    const count = form.elements.count.value;
    const pool = availablePool();
    const size = count === "all" ? pool.length : Math.min(Number(count), pool.length);
    startSession(pickQuestions(pool, size), mode, category, levelFilter);
  });
}

function pickQuestions(pool, size) {
  const buckets = new Map();
  for (const question of pool) {
    const key = question.category + ":" + question.levelId;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(question.id);
  }
  const keys = shuffle(Array.from(buckets.keys()));
  for (const key of keys) buckets.set(key, shuffle(buckets.get(key)));
  const selected = [];
  while (selected.length < size) {
    for (const key of keys) {
      if (selected.length === size) break;
      const id = buckets.get(key).pop();
      if (id) selected.push(id);
    }
  }
  return shuffle(selected);
}

function startSession(ids, mode, category, levelFilter) {
  state = {
    version: 2,
    phase: "question",
    mode,
    category,
    levelFilter,
    position: 0,
    items: ids.map((id) => ({ id, order: shuffle([0, 1, 2, 3]), selected: null, submitted: false })),
  };
  saveState();
  render();
  window.scrollTo(0, 0);
}

function score() {
  return state.items.filter((item) => item.submitted && item.selected === questionsById.get(item.id).correct).length;
}

function resetSession() {
  if (state?.phase === "question" && !window.confirm("Zakończyć bieżącą sesję i wrócić do ustawień?")) return;
  state = null;
  try { localStorage.removeItem(storageKey); } catch (_) { }
  renderSetup();
  window.scrollTo(0, 0);
}

function advance() {
  state.position += 1;
  if (state.position >= state.items.length) {
    state.phase = "results";
    reviewFilter = "mistakes";
  }
  saveState();
  render();
  window.scrollTo(0, 0);
}

function submitAnswer(selected) {
  const item = state.items[state.position];
  if (item.submitted) return;
  item.selected = selected;
  item.submitted = true;
  saveState();
  if (state.mode === "exam") advance();
  else renderQuestion();
}

function renderLesson(question, open = false) {
  if (state.mode !== "practice" || question.levelId !== "advanced") return "";
  const lesson = advancedLessons[question.id];
  const heading = open ? "h3" : "h4";
  const definitions = lesson.terms.map((key) => {
    const [term, definition] = studyGlossary[key];
    return `<div><dt>${escapeHtml(term)}</dt><dd>${escapeHtml(definition)}</dd></div>`;
  }).join("");

  return `
    <details class="lesson" ${open ? "open" : ""}>
      <summary>Wyjaśnienie i słownik</summary>
      <div class="lesson-body">
        <${heading}>Dlaczego ta odpowiedź jest poprawna?</${heading}>
        <p>${escapeHtml(lesson.why)}</p>
        <div class="lesson-example">
          <${heading}>Przykład</${heading}>
          <p>${escapeHtml(lesson.example)}</p>
        </div>
        <${heading}>Dlaczego pozostałe odpowiedzi są błędne?</${heading}>
        <p>${escapeHtml(lesson.alternatives)}</p>
        <${heading}>Słownik pojęć</${heading}>
        <dl>${definitions}</dl>
      </div>
    </details>
  `;
}

function renderQuestion() {
  const item = state.items[state.position];
  const question = questionsById.get(item.id);
  const answered = item.submitted;
  const correct = item.selected === question.correct;
  const lesson = answered ? renderLesson(question, true) : "";
  const category = categoriesById.get(question.category);
  const completed = state.items.filter((entry) => entry.submitted).length;
  const options = item.order.map((choice, displayIndex) => {
    const status = answered && choice === question.correct ? " is-correct" : answered && choice === item.selected ? " is-wrong" : "";
    return `<label class="answer-option${status}"><input type="radio" name="answer" value="${choice}" ${item.selected === choice ? "checked" : ""} ${answered ? "disabled" : ""}><span class="answer-letter" aria-hidden="true">${"ABCD"[displayIndex]}</span><span class="answer-text">${escapeHtml(question.choices[choice])}</span></label>`;
  }).join("");
  const feedback = answered ? `
    <section class="feedback ${correct ? "good" : "bad"}" aria-live="polite">
      <h2 tabindex="-1">${correct ? "Dobra odpowiedź" : item.selected === null ? "Pytanie pominięte" : "Jeszcze nie tym razem"}</h2>
      ${correct && !lesson ? "" : `<p><strong>Poprawna odpowiedź:</strong> ${escapeHtml(question.choices[question.correct])}</p>`}
      <p>${escapeHtml(question.explanation)}</p>
      ${sourceLink(question)}
    </section>
    ${lesson}
    <div class="feedback-actions"><button class="primary-btn" id="next-question" type="button">${state.position + 1 === state.items.length ? "Zobacz wynik" : "Następne pytanie"} <span aria-hidden="true">→</span></button></div>
  ` : "";

  app.innerHTML = `
    <div class="run-shell">
      <div class="run-top"><button class="quiet-btn" id="reset-session" type="button">← Zmień ustawienia</button><small>${state.mode === "practice" ? "Tryb nauki" : "Tryb egzaminu"}</small></div>
      <div class="progress-head"><span>Pytanie ${state.position + 1} z ${state.items.length}</span><span>${completed} ukończonych</span></div>
      <div class="progress-track" role="progressbar" aria-label="Postęp quizu" aria-valuemin="0" aria-valuemax="${state.items.length}" aria-valuenow="${completed}"><div class="progress-fill" style="width:${completed / state.items.length * 100}%"></div></div>
      <div class="question-layout">
        <aside class="run-aside"><div class="aside-label">Twój zakres</div><strong>${escapeHtml(categoryName(state.category))}</strong><p class="aside-hint">${escapeHtml(levelsById.get(state.levelFilter)?.name || "Wszystkie poziomy")}</p><div class="aside-rule"></div><div class="aside-label">${state.mode === "practice" ? "Poprawne" : "Ukończone"}</div><div class="aside-number">${state.mode === "practice" ? score() : completed}<span> / ${state.items.length}</span></div><p class="aside-hint">${state.mode === "practice" ? "Po odpowiedzi zobaczysz wyjaśnienie i źródło." : "Odpowiedzi sprawdzisz po ostatnim pytaniu."}</p></aside>
        <section class="question-card" aria-labelledby="question-title">
          <span class="eyebrow">${escapeHtml(category.short)} · ${escapeHtml(question.level)}</span>
          <h1 id="question-title" tabindex="-1">${escapeHtml(question.prompt)}</h1>
          <form id="answer-form"><fieldset class="answers"><legend class="sr-only">Wybierz jedną odpowiedź</legend>${options}</fieldset>
            ${answered ? "" : `<div class="question-actions"><button class="quiet-btn" id="skip-question" type="button">Pomiń pytanie</button><button class="primary-btn" id="submit-answer" type="submit" ${item.selected === null ? "disabled" : ""}>${state.mode === "practice" ? "Sprawdź odpowiedź" : "Zapisz odpowiedź"} <span aria-hidden="true">→</span></button></div>`}
          </form>
          ${feedback}
        </section>
      </div>
    </div>
  `;
  document.getElementById("reset-session").addEventListener("click", resetSession);
  if (answered) {
    document.getElementById("next-question").addEventListener("click", advance);
    document.querySelector(".feedback").scrollIntoView({ block: lesson ? "start" : "nearest" });
  } else {
    const form = document.getElementById("answer-form");
    form.addEventListener("change", (event) => {
      if (event.target.name !== "answer") return;
      item.selected = Number(event.target.value);
      document.getElementById("submit-answer").disabled = false;
      saveState();
    });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const selected = form.querySelector('input[name="answer"]:checked');
      if (selected) submitAnswer(Number(selected.value));
    });
    document.getElementById("skip-question").addEventListener("click", () => submitAnswer(null));
  }
  document.querySelector(lesson ? ".feedback h2" : "#question-title").focus({ preventScroll: true });
}

function renderResults() {
  const total = state.items.length;
  const correct = score();
  const mistakes = state.items.filter((item) => item.selected !== questionsById.get(item.id).correct);
  const percentage = Math.round(correct / total * 100);
  const headline = percentage >= 85 ? "Świetnie znasz ten materiał." : percentage >= 60 ? "Dobra baza do dalszej nauki." : "Warto wrócić do wyjaśnień.";
  const breakdown = window.quizLevels.map((level) => {
    const items = state.items.filter((item) => questionsById.get(item.id).levelId === level.id);
    const correctAtLevel = items.filter((item) => item.selected === questionsById.get(item.id).correct).length;
    return `<div class="level-result"><span>${escapeHtml(level.name)}</span><strong>${correctAtLevel} / ${items.length}</strong></div>`;
  }).join("");
  const reviewed = reviewFilter === "mistakes" ? mistakes : state.items;
  const list = reviewed.map((item, index) => {
    const question = questionsById.get(item.id);
    const isCorrect = item.selected === question.correct;
    return `<article class="review-item"><div class="review-meta"><span>${escapeHtml(categoriesById.get(question.category).short)} · ${escapeHtml(question.level)}</span><span>·</span><span>${index + 1} / ${reviewed.length}</span><span class="review-badge ${isCorrect ? "good" : "bad"}">${isCorrect ? "Poprawnie" : item.selected === null ? "Pominięte" : "Do powtórki"}</span></div><h3>${escapeHtml(question.prompt)}</h3><p class="your-answer">Twoja odpowiedź: ${item.selected === null ? "brak" : escapeHtml(question.choices[item.selected])}</p><p class="correct-answer">Poprawna odpowiedź: ${escapeHtml(question.choices[question.correct])}</p><p class="review-explanation">${escapeHtml(question.explanation)}</p>${sourceLink(question)}
      ${renderLesson(question)}
    </article>`;
  }).join("");

  app.innerHTML = `
    <div class="results-shell">
      <section class="result-hero" aria-labelledby="results-title"><div><span class="eyebrow">Sesja ukończona</span><h1 id="results-title" tabindex="-1">${headline}</h1><p>Poprawne odpowiedzi: ${correct} z ${total}. ${mistakes.length === 0 ? "Wszystkie pytania rozwiązane poprawnie." : `Do powtórki: ${mistakes.length}.`}</p></div><div class="result-score" aria-label="Wynik ${percentage} procent"><strong>${percentage}%</strong><span>Wynik</span></div></section>
      <div class="level-results" aria-label="Wynik według poziomu">${breakdown}</div>
      <div class="result-actions"><button class="primary-btn" id="new-session" type="button">Nowa sesja <span aria-hidden="true">→</span></button>${mistakes.length ? `<button class="secondary-btn" id="retry-mistakes" type="button">Powtórz błędne (${mistakes.length})</button>` : ""}</div>
      <section aria-labelledby="review-title"><div class="review-head"><h2 id="review-title">Przegląd odpowiedzi</h2><div class="review-tabs" aria-label="Filtr przeglądu"><button type="button" data-review="mistakes" aria-pressed="${reviewFilter === "mistakes"}">Do powtórki (${mistakes.length})</button><button type="button" data-review="all" aria-pressed="${reviewFilter === "all"}">Wszystkie (${total})</button></div></div><div class="review-list">${list || `<div class="empty-state">Nie ma błędnych odpowiedzi. Możesz zobaczyć wszystkie pytania lub rozpocząć nową sesję.</div>`}</div></section>
    </div>
  `;
  document.getElementById("new-session").addEventListener("click", resetSession);
  document.getElementById("retry-mistakes")?.addEventListener("click", () => startSession(shuffle(mistakes.map((item) => item.id)), state.mode, state.category, state.levelFilter));
  document.querySelectorAll("[data-review]").forEach((button) => button.addEventListener("click", () => {
    reviewFilter = button.dataset.review;
    renderResults();
    document.getElementById("review-title").scrollIntoView({ block: "start" });
  }));
  document.getElementById("results-title").focus({ preventScroll: true });
}

function render() {
  if (!state) renderSetup();
  else if (state.phase === "results") renderResults();
  else renderQuestion();
}

document.addEventListener("keydown", (event) => {
  if (!state || state.phase !== "question" || state.items[state.position].submitted) return;
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (["INPUT", "SELECT", "BUTTON", "TEXTAREA"].includes(event.target.tagName)) return;
  if (!/^[1-4]$/.test(event.key)) return;
  const input = document.querySelectorAll('input[name="answer"]')[Number(event.key) - 1];
  if (!input) return;
  input.checked = true;
  input.dispatchEvent(new Event("change", { bubbles: true }));
  input.focus();
  event.preventDefault();
});

render();
