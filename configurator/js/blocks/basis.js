// Basic blocks: local axes, fixing boards to whatever is behind them, and panels of boards. The guards of CLAUDE.md are
// built in:
//  - boards fill a face exactly (whole boards, the last one ripped; or all equal);
//  - every board is fixed to every part behind it, with 2 screws per crossing where possible;
//  - screwed from the inside by default (through the corner cleat, rail or post), so no screw heads in the visible face;
//  - a screw head that a block or batten would cover moves along until a screwdriver can reach it;
//  - screw length such that the point stays ≥ 6 mm below the visible face.
import { inside, boundsOf, norm, clip, lineDistance } from '../core/geo.js';
import { parseSize } from '../core/catalogue.js';
import { distributeBoards } from './distribute.js';
import { clearHead } from './headRoom.js';
import { screwType } from './parameters.js';

const dot = (a, c) => a[0] * c[0] + a[1] * c[1] + a[2] * c[2];

/**
 * Local axes: u and v horizontal (parallel to the world axes), z up.
 * const A = axes(b, { o: [x, y, z], u: [1, 0, 0], v: [0, 1, 0] });
 * A.block('Rail', '45x70', [u0, v0, z0], [u1, v1, z1]);
 */
export function axes(b, { o = [0, 0, 0], u = [1, 0, 0], v = [0, 1, 0], w = null } = {}) {
  const Z = w ?? [0, 0, 1];                                // w: third axis (up by default; sloping for a backrest)
  const p = (a, c, z) => [0, 1, 2].map((i) => o[i] + a * u[i] + c * v[i] + z * Z[i]);
  const d = (a, c, z) => [0, 1, 2].map((i) => a * u[i] + c * v[i] + z * Z[i]);
  const rel = (q) => [q[0] - o[0], q[1] - o[1], q[2] - o[2]];
  const A = {
    b, p, d,
    uOf: (q) => dot(rel(q), u), vOf: (q) => dot(rel(q), v), zOf: (q) => (w ? dot(rel(q), Z) : q[2] - o[2]),
    block(name, size, a, c, extra = {}) {
      const P1 = p(...a), P2 = p(...c);
      return b.block({ name, section: size, min: P1.map((x, i) => Math.min(x, P2[i])), max: P1.map((x, i) => Math.max(x, P2[i])), ...extra });
    },
    part(name, size, poly, n, as, extra = {}) {
      return b.part({ name, section: size, poly: poly.map((q) => p(...q)), n: d(...n), as: norm(d(...as)), ...extra });
    },
    screw(pos, dir, o2) { return b.screw({ pos: p(...pos), dir: norm(d(...dir)), ...o2 }); },
    hole(pos, dir, o2) { return b.hole({ pos: p(...pos), dir: norm(d(...dir)), ...o2 }); },
    /** extent [min, max] of a part along a local axis ('u' | 'v' | 'z') */
    extent(part, as) { const f = A[as + 'Of']; const xs = [...part.lower, ...part.upper].map(f); return [Math.min(...xs), Math.max(...xs)]; },
    /** new axes within these (shifted and/or with another u/v direction) */
    sub({ o: o2 = [0, 0, 0], u: u2 = [1, 0, 0], v: v2 = [0, 1, 0] } = {}) { return axes(b, { o: p(...o2), u: d(...u2), v: d(...v2) }); },
  };
  return A;
}

/**
 * Sloping plane with the ridge along x (roof plane, lid on a sloping roof): Q(s, x, h) is the point at distance s along
 * slope d (in the yz plane, from o), at x along the ridge and h along normal n (e.g. the thickness of the boarding).
 * const Q = bevelledSurface(P0, [0, cos, sin], [0, -sin, cos]);
 * b.part({ poly: [Q(s0, x0), Q(s0, x1), Q(s1, x1), Q(s1, x0)], n, … });
 */
