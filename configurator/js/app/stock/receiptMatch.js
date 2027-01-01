// Finds hardware of the catalogue by the name on a receipt: the Swedish and English name, and the name in the language of the page.
import { plain } from './receiptLines.js';

/** Words of at least four letters, and the numbers (sizes). @param {string} s */
function words(s) {
  const p = plain(s).replace(/×/g, 'x');
  return { words: [...new Set(p.match(/[a-z]{4,}/g) ?? [])], numbers: [...new Set(p.match(/\d+(?:[.,]\d+)?/g) ?? [])].filter((n) => Number(n) > 1) };
}
/** A receipt cuts words short, and Swedish and Dutch write words as one. @param {string} a on the receipt @param {string} b in the catalogue */
const alike = (a, b) => a === b || (a.length >= 5 && b.startsWith(a)) || (b.length >= 5 && a.startsWith(b)) || (b.length >= 6 && a.endsWith(b));
const letters = (/** @type {string[]} */ l) => l.reduce((n, w) => n + w.length, 0);

/** 0..1: the part of both names that agrees. @param {ReturnType<typeof words>} receipt @param {ReturnType<typeof words>} entry */
function score(receipt, entry) {
  const hit = entry.words.filter((w) => receipt.words.some((r) => alike(r, w))), used = receipt.words.filter((r) => entry.words.some((w) => alike(r, w)));
  if (!hit.length) return 0;
  const both = entry.numbers.filter((n) => receipt.numbers.includes(n)).length, all = Math.min(entry.numbers.length, receipt.numbers.length);
  return (letters(hit) + letters(used)) / (letters(entry.words) + letters(receipt.words)) * (all ? 0.6 + 0.4 * both / all : 0.9);
}

/**
 * @param {string} p plain text on the receipt @param {any} item what is known without the catalogue, with the name in `note`
 * @param {any} cat @param {(s: string) => string} t
 * @returns {{ items: any[], candidates: any[], why: import('./receipt.js').Why[] }} no items: only the name on the receipt, as a candidate
 */
export function matchHardware(p, item, cat, t) {
  const receipt = words(p), { note: _, ...rest } = item;
  /** @type {{ id: string, s: number }[]} */ const found = [];
  for (const [id, h] of Object.entries(/** @type {Record<string, any>} */ (cat.fix.hardware))) {
    // the first part of a name: "Swivel castor 50 mm with brake, polyurethane tread, 200 kg" is long
    const s = Math.max(...[h.name_sv, h.name, t(h.name)].filter(Boolean).map((n) => score(receipt, words(n.split(/,| – | \(/)[0]))));
    if (s >= 0.45) found.push({ id, s });
  }
  found.sort((a, b) => b.s - a.s);
  const best = found.slice(0, 4).map((x) => ({ ...rest, id: x.id }));
  if (!best.length) return { items: [], candidates: [item], why: Array.of('unknown') };
  // sure: the whole name is there, not only the start of a word, and no size that this article does not have
  const h = cat.fix.hardware[found[0].id], whole = [h.name_sv, h.name, t(h.name)].filter(Boolean);
  const exact = whole.some((n) => { const first = words(n.split(/,| – | \(/)[0]).words; return first.length > 0 && first.every((w) => receipt.words.includes(w)); });
  const sizes = new Set(whole.flatMap((n) => words(n).numbers)), fits = (p.match(/\d+(?:[.,]\d+)?(?=\s?(?:mm|cm|m|kg|x)\b|x)|(?<=x\s?)\d+/g) ?? []).every((n) => sizes.has(n));
  const clear = found[0].s >= 0.85 && found[0].s - (found[1]?.s ?? 0) >= 0.1 && exact && fits;
  return { items: [best[0]], candidates: [...best.slice(1), item], why: clear ? [] : Array.of('match') };
}
