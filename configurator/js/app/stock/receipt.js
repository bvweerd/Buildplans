// Reads the text of a receipt from a DIY store (Dutch or Swedish; scanned, or pasted from an e-receipt) into articles for the
// stock. Pure: no DOM, nothing is stored. What is not certain is marked so, with the reason; the person decides (receiptDialog.js).
//
// The prices and the quantity come off every line, and a quantity on a line of its own is joined to its article
// (receiptLines.js); here the rest is recognised as timber, sheet, screws, hardware or finish. The items are those of items.js.
import { currentCurrency, DEFAULT_VALUE_RATE } from '../../currency.js';
import { articlesOf, cents, num, plain, withoutNumbers } from './receiptLines.js';
import { matchHardware } from './receiptMatch.js';
import { BOLT, FINISHES, HARDWARE, LARGE_WASHER, LOCK_NUT, MATERIALS, NOT_A_COUNT, NOT_A_FINISH, NOT_A_SCREW, NOT_WOOD, NUT, OTHER_FINISH, OTHER_NUT, OTHER_SCREW, OTHER_WOOD, PACK, SCREWS, SHEETS, TIMBER, WASHER, WING_NUT } from './receiptWords.js';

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
  /(?<![\d.,x])(\d{1,4}(?:[.,]\d{1,2})?)\s?(mm|cm|m|meter|mtr)\b(?!\s?[x²])/,
  /(?<![\d.,x])([1-6][.,]\d{1,2}|\d{3,4})(?![\d.,x]|\s?(?:st|x|m2|m²|mm|cm|l\b|kg))/,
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
/** The length, and the text without it. @param {string} rest */
function lengthIn(rest) {
  for (const re of LENGTH) { const m = rest.match(re), mm = m ? lengthMm(m[1], m[2]) : 0; if (mm >= 200) return { length: mm, rest: rest.replace(m[0], ' ') }; }
  return { length: null, rest };
}

/** "200 st", "10-pak"; not "10 pak", that can be ten packs. */
const INSIDE = /(?<![\d.,x])(\d{1,4})(?:\s?-?\s?(?:st|stk|stuks?|stycken|pcs)|-?(?:pack|pak|p))\b(?:\s?\/\s?(?:fp|forp|pak|doos|ds)\b)?/;
const WITH_UNIT = /\d+(?:[.,]\d+)?\s?(?:mm|cm|m2|m²|m3|m|meter|mtr|kg|gr?|v|w|ml|l|ltr|liter|litre)\b²?/g;
/**
 * How many: the number on the line times the number in a pack ("2 x … 200 st"). Certain only when nothing else on the line can be
 * a number of pieces too. @param {Article} a @param {string} rest the text without its sizes
 * @param {boolean} [stated] small things come in packs: without a number it is not one
 */
function amount(a, rest, stated = false) {
  const text = rest.replace(NOT_A_COUNT, ' ').replace(WITH_UNIT, ' '), inside = text.match(INSIDE), pieces = (a.count ?? 1) * a.packs;
  const left = (inside ? text.replace(inside[0], ' ') : text).match(/\d+(?:[.,]\d+)?/g)?.map(num).filter((n) => n !== 1) ?? [], guess = left.filter((n) => Number.isInteger(n)).at(-1);
  let count = pieces * (inside ? Number(inside[1]) : 1), sure = !left.length;
  if (inside && pieces >= 10 && Number(inside[1]) >= 10) sure = false;
  if (!inside && (a.pack || PACK.test(text))) sure = false;
  if (stated && !inside && a.count === null && a.packs === 1) { sure = false; if (guess >= 10) count = guess; }
  if (count > 1000 || /\+/.test(text)) sure = false;   // "4 st + moer", "250+50 st"
  return { count, inside: !!inside, why: unless(sure, 'count') };
}
/** The name on the receipt, for an article the catalogue does not have. @param {Article} a */
const name = (a) => withoutNumbers(a.body).slice(0, 60);
/** Without the fields that are not known. @param {any} o @returns {Item} */
const clean = (o) => /** @type {any} */ (Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== '')));
/** @param {any} ok @param {Why} reason @returns {Why[]} */
const unless = (ok, reason) => (ok ? [] : Array.of(reason));
const first = (/** @type {[RegExp, string | null][]} */ list, /** @type {string} */ p) => list.find(([re]) => re.test(p));

