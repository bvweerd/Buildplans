// Language of the UI (English, Dutch, Swedish). Code, model and designs are English: the English text is the key in the
// dictionaries (configurator/i18n/<language>.json), as with gettext. Text is translated only when it is shown (output/,
// app/, gallery), so logic on names, the checks and the snapshot never depend on the language.
//
//   t('Cut list')                          → 'Zaaglijst'
//   t('{n} parts', { n: 12 })              → '12 onderdelen'   (template with named placeholders)
//   t('Board rows (145 mm per row)')       → 'Plankrijen (145 mm per rij)'  via the key 'Board rows ({0} mm per row)'
//
// Without a translation the English text comes back and is noted (missing()). The source has decimal points; Dutch and
// Swedish get a decimal comma here.

/** The languages of the UI, each with its own name. */
export const LANGUAGES = { en: 'English', nl: 'Nederlands', sv: 'Svenska' };
/** Language of the source texts, and the choice when the browser asks for none of the languages above. */
export const DEFAULT_LANGUAGE = 'en';

let language = DEFAULT_LANGUAGE;
/** @type {Record<string, string>} */
let book = {};
const lacking = new Set();

/**
 * Sets the language and its dictionary, which may be in sections ({ ui: {...}, designs: {...} }).
 * @param {string} code @param {Record<string, any>} [dictionary]
 */
export function setLanguage(code, dictionary = {}) {
  language = Object.hasOwn(LANGUAGES, code) ? code : DEFAULT_LANGUAGE;
  book = flat(dictionary);
  lacking.clear(); cache.clear(); done.clear();
}
/** More texts for the same language: of a design, or the whole dictionary. @param {Record<string, any>} dictionary */
export function addTexts(dictionary) {
  Object.assign(book, flat(dictionary));
  lacking.clear(); cache.clear(); done.clear();
}
/** @type {() => void} */ let whenMissing = () => {};
/** `run` is called at every text without a translation. @param {() => void} run */
export const onMissing = (run) => { whenMissing = run; };
const lacks = (/** @type {string} */ s) => { lacking.add(s); whenMissing(); };
export const currentLanguage = () => language;
/** Texts that had no translation when they were shown (for tools/translationgaps.mjs and the console). */
export const missing = () => [...lacking];

/** @param {Record<string, any>} w @returns {Record<string, string>} */
function flat(w) {
  const out = {};
  for (const [k, v] of Object.entries(w ?? {})) {
    if (k.startsWith('//')) continue;
    if (v && typeof v === 'object') Object.assign(out, flat(v));
    else if (typeof v === 'string' && v) out[k] = v;
  }
  return out;
}

/**
 * Chooses the language: ?lang= in the address bar, then the saved choice, then the browser's languages, else English.
 * @param {string | null | undefined} requested @param {string | null | undefined} saved @param {readonly string[]} [browser]
 */
export function chooseLanguage(requested, saved, browser = []) {
  for (const c of [requested, saved, ...browser]) {
    const k = String(c ?? '').toLowerCase().slice(0, 2);
    if (Object.hasOwn(LANGUAGES, k)) return k;
  }
  return DEFAULT_LANGUAGE;
}

/** @param {string} s @param {Record<string, any>} vars */
const fill = (s, vars) => s.replace(/\{(\w+)\}/g, (m, k) => (Object.hasOwn(vars, k) ? String(vars[k]) : m));

/**
 * Translates an English text; with vars, {name} in the result is filled in.
 * @param {any} text @param {Record<string, any>} [vars]
 * @returns {string}
 */
export function t(text, vars) {
  if (text == null || text === '') return '';
  const s = String(text);
  let out = s;
  if (language !== DEFAULT_LANGUAGE && /[\p{L}\d]/u.test(s)) {
    out = cache.get(s) ?? translateTemplate(s) ?? translatePart(s);
    cache.set(s, out);
  }
  if (vars) out = fill(out, vars);
  if (language !== DEFAULT_LANGUAGE) done.add(out);
  return out;
}

/**
 * Like t(), but a text that already came out of t() stays as it is (the SVG layer translates by itself, also texts that
 * the caller already translated or wrapped).
 * @param {any} text
 */
