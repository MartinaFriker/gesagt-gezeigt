// Settings sheet: word level, recognition language, words under pictures, learned words, info.
import { getState, learned, run, applySettings, displayLabel } from './app.js';
import { getSettings, saveSettings } from './settings-store.js';

const LEVELS = [
  [1, 'Stufe 1 – Wichtige Wörter', 'Tun-Wörter, Namenwörter, Eigenschaften, Zeit- und Ortswörter, «nicht», Fragewörter.'],
  [2, 'Stufe 2 – Mehr Wörter', 'Zusätzlich Personen (ich, du …), «und/oder/aber» und Wörter wie «mit», «zu», «in».'],
  [3, 'Stufe 3 – Wort für Wort', 'Zusätzlich «der/die/das», «mein/dein» und Hilfsverben (ist, hat …).'],
];

const d = document.createElement('dialog');
d.className = 'sheet settings';
d.innerHTML = `
  <form method="dialog" class="sheet-head"><h2 class="sheet-title">Einstellungen</h2>
    <button class="btn" value="close">Fertig</button></form>
  <div class="settings-body">
    <fieldset><legend>Wortstufe</legend>
      ${LEVELS.map(([v, t, e]) => `<label class="choice"><input type="radio" name="level" value="${v}">
        <span><b>${t}</b><small>${e}</small></span></label>`).join('')}
    </fieldset>
    <fieldset><legend>Erkennung</legend>
      <label class="choice"><input type="radio" name="lang" value="de-CH"><span><b>Deutsch (Schweiz)</b></span></label>
      <label class="choice"><input type="radio" name="lang" value="de-DE"><span><b>Deutsch (Deutschland)</b></span></label>
    </fieldset>
    <fieldset><legend>Anzeige</legend>
      <label class="choice switch"><span><b>Wörter unter den Bildern</b></span><input type="checkbox" name="showWords"></label>
    </fieldset>
    <fieldset><legend>Gelernte Wörter</legend>
      <ul class="learned-list"></ul>
    </fieldset>
    <fieldset class="info"><legend>Info</legend>
      <p>Piktogramme: Sergio Palao. Herkunft: ARASAAC (<a href="https://arasaac.org" target="_blank" rel="noopener">https://arasaac.org</a>). Lizenz: CC BY-NC-SA. Eigentum: Gobierno de Aragón (Spanien).</p>
      <p>Weitere Piktogramme: BildWort, <a href="https://symbole.urff.app" target="_blank" rel="noopener">symbole.urff.app</a>. Lizenz: <a href="https://creativecommons.org/licenses/by/4.0/deed.de" target="_blank" rel="noopener">CC BY 4.0</a>. Die Motive sind mit KI erstellt und von der Redaktion ausgewählt.</p>
      <p>Die Spracherkennung übernimmt der Browser (Apple oder Google). Die App selbst speichert keine Aufnahmen. Um Bilder zu finden, sendet sie die Wörter an ARASAAC und symbole.urff.app. Gelernte Wörter, eigene Fotos und gespeicherte Sätze bleiben nur auf diesem Gerät.</p>
      <p class="version">Version: –</p>
      <p>Tipp: Die App über «Teilen → Zum Home-Bildschirm» installieren. Im normalen Safari-Tab kann Safari gespeicherte Wörter, Fotos und gespeicherte Sätze löschen, wenn die Seite länger als 7 Tage nicht geöffnet wurde.</p>
    </fieldset>
  </div>`;
document.body.append(d);

const list = d.querySelector('.learned-list');

function renderLearned() {
  const entries = learned.list();
  if (!entries.length) {
    list.innerHTML = '<li class="empty">Noch nichts gelernt. Tippe in der Bildreihe auf ein Bild, um es zu ändern.</li>';
    return;
  }
  list.replaceChildren(...entries.map(({ phrase, entry }) => {
    const li = document.createElement('li');
    const text = document.createElement('span');
    const target = entry.drop ? 'weglassen' : entry.photo ? `eigenes Foto (${displayLabel(entry.label)})` : displayLabel(entry.label);
    text.textContent = `«${phrase}» → ${target}`;
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'btn danger small';
    del.textContent = 'Löschen';
    del.setAttribute('aria-label', `«${phrase}» vergessen`);
    del.addEventListener('click', () => { learned.remove(phrase); renderLearned(); });
    li.append(text, del);
    return li;
  }));
}

function fill() {
  const s = getSettings();
  d.querySelector(`input[name=level][value="${s.level}"]`).checked = true;
  d.querySelector(`input[name=lang][value="${s.lang}"]`).checked = true;
  d.querySelector('input[name=showWords]').checked = s.showWords;
  renderLearned();
}

d.addEventListener('change', (e) => {
  const t = e.target;
  if (t.name === 'level') {
    saveSettings({ level: Number(t.value) });
    // A loaded quick sentence stays exactly as saved.
    // Word levels only apply to the picture row, not to plans.
    if (getState().mode === 'row' && getState().text && !getState().fromQuick) run(getState().text);
  } else if (t.name === 'lang') {
    saveSettings({ lang: t.value });
  } else if (t.name === 'showWords') {
    saveSettings({ showWords: t.checked });
    applySettings();
  }
});

// The installed version is the name of the service worker's shell cache (gg-shell-vN).
async function showVersion() {
  const el = d.querySelector('.version');
  try {
    const shell = (await caches.keys()).find((k) => k.startsWith('gg-shell-'));
    el.textContent = 'Version: ' + (shell ? shell.slice('gg-shell-'.length) : 'ohne Offline-Speicher');
  } catch {
    el.textContent = 'Version: unbekannt';
  }
}

document.getElementById('gear').addEventListener('click', () => {
  fill();
  showVersion();
  d.showModal();
});
