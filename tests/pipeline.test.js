import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sentenceToItems, cardLabel, insertItem } from '../js/pipeline.js';
import { createLearned } from '../js/learned.js';
import { ArasaacOffline } from '../js/arasaac.js';
import { mem } from './helpers.js';

// Fake ARASAAC: term -> hits; records every searched term.
function fakeArasaac(map, { offline = false } = {}) {
  const searched = [];
  return {
    searched,
    async search(term, { cacheOnly = false } = {}) {
      if (cacheOnly) return null;
      searched.push(term);
      if (offline) throw new ArasaacOffline();
      return map[term] ?? [];
    },
  };
}
const P = (id, label) => ({ id, label });
const base = {
  nehmen: [P(1, 'nehmen'), P(11, 'greifen')], heft: [P(2, 'Heft')], setzen: [P(3, 'setzen')], platz: [P(4, 'Platz')],
  und: [P(5, 'und')], dich: [P(6, 'dich')], an: [P(7, 'an')], den: [P(8, 'den')], rennen: [P(9, 'rennen')], nicht: [P(10, 'nicht')],
};
const SENT = 'Nimm dein Heft und setz dich an den Platz';
const run = (text, opts = {}) =>
  sentenceToItems(text, { learned: createLearned(mem()), arasaac: fakeArasaac(base), ...opts });

test('level 1: only important words, base forms', async () => {
  const { items, offline } = await run(SENT);
  assert.equal(offline, false);
  assert.deepEqual(items.map((i) => i.word), ['nimm', 'heft', 'setz', 'platz']);
  assert.deepEqual(items.map((i) => i.picto.label), ['nehmen', 'Heft', 'setzen', 'Platz']);
  assert.equal(items[0].source, 'search');
  assert.deepEqual(items[0].alternatives.map((p) => p.id), [1, 11]);
});

test('level 2 adds persons, prepositions, conjunctions', async () => {
  const { items } = await run(SENT, { level: 2 });
  assert.deepEqual(items.map((i) => i.word), ['nimm', 'heft', 'und', 'setz', 'dich', 'an', 'platz']);
});

test('level 3: word for word, small word without hit is a text card', async () => {
  const { items } = await run(SENT, { level: 3 });
  assert.deepEqual(items.map((i) => i.word), ['nimm', 'dein', 'heft', 'und', 'setz', 'dich', 'an', 'den', 'platz']);
  const dein = items[1];
  assert.equal(dein.source, 'text');
  assert.equal(dein.picto, null);
});

test('learned phrase becomes one item', async () => {
  const learned = createLearned(mem());
  learned.set('go poschte', { id: 99, label: 'einkaufen' });
  const { items } = await run('Mir gönd go poschte', { learned });
  const last = items.at(-1);
  assert.deepEqual(last, { word: 'go poschte', spoken: 'go poschte', picto: { id: 99, label: 'einkaufen' }, alternatives: [], source: 'learned' });
});

test('learned drop removes the word', async () => {
  const learned = createLearned(mem());
  learned.set('gopf', { drop: true });
  const { items } = await run('gopf Heft', { learned });
  assert.deepEqual(items.map((i) => i.word), ['heft']);
});

test('ARASAAC two-word term becomes one item', async () => {
  const arasaac = fakeArasaac({ 'zähne putzen': [P(2326, 'Zähne putzen')], zähne: [P(1, 'Zähne')], putzen: [P(2, 'putzen')] });
  const { items } = await run('Zähne putzen', { arasaac });
  assert.deepEqual(items.map((i) => i.word), ['zähne putzen']);
  assert.equal(items[0].picto.id, 2326);
});

test('two-word hit with a different label is not merged', async () => {
  const arasaac = fakeArasaac({ 'heft platz': [P(5, 'Heft')], heft: [P(2, 'Heft')], platz: [P(4, 'Platz')] });
  const { items } = await run('Heft Platz', { arasaac });
  assert.deepEqual(items.map((i) => i.word), ['heft', 'platz']);
});

test('negation is kept at level 1', async () => {
  const { items } = await run('nicht rennen');
  assert.deepEqual(items.map((i) => i.picto.label), ['nicht', 'rennen']);
});

test('unknown content word → none', async () => {
  const { items } = await run('xyzqq');
  assert.deepEqual(items, [{ word: 'xyzqq', spoken: 'xyzqq', picto: null, alternatives: [], source: 'none' }]);
});

test('offline: all none, flag set, no throw, only one network call', async () => {
  const arasaac = fakeArasaac(base, { offline: true });
  const { items, offline } = await run(SENT, { arasaac });
  assert.equal(offline, true);
  assert.ok(items.every((i) => i.source === 'none' || i.source === 'text'));
  assert.equal(items.length, 4);
  assert.equal(arasaac.searched.length, 1);
});

test('empty text', async () => {
  assert.deepEqual(await run(''), { items: [], offline: false });
});

test('offline: cached words still get their pictures', async () => {
  const cached = { heft: [P(2, 'Heft')] };
  const arasaac = {
    async search(term, { cacheOnly = false } = {}) {
      if (cacheOnly) return cached[term] ?? null;
      throw new ArasaacOffline();
    },
  };
  const { items, offline } = await run('Nimm dein Heft', { arasaac });
  assert.equal(offline, true);
  assert.deepEqual(items.map((i) => i.picto?.label ?? null), [null, 'Heft']);
});

test('spoken keeps the word as said, with its capitals', async () => {
  const { items } = await run('Nimm dein Heft, und setz dich!', { level: 2 });
  assert.deepEqual(items.map((i) => i.spoken), ['Nimm', 'Heft', 'und', 'setz', 'dich']);
});

test('spoken of a two-word term keeps both words', async () => {
  const arasaac = fakeArasaac({ 'zähne putzen': [P(2326, 'Zähne putzen')] });
  const { items } = await run('Zähne putzen', { arasaac });
  assert.equal(items[0].spoken, 'Zähne putzen');
});

test('card label is the spoken form, else the picture label', () => {
  assert.equal(cardLabel({ word: 'ist', spoken: 'ist', picto: P(1, 'sein') }), 'ist');
  assert.equal(cardLabel({ picto: P(1, 'sein') }), 'sein'); // picture added with «+»
  assert.equal(cardLabel({ word: 'heft', picto: null }), 'heft'); // saved before «spoken» existed
});

test('a picture can be inserted between two others, as a new row', () => {
  const items = [{ word: 'a' }, { word: 'c' }];
  const out = insertItem(items, 1, { word: 'b' });
  assert.deepEqual(out.map((i) => i.word), ['a', 'b', 'c']);
  assert.equal(items.length, 2); // the old row is not changed
});