export const once = (text) => (language === DEFAULT_LANGUAGE || done.has(String(text ?? '')) ? String(text ?? '') : t(text));
/** Marks lines as translated (wrapped pieces of a translated text). @param {string[]} lines */
export const mark = (lines) => { if (language !== DEFAULT_LANGUAGE) for (const r of lines) done.add(r); return lines; };

/** @type {Map<string, { source: string, vars: Record<string, any> }>} text → the template it came from */
const templates = new Map();
/** @type {string[] | null} catches missing texts instead of noting them (translateTemplate) */
let capture = null;

/**
 * Composed text at the source (a message with a part name in it): gives the English text, exactly like a template
 * literal, and remembers the template. t() later translates it as a template with separately translated parts, so not
 * every combination of name and sentence needs its own key.
 *
 *   b.message('error', template('{name} is too weak', { name }))   → en 'Seat board is too weak', nl 'Zitplank is te zwak'
 * @param {string} source @param {Record<string, any>} vars
 */
export function template(source, vars) {
  const s = fill(source, vars);
  if (templates.size > 5000) templates.clear();   // sliders keep making new numbers: do not grow without end
  templates.set(s, { source, vars });
  return s;
}

/**
 * Translation of a text from template(), or null. First like every text (whole or in parts): a translation with the
 * name in it is often better (plural: 'Slats … are too weak'). If something is missing there, the template with its
 * parts translated separately; if the template is missing too, the template is noted as a whole, not its pieces.
 * @param {string} s
 */
function translateTemplate(s) {
  const tpl = templates.get(s);
  if (!tpl) return null;
  // silent: translate without noting; complete = nothing was missing (nor anything that was noted before)
  const silent = (f) => { const old = capture; capture = []; try { const out = f(); return { out, complete: !capture.length }; } finally { capture = old; } };
  const plain = silent(() => translatePart(s));
  if (plain.complete) return plain.out;
  const vars = Object.fromEntries(Object.entries(tpl.vars).map(([k, v]) => [k, typeof v === 'string' && /\p{L}/u.test(v) ? translatePart(v) : localNumbers(String(v))]));
  if (book[tpl.source]) return fill(book[tpl.source], vars);
  lacks(tpl.source);
  return fill(silent(() => translatePart(tpl.source)).out, vars);
}

/** @type {Map<string, string>} */
const cache = new Map();
/** Output of t(): do not translate again. */
const done = new Set();

const NUMBER = /\d{1,3}(?:[\u00a0\u202f]\d{3})+(?:[.,]\d+)?|\d+(?:\.\d+){2,}|\d+(?:[.,]\d+)?/g;   // also 12 345 (hard space) and section 5.3.6
/** Units and codes that are the same in every language (a text with only these letters is not translated). */
const UNIT = /(?<!\p{L})(?:mm|cm|m|m²|m³|kg|kr|ml|N|kN|V|W|Ø|x|M\d+|[A-Z]\d|v(?==)|N\/mm²|kr\/m|kr\/u|SEK|EUR|€)(?!\p{L})/gu;
const upper = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1);

/** Decimal sign of every number in a source text in the current language. @param {string} s */
const localNumbers = (s) => (language === DEFAULT_LANGUAGE ? s : s.replace(NUMBER, (g) => (/^[\d\u00a0\u202f]+\.\d+$/.test(g) ? g.replace('.', ',') : g)));

/**
 * Looks up a text as a whole: literally, with a capital (labels such as 'long corner cleat' next to the name 'Long
 * corner cleat'), and with the numbers as {0}, {1}. null when it is not in the dictionary.
 * @param {string} s @returns {string | null}
 */
function lookUp(s) {
  for (const [k, back] of [[s, (x) => x], [upper(s), lower]]) {
    if (Object.hasOwn(book, k)) return back(book[k]);
    const numbers = [];
    const key = k.replace(NUMBER, (g) => `{${numbers.push(g) - 1}}`);
    if (numbers.length && Object.hasOwn(book, key)) return back(book[key].replace(/\{(\d+)\}/g, (m, i) => (numbers[i] != null ? localNumbers(numbers[i]) : m)));
  }
  return null;
}

