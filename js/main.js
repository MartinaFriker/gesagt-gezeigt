// Entry point: load the teacher screen, then the modules that plug into it.
import { rerender } from './app.js';
import './picker.js';
import './quick-ui.js';
import './show.js';
import './settings.js';

rerender();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch((err) => console.warn('Service worker', err));
}
