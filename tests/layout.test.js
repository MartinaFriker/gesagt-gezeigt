import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fitGrid, cardSize } from '../js/layout.js';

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

test('fitGrid with min: too little height → readable cards that fit the width (the rest scrolls)', () => {
  const { cols, size } = fitGrid(5, 258, 120, { gap: 6, label: 38, min: 72 });
  assert.equal(cols, 3);
  assert.ok(size >= 72 && cols * size + (cols - 1) * 6 <= 258);
});

test('fitGrid with min changes nothing when the cards fit', () => {
  assert.deepEqual(fitGrid(4, 800, 400, { min: 72 }), fitGrid(4, 800, 400));
});

const alt = { unitsW: 3.6, gapsW: 24, rows: 2, gap: 8, label: 38, labelRatio: 0, max: 300, extra: 0.1 };
test('cardSize: too little height → readable minimum, never wider than the screen', () => {
  assert.equal(cardSize(351, 100, alt), 64);
  const many = cardSize(351, 100, { ...alt, unitsW: 7.6, gapsW: 56 });
  assert.ok(many * 7.7 + 56 <= 351);
});

test('cardSize: enough room → fits width and height', () => {
  const s = cardSize(351, 300, alt);
  assert.ok(s * 3.7 + 24 <= 351 && s * 2.1 + 8 + 76 <= 300);
});
