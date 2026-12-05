import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLearned } from '../js/learned.js';
import { mem } from './helpers.js';

test('longest phrase wins', () => {
  const l = createLearned(mem());
  l.set('go', { drop: true });
  l.set('go poschte', { id: 1, label: 'einkaufen' });
  assert.deepEqual(l.match(['mir', 'go', 'poschte'], 1), { length: 2, entry: { id: 1, label: 'einkaufen' } });
  assert.deepEqual(l.match(['go', 'heim'], 0), { length: 1, entry: { drop: true } });
});

test('no match → null', () => assert.equal(createLearned(mem()).match(['heft'], 0), null));

test('persists across instances, phrase normalised', () => {
  const s = mem();
  createLearned(s).set('Poschte!', { id: 1, label: 'einkaufen' });
  assert.equal(createLearned(s).match(['poschte'], 0).entry.id, 1);
});

test('photo entries are kept', () => {
  const l = createLearned(mem());
  l.set('lea', { photo: 'p1', label: 'Lea' });
  assert.deepEqual(l.match(['lea'], 0).entry, { photo: 'p1', label: 'Lea' });
});

test('remove and list sorted', () => {
  const l = createLearned(mem());
  l.set('znüni', { id: 3, label: 'Pause' });
  l.set('bänkli', { id: 4, label: 'Bank' });
  l.set('gell', { drop: true });
  l.remove('gell');
  assert.deepEqual(l.list().map((e) => e.phrase), ['bänkli', 'znüni']);
});

test('corrupt storage starts empty', () => {
  const s = mem();
  s.setItem('gg.learned', '{oops');
  assert.deepEqual(createLearned(s).list(), []);
});

test('set survives a full storage and reports failure', () => {
  const s = mem();
  const l = createLearned(s);
  s.setItem = () => { throw new Error('QuotaExceededError'); };
  assert.equal(l.set('heft', { id: 1, label: 'Heft' }), false);
  assert.equal(l.match(['heft'], 0).entry.id, 1);
});
