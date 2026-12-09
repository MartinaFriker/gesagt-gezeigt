// Picker sheet: replace, remove or add a pictogram, use an own photo,
// or paste a picture the teacher copied from a web image search.
import { getState, setItems, hooks, learned, arasaac, renderCardImage, displayLabel, setHint,
  getField, updateField, setFieldText } from './app.js';
import { lemmaCandidates, tokenize } from './text.js';
import { insertItem } from './pipeline.js';
import { ArasaacOffline } from './arasaac.js';
import { openKv } from './kv.js';
import { createPhotos, squareJpeg, fitSquareJpeg } from './photos.js';

export const photos = createPhotos(openKv('photos'));
hooks.photoUrl = (id) => photos.url(id).catch(() => null);

const dialog = document.createElement('dialog');
dialog.className = 'sheet';
dialog.innerHTML = `
  <form method="dialog" class="sheet-head">
    <h2 class="sheet-title"></h2>
    <button class="btn" value="cancel">Abbrechen</button>
  </form>
  <form class="sheet-search sheet-text" hidden>
    <input type="text" enterkeyhint="done" autocomplete="off" aria-label="Text unter dem Bild">
    <button class="btn" type="submit">Text ändern</button>
  </form>
  <form class="sheet-search">
    <input type="search" enterkeyhint="search" autocomplete="off" placeholder="Anderes Wort suchen" aria-label="Anderes Wort suchen">
    <button class="btn" type="submit">Suchen</button>
  </form>
  <p class="sheet-status" role="status"></p>
  <div class="sheet-grid"></div>
  <div class="sheet-foot"><button class="btn danger sheet-remove" type="button">Bild entfernen</button></div>
  <input class="sheet-file" type="file" accept="image/*" hidden>`;
document.body.append(dialog);

const q = (sel) => dialog.querySelector(sel);
const title = q('.sheet-title');
const grid = q('.sheet-grid');
const status = q('.sheet-status');
const textForm = q('.sheet-text');
const textInput = textForm.querySelector('input');
const searchForm = q('.sheet-search:not(.sheet-text)');
const searchInput = searchForm.querySelector('input');
const removeBtn = q('.sheet-remove');
const fileInput = q('.sheet-file');

let current = null; // {word, onPick, onRemove, onText}
let searchId = 0; // newer searches win over slower older ones

function tile(picto) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'tile';
  const img = document.createElement('img');
  renderCardImage(img, picto);
  const span = document.createElement('span');
  span.textContent = displayLabel(picto.label);
  b.append(img, span);
  b.addEventListener('click', () => pick(picto));
  return b;
}

function photoTile() {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'tile photo-tile';
  b.innerHTML = '<span class="cam" aria-hidden="true">📷</span><span>Eigenes Foto</span>';
  b.addEventListener('click', () => fileInput.click());
  return b;
}

function actionTile(cls, icon, text, onClick) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'tile photo-tile ' + cls;
  b.innerHTML = `<span class="cam" aria-hidden="true">${icon}</span><span>${text}</span>`;
  b.addEventListener('click', onClick);
  return b;
}

// Opens a Google image search for the word in a new tab (only the word is sent).
function webSearch() {
  const term = searchInput.value.trim() || current?.word || '';
  if (!term) { status.textContent = 'Zuerst oben ein Wort eingeben.'; searchInput.focus(); return; }
  const url = 'https://www.google.com/search?tbm=isch&q=' + encodeURIComponent(term + ' piktogramm');
  window.open(url, '_blank', 'noopener');
  status.textContent = 'Passendes Bild lang antippen → «Kopieren». Dann hier «Bild einfügen» antippen.';
}

async function pasteImage() {
  if (!navigator.clipboard?.read) {
    status.textContent = 'Einfügen geht in diesem Browser nicht. Bild speichern und «Eigenes Foto» nehmen.';
    return;
  }
  try {
    for (const entry of await navigator.clipboard.read()) {
      const type = entry.types.find((t) => t.startsWith('image/'));
      if (type) return saveImage(await entry.getType(type), fitSquareJpeg, 'Bild wird gespeichert …');
    }
    status.textContent = 'Kein Bild kopiert. Im Web ein Bild lang antippen → «Kopieren».';
  } catch (err) {
    console.error(err);
    status.textContent = 'Kein Bild kopiert. Im Web ein Bild lang antippen → «Kopieren».';
  }
}

function showResults(pictos) {
  const web = actionTile('web-tile', '🌐', 'Im Web suchen', webSearch);
  const paste = actionTile('paste-tile', '📋', 'Bild einfügen', pasteImage);
  grid.replaceChildren(web, paste, photoTile(), ...pictos.map(tile));
  grid.classList.toggle('empty', !pictos.length);
}

function pick(picto) {
  const c = current;
  dialog.close();
  c?.onPick(picto);
}

async function exactThenLoose(term) {
  const seen = new Set();
  const out = [];
  const add = (list) => { for (const p of list) if (!seen.has(p.id)) { seen.add(p.id); out.push(p); } };
  for (const c of lemmaCandidates(term)) {
    add(await arasaac.search(c));
    if (out.length >= 6) break;
  }
  if (out.length < 12) add(await arasaac.loose(term));
  return out.slice(0, 24);
}

