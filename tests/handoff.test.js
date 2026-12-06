import { test } from 'node:test';
import assert from 'node:assert/strict';
import { saveHandoff, takeHandoff, needsFreshPage } from '../js/handoff.js';
import { mem } from './helpers.js';

const state = {
  text: 'Wenn es laut ist', items: [], offline: false, fromQuick: true, mode: 'alt',
  plan: { kind: 'alt', situation: { text: 'laut', picto: { id: 7, label: 'laut' }, alternatives: [] }, red: [], green: [] },
};

test('state and «listen right away» survive a reload, once', () => {
  const s = mem();
  saveHandoff(s, state, { listen: true });
  const got = takeHandoff(s);
  assert.deepEqual(got.state, state);
  assert.equal(got.listen, true);
  assert.equal(takeHandoff(s), null); // used up
});

test('nothing saved: nothing to take', () => {
  assert.equal(takeHandoff(mem()), null);
});

test('broken saved data is ignored', () => {
  const s = mem();
  s.setItem('gg.handoff', '{not json');
  assert.equal(takeHandoff(s), null);
});

test('only iPhone and iPad need a fresh page for a second recording', () => {
  const iphone = { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X)', maxTouchPoints: 5 };
  const ipad = { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', maxTouchPoints: 5 };
  const mac = { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', maxTouchPoints: 0 };
  const android = { userAgent: 'Mozilla/5.0 (Linux; Android 14)', maxTouchPoints: 5 };
  assert.equal(needsFreshPage(iphone, 1), true);
  assert.equal(needsFreshPage(ipad, 1), true);
  assert.equal(needsFreshPage(iphone, 0), false); // first recording of this page
  assert.equal(needsFreshPage(mac, 1), false);
  assert.equal(needsFreshPage(android, 3), false);
});
