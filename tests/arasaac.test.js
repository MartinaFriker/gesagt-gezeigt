import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createArasaac, ArasaacOffline, pictoUrl } from '../js/arasaac.js';
import { mem } from './helpers.js';

const hit = (id, kw) => ({ _id: id, keywords: [{ keyword: kw }, { keyword: 'x' }] });
function fakeFetch(routes) {
  const calls = [];
  const f = async (url) => {
    calls.push(url);
    if (routes.fail) throw new TypeError('Failed to fetch');
    const body = routes[url];
    if (body === undefined) return { ok: false, status: 404, json: async () => ({}) };
    if (body === 500) return { ok: false, status: 500, json: async () => ({}) };
    return { ok: true, status: 200, json: async () => body };
  };
  f.calls = calls;
  return f;
}
const API = 'https://api.arasaac.org/v1/pictograms/de/';

test('bestsearch hit, search not called', async () => {
  const f = fakeFetch({ [API + 'bestsearch/nehmen']: [hit(4606, 'nehmen'), hit(6452, 'greifen')] });
  const a = createArasaac({ fetch: f, storage: mem() });
  assert.deepEqual(await a.search('nehmen'), [{ id: 4606, label: 'nehmen' }, { id: 6452, label: 'greifen' }]);
  assert.equal(f.calls.length, 1);
});

test('bestsearch 404 → search, exact keyword hits only', async () => {
  const f = fakeFetch({ [API + 'search/hol']: [hit(1, 'Alkohol'), hit(2, 'hol')] });
  assert.deepEqual(await createArasaac({ fetch: f, storage: mem() }).search('hol'), [{ id: 2, label: 'hol' }]);
});

test('search with only partial matches → []', async () => {
  const f = fakeFetch({ [API + 'search/use']: [hit(1, 'Bluse')] });
  assert.deepEqual(await createArasaac({ fetch: f, storage: mem() }).search('use'), []);
});

test('label is the keyword that matched, exact hits first', async () => {
  const notizbuch = { _id: 2359, keywords: [{ keyword: 'Notizbuch' }, { keyword: 'Heft' }] };
  const f = fakeFetch({ [API + 'bestsearch/heft']: [hit(9, 'Schulheft'), notizbuch] });
  assert.deepEqual(await createArasaac({ fetch: f, storage: mem() }).search('heft'),
    [{ id: 2359, label: 'Heft' }, { id: 9, label: 'Schulheft' }]);
});

test('loose search keeps partial matches for the picker', async () => {
  const f = fakeFetch({ [API + 'search/stift']: [hit(1, 'Bleistift und Papier'), hit(2, 'Zettel und Stift')] });
  assert.deepEqual((await createArasaac({ fetch: f, storage: mem() }).loose('stift')).map((p) => p.id), [1, 2]);
});

test('both 404 → []', async () => {
  assert.deepEqual(await createArasaac({ fetch: fakeFetch({}), storage: mem() }).search('xyzqq'), []);
});

test('cached in memory and storage', async () => {
  const s = mem();
  const f = fakeFetch({ [API + 'bestsearch/heft']: [hit(2359, 'Heft')] });
  await createArasaac({ fetch: f, storage: s }).search('heft');
  const a2 = createArasaac({ fetch: f, storage: s });
  await a2.search('heft');
  await a2.search('heft');
  assert.equal(f.calls.length, 1);
});

test('network failure → ArasaacOffline, nothing cached', async () => {
  const s = mem();
  await assert.rejects(createArasaac({ fetch: fakeFetch({ fail: true }), storage: s }).search('heft'), ArasaacOffline);
  const f = fakeFetch({ [API + 'bestsearch/heft']: [hit(2359, 'Heft')] });
  await createArasaac({ fetch: f, storage: s }).search('heft');
  assert.equal(f.calls.length, 1);
});

test('server error → ArasaacOffline', async () => {
  await assert.rejects(createArasaac({ fetch: fakeFetch({ [API + 'bestsearch/heft']: 500 }), storage: mem() }).search('heft'), ArasaacOffline);
});

test('term is URL-encoded', async () => {
  const f = fakeFetch({});
  await createArasaac({ fetch: f, storage: mem() }).search('zähne putzen');
  assert.equal(f.calls[0], API + 'bestsearch/z%C3%A4hne%20putzen');
});

test('cache keeps at most 500 terms', async () => {
  const s = mem();
  const a = createArasaac({ fetch: fakeFetch({}), storage: s });
  for (let i = 0; i < 502; i++) await a.search('w' + i);
  assert.equal(s.getItem('gg.cache.w0'), null);
  assert.notEqual(s.getItem('gg.cache.w501'), null);
});

test('pictoUrl', () => {
  assert.equal(pictoUrl(2349), 'https://static.arasaac.org/pictograms/2349/2349_500.png');
});

test('stored hit lists are capped at 24', async () => {
  const many = Array.from({ length: 100 }, (_, i) => hit(i, 'haus' + i));
  const s = mem();
  const a = createArasaac({ fetch: fakeFetch({ [API + 'search/haus']: many }), storage: s });
  assert.equal((await a.loose('haus')).length, 24);
  assert.equal(JSON.parse(s.getItem('gg.cache.~haus')).length, 24);
});

test('cacheOnly: cached term without network, unknown term → null', async () => {
  const s = mem();
  await createArasaac({ fetch: fakeFetch({ [API + 'bestsearch/heft']: [hit(2359, 'Heft')] }), storage: s }).search('heft');
  const off = createArasaac({ fetch: fakeFetch({ fail: true }), storage: s });
  assert.deepEqual(await off.search('heft', { cacheOnly: true }), [{ id: 2359, label: 'Heft' }]);
  assert.equal(await off.search('stuhl', { cacheOnly: true }), null);
});
