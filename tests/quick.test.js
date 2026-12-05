import { test } from 'node:test';
import assert from 'node:assert/strict';
import { memoryKv } from '../js/kv.js';
import { createQuick } from '../js/quick.js';

const item = (label) => ({ word: label.toLowerCase(), picto: { id: 1, label }, alternatives: [], source: 'search' });

test('save and list newest first', async () => {
  const q = createQuick(memoryKv(), { now: (() => { let t = 0; return () => ++t; })() });
  await q.save('Pause', [item('Pause')]);
  await q.save('WC', [item('Toilette')]);
  const list = await q.list();
  assert.deepEqual(list.map((e) => e.name), ['WC', 'Pause']);
  assert.equal(list[1].items[0].picto.label, 'Pause');
  assert.ok(list[0].id && list[0].created);
});

test('rename and remove', async () => {
  const q = createQuick(memoryKv());
  const id = await q.save('Pause', [item('Pause')]);
  await q.rename(id, 'Znüni');
  assert.equal((await q.list())[0].name, 'Znüni');
  await q.remove(id);
  assert.deepEqual(await q.list(), []);
});

test('saved items are a copy', async () => {
  const q = createQuick(memoryKv());
  const items = [item('Pause')];
  await q.save('Pause', items);
  items[0].picto.label = 'changed';
  items.push(item('x'));
  const [saved] = await q.list();
  assert.equal(saved.items.length, 1);
  assert.equal(saved.items[0].picto.label, 'Pause');
});

test('empty name falls back to the first words', async () => {
  const q = createQuick(memoryKv());
  await q.save('   ', [item('Pause'), item('Jacke')]);
  assert.equal((await q.list())[0].name, 'Pause Jacke');
});