export function bevelledSurface(o, d, n = [0, 0, 0]) {
  return (s, x, h = 0) => [x, o[1] + s * d[1] + h * n[1], o[2] + s * d[2] + h * n[2]];
}

/**
 * Corner cleat, common sizes around 30 mm: outdoors treated läkt 28 × 45 flat (28 high, 45 against the rail), indoors planed
 * pine 21 × 33 upright (33 high, 21 against the rail). h = height (the screw from below goes through it), b = size across
 * the rail.
 */
export const CORNER_CLEAT = {
  outside: { size: '28x45', h: 28, b: 45, groups: ['pressureTreated', 'batten'] },
  inside: { size: '21x33', h: 33, b: 21, groups: ['planed'] },
};

/** Moves u towards the middle until it is out of the ranges where another part stands in front of the screw. @param {number} u @param {number[][]} ranges @param {number} mid */
export function clearAlong(u, ranges, mid) {
  const q = ranges.find(([a, e]) => u > a && u < e);
  return q ? (u < mid ? q[1] : q[0]) : u;
}

/**
 * Corner cleat (lying) against a rail or wall, flush with its top: a board on it is fixed from below with a short screw
 * through the cleat, never with a long screw through a high rail. Glued and screwed sideways into the rail every ≤ 250 mm.
 * Works in any axes (sloping too).
 * A: axes (u along the rail, v across, z up); u0/u1: length; v: plane of the rail side; side: ±1 (the cleat lies on that
 * side of the plane); z: top; outside: läkt 28 × 45, otherwise pine 21 × 33; receive: how much timber the rail has
 * behind the plane (for the screw length)
 * Returns { part, h, b, lower(u, {receive, label, dv}) }: lower() drives a screw from below through the cleat into the board
 * (dv: shift across from the centre of the cleat).
 */
export function cornerCleat(A, { name = 'Corner cleat', u0, u1, v, side = 1, z, outside = true, receive = 45, label = 'corner cleat–rail (+ glue)', remark = 'against the rail, top flush; glue and screw', blocked = [] }) {
  const m = outside ? CORNER_CLEAT.outside : CORNER_CLEAT.inside, { h, b: bb } = m;
  const va = side > 0 ? v : v - bb;
  // extruded over the thickness of the lath: flat (h is the thickness) from the underside up, upright (b is the thickness)
  // from the side face against the rail
  const poly = h <= bb ? [[u0, va, z - h], [u1, va, z - h], [u1, va + bb, z - h], [u0, va + bb, z - h]] : [[u0, va, z - h], [u1, va, z - h], [u1, va, z], [u0, va, z]];
  const part = A.part(name, m.size, poly, h <= bb ? [0, 0, 1] : [0, 1, 0], [1, 0, 0], { groups: m.groups, length: u1 - u0, remark });
  const n = Math.max(2, Math.ceil((u1 - u0 - 40) / 250) + 1), ins = Math.min(30, receive - 6);
  for (let i = 0; i < n; i++) {
    const at = clearAlong(u0 + 20 + (i * (u1 - u0 - 40)) / (n - 1), blocked, (u0 + u1) / 2);
    const u = at + clearOfDowels(A.b, (d) => A.p(at + d, v + side * bb, z - h / 2), A.d(0, -side, 0), bb + ins, (d, e) => !e && at + d > u0 + 12 && at + d < u1 - 12 && !blocked.some(([a, c]) => at + d > a && at + d < c))[0];
    A.b.screw({ pos: A.p(u, v + side * bb, z - h / 2), dir: A.d(0, -side, 0), through: bb, receive, insertion: ins, type: screwType(bb + ins, outside), label });
  }
  A.b.glue(1);
  // dv: shift across the cleat from its centre (e.g. a narrow board that covers only half the cleat)
  const lower = (u, { receive: tp, label: lb = 'board–corner cleat (from below)', dv = 0 }) => {
    const ins2 = Math.max(9, Math.min(tp - 6, 25)), at = (k, q = 0) => A.p(u + k, v + side * bb / 2 + dv + q, z - h), up = A.d(0, 0, 1);
    const board = A.b.parts.find((d) => d !== part && inside(d, at(0).map((x, i) => x + (h + 4) * up[i]), -2));
    const [k, q] = board ? clearHead(A.b, at, up, { through: h, L: h + ins2, from: part, into: board }) : [0, 0];
    A.b.screw({ pos: at(k, q), dir: A.d(0, 0, 1), through: h, receive: tp, insertion: ins2, type: screwType(h + ins2, outside), label: lb });
  };
  return { part, h, b: bb, lower };
}

