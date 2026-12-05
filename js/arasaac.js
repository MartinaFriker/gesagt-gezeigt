// ARASAAC pictogram search (German) with a small local cache.
const API = 'https://api.arasaac.org/v1/pictograms/de/';
const MAX_CACHED = 500;
const MAX_HITS = 24;
const PREFIX = 'gg.cache.';
const INDEX_KEY = 'gg.cacheindex';

export class ArasaacOffline extends Error {
  constructor(message = 'ARASAAC nicht erreichbar') {
    super(message);
    this.name = 'ArasaacOffline';
  }
}

export function pictoUrl(id) {
  return `https://static.arasaac.org/pictograms/${id}/${id}_500.png`;
}

export function createArasaac({ fetch = globalThis.fetch, storage = globalThis.localStorage } = {}) {
  const memory = new Map();
  let index;
  const readIndex = () => {
    if (index) return index;
    try { index = JSON.parse(storage.getItem(INDEX_KEY) || '[]'); } catch { index = []; }
    if (!Array.isArray(index)) index = [];
    return index;
  };

  function remember(term, result) {
    memory.set(term, result);
    try {
      const idx = readIndex();
      if (!idx.includes(term)) idx.push(term);
      while (idx.length > MAX_CACHED) storage.removeItem(PREFIX + idx.shift());
      storage.setItem(PREFIX + term, JSON.stringify(result));
      storage.setItem(INDEX_KEY, JSON.stringify(idx));
    } catch {
      // Storage full or unavailable: the memory cache still works.
    }
  }

  function recall(term) {
    if (memory.has(term)) return memory.get(term);
    try {
      const raw = storage.getItem(PREFIX + term);
      if (raw) {
        const result = JSON.parse(raw);
        memory.set(term, result);
        return result;
      }
    } catch { /* ignore broken cache entries */ }
    return undefined;
  }

  // Raw hits: [{id, keywords: string[]}].
  async function query(kind, term) {
    let res;
    try {
      res = await fetch(API + kind + '/' + encodeURIComponent(term));
    } catch {
      throw new ArasaacOffline();
    }
    if (res.status === 404) return [];
    if (!res.ok) throw new ArasaacOffline(`ARASAAC Fehler ${res.status}`);
    const body = await res.json();
    if (!Array.isArray(body)) return [];
    return body.map((p) => ({ id: p._id, keywords: (p.keywords ?? []).map((k) => k.keyword).filter(Boolean) }));
  }

  const exactKeyword = (hit, term) => hit.keywords.find((k) => k.toLowerCase() === term);
  const toPicto = (hit, term) => ({ id: hit.id, label: exactKeyword(hit, term) ?? hit.keywords[0] ?? term });

  // cacheOnly: answer from the cache only (null if unknown), never touch the network.
  async function cached(key, compute, cacheOnly) {
    const hit = recall(key);
    if (hit) return hit;
    if (cacheOnly) return null;
    const result = (await compute()).slice(0, MAX_HITS);
    remember(key, result);
    return result;
  }

  const clean = (term) => String(term).trim().toLowerCase();

  return {
    // Pictograms for exactly this word: bestsearch (exact keyword hits first),
    // else the broad search reduced to hits that have this exact keyword.
    async search(term, { cacheOnly = false } = {}) {
      const t = clean(term);
      if (!t) return [];
      return cached(t, async () => {
        const best = await query('bestsearch', t);
        if (best.length) {
          const exact = best.filter((h) => exactKeyword(h, t));
          const rest = best.filter((h) => !exactKeyword(h, t));
          return [...exact, ...rest].map((h) => toPicto(h, t));
        }
        return (await query('search', t)).filter((h) => exactKeyword(h, t)).map((h) => toPicto(h, t));
      }, cacheOnly);
    },
    // Broad search for the picker: partial matches allowed.
    async loose(term) {
      const t = clean(term);
      if (!t) return [];
      return cached('~' + t, async () => (await query('search', t)).map((h) => toPicto(h, t)), false);
    },
  };
}
