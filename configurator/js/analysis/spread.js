// Screws that run into each other, from two sides or crossing in a corner. Every joint is laid out on its own, so two joints that
// share a part often want the same spot. spreadScrews moves one of the two a few mm aside, as a carpenter does; runs after building.

import { add, dot, inside, lineDistance, mul, spaceIndex, sub } from '../core/geo.js';
import { woodParts } from '../core/model.js';
import { runsInto } from './verify.js';

/** The core of a wood screw is some 0.7 of its nominal size; closer than that the steel itself meets. */
const CORE = 0.7, CELL = 80, STEP = 25;
/** How far a screw may move, in mm, and how far it then stays from the edges of its parts and from the other screws. */
const SHIFTS = [4, 5, 6, 7, 8, 10, 12, 14, 17, 20, 24, 28], EDGE = 6, ROOM = 1;
/** When neither screw of a pair finds such a place: a little closer to an edge or to another screw. */
const TIGHT = { shifts: SHIFTS, edge: 3, room: 0.3 }, NORMAL = { shifts: SHIFTS, edge: EDGE, room: ROOM };
/** Behind the head this stays as free as it was (a bit and a short drill). */
const BEHIND = [3, 25, 70];

const long = (/** @type {any} */ f) => f.clamp ?? f.L;
const distance = (/** @type {any} */ f, /** @type {any} */ g) => lineDistance(f.pos, f.dir, long(f), g.pos, g.dir, long(g));
const at = (/** @type {number[]} */ pos, /** @type {any} */ f, /** @type {number} */ k) => add(/** @type {any} */ (pos), mul(f.dir, k));
const meets = (/** @type {any} */ f, /** @type {any} */ g) => distance(f, g) < (CORE * (f.d + g.d)) / 2;

/** Fasteners by place: every one in the cells that its shaft passes, and the neighbours asked along with it. @param {any[]} list */
function shaftIndex(list) {
  const cells = new Map(), where = new Map();
  const cell = (/** @type {number} */ v) => Math.floor(v / CELL) + 65536;   // three of these in one number stay exact
  const keys = (/** @type {any} */ f, reach = 0) => {
    const out = new Set(), L = long(f), n = Math.ceil(L / STEP), [px, py, pz] = f.pos, [dx, dy, dz] = f.dir;
    for (let i = 0; i <= n; i++) {
      const k = (i * L) / n, x = px + dx * k, y = py + dy * k, z = pz + dz * k, x1 = cell(x + reach), y0 = cell(y - reach), y1 = cell(y + reach), z0 = cell(z - reach), z1 = cell(z + reach);
      for (let a = cell(x - reach); a <= x1; a++) for (let b = y0; b <= y1; b++) for (let c = z0; c <= z1; c++) out.add((a * 131072 + b) * 131072 + c);
    }
    return out;
  };
  const put = (/** @type {any} */ f) => { const k = keys(f); where.set(f, k); for (const c of k) (cells.get(c) ?? cells.set(c, new Set()).get(c)).add(f); };
  for (const f of list) put(f);
  return {
    near: (/** @type {any} */ f) => { const out = new Set(); for (const c of keys(f, STEP)) for (const g of cells.get(c) ?? []) if (g !== f) out.add(g); return out; },
    /** f moved: from its old cells to the new ones. */
    moved: (/** @type {any} */ f) => { for (const c of where.get(f)) cells.get(c).delete(f); put(f); },
  };
}

/** Pairs of screws whose steel meets. @param {any} model @returns {[any, any][]} */
export function screwClashes(model) {
  const all = model.fastening.filter((/** @type {any} */ f) => f.kind === 'screw' && f.pos && f.dir), order = new Map(all.map((/** @type {any} */ f, /** @type {number} */ i) => [f, i])), index = shaftIndex(all), out = [];
  for (const f of all) for (const g of index.near(f)) if (order.get(g) > order.get(f) && meets(f, g)) out.push([f, g]);
  return /** @type {[any, any][]} */ (out);
}

/** Parts within 60 mm of the shaft, or of the room behind its head (spaceIndex counts that margin itself). @param {any} idx @param {any} f */
function partsAlong(idx, f) {
  const out = new Set();
  for (let k = -BEHIND[BEHIND.length - 1]; k < f.L + 50; k += 50) for (const d of idx.candidates(at(f.pos, f, Math.min(k, f.L)), -0.5)) out.add(d);
  return [...out];
}

