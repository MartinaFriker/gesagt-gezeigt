// Tiny promise-based key-value store on IndexedDB (photos, quick sentences).
const DB_NAME = 'gesagt-gezeigt';
const STORES = ['photos', 'quick'];
let dbPromise;

function openDb() {
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      for (const s of STORES) if (!req.result.objectStoreNames.contains(s)) req.result.createObjectStore(s);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function call(storeName, mode, fn) {
  return openDb().then((db) => new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const req = fn(tx.objectStore(storeName));
    tx.oncomplete = () => resolve(req.result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  }));
}

export function openKv(storeName) {
  return {
    get: (key) => call(storeName, 'readonly', (s) => s.get(key)),
    set: (key, value) => call(storeName, 'readwrite', (s) => s.put(value, key)).then(() => undefined),
    del: (key) => call(storeName, 'readwrite', (s) => s.delete(key)).then(() => undefined),
    keys: () => call(storeName, 'readonly', (s) => s.getAllKeys()),
  };
}

export function memoryKv() {
  const m = new Map();
  return {
    get: async (key) => m.get(key),
    set: async (key, value) => { m.set(key, value); },
    del: async (key) => { m.delete(key); },
    keys: async () => [...m.keys()],
  };
}
