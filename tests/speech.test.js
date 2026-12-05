import { test } from 'node:test';
import assert from 'node:assert/strict';
import { listen } from '../js/speech.js';

test('start failure reports error and end only after listen() returned', async () => {
  globalThis.webkitSpeechRecognition = class { start() { throw new Error('not allowed'); } stop() {} };
  const events = [];
  const session = listen({ lang: 'de-CH', onError: (c) => events.push('error:' + c), onEnd: () => events.push('end') });
  events.push('returned');
  await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual(events, ['returned', 'error:start-failed', 'end']);
  assert.equal(typeof session.stop, 'function');
  delete globalThis.webkitSpeechRecognition;
});

test('constructor failure is reported the same way', async () => {
  globalThis.webkitSpeechRecognition = class { constructor() { throw new Error('boom'); } };
  const events = [];
  listen({ lang: 'de-CH', onError: (c) => events.push(c), onEnd: () => events.push('end') });
  await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual(events, ['start-failed', 'end']);
  delete globalThis.webkitSpeechRecognition;
});