/**
 * First shift k out of `steps` at which a fastener stays clear of the bolts placed so far. It only leaves step 0 when it would
 * really run into a bolt, and then wants 4 mm of room.
 * @param {any} b @param {(k: number) => number[] | number[][]} at  start of the shaft for shift k (or several starts)
 * @param {number[]} dir  direction, length 1 @param {number} L  length @param {{ d?: number, steps?: number[], head?: any }} [o]  head: part the shaft has to start in
 */
export function clearOfBolts(b, at, dir, L, { d = 5, steps = [0, 10, -10, 14, -14, 18, -18, 22, -22], head = null } = {}) {
  const list = (/** @type {number} */ k) => { const p = at(k); return /** @type {any[]} */ (Array.isArray(p[0]) ? p : [p]); };
  const on = (/** @type {number[]} */ q) => !head || inside(head, [q[0] + 8 * dir[0], q[1] + 8 * dir[1], q[2] + 8 * dir[2]], -5);
  const free = (/** @type {number} */ k, /** @type {number} */ room) => {
    const starts = list(k);
    return starts.every((q) => b.fastening.every((/** @type {any} */ f) => f.kind !== 'bolt' || lineDistance(q, dir, L, f.pos, f.dir, f.clamp) >= (f.d + d) / 2 + room));
  };
  return free(steps[0], 0) ? steps[0] : steps.slice(1).find((k) => free(k, 4) && list(k).every(on)) ?? steps[0];
}

/**
 * Moves a screw aside when it would run into a dowel that is already there: the nearest of the shifts (ds, dr) that keeps 2 mm of
 * wood between them and stays in its support. Without such a place the screw stays.
 * @param {any} b @param {(ds: number, dr: number) => number[]} at  head of the screw @param {number[]} dir @param {number} L
 * @param {(ds: number, dr: number) => boolean} allowed @returns {[number, number]}
 */
export function clearOfDowels(b, at, dir, L, allowed) {
  const dowels = b.holes.filter((/** @type {any} */ f) => /^dowel Ø/.test(f.label ?? ''));
  const free = (/** @type {number} */ ds, /** @type {number} */ dr, /** @type {number} */ room) => dowels.every((/** @type {any} */ f) => lineDistance(at(ds, dr), dir, L, f.pos, f.dir, f.L) >= (f.d + 4) / 2 + room);
  if (!dowels.length || free(0, 0, 0.5)) return [0, 0];
  const steps = [8, 12, 16, 20, 25, 30, 35].flatMap((k) => /** @type {[number, number][]} */ ([[k, 0], [-k, 0], [0, k], [0, -k]]));
  return steps.find(([ds, dr]) => free(ds, dr, 2) && allowed(ds, dr)) ?? [0, 0];
}

/** Part at a point (world coordinates), except the given ones. */
export function componentAt(b, pt, except = [], filter = null) {
  return b.parts.find((x) => !except.includes(x) && (!filter || filter.test(x.name)) && inside(x, pt, -2));
}

/**
 * Height nearest to z where a screw that is driven through the part at `at(z)` in direction dir has its head free: nothing within
 * 70 mm behind that part. A rail that butts on the other side of a post covers the place of the head. `on(z)`: may it go there.
 */
