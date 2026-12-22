// The Wayfinder on the homepage (M4, decision 016). Loaded last and deferred; what it says and the
// matcher are fetched only when needed. Motion states stay in public/js/wayfinder.js.
import { setup as companion } from './companion.ts';
import { setup as panel } from './panel.ts';

panel();
companion();
