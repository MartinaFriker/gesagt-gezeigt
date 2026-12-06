// Thin wrapper around the browser's speech recognition.
const SR = () => globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;

export const isSpeechSupported = () => Boolean(SR());

export function listen({ lang, onInterim, onFinal, onEnd, onError }) {
  // Report a failed start only after the caller has the returned session.
  const failLater = () => {
    queueMicrotask(() => { onError?.('start-failed'); onEnd?.(); });
    return { stop() {} };
  };
  let r;
  try {
    r = new (SR())();
  } catch {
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

  r.onresult = (e) => {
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
    if (delivered) return;
    delivered = true;
    // Safari may report an error after it already heard words: keep them.
    if (heard()) onFinal?.(heard());
    else onError?.(e.error || 'unknown');
  };
  r.onend = () => {
    // Safari sometimes ends without marking a result final: use what was heard.
    if (!delivered) { delivered = true; onFinal?.(heard()); }
    onEnd?.();
  };

  try {
    r.start();
  } catch {
    return failLater();
  }
  return { stop: () => { try { r.stop(); } catch { /* already stopped */ } } };
}
