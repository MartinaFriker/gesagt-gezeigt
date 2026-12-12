import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBildwort, withBildwort } from '../js/bildwort.js';
import { ArasaacOffline, pictoSrc } from '../js/arasaac.js';
import { sentenceToItems } from '../js/pipeline.js';
import { createLearned } from '../js/learned.js';
import { mem } from './helpers.js';

const IMG = 'https://bilder.bildwort.app/images/';
const sym = (id, label) => ({ id, label, imageUrl: `${IMG}${id}.png` });
const B = (id, label) => ({ id: 'bw:' + id, label, url: `${IMG}${id}.png` });

// Fake API: search word -> symbols.
function fakeFetch(map, opts = {}) {
  const calls = [];
  const f = async (url) => {
    calls.push(new URL(url));
    if (opts.fail) throw new TypeError('Failed to fetch');
    const u = new URL(url);
    const q = u.searchParams.get('q');
    const body = u.pathname.endsWith('/lookup')
      ? { results: q.split(',').map((term) => ({ term, items: map[term] ?? [] })) }
      : { items: map[q] ?? [] };
    return { ok: true, status: 200, json: async () => body };
  };
  f.calls = calls;
  return f;
}

test('exact: asks for exact hits, returns pictures with their address', async () => {
  const f = fakeFetch({ hund: [sym('hund', 'Hund')] });
  const b = createBildwort({ fetch: f, storage: mem() });
  assert.deepEqual(await b.exact('Hund'), [B('hund', 'Hund')]);
  assert.equal(f.calls[0].searchParams.get('exact'), '1');
});

test('symbols without an https picture address are ignored', async () => {
  const f = fakeFetch({ x: [{ id: 'x', label: 'x', imageUrl: 'javascript:1' }, { id: 'y', label: 'x' }] });
  assert.deepEqual(await createBildwort({ fetch: f, storage: mem() }).exact('x'), []);
});

test('hits are kept on the device; an empty answer is asked again after a restart', async () => {
  const s = mem();
  const f = fakeFetch({ hund: [sym('hund', 'Hund')] });
  const b = createBildwort({ fetch: f, storage: s });
  await b.exact('hund'); await b.exact('neu'); await b.exact('neu');
  assert.equal(f.calls.length, 2);
  const again = createBildwort({ fetch: f, storage: s });
  await again.exact('hund'); await again.exact('neu');
  assert.equal(f.calls.length, 3);
});

test('not reachable: no pictures, no error, and a pause before asking again', async () => {
  let t = 0;
  const opts = { fail: true };
  const f = fakeFetch({ hund: [sym('hund', 'Hund')] }, opts);
  const b = createBildwort({ fetch: f, storage: mem(), now: () => t });
  assert.deepEqual(await b.exact('hund'), []);
  assert.deepEqual(await b.exact('katze'), []);
  assert.equal(f.calls.length, 1);
  opts.fail = false; t = 61_000;
  assert.deepEqual(await b.exact('hund'), [B('hund', 'Hund')]);
});

function arasaac(map, { offline = false } = {}) {
  const find = async (t, { cacheOnly } = {}) => {
    if (offline && cacheOnly) return null;
    if (offline) throw new ArasaacOffline();
    return map[t] ?? [];
  };
  return { search: find, loose: find };
}
const both = (a, map, opts) => withBildwort(arasaac(a, opts), createBildwort({ fetch: fakeFetch(map), storage: mem() }));

test('search: ARASAAC first, BildWort right next to it', async () => {
  const p = both({ hund: [{ id: 1, label: 'Hund' }, { id: 2, label: 'Hund' }] }, { hund: [sym('hund', 'Hund')] });
  assert.deepEqual((await p.search('hund')).map((x) => x.id), [1, 'bw:hund', 2]);
});

test('search: an exact BildWort symbol beats an inexact ARASAAC hit', async () => {
  const p = both({ 'hände waschen': [{ id: 1, label: 'waschen' }] }, { 'hände waschen': [sym('hw', 'Hände waschen')] });
  assert.deepEqual((await p.search('hände waschen')).map((x) => x.id), ['bw:hw', 1]);
});

test('search: variants in brackets and ss/ß count as the same word', async () => {
  const p = both({}, { gross: [sym('g', 'groß'), sym('g2', 'groß (Brille)'), sym('r', 'riesig')] });
  assert.deepEqual((await p.search('gross')).map((x) => x.id), ['bw:g', 'bw:g2']);
});

test('search offline: still reports that ARASAAC cannot be reached', async () => {
  const p = both({}, {}, { offline: true });
  await assert.rejects(p.search('hund'), ArasaacOffline);
  assert.equal(await p.search('hund', { cacheOnly: true }), null);
});

test('loose mixes both collections', async () => {
  const p = both({ ball: [{ id: 1, label: 'Ball' }, { id: 2, label: 'Fussball' }] }, { ball: [sym('a', 'Ball'), sym('b', 'Ball werfen')] });
  assert.deepEqual((await p.loose('ball')).map((x) => x.id), [1, 'bw:a', 2, 'bw:b']);
});

const sentence = (text, pictos) => sentenceToItems(text, { learned: createLearned(mem()), arasaac: pictos, level: 2 });

test('sentence: base form at ARASAAC wins over a BildWort word form', async () => {
  const { items } = await sentence('läuft', both({ laufen: [{ id: 7, label: 'laufen' }] }, { läuft: [sym('l', 'laufen')] }));
  assert.equal(items[0].picto.id, 7);
});

test('sentence: BildWort word forms and synonyms fill the gaps', async () => {
  const { items } = await sentence('Rote', both({}, { rote: [sym('rot', 'rot')] }));
  assert.deepEqual(items[0].picto, B('rot', 'rot'));
  assert.equal(items[0].spoken, 'Rote');
});

test('pictoSrc: BildWort address as given, ARASAAC address from the number', () => {
  assert.equal(pictoSrc(B('hund', 'Hund')), `${IMG}hund.png`);
  assert.match(pictoSrc({ id: 5, label: 'x' }), /static\.arasaac\.org\/pictograms\/5\//);
});

test('loose does not report the word to the editors', async () => {
  const f = fakeFetch({});
  await createBildwort({ fetch: f, storage: mem() }).loose('anna');
  assert.equal(f.calls[0].searchParams.get('report'), '0');
});

test('a whole sentence needs only one request', async () => {
  const f = fakeFetch({ hund: [sym('hund', 'Hund')], garten: [sym('garten', 'Garten')] });
  const p = withBildwort(arasaac({}), createBildwort({ fetch: f, storage: mem() }));
  const { items } = await sentence('Hund Garten', p);
  assert.deepEqual(items.map((i) => i.picto.id), ['bw:hund', 'bw:garten']);
  assert.equal(f.calls.length, 1);
});
