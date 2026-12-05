// ARASAAC pictogram search (German) with a small local cache.
const API = 'https://api.arasaac.org/v1/pictograms/de/';
const MAX_CACHED = 500;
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
    return body.map((p) => ({ id: p._id, label: p.keywords?.[0]?.keyword ?? term }));
  }

  return {
    async search(term) {
      const t = String(term).trim().toLowerCase();
      if (!t) return [];
      const cached = recall(t);
      if (cached) return cached;
      let result = await query('bestsearch', t);
      if (!result.length) result = await query('search', t);
      remember(t, result);
      return result;
    },
  };
}
