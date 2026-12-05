# Gesagt – gezeigt Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A web app (PWA) in which a teacher speaks a sentence and gets a checked, correctable row of ARASAAC pictograms (or own photos) to show a pupil, with adjustable word levels and saved quick sentences.

**Architecture:** Plain HTML/CSS/ES modules, no framework, no build step. Pure logic (text clean-up, learned corrections, ARASAAC search, sentence→items pipeline) lives in small modules with injected dependencies so `node --test` can test them without a browser. UI modules wire those to the DOM, the Web Speech API and `localStorage`.

**Tech Stack:** HTML, CSS, JavaScript modules, Web Speech API, ARASAAC REST API, Service Worker, `node --test`, GitHub Pages.

**Spec:** `docs/superpowers/specs/2026-12-05-gesagt-gezeigt-design.md`

## Global Constraints

- All user-facing text in German (Swiss spelling: «ss», no «ß»). Code comments in English.
- No dependencies at runtime; no framework; no server; no AI component.
- ARASAAC API: `https://api.arasaac.org/v1/pictograms/de/bestsearch/{term}` then `.../de/search/{term}`; 404 means no hit. Image: `https://static.arasaac.org/pictograms/{id}/{id}_500.png`. Both send `access-control-allow-origin: *`.
- Attribution in Info: «Piktogramme: Sergio Palao. Herkunft: ARASAAC (https://arasaac.org). Lizenz: CC BY-NC-SA. Eigentum: Gobierno de Aragón (Spanien).»
- Recognition language setting: `de-CH` (default) or `de-DE`.
- Word level setting: 1 «Wichtige Wörter» (default), 2 «Mehr Wörter», 3 «Wort für Wort» — groups per level exactly as in the spec's «Einstellungen».
- Own photos and quick sentences stay on the device (IndexedDB), never uploaded.
- The child view is reachable only through the «Zeigen» button.
- Must work on iPadOS 17.7 Safari and Android Chrome, portrait and landscape, phone and tablet.
- Service worker `VERSION` constant is bumped on every release (same as Sprechbrett).
- Repo `~/checkouts/gesagt-gezeigt`, public GitHub repo `MartinaFriker/gesagt-gezeigt`, GitHub Pages from `main` root.

## Review Focus

1. Recognition unavailable or denied (Firefox, iOS standalone, mic permission refused) → the text field still works and a short German hint says why the mic is off. (Task 5)
2. No network / ARASAAC error → words still appear as «?» cards, no crash, a hint «Keine Verbindung zu ARASAAC». (Tasks 3, 4)
3. Swiss spelling vs. ARASAAC's «ß» (e.g. «Fuss», «gross») → search also tries the «ß» form. (Task 1)
4. Silence or an empty result → nothing changes, previous row stays. (Task 5)
5. A long sentence (10+ pictograms) on a phone → cards wrap and shrink, nothing scrolls off-screen in the child view. (Tasks 5, 8)

---

### Task 0: iPad speech spike (throwaway)

Checks the spec's main risk before building: does `webkitSpeechRecognition` work in a home-screen web app on iPadOS 17.7?

**Files:**
- Create: `spike/index.html`, `spike/manifest.webmanifest`

- [ ] **Step 1:** Minimal page: a button that starts `webkitSpeechRecognition` with `lang='de-CH'`, `interimResults=true`, and writes interim/final text and any `error` event name into the page. Manifest with `display: standalone`.
- [ ] **Step 2:** `git init` is done; create the public GitHub repo, push, enable Pages (`gh repo create MartinaFriker/gesagt-gezeigt --public --source . --push`, then `gh api -X POST repos/MartinaFriker/gesagt-gezeigt/pages -f 'source[branch]=main' -f 'source[path]=/'`).
- [ ] **Step 3:** Martina opens `https://martinafriker.github.io/gesagt-gezeigt/spike/` in Safari, adds it to the home screen, opens it from there, speaks one Hochdeutsch and one Mundart sentence, and reports what appears in both Safari and standalone mode.
- [ ] **Step 4:** Record the result in the spec under «Rahmenbedingungen» (works / works only in Safari / fails). If standalone fails, Task 5 shows the hint «Mikrofon geht nur im Safari-Tab – oder Diktier-Taste der Tastatur benutzen» in standalone mode. Delete `spike/`, commit.

### Task 1: Project skeleton and text clean-up

**Files:**
- Create: `package.json` (`"type": "module"`, `"test": "node --test"`), `.gitignore`, `js/text.js`, `js/lexicon.js`, `tests/text.test.js`

**Interfaces:**
- Produces:
  - `normalize(text: string) → string` — lower case, punctuation removed (keep letters incl. umlauts, digits, spaces, apostrophes become spaces), whitespace collapsed, trimmed.
  - `tokenize(text: string) → string[]` — `normalize` then split on spaces.
  - `wordGroup(word: string) → 'filler' | 'article' | 'aux' | 'person' | 'prep' | 'conj' | null` — `null` means a content word (always kept).
  - `isDropped(word: string, level: 1 | 2 | 3) → boolean` — `filler` always dropped; `article`, `aux` dropped when level < 3; `person`, `prep`, `conj` dropped when level < 2.
  - `KEEP_WORDS: Set<string>` — negations, question words and place prepositions (auf, unter, neben, hinter, über, vor, zwischen): `wordGroup` returns `null` for them.
  - `lemmaCandidates(word: string) → string[]` — ordered, de-duplicated search terms, the original word first.
  - `lexicon.js` exports `GROUPS: Record<group, string[]>` (Hochdeutsch and Mundart forms) and `IRREGULAR: Record<string,string>` (form → base form).

- [ ] **Step 1: Write the failing tests**

```js
test('normalize', () => {
  assert.equal(normalize('  Nimm dein Heft, bitte!  '), 'nimm dein heft bitte');
  assert.equal(normalize("Gib's mir"), 'gib s mir');
});
test('word groups', () => {
  const expect = {
    filler: ['halt','mal','gell','äh','bitte','denn','doch'],
    article: ['der','die','das','den','dem','ein','eine','dein','mein','de','d','es'],
    aux: ['ist','hat','wird','bin','sind','gsi','isch','het'],
    person: ['ich','du','wir','er','sie','ihr','dich','mich','sich','mir','dir'],
    prep: ['an','zu','in','mit','von','für','bei','am','im','zum','zur'],
    conj: ['und','oder','aber','dass'],
  };
  for (const [g, ws] of Object.entries(expect)) for (const w of ws) assert.equal(wordGroup(w), g, w);
});
test('keep words have no group (negation, questions, places)', () => {
  for (const w of ['nicht','kein','keine','nöd','wo','wer','was','wann','warum','wie',
                   'auf','unter','neben','hinter','über','vor','zwischen','heft'])
    assert.equal(wordGroup(w), null, w);
});
test('isDropped per level', () => {
  assert.ok(isDropped('halt', 3));
  assert.ok(isDropped('der', 2) && !isDropped('der', 3));
  assert.ok(isDropped('ist', 2) && !isDropped('ist', 3));
  assert.ok(isDropped('du', 1) && !isDropped('du', 2));
  assert.ok(isDropped('mit', 1) && !isDropped('mit', 2));
  assert.ok(!isDropped('heft', 1) && !isDropped('nicht', 1));
});
test('lemmaCandidates: irregular first after original', () => {
  assert.deepEqual(lemmaCandidates('nimm').slice(0, 2), ['nimm', 'nehmen']);
  assert.ok(lemmaCandidates('gegangen').includes('gehen'));
  assert.ok(lemmaCandidates('setz').includes('setzen'));
});
test('lemmaCandidates: regular verb endings', () => {
  assert.ok(lemmaCandidates('spielst').includes('spielen'));
  assert.ok(lemmaCandidates('gemalt').includes('malen'));
  assert.ok(lemmaCandidates('holt').includes('holen'));
});
test('lemmaCandidates: Swiss ss also tried as ß', () => {
  assert.ok(lemmaCandidates('fuss').includes('fuß'));
  assert.ok(lemmaCandidates('gross').includes('groß'));
});
test('lemmaCandidates: no duplicates, original first', () => {
  const c = lemmaCandidates('heft');
  assert.equal(c[0], 'heft');
  assert.equal(new Set(c).size, c.length);
});
```

- [ ] **Step 2:** Run `npm test` → FAIL (module not found).
- [ ] **Step 3:** Implement `js/text.js` and `js/lexicon.js`. Note: `es` in Mundart is mostly the article («es Heft»); grouping it as `article` is a plan call. `IRREGULAR` covers at least: sein/haben/werden forms, nimm/nimmst/genommen→nehmen, gib/gibst/gegeben→geben, iss/isst/gegessen→essen, lies/gelesen→lesen, sieh/schau→schauen, geh/gegangen/ging→gehen, komm/gekommen→kommen, sitz/gesessen→sitzen, setz→setzen, trink/getrunken→trinken, schreib/geschrieben→schreiben, hilf/geholfen→helfen, wasch/gewaschen→waschen, and Mundart forms gang/gönd→gehen, chum/chömed→kommen, nimm/nämed→nehmen, lueg/lueged→schauen, gib/gäbed→geben, sitz/sitzed→sitzen, poschte→einkaufen, schaffe→arbeiten, schlafe→schlafen, ässe→essen, trinke→trinken. Suffix rules (applied after the irregular lookup): `-st`,`-t`,`-e`,`-ed`→+`en` on the stem; `ge…t`→stem+`en`; bare stem→stem+`en`; word ending `-e`→+`n`; then for every candidate containing `ss` add the `ß` variant.
- [ ] **Step 4:** Run `npm test` → PASS.
- [ ] **Step 5:** Commit `feat: text clean-up and base forms`.

### Task 2: Learned corrections

**Files:**
- Create: `js/learned.js`, `tests/learned.test.js`

**Interfaces:**
- Produces: `createLearned(storage = globalThis.localStorage, key = 'gg.learned') → Learned` with
  - `match(tokens: string[], start: number) → {length: number, entry: Entry} | null` — longest learned phrase (up to 4 tokens) beginning at `start`.
  - `set(phrase: string, entry: Entry) → void` — phrase is normalized via `normalize`.
  - `remove(phrase: string) → void`
  - `list() → Array<{phrase: string, entry: Entry}>` sorted by phrase.
  - `Entry = Picto | {drop: true}` where `Picto = {id: number, label: string} | {photo: string, label: string}` (`photo` is a photo id from Task 6).
  - Persists as JSON in `storage`; corrupt JSON → starts empty.

- [ ] **Step 1: Write the failing tests** (use an in-memory storage stub `{getItem, setItem}`)

```js
test('longest phrase wins', () => {
  const l = createLearned(mem());
  l.set('go', { drop: true });
  l.set('go poschte', { id: 1, label: 'einkaufen' });
  assert.deepEqual(l.match(['mir','go','poschte'], 1), { length: 2, entry: { id: 1, label: 'einkaufen' } });
});
test('no match → null', () => assert.equal(createLearned(mem()).match(['heft'], 0), null));
test('persists across instances', () => {
  const s = mem(); createLearned(s).set('Poschte', { id: 1, label: 'einkaufen' });
  assert.equal(createLearned(s).match(['poschte'], 0).entry.id, 1);
});
test('remove and list', () => { /* set two, remove one, list has one */ });
test('corrupt storage starts empty', () => {
  const s = mem(); s.setItem('gg.learned', '{oops');
  assert.deepEqual(createLearned(s).list(), []);
});
```

- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat: learned corrections`.

### Task 3: ARASAAC client

**Files:**
- Create: `js/arasaac.js`, `tests/arasaac.test.js`

**Interfaces:**
- Produces:
  - `createArasaac({fetch = globalThis.fetch, storage = globalThis.localStorage}) → Arasaac` with `search(term: string) → Promise<Picto[]>`.
  - `Picto = {id: number, label: string}`; `label` = first keyword of the hit.
  - `search` tries `bestsearch`, then `search` if bestsearch gave 404/empty; returns `[]` on 404 from both; **throws** `ArasaacOffline` (exported class) on network failure or 5xx.
  - Results (including `[]`) cached in memory and in `storage` under `gg.cache.<term>`; at most 500 cached terms (drop oldest).
  - `pictoUrl(id: number) → string` (500 px PNG URL).

- [ ] **Step 1: Write the failing tests** with a fake `fetch` returning `{ok, status, json()}`:
  - bestsearch hit → `[{id: 4606, label: 'nehmen'}, …]`, `search` endpoint not called.
  - bestsearch 404, search hit → result from search.
  - both 404 → `[]`.
  - second call for same term → fetch not called again (cache), also with a new instance on the same storage.
  - fetch rejects → rejects with `ArasaacOffline`; nothing cached.
  - term is URL-encoded (`zähne putzen` → `z%C3%A4hne%20putzen`).
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat: ARASAAC search with cache`.

### Task 4: Sentence → pictogram items

**Files:**
- Create: `js/pipeline.js`, `tests/pipeline.test.js`

**Interfaces:**
- Consumes: `tokenize`, `isDropped`, `wordGroup`, `lemmaCandidates` (Task 1); `Learned.match` (Task 2); `Arasaac.search`, `ArasaacOffline` (Task 3).
- Produces: `sentenceToItems(text: string, {learned, arasaac, level = 1}) → Promise<{items: Item[], offline: boolean}>`
  - `Item = {word: string, picto: Picto | null, alternatives: Picto[], source: 'learned' | 'search' | 'none' | 'text'}`; `'text'` = a level-2/3 small word with no ARASAAC hit, shown as a plain word card without «?»; `word` is the spoken form (phrase for multi-word matches) and is the key used when the teacher corrects it.

Algorithm per position `i` in tokens:
1. `learned.match(tokens, i)`: drop entry → skip its tokens; picto entry → item `source:'learned'`, `alternatives: []`.
2. If `i+1` exists and neither token is dropped at `level`: `arasaac.search(tokens[i] + ' ' + tokens[i+1])`; a hit whose label equals that two-word phrase (case-insensitive) → one item for both tokens.
3. `isDropped(token, level)` → skip.
4. For each of `lemmaCandidates(token)` in order: first non-empty `search` → item with `picto = hits[0]`, `alternatives = hits.slice(0, 12)`, `source:'search'`.
5. No hit → item `{picto: null, alternatives: [], source: wordGroup(token) ? 'text' : 'none'}`.
6. `ArasaacOffline` on any call → that word becomes `source:'none'` and `offline: true`; carry on with remaining words without further calls.

- [ ] **Step 1: Write the failing tests** with a fake `arasaac` (map term→hits) and an in-memory `learned`:
  - level 1: `'Nimm dein Heft und setz dich an den Platz'` → words `['nimm','heft','setz','platz']`, labels `['nehmen','Heft','setzen','Platz']` (fake hits keyed by base form).
  - level 2, same sentence → words `['nimm','heft','und','setz','dich','an','platz']`.
  - level 3, same sentence → all nine words; `dein` with no fake hit → `source:'text'`.
  - learned `'go poschte'` → one item `{word:'go poschte', source:'learned'}`.
  - learned drop for `'gell'` → no item.
  - `'zähne putzen'` with a fake two-word hit → one item.
  - `'nicht rennen'` → two items, `nicht` kept.
  - unknown word → `source:'none'`, `picto:null`.
  - offline fake → `offline: true`, all items `source:'none'`, no throw.
  - empty string → `{items: [], offline: false}`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat: sentence to pictogram items`.

### Task 5: Main screen with microphone

**Files:**
- Create: `index.html`, `css/app.css`, `js/speech.js`, `js/app.js`, `js/settings-store.js`

**Interfaces:**
- Consumes: `sentenceToItems` (Task 4), `createLearned` (Task 2), `createArasaac`, `pictoUrl` (Task 3).
- Produces:
  - `speech.js`: `isSpeechSupported() → boolean`; `listen({lang, onInterim(text), onFinal(text), onEnd(), onError(code)}) → {stop()}` — wraps (webkit)SpeechRecognition with `continuous=false`, `interimResults=true`, `maxAlternatives=1`.
  - `settings-store.js`: `getSettings() → {lang: 'de-CH'|'de-DE', showWords: boolean, level: 1|2|3}`, `saveSettings(partial)`; key `gg.settings`; defaults `{lang:'de-CH', showWords:true, level:1}`.
  - `app.js` also exports `renderCardImage(img: HTMLImageElement, picto: Picto)` — sets `src` from `pictoUrl(id)` or from the photo object URL (Task 6 fills in the photo branch).
  - `app.js`: `renderRow(items)` and a module-level `state = {text, items}` used by Tasks 6 and 7; exports `getState()`, `setItems(items)`, `rerender()`.

Behaviour (from the spec):
- Layout top to bottom: recognised text (small, tap to edit), pictogram row (as large as fits, wraps), bottom bar with «Schnellsätze» list button (left), a large round mic button (centre, ≥ 88 px), «Merken» star and «Zeigen» (right; both disabled while the row is empty), gear (top right). List and star are wired in Task 7.
- Mic tap → button pulses (CSS animation), interim text shown live; ends by itself on a pause; second tap stops. On final text → `sentenceToItems` → render. Empty final text → keep previous row.
- Error codes `not-allowed`/`service-not-allowed` → hint «Mikrofon ist nicht erlaubt. Du kannst den Satz auch eintippen.»; `no-speech` → hint «Nichts gehört – nochmals versuchen.»; `network` → «Keine Verbindung.»
- Unsupported → mic button hidden, text field shown directly with placeholder «Satz eintippen oder mit der Diktier-Taste sprechen».
- Text edit: tap text → becomes a text field with «Fertig»; Enter or «Fertig» runs the pipeline.
- Card: image (`pictoUrl`, `alt` = label), word below when `showWords`. `source:'none'` card shows the word and a large «?»; `source:'text'` card shows only the word, in large type. `offline:true` → hint «Keine Verbindung zu ARASAAC».
- Card sizing: CSS grid/flex wrap, card width computed so all cards fit the row area (min 72 px on phone); no horizontal scroll.

- [ ] **Step 1:** Build the page; serve locally (`.claude/launch.json` entry `gesagt-gezeigt`, `npx --yes http-server -p 5180 -c-1 .` or `python3 -m http.server 5180`).
- [ ] **Step 2:** Verify in the browser preview: type `Nimm dein Heft und setz dich an den Platz` in the text field → four cards with images; type `xyzqq` → one «?» card; phone (375×812) and tablet sizes portrait/landscape show no horizontal scroll with a 12-word sentence.
- [ ] **Step 3:** Verify mic in desktop Chrome preview: tap mic, speak, row appears (or the not-allowed hint if permission is refused).
- [ ] **Step 4:** `npm test` still PASS. Commit `feat: main screen with microphone`.

### Task 6: Replace, remove and add pictograms

**Files:**
- Create: `js/picker.js`, `js/kv.js`, `js/photos.js`, `tests/photos.test.js`
- Modify: `js/app.js` (open picker on card tap and on «+»; photo branch of `renderCardImage`), `css/app.css`, `index.html`

**Interfaces:**
- Consumes: `getState`, `setItems`, `rerender` (Task 5); `Learned.set` (Task 2); `Arasaac.search`, `pictoUrl` (Task 3).
- Produces:
  - `openPicker({word, alternatives, onPick(picto), onRemove() | null})`.
  - `kv.js`: `openKv(storeName: string) → {get(key), set(key, value), del(key), keys()}` (all Promise-based) backed by IndexedDB database `gesagt-gezeigt`; `memoryKv()` with the same shape for tests.
  - `photos.js`: `createPhotos(kv)` with `add(blob: Blob) → Promise<string>` (returns a new id `p<timestamp><random>`), `url(id) → Promise<string | null>` (object URL, memoised), `remove(id)`.
  - `squareJpeg(file: File, size = 600) → Promise<Blob>` in `photos.js` (browser only): centre crop to a square via canvas, JPEG quality 0.85.

Behaviour:
- Bottom sheet/dialog titled with the spoken word. First tile «Eigenes Foto» (`<input type=file accept=image/*>`, which offers camera and library on iOS/Android) → `squareJpeg` → `photos.add` → `onPick({photo: id, label: word})`. Then the grid of `alternatives` (if empty, runs `search(word)` with the lemma candidates). Search field «Anderes Wort suchen» → results replace the grid. «Bild entfernen» button (hidden when adding). «Abbrechen».
- Pick on an existing card → replace that item’s picto, `learned.set(item.word, picto)`, `source:'learned'`.
- Remove → item removed, `learned.set(item.word, {drop:true})`.
- «+» card at the end of the row (teacher view only) → picker without a word; pick appends an item `{word: <search term>, picto, source:'learned'}`; nothing is learned.
- [ ] **Step 1: Failing tests** in `tests/photos.test.js` with `memoryKv()`: `add` returns distinct ids; `remove` then `kv.get` → undefined. (`url` and `squareJpeg` are browser-only; checked in Step 4.)
- [ ] **Step 2:** `npm test` → FAIL; implement `kv.js`, `photos.js`; `npm test` → PASS.
- [ ] **Step 3:** Implement the picker.
- [ ] **Step 4:** Verify in preview: choose a local image as «Eigenes Foto» for «Heft» → square photo appears; reload and retype → photo comes back. Replace «Platz» with another hit → reload, type the same sentence → the new picture comes back. Remove «halt» card for sentence «Komm halt» → retype → no «halt» card. «+» adds a card at the end.
- [ ] **Step 5:** Commit `feat: correct pictograms, own photos, learn corrections`.

### Task 7: Quick sentences («Merken» / «Schnellsätze»)

**Files:**
- Create: `js/quick.js`, `js/quick-ui.js`, `tests/quick.test.js`
- Modify: `js/app.js`, `index.html`, `css/app.css`

**Interfaces:**
- Consumes: `openKv`, `memoryKv` (Task 6); `getState`, `setItems`, `rerender`, `renderCardImage` (Task 5).
- Produces: `createQuick(kv)` with `save(name: string, items: Item[]) → Promise<string>`, `list() → Promise<Array<{id, name, items, created}>>` (newest first), `rename(id, name)`, `remove(id)`.

- [ ] **Step 1: Failing tests** with `memoryKv()`: save two → `list()` newest first with the same items; `rename` changes the name; `remove` drops it; saved items are a copy (mutating the original array afterwards does not change the stored one).
- [ ] **Step 2:** `npm test` → FAIL; implement `quick.js`; `npm test` → PASS.
- [ ] **Step 3:** UI: star «Merken» → small dialog with name prefilled from the recognised text, «Speichern»; list button → sheet with saved sentences (name + up to 6 mini pictures), tap loads the row (text and items, no new search), trash icon deletes after «Wirklich löschen?».
- [ ] **Step 4:** Verify in preview: save «Pause» row, reload, open list, tap → same row incl. an own photo; delete works.
- [ ] **Step 5:** Commit `feat: quick sentences`.

### Task 8: Child view («Zeigen»)

**Files:**
- Create: `js/show.js`
- Modify: `index.html`, `css/app.css`, `js/app.js`

**Interfaces:**
- Consumes: `getState` (Task 5), `getSettings` (Task 5), `pictoUrl` (Task 3).
- Produces: `openShow()`, `closeShow()`.

Behaviour: full-screen overlay (try `requestFullscreen`, ignore failure), calm light background (`#FFFDF5`), only the cards (no «+», no «?»-cards with no picture are shown as word only), sized to use the whole screen in one or more rows, re-layout on resize/orientation change; small «Zurück» in the top-left corner (≥ 44 px tap target, low contrast so the child is not drawn to it). Cards are not tappable.
- [ ] **Step 1:** Implement.
- [ ] **Step 2:** Verify in preview at 375×812 and 1024×768 with 2, 4 and 12 cards: everything visible, no scrolling; «Zurück» returns to the teacher view with the row unchanged.
- [ ] **Step 3:** Commit `feat: child view`.

### Task 9: Settings, info, PWA and release

**Files:**
- Create: `js/settings.js`, `manifest.webmanifest`, `sw.js`, `icons/icon-192.png`, `icons/icon-512.png`, `icons/apple-touch-icon.png`, `README.md`
- Modify: `index.html`, `js/app.js`

**Interfaces:**
- Consumes: `getSettings`, `saveSettings` (Task 5); `Learned.list`, `Learned.remove` (Task 2).

Behaviour:
- Gear → panel: «Wortstufe» with three choices and a one-line explanation each (texts from the spec); «Erkennung» radio «Deutsch (Schweiz)» / «Deutsch (Deutschland)»; switch «Wörter unter den Bildern»; «Gelernte Wörter» list (`phrase → Bild` or `phrase → weglassen`) each with a delete button; «Info» text: ARASAAC attribution (Global Constraints, verbatim) and «Die Spracherkennung übernimmt der Browser (Apple oder Google). Die App selbst speichert keine Aufnahmen. Gelernte Wörter bleiben nur auf diesem Gerät.»
- `sw.js`: `const VERSION = 'v1'`; precache app shell; cache-first for `static.arasaac.org` images; network-only for `api.arasaac.org` (the app caches search results itself).
- Manifest: name «Gesagt – gezeigt», short_name «Gesagt», `display: standalone`, `orientation: any`, theme colour to match CSS.
- [ ] **Step 1:** Implement; generate simple icons (speech bubble → picture) with a small Node script or SVG→PNG via `sips`.
- [ ] **Step 2:** Verify in preview: switching Wortstufe re-runs the current sentence immediately; setting changes survive reload; deleting a learned word makes the old picture come back; app works offline for the shell (DevTools offline → page loads, cached images show).
- [ ] **Step 3:** `npm test` PASS. Push to `main`; wait for Pages; open `https://martinafriker.github.io/gesagt-gezeigt/` and run the Task 5 typed-sentence check on the live URL.
- [ ] **Step 4:** Martina installs it on the iPad from the home screen and tries a few classroom sentences in Hochdeutsch and Mundart.
- [ ] **Step 5:** Commit `feat: settings, info and installable app`.