export function freeHeight(b, at, dir, z, { on = /** @type {(z: number) => boolean} */ (() => true), except = /** @type {any[]} */ ([]) } = {}) {
  const support = componentAt(b, at(z), except);
  const back = (/** @type {number} */ h, /** @type {number} */ k) => at(h).map((v, i) => v - dir[i] * k);
  const free = (/** @type {number} */ h) => {
    if (componentAt(b, at(h), except) !== support) return false;
    let T = 5; while (T < 200 && componentAt(b, back(h, T), except) === support) T += 2;
    return [3, 30, 70].every((k) => [-10, 0, 10].every((d) => !componentAt(b, back(h + d, T + k), [...except, support])));
  };
  return [0, 30, -30, 40, -40, 50, -50, 60, -60, 75, -75, 90, -90, 110, -110].map((d) => z + d).find((h) => on(h) && free(h)) ?? z;
}

/**
 * Finds the part at a point of the line A–B quickly: only parts whose bounds touch the box around the line can contain one.
 * Same answer as componentAt() for every point of the line; null when there is no part anywhere near it.
 */
export function partsAlong(b, A, B, except = [], filter = null) {
  const lo = A.map((v, i) => Math.min(v, B[i])), hi = A.map((v, i) => Math.max(v, B[i]));
  const near = b.parts.filter((x) => {
    const bb = boundsOf(x);   // first: this drops nearly all of them
    for (let i = 0; i < 3; i++) if (!(lo[i] <= bb[i][1] + 1 && hi[i] >= bb[i][0] - 1)) return false;
    return !except.includes(x) && (!filter || filter.test(x.name));
  });
  return near.length === 0 ? null : (pt) => near.find((x) => inside(x, pt, -2));
}

/** Continuous stretches along s where the same part lies behind the point f(s). */
function pieces(b, f, s0, s1, except, filter) {
  const out = []; let cur = null;
  const at = partsAlong(b, f(s0 + 5), f(s1 - 5), except, filter);   // f is a straight line
  if (!at) return out;
  for (let s = s0 + 5; s <= s1 - 5; s += 2) {
    const d = at(f(s));
    if (d && cur && cur.d === d) cur.c = s;
    else { if (cur) out.push(cur); cur = d ? { d, a: s, c: s } : null; }
  }
  if (cur) out.push(cur);
  return out.filter((r) => r.c - r.a >= 8);
}
const positions = (a, c) => { const L = c - a; if (L < 260) return [(a + c) / 2]; const n = Math.max(2, Math.ceil(L / 500) + 1); return Array.from({ length: n }, (_, i) => a + 40 + (i * (L - 80)) / (n - 1)); };

/**
 * Fixes a board to everything behind it. The board covers [r0, r1] across and [s0, s1] along; rear(s, r) gives the world
 * point just behind the board, rOf(world point) the r coordinate, place(s, r, part) drives the screw. 2 screws per part
 * within the overlap (above each other if possible, otherwise side by side), long overlaps every ± 50 cm.
 * narrow: a board below this width gets one screw per part.
 */
export function fasten(b, { r0, r1, s0, s1, rear, rOf, place, except = [], filter = null, pairFrom = 40, narrow = 70 }) {
  const hw = r1 - r0, mid = (r0 + r1) / 2, per = new Map();
  for (const t of [r0 + 10, mid - hw / 4, mid, mid + hw / 4, r1 - 10]) for (const r of pieces(b, (x) => rear(x, t), s0, s1, except, filter)) {
    const e = per.get(r.d) ?? { a: r.a, c: r.c }; e.a = Math.min(e.a, r.a); e.c = Math.max(e.c, r.c); per.set(r.d, e);
  }
  let n = 0;
  for (const [d, r] of per) {
    const ts = [...d.lower, ...d.upper].map(rOf);
    const lo = Math.max(r0, Math.min(...ts)) + 8, hi = Math.min(r1, Math.max(...ts)) - 8;
    if (hi < lo) continue;
    const rows = hw < 70 ? [(lo + hi) / 2] : hi - lo >= 30 ? [lo + 4, hi - 4] : [(lo + hi) / 2];
    for (const sm of positions(r.a, r.c)) {
      const ss = rows.length === 1 && hw >= narrow && r.c - r.a >= pairFrom ? [sm - 12, sm + 12].map((x) => Math.min(Math.max(x, r.a + 8), r.c - 8)) : [sm];
      for (const t of rows) for (const x of ss) if (inside(d, rear(x, t), -3)) { place(x, t, d); n++; }
    }
  }
  return n;
}

