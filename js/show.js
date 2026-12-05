// Child view: only the checked pictures, as large as the screen allows.
import { getState, buildCard, layoutCards } from './app.js';

const view = document.createElement('section');
view.className = 'show';
view.hidden = true;
view.setAttribute('aria-label', 'Bilder für das Kind');
view.innerHTML = `
  <button class="show-back" type="button" aria-label="Zurück">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.4 5.4 14 4l-8 8 8 8 1.4-1.4L8.8 12z"/></svg>
  </button>
  <div class="show-row"></div>`;
document.body.append(view);
const row = view.querySelector('.show-row');
const LABEL_RATIO = 0.22;

function render() {
  row.replaceChildren(...getState().items.map((item) => {
    // No «?» for the child: a word without picture is shown as plain text.
    const card = buildCard(item.source === 'none' ? { ...item, source: 'text' } : item);
    card.classList.add('static');
    return card;
  }));
  layoutCards(row, row.children.length, { labelRatio: LABEL_RATIO });
}

export function openShow() {
  if (!getState().items.length) return;
  document.getElementById('teacher').hidden = true;
  view.hidden = false;
  render();
  document.documentElement.requestFullscreen?.().catch(() => {});
}

export function closeShow() {
  view.hidden = true;
  document.getElementById('teacher').hidden = false;
  if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
}

new ResizeObserver(() => { if (!view.hidden) layoutCards(row, row.children.length, { labelRatio: LABEL_RATIO }); }).observe(row);
document.getElementById('show').addEventListener('click', openShow);
view.querySelector('.show-back').addEventListener('click', closeShow);
