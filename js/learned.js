// Corrections the teacher made: spoken word or phrase -> picture, photo, or "leave out".
import { normalize } from './text.js';

const MAX_PHRASE = 4;

export function createLearned(storage = globalThis.localStorage, key = 'gg.learned') {
  let data = {};
  try {
    const raw = storage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : {};
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) data = parsed;
  } catch {
    data = {};
  }
  const save = () => storage.setItem(key, JSON.stringify(data));

  return {
    match(tokens, start) {
      for (let len = Math.min(MAX_PHRASE, tokens.length - start); len >= 1; len--) {
        const phrase = tokens.slice(start, start + len).join(' ');
        if (Object.hasOwn(data, phrase)) return { length: len, entry: data[phrase] };
      }
      return null;
    },
    set(phrase, entry) {
      const p = normalize(phrase);
      if (!p) return;
      data[p] = entry;
      save();
    },
    remove(phrase) {
      delete data[normalize(phrase)];
      save();
    },
    list() {
      return Object.keys(data).sort((a, b) => a.localeCompare(b, 'de')).map((phrase) => ({ phrase, entry: data[phrase] }));
    },
  };
}
