// Teacher screen: speak or type a sentence, see the pictogram row.
import { sentenceToItems, cardLabel } from './pipeline.js';
import { createLearned } from './learned.js';
import { createArasaac, pictoUrl } from './arasaac.js';
import { getSettings } from './settings-store.js';
import { isSpeechSupported, listen } from './speech.js';
import { fitGrid } from './layout.js';

export const learned = createLearned();
export const arasaac = createArasaac();

// fromQuick: the row was loaded from a quick sentence and must stay exactly as saved.
const state = { text: '', items: [], offline: false, fromQuick: false };
export const getState = () => state;

const $ = (id) => document.getElementById(id);
const els = {
  text: $('text'), textContent: $('text-content'), form: $('text-form'), input: $('text-input'),
  hint: $('hint'), row: $('row'), mic: $('mic'), show: $('show'), save: $('save'), clear: $('clear'),
};

// Hooks filled in by other modules (picker, quick sentences, child view, settings).
export const hooks = {
  cardTap: null, // (index) => void
  addTap: null, // () => void
  photoUrl: null, // async (photoId) => url | null
};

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
    img.src = pictoUrl(picto.id);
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
  container.style.gridTemplateColumns = `repeat(${cols}, ${size}px)`;
  container.style.setProperty('--size', size + 'px');
  if (ratio) container.style.setProperty('--label', Math.floor(size * ratio) + 'px');
  for (const card of container.children) card.style.width = size + 'px';
}

export function rerender() {
  const { row } = els;
  row.replaceChildren();
  state.items.forEach((item, index) => {
    const card = buildCard(item);
    card.setAttribute('role', 'button');
    card.tabIndex = 0;
    card.setAttribute('aria-label', `${displayLabel(cardLabel(item))} – antippen zum Ändern`);
    card.addEventListener('click', () => hooks.cardTap?.(index));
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
  const empty = state.items.length === 0;
  els.show.disabled = empty;
  els.save.disabled = empty;
  els.clear.disabled = empty && !state.text;
  showText(state.text);
}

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
  setHint('');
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

// --- Microphone ---
let session = null;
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

els.mic.addEventListener('click', () => (session ? stopListening() : startListening()));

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

new ResizeObserver(() => layoutCards(els.row, els.row.children.length)).observe(els.row);
applySettings();