/** Screw type for a total length (wood screw indoors, decking or structural screw when longer). */
export { screwType };   // is in parameters.js

/** Distribution of boards over [a0, a1]: 'full' = whole boards + the last one ripped, 'equal' = all the same width. */
export function distribution(a0, a1, w, gap, kind = 'full') {
  if (kind === 'full') return distributeBoards(a0, a1, w, gap, 60);
  let n = Math.max(1, Math.ceil((a1 - a0 + gap) / (w + gap) - 1e-9));
  let bw = (a1 - a0 - (n - 1) * gap) / n;
  if (bw > w + 1e-6) { n++; bw = (a1 - a0 - (n - 1) * gap) / n; }
  return Array.from({ length: n }, (_, i) => ({ a0: a0 + i * (bw + gap), a1: a0 + i * (bw + gap) + bw, rip: bw < w - 0.01 ? bw : undefined }));
}

/**
 * Panel of boards in the plane v = surface; the boards lie on side `side` (+1/−1) of it, the support (rails, corner
 * cleats, posts) on the other side.
 * direction 'lying'  : boards along u (s = u), stacked along z (r = z)
 * direction 'upright': boards along z (s = z), side by side along u (r = u)
 * fastening 'inside' (default): from behind through the support into the board; 'outside': through the board.
 * ripLow: the ripped boards at r0 instead of r1 (a whole board at the top, e.g. for a hand hole).
 */
