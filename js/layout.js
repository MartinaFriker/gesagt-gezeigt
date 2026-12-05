// Largest square card size so that n cards (with a label below each) fit in w x h.
// labelRatio adds a label whose height is a share of the card size.
export function fitGrid(n, w, h, { gap = 12, label = 0, labelRatio = 0, max = Infinity } = {}) {
  if (n <= 0) return { cols: 0, size: 0 };
  let best = { cols: 1, size: 0 };
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const byWidth = (w - (cols - 1) * gap) / cols;
    const byHeight = ((h - (rows - 1) * gap) / rows - label) / (1 + labelRatio);
    const size = Math.floor(Math.min(byWidth, byHeight, max));
    if (size > best.size) best = { cols, size };
  }
  return { cols: best.cols, size: Math.max(0, best.size) };
}
