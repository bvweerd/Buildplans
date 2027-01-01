// Can you still get at the screw? A head that lies behind a part which an earlier step of the picture manual has already fitted
// cannot be driven: the order has to change, or the place of the screw.
import { inside } from '../core/geo.js';
import { makeSteps } from './manual.js';

/** Behind the head this must be free, in mm: the head itself, the bit, and a short drill. */
const BACK = [3, 25, 70];

/**
 * res: result of calculate(). Returns [{ screw, part, back, step, earlier }]: the covered screw, the part that covers it, how far behind
 * the head, and the steps in which the screw is driven and the covering part is fitted. A screw through an access hole (its label
 * names the hole) is left out, and a part that was assembled flat is only looked at on its own. Within one assembly a part that
 * nothing joins to these yet does not count either: two walls of a box are each made flat on the table, before the ends join them.
 * @param {any} res
 */
export function coveredScrews(res) {
  const { model } = res, step = new Map();
  for (const [i, s] of makeSteps(res).entries()) if (s.kind !== 'place') for (const p of s.parts ?? []) step.set(p, i + 1);
  const near = (/** @type {any} */ p, /** @type {number[]} */ q) => p._bb.every((/** @type {number[]} */ [lo, hi], /** @type {number} */ i) => q[i] > lo + 0.5 && q[i] < hi - 0.5) && inside(p, q, -0.5);
  const found = [];
  /** Parts joined to `from` by what earlier steps than `when` have driven or glued. */
  let links = /** @type {{ parts: any[], when: number }[] | null} */ (null);
  const joined = (/** @type {any[]} */ from, /** @type {number} */ when) => {
    links ??= [...model.fastening.map((/** @type {any} */ f) => { const L = f.L ?? f.clamp ?? 0; return model.parts.filter((/** @type {any} */ p) => [4, L / 3, L / 2, L - 6].some((t) => near(p, f.pos.map((/** @type {number} */ v, /** @type {number} */ i) => v + f.dir[i] * t)))); }), ...(model.glueSeams ?? []).map((/** @type {any} */ n) => [n.a, n.b])]
      .map((parts) => ({ parts, when: Math.max(0, ...parts.map((/** @type {any} */ p) => step.get(p) ?? 0)) }));
    const all = new Set(from), before = links.filter((l) => l.when < when);
    for (let n = 0; n !== all.size;) { n = all.size; for (const l of before) if (l.parts.some((p) => all.has(p))) for (const p of l.parts) all.add(p); }
    return all;
  };
  for (const screw of model.fastening) {
    if (screw.kind !== 'screw' || /\bhole\b/.test(screw.label ?? '')) continue;
    const at = (/** @type {number} */ t) => screw.pos.map((/** @type {number} */ v, /** @type {number} */ i) => v + screw.dir[i] * t);
    const own = model.parts.filter((/** @type {any} */ p) => near(p, at(4)) || near(p, at(screw.L - 6)));
    if (!own.length) continue;
    const when = Math.max(...own.map((/** @type {any} */ p) => step.get(p) ?? 0));
    const groups = new Set(own.map((/** @type {any} */ p) => p.assembly?.[0] ?? p)), flat = groups.size === 1 && own[0].assembly ? own[0].assembly[0] : null;
    const hits = BACK.flatMap((back) => model.parts.filter((/** @type {any} */ p) => !own.includes(p) && (flat === null || p.assembly?.[0] === flat) && (step.get(p) ?? 0) < when && near(p, at(-back))).map((/** @type {any} */ part) => ({ screw, part, back, step: when, earlier: step.get(part) ?? 0 })));
    const made = hits.length && groups.size === 1 && own[0].assembly ? joined(own, when) : null;
    const hit = hits.find((h) => !made || h.part.assembly?.[0] !== own[0].assembly[0] || made.has(h.part));
    if (hit) found.push(hit);
  }
  return found;
}
