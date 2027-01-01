// The lines of a receipt as articles: prices and quantity taken off, a quantity on a line of its own joined to its article.
//
// Privacy: a receipt also holds the card, the customer and the cashier. Nothing below the total is read, known lines of that kind
// are dropped, a line without a price counts only when it names a material, and long numbers are taken out of what is shown.
import { BOLT, FINISHES, HARDWARE, NOT_AN_ARTICLE, NUT, PACK, SCREWS, SHEETS, TIMBER, TOTAL } from './receiptWords.js';

/** Lower case, without accents. @param {string} s */
export const plain = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const num = (/** @type {string} */ s) => Number(s.replace(',', '.'));
export const cents = (/** @type {number} */ x) => Math.round(x * 100) / 100;
const near = (/** @type {number} */ a, /** @type {number} */ b) => Math.abs(a - b) <= Math.max(0.03, b * 0.003);

/** A price at the end of a line: "12,95", "€ 1.299,00 B", "387:45 kr", "129:-", "4,00-", "12,95/st". Two spaces come before "1 299,00". */
const PRICE = /(?:^|[\s€=])(-\s?)?(?:€|eur|sek|kr)?\s?((?:(?<=\s\s|^|€\s?)\d{1,2} \d{3}|\d{1,2}\.\d{3}|\d{1,5}))\s?(?:[.,:]\s?(\d{2})|:-|(?=\s?kr\b))(-)?\s?(?:€|eur|sek|kr)?(?:\/\s?(st|stk|stuk|m1?|lm|pcs)\b)?\.?(?:\s+(?:[a-eh*]|(?<=\s\s\d+[.,]\d\d\s+)l|\d{1,2}\s?%))?\s*$/i;
const PIECES = 'st|stk|stuks?|stycken|pcs|pce|ea|fp|forp|förp|pak|pk|paket|pkt|doos|ds|bunt|pall';
/** PK alone is a pack; in a name it is a flat head. */
const isPack = (/** @type {string | undefined} */ unit = '') => PACK.test(plain(unit)) || /^\s*pk\s*$/i.test(unit);
const METRES = /^(?:lm|m1|mtr|m)$/i;
const UNIT_PRICE = new RegExp(`(?:^|\\s)(\\d{1,4}(?:[.,]\\d{1,3})?)\\s?(${PIECES}|lm|m1|mtr|m)?\\.?\\s?(?:[x*@]|à|á|a)\\s*$`, 'i');
const LAST_COUNT = new RegExp(`(?:^|\\s)(\\d{1,4}(?:[.,]\\d{1,3})?)\\s?(${PIECES}|lm|m1|mtr)\\.?\\s*$`, 'i');
const FIRST_COUNT = new RegExp(`^(\\d{1,3})(?:\\s?(?:${PIECES})\\b\\.?|\\s?x\\s+(?=\\p{L}|\\d+x\\d+x\\d|\\d+\\s?x\\s?\\d+\\s+(?:l\\s?=?\\s?)?\\d)|x(?=\\p{L}{3})|\\s+(?=\\p{L})(?!(?:mm|cm|m|l|ml|x|liter|ltr)\\b))\\s*`, 'iu');
const SAID_COUNT = /(?:aantal|antal|qty|quantity)\s*:?\s*(\d{1,3})\b/i;

/**
 * Takes the prices and the quantity off a line. metres: sold by the metre; each: the price of one;
 * loose: the quantity is only a number before the name, which can also be a speck beside the paper;
 * perMetre: `each` is for a metre; pack: the quantity is of packs.
 * @param {string} line
 */
