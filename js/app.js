// Teacher screen: speak or type a sentence, see the pictogram row.
import { sentenceToItems, cardLabel } from './pipeline.js';
import { createLearned } from './learned.js';
import { createArasaac, pictoSrc } from './arasaac.js';
import { createBildwort, withBildwort } from './bildwort.js';
import { getSettings } from './settings-store.js';
import { isSpeechSupported, listen } from './speech.js';
import { fitGrid } from './layout.js';
import { buildPlan, planFields, fieldPicture } from './plans.js';
import { renderPlan } from './plan-view.js';
import { needsFreshPage, saveHandoff, takeHandoff } from './handoff.js';

export const learned = createLearned();
// Searches ARASAAC and BildWort (symbole.urff.app) together.
export const arasaac = withBildwort(createArasaac(), createBildwort());

// fromQuick: the row was loaded from a saved sentence and must stay exactly as saved.
// mode: 'row' (Bildreihe) or a plan kind: 'firstthen' | 'steps' | 'alt'; plan is set in plan modes.
const state = { text: '', items: [], offline: false, fromQuick: false, mode: 'row', plan: null };
export const getState = () => state;

const $ = (id) => document.getElementById(id);
const els = {
  text: $('text'), textContent: $('text-content'), form: $('text-form'), input: $('text-input'),
  hint: $('hint'), row: $('row'), mic: $('mic'), show: $('show'), save: $('save'), clear: $('clear'),
  modes: $('modes'),
};

// Hooks filled in by other modules (picker, quick sentences, child view, settings).
export const hooks = {
  cardTap: null, // (index) => void
  addTap: null, // () => void
  photoUrl: null, // async (photoId) => url | null
  fieldTap: null, // (ref) => void, ref = { slot, index? } of a plan field
};

const EXAMPLES = {
  firstthen: 'Sag z. B.: «Zuerst Mathe, dann Pause»',
  steps: 'Sag z. B.: «Zuerst Hände waschen, dann essen, dann Zähne putzen»',
  alt: 'Sag z. B.: «Wenn es zu laut ist, roter Weg schreien, grüner Weg Gehörschutz anziehen»',
};

const EMPTY_FIELD = () => ({ text: '', picto: null, alternatives: [] });
export function emptyPlan(kind) {
  if (kind === 'firstthen') return { kind, first: EMPTY_FIELD(), then: EMPTY_FIELD() };
  if (kind === 'steps') return { kind, steps: [] };
  return { kind, situation: EMPTY_FIELD(), red: [], green: [] };
}

// Something to show, save or clear?
export const hasContent = () => (state.mode === 'row'
  ? state.items.length > 0
  : planFields(state.plan).some((f) => f.text || f.picto));

const standalone = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

// ARASAAC keywords use ß; Swiss spelling does not.
export const displayLabel = (s) => String(s ?? '').replaceAll('ß', 'ss');

export function setHint(text = '', warn = false) {
  els.hint.textContent = text;
  els.hint.classList.toggle('warn', warn);
}

export function renderCardImage(img, picto) {
  if (picto.photo) {
    img.classList.add('photo');
    hooks.photoUrl?.(picto.photo).then((url) => { if (url) img.src = url; });
  } else {
    img.src = pictoSrc(picto);
  }
  img.alt = displayLabel(picto.label);
  img.draggable = false;
}

// Builds one card element; used by the teacher row and the child view.
export function buildCard(item) {
  const card = document.createElement('div');
  card.className = 'card';
  const pic = document.createElement('div');
  pic.className = 'pic';
  const word = document.createElement('div');
  word.className = 'word';
  if (item.picto) {
    const img = document.createElement('img');
    renderCardImage(img, item.picto);
    pic.append(img);
    word.textContent = displayLabel(cardLabel(item));
  } else if (item.source === 'text') {
    card.classList.add('text');
    pic.textContent = displayLabel(cardLabel(item));
    word.textContent = '';
  } else {
    card.classList.add('none');
    pic.textContent = '?';
    word.textContent = displayLabel(cardLabel(item));
  }
  card.append(pic, word);
  return card;
}

