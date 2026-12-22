// Opmaakhulpjes voor de HTML van de configurator (zuiver, geen DOM). Decimaalteken volgt de taal (taal.js).
import { dec } from '../language.js';
export { money as kr } from '../currency.js';
export { t, dec } from '../language.js';

/** HTML-escape. @param {any} s */
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/** Millimeters als meters ("2,4 m"). @param {number} mm */
export const m = (mm) => `${dec(mm / 1000)} m`;
/** Eerste deel van een naam, tot de eerste komma of het eerste haakje. @param {string} s */
export const short = (s) => String(s).split(/[,(]/)[0].trim();
/** "45x95" → "45 × 95". @param {string} d */
export const section = (d) => d.replace('x', ' × ');
