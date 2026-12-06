// Thin wrapper around the browser's speech recognition.
const SR = () => globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;

export const isSpeechSupported = () => Boolean(SR());

// Safari on iPhone often hears nothing in a second, newly created recognition,
// so one recognition is made once and started again for every recording.
let shared = null;
function recognition() {
  const Ctor = SR();
  if (!shared || shared.ctor !== Ctor) shared = { ctor: Ctor, r: new Ctor() };
  return shared.r;
}

const SILENCE_MS = 8000; // no result at all for this long: stop instead of staying red

export function listen({ lang, onInterim, onFinal, onEnd, onError, silenceMs = SILENCE_MS }) {
  // Report a failed start only after the caller has the returned session.
  const failLater = () => {
    queueMicrotask(() => { onError?.('start-failed'); onEnd?.(); });
    return { stop() {} };
  };
  let r;
  try {
    r = recognition();
  } catch {
    shared = null;
    return failLater();
  }
  r.lang = lang;
  r.continuous = false;
  r.interimResults = true;
  r.maxAlternatives = 1;

  let finalText = '';
  let lastInterim = '';
  let delivered = false; // final text or error already passed on
  const heard = () => (finalText || lastInterim).trim();

  let silence = setTimeout(() => { try { r.stop(); } catch { /* already stopped */ } }, silenceMs);
  const quiet = () => { clearTimeout(silence); silence = null; };

  r.onresult = (e) => {
    quiet();
    let interim = '';
    finalText = '';
    for (let i = 0; i < e.results.length; i++) {
      const t = e.results[i][0].transcript;
      if (e.results[i].isFinal) finalText += t; else interim += t;
    }
    lastInterim = (finalText + ' ' + interim).trim();
    onInterim?.(lastInterim);
  };
  r.onerror = (e) => {
    quiet();
    if (delivered) return;
    delivered = true;
    // Safari may report an error after it already heard words: keep them.
    if (heard()) onFinal?.(heard());
    else onError?.(e.error || 'unknown');
  };
  r.onend = () => {
    quiet();
    // Safari sometimes ends without marking a result final: use what was heard.
    if (!delivered) { delivered = true; onFinal?.(heard()); }
    onEnd?.();
  };

  try {
    r.start();
  } catch {
    // Still busy from before (or broken): throw it away so the next tap starts fresh.
    quiet();
    try { r.abort?.(); } catch { /* ignore */ }
    shared = null;
    return failLater();
  }
  return { stop: () => { quiet(); try { r.stop(); } catch { /* already stopped */ } } };
}
