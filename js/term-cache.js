// Search results per word: in memory and, up to `max` words, in localStorage.
export function createTermCache(storage, { prefix, indexKey, max = 500 }) {
  const memory = new Map();
  let index;
  const readIndex = () => {
    if (index) return index;
    try { index = JSON.parse(storage.getItem(indexKey) || '[]'); } catch { index = []; }
    if (!Array.isArray(index)) index = [];
    return index;
  };
  return {
    get(term) {
      if (memory.has(term)) return memory.get(term);
      try {
        const raw = storage.getItem(prefix + term);
        if (raw) {
          const result = JSON.parse(raw);
          memory.set(term, result);
          return result;
        }
      } catch { /* ignore broken cache entries */ }
      return undefined;
    },
    set(term, result, { persist = true } = {}) {
      memory.set(term, result);
      if (!persist) return;
      try {
        const idx = readIndex();
        if (!idx.includes(term)) idx.push(term);
        while (idx.length > max) storage.removeItem(prefix + idx.shift());
        storage.setItem(prefix + term, JSON.stringify(result));
        storage.setItem(indexKey, JSON.stringify(idx));
      } catch {
        // Storage full or unavailable: the memory cache still works.
      }
    },
  };
}
