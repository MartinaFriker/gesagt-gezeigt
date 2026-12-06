// Plans: «Zuerst – dann», «Ablaufplan» and «Alternativplan».
// One spoken statement is split at keywords into fields; each field gets one picture.
import { wordGroup, tokenize } from './text.js';
import { sentenceToItems } from './pipeline.js';
import { ArasaacOffline } from './arasaac.js';

const MAX_ALTERNATIVES = 12;

const FIRST = new Set(['zuerst', 'erst', 'zerscht', 'zersch', 'zuersch', 'zuerscht']);
const THEN = new Set(['dann', 'danach', 'dänn', 'denn', 'nachher', 'nachhär', 'zuletzt', 'schliesslich']);
const END_PHRASES = [['zum', 'schluss'], ['am', 'schluss'], ['am', 'ende']];
const IF = new Set(['wenn', 'wänn', 'falls']);
const RED = new Set(['rot', 'rote', 'roter', 'roten', 'rots', 'roti']);
const GREEN = new Set(['grün', 'grüne', 'grüner', 'grünen', 'grüen', 'grüeni', 'grüene']);
const WAY = new Set(['weg', 'wäg', 'weeg']);
const COMMA = ',';
// Small words at the edges of a part that belong to the keyword, not to the content.
const EDGE = new Set([COMMA, 'und', 'oder', 'ist', 'isch', 'der', 'de', 'die', 'd', 'das', 'es',
  'heisst', 'bedeutet', 'wäre', 'wär']);
const SPLIT_IN_PATH = new Set([COMMA, 'und', ...THEN]);