// Sizes the cards to fill the container. With labelRatio the word below grows with the card.
export function layoutCards(container, count, { labelRatio = 0 } = {}) {
  const style = getComputedStyle(container);
  const gap = parseFloat(style.getPropertyValue('--gap')) || 12;
  const showWords = !document.body.classList.contains('no-words');
  const fixedLabel = showWords && !labelRatio ? (parseFloat(style.getPropertyValue('--label')) || 34) + 4 : 0;
  const ratio = showWords ? labelRatio : 0;
  const { cols, size } = fitGrid(count, container.clientWidth, container.clientHeight,
    { gap, label: fixedLabel, labelRatio: ratio, max: 420 });
  container.classList.remove('has-plan');
  container.style.gridTemplateColumns = `repeat(${cols}, ${size}px)`;
  container.style.setProperty('--size', size + 'px');
  if (ratio) container.style.setProperty('--label', Math.floor(size * ratio) + 'px');
  [...container.children].forEach((card, i) => {
    card.style.width = size + 'px';
    card.classList.toggle('line-start', i % cols === 0);
  });
}

function renderPlanRow() {
  if (!state.plan) state.plan = emptyPlan(state.mode);
  renderPlan(els.row, state.plan, {
    renderImage: renderCardImage,
    onFieldTap: (ref) => hooks.fieldTap?.(ref),
    onAdd: state.mode === 'steps' && hasContent() ? addStep : null,
    onToggle: (ref) => updateField(ref, { done: !getField(state.plan, ref).done }),
  });
}

function addStep() {
  const steps = [...state.plan.steps, EMPTY_FIELD()];
  state.plan = { ...state.plan, steps };
  rerender();
  hooks.fieldTap?.({ slot: 'steps', index: steps.length - 1 });
}

function updateButtons() {
  const empty = !hasContent();
  els.show.disabled = empty;
  els.save.disabled = empty;
  els.clear.disabled = empty && !state.text;
  for (const b of els.modes.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.mode === state.mode));
}

export function rerender() {
  if (state.mode !== 'row') {
    renderPlanRow();
    updateButtons();
    showText(state.text);
    return;
  }
  const { row } = els;
  row.replaceChildren();
  state.items.forEach((item, index) => {
    const card = buildCard(item);
    card.setAttribute('role', 'button');
    card.tabIndex = 0;
    card.setAttribute('aria-label', `${displayLabel(cardLabel(item))} – antippen zum Ändern`);
    card.addEventListener('click', () => hooks.cardTap?.(index));
    if (index > 0 && hooks.addTap) {
      // Small «+» on the border to the previous picture: insert a picture here.
      const ins = document.createElement('button');
      ins.type = 'button';
      ins.className = 'insert';
      ins.textContent = '+';
      ins.setAttribute('aria-label', 'Bild hier einfügen');
      ins.addEventListener('click', (e) => { e.stopPropagation(); hooks.addTap(index); });
      card.append(ins);
    }
    row.append(card);
  });
  if (state.items.length && hooks.addTap) {
    const add = document.createElement('div');
    add.className = 'card add';
    add.setAttribute('role', 'button');
    add.setAttribute('aria-label', 'Bild hinzufügen');
    add.innerHTML = '<div class="pic">+</div><div class="word"></div>';
    add.addEventListener('click', () => hooks.addTap());
    row.append(add);
  }
  layoutCards(row, row.children.length);
  updateButtons();
  showText(state.text);
}

// --- Plans ---
export const getField = (plan, { slot, index }) => (index === undefined ? plan[slot] : plan[slot][index]);

// Replaces one field of the current plan (a copy, so a saved plan is never changed in place).
export function updateField(ref, patch) {
  const plan = structuredClone(state.plan);
  const field = { ...getField(plan, ref), ...patch };
  if (ref.index === undefined) plan[ref.slot] = field;
  else plan[ref.slot][ref.index] = field;
  state.plan = plan;
  rerender();
}

