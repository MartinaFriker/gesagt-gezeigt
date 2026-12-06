// Entry point: load the teacher screen, then the modules that plug into it.
import { rerender, resumeAfterReload } from './app.js';
import './picker.js';
import './quick-ui.js';
import './show.js';
import './settings.js';

rerender();
resumeAfterReload();

// Ask the browser to keep learned words, photos and quick sentences (Safari may clear
// storage of sites not visited for 7 days unless the app is on the home screen).
navigator.storage?.persist?.().catch(() => {});

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch((err) => console.warn('Service worker', err));
}