export function panel(A, { name, size, s: [s0, s1], r: [r0, r1], surface, side = 1, direction = 'lying', distribution: kind = 'full', gap = 3, fastening = 'inside', label = undefined, filter = null, extra = {}, outside = false, visible = undefined, narrow = undefined, pairFrom = undefined, ripLow = false }) {
  if (visible !== undefined) extra = { ...extra, visible };
  const { t, w } = parseSize(size);
  const [va, vc] = side > 0 ? [surface, surface + t] : [surface - t, surface];
  const row = distribution(r0, r1, w, gap, kind);
  const pl = (ripLow ? row.map((q) => ({ ...q, a0: r0 + r1 - q.a1, a1: r0 + r1 - q.a0 })).reverse() : row).map((q) => ({
    q,
    d: direction === 'lying'
      ? A.block(name, size, [s0, va, q.a0], [s1, vc, q.a1], { rip: q.rip, ripCuts: q.rip ? 1 : 0, ...extra })
      : A.block(name, size, [q.a0, va, s0], [q.a1, vc, s1], { rip: q.rip, ripCuts: q.rip ? 1 : 0, ...extra }),
  }));
  const every = pl.map((x) => x.d);
  if (!fastening) return every;
  const vRear = surface - side * 6;
  const pt = (s, r) => (direction === 'lying' ? A.p(s, vRear, r) : A.p(r, vRear, s));
  const rOf = direction === 'lying' ? A.zOf : A.uOf;
  for (const { q, d: board } of pl) fasten(A.b, {
    r0: q.a0, r1: q.a1, s0, s1, rear: pt, rOf, except: every, filter, pairFrom, narrow,
    place: (s, r, d) => {
      const loc = (vv) => (direction === 'lying' ? [s, vv, r] : [r, vv, s]);
      if (fastening === 'inside') {
        const [a, c] = A.extent(d, 'v'), farOff = side > 0 ? a : c, through = Math.abs(surface - farOff), ins = Math.max(9, t - 6);
        if (through + ins > 160) return;
        const at = (ds, dr = 0) => (direction === 'lying' ? [s + ds, farOff, r + dr] : [r + dr, farOff, s + ds]), dir = A.d(0, side, 0);
        const k = clearOfBolts(A.b, (x) => A.p(...at(x)), dir, through + ins, { head: d });
        const [ds, dr] = clearHead(A.b, (x, y) => A.p(...at(k + x, y)), dir, { through, L: through + ins, from: d, into: board });
        A.screw(at(k + ds, dr), [0, side, 0], { through, receive: t, insertion: ins, type: screwType(through + ins, outside), label: `${label ?? name.toLowerCase()} (from inside)` });
      } else if (fastening === 'rear') {
        // from outside through the board into the support (back panel against the wall): short screw, point within the support
        const [a, c] = A.extent(d, 'v'), deep = Math.abs((side > 0 ? a : c) - surface), ins = Math.max(9, Math.min(30, deep - 5));
        const place = (/** @type {number} */ ds, /** @type {number} */ dr, /** @type {number} */ v) => (direction === 'lying' ? A.p(s + ds, v, r + dr) : A.p(r + dr, v, s + ds));
        const stays = (/** @type {number} */ ds, /** @type {number} */ dr) => r + dr > q.a0 + 9 && r + dr < q.a1 - 9 && s + ds > s0 + 9 && s + ds < s1 - 9 && inside(d, place(ds, dr, surface - side * 6), -5);
        const [ds, dr] = clearOfDowels(A.b, (e, f) => place(e, f, surface + side * t), A.d(0, -side, 0), t + ins, stays);
        A.screw(direction === 'lying' ? [s + ds, surface + side * t, r + dr] : [r + dr, surface + side * t, s + ds], [0, -side, 0], { through: t, receive: deep, insertion: ins, type: screwType(t + ins, outside), label: `${label ?? name.toLowerCase()} (from behind)` });
      } else {
        A.screw(loc(surface + side * t), [0, -side, 0], { through: t, receive: 45, insertion: 30, type: screwType(t + 30, outside), label: label ?? name.toLowerCase() });
      }
    },
  });
  return every;
}

/**
 * Horizontal layer of boards (bottom, shelf, top, seat) in the plane z = surface; boards along u, side by side along v;
 * side +1 = the boards lie on top of the plane. fastening 'inside': from below through the support (rail, lath, cleat);
 * sink: head this deep in supports of 70 mm and more, where no length fits.
 */
export function layer(A, { name, size, s: [s0, s1], r: [r0, r1], surface, side = 1, distribution: kind = 'full', gap = 3, fastening = 'inside', label, filter = null, extra = {}, glued = false, outside = false, visible = undefined, sink = 0 }) {
  if (visible !== undefined) extra = { ...extra, visible };
  const { t, w } = parseSize(size);
  const [za, zc] = side > 0 ? [surface, surface + t] : [surface - t, surface];
  const pl = distribution(r0, r1, w, glued ? 0 : gap, kind).map((q) => {
    const d = A.block(name, size, [s0, q.a0, za], [s1, q.a1, zc], { rip: q.rip, ripCuts: q.rip ? 1 : 0, ...extra });
    if (glued) d.glued = true;
    return { q, d };
  });
  const every = pl.map((x) => x.d);
  if (fastening) for (const { q, d: board } of pl) fasten(A.b, {
    r0: q.a0, r1: q.a1, s0, s1, rear: (s, r) => A.p(s, r, surface - side * 6), rOf: A.vOf, except: every, filter,
    place: (s, r, d) => {
      if (fastening === 'inside') {
        const [a, c] = A.extent(d, 'z'), far = side > 0 ? a : c, cb = Math.abs(surface - far) >= 70 ? sink : 0, farOff = far + side * cb, through = Math.abs(surface - farOff), ins = Math.max(9, t - 6);
        if (through + ins > 160) return;                   // support too high (e.g. a post down to the floor): not there
        const [ds, dr] = clearHead(A.b, (x, y) => A.p(s + x, r + y, farOff), A.d(0, 0, side), { through, L: through + ins, from: d, into: board });
        A.screw([s + ds, r + dr, farOff], [0, 0, side], { through, receive: t, insertion: ins, type: screwType(through + ins, outside), label: `${label ?? name.toLowerCase()} (from below${cb ? `, head ${cb} mm countersunk` : ''})` });
      } else A.screw([s, r, surface + side * t], [0, 0, -side], { through: t, receive: 45, insertion: 30, type: screwType(t + 30, outside), label: label ?? name.toLowerCase() });
    },
  });
  return { boards: every, distribution: pl.map((x) => x.q) };
}

