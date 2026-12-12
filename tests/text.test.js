import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalize, tokenize, wordGroup, isDropped, lemmaCandidates } from '../js/text.js';

test('normalize', () => {
  assert.equal(normalize('  Nimm dein Heft, bitte!  '), 'nimm dein heft bitte');
  assert.equal(normalize("Gib's mir"), 'gib s mir');
  assert.equal(normalize('Zähne   putzen.'), 'zähne putzen');
});

test('tokenize', () => {
  assert.deepEqual(tokenize('Nimm dein Heft!'), ['nimm', 'dein', 'heft']);
  assert.deepEqual(tokenize('   '), []);
});

test('word groups', () => {
  const expect = {
    filler: ['halt', 'mal', 'gell', 'äh', 'bitte', 'denn', 'doch'],
    article: ['der', 'die', 'das', 'den', 'dem', 'ein', 'eine', 'dein', 'mein', 'de', 'd', 'es'],
    aux: ['ist', 'hat', 'wird', 'bin', 'sind', 'gsi', 'isch', 'het'],
    person: ['ich', 'du', 'wir', 'er', 'sie', 'ihr', 'dich', 'mich', 'sich', 'mir', 'dir'],
    prep: ['an', 'zu', 'in', 'mit', 'von', 'für', 'bei', 'am', 'im', 'zum', 'zur'],
    conj: ['und', 'oder', 'aber', 'dass'],
  };
  for (const [g, ws] of Object.entries(expect)) for (const w of ws) assert.equal(wordGroup(w), g, w);
});

test('keep words have no group (negation, questions, places)', () => {
  for (const w of ['nicht', 'kein', 'keine', 'nöd', 'wo', 'wer', 'was', 'wann', 'warum', 'wie',
    'auf', 'unter', 'neben', 'hinter', 'über', 'vor', 'zwischen', 'heft'])
    assert.equal(wordGroup(w), null, w);
});

test('isDropped per level', () => {
  assert.ok(isDropped('halt', 3));
  assert.ok(isDropped('der', 2) && !isDropped('der', 3));
  assert.ok(isDropped('ist', 2) && !isDropped('ist', 3));
  assert.ok(isDropped('du', 1) && !isDropped('du', 2));
  assert.ok(isDropped('mit', 1) && !isDropped('mit', 2));
  assert.ok(!isDropped('heft', 1) && !isDropped('nicht', 1));
});

test('lemmaCandidates: irregular first after original', () => {
  assert.deepEqual(lemmaCandidates('nimm').slice(0, 2), ['nimm', 'nehmen']);
  assert.ok(lemmaCandidates('gegangen').includes('gehen'));
  assert.ok(lemmaCandidates('setz').includes('setzen'));
  assert.ok(lemmaCandidates('gang').includes('gehen'));
  assert.ok(lemmaCandidates('lueg').includes('schauen'));
});

test('lemmaCandidates: regular verb endings', () => {
  assert.ok(lemmaCandidates('spielst').includes('spielen'));
  assert.ok(lemmaCandidates('gemalt').includes('malen'));
  assert.ok(lemmaCandidates('holt').includes('holen'));
  assert.ok(lemmaCandidates('spieled').includes('spielen'));
});

test('lemmaCandidates: Swiss ss also tried as ß', () => {
  assert.ok(lemmaCandidates('fuss').includes('fuß'));
  assert.ok(lemmaCandidates('gross').includes('groß'));
});

test('lemmaCandidates: no duplicates, original first', () => {
  const c = lemmaCandidates('heft');
  assert.equal(c[0], 'heft');
  assert.equal(new Set(c).size, c.length);
});

test('lemmaCandidates: words ARASAAC files under another keyword', () => {
  assert.ok(lemmaCandidates('nicht').includes('nein'));
  assert.ok(lemmaCandidates('nöd').includes('nein'));
  assert.ok(lemmaCandidates('do').includes('hier'));
  assert.ok(lemmaCandidates('use').includes('draussen'));
  assert.ok(lemmaCandidates('stift').includes('Bleistift'));
});

test('running away is looked up as «flüchten»', () => {
  assert.ok(lemmaCandidates('wegrennen').includes('flüchten'));
});

test('«mag» is mögen, not Magen', () => {
  assert.equal(lemmaCandidates('mag')[1], 'mögen');
});