/** @param {Article} a @param {string} p plain text without quantity and prices @param {any} cat @returns {Found | null} */
function timber(a, p, cat) {
  const word = first(TIMBER, p), { m, rest: text } = dimensions(p);
  if (!m) return null;
  const inCm = /[.,]/.test(m[1] + m[3]) || (num(m[1]) < 10 && num(m[3]) < 30);   // "4,5x9,5x240cm", "7x7x270"
  const size = [num(m[1]), num(m[3])].map((x) => Math.round(x * (inCm ? 10 : 1))).sort((x, y) => x - y).join('x');
  const groups = Object.keys(cat.timber.groups).filter((g) => !cat.isSteel(g) && cat.item(g, size));
  if (!word && !groups.length) return null;
  /** @type {Why[]} */ const why = [];
  const group = OTHER_WOOD.test(p) ? undefined : word?.[1] && groups.includes(word[1]) ? word[1] : groups.length === 1 && !word?.[1] ? groups[0] : undefined;
  if (!groups.length) why.push('size'); else if (!group) why.push('group');
  const found = m[5] ? { length: lengthMm(m[5], m[6]), rest: text } : lengthIn(text), many = amount(a, found.rest);
  let { length } = found, { count } = many;
  why.push(...many.why);
  if (many.inside) why.push('count');   // a bundle: a number in it and a number of bundles
  if (/\d\s?(?:m2|m²)/.test(text)) why.push('count');   // sold by the square metre
  /** @type {Partial<Item>[]} */ let cuts = [];
  if (a.metres) {   // sold by the metre: the boards that make this length
    const whole = (/** @type {number} */ l) => { const n = a.metres * 1000 / l; return Math.abs(n - Math.round(n)) < 0.01 && n >= 1; };
    if (!length) {
      cuts = cat.standardLengths.filter(whole).map((/** @type {number} */ l) => ({ length: l, count: Math.round(a.metres * 1000 / l) }));
      length = cuts[0]?.length ?? Math.round(a.metres * 1000); count = cuts[0]?.count ?? 1;
      why.push('length');
    } else if (whole(length)) count = Math.round(a.metres * 1000 / length);
    else why.push('count');
  } else if (a.perMetre && length && a.price === null) { a.price = cents(a.each * length / 1000 * count); why.push('price'); }
  else if (!length) why.push('length');
  if (length && !why.includes('length') && (length > 7000 || length < 300 || length % 50)) why.push('length');
  const item = clean({ kind: 'timber', size, group, length, count, price: a.price, unit: 'pcs' });
  return { items: [item], candidates: [...cuts.slice(1).map((c) => ({ ...item, ...c })), ...groups.filter((g) => g !== group).map((g) => ({ ...item, group: g }))], why };
}

/** Widths and lengths that stores sell; another one is likely a digit that was read wrong (126 for 120). */
const SHEET_SIZES = [200, 250, 300, 400, 500, 600, 610, 635, 800, 900, 1000, 1200, 1220, 1250, 1500, 1520, 1525, 1800, 2000, 2020, 2400, 2440, 2500, 2600, 2700, 3000, 3020, 3050, 3620];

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
  return { thick, width, length, rest: given ? rest.replace(given[0], ' ') : rest };
}

/** @param {Article} a @param {string} p @param {any} cat @returns {Found | null} */
function sheet(a, p, cat) {
  const id = first(SHEETS, p)?.[1];
  if (!id) return null;
  const known = cat.sheet(id).thicknesses;
  let { thick, width, length, rest } = sheetSize(p);
  const t = known.find((/** @type {number} */ k) => thick !== null && Math.abs(k - thick) <= 0.5) ?? thick;
  /** @type {Why[]} */ const why = [];
  if (!known.includes(t)) why.push('size');
  /** @type {Partial<Item>[]} */ let other = [];
  if (!length || width < 150 || length > 6000) {
    const formats = known.includes(t) ? cat.sheetFormats(id, t) : [];
    why.push('length'); [width, length] = formats[0] ?? [];
    other = formats.slice(1).map((/** @type {number[]} */ [w, l]) => ({ width: w, length: l }));
  }
  else if (![width, length].every((x) => SHEET_SIZES.includes(x))) why.push('length');
  const { count, why: doubt } = amount(a, rest), area = rest.match(/(\d+(?:[.,]\d+)?)\s?(?:m2|m²)/);
  why.push(...doubt);
  if (area && Math.abs(num(area[1]) - width * length / 1e6) > 0.05) why.push('count');
  const item = clean({ kind: 'sheet', id, size: t === null ? undefined : String(t), width, length, count, price: a.price, unit: 'pcs' });
  return { items: [item], candidates: other.map((o) => ({ ...item, ...o })), why };
}

