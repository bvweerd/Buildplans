// One style for matching furniture: legs, apron, handles and finish. It uses only settings a design already has: a design without
// such a setting keeps its own. Pure (no DOM).
import { defaultParams } from '../../calculate.js';

/** @typedef {{ leg?: string, apron?: string, pulls?: string, finish?: string }} Style  a part that is not there: as the design has it */
/** @typedef {{ id: 'leg' | 'apron', wanted: string, got: string }} Swap */

/** @type {(keyof Style)[]} */
export const PARTS = ['leg', 'apron', 'pulls', 'finish'];
export const LEGS = ['45x45', '45x70', '70x70', '95x95'];
export const APRONS = ['21x43', '21x69', '21x95', '45x70', '45x95', '45x120'];
/** Furniture that goes together in a room. */
export const PIECES = ['diningTable', 'diningBench', 'chair', 'sideboard', 'coffeeTable', 'sideTable', 'tvUnit', 'bookcase', 'consoleTable', 'hallBench', 'stool', 'desk', 'bedFrame', 'nightstand', 'chestOfDrawers', 'wardrobe'];

/** Values this design offers for a part of the style; none: no such setting. */
function offered(design, id, cat) {
  const def = design.parameters.find((p) => p.id === id);
  if (!def) return [];
  const all = id === 'finish' ? cat.finishes(design.outside) : def.options, own = { leg: LEGS, apron: APRONS }[id];
  return all.map((o) => o.value).filter((v) => !own || own.includes(v));
}
/** The setting plays a part now (a cabinet without doors has no handles). */
const applies = (design, id, p) => { const def = design.parameters.find((x) => x.id === id); return !!def && (!def.isVisible || def.isVisible(p)); };

/** The style of a design as it is set now. @returns {Style} */
export function styleOf(design, params, cat) {
  const p = { ...defaultParams(design), ...params };
  return Object.fromEntries(PARTS.filter((id) => applies(design, id, p) && offered(design, id, cat).includes(p[id])).map((id) => [id, p[id]]));
}

/** Only known values; storage or another version can hold anything. @returns {Style} */
export function cleanStyle(x, cat) {
  const known = { leg: LEGS, apron: APRONS, pulls: ['steel', 'wood', 'knob'], finish: [false, true].flatMap((o) => cat.finishes(o).map((f) => f.value)) };
  return Object.fromEntries(PARTS.filter((id) => known[id].includes(x?.[id])).map((id) => [id, x[id]]));
}

/** What is wrong with a result, without the numbers in it. @returns {string[]} */
const faults = (res) => [...res.model.messages.filter((m) => m.type !== 'info'), ...res.verify.messages.filter((m) => m.type === 'error')].map((m) => m.text)
  .concat(res.model.adjustments ?? []).map((text) => String(text).replace(/\d+([.,]\d+)?/g, '#'));

const apart = (/** @type {string} */ a, /** @type {string} */ b) => { const [p, q] = [a, b].map((s) => s.split('x').map(Number)); return Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]); };

/**
 * Puts the style on a design. Legs and aprons must also be strong enough and fit together there: when the size of the style gives
 * a fault the design did not have, the nearest size that does not is used.
 * @param {any} design @param {Record<string, any>} params @param {Style} style @param {any} cat
 * @param {(params: Record<string, any>) => any} compute result of calculate() for these settings
 * @returns {{ params: Record<string, any>, swaps: Swap[], used: (keyof Style)[] }} used: the parts of the style this design has
 */
export function dress(design, params, style, cat, compute) {
  const now = { ...defaultParams(design), ...params }, out = { ...now };
  const used = PARTS.filter((id) => style[id] && applies(design, id, now)
    && (id === 'leg' || id === 'apron' ? offered(design, id, cat).length : offered(design, id, cat).includes(style[id])));   // a size has a nearest one, a finish has not
  for (const id of /** @type {const} */ (['pulls', 'finish'])) if (used.includes(id)) out[id] = style[id];
  const sizes = /** @type {('leg' | 'apron')[]} */ (used.filter((id) => id === 'leg' || id === 'apron'));
  if (!sizes.length) return { params: out, swaps: [], used };
  const had = new Set(faults(compute(now)));
  const want = { leg: style.leg ?? now.leg, apron: style.apron ?? now.apron };
  const values = (id) => (APRONS.includes(want[id]) || LEGS.includes(want[id]) ? offered(design, id, cat) : []);
  const legs = values('leg'), aprons = values('apron');
  /** a size the style does not ask for only moves when nothing else works */
  const cost = (id, v) => (v === undefined ? 0 : apart(v, want[id]) * (style[id] ? 1 : 1.5));
  const tries = (legs.length ? legs : [undefined]).flatMap((leg) => (aprons.length ? aprons : [undefined]).map((apron) => ({ leg, apron, cost: cost('leg', leg) + cost('apron', apron) })))
    .sort((a, b) => a.cost - b.cost);
  for (const { leg, apron } of tries) {
    const p = { ...out, ...(leg && { leg }), ...(apron && { apron }) };
    if (faults(compute(p)).some((f) => !had.has(f))) continue;
    return { params: p, used, swaps: sizes.filter((id) => p[id] !== style[id]).map((id) => ({ id, wanted: style[id], got: p[id] })) };
  }
  return { params: out, used, swaps: sizes.filter((id) => out[id] !== style[id]).map((id) => ({ id, wanted: style[id], got: out[id] })) };
}