export function readLine(line) {
  let body = line, minus = false, loose = false, perMetre = false, pack = false;
  /** @type {number | null} */ let count = null; /** @type {number | null} */ let metres = null; /** @type {number | null} */ let each = null;
  const take = (/** @type {RegExpMatchArray} */ m) => { if (METRES.test(m[2] ?? '')) metres = num(m[1]); else { count = num(m[1]); pack = isPack(m[2]); } body = body.slice(0, m.index).trimEnd(); };
  /** @type {number[]} */ const prices = [];
  for (let m; prices.length < 3 && (m = body.match(PRICE)); ) {
    if (m[1] || m[4]) minus = true;
    const split = m[2].match(/^(\d{1,2}) (\d{3})$/), part = Number(m[3] ?? 0) / 100;
    if (split && prices.length && near(Number(split[1]) * (Number(split[2]) + part), prices[0])) {   // "3 118,00  354,00" is 3 for 118, not 3118
      count = Number(split[1]); each = Number(split[2]) + part; prices.unshift(each); body = body.slice(0, m.index).trimEnd();
      break;
    }
    prices.unshift(Number(m[2].replace(/[ .]/g, '')) + part);
    body = body.slice(0, m.index).trimEnd();
    const q = body.match(UNIT_PRICE);
    if (q || m[5]) {   // "3 st x 12,95" or "12,95/st": the price just taken is the price of one
      each = prices[0]; perMetre = !q && METRES.test(m[5]);
      if (q) take(q);
      break;
    }
  }
  const said = body.match(SAID_COUNT), ahead = body.match(FIRST_COUNT), last = body.match(LAST_COUNT), bare = body.match(/(?:^|\s)(\d{1,3})\s*$/);
  if (count !== null || metres !== null) {
    if (ahead && Number(ahead[1]) === count) body = body.slice(ahead[0].length);
  } else if (said) { count = Number(said[1]); body = body.replace(said[0], ' ').trim(); }
  else if (ahead) { count = Number(ahead[1]); pack = isPack(ahead[0].replace(/[\d.]/g, '')); loose = /^\d+\s+$/.test(ahead[0]) && count > 1; body = body.slice(ahead[0].length); }
  else if (last) take(last);
  else if (prices.length > 1) {   // columns: number, price of one, total
    const [one, total] = prices.slice(-2), n = Math.round(total / one);
    if (bare && near(Number(bare[1]) * one, total)) { count = Number(bare[1]); body = body.slice(0, bare.index).trimEnd(); }
    else if (n >= 1 && near(n * one, total)) count = n;
  }
  if (count !== null && !(count > 0 && Number.isInteger(count))) count = null;
  return { body: body.trim(), prices, count, metres, each, minus, loose, perMetre, pack };
}

/** What a scan adds: a space after a decimal comma ("284, 04"), and specks at the start and end of a line. @param {string} s */
const tidy = (s) => s.replace(/[\t\u00a0]/g, '  ').replace(/[|_]/g, ' ').replace(/(\d)([.,]) (?=\d{1,2}(?:\s?(?:mm|cm|m|l)\b|\s|$))/gi, '$1$2')
  .replace(/^\s*(?:(?:[^\p{L}\d\s€-]+|[Iil])\s+)+/u, '').replace(/(?:\s+(?:[^\p{L}\d\s€]|[f-kn-wyzI]))+\s*$/u, '').trim();

/** Repairs letters that stand for digits in a size ("45X9S", "2x4O"), only in a word that is a size. @param {string} s */
function repairSizes(s) {
  let repaired = false;
  const text = s.replace(/[×✕]/g, 'x').replace(/(\d\s?|\s)x{2,}(?=\s?\d)/gi, '$1x').replace(/(\d)\s?\*\s?(?=\d)/g, '$1x').replace(/(^|\s)(\d[\dOoIlSB]{0,3}(?:[xX][\dOoIlSB][\dOoIlSB.,]{0,5}){1,2})(?=mm|cm|m\b|\s|$)/g, (all, space, size) => {
    const fixed = size.replace(/[Oo]/g, '0').replace(/[Il]/g, '1').replace(/S/g, '5').replace(/B/g, '8');
    if (fixed !== size) repaired = true;
    return space + fixed;
  });
  return { text, repaired };
}