/** Screws, bolts, nuts and washers. @param {Article} a @param {string} p @param {any} cat @returns {Found | null} */
function screws(a, p, cat) {
  const word = NOT_A_SCREW.test(p) ? undefined : first(SCREWS, p), bolt = BOLT.test(p), group = first(MATERIALS, p)?.[1] ?? undefined;
  const metric = p.match(/\bm\s?(\d{1,2})(?:\s?x\s?(\d{2,3}))?\b/), { m, rest } = dimensions(p.replace(NOT_A_COUNT, ' ').replace(metric?.[0] ?? '', ' '));
  const { count, why } = amount(a, rest, true), base = { kind: 'hardware', count, price: a.price, unit: 'pcs', group };
  if (!word && !bolt) {
    const id = metric && (LOCK_NUT.test(p) ? 'nutLock' : WING_NUT.test(p) ? 'nutWing' : NUT.test(p) ? 'nutHex' : WASHER.test(p) ? 'washer' : null);
    if (!id) return null;
    if (id === 'washer' ? !LARGE_WASHER.test(p) : id === 'nutHex' && OTHER_NUT.test(p)) why.push('match');
    return { items: [clean({ ...base, id, size: `M${metric[1]}` })], candidates: [clean({ ...base, note: name(a) })], why };
  }
  const d = metric ? Number(metric[1]) : m ? num(m[1]) : null, L = metric?.[2] ? Number(metric[2]) : m ? num(m[3]) : null;
  if (!d || !L) why.push('size');
  if (bolt) {
    const { diameters, lengths } = cat.fix.bolts.carriageBolt;
    if (d && L && !(lengths.includes(L) && diameters.includes(d))) why.push('match');
    return { items: [clean({ ...base, id: 'carriageBolt', size: d ? `M${d}` : undefined, length: L })], candidates: [], why };
  }
  const list = cat.fix.screws, wish = word[1], off = (/** @type {string} */ id) => Math.abs(list[id].diameter - d);
  const fits = OTHER_SCREW.test(p) || metric ? [] : Object.keys(list).filter((id) => d && off(id) <= 0.5 && list[id].lengths.includes(L)).sort((x, y) => off(x) - off(y));
  // without a word for the kind: what is sold as plain wood screws, not the special ones
  const order = fits.filter((id) => (wish ? id === wish || (wish === 'structural' && id.startsWith(wish)) : !['deckScrew', 'facadeScrew', 'skewScrew'].includes(id)));
  if (d && L && !(order.length && off(order[0]) <= 0.25)) why.push('match');
  const item = (/** @type {string | undefined} */ id) => clean({ ...base, id, length: L, note: id ? undefined : name(a) });
  return { items: [item(order[0])], candidates: [...new Set([...order, ...fits])].filter((id) => id !== order[0]).map(item), why };
}

