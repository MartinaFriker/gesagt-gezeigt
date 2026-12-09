import { test } from 'node:test';
import assert from 'node:assert/strict';
import { memoryKv } from '../js/kv.js';
import { createPhotos } from '../js/photos.js';

test('add returns distinct ids and stores the blob', async () => {
  const kv = memoryKv();
  const photos = createPhotos(kv);
  const a = await photos.add(new Blob(['a']));
  const b = await photos.add(new Blob(['b']));
  assert.notEqual(a, b);
  assert.match(a, /^p/);
  assert.ok((await kv.get(a)) instanceof Blob);
});

test('remove deletes the blob', async () => {
  const kv = memoryKv();
  const photos = createPhotos(kv);
  const id = await photos.add(new Blob(['a']));
  await photos.remove(id);
  assert.equal(await kv.get(id), undefined);
});

test('url of a missing photo is null', async () => {
  assert.equal(await createPhotos(memoryKv()).url('nope'), null);
});

test('memoryKv keys and del', async () => {
  const kv = memoryKv();
  await kv.set('x', 1);
  await kv.set('y', 2);
  await kv.del('x');
  assert.deepEqual(await kv.keys(), ['y']);
});

import { containRect } from '../js/photos.js';

test('containRect fits a wide image into the square, centred, without cropping', () => {
  assert.deepEqual(containRect(400, 200, 100), { dx: 0, dy: 25, dw: 100, dh: 50 });
});

test('containRect fits a tall image into the square, centred', () => {
  assert.deepEqual(containRect(100, 300, 90), { dx: 30, dy: 0, dw: 30, dh: 90 });
});
