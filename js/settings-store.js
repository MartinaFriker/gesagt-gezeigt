// Teacher settings, kept in localStorage.
const DEFAULTS = { lang: 'de-CH', showWords: true, level: 1 };
const VALID = {
  lang: (v) => v === 'de-CH' || v === 'de-DE',
  showWords: (v) => typeof v === 'boolean',
  level: (v) => v === 1 || v === 2 || v === 3,
};

export function createSettingsStore(storage = globalThis.localStorage, key = 'gg.settings') {
  const read = () => {
    let stored = {};
    try { stored = JSON.parse(storage.getItem(key) || '{}') || {}; } catch { stored = {}; }
    const out = { ...DEFAULTS };
    for (const k of Object.keys(DEFAULTS)) if (VALID[k](stored[k])) out[k] = stored[k];
    return out;
  };
  return {
    get: read,
    save(partial) {
      const next = { ...read(), ...partial };
      try {
        storage.setItem(key, JSON.stringify(next));
      } catch {
        return next; // storage full: keep the choice for this visit
      }
      return read();
    },
  };
}

let store;
const shared = () => (store ??= createSettingsStore());
export const getSettings = () => shared().get();
export const saveSettings = (partial) => shared().save(partial);
