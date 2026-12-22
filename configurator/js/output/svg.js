// Gedeelde SVG-bouwstenen voor de werktekeningen (A3) en de handleiding (A4): escapen, getallen, tekst, lijnen,
// bladen met paginanummering, het layoutraster per formaat en de uitvoeropties (valuta, datum, idPrefix).
// Alle maten in mm op het papier. Teksten worden hier vertaald (taal.js): tekst() en ombreek() roepen t() aan, zodat
// werktekening en handleiding de taal van de UI volgen; in het Nederlands verandert er niets.
import { currentCurrency } from '../currency.js';
import { dec, once, mark } from '../language.js';

export const FONT = "font-family='Helvetica, Arial, sans-serif'";

/** Tekst veilig in SVG/XML zetten. @param {unknown} s */
export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** Getal voor een SVG-attribuut: afgerond op 0,01 mm. @param {number} x */
export const f = (x) => (Math.round(x * 100) / 100).toString();
/** Getal met het decimaalteken van de taal (komma in het Nederlands en Zweeds). @param {number|string} x */
export const nl = dec;
/** @param {number} x */
export const rnd = (x) => Math.round(x);

/**
 * Tekstelement. `size` heeft geen eigen standaard per blad: tekening en handleiding geven hun eigen standaard mee.
 * @param {number} x @param {number} y @param {unknown} s
 * @param {{ size?: number, anchor?: string, weight?: string, rot?: number, fill?: string }} [o]
 */
export function text(x, y, s, { size = 3, anchor = 'start', weight = 'normal', rot = 0, fill = '#111' } = {}) {
  const tr = rot ? ` transform='rotate(${rot} ${f(x)} ${f(y)})'` : '';
  return `<text x='${f(x)}' y='${f(y)}' font-size='${size}' text-anchor='${anchor}' font-weight='${weight}' fill='${fill}' ${FONT}${tr}>${esc(once(s))}</text>`;
}

/** Lijn; zonder `stroke=` in `extra` zwart. */
export const strokeLine = (x1, y1, x2, y2, sw = 0.25, extra = '') => `<line x1='${f(x1)}' y1='${f(y1)}' x2='${f(x2)}' y2='${f(y2)}'${extra.includes('stroke=') ? '' : " stroke='#111'"} stroke-width='${sw}' ${extra}/>`;
/** Rechthoek; standaard een dunne zwarte omtrek zonder vulling. */
export const rectangle = (x, y, w, h, extra = "fill='none' stroke='#111' stroke-width='0.3'") => `<rect x='${f(x)}' y='${f(y)}' width='${f(w)}' height='${f(h)}' ${extra}/>`;

/** Vertaalt een tekst (niet met `ruw`) en breekt hem af op `n` tekens per regel; vervolgregels springen in. @param {string} s @param {number} n */
export function wrapText(s, n, { rough = false } = {}) {
  const words = (rough ? String(s) : once(s)).split(' '); const lines = []; let r = '';
  for (const w of words) { if ((r + ' ' + w).length > n) { lines.push(r); r = '   ' + w; } else r = r ? r + ' ' + w : w; }
  if (r) lines.push(r);
  return mark(lines);
}

// ---------- layoutraster ----------

/**
 * A3 liggend (werktekeningen): kader 10 mm, titelblok rechtsonder, tekenveld met drie aanzichten
 * (voor/zij boven de middellijn `ymid`, boven eronder) en de isometrie rechtsonder tot `isoY1`.
 */
export const A3 = Object.freeze({
  W: 420, H: 297, casing: 10,
  titleBlock: Object.freeze({ x: 256, y: 238, w: 148, h: 46 }),
  field: Object.freeze({ x0: 18, x1: 404, y0: 16, ymid: 152, y1: 283, gapX: 6, isoY1: 236 }),
  dimSpace: 24,          // ruimte rond een aanzicht voor de maatlijnen
});

/** A4 staand (handleiding): vier stappen per blad in een raster van 2 × 2, paginanummer rechtsonder. */
export const A4 = Object.freeze({
  W: 210, H: 297,
  numberOf: Object.freeze({ x: 200, y: 289 }),
  cells: Object.freeze([[10, 12], [107, 12], [10, 152], [107, 152]]),
  cell: Object.freeze({ w: 93, h: 136 }),
});

// ---------- bladen en paginanummering ----------

/** Plaatshouder voor het totaal aantal bladen, ingevuld door `alsBladen`. */
export const TOTAL = '{T}';

/** @param {{ W: number, H: number }} format @param {string} inner */
export const svgPage = (format, inner) => `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${format.W} ${format.H}' width='${format.W}mm' height='${format.H}mm'>${inner}</svg>`;

/**
 * Maakt van de inhoud per blad complete SVG's. `kop(nr, totaal)` komt vóór de inhoud (bv. paginanummer);
 * met `vulTotaalIn` wordt elke `TOTAAL` in de inhoud vervangen door het aantal bladen.
 * @param {string[]} pages @param {{ W: number, H: number }} format
 * @param {{ head?: (nr: number, total: number) => string, fillTotalIn?: boolean }} [o]
 */
export function asPages(pages, format, { head, fillTotalIn = false } = {}) {
  const T = pages.length;
  return pages.map((inner, i) => svgPage(format, (head ? head(i + 1, T) : '') + (fillTotalIn ? inner.replaceAll(TOTAL, String(T)) : inner)));
}

// ---------- uitvoeropties ----------

/**
 * @typedef {object} OutputOptions
 * @property {{ currency: string, rate: number }} [currency]  bedragen: 'SEK' of 'EUR' met koers (standaard: de keuze in de configurator)
 * @property {string} [date]     datum in het titelblok, JJJJ-MM-DD (standaard: vandaag)
 * @property {string} [idPrefix]  voorvoegsel van de id's in de SVG (clip-paden); kies per document een eigen
 *                                voorvoegsel als er meer handleidingen in één pagina staan (standaard 'dc')
 */

/**
 * Vult ontbrekende opties aan met wat de app altijd deed. Met alle drie opgegeven is de uitvoer reproduceerbaar:
 * binnen tekening en handleiding staat geen `new Date()`, globale valuta of doorlopende teller meer.
 * @param {OutputOptions} [o] @returns {Required<OutputOptions>}
 */
export function outputOptions(o = {}) {
  return {
    currency: o.currency ?? currentCurrency(),
    date: o.date ?? new Date().toISOString().slice(0, 10),
    idPrefix: o.idPrefix ?? 'dc',
  };
}

/** Teller voor id's binnen één document: `${prefix}1`, `${prefix}2`, … @param {string} prefix */
export function idCounter(prefix) {
  let n = 0;
  return () => `${prefix}${++n}`;
}
