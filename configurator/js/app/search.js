// Search through the designs, shared by the gallery and the configurator: pure functions, no DOM, nothing leaves the page.
// A design is found on its names, the words of searchWords.js and its category, in English, Dutch and Swedish at once.
// Accents and capitals do not count; a word is found by its start, by the last part of a compound ("bänk" →
// "trädgårdsbänk") and with a small typing error; names rank first.
import { SEARCH_WORDS, CATEGORY_WORDS } from './searchWords.js';

/** Comparable text: small letters without accents (å ä ö ë é), only letters and digits. @param {unknown} s */
export const fold = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/\p{M}|['’]/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** Name of a category in the address bar: does not change with the language. @param {string} category */
export const slug = (category) => fold(category).replace(/ /g, '-');

/** Words that say nothing about the thing ("bench for the garden"). Left out when other words remain. */
const SMALL = new Set('a an and or the for with of on to in my de het een en of voor met van op aan mijn ett och eller för med till på i min'.split(' ').map(fold));

/** How much a field counts: its name, a synonym or what comes after "with" in a name, its category. */
const NAME = 1, WORD = 0.75, EXTRA = 0.6, CATEGORY = 0.4;
/** "Wardrobe with doors" is a wardrobe, not a door. */
const WITH = / (?:with|met|med) /;
/** A match below this is a guess (a typing error): shown only when nothing matches properly. */
const SURE = 40;

/** Number of letters to change, add, drop or swap (Damerau), at most `max` + 1. @param {string} a @param {string} b @param {number} max */
export function distance(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let before = [], prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      let d = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d = Math.min(d, before[j - 2] + 1);
      row[j] = d;
    }
    before = prev; prev = row;
  }
  return Math.min(prev[b.length], max + 1);
}

/** How well a typed word fits a word of a design: 0 = not at all, 100 = the same. @param {string} q @param {string} w */
export function fit(q, w) {
  if (q === w) return 100;
  if (w.startsWith(q)) return 72;   // less than a synonym typed in full (100 × WORD)
  if (q.length >= 3 && w.endsWith(q)) return 65;
  if (w.length >= 4 && q.length - w.length <= 2 && q.startsWith(w)) return 60;   // plural and other endings
  if (q.length >= 4 && w.includes(q)) return 50;
  if (q.length < 4 || w.length < 4 || (q.length < 6 && q[0] !== w[0])) return 0;
  const max = q.length >= 8 ? 2 : 1, whole = distance(q, w, max);
  if (whole <= max) return 40 - 5 * whole;
  if (q.length >= 5 && w.length > q.length && (distance(q, w.slice(0, q.length), 1) <= 1 || distance(q, w.slice(-q.length), 1) <= 1)) return 20;   // while typing
  return 0;
}

/** The words as written, with their accents. @param {unknown} s */
const typedWords = (s) => String(s ?? '').toLowerCase().normalize('NFC').split(/[^\p{L}\p{N}]+/u).filter(Boolean);
/** A word typed with an accent counts less where it is only written without: "bänk" is a bench before a Dutch "bank" (sofa). */
const WITHOUT_ACCENT = 0.6;

/** A design as the search sees it. @typedef {{ id: string, name: string, sv?: string, local?: string, category: string }} Item */

/** Prepares the words of the designs once. @template {Item} T @param {T[]} items */
export function makeSearch(items) {
  const index = items.map((item) => {
    const own = SEARCH_WORDS[item.id], category = CATEGORY_WORDS[item.category];
    const names = [item.local, item.name, item.sv], words = [];
    for (const list of Object.values(own ?? {})) { const [first, ...rest] = list.split(','); names.push(first); words.push(...rest); }
    /** @type {Map<string, number>} word → the most it counts */
    const weights = new Map();
    const add = (texts, weight) => { for (const text of texts) for (const w of fold(text).split(' ')) if (w && weight > (weights.get(w) ?? 0)) weights.set(w, weight); };
    const parts = names.map((x) => ` ${fold(x)} `.split(WITH));
    add(parts.map((x) => x[0]), NAME); add(parts.flatMap((x) => x.slice(1)), EXTRA); add(words, WORD); add([item.category, ...Object.values(category ?? {}).flatMap((x) => x.split(','))], CATEGORY);
    const written = new Set([...names, ...words].flatMap(typedWords));
    return { item, weights: [...weights], written, names: names.map(fold).filter(Boolean) };
  });

  /** Best score of one typed word in a design: [points with weight, fit of that word]. */
  const best = (q, weights) => {
    let points = 0, sure = 0;
    for (const [w, weight] of weights) {
      const f = fit(q, w);
      if (f * weight > points) points = f * weight;
      if (f > sure) sure = f;
    }
    return [points, sure];
  };
  /** A compound that is not listed, made of two words that are: "hen|house", "tuin|tafel", "kippen|hok". */
  const compound = (q, weights) => {
    for (let i = 3; i <= q.length - 3; i++) {
      const head = q.slice(i), starts = [q.slice(0, i), ...(q[i - 1] === 's' ? [q.slice(0, i - 1)] : [])];
      const points = (x) => Math.max(0, ...weights.map(([w, weight]) => (w === x ? weight : 0)));
      const a = Math.max(...starts.map(points)), b = points(head);
      if (a && b) return 45 * Math.min(a, b);
    }
    return 0;
  };

  /**
   * The designs that match every word, best first. An empty question gives nothing: the caller shows everything.
   * @param {string} question @returns {T[]}
   */
  return (question) => {
    const all = fold(question).split(' ').filter(Boolean);
    const typed = all.filter((w) => !SMALL.has(w)).length ? all.filter((w) => !SMALL.has(w)) : all;
    if (!typed.length) return [];
    const whole = all.join(' ');
    const accented = new Map(typedWords(question).filter((w) => w.normalize('NFD').length > w.length).map((w) => [fold(w), w]));
    const hits = [];
    for (const { item, weights, written, names } of index) {
      let score = 0, sure = true;
      for (const q of typed) {
        let [points, f] = best(q, weights);
        if (f < SURE && q.length >= 6) { const c = compound(q, weights); if (c) { points = Math.max(points, c); f = SURE + 5; } }
        if (!points) { score = -1; break; }
        const spelled = accented.get(q);
        if (spelled && ![...written].some((w) => w.includes(spelled))) points *= WITHOUT_ACCENT;
        score += points; sure &&= f >= SURE;
      }
      if (score < 0) continue;
      // the whole question is (the start of) a name; not when its accents are different
      if ([...accented.values()].every((w) => [...written].some((x) => x.includes(w)))) {
        const said = [whole, whole.replace(/ /g, '')];   // "green house" is also "greenhouse"
        if (said.some((q) => names.includes(q))) score += 100; else if (said.some((q) => names.some((n) => n.startsWith(`${q} `)))) score += 30;
      }
      hits.push({ item, score, sure });
    }
    const real = hits.some((h) => h.sure) ? hits.filter((h) => h.sure) : hits;
    const title = (x) => x.local ?? x.name;
    return real.sort((a, b) => b.score - a.score || title(a.item).length - title(b.item).length || title(a.item).localeCompare(title(b.item))).map((h) => h.item);
  };
}