/** Pocket-hole screws at the end of a rail into the part next to it (invisible on the inside). */
export function pocket(A, { pos, dir, n = 2, dz = 20, label, through = 12, receiveThickness = 45 }) {
  const insertion = Math.max(10, Math.min(25, receiveThickness - 7));   // the point stays within the receiving part
  for (let i = 0; i < n; i++) A.screw([pos[0], pos[1], pos[2] + (n > 1 ? (i - (n - 1) / 2) * dz : 0)], dir, { through, receive: receiveThickness, insertion, type: 'skewScrew', label: `${label} (pocket hole, inside)` });
}

/**
 * Corner block: a batten in the inside corner of two or more parts, screwed into each from the inside, instead of pocket
 * holes or screws through a visible face.
 * cornerBlock(A, { from: [u0, v0, z0], to: [u1, v1, z1], targets: [{ dir: [-1, 0, 0], thickness: 45, label }] })
 * dir = direction from the block to the part; thickness = thickness of that part in that direction. Two screws per target
 * (spread over the longest side of the contact face), + glue. reverse: these two go from the part into the block.
 */
/**
 * Screw at a slant through the end of a rail that butts against timber at u (on the side du = ±1), from the face at v of the rail
 * and deeper along dv = ±1. For where the other side of the joint lies behind boards, or where no head may show.
 */
export function slantedScrew(A, [u, v, z], du, dv, label) {
  A.screw([u - du * 38, v, z], [du * 0.85, dv * 0.527, 0], { through: 38 / 0.85, receive: 36, insertion: 30, type: 'structuralScrew5', label: `${label} (slantwise from inside)` });
}

export function cornerBlock(A, { from, to, targets, name = 'Corner block', size = '45x45', remark = 'glue and screw', extra = {} }) {
  const k = A.block(name, size, from, to, { remark, ...extra });
  blockScrews(A, { from, to, targets });
  A.b.glue(1);
  return k;
}

/** The screws of a corner block into the parts beside it: on their own when a part comes after the block. `at`: where along the block; `aside`: mm
 * beside the middle, for a small block where screws in two directions would meet. */
