// Reads the text of a receipt from a DIY store (Dutch or Swedish; scanned, or pasted from an e-receipt) into articles for the
// stock. Pure: no DOM, nothing is stored. What is not certain is marked so, with the reason; the person decides (receiptDialog.js).
//
// The prices and the quantity come off every line, and a quantity on a line of its own is joined to its article
// (receiptLines.js); here the rest is recognised as timber, sheet, screws, hardware or finish. The items are those of items.js.
import { currentCurrency, DEFAULT_VALUE_RATE } from '../../currency.js';
import { articlesOf, cents, num, plain, withoutNumbers } from './receiptLines.js';
import { matchHardware } from './receiptMatch.js';
import { BOLT, FINISHES, HARDWARE, MATERIALS, NUT, SCREWS, SHEETS, TIMBER, WASHER } from './receiptWords.js';

/**
 * @typedef {import('./items.js').Item} Item
 * @typedef {'length' | 'size' | 'group' | 'count' | 'price' | 'read' | 'noprice' | 'match' | 'unknown'} Why why a line is not sure
 * @typedef {{ raw: string, items: Item[], sure: boolean, candidates: Item[], why: Why[] }} Line items is empty when nothing was recognised
 * @typedef {import('./receiptLines.js').Article} Article
 * @typedef {{ items: Item[], candidates: Item[], why: Why[] }} Found
 */

const N = '(\\d{1,4}(?:[.,]\\d{1,2})?)\\s?(mm|cm|m)?';
const DIMENSIONS = new RegExp(`(?<![\\d.,a-z])${N}\\s?x\\s?${N}(?:\\s?x\\s?${N})?(?![\\d])`);
const LENGTH = [
  /\bl(?:angd|engte|ength)?\s?[=:.]?\s?(\d{1,4}(?:[.,]\d{1,2})?)\s?(mm|cm|m|meter|mtr)?\b/,
  /(?<![\d.,x])(\d{1,4}(?:[.,]\d{1,2})?)\s?(mm|cm|m|meter|mtr)\b(?!\s?x)/,
  /(?<![\d.,x])([1-6][.,]\d{1,2}|\d{3,4})(?![\d.,x]|\s?(?:st|x))/,
];

/** @param {string} v @param {string | undefined} unit @returns {number} mm; without a unit 2.4 and 4,8 are metres, 240 is in cm */
function lengthMm(v, unit) {
  const x = num(v);
  return Math.round(x * (unit === 'mm' ? 1 : unit === 'cm' ? 10 : unit ? 1000 : x < 7 ? 1000 : x < 650 ? 10 : 1));
}
/** The size, and the text without it. @param {string} p */
function dimensions(p) {
  const m = p.match(DIMENSIONS);
  return { m, rest: m ? `${p.slice(0, m.index)} ${p.slice(m.index + m[0].length)}` : p };
}
/** @param {string} rest */
function lengthIn(rest) {
  for (const re of LENGTH) { const m = rest.match(re), mm = m ? lengthMm(m[1], m[2]) : 0; if (mm >= 200) return mm; }
  return null;
}
/** A number that is not stated is one. @param {Article} a */
const pieces = (a) => (a.count ?? 1) * a.packs;
/** The name on the receipt, for an article the catalogue does not have. @param {Article} a */
const name = (a) => withoutNumbers(a.body).slice(0, 60);
/** Without the fields that are not known. @param {any} o @returns {Item} */
const clean = (o) => /** @type {any} */ (Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== '')));
/** @param {any} ok @param {Why} reason @returns {Why[]} */
const unless = (ok, reason) => (ok ? [] : Array.of(reason));
const first = (/** @type {[RegExp, string | null][]} */ list, /** @type {string} */ p) => list.find(([re]) => re.test(p));

