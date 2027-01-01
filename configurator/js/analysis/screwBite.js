// Screws that hold too little: how far a screw goes into the part behind the one under its head. Pure; used by
// tests/screwBite.test.mjs and tools/shortbites.mjs.
import { add, inside, mul, spaceIndex } from '../core/geo.js';
import { isSteel, woodParts } from '../core/model.js';
import { biteNeeded } from '../core/strength.js';

export { biteNeeded };

const STEP = 0.5;

/**
 * Length of timber along a ray from `from` to `to` (mm) inside `part`.
 * @param {any} part @param {number[]} pos @param {number[]} dir
 */
function along(part, pos, dir, from, to) {
  let n = 0;
  for (let k = from + STEP / 2; k < to; k += STEP) { if (inside(part, add(pos, mul(dir, k)), 0.2)) n += STEP; else if (n) break; }
  return n;
}

/**
 * Screws whose grip beyond the part under their head is less than they need. Several thin parts behind each other count
 * together (a batten on a stud); a screw with glue only clamps until the glue holds.
 * @param {any} model
 * @returns {{ screw: any, head: any, point: any, bite: number, need: number }[]}
 */
export function shortBites(model) {
  const parts = woodParts(model).filter((d) => !isSteel(d)), idx = spaceIndex(parts), out = [];
  for (const f of model.fastening) {
    if (f.kind !== 'screw' || /glue/i.test(f.label ?? '')) continue;
    const head = idx.at(add(f.pos, mul(f.dir, 1)));
    const point = idx.at(add(f.pos, mul(f.dir, f.L - 1)), 0.6, head);
    if (!head || !point) continue;                            // rule 3 reports these
    const bite = f.L - along(head, f.pos, f.dir, 0, f.L), need = biteNeeded(f.d, along(point, f.pos, f.dir, 0, f.L + 200));
    if (bite < need - 1) out.push({ screw: f, head, point, bite, need });
  }
  return out;
}
