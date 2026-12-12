// Draws a plan (Zuerst – dann, Ablaufplan, Alternativplan) into a container.
// Used by the teacher screen (small labels, tappable fields) and the child view (big).
import { fitGrid } from './layout.js';

const SVG = 'http://www.w3.org/2000/svg';
const ARROW_RATIO = 0.42; // arrow column width relative to a card
const FORK_RATIO = 0.6; // Alternativplan: wider, so the diagonal arrows are not too steep
const SMILEY_RATIO = 0.34;
const SMILEY_OUT = SMILEY_RATIO * 0.3; // part of the smiley that sticks out of its card
const TICK_RATIO = 0.3; // Ablaufplan: tick circle left of each picture
const TICK_GAP = 0.06;
const STEP_CELL = 1 + TICK_RATIO + TICK_GAP;
let hatchId = 0;

// Round tick button: a light hatched check when open, a green circle with a white check when done.
function tickButton(done, onToggle) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'tick' + (done ? ' done' : '');
  b.setAttribute('aria-pressed', String(Boolean(done)));
  b.setAttribute('aria-label', done ? 'Erledigt – antippen zum Zurücknehmen' : 'Abhaken');
  const id = 'hatch' + (++hatchId);
  b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">
    <defs><pattern id="${id}" width="1.6" height="1.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="1.6" height="1.6" fill="#E6E9ED"/>
      <line x1="0" y1="0" x2="0" y2="1.6" stroke="#8C96A3" stroke-width=".8"/></pattern></defs>
    <circle cx="12" cy="12" r="10.5"/>
    <path d="M6.6 12.4l3.6 3.6 7.2-7.6" style="stroke:${done ? '#fff' : `url(#${id})`}"/></svg>`;
  if (onToggle) b.addEventListener('click', (e) => { e.stopPropagation(); onToggle(); });
  else b.disabled = true;
  return b;
}

const FACE = {
  sad: 'M8 16.5c1-1.4 2.4-2.1 4-2.1s3 .7 4 2.1',
  happy: 'M7.8 14.2c1 1.8 2.4 2.7 4.2 2.7s3.2-.9 4.2-2.7',
};

function smiley(kind) {
  const s = document.createElementNS(SVG, 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('class', `smiley ${kind}`);
  s.setAttribute('aria-label', kind === 'sad' ? 'trauriges Gesicht' : 'lachendes Gesicht');
  s.innerHTML = `<circle cx="12" cy="12" r="11"/><circle class="eye" cx="8.6" cy="9.5" r="1.3"/>
    <circle class="eye" cx="15.4" cy="9.5" r="1.3"/><path class="mouth" d="${FACE[kind]}"/>`;
  return s;
}

function arrowRight() {
  const s = document.createElementNS(SVG, 'svg');
  s.setAttribute('viewBox', '0 0 40 24');
  s.setAttribute('class', 'plan-arrow');
  s.setAttribute('aria-hidden', 'true');
  s.innerHTML = '<path d="M2 12h28M22 3l10 9-10 9"/>';
  return s;
}

// Two straight diagonal arrows from the situation to the red row (up) and the green row (down).
// The paths are drawn in real pixels once the grid is laid out, so the arrow heads keep their shape.
function forkArrows() {
  const s = document.createElementNS(SVG, 'svg');
  s.setAttribute('class', 'plan-fork');
  s.setAttribute('aria-hidden', 'true');
  return s;
}

function arrowPath(x0, y0, x1, y1, head) {
  const a = Math.atan2(y1 - y0, x1 - x0);
  const side = (d) => `${x1 - head * Math.cos(a + d)} ${y1 - head * Math.sin(a + d)}`;
  return `M${x0} ${y0}L${x1} ${y1}M${side(0.5)}L${x1} ${y1}L${side(-0.5)}`;
}

function drawFork(svg, gap) {
  const { width: w, height: h } = svg.getBoundingClientRect();
  if (!w || !h) return;
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  const rowH = (h - gap) / 2;
  const pad = Math.max(4, w * 0.08);
  const head = Math.min(w * 0.3, 22);
  const mid = h / 2;
  const spread = Math.min(rowH * 0.12, 14); // the two arrows start a little apart
  svg.innerHTML = `<path d="${arrowPath(pad, mid - spread, w - pad, rowH / 2, head)}"/>
    <path d="${arrowPath(pad, mid + spread, w - pad, h - rowH / 2, head)}"/>`;
}

export function fieldCard(field, { color = '', onTap = null, smile = null, renderImage } = {}) {
  const card = document.createElement('div');
  card.className = `card field ${color}`.trim();
  const pic = document.createElement('div');
  pic.className = 'pic';
  const word = document.createElement('div');
  word.className = 'word';
  word.textContent = field.text;
  if (field.picto) {
    const img = document.createElement('img');
    renderImage(img, field.picto);
    pic.append(img);
  } else if (!field.text) {
    card.classList.add('empty');
    pic.textContent = '?';
  }
  card.append(pic, word);
  if (field.done) card.classList.add('done');
  if (smile) card.append(smiley(smile));
  if (onTap) {
    card.setAttribute('role', 'button');
    card.tabIndex = 0;
    card.setAttribute('aria-label', `${field.text || 'Leeres Feld'} – antippen`);
    card.addEventListener('click', onTap);
  }
  return card;
}

// Largest square card so that `unitsW` cards (plus fixed gaps) fit across and `rows` rows fit down.
function cardSize(w, h, { unitsW, gapsW, rows, gap, label, labelRatio, max, extra = 0 }) {
  const byW = (w - gapsW) / (unitsW + extra);
  const byH = (h - gap * (rows - 1) - rows * label) / (rows * (1 + labelRatio) + extra);
  return Math.max(40, Math.floor(Math.min(byW, byH, max)));
}

/**
 * @param {HTMLElement} container
 * @param {object} plan
 * @param {{ renderImage: (img, picto) => void, big?: boolean, onFieldTap?: (ref) => void,
 *          onAdd?: () => void, onToggle?: (ref) => void, hideEmpty?: boolean }} opts
 *   ref = { slot: 'first'|'then'|'steps'|'situation'|'red'|'green', index?: number }
 */
export function renderPlan(container, plan, { renderImage, big = false, onFieldTap = null, onAdd = null,
  onToggle = null, hideEmpty = false } = {}) {
  const style = getComputedStyle(container);
  const gap = parseFloat(style.getPropertyValue('--gap')) || 12;
  const W = container.clientWidth;
  const H = container.clientHeight;
  const label = big ? 0 : 48;
  const labelRatio = big ? 0.3 : 0;
  const max = big ? 520 : 300;
  const tap = (ref) => (onFieldTap ? () => onFieldTap(ref) : null);
  const box = document.createElement('div');
  box.className = `plan plan-${plan.kind}`;
  const cards = [];
  const card = (field, ref, opts = {}) => {
    const c = fieldCard(field, { ...opts, onTap: tap(ref), renderImage });
    if (hideEmpty && !field.text && !field.picto) c.classList.add('invisible');
    cards.push(c);
    return c;
  };

  let size;
  if (plan.kind === 'firstthen') {
    // A «zuerst» and a «dann» box sits above the two pictures (always lower case).
    const head = big ? 0 : 40;
    const headRatio = big ? 0.2 : 0;
    size = cardSize(W, H - gap, { unitsW: 2 + ARROW_RATIO, gapsW: 2 * gap, rows: 1, gap,
      label: label + head, labelRatio: labelRatio + headRatio, max });
    const heading = (text, column) => {
      const h = document.createElement('div');
      h.className = 'plan-head';
      h.textContent = text;
      h.style.gridArea = `1 / ${column}`;
      h.style.height = (big ? Math.floor(size * headRatio) : head) + 'px';
      h.style.fontSize = (big ? Math.floor(size * headRatio * 0.55) : 20) + 'px';
      return h;
    };
    const first = card(plan.first, { slot: 'first' });
    const arrow = arrowRight();
    const then = card(plan.then, { slot: 'then' });
    first.style.gridArea = '2 / 1';
    arrow.style.gridArea = '2 / 2';
    then.style.gridArea = '2 / 3';
    box.append(heading('zuerst', 1), heading('dann', 3), first, arrow, then);
    box.style.gridTemplateColumns = `${size}px ${Math.round(size * ARROW_RATIO)}px ${size}px`;
  } else if (plan.kind === 'steps') {
    const steps = plan.steps.length ? plan.steps : [{ text: '', picto: null, alternatives: [] }];
    const n = steps.length + (onAdd ? 1 : 0);
    // Each cell is a tick circle plus the picture, so the grid is computed on a narrower width.
    const grid = fitGrid(n, W / STEP_CELL, H, { gap: gap / STEP_CELL, label, labelRatio, max });
    size = grid.size;
    const tick = Math.round(size * TICK_RATIO);
    const cell = (inner, field, ref) => {
      const c = document.createElement('div');
      c.className = 'step';
      c.style.gap = Math.round(size * TICK_GAP) + 'px';
      const t = field ? tickButton(field.done, onToggle ? () => onToggle(ref) : null) : document.createElement('span');
      t.style.width = t.style.height = tick + 'px';
      if (!field || (!field.text && !field.picto)) t.style.visibility = 'hidden';
      c.append(t, inner);
      return c;
    };
    steps.forEach((f, index) => {
      const ref = { slot: 'steps', index };
      box.append(cell(card(f, ref), f, ref));
    });
    if (onAdd) {
      const add = document.createElement('div');
      add.className = 'card add';
      add.setAttribute('role', 'button');
      add.setAttribute('aria-label', 'Schritt hinzufügen');
      add.innerHTML = '<div class="pic">+</div><div class="word"></div>';
      add.addEventListener('click', onAdd);
      cards.push(add);
      box.append(cell(add, null));
    }
    box.style.gridTemplateColumns = `repeat(${grid.cols}, ${Math.floor(size * STEP_CELL)}px)`;
  } else {
    const red = plan.red.length ? plan.red : [{ text: '', picto: null, alternatives: [] }];
    const green = plan.green.length ? plan.green : [{ text: '', picto: null, alternatives: [] }];
    const k = Math.max(red.length, green.length);
    size = cardSize(W, H, { unitsW: 1 + FORK_RATIO + k, gapsW: (k + 1) * gap, rows: 2, gap, label, labelRatio, max, extra: SMILEY_OUT });
    box.style.padding = `${Math.ceil(size * SMILEY_OUT)}px ${Math.ceil(size * SMILEY_OUT)}px 0 0`;
    box.style.gridTemplateColumns = `${size}px ${Math.round(size * FORK_RATIO)}px repeat(${k}, ${size}px)`;
    const situation = card(plan.situation, { slot: 'situation' }, { color: 'situation' });
    situation.style.gridArea = '1 / 1 / 3 / 2';
    const fork = forkArrows();
    fork.style.gridArea = '1 / 2 / 3 / 3';
    box.append(situation, fork);
    red.forEach((f, index) => {
      const c = card(f, { slot: 'red', index }, { color: 'red', smile: index === red.length - 1 ? 'sad' : null });
      c.style.gridArea = `1 / ${index + 3}`;
      box.append(c);
    });
    green.forEach((f, index) => {
      const c = card(f, { slot: 'green', index }, { color: 'green', smile: index === green.length - 1 ? 'happy' : null });
      c.style.gridArea = `2 / ${index + 3}`;
      box.append(c);
    });
  }

  const labelPx = big ? Math.floor(size * labelRatio) : label;
  box.style.setProperty('--size', size + 'px');
  box.style.setProperty('--label', labelPx + 'px');
  box.style.setProperty('--smiley', Math.round(size * SMILEY_RATIO) + 'px');
  box.style.gap = gap + 'px';
  for (const c of cards) c.style.width = size + 'px';
  container.style.gridTemplateColumns = ''; // left over from the picture row
  container.replaceChildren(box);
  const fork = box.querySelector('.plan-fork');
  if (fork) drawFork(fork, gap);
}
