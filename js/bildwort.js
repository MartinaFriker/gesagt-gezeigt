// BildWort (symbole.urff.app, CC BY 4.0): second pictogram collection next to ARASAAC.
import { createTermCache } from './term-cache.js';

const API = 'https://symbole.urff.app/api/v1/';
const MAX_PER_WORD = 8;
const MAX_LOOSE = 24;
const MAX_BATCH = 100; // words per lookup, set by the API
const TIMEOUT = 5000;
const PAUSE = 60_000; // after a failure, leave the server alone for a while

const clean = (term) => String(term).replaceAll(',', ' ').trim().toLowerCase();

const toPicto = (s) => ({ id: 'bw:' + s.id, label: s.label, url: s.imageUrl });
const usable = (s) => s?.id && s.label && /^https:\/\//.test(s.imageUrl ?? '');

export function createBildwort({ fetch = globalThis.fetch, storage = globalThis.localStorage, now = Date.now } = {}) {
  const cache = createTermCache(storage, { prefix: 'gg.bw.', indexKey: 'gg.bwindex' });
  const pending = new Map(); // word -> running lookup
  let pausedUntil = 0;

  // An extra collection must never hold up or break the app: null when it cannot be reached.
  async function ask(path, params) {
    if (now() < pausedUntil) return null;
    try {
      const signal = globalThis.AbortSignal?.timeout?.(TIMEOUT);
      const res = await fetch(`${API}${path}?${new URLSearchParams(params)}`, { signal });
      if (!res.ok) throw new Error(`BildWort ${res.status}`);
      return await res.json();
    } catch {
      pausedUntil = now() + PAUSE;
      return null;
    }
  }

  // The collection is growing, so «nothing found» is only remembered until the next start.
  const keep = (key, list) => cache.set(key, list, { persist: list.length > 0 });

  async function lookup(terms) {
    const body = await ask('lookup', { q: terms.join(','), exact: 1, limit: MAX_PER_WORD });
    if (!Array.isArray(body?.results)) return;
    terms.forEach((t, i) => keep(t, (body.results[i]?.items ?? []).filter(usable).map(toPicto)));
  }

  // Fetches all these words with one request.
  function prepare(terms) {
    const missing = [...new Set(terms.map(clean))].filter((t) => t && !cache.get(t) && !pending.has(t)).slice(0, MAX_BATCH);
    if (!missing.length) return;
    const run = lookup(missing).finally(() => missing.forEach((t) => pending.delete(t)));
    missing.forEach((t) => pending.set(t, run));
  }

  return {
    prepare,
    // Symbols for this word, its word forms and synonyms («läuft» → laufen).
    async exact(term, { cacheOnly = false } = {}) {
      const t = clean(term);
      if (!t) return [];
      if (!cacheOnly) {
        prepare([t]);
        await pending.get(t);
      }
      return cache.get(t) ?? [];
    },
    // Broad search for the picker. report=0: do not log the word for the editors.
    async loose(term) {
      const t = clean(term);
      if (!t) return [];
      const key = '~' + t;
      if (!cache.get(key)) {
        const body = await ask('search', { q: t, limit: MAX_LOOSE, report: 0 });
        if (!Array.isArray(body?.items)) return [];
        keep(key, body.items.filter(usable).map(toPicto));
      }
      return cache.get(key);
    },
  };
}

// «Gross» = «groß», «müde (Brille)» = «müde»
const plain = (s) => String(s).replace(/\s*\([^)]*\)\s*$/, '').replaceAll('ß', 'ss').trim().toLowerCase();

function interleave(a, b) {
  const out = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (i < a.length) out.push(a[i]);
    if (i < b.length) out.push(b[i]);
  }
  return out;
}

// Both collections behind the ARASAAC interface. ARASAAC stays first choice, so a sentence
// keeps one drawing style; BildWort adds suggestions and fills the gaps.
export function withBildwort(arasaac, bildwort) {
  return {
    prepare: bildwort.prepare,
    async search(term, opts = {}) {
      const [a, all] = await Promise.all([arasaac.search(term, opts), bildwort.exact(term, opts)]);
      const b = all.filter((p) => plain(p.label) === plain(term));
      if (!a) return b.length ? b : null;
      if (a.length && plain(a[0].label) !== plain(term)) return [...b, ...a];
      return interleave(a, b);
    },
    // Word forms and synonyms, for words without a picture so far.
    related: (term, opts) => bildwort.exact(term, opts),
    async loose(term) {
      const [a, b] = await Promise.all([arasaac.loose(term), bildwort.loose(term)]);
      return interleave(a, b);
    },
  };
}