/** Without the article number, and any other long number. @param {string} line */
export const withoutNumbers = (line) => line.replace(/(?<![\d.,x])\d{6,}(?![.,x]?\d)/gi, '').replace(/\d(?:[ -]?[\d*]){9,}/g, '').replace(/\s{2,}/g, '  ').trim();
/** Every word that names a material. */
const MATERIAL = [BOLT, NUT, HARDWARE, ...[...SCREWS, ...SHEETS, ...TIMBER, ...FINISHES].map(([re]) => re)];
const SIZE = /\d\s?(?:mm|cm)?\s?x\s?\d/i;

/** @typedef {ReturnType<typeof readLine> & { raw: string, price: number | null, packs: number, repaired: boolean }} Article packs: a number on a line of its own */

/** @param {ReturnType<typeof readLine>} r the price of the whole line */
function priceOf(r) {
  if (r.perMetre && r.metres === null) return r.prices.length > 1 ? r.prices.at(-1) : null;   // the length is not known here
  const sum = r.each === null ? null : cents(r.each * (r.count ?? r.metres ?? 1));
  return r.each === null ? r.prices.at(-1) ?? null : r.prices.length > 1 ? r.prices.at(-1) : sum;
}
/** @param {Article} a @param {ReturnType<typeof readLine>} q a line with only a quantity */
function addQuantity(a, q) {
  const sum = priceOf(q);
  if (q.count !== null && q.count === a.count && (a.loose || (sum !== null && a.price !== null && near(sum, a.price)))) { a.loose = false; a.price ??= sum; return; }   // said twice
  if (q.metres !== null) a.metres = q.metres; else { a.packs = q.count ?? 1; a.pack ||= q.pack; }
  if (sum !== null && (a.price === null || sum > a.price)) a.price = sum;
}
/** Does this quantity belong to the article above it? @param {Article | undefined} a @param {ReturnType<typeof readLine>} q */
const belongs = (a, q) => !!a && a.each === null && a.packs === 1 && a.metres === null && (a.price === null || !q.prices.length || [priceOf(q), q.each].some((x) => x !== null && near(x, a.price)));

/** The articles of a receipt and its total. @param {string} text @returns {{ articles: Article[], total: number | null }} */
export function articlesOf(text) {
  /** @type {Article[]} */ const articles = [];
  /** @type {ReturnType<typeof readLine> | null} */ let waiting = null;   // a quantity whose article comes after it
  /** @type {Article | null} */ let open = null;                           // an article whose size or price can be on the line below
  for (const source of text.split(/\r?\n/)) {
    const { text: line, repaired } = repairSizes(tidy(source));
    if (!line) continue;
    const p = plain(line), r = readLine(line), price = r.prices.length > 0;
    if (TOTAL.test(p)) { if (price) return { articles, total: r.prices.at(-1) }; continue; }   // without a price: the head of a table
    if (NOT_AN_ARTICLE.test(p) || r.minus) { open = null; continue; }
    const letters = (r.body.match(/\p{L}/gu) ?? []).length, size = SIZE.test(r.body), known = MATERIAL.some((re) => re.test(p));
    if ((r.count !== null || r.metres !== null) && letters < 3 && !size) {
      if (belongs(articles.at(-1), r)) addQuantity(articles.at(-1), r); else waiting = r;
      continue;
    }
    if (open && letters < 4 && (size || (price && !r.body))) {   // the size or only the price, below the name
      open.body = `${open.body} ${r.body}`.trim(); open.raw = `${open.raw}  ${withoutNumbers(line)}`;
      open.count ??= r.count; open.metres ??= r.metres; open.price = priceOf(r) ?? open.price; open.repaired ||= repaired;
      if (price) open = null;
      continue;
    }
    if (!known && !(price && (letters > 2 || size))) { open = null; continue; }
    /** @type {Article} */ const a = { ...r, raw: withoutNumbers(line), price: priceOf(r), packs: 1, repaired };
    if (waiting) { addQuantity(a, waiting); waiting = null; }
    articles.push(a);
    open = price ? null : a;
  }
  return { articles, total: null };
}