/** @param {Article} a @param {string} p plain text without quantity and prices @param {any} cat @returns {Found | null} */
function timber(a, p, cat) {
  const word = first(TIMBER, p), { m, rest } = dimensions(p);
  if (!m) return null;
  const inCm = /[.,]/.test(m[1] + m[3]) || (num(m[1]) < 10 && num(m[3]) < 30);   // "4,5x9,5x240cm", "7x7x270"
  const size = [num(m[1]), num(m[3])].map((x) => Math.round(x * (inCm ? 10 : 1))).sort((x, y) => x - y).join('x');
  const groups = Object.keys(cat.timber.groups).filter((g) => !cat.isSteel(g) && cat.item(g, size));
  if (!word && !groups.length) return null;
  /** @type {Why[]} */ const why = [];
  const group = word?.[1] && groups.includes(word[1]) ? word[1] : groups.length === 1 && !word?.[1] ? groups[0] : undefined;
  if (!groups.length) why.push('size'); else if (!group) why.push('group');
  let length = m[5] ? lengthMm(m[5], m[6]) : lengthIn(rest), count = pieces(a);
  /** @type {Partial<Item>[]} */ let cuts = [];
  if (a.metres) {   // sold by the metre: the boards that make this length
    const whole = (/** @type {number} */ l) => { const n = a.metres * 1000 / l; return Math.abs(n - Math.round(n)) < 0.01 && n >= 1; };
    if (!length) {
      cuts = cat.standardLengths.filter(whole).map((/** @type {number} */ l) => ({ length: l, count: Math.round(a.metres * 1000 / l) }));
      length = cuts[0]?.length ?? Math.round(a.metres * 1000); count = cuts[0]?.count ?? 1;
      why.push('length');
    } else if (whole(length)) count = Math.round(a.metres * 1000 / length);
    else why.push('count');
  } else if (!length) why.push('length');
  if (length && !why.includes('length') && (length > 7000 || length < 300 || length % 50)) why.push('length');
  const item = clean({ kind: 'timber', size, group, length, count, price: a.price, unit: 'pcs' });
  return { items: [item], candidates: [...cuts.slice(1).map((c) => ({ ...item, ...c })), ...groups.filter((g) => g !== group).map((g) => ({ ...item, group: g }))], why };
}

/** Thickness, width and length of a sheet: "18x1220x2440", "18mm 122x244", "122x244x1,8 cm". @param {string} p */
function sheetSize(p) {
  const { m, rest } = dimensions(p), given = rest.match(/(?<![\d.,])(\d{1,2}(?:[.,]\d)?)\s?mm\b/);
  let sizes = m ? [1, 3, 5].filter((i) => m[i]).map((i) => ({ x: num(m[i]), u: m[i + 1] })) : [], thick = given ? num(given[1]) : null;
  const said = sizes.find((s) => s.u)?.u;
  if (sizes.length === 3) {
    sizes.sort((x, y) => x.x - y.x);
    thick = sizes[0].x * (said === 'cm' && sizes[0].u !== 'mm' && sizes[0].x < 5 ? 10 : 1);
    sizes = sizes.slice(1);
  }
  const unit = sizes.find((s) => s.u)?.u, most = Math.max(...sizes.map((s) => s.x), 0);
  const f = unit === 'm' || (!unit && most < 7) ? 1000 : unit === 'cm' || (most <= 305 && sizes.length) ? 10 : 1;
  const [width, length] = sizes.map((s) => Math.round(s.x * f)).sort((x, y) => x - y);
  return { thick, width, length };
}

/** @param {Article} a @param {string} p @param {any} cat @returns {Found | null} */
function sheet(a, p, cat) {
  const id = first(SHEETS, p)?.[1];
  if (!id) return null;
  const known = cat.sheet(id).thicknesses;
  let { thick, width, length } = sheetSize(p);
  const t = known.find((/** @type {number} */ k) => thick !== null && Math.abs(k - thick) <= 0.5) ?? thick;
  /** @type {Why[]} */ const why = [];
  if (!known.includes(t)) why.push('size');
  /** @type {Partial<Item>[]} */ let other = [];
  if (!length || width < 150 || length > 6000) {
    const formats = known.includes(t) ? cat.sheetFormats(id, t) : [];
    why.push('length'); [width, length] = formats[0] ?? [];
    other = formats.slice(1).map((/** @type {number[]} */ [w, l]) => ({ width: w, length: l }));
  }
  const item = clean({ kind: 'sheet', id, size: t === null ? undefined : String(t), width, length, count: pieces(a), price: a.price, unit: 'pcs' });
  return { items: [item], candidates: other.map((o) => ({ ...item, ...o })), why };
}

