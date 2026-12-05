// Entry point: load the teacher screen, then the modules that plug into it.
import { rerender } from './app.js';
import './picker.js';
import './quick-ui.js';
import './show.js';

rerender();
