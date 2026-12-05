import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSettingsStore } from '../js/settings-store.js';
import { mem } from './helpers.js';

test('defaults', () => {
  assert.deepEqual(createSettingsStore(mem()).get(), { lang: 'de-CH', showWords: true, level: 1 });
});

test('save merges and persists', () => {
  const s = mem();
  createSettingsStore(s).save({ level: 3 });
  assert.deepEqual(createSettingsStore(s).get(), { lang: 'de-CH', showWords: true, level: 3 });
});

test('invalid stored values fall back to defaults', () => {
  const s = mem();
  s.setItem('gg.settings', JSON.stringify({ lang: 'fr', level: 9, showWords: 'x' }));
  assert.deepEqual(createSettingsStore(s).get(), { lang: 'de-CH', showWords: true, level: 1 });
});
