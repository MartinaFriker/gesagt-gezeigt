// Thin wrapper around the browser's speech recognition.
const SR = () => globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;

export const isSpeechSupported = () => Boolean(SR());

export function listen({ lang, onInterim, onFinal, onEnd, onError }) {
  const Recognition = SR();
  const r = new Recognition();
  r.lang = lang;
  r.continuous = false;
  r.interimResults = true;
  r.maxAlternatives = 1;

  let finalText = '';
  let lastInterim = '';
  let failed = false;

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
  r.onerror = (e) => { failed = true; onError?.(e.error || 'unknown'); };
  r.onend = () => {
    // Safari sometimes ends without marking a result final: use what was heard.
    const text = (finalText || lastInterim).trim();
    if (!failed) onFinal?.(text);
    onEnd?.();
  };

  try {
    r.start();
  } catch (err) {
    failed = true;
    onError?.('start-failed');
    onEnd?.();
  }
  return { stop: () => { try { r.stop(); } catch { /* already stopped */ } } };
}
