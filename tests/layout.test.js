import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fitGrid } from '../js/layout.js';

test('one card fills the smaller side', () => {
  const { cols, size } = fitGrid(1, 800, 500, { gap: 10, label: 40 });
  assert.equal(cols, 1);
  assert.equal(size, 460);
});

test('four cards in a wide area go in one row', () => {
  assert.equal(fitGrid(4, 1000, 300, { gap: 10, label: 40 }).cols, 4);
});

test('four cards in a tall phone area wrap to two columns', () => {
  assert.equal(fitGrid(4, 360, 600, { gap: 10, label: 40 }).cols, 2);
});

test('twelve cards always fit without overflow', () => {
  for (const [w, h] of [[360, 500], [1024, 600], [768, 900]]) {
    const { cols, size } = fitGrid(12, w, h, { gap: 8, label: 30 });
    const rows = Math.ceil(12 / cols);
    assert.ok(cols * size + (cols - 1) * 8 <= w, `width ${w}`);
    assert.ok(rows * (size + 30) + (rows - 1) * 8 <= h, `height ${h}`);
  }
});

test('zero cards', () => assert.deepEqual(fitGrid(0, 500, 500), { cols: 0, size: 0 }));

test('size is capped', () => assert.equal(fitGrid(1, 3000, 3000, { max: 400 }).size, 400));

test('labelRatio: label grows with the card and everything still fits', () => {
  const { cols, size } = fitGrid(13, 343, 740, { gap: 12, labelRatio: 0.22 });
  const rows = Math.ceil(13 / cols);
  assert.ok(cols * size + (cols - 1) * 12 <= 343);
  assert.ok(rows * size * 1.22 + (rows - 1) * 12 <= 740);
  const one = fitGrid(1, 1000, 600, { gap: 12, labelRatio: 0.25 });
  assert.equal(one.size, Math.floor(600 / 1.25));
});
