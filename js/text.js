// Text clean-up: normalising, word groups per word level, and base-form candidates.
import { GROUPS, KEEP, IRREGULAR, SUFFIX_RULES } from './lexicon.js';

export const KEEP_WORDS = new Set(KEEP);
const GROUP_ORDER = ['filler', 'article', 'aux', 'person', 'prep', 'conj'];
const GROUP_OF = new Map();
for (const g of GROUP_ORDER) for (const w of GROUPS[g]) if (!GROUP_OF.has(w)) GROUP_OF.set(w, g);

// Lowest word level at which a group is shown (filler is never shown).
const SHOWN_FROM = { filler: Infinity, article: 3, aux: 3, person: 2, prep: 2, conj: 2 };

export function normalize(text) {
  return clean(String(text ?? '').toLowerCase());
}

// Same split as tokenize(), but keeps the capitals as spoken (for the card labels).
export function spokenTokens(text) {
  const c = clean(String(text ?? ''));
  return c ? c.split(' ') : [];
}

function clean(text) {
  return text
    .replace(/['’`]/g, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokenize(text) {
  const n = normalize(text);
  return n ? n.split(' ') : [];
}

export function wordGroup(word) {
  if (KEEP_WORDS.has(word)) return null;
  return GROUP_OF.get(word) ?? null;
}

export function isDropped(word, level) {
  const g = wordGroup(word);
  return g !== null && level < SHOWN_FROM[g];
}

export function lemmaCandidates(word) {
  const out = [word];
  if (IRREGULAR[word]) out.push(IRREGULAR[word]);
  if (word.length > 4 && word.startsWith('ge') && word.endsWith('t')) out.push(word.slice(2, -1) + 'en');
  for (const [end, rep] of SUFFIX_RULES) {
    if (word.endsWith(end) && word.length > end.length + 2) out.push(word.slice(0, -end.length) + rep);
  }
  if (word.length >= 3 && !word.endsWith('en')) out.push(word.endsWith('e') ? word + 'n' : word + 'en');
  // Swiss spelling has no ß; ARASAAC's German keywords do.
  for (const c of [...out]) if (c.includes('ss')) out.push(c.replaceAll('ss', 'ß'));
  return [...new Set(out)];
}
