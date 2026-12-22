// Shared SVG blocks for the working drawings (A3) and the manual (A4): escaping, numbers, text, lines, pages with numbering,
// the layout grid per format and the output options (currency, date, idPrefix). All sizes in mm on paper. Texts are
// translated here (language.js): text() and wrapText() call t(), so drawings and manual follow the language of the UI.
import { currentCurrency } from '../currency.js';
import { dec, once, mark } from '../language.js';

export const FONT = "font-family='Helvetica, Arial, sans-serif'";

/** Makes text safe for SVG/XML. @param {unknown} s */
export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** Number for an SVG attribute: rounded to 0.01 mm. @param {number} x */
export const f = (x) => (Math.round(x * 100) / 100).toString();
/** Number with the decimal sign of the language. @param {number|string} x */
export const nl = dec;
/** @param {number} x */
export const rnd = (x) => Math.round(x);

/**
 * Text element. Drawing and manual pass their own default `size`.
 * @param {number} x @param {number} y @param {unknown} s
 * @param {{ size?: number, anchor?: string, weight?: string, rot?: number, fill?: string }} [o]
 */
export function text(x, y, s, { size = 3, anchor = 'start', weight = 'normal', rot = 0, fill = '#111' } = {}) {
  const tr = rot ? ` transform='rotate(${rot} ${f(x)} ${f(y)})'` : '';
  return `<text x='${f(x)}' y='${f(y)}' font-size='${size}' text-anchor='${anchor}' font-weight='${weight}' fill='${fill}' ${FONT}${tr}>${esc(once(s))}</text>`;
}

/** Line; black without `stroke=` in `extra`. */
export const strokeLine = (x1, y1, x2, y2, sw = 0.25, extra = '') => `<line x1='${f(x1)}' y1='${f(y1)}' x2='${f(x2)}' y2='${f(y2)}'${extra.includes('stroke=') ? '' : " stroke='#111'"} stroke-width='${sw}' ${extra}/>`;
/** Rectangle; by default a thin black outline without fill. */
export const rectangle = (x, y, w, h, extra = "fill='none' stroke='#111' stroke-width='0.3'") => `<rect x='${f(x)}' y='${f(y)}' width='${f(w)}' height='${f(h)}' ${extra}/>`;

/** Translates a text (not with `rough`) and wraps it at `n` characters per line; next lines are indented. @param {string} s @param {number} n */
export function wrapText(s, n, { rough = false } = {}) {
  const words = (rough ? String(s) : once(s)).split(' '); const lines = []; let r = '';
  for (const w of words) { if ((r + ' ' + w).length > n) { lines.push(r); r = '   ' + w; } else r = r ? r + ' ' + w : w; }
  if (r) lines.push(r);
  return mark(lines);
}

// ---------- layout grid ----------

/**
 * A3 landscape (working drawings): 10 mm frame, title block bottom right, drawing area with three views (front/side above the
 * centre line `ymid`, top below it) and the isometric view bottom right up to `isoY1`.
 */
export const A3 = Object.freeze({
  W: 420, H: 297, casing: 10,
  titleBlock: Object.freeze({ x: 256, y: 238, w: 148, h: 46 }),
  field: Object.freeze({ x0: 18, x1: 404, y0: 16, ymid: 152, y1: 283, gapX: 6, isoY1: 236 }),
  dimSpace: 24,          // space around a view for the dimension lines
});

/** A4 portrait (manual): four steps per page in a 2 × 2 grid, page number bottom right. */
export const A4 = Object.freeze({
  W: 210, H: 297,
  numberOf: Object.freeze({ x: 200, y: 289 }),
  cells: Object.freeze([[10, 12], [107, 12], [10, 152], [107, 152]]),
  cell: Object.freeze({ w: 93, h: 136 }),
});

// ---------- pages and numbering ----------

/** Placeholder for the total number of pages, filled in by `asPages`. */
export const TOTAL = '{T}';

/** @param {{ W: number, H: number }} format @param {string} inner */
export const svgPage = (format, inner) => `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${format.W} ${format.H}' width='${format.W}mm' height='${format.H}mm'>${inner}</svg>`;

/**
 * Makes complete SVGs from the content per page. `head(nr, total)` goes before the content (e.g. page number); with
 * `fillTotalIn` every `TOTAL` in the content becomes the number of pages.
 * @param {string[]} pages @param {{ W: number, H: number }} format
 * @param {{ head?: (nr: number, total: number) => string, fillTotalIn?: boolean }} [o]
 */
export function asPages(pages, format, { head, fillTotalIn = false } = {}) {
  const T = pages.length;
  return pages.map((inner, i) => svgPage(format, (head ? head(i + 1, T) : '') + (fillTotalIn ? inner.replaceAll(TOTAL, String(T)) : inner)));
}

// ---------- output options ----------

/**
 * @typedef {object} OutputOptions
 * @property {{ currency: string, rate: number }} [currency]  amounts: 'SEK' or 'EUR' with rate (default: the choice in the configurator)
 * @property {string} [date]     date in the title block, YYYY-MM-DD (default: today)
 * @property {string} [idPrefix]  prefix of the ids in the SVG (clip paths); choose one per document when a page holds more
 * manuals (default 'dc')
 * @property {boolean} [pick]     give every face `data-part` (index in everyShapes), so a click on the sheet finds the part
 */

/**
 * Fills in missing options with the choices of the app. With all three given the output is reproducible: drawings and manual
 * use no `new Date()`, global currency or running counter.
 * @param {OutputOptions} [o] @returns {Required<OutputOptions>}
 */
export function outputOptions(o = {}) {
  return {
    currency: o.currency ?? currentCurrency(),
    date: o.date ?? new Date().toISOString().slice(0, 10),
    idPrefix: o.idPrefix ?? 'dc',
    pick: o.pick ?? false,
  };
}

/** Counter for ids within one document: `${prefix}1`, `${prefix}2`, … @param {string} prefix */
export function idCounter(prefix) {
  let n = 0;
  return () => `${prefix}${++n}`;
}
