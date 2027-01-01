// What a carpenter trips over: a leaf that cannot turn, a castor whose plate has no timber behind its holes,
// a fastener that is named but not bought, an indoor screw outdoors. Each rule gives a list, so it can also be run over all designs:
//   node -e "import('./tests/fasteners.test.mjs').then((m) => m.list())"
import test from 'node:test';
import assert from 'node:assert/strict';
import { designs, runDesign, search } from '../tools/lib.mjs';
import { add, cross, dot, inside, mul, sub } from '../configurator/js/core/geo.js';
import { HOLES } from '../configurator/js/blocks/castor.js';

/** Categories (and single designs) that have been gone through with these rules; extend it with what you check. */
const CATEGORIES = ['Workshop', 'Garden furniture'];

const key = (/** @type {number[]} */ p) => p.map((v) => Math.round(v)).join(' ');

/** Screw holes of a castor plate that do not land in timber. */
export const looseCastors = (m) => (m.hardwareItems ?? []).filter((h) => h.id === 'castor100').filter((h) => {
  const side = cross(h.n, h.as);
  return [-1, 1].some((i) => [-1, 1].some((j) => { const p = add(add(h.pos, mul(h.n, -8)), add(mul(h.as, (i * HOLES[0]) / 2), mul(side, (j * HOLES[1]) / 2))); return !m.parts.some((d) => inside(d, p, 0)); }));
}).map((h) => `castor at ${key(h.pos)}`);

/** Lock nuts and wing nuts that are named on a bolt but not bought. */
export const missingNuts = (m) => m.fastening.filter((f) => f.kind === 'bolt' && !f.nut && /(lock|wing) nut/.test(f.label) && !m.other.some((a) => /^(wing|lock)Nut/.test(a.id))).map((f) => f.label);

/** Wall screws that are drawn as holes but not on the shopping list. */
export function missingWallScrews(m) {
  const holes = (m.holes ?? []).filter((h) => /^wall(:| screw)/.test(h.label ?? '')).length;
  const bought = m.other.filter((a) => /^(house|wall|ledger)Screw/.test(a.id)).reduce((n, a) => n + a.count, 0);
  return holes > bought ? [`${holes} wall holes, ${bought} wall screws`] : [];
}

/** Screws for indoors in a design that stands outside. */
export const indoorScrews = (m, design) => (design.outside === true ? m.fastening.filter((f) => f.type === 'woodScrew').map((f) => f.label) : []);

/** Screws that hold less than 2 × their diameter in the last part. */
export const shortBite = (m) => m.fastening.filter((f) => f.kind === 'screw').filter((f) => {
  const at = (x) => add(f.pos, mul(f.dir, x)), last = m.parts.filter((d) => inside(d, at(f.L - 1), 0.2));
  if (!last.length) return false;                           // into a wall or a bought part
  let bite = 1;
  while (bite < f.L && last.some((d) => inside(d, at(f.L - 1 - bite), 0.2))) bite++;
  return bite < 2 * f.d;
}).map((f) => `${f.label} ${f.d}×${f.L}`);

const RULES = { looseCastors, missingNuts, missingWallScrews, indoorScrews, shortBite };

/** Prints what the rules find, over all designs. */
export function list(only = designs) {
  for (const d of only) { const { model } = runDesign(d, {}); for (const [name, rule] of Object.entries(RULES)) { const l = rule(model, d); if (l.length) console.log(`${d.id} [${d.category}] ${name}: ${l.length} × ${[...new Set(l)].slice(0, 3).join(' | ')}`); } }
}

for (const d of designs.filter((q) => CATEGORIES.includes(q.category))) test(`${d.id}: fasteners fit and are on the list`, () => {
  const { model } = runDesign(d, {});
  for (const [name, rule] of Object.entries(RULES)) assert.deepEqual([...new Set(rule(model, d))], [], name);
});

/** Points inside a part, on a grid. */
function points(d, step = 15) {
  const all = [...d.lower, ...d.upper], lo = [0, 1, 2].map((i) => Math.min(...all.map((p) => p[i]))), hi = [0, 1, 2].map((i) => Math.max(...all.map((p) => p[i])));
  const axis = (i) => { const n = Math.max(2, Math.ceil((hi[i] - lo[i]) / (hi[i] - lo[i] > 300 ? 60 : step))); return Array.from({ length: n + 1 }, (_, k) => lo[i] + 1 + (k * (hi[i] - lo[i] - 2)) / n); };
  return axis(0).flatMap((x) => axis(1).flatMap((y) => axis(2).map((z) => [x, y, z]))).filter((p) => inside(d, p, -0.5));
}
const turn = (p, o, a, t) => { const v = sub(p, o), c = Math.cos(t), s = Math.sin(t); return add(o, add(add(mul(v, c), mul(cross(a, v), s)), mul(a, dot(a, v) * (1 - c)))); };

/** Parts that the leaf on hinge group `group` runs into on its way to `angle` degrees. moves: names of its parts; filter: on which side. */
function runsInto(model, { group, moves, where = () => true, angle, without = /^$/ }) {
  const h = model.hardwareItems.find((q) => q.group === group), leaf = model.parts.filter((d) => moves.test(d.name) && where(d)), rest = model.parts.filter((d) => !leaf.includes(d) && !without.test(d.name) && !d.hardware), hit = new Set();
  assert.ok(h && leaf.length, `hinge ${group}`);
  const pts = leaf.flatMap((d) => points(d));
  for (let a = 5; a <= Math.abs(angle); a += 5) for (const p of pts) { const q = turn(p, h.pin, h.hingeAxis, (Math.sign(angle) * a * Math.PI) / 180); for (const d of rest) if (inside(d, q, -1)) hit.add(`${d.name} at ${a}°`); }
  return [...hit];
}

test('fold-down bench: the gates turn in against the wall and the top hangs down', () => {
  const { model } = runDesign(search('foldDownBench'), {}), gate = /^Gate (stile|arm)|^Knee brace/, x = (d) => [...d.lower, ...d.upper].reduce((q, p) => q + p[0], 0);
  for (const s of [-1, 1]) assert.deepEqual(runsInto(model, { group: `gate ${s}`, moves: gate, where: (d) => x(d) * s > 0, angle: -90 * s, without: /^(Bench top board|Top bearer|Gate stop)/ }), []);
  assert.deepEqual(runsInto(model, { group: 'top', moves: /^(Bench top board|Top bearer|Gate stop)/, angle: 90, without: gate }), []);
});

test('wall folding table: the top folds down in front of the wall rail', () => {
  const { model } = runDesign(search('wallFoldingTable'), {});
  assert.deepEqual(runsInto(model, { group: 'top', moves: /^(Ledge|Top board)/, angle: 90 }), []);
});
