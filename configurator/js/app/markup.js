// Helpers for the HTML of the configurator (pure, no DOM). The decimal sign follows the language (language.js).
import { dec } from '../language.js';
export { money as kr } from '../currency.js';
export { t, dec } from '../language.js';

/** HTML-escape. @param {any} s */
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/** Millimetres as metres ("2.4 m"). @param {number} mm */
export const m = (mm) => `${dec(mm / 1000)} m`;
/** First part of a name, up to the first comma or parenthesis. @param {string} s */
export const short = (s) => String(s).split(/[,(]/)[0].trim();
/** "45x95" → "45 × 95". @param {string} d */
export const section = (d) => d.replaceAll('x', ' × ');