export function blockScrews(A, { from, to, targets }) {
  const lo = from.map((x, i) => Math.min(x, to[i])), hi = from.map((x, i) => Math.max(x, to[i]));
  for (const { dir, thickness = 45, label, dry = false, reverse = false, at = [0.28, 0.72], aside = 0 } of targets) {
    const as = dir.findIndex((x) => x !== 0), sgn = Math.sign(dir[as]);
    const through = hi[as] - lo[as], insertion = Math.max(10, Math.min(30, thickness - 7));
    const free = [0, 1, 2].filter((i) => i !== as), lang = hi[free[0]] - lo[free[0]] >= hi[free[1]] - lo[free[1]] ? free[0] : free[1];
    // reverse: from the other side, through the part into the block (made on the bench); clear of the screws through the block
    if (reverse) {
      for (const f of [0.5, 0.88]) A.screw([0, 1, 2].map((i) => (i === as ? (sgn > 0 ? hi[i] : lo[i]) + sgn * thickness : i === lang ? lo[i] + f * (hi[i] - lo[i]) : (lo[i] + hi[i]) / 2)), dir.map((x) => -x), { through: thickness, receive: through, insertion: Math.min(30, through - 7), type: thickness + Math.min(30, through - 7) <= 60 ? 'woodScrew' : 'structuralScrew5', label: `${label} (from the rail, + glue)` });
      continue;
    }
    for (const f of at) {
      const pos = [0, 1, 2].map((i) => (i === as ? (sgn > 0 ? lo[i] : hi[i]) : i === lang ? lo[i] + f * (hi[i] - lo[i]) : (lo[i] + hi[i]) / 2 + aside));
      A.screw(pos, dir, { through, receive: thickness, insertion, type: screwType(through + insertion, A.b.outside), label: dry ? `${label} (corner block without glue)` : `${label} (corner block + glue)` });
    }
  }
}

export { clip };   // clip is in core/geo.js; designs import it through the blocks too


/**
 * Corner laths over the four vertical corners of a rectangular box (body L × B, walls t thick, the long walls over the full
 * length): a lath on the end (x = ±L/2), flush with the long wall, covers the end grain of the long boards. Screwed from
 * the inside through the corner post (pp × pp, in the corner inside the walls) and the end board; the point stays ≥ 5 mm
 * below the visible face. With a post ≥ 80 from outside, with wood plugs.
 * @param {any} b
 * @param {{ L: number, B: number, t: number, pp: number, z0: number, z1: number, size: string, extra?: any,
 * type?: string, label?: string }} o
 * @returns {number} thickness of the lath (how far it sticks out of the body)
 */
export function cornerLaths(b, { L, B, t, pp, z0, z1, size, extra = {}, type = 'structuralScrew5', label = 'corner post–corner batten (from inside, + glue)' }) {
  const { t: tl, w: wl } = parseSize(size);
  const xi = L / 2 - t, yi = B / 2 - t;
  // longest structural screw (50–100 by 10, then 120) whose point stays ≥ 5 mm below the visible face
  const through = pp + t, insertion = Math.max(...[50, 60, 70, 80, 90, 100, 120].filter((l) => l <= through + tl - 5)) - through;
  const zs = z1 - z0 > 260 ? [z0 + 50, (z0 + z1) / 2, z1 - 50] : [z0 + 40, z1 - 40];
  for (const sx of [1, -1]) for (const sy of [1, -1]) {
    const y0 = sy > 0 ? B / 2 - wl : -B / 2;
    b.block({ name: 'Corner trim', section: size, ...extra, min: [sx > 0 ? L / 2 : -L / 2 - tl, y0, z0], max: [sx > 0 ? L / 2 + tl : -L / 2, y0 + wl, z1], remark: 'edges lightly rounded; covers the end grain of the long wall' });
    const yS = sy * ((B / 2 - wl + yi) / 2);                 // in the corner post and the lath
    // a thick post (≥ 80) cannot be screwed through from inside: then from outside, countersunk and filled with a wood plug
    if (pp >= 80) for (const z of zs) b.screw({ pos: [sx * (L / 2 + tl), yS, z], dir: [-sx, 0, 0], through: tl, insertion: 50, type, label: 'corner batten–corner post (from outside, countersunk + wood plug, + glue)' });
    else for (const z of zs) b.screw({ pos: [sx * (xi - pp), yS, z], dir: [sx, 0, 0], through, insertion, type, label });
  }
  if (pp >= 80) b.article('woodDowel', 4 * zs.length, 'wood plugs Ø10 over the countersunk screws in the corner trims');
  return tl;
}
