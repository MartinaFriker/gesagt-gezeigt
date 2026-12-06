import { test } from 'node:test';
import assert from 'node:assert/strict';
import { splitPlan, shortSituation, fieldPicture, buildPlan } from '../js/plans.js';
import { createLearned } from '../js/learned.js';
import { ArasaacOffline } from '../js/arasaac.js';
import { mem } from './helpers.js';

const P = (id, label) => ({ id, label });
function fakeArasaac(map, { offline = false } = {}) {
  return {
    async search(term, { cacheOnly = false } = {}) {
      if (offline && !cacheOnly) throw new ArasaacOffline();
      if (cacheOnly && offline) return null;
      return map[term] ?? [];
    },
  };
}
const pics = {
  gehörschutz: [P(1, 'Gehörschutz')], anziehen: [P(2, 'anziehen')], schreien: [P(3, 'schreien')],
  'zähne putzen': [P(4, 'Zähne putzen')], zähne: [P(5, 'Zähne')], putzen: [P(6, 'putzen')],
  laut: [P(7, 'laut'), P(8, 'Lärm')], mathe: [P(9, 'Mathe')], pause: [P(10, 'Pause')],
};
const deps = (extra = {}) => ({ learned: createLearned(mem()), arasaac: fakeArasaac(pics), ...extra });

test('zuerst – dann: two parts', () => {
  assert.deepEqual(splitPlan('firstthen', 'Zuerst Mathe, dann Pause'), { first: 'Mathe', then: 'Pause' });
});

test('zuerst – dann without keywords: everything is the first part', () => {
  assert.deepEqual(splitPlan('firstthen', 'Mathe'), { first: 'Mathe', then: '' });
});

test('zuerst – dann in Mundart', () => {
  assert.deepEqual(splitPlan('firstthen', 'zerscht Znüni dänn use go spiele'), { first: 'Znüni', then: 'use go spiele' });
});

test('steps: split at dann, und dann, zum Schluss and commas', () => {
  assert.deepEqual(
    splitPlan('steps', 'Zuerst Hände waschen, dann essen und dann Zähne putzen, zum Schluss spielen'),
    { steps: ['Hände waschen', 'essen', 'Zähne putzen', 'spielen'] },
  );
});

test('steps: danach and zuletzt', () => {
  assert.deepEqual(splitPlan('steps', 'Jacke anziehen danach Schuhe anziehen zuletzt rausgehen'),
    { steps: ['Jacke anziehen', 'Schuhe anziehen', 'rausgehen'] });
});

test('alternative plan: situation, red and green path', () => {
  assert.deepEqual(
    splitPlan('alt', 'Wenn es zu laut ist im Zimmer, ist der rote Weg schreien und wegrennen, der grüne Weg Gehörschutz anziehen'),
    { situation: 'zu laut', red: ['schreien', 'wegrennen'], green: ['Gehörschutz anziehen'] },
  );
});

test('alternative plan: green spoken first still goes below', () => {
  assert.deepEqual(
    splitPlan('alt', 'Wenn ich wütend bin, grüner Weg tief atmen, roter Weg schlagen'),
    { situation: 'wütend', red: ['schlagen'], green: ['tief atmen'] },
  );
});

test('alternative plan without colour words: the rest is the green path', () => {
  assert.deepEqual(splitPlan('alt', 'Wenn es laut ist, Gehörschutz anziehen'),
    { situation: 'laut', red: [], green: ['Gehörschutz anziehen'] });
});

test('alternative plan in Mundart', () => {
  assert.deepEqual(
    splitPlan('alt', 'Wänn es z lut isch, de rot Wäg isch schreie, de grüen Wäg isch Ohreschützer alegge'),
    { situation: 'z lut', red: ['schreie'], green: ['Ohreschützer alegge'] },
  );
});

test('short situation drops small words and a place at the end', () => {
  assert.equal(shortSituation('es zu laut ist im Zimmer'), 'zu laut');
  assert.equal(shortSituation('ich wütend bin'), 'wütend');
  assert.equal(shortSituation('Ferien'), 'Ferien');
});

test('field picture: the noun wins over the verb', async () => {
  const f = await fieldPicture('Gehörschutz anziehen', deps());
  assert.equal(f.picto.id, 1);
  assert.deepEqual(f.alternatives.map((p) => p.id), [1, 2]);
});

test('field picture: a single verb', async () => {
  assert.equal((await fieldPicture('schreien', deps())).picto.id, 3);
});

test('field picture: a two-word term is used as a whole', async () => {
  assert.equal((await fieldPicture('Zähne putzen', deps())).picto.id, 4);
});

test('field picture: a learned picture for the whole field comes first', async () => {
  const learned = createLearned(mem());
  learned.set('gehörschutz anziehen', P(99, 'Ohrenschutz'));
  assert.equal((await fieldPicture('Gehörschutz anziehen', deps({ learned }))).picto.id, 99);
});

test('field picture: no hit gives no picture', async () => {
  assert.deepEqual(await fieldPicture('xyzqq', deps()), { picto: null, alternatives: [] });
});

test('build plan: alternative plan with fields', async () => {
  const { plan, offline } = await buildPlan('alt',
    'Wenn es zu laut ist, ist der rote Weg schreien, der grüne Weg Gehörschutz anziehen', deps());
  assert.equal(offline, false);
  assert.equal(plan.kind, 'alt');
  assert.equal(plan.situation.text, 'zu laut');
  assert.equal(plan.situation.picto.id, 7);
  assert.deepEqual(plan.red.map((f) => [f.text, f.picto?.id]), [['schreien', 3]]);
  assert.deepEqual(plan.green.map((f) => [f.text, f.picto?.id]), [['Gehörschutz anziehen', 1]]);
});

test('build plan: missing second part is an empty field', async () => {
  const { plan } = await buildPlan('firstthen', 'Mathe', deps());
  assert.equal(plan.first.picto.id, 9);
  assert.deepEqual(plan.then, { text: '', picto: null, alternatives: [] });
});

test('build plan: steps', async () => {
  const { plan } = await buildPlan('steps', 'Mathe, dann Pause', deps());
  assert.deepEqual(plan.steps.map((f) => f.picto.id), [9, 10]);
});

test('build plan: offline is reported', async () => {
  const { plan, offline } = await buildPlan('steps', 'Mathe', deps({ arasaac: fakeArasaac(pics, { offline: true }) }));
  assert.equal(offline, true);
  assert.equal(plan.steps[0].picto, null);
});