// Words with their spoken case; sentence marks become a «,» token.
function words(text) {
  return String(text ?? '')
    .replace(/[,;:.!?]/g, ' , ')
    .replace(/['’`]/g, ' ')
    .replace(/[^\p{L}\p{N}\s,]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);
}
const low = (w) => w.toLowerCase();
const join = (ws) => ws.filter((w) => w !== COMMA).join(' ');

function trim(ws, edge = EDGE) {
  let a = 0;
  let b = ws.length;
  while (a < b && edge.has(low(ws[a]))) a += 1;
  while (b > a && edge.has(low(ws[b - 1]))) b -= 1;
  return ws.slice(a, b);
}

// Splits at separator words; `isSep(ws, i)` returns how many words the separator uses (0 = none).
function splitAt(ws, isSep) {
  const parts = [[]];
  for (let i = 0; i < ws.length; ) {
    const n = isSep(ws, i);
    if (n) { parts.push([]); i += n; } else { parts.at(-1).push(ws[i]); i += 1; }
  }
  return parts;
}

function endPhraseAt(ws, i) {
  for (const p of END_PHRASES) if (p.every((w, k) => low(ws[i + k] ?? '') === w)) return p.length;
  return 0;
}

function stepSep(ws, i) {
  const w = low(ws[i]);
  if (w === COMMA || THEN.has(w)) return 1;
  return endPhraseAt(ws, i);
}

// A part without keyword and edge words: «, zuerst Hände waschen und» -> «Hände waschen».
function content(part) {
  let ws = trim(part);
  while (ws.length && FIRST.has(low(ws[0]))) ws = trim(ws.slice(1));
  return join(ws);
}

function firstThen(ws) {
  const thenAt = ws.findIndex((w) => THEN.has(low(w)));
  if (thenAt < 0) return { first: content(ws), then: '' };
  return { first: content(ws.slice(0, thenAt)), then: content(ws.slice(thenAt + 1)) };
}

function steps(ws) {
  return { steps: splitAt(ws, stepSep).map(content).filter(Boolean) };
}

// Index of «roter Weg» / «grüner Weg»: [{ color, at, len }] in spoken order.
function pathMarks(ws) {
  const marks = [];
  for (let i = 0; i < ws.length - 1; i += 1) {
    const w = low(ws[i]);
    const color = RED.has(w) ? 'red' : GREEN.has(w) ? 'green' : null;
    if (color && WAY.has(low(ws[i + 1]))) marks.push({ color, at: i, len: 2 });
  }
  return marks;
}

function pathFields(part) {
  return splitAt(trim(part), (ws, i) => (SPLIT_IN_PATH.has(low(ws[i])) ? 1 : 0))
    .map((p) => join(trim(p)))
    .filter(Boolean);
}

function alternative(ws) {
  const ifAt = ws.findIndex((w) => IF.has(low(w)));
  const start = ifAt < 0 ? 0 : ifAt + 1;
  const marks = pathMarks(ws).filter((m) => m.at >= start);
  const out = { situation: '', red: [], green: [] };
  let situationEnd;
  if (marks.length) {
    situationEnd = marks[0].at;
    marks.forEach((m, k) => {
      const end = marks[k + 1]?.at ?? ws.length;
      out[m.color].push(...pathFields(ws.slice(m.at + m.len, end)));
    });
  } else {
    // No colour words: the situation ends at the first comma, the rest is the good way.
    const comma = ws.indexOf(COMMA, start);
    situationEnd = comma < 0 ? ws.length : comma;
    out.green = pathFields(ws.slice(situationEnd));
  }
  out.situation = shortSituation(join(ws.slice(start, situationEnd)));
  return out;
}

// «es zu laut ist im Zimmer» -> «zu laut»: drop small words and a place at the end.
const KEEP_IN_SITUATION = new Set(['zu', 'z', 'nicht', 'nöd', 'nid', 'kein', 'keine', 'kei']);
export function shortSituation(text) {
  const ws = words(text).filter((w) => {
    const l = low(w);
    if (w === COMMA) return false;
    if (KEEP_IN_SITUATION.has(l)) return true;
    const g = wordGroup(l);
    return !['filler', 'article', 'aux', 'person', 'conj'].includes(g) && !IF.has(l);
  });
  // Cut «im Zimmer», «in der Pause» at the end when something is left before it.
  for (let i = ws.length - 1; i > 0; i -= 1) {
    const l = low(ws[i]);
    if (!KEEP_IN_SITUATION.has(l) && wordGroup(l) === 'prep' && ws.length - i <= 3) return ws.slice(0, i).join(' ');
  }
  return ws.join(' ');
}

export function splitPlan(kind, text) {
  const ws = words(text);
  if (kind === 'firstthen') return firstThen(ws);
  if (kind === 'steps') return steps(ws);
  if (kind === 'alt') return alternative(ws);
  throw new Error('Unknown plan kind: ' + kind);
}

const emptyField = () => ({ text: '', picto: null, alternatives: [] });

// One picture for a field: learned whole field, then the whole field as an ARASAAC term,
// then the first noun (capitalised), then the first word with a picture.
export async function fieldPicture(text, { learned, arasaac }, state = { offline: false }) {
  const tokens = tokenize(text);
  if (!tokens.length) return { picto: null, alternatives: [] };

  const m = learned.match(tokens, 0);
  if (m && m.length === tokens.length && !m.entry.drop) return { picto: m.entry, alternatives: [] };

  if (tokens.length > 1 && tokens.length <= 3 && !state.offline) {
    const phrase = tokens.join(' ');
    try {
      const hits = await arasaac.search(phrase);
      if (hits?.length && hits[0].label.toLowerCase() === phrase) {
        return { picto: hits[0], alternatives: hits.slice(0, MAX_ALTERNATIVES) };
      }
    } catch (err) {
      if (!(err instanceof ArasaacOffline)) throw err;
      state.offline = true;
    }
  }

  const { items, offline } = await sentenceToItems(text, { learned, arasaac, level: 1 });
  if (offline) state.offline = true;
  const withPicture = items.filter((i) => i.picto);
  const isNoun = (i) => /^\p{Lu}/u.test(i.spoken ?? '');
  const chosen = withPicture.find(isNoun) ?? withPicture[0];
  if (!chosen) return { picto: null, alternatives: [] };
  const seen = new Set();
  const alternatives = [];
  for (const p of [chosen.picto, ...withPicture.flatMap((i) => [i.picto, ...i.alternatives])]) {
    const key = p.id ?? p.photo;
    if (!seen.has(key)) { seen.add(key); alternatives.push(p); }
  }
  return { picto: chosen.picto, alternatives: alternatives.slice(0, MAX_ALTERNATIVES) };
}

export async function buildPlan(kind, text, deps) {
  const parts = splitPlan(kind, text);
  const state = { offline: false };
  const field = async (t) => (t ? { text: t, ...(await fieldPicture(t, deps, state)) } : emptyField());
  const fields = async (list) => { const out = []; for (const t of list) out.push(await field(t)); return out; };
  let plan;
  if (kind === 'firstthen') plan = { kind, first: await field(parts.first), then: await field(parts.then) };
  else if (kind === 'steps') plan = { kind, steps: await fields(parts.steps) };
  else plan = { kind, situation: await field(parts.situation), red: await fields(parts.red), green: await fields(parts.green) };
  return { plan, offline: state.offline };
}

// All fields of a plan in reading order (for thumbnails and «is there anything?»).
export function planFields(plan) {
  if (!plan) return [];
  if (plan.kind === 'firstthen') return [plan.first, plan.then];
  if (plan.kind === 'steps') return plan.steps;
  return [plan.situation, ...plan.red, ...plan.green];
}
