// Spoken sentence -> row of pictogram items.
import { tokenize, spokenTokens, isDropped, wordGroup, lemmaCandidates } from './text.js';
import { ArasaacOffline } from './arasaac.js';

const MAX_ALTERNATIVES = 12;

// Text under a picture: the word as spoken («ist», not «sein»).
// Pictures added with «+» and rows saved before `spoken` existed fall back.
export const cardLabel = (item) => item.spoken ?? item.picto?.label ?? item.word ?? '';

// New row with `item` placed before position `index` (the small «+» between two pictures).
export const insertItem = (items, index, item) => [...items.slice(0, index), item, ...items.slice(index)];

export async function sentenceToItems(text, { learned, arasaac, level = 1 }) {
  const tokens = tokenize(text);
  const said = spokenTokens(text);
  const spokenAt = (i, n = 1) => said.slice(i, i + n).join(' ');
  const items = [];
  let offline = false;

  // Returns hits, or null when unknown while ARASAAC is unreachable.
  // After the first network failure only the local cache is asked.
  async function search(term) {
    if (offline) return arasaac.search(term, { cacheOnly: true });
    try {
      return await arasaac.search(term);
    } catch (err) {
      if (err instanceof ArasaacOffline) {
        offline = true;
        return arasaac.search(term, { cacheOnly: true });
      }
      throw err;
    }
  }

  const fromHits = (word, spoken, hits) => ({ word, spoken, picto: hits[0], alternatives: hits.slice(0, MAX_ALTERNATIVES), source: 'search' });

  // Let the second collection fetch the whole sentence with one request.
  const shown = tokens.filter((t) => !isDropped(t, level));
  arasaac.prepare?.([...tokens.slice(1).map((t, i) => tokens[i] + ' ' + t), ...shown.flatMap(lemmaCandidates)]);

  for (let i = 0; i < tokens.length; ) {
    const token = tokens[i];

    const m = learned.match(tokens, i);
    if (m) {
      const word = tokens.slice(i, i + m.length).join(' ');
      if (!m.entry.drop) items.push({ word, spoken: spokenAt(i, m.length), picto: m.entry, alternatives: [], source: 'learned' });
      i += m.length;
      continue;
    }

    if (isDropped(token, level)) { i += 1; continue; }

    // Multi-word ARASAAC terms such as «Zähne putzen».
    const next = tokens[i + 1];
    if (next !== undefined && !isDropped(next, level)) {
      const pair = token + ' ' + next;
      const hits = await search(pair);
      if (hits?.length && hits[0].label.toLowerCase() === pair) {
        items.push(fromHits(pair, spokenAt(i, 2), hits));
        i += 2;
        continue;
      }
    }

    let found = null;
    for (const candidate of lemmaCandidates(token)) {
      const hits = await search(candidate);
      if (hits?.length) { found = hits; break; }
    }
    if (!found) {
      const related = await arasaac.related?.(token, { cacheOnly: offline });
      if (related?.length) found = related;
    }
    items.push(found
      ? fromHits(token, spokenAt(i), found)
      : { word: token, spoken: spokenAt(i), picto: null, alternatives: [], source: wordGroup(token) ? 'text' : 'none' });
    i += 1;
  }

  return { items, offline };
}