/** Number in the pack times the number of packs: "4x40 200st" and "2 x". @param {Article} a @param {string} rest @param {boolean} [bare] also a number without "st" */
function packed(a, rest, bare = true) {
  const m = rest.match(/(?<![\d.,x])(\d{1,4})\s?-?\s?(?:st|stk|stuks|pack|pcs|p)\b/) ?? (bare && rest.match(/(?<![\d.,x])(\d{2,4})\s*(?:$|\/)/));
  return (m ? Number(m[1]) : 1) * pieces(a);
}

/** Screws, bolts, nuts and washers. @param {Article} a @param {string} p @param {any} cat @returns {Found | null} */
function screws(a, p, cat) {
  const word = first(SCREWS, p), bolt = BOLT.test(p), group = first(MATERIALS, p)?.[1] ?? undefined;
  const metric = p.match(/\bm\s?(\d{1,2})(?:\s?x\s?(\d{2,3}))?\b/), { m, rest } = dimensions(metric ? p.replace(metric[0], ' ') : p);
  const count = packed(a, rest), base = { kind: 'hardware', count, price: a.price, unit: 'pcs', group };
  if (!word && !bolt) {
    const id = metric && (NUT.test(p) ? 'nutHex' : WASHER.test(p) ? 'washer' : null);
    return id ? { items: [clean({ ...base, id, size: `M${metric[1]}` })], candidates: [], why: [] } : null;
  }
  const d = metric ? Number(metric[1]) : m ? num(m[1]) : null, L = metric?.[2] ? Number(metric[2]) : m ? num(m[3]) : null;
  /** @type {Why[]} */ const why = [];
  if (!d || !L) why.push('size');
  if (bolt) {
    if (d && L && !cat.fix.bolts.carriageBolt.lengths.includes(L)) why.push('match');
    return { items: [clean({ ...base, id: 'carriageBolt', size: d ? `M${d}` : undefined, length: L })], candidates: [], why };
  }
  const list = cat.fix.screws, wish = word[1];
  const fits = Object.keys(list).filter((id) => d && Math.abs(list[id].diameter - d) <= (d < 5 ? 0.5 : 0.1) && list[id].lengths.includes(L));
  // without a word for the kind: what is sold as plain wood screws, not the special ones
  const order = fits.filter((id) => (wish ? id === wish || (wish === 'structural' && id.startsWith(wish)) : !['deckScrew', 'facadeScrew', 'skewScrew'].includes(id)));
  if (d && L && !order.length) why.push('match');
  if (count < 10) why.push('count');
  const item = (/** @type {string | undefined} */ id) => clean({ ...base, id, length: L, note: id ? undefined : name(a) });
  return { items: [item(order[0])], candidates: [...new Set([...order, ...fits])].filter((id) => id !== order[0]).map(item), why };
}