/** Oil, paint, varnish, glue and sanding discs. @param {Article} a @param {string} p @param {any} cat @returns {Found | null} */
function finish(a, p, cat) {
  const id = first(FINISHES, p)?.[1];
  if (!id || NOT_A_FINISH.test(p)) return null;
  if (id === 'sandpaper') {
    const { count, why } = amount(a, p.replace(/\b125(?: ?mm)?\b/, ' '), true);
    if (!/\b125\b|\b125 ?mm/.test(p)) why.push('match');
    return { items: [clean({ kind: 'finish', id, count, price: a.price, unit: 'pcs' })], candidates: [], why };
  }
  const m = p.match(/(\d{1,2}(?:[.,]\d{1,3})?)\s?(?:l|ltr|liter|litre)\b/), ml = p.match(/(\d{2,4})\s?ml\b/), litres = m ? num(m[1]) : ml ? Number(ml[1]) / 1000 : null;
  const tins = p.match(/(?<![\d.,])(\d{1,2})\s?x\s?(?=\d+(?:[.,]\d+)?\s?(?:ml|l|ltr|liter|litre)\b)/);   // "2 x 3 L"
  const glue = id.startsWith('glueLine'), { count, why } = amount(tins ? { ...a, count: (a.count ?? 1) * Number(tins[1]) } : a, tins ? p.replace(tins[0], ' ') : p), item = clean({ kind: glue ? 'hardware' : 'finish', id, count: Math.round((litres ?? 1) * count * 1000) / 1000, price: a.price, unit: 'l' });
  if (!litres && !why.length) why.push('count');
  // glue that does not say for where, and paint that is opaque or for the other side of the door
  if (glue ? id === 'glueLine_inside' && !/binnen|inomhus|\bd[12]\b|indoor/.test(p) || /\bpu\b|constructie|montage/.test(p) : id !== 'furnitureOil' && id !== 'lacquer' && OTHER_FINISH.test(p)) why.push('match');
  const ids = glue ? ['glueLine_inside', 'glueLine_outside'] : Object.keys(cat.fin.finishes).filter((f) => f !== 'none');
  return { items: [item], candidates: ids.filter((f) => f !== id).map((f) => ({ ...item, id: f })), why };
}

/** Far from the price in the catalogue? A wrong digit in a size shows here. @param {Item} i @param {any} cat */
function priceIsOdd(i, cat) {
  const { screws: list, bolts } = cat.fix, metal = i.group ?? 'galvanised';
  const small = i.price && i.length ? (list[i.id] ? cat.screwPrice(i.id, i.length, metal) : bolts[i.id] && i.size ? cat.boltPrice(Number(i.size.slice(1)), i.length, metal) : 0) * i.count : 0;
  if (small) return i.price < small * 0.1 || i.price > small * 12;
  if (!i.price || !i.length) return false;
  const one = i.kind === 'timber' ? cat.pricePerM(i.group ?? 'structural', i.size) * i.length / 1000
    : i.kind === 'sheet' && i.id && i.size ? cat.sheetPrice(i.id, Number(i.size), i.width, i.length) : 0;
  const ratio = i.price / i.count / one;
  return one > 0 && (ratio < 0.3 || ratio > 3);
}

/** Hardware by its name. @param {Article} a @param {string} p @param {any} cat @param {(s: string) => string} t @returns {Found} */
function other(a, p, cat, t) {
  const { count, why } = amount(a, dimensions(p).rest);
  const found = matchHardware(p, clean({ kind: 'hardware', count, price: a.price, unit: 'pcs', note: name(a) }), cat, t), metres = p.match(/(\d+(?:[.,]\d+)?)\s?m\b/);
  // counted by the metre or square metre in the catalogue: the receipt says how long it is at best
  const named = cat.fix.hardware[found.items[0]?.id ?? '']?.name ?? '';
  if (/\bper (?:m|metre)\b/.test(named)) {
    why.push('count');
    const long = a.metres ?? (metres ? num(metres[1]) * count : null);
    if (long) for (const i of [...found.items, ...found.candidates]) if (i.id === found.items[0].id) i.count = long;
  }
  return { ...found, why: [...found.why, ...why] };
}

/** @param {Article} a @param {any} cat @param {(s: string) => string} t @returns {Omit<Line, 'sure'>} */
function recognise(a, cat, t) {
  const p = plain(withoutNumbers(a.body));
  // a sheet that the catalogue does not have (OSB) is not a board of that size either, nor is a board of plastic
  const own = HARDWARE.test(p) || NOT_WOOD.test(p) || first(SHEETS, p)?.[1] === null;
  const line = screws(a, p, cat) ?? finish(a, p, cat) ?? (own ? null : sheet(a, p, cat) ?? timber(a, p, cat)) ?? other(a, p, cat, t);
  if (a.repaired) line.why.push('read');
  if (a.loose && !line.why.includes('count')) line.why.push('count');
  if (a.price === null) line.why.push('noprice');
  if (line.items[0] && priceIsOdd(line.items[0], cat)) line.why.push('price');
  return { raw: a.raw, ...line, why: [...new Set(line.why)] };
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
