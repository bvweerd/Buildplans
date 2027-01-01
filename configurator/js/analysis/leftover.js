// What can be made from the timber somebody has? Compares a stock with what every design needs at its default settings. That
// need is in configurator/timber.json (made by tools/timber.mjs), so no design has to be built for it; the cutting plan itself is
// the same as for the design on the screen.
import { makeCutPlan } from './lists.js';

/** At least this part of the timber (by value) has to be there to be worth showing as "nearly". */
const NEARLY = 0.5;
/** With little to show, the designs that use the most of the stock are still a help. */
const AT_LEAST = 6;

/** @typedef {Record<string, number[][]>} Need  "structural 45x95" → [length, count, angle A, angle B, width, strips]; "sheet plywood 12" → [width, length, count] */

/** What a design needs, in the short form of timber.json. @param {any[]} partsList @returns {Need} */
export function timberNeed(partsList) {
  const need = {}, add = (key, row) => (need[key] ??= []).push(row);
  for (const r of partsList) {
    if (r.kind === 'sheet') { add(`sheet ${r.sheet.kind} ${r.sheet.thickness}`, [Math.round(r.sheet.b), Math.round(r.sheet.l), r.count]); continue; }
    const row = [Math.round(r.length), r.count, r.angleA, r.angleB, r.w, r.strips > 1 ? r.strips : 0].map((x) => Math.round(x * 10) / 10);
    if (!row[5]) { row.length = 4; if (!row[3]) row.length = row[2] ? 3 : 2; }   // the usual piece: square ends
    add(`${r.group} ${r.section}`, row);
  }
  return need;
}

/** The short form back as the lines of a parts list, as far as the cutting plan reads them. @param {Need} need @returns {any[]} */
function partsOf(need) {
  return Object.entries(need).flatMap(/** @returns {any[]} */ ([key, rows]) => {
    const [group, section, thickness] = key.split(' '), name = '';
    if (group === 'sheet') return rows.map(([b, l, count]) => ({ kind: 'sheet', count, name, pos: 0, sheet: { kind: section, thickness: Number(thickness), b, l } }));
    return rows.map(([length, count, angleA = 0, angleB = 0, w = Number(section.split('x')[1] ?? section), strips = 0]) => ({ kind: 'beam', group, section, length, count, angleA, angleB, w, strips, name, pos: 0 }));
  });
}

const price = (plan) => [...plan.sections, ...plan.sheets].reduce((s, x) => s + x.price, 0);

/**
 * @typedef {{ id: string, buy: { section?: string, group?: string, sheet?: string, thickness?: number, count: number, length: number, width?: number }[], price: number, share: number, usedM: number }} Match
 * buy: still to get, the dearest first; price: what that costs (SEK); share: part of the value that is there; usedM: metres taken from the stock
 */

/** One design against the stock; null when nothing of the stock fits in it.
 * @param {string} id @param {Need} need @param {import('../core/catalogue.js').Catalogue} cat
 * @param {(import('./lists.js').StockBoard | import('./lists.js').StockSheet)[]} stock @returns {Match | null} */
export function matchDesign(id, need, cat, stock) {
  const there = new Set(stock.map((s) => ('size' in s ? s.size : `${s.sheet} ${s.thickness}`)));
  if (!Object.keys(need).some((k) => there.has(k.slice(k.indexOf(' ') + 1)))) return null;
  const parts = partsOf(need), plan = makeCutPlan(parts, cat, stock);
  if (!plan.stockUsed.length && !plan.sheets.some((s) => s.own)) return null;
  const toBuy = price(plan), full = price(makeCutPlan(parts, cat));
  const buy = [
    ...plan.sections.flatMap((s) => s.purchase.map((p) => ({ section: s.section, group: s.group, count: p.count, length: p.length, price: p.count * p.length * p.pricePerM / 1000 }))),
    ...plan.sheets.filter((s) => s.count).map((s) => ({ sheet: s.kind, thickness: s.thickness, count: s.count, length: s.format.l, width: s.format.b, price: s.price })),
  ].sort((a, b) => b.price - a.price);
  return { id, buy, price: toBuy, share: full > 0 ? 1 - toBuy / full : 1, usedM: plan.total.outStockM };
}

/** Everything there first (the most timber used on top), then nearly: the least to buy on top. @param {Match[]} matches */
export function sortMatches(matches) {
  const whole = matches.filter((m) => !m.buy.length).sort((a, b) => b.usedM - a.usedM);
  const rest = matches.filter((m) => m.buy.length).sort((a, b) => b.share - a.share);
  const enough = rest.filter((m) => m.share >= NEARLY).length;
  return { whole, nearly: rest.slice(0, Math.max(enough, AT_LEAST - whole.length)).sort((a, b) => a.price - b.price) };
}