/** Oil, paint, varnish, glue and sanding discs. @param {Article} a @param {string} p @param {any} cat @returns {Found | null} */
function finish(a, p, cat) {
  const id = first(FINISHES, p)?.[1];
  if (!id) return null;
  if (id === 'sandpaper') { const count = packed(a, p.replace(/\bp ?\d+\b|125 ?mm|\b125\b/g, ' ')); return { items: [clean({ kind: 'finish', id, count, price: a.price, unit: 'pcs' })], candidates: [], why: unless(count > 1, 'count') }; }
  const m = p.match(/(\d{1,2}(?:[.,]\d{1,3})?)\s?(?:l|ltr|liter|litre)\b/), ml = p.match(/(\d{2,4})\s?(?:ml|gr?)\b/), litres = m ? num(m[1]) : ml ? Number(ml[1]) / 1000 : null;
  const glue = id.startsWith('glueLine'), item = clean({ kind: glue ? 'hardware' : 'finish', id, count: Math.round((litres ?? 1) * pieces(a) * 1000) / 1000, price: a.price, unit: 'l' });
  const ids = glue ? ['glueLine_inside', 'glueLine_outside'] : Object.keys(cat.fin.finishes).filter((f) => f !== 'none');
  return { items: [item], candidates: ids.filter((f) => f !== id).map((f) => ({ ...item, id: f })), why: unless(litres, 'count') };
}

/** Far from the price in the catalogue? A wrong digit in a size shows here. @param {Item} i @param {any} cat */
function priceIsOdd(i, cat) {
  if (!i.price || !i.length) return false;
  const one = i.kind === 'timber' ? cat.pricePerM(i.group ?? 'structural', i.size) * i.length / 1000
    : i.kind === 'sheet' && i.id && i.size ? cat.sheetPrice(i.id, Number(i.size), i.width, i.length) : 0;
  const ratio = i.price / i.count / one;
  return one > 0 && (ratio < 0.3 || ratio > 3);
}

/** @param {Article} a @param {any} cat @param {(s: string) => string} t @returns {Omit<Line, 'sure'>} */
function recognise(a, cat, t) {
  const p = plain(a.body);
  // a sheet that the catalogue does not have (OSB) is not a board of that size either
  const own = HARDWARE.test(p) || first(SHEETS, p)?.[1] === null;
  const line = screws(a, p, cat) ?? finish(a, p, cat) ?? (own ? null : sheet(a, p, cat) ?? timber(a, p, cat))
    ?? matchHardware(p, clean({ kind: 'hardware', count: packed(a, p, false), price: a.price, unit: 'pcs', note: name(a) }), cat, t);
  if (a.repaired) line.why.push('read');
  if (a.loose && !line.why.includes('count')) line.why.push('count');
  if (a.price === null) line.why.push('noprice');
  if (line.items[0] && priceIsOdd(line.items[0], cat)) line.why.push('price');
  return { raw: a.raw, ...line };
}

/** @param {string} text @returns {'SEK' | 'EUR'} */
function currencyOf(text) {
  const p = plain(text), count = (/** @type {RegExp} */ re) => (p.match(re) ?? []).length;
  const eur = count(/€|\beur\b/g) * 2 + count(/\b(?:btw|totaal|te betalen|gamma|praxis|karwei|bon|stuks?|aantal|bedankt|korting)\b/g);
  const sek = count(/\bsek\b|\bkr\b|\d:-/g) * 2 + count(/\b(?:moms|summa|totalt|att betala|byggmax|jula|biltema|kvitto|antal|tack|kort|org\.? ?nr)\b/g);
  return eur > sek ? 'EUR' : 'SEK';
}

/**
 * The articles on a receipt. Prices become SEK, like everywhere in the catalogue; a receipt in euros is converted with `rate`.
 * @param {string} text @param {any} cat the catalogue
 * @param {{ rate?: number, t?: (s: string) => string }} [options] rate: SEK per EUR; t: also find hardware by its name in this language
 * @returns {{ lines: Line[], total?: number, currency: 'SEK' | 'EUR' }}
 */
export function parseReceipt(text, cat, { rate = currentCurrency().rate || DEFAULT_VALUE_RATE, t = (s) => s } = {}) {
  const { articles, total } = articlesOf(text), currency = currencyOf(text), f = currency === 'EUR' ? rate : 1;
  const lines = articles.map((a) => {
    const line = recognise({ ...a, price: a.price === null ? null : cents(a.price * f) }, cat, t);
    return { ...line, sure: line.items.length > 0 && !line.why.length };
  });
  return { lines, ...(total === null ? {} : { total: cents(total * f) }), currency };
}
