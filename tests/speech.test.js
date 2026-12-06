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

// Fake recognition that the test drives by hand.
function fakeSR() {
  let last;
  globalThis.webkitSpeechRecognition = class { constructor() { last = this; } start() {} stop() {} };
  return () => last;
}
const result = (transcript, isFinal = false) => ({ results: [Object.assign([{ transcript }], { isFinal })] });

test('error after something was heard still delivers the text', () => {
  const r = fakeSR();
  const events = [];
  listen({ lang: 'de-CH', onFinal: (t) => events.push('final:' + t), onError: (c) => events.push('error:' + c), onEnd: () => events.push('end') });
  r().onresult(result('Wir gehen'));
  r().onerror({ error: 'aborted' });
  r().onend();
  assert.deepEqual(events, ['final:Wir gehen', 'end']);
  delete globalThis.webkitSpeechRecognition;
});

test('error with nothing heard is reported', () => {
  const r = fakeSR();
  const events = [];
  listen({ lang: 'de-CH', onFinal: (t) => events.push('final:' + t), onError: (c) => events.push('error:' + c), onEnd: () => events.push('end') });
  r().onerror({ error: 'aborted' });
  r().onend();
  assert.deepEqual(events, ['error:aborted', 'end']);
  delete globalThis.webkitSpeechRecognition;
});

test('a second recording reuses the same recognition', () => {
  let made = 0;
  let starts = 0;
  globalThis.webkitSpeechRecognition = class { constructor() { made += 1; } start() { starts += 1; } stop() {} abort() {} };
  listen({ lang: 'de-CH' });
  assert.equal(made, 1);
  listen({ lang: 'de-CH' });
  assert.equal(made, 1);
  assert.equal(starts, 2);
  delete globalThis.webkitSpeechRecognition;
});

test('no result at all: the recording is stopped after the silence time', async () => {
  let stopped = 0;
  globalThis.webkitSpeechRecognition = class { start() {} stop() { stopped += 1; } abort() {} };
  listen({ lang: 'de-CH', silenceMs: 5 });
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(stopped, 1);
  delete globalThis.webkitSpeechRecognition;
});
