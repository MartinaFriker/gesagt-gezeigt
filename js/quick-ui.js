// «Satz speichern» (star) and «Sätze gespeichert» (list) in the bottom bar.
import { getState, setSentence, renderCardImage, setHint } from './app.js';
import { openKv } from './kv.js';
import { createQuick } from './quick.js';

const quick = createQuick(openKv('quick'));

function sheet(html) {
  const d = document.createElement('dialog');
  d.className = 'sheet';
  d.innerHTML = html;
  document.body.append(d);
  return d;
}

// --- Save ---
const saveDialog = sheet(`
  <form method="dialog" class="sheet-head"><h2 class="sheet-title">Satz speichern</h2>
    <button class="btn" value="cancel">Abbrechen</button></form>
  <form class="sheet-search save-form">
    <input type="text" enterkeyhint="done" autocomplete="off" aria-label="Name des Satzes">
    <button class="btn primary" type="submit">Speichern</button>
  </form>`);
const saveForm = saveDialog.querySelector('.save-form');
const saveName = saveForm.querySelector('input');

document.getElementById('save').addEventListener('click', () => {
  if (!getState().items.length) return;
  saveName.value = getState().text;
  saveDialog.showModal();
  saveName.select();
});

saveForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  saveDialog.close();
  try {
    await quick.save(saveName.value, getState().items);
    setHint('Satz gespeichert');
  } catch (err) {
    console.error(err);
    setHint('Speichern hat nicht geklappt.', true);
  }
});

// --- List ---
const listDialog = sheet(`
  <form method="dialog" class="sheet-head"><h2 class="sheet-title">Sätze gespeichert</h2>
    <button class="btn" value="cancel">Schliessen</button></form>
  <p class="sheet-status" role="status"></p>
  <ul class="quick-list"></ul>`);
const list = listDialog.querySelector('.quick-list');
const listStatus = listDialog.querySelector('.sheet-status');

function entryRow(entry) {
  const li = document.createElement('li');
  li.className = 'quick-entry';
  const open = document.createElement('button');
  open.type = 'button';
  open.className = 'quick-open';
  const name = document.createElement('span');
  name.className = 'quick-name';
  name.textContent = entry.name;
  const thumbs = document.createElement('span');
  thumbs.className = 'quick-thumbs';
  for (const item of entry.items.slice(0, 6)) {
    if (item.picto) {
      const img = document.createElement('img');
      renderCardImage(img, item.picto);
      thumbs.append(img);
    } else {
      const s = document.createElement('span');
      s.className = 'quick-word';
      s.textContent = item.word;
      thumbs.append(s);
    }
  }
  open.append(name, thumbs);
  open.addEventListener('click', () => {
    listDialog.close();
    setSentence(entry.name, structuredClone(entry.items), { fromQuick: true });
  });

  const del = document.createElement('button');
  del.type = 'button';
  del.className = 'icon-btn quick-del';
  del.setAttribute('aria-label', `«${entry.name}» löschen`);
  del.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6l1 2h4v2H4V5h4l1-2Zm-3 6h12l-1 12H7L6 9Zm4 2v8h2v-8h-2Zm4 0v8h2v-8h-2Z"/></svg>';
  del.addEventListener('click', async () => {
    if (!confirm(`«${entry.name}» wirklich löschen?`)) return;
    await quick.remove(entry.id);
    li.remove();
    if (!list.children.length) listStatus.textContent = 'Noch keine Sätze gespeichert. Mit dem Stern speicherst du eine Bildreihe.';
  });

  li.append(open, del);
  return li;
}

document.getElementById('quick').addEventListener('click', async () => {
  listStatus.textContent = '';
  list.replaceChildren();
  listDialog.showModal();
  try {
    const entries = await quick.list();
    if (!entries.length) listStatus.textContent = 'Noch keine Sätze gespeichert. Mit dem Stern speicherst du eine Bildreihe.';
    list.append(...entries.map(entryRow));
  } catch (err) {
    console.error(err);
    listStatus.textContent = 'Gespeicherte Sätze konnten nicht geladen werden.';
  }
});

export { quick };