// New text for a field: keep its picture, or look one up if it has none.
export async function setFieldText(ref, text) {
  const t = text.trim();
  updateField(ref, { text: t });
  if (!t || getField(state.plan, ref).picto) return;
  const plan = state.plan;
  try {
    const found = await fieldPicture(t, { learned, arasaac });
    if (state.plan !== plan) return; // changed meanwhile
    updateField(ref, found);
  } catch (err) {
    console.error(err);
  }
}

export function setPlan(text, plan, { fromQuick = false } = {}) {
  runId += 1;
  els.mic.classList.remove('busy');
  state.mode = plan.kind;
  state.text = text;
  state.plan = plan;
  state.fromQuick = fromQuick;
  state.offline = false;
  setHint('');
  rerender();
}

export function setMode(mode) {
  if (mode === state.mode) return;
  runId += 1; // a lookup for the old mode must not draw
  els.mic.classList.remove('busy');
  state.mode = mode;
  state.plan = null;
  state.items = mode === 'row' ? state.items : [];
  const text = state.fromQuick ? '' : state.text;
  state.text = text;
  state.fromQuick = false;
  setHint(mode === 'row' ? '' : EXAMPLES[mode]);
  rerender();
  if (text) run(text);
}

els.modes.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-mode]');
  if (b) setMode(b.dataset.mode);
});

export function setItems(items) {
  state.items = items;
  rerender();
}

let runId = 0;

export function setSentence(text, items, { fromQuick = false } = {}) {
  runId += 1; // a lookup still running must not overwrite this row
  els.mic.classList.remove('busy');
  state.text = text;
  state.fromQuick = fromQuick;
  state.items = items;
  state.offline = false;
  if (fromQuick) state.mode = 'row';
  if (state.mode !== 'row') state.plan = null;
  setHint(state.mode !== 'row' && !text ? EXAMPLES[state.mode] : '');
  rerender();
}

function showText(text, interim = false) {
  els.textContent.textContent = text || 'Mikrofon antippen und sprechen';
  els.textContent.classList.toggle('placeholder', !text && !interim);
}

export async function run(text) {
  const clean = text.trim();
  if (!clean) { showText(state.text); return; }
  const id = ++runId;
  showText(clean);
  setHint('Suche Bilder …');
  els.mic.classList.add('busy');
  if (state.mode !== 'row') return runPlan(clean, id);
  try {
    const { items, offline } = await sentenceToItems(clean, { learned, arasaac, level: getSettings().level });
    if (id !== runId) return;
    if (!items.length) {
      // Only filler words («äh», «halt»): keep the checked row.
      showText(state.text);
      setHint(offline ? 'Keine Verbindung zu ARASAAC' : 'Keine Bilder für diesen Satz – die bisherigen bleiben.', true);
      return;
    }
    state.text = clean;
    state.items = items;
    state.offline = offline;
    state.fromQuick = false;
    setHint(offline ? 'Keine Verbindung zu ARASAAC' : '', offline);
    rerender();
  } catch (err) {
    if (id === runId) setHint('Das hat nicht geklappt. Bitte nochmals versuchen.', true);
    console.error(err);
  } finally {
    if (id === runId) els.mic.classList.remove('busy');
  }
}

async function runPlan(clean, id) {
  const mode = state.mode;
  try {
    const { plan, offline } = await buildPlan(mode, clean, { learned, arasaac });
    if (id !== runId || mode !== state.mode) return;
    if (!planFields(plan).some((f) => f.text)) {
      showText(state.text);
      setHint('Nichts erkannt. ' + EXAMPLES[mode], true);
      return;
    }
    state.text = clean;
    state.plan = plan;
    state.offline = offline;
    state.fromQuick = false;
    setHint(offline ? 'Keine Verbindung zu ARASAAC' : '', offline);
    rerender();
  } catch (err) {
    if (id === runId) setHint('Das hat nicht geklappt. Bitte nochmals versuchen.', true);
    console.error(err);
  } finally {
    if (id === runId) els.mic.classList.remove('busy');
  }
}

