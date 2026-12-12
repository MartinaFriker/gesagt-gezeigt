// Largest square card size so that n cards (with a label below each) fit in w x h.
// labelRatio adds a label whose height is a share of the card size.
// Cards smaller than `min` would be unreadable: then only the width counts and the container scrolls.
export function fitGrid(n, w, h, { gap = 12, label = 0, labelRatio = 0, max = Infinity, min = 0 } = {}) {
  if (n <= 0) return { cols: 0, size: 0 };
  let best = { cols: 1, size: 0 };
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const byWidth = (w - (cols - 1) * gap) / cols;
    const byHeight = ((h - (rows - 1) * gap) / rows - label) / (1 + labelRatio);
    const size = Math.floor(Math.min(byWidth, byHeight, max));
    if (size > best.size) best = { cols, size };
  }
  if (best.size < min) {
    const cols = Math.min(n, Math.max(1, Math.floor((w + gap) / (min + gap))));
    return { cols, size: Math.floor(Math.max(0, Math.min((w - (cols - 1) * gap) / cols, min))) };
  }
  return { cols: best.cols, size: Math.max(0, best.size) };
}

// Plans: largest square card so that `unitsW` cards (plus fixed gaps) fit across and `rows` rows
// fit down. Never wider than the container; if it is too low, MIN_CARD is used and it scrolls.
export const MIN_CARD = 64;
export function cardSize(w, h, { unitsW, gapsW, rows, gap, label, labelRatio, max, extra = 0 }) {
  const byW = (w - gapsW) / (unitsW + extra);
  const byH = (h - gap * (rows - 1) - rows * label) / (rows * (1 + labelRatio) + extra);
  return Math.max(0, Math.floor(Math.min(byW, Math.max(byH, MIN_CARD), max)));
}