async function runSearch(term) {
  const t = term.trim().toLowerCase();
  if (!t) return;
  const id = ++searchId;
  status.textContent = 'Suche …';
  try {
    const results = await exactThenLoose(t);
    if (id !== searchId) return;
    status.textContent = results.length ? '' : 'Nichts bei ARASAAC gefunden. «Im Web suchen» oder anderes Wort versuchen.';
    showResults(results);
  } catch (err) {
    if (id !== searchId) return;
    status.textContent = err instanceof ArasaacOffline ? 'Keine Verbindung zu ARASAAC' : 'Suche hat nicht geklappt.';
    showResults([]);
  }
}

textForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const c = current;
  textInput.blur();
  dialog.close();
  c?.onText?.(textInput.value);
});

searchForm.addEventListener('submit', (e) => {
  e.preventDefault();
  searchInput.blur();
  runSearch(searchInput.value);
});

removeBtn.addEventListener('click', () => {
  const c = current;
  dialog.close();
  c?.onRemove?.();
});

// Stores a photo or pasted picture on this device and picks it for the current card.
async function saveImage(blob, convert, message) {
  if (!current) return;
  const c = current;
  status.textContent = message;
  try {
    const id = await photos.add(await convert(blob));
    if (current !== c) return; // sheet closed or reopened meanwhile
    const label = c.word || searchInput.value.trim() || 'Bild';
    pick({ photo: id, label: label.charAt(0).toUpperCase() + label.slice(1) });
  } catch (err) {
    console.error(err);
    if (current === c) status.textContent = 'Bild konnte nicht gelesen werden.';
  }
}

fileInput.addEventListener('change', () => {
  const file = fileInput.files?.[0];
  fileInput.value = '';
  if (file) saveImage(file, squareJpeg, 'Foto wird gespeichert …');
});

// Cmd/Ctrl+V with a copied picture while the sheet is open (computer, iPad keyboard).
dialog.addEventListener('paste', (e) => {
  const file = [...(e.clipboardData?.items ?? [])].find((i) => i.type.startsWith('image/'))?.getAsFile();
  if (!file) return;
  e.preventDefault();
  saveImage(file, fitSquareJpeg, 'Bild wird gespeichert …');
});

// The close event arrives later; keep the state of a sheet that was reopened meanwhile.
dialog.addEventListener('close', () => { if (!dialog.open) current = null; });

export function openPicker({ word, alternatives = [], onPick, onRemove = null, text = null, onText = null }) {
  searchId += 1; // drop results of a search from an earlier sheet
  current = { word, onPick, onRemove, onText };
  title.textContent = word ? `«${word}»` : onText ? 'Feld ausfüllen' : 'Bild hinzufügen';
  textForm.hidden = !onText;
  textInput.value = text ?? '';
  searchInput.value = word && !word.includes(' ') ? word : '';
  status.textContent = '';
  removeBtn.hidden = !onRemove;
  showResults(alternatives);
  dialog.showModal();
  if (!alternatives.length && word) runSearch(word);
  if (!word) (onText ? textInput : searchInput).focus();
}

// The row was replaced (new sentence) while the sheet was open: do not touch it.
function rowChanged() {
  setHint('Die Bildreihe hat sich inzwischen geändert – bitte nochmals antippen.', true);
}

// Teacher taps a card: replace or remove it, and remember the choice for this word.
hooks.cardTap = (index) => {
  const item = getState().items[index];
  if (!item) return;
  openPicker({
    word: item.word,
    alternatives: item.alternatives,
    onPick: (picto) => {
      if (getState().items[index] !== item) return rowChanged();
      const saved = learned.set(item.word, picto);
      const items = [...getState().items];
      items[index] = { ...item, picto, source: 'learned' };
      setItems(items);
      if (saved) setHint('Gemerkt: «' + item.word + '» → ' + displayLabel(picto.label));
      else setHint('Bild geändert, aber Speichern hat nicht geklappt (Speicher voll?).', true);
    },
    onRemove: () => {
      if (getState().items[index] !== item) return rowChanged();
      const saved = learned.set(item.word, { drop: true });
      setItems(getState().items.filter((_, i) => i !== index));
      if (saved) setHint('Gemerkt: «' + item.word + '» wird weggelassen');
      else setHint('Bild entfernt, aber Speichern hat nicht geklappt (Speicher voll?).', true);
    },
  });
};

// «+» card (end) or small «+» between two pictures: add a picture there; nothing is learned.
hooks.addTap = (at = getState().items.length) => {
  const before = getState().items;
  openPicker({
    word: '',
    onPick: (picto) => {
      if (getState().items !== before) return rowChanged();
      const word = searchInput.value.trim() || picto.label;
      setItems(insertItem(before, at, { word, picto, alternatives: [], source: 'learned' }));
    },
  });
};

// Plan field (Zuerst – dann, Ablaufplan, Alternativplan): change picture or text.
hooks.fieldTap = (ref) => {
  const plan = getState().plan;
  const field = plan && getField(plan, ref);
  if (!field) return;
  const unchanged = () => getState().plan && getField(getState().plan, ref) === field;
  openPicker({
    word: field.text,
    alternatives: field.alternatives,
    text: field.text,
    onText: (t) => {
      if (!unchanged()) return rowChanged();
      setFieldText(ref, t);
    },
    onPick: (picto) => {
      if (!unchanged()) return rowChanged();
      updateField(ref, { picto });
      // Remember the picture for this wording, like a corrected word in the picture row.
      const tokens = tokenize(field.text);
      if (tokens.length && tokens.length <= 4) learned.set(tokens.join(' '), picto);
    },
    onRemove: field.picto ? () => {
      if (!unchanged()) return rowChanged();
      updateField(ref, { picto: null });
    } : null,
  });
};