/** Separators on which a composed text is translated in parts, from coarse to fine. */
const SEPARATORS = [
  /((?<=[.!?])\s+(?=[\p{Lu}\d"(]))/u,    // sentences
  /(\s+·\s+)/, /(\s+[–—]\s+)/, /(;\s+)/, /(\s*\n\s*)/, /(\s+\+\s+)/, /(\s+\/\s+)/, /(\s+\|\s+)/,
];
/**
 * Splits on a separator (with a capturing group), only outside parentheses: ['part', 'separator', 'part', …].
 * @param {string} s @param {RegExp} re
 */
function split(s, re) {
  const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g');
  const out = []; let from = 0;
  for (const m of s.matchAll(g)) {
    const before = s.slice(0, m.index);
    if ((before.match(/\(/g) ?? []).length !== (before.match(/\)/g) ?? []).length) continue;
    out.push(s.slice(from, m.index), m[0]); from = m.index + m[0].length;
  }
  if (!out.length) return [s];
  out.push(s.slice(from));
  return out;
}

/** A list of short parts ('Front wall 1, Front wall 2, Back wall 3, …'), also when longer than 80 characters. @param {string} s */
const isList = (s) => { const d = split(s, /(,\s+)/).filter((x, i) => !(i % 2)); return d.length >= 3 && d.every((x) => x.length <= 30); };

/** A size or count in front ('45 × 95 timber', '2× screw', '1 × fp 50'): translate only the rest. */
const LEADING_SIZE = /^((?:[±~]\s*)?\d+(?:[.,]\d+)?(?:\s*[×x]\s*\d+(?:[.,]\d+)?)*\s*(?:×|mm|m)?\s+)(\S[\s\S]*)$/u;

/**
 * Translates a text; if that fails as a whole, then in parts (sentences, ' · ', ' – ', '; ', a final parenthesis,
 * 'head: rest', short lists with commas, 'a–b'). What is still missing is noted (numbers as {0}).
 * @param {string} s @returns {string}
 */
function translatePart(s) {
  if (!/\p{L}/u.test(s.replace(UNIT, ''))) return localNumbers(s);
  const whole = lookUp(s);
  if (whole != null) return whole;
  const r = s.match(/^(\s*)([\s\S]*?)(\s*)$/);
  if (r[1] || r[3]) return r[1] + translatePart(r[2]) + r[3];
  const size = s.match(LEADING_SIZE);
  if (size && /\p{L}/u.test(size[2])) return localNumbers(size[1]) + translatePart(size[2]);
  const joined = (parts) => parts.map((d, i) => (i % 2 ? d : translatePart(d))).join('');
  for (const sep of SEPARATORS) {
    const parts = split(s, sep);
    if (parts.length > 1) return joined(parts);
  }
  if (/[.:]$/.test(s) && lookUp(s.slice(0, -1)) != null) return lookUp(s.slice(0, -1)) + s.slice(-1);
  let m = s.match(/^([\s\S]*\S)\s*\(([^()]+)\)([.:]?)$/);
  if (m) return `${translatePart(m[1])} (${translatePart(m[2])})${m[3]}`;
  m = s.match(/^\(([^()]+)\)$/);
  if (m) return `(${translatePart(m[1])})`;
  m = s.match(/^([^:]{1,40}):\s+([\s\S]+)$/);
  if (m) return `${translatePart(m[1])}: ${translatePart(m[2])}`;
  if ((s.length <= 80 || isList(s)) && !/[.!?]$/.test(s)) { const parts = split(s, /(,\s+)/); if (parts.length > 1) return joined(parts); }
  if (!/\s–\s/.test(s)) { const parts = split(s, /((?<=\p{L})–(?=\p{L}))/u); if (parts.length > 1) return joined(parts); }
  let n = 0;
  const k = s.replace(NUMBER, () => `{${n++}}`);
  if (capture) capture.push(k); else lacks(k);
  return localNumbers(s);
}

/** Number with the decimal sign of the language (a comma in Dutch and Swedish). @param {number|string} x */
export const dec = (x) => (language === DEFAULT_LANGUAGE ? String(x) : String(x).replace('.', ','));

/** Locale for toLocaleString and localeCompare. */
export const locale = () => ({ en: 'en-GB', nl: 'nl-NL', sv: 'sv-SE' })[language];