/** Moves one screw of every pair that meets aside. Returns how many moved; what finds no place stays (tests/crossings.test.mjs). @param {any} model */
export function spreadScrews(model) {
  const pairs = screwClashes(model);
  if (!pairs.length) return 0;
  const parts = woodParts(model), idx = spaceIndex(parts), index = shaftIndex(model.fastening.filter((/** @type {any} */ f) => f.pos && f.dir));
  const holes = shaftIndex((model.holes ?? []).map((/** @type {any} */ h) => ({ ...h, L: h.L || 1 })));
  let moved = 0;
  /** Nearest free place of f: { f, pos, cost }; null when there is none. */
  const place = (/** @type {any} */ f, { shifts, edge: margin, room } = NORMAL) => {
    const owners = [...new Set(Array.from({ length: Math.ceil(f.L / 4) }, (_, i) => idx.at(at(f.pos, f, 1 + i * 4), -0.2)))].filter(Boolean);
    const head = idx.at(at(f.pos, f, 1)), recv = idx.at(at(f.pos, f, f.L - 1), 0.6);
    if (!head || !recv) return null;
    const sides = /** @type {any[]} */ ([head.U, head.V, head.n, recv.U, recv.V, recv.n]).filter((a, i, l) => Math.abs(dot(a, f.dir)) < 0.35 && l.findIndex((c) => Math.abs(dot(c, a)) > 0.99) === i);
    const near = [...index.near(f)], bores = [...holes.near(f)], covered = BEHIND.map((k) => idx.somewhere(at(f.pos, f, -k), -0.5));
    const edge = (/** @type {any} */ d, /** @type {any} */ p, /** @type {any} */ a) => { let k = 0; while (k < margin && inside(d, add(p, mul(a, k + 1)), 0)) k++; return k; };
    // only what lies within reach of the largest shift; the questions that fail most often first
    const reach = (/** @type {any} */ o) => distance(f, o) < shifts[shifts.length - 1] + (f.d + o.d) / 2 + 2 * room, shafts = near.filter(reach), drilled = bores.filter(reach);
    const others = partsAlong(idx, f).filter((d) => !owners.includes(d));
    const spots = sides.flatMap((o) => [o, mul(o, -1)]).flatMap((a) => /** @type {[any, number][]} */ ([[head, 1], [recv, f.L - 1]]).map(([d, k]) => ({ a, d, k, was: edge(d, at(f.pos, f, k), a) })));
    const fits = (/** @type {any} */ pos) => {
      const g = { ...f, pos };
      for (const o of shafts) if (distance(g, o) < (f.d + o.d) / 2 + room) return false;
      for (const h of drilled) if (runsInto(g, h) > -room) return false;
      for (const { a, d, k, was } of spots) if (was && !inside(d, add(at(pos, f, k), mul(a, was)), 0)) return false;
      for (const { a, d, k, was } of spots) if (edge(d, at(pos, f, k), a) < was) return false;
      for (let k = 2; k < f.L - 1; k += 3) { const p = at(pos, f, k); if (!owners.some((d) => inside(d, p, 0.3)) || others.some((x) => inside(x, p, -0.5))) return false; }
      return !BEHIND.some((k, i) => !covered[i] && [...owners, ...others].some((d) => inside(d, at(pos, f, -k), -0.5)));
    };
    // a head in sight stays in its row when the other screw can go
    const stay = head.visible || f.type === 'deckScrew' || /cladding|boarding|in line/.test(f.label ?? '') ? 30 : 0, middle = (/** @type {any} */ a) => dot(sub(/** @type {any} */ (head.origin ?? f.pos), f.pos), a);
    const ways = sides.flatMap((a) => (middle(a) < 0 ? [mul(a, -1), a] : [a, mul(a, -1)])), slant = ways.flatMap((a, i) => ways.slice(i + 1).filter((c) => Math.abs(dot(a, c)) < 0.3).map((c) => mul(add(a, c), 0.7)));
    for (const d of shifts) for (const a of [...ways, ...slant]) { const pos = add(f.pos, mul(a, d)); if (fits(pos)) return { f, pos, cost: d + stay }; }
    return null;
  };
  for (let turn = 0, left = pairs; turn < 3 && left.length; turn++, left = left.filter(([f, g]) => meets(f, g))) for (const [f, g] of left) {
    if (!meets(f, g)) continue;                              // solved by an earlier move
    const best = [NORMAL, TIGHT].reduce((/** @type {any} */ found, how) => found ?? [place(f, how), place(g, how)].filter((x) => x !== null).sort((x, y) => x.cost - y.cost)[0], undefined);
    if (!best) continue;
    best.f.pos = best.pos; best.f.spread = true; index.moved(best.f); moved++;
  }
  return moved;
}