// --- Microphone ---
let session = null;
let recordings = 0; // recordings started on this page load (see handoff.js)
let discardFinal = false; // set by «Alles löschen» so a late result does not refill the row
const ERRORS = {
  'not-allowed': 'Mikrofon ist nicht erlaubt. Du kannst den Satz auch eintippen.',
  'service-not-allowed': 'Mikrofon ist nicht erlaubt. Du kannst den Satz auch eintippen.',
  'no-speech': 'Nichts gehört – nochmals versuchen.',
  'network': 'Keine Verbindung.',
  'audio-capture': 'Kein Mikrofon gefunden.',
  'aborted': 'Aufnahme wurde abgebrochen – nochmals antippen.',
  'language-not-supported': 'Schweizer Erkennung geht hier nicht – in den Einstellungen «Deutsch (Deutschland)» wählen.',
};

function stopListening() {
  session?.stop();
}

function startListening() {
  discardFinal = false;
  closeTextEdit();
  setHint('Ich höre zu …');
  els.mic.classList.add('listening');
  els.mic.setAttribute('aria-label', 'Aufnahme stoppen');
  els.text.classList.add('listening');
  recordings += 1;
  session = listen({
    lang: getSettings().lang,
    onInterim: (t) => showText(t, true),
    onFinal: (t) => {
      if (discardFinal) return;
      if (t.trim()) run(t);
      else { setHint('Nichts gehört – nochmals versuchen.'); showText(state.text); }
    },
    onError: (code) => {
      const blocked = code === 'not-allowed' || code === 'service-not-allowed' || code === 'start-failed';
      if (blocked && standalone()) {
        setHint('Mikrofon geht nur im Safari-Tab – oder Diktier-Taste der Tastatur benutzen.', true);
      } else {
        setHint(ERRORS[code] ?? `Spracherkennung hat nicht geklappt (${code}). Nochmals antippen.`, true);
      }
      if (blocked) openTextEdit();
      showText(state.text);
    },
    onEnd: () => {
      session = null;
      els.mic.classList.remove('listening');
      els.mic.setAttribute('aria-label', 'Sprechen');
      els.text.classList.remove('listening');
      if (els.hint.textContent === 'Ich höre zu …') setHint('');
    },
  });
}

els.mic.addEventListener('click', () => {
  if (session) { stopListening(); return; }
  if (needsFreshPage(navigator, recordings)) {
    // iPhone/iPad: a second recognition on the same page hears nothing. Reload and listen at once.
    try {
      saveHandoff(sessionStorage, state, { listen: true });
      els.mic.classList.add('busy');
      location.reload();
      return;
    } catch (err) {
      console.error(err); // storage not available: try on this page anyway
    }
  }
  startListening();
});

// After such a reload: put back sentence, pictures or plan, then listen.
export function resumeAfterReload() {
  let h = null;
  try { h = takeHandoff(sessionStorage); } catch { /* storage not available */ }
  if (!h) return;
  Object.assign(state, { plan: null, items: [] }, h.state);
  rerender();
  if (h.listen && isSpeechSupported()) startListening();
}

// --- Clear everything: sentence and pictures ---
els.clear.addEventListener('click', () => {
  if (session) discardFinal = true;
  stopListening();
  closeTextEdit();
  setSentence('', []);
});

// --- Typing as an alternative ---
function openTextEdit() {
  els.text.hidden = true;
  els.form.hidden = false;
  els.input.value = state.text;
  els.input.focus();
}
function closeTextEdit() {
  els.form.hidden = true;
  els.text.hidden = false;
}
els.text.addEventListener('click', openTextEdit);
els.form.addEventListener('submit', (e) => {
  e.preventDefault();
  const t = els.input.value;
  els.input.blur();
  closeTextEdit();
  run(t);
});

export function applySettings() {
  document.body.classList.toggle('no-words', !getSettings().showWords);
  rerender();
}

if (!isSpeechSupported()) {
  els.mic.hidden = true;
  setHint('Spracherkennung ist in diesem Browser nicht vorhanden. Bitte Satz eintippen.');
  openTextEdit();
}

new ResizeObserver(() => {
  if (state.mode === 'row') layoutCards(els.row, els.row.children.length);
  else renderPlanRow();
}).observe(els.row);
applySettings();
