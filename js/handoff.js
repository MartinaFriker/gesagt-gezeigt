// Safari on iPhone and iPad recognises speech only once per page load (tested on iOS 18.7:
// a second recognition starts the microphone but never returns text; a page reload fixes it,
// and the reloaded page may start listening without a new tap). So before a second recording
// the app saves what is on screen, reloads, restores it and starts listening.

const KEY = 'gg.handoff';

export function needsFreshPage(nav, recordingsThisPage) {
  if (recordingsThisPage < 1) return false;
  const ua = nav?.userAgent ?? '';
  const iOS = /iP(hone|ad|od)/.test(ua) || (/Macintosh/.test(ua) && (nav?.maxTouchPoints ?? 0) > 1);
  return iOS;
}

export function saveHandoff(storage, state, { listen = false } = {}) {
  const { text, items, offline, fromQuick, mode, plan } = state;
  storage.setItem(KEY, JSON.stringify({ state: { text, items, offline, fromQuick, mode, plan }, listen }));
}

export function takeHandoff(storage) {
  const raw = storage.getItem(KEY);
  if (raw === null) return null;
  storage.removeItem(KEY);
  try {
    const data = JSON.parse(raw);
    return data?.state ? { state: data.state, listen: Boolean(data.listen) } : null;
  } catch {
    return null;
  }
}
