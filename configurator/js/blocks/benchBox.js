// Storage bench box with lids (window seat, breakfast nook). Built from the floor up: a recessed plinth frame, a plywood
// bottom, posts standing on it, front (and end) boards screwed on from inside, a bearer from front to back at every bay
// end, and on top a fixed strip along the wall with the hinged lids (or a fixed top) in front of it. Optional backrest:
// the rear posts run through and horizontal boards are screwed to them from behind, under a capping board.
// Axes A: u along the bench, v from the front (0) to the wall (D), z up.
import { cornerCleat, distribution, panel } from './basis.js';
import { dowelJoint } from './dowel.js';
import { gripHole, jointHinge, lid } from './lid.js';

export const PLINTH = 45, BOTTOM = 12, SEAT = 21;
/** Widest lid: the lid boards of 21 mm carry a sitting adult from bearer to bearer. */
export const MAX_BAY = 650;
const RECESS = 30, P = 45, OV = 15;

/** Number of bays for a bench of length L. */
export const baysFor = (L) => Math.max(1, Math.ceil((L - 60) / MAX_BAY));

/**
 * o: { L, D, H (top of the seat boards), ends: [a, b] ('panel' = boards on the end, 'wall' = against a wall or another
 * bench), bays, fixed: u up to which the top is fixed (corner of a nook), back: top of the backrest or null,
 * backFrom: u where the backrest boards start, capFrom: u where the capping board starts, extraRear: u of extra rear posts }
 * Returns { bearers: [u], vStrip, zl }.
 */
export function benchBox(A, o) {
  const { L, D, H, ends, back = null } = o, zl = H - SEAT;
  const k = { ...o, A, b: A.b, zl, z0: PLINTH + BOTTOM, zPost: back ? back - SEAT : zl, vStrip: back ? D - P - 95 : D - 118 };
  // left edges of the posts and bearers (P wide): one at each end, one between the bays
  const first = ends[0] === 'panel' ? SEAT : 0, last = L - P - (ends[1] === 'panel' ? SEAT : 0);
  const start = o.fixed ? o.fixed - P / 2 : first, n = o.bays, step = (last - start) / n;
  k.at = [...(o.fixed ? [first] : []), ...Array.from({ length: n + 1 }, (_, i) => start + i * step)];
  plinth(k);
  frame(k);
  boards(k);
  if (back) backrest(k);
  top(k);
  return { bearers: k.at, vStrip: k.vStrip, zl };
}

/** Plinth frame, set back under the front, and the bottom on it. */
function plinth(k) {
  const { b, A, L, D, ends, at, z0 } = k, u0 = ends[0] === 'panel' ? RECESS : 0, u1 = L - (ends[1] === 'panel' ? RECESS : 0);
  b.begin('Base', 'plinth frame 45 × 45 set back under the front, plywood bottom screwed on from above');
  const rails = [[RECESS, RECESS + P], [D - P, D]];
  for (const [v0, v1] of rails) A.block('Plinth rail', '45x45', [u0, v0, 0], [u1, v1, PLINTH]);
  const cross = at.map((u) => Math.min(Math.max(u, u0), u1 - P));
  for (const u of cross) A.block('Plinth cross piece', '45x45', [u, RECESS + P, 0], [u + P, D - P, PLINTH]);
  const x0 = ends[0] === 'panel' ? SEAT : 0, x1 = L - (ends[1] === 'panel' ? SEAT : 0);
  // across the depth in pieces of at most 1190 mm (sheet width)
  const pieces = Math.max(1, Math.ceil((x1 - x0) / 1190)), w = (x1 - x0) / pieces;
  for (let i = 0; i < pieces; i++) b.sheet({ name: 'Bottom', kind: 'plywood', thickness: BOTTOM, visible: 'upper', ...box(A, [x0 + i * w, SEAT, PLINTH], [x0 + (i + 1) * w, D, z0]) });
  const screw = (u, v) => A.screw([u, v, z0], [0, 0, -1], { through: BOTTOM, receive: PLINTH, insertion: 28, type: 'woodScrew', label: 'bottom–plinth (from above)' });
  for (const [v0, v1] of rails) {
    const n = Math.max(2, Math.ceil((u1 - u0) / 300) + 1);
    for (let i = 0; i < n; i++) screw(u0 + 30 + (i * (u1 - u0 - 60)) / (n - 1), (v0 + v1) / 2);
  }
  for (const u of cross) for (const v of [RECESS + P + 40, D - P - 40]) screw(u + P / 2, v);
  b.end();
}

const box = (A, a, c) => { const p = A.p(...a), q = A.p(...c); return { min: p.map((x, i) => Math.min(x, q[i])), max: p.map((x, i) => Math.max(x, q[i])) }; };

/** Posts on the bottom, the rear rail on their front, bearers from front to back. */
function frame(k) {
  const { b, A, D, at, z0, zl, zPost, L, ends, back, extraRear = [] } = k;
  b.begin('Bench frame', 'bearers on the rear rail, then the posts under and behind them');
  k.rear = [...at, ...extraRear].sort((a, c) => a - c);
  // rail and bearers first, flat on the bench: the posts come over the heads of their screws
  const u0 = ends[0] === 'panel' ? SEAT : 0, u1 = L - (ends[1] === 'panel' ? SEAT : 0), v = D - P - SEAT;
  A.block('Rear rail', '21x95', [u0, v, zl - 95], [u1, v + SEAT, zl], { remark: 'on the front of the rear posts' });
  for (const u of at) {
    A.block('Bearer', '45x70', [u, SEAT, zl - 70], [u + P, v, zl], { remark: 'on the front post, carries the lids' });
    for (const dz of [18, 52]) A.screw([u + P / 2, v + SEAT, zl - dz], [0, -1, 0], { through: SEAT, receive: 70, insertion: 35, type: 'structuralScrew5', label: 'rear rail–bearer (from behind)' });
  }
  for (const u of at) {
    A.block('Front post', '45x45', [u, SEAT, z0], [u + P, SEAT + P, zl - 70]);
    A.screw([u + P / 2, SEAT + P / 2, zl], [0, 0, -1], { through: 70, receive: zl - 70 - z0, insertion: 30, type: 'structuralScrew5', label: 'bearer–front post (from above, + glue)' });
  }
  for (const u of k.rear) {
    A.block(back ? 'Back post' : 'Rear post', '45x45', [u, D - P, z0], [u + P, D, zPost]);
    for (const [du, dz] of [[12, 35], [33, 80]]) A.screw([u + du, D, zl - dz], [0, -1, 0], { through: P, receive: SEAT, insertion: 15, type: 'woodScrew', label: 'rear post–rail (from behind, + glue)' });
  }
  b.glue(k.rear.length);
  b.end();
}

/** Front boards over the whole length and end boards on the open ends, screwed to the posts from inside. */
function boards(k) {
  const { b, A, D, L, ends, zl } = k;
  b.begin('Front and ends', 'boards screwed to the posts from inside');
  panel(A, { name: 'Front board', size: '21x118', s: [0, L], r: [PLINTH, zl], surface: SEAT, side: -1, distribution: 'equal', gap: 0, visible: 'front', filter: /post/i, extra: { remark: 'chamfer the edges lightly: a shadow line at every joint' } });
  const E = A.sub({ u: [0, 1, 0], v: [1, 0, 0] });
  for (const [i, u, side] of /** @type {[number, number, number][]} */ ([[0, SEAT, -1], [1, L - SEAT, 1]])) {
    if (ends[i] !== 'panel') continue;
    panel(E, { name: 'End board', size: '21x118', s: [SEAT, D], r: [PLINTH, zl], surface: u, side, distribution: 'equal', gap: 0, visible: 'front', filter: /post/i, extra: { remark: 'chamfer the edges lightly' } });
  }
  b.end();
}

/** Backrest boards in front of the rear posts, screwed from behind, with a capping board dowelled on. */
function backrest(k) {
  const { b, A, D, L, H, back, rear, backFrom = 0, capFrom = backFrom } = k, v = D - P - SEAT;
  b.begin('Backrest', 'horizontal boards screwed to the posts from behind, capping board dowelled on top');
  for (const q of distribution(H, back - SEAT, 95, 3, 'equal')) {
    A.block('Back board', '21x95', [backFrom, v, q.a0], [L, v + SEAT, q.a1], { rip: q.rip, ripCuts: q.rip ? 1 : 0, visible: 'front', remark: 'round over the front edges' });
    for (const u of rear) if (u + P / 2 > backFrom) for (const f of [0.25, 0.75]) A.screw([u + P / 2, D, q.a0 + f * (q.a1 - q.a0)], [0, -1, 0], { through: P, receive: SEAT, insertion: 15, type: 'woodScrew', label: 'back post–back board (from behind)' });
  }
  A.block('Capping board', '21x95', [capFrom, D - 80, back - SEAT], [L, D, back], { rip: 80, ripCuts: 1, visible: 'upper', remark: 'round over all edges well' });
  for (const u of rear) if (u >= capFrom - 1) dowelJoint(b, { at: [A.p(u + P / 2 - 12, D - P / 2, back - SEAT)], dir: [0, 0, 1], d: 8, L: 40, into: 14, seam: [A.p(u + 4, D - P / 2, back - SEAT), A.p(u + P - 4, D - P / 2, back - SEAT)], label: 'capping board–post' });
  k.anchor?.();   // wall brackets: with the backrest they hold
  b.end();
}

/** Fixed strip along the wall, the fixed top of a corner and the lids. */
function top(k) {
  const { b, A, D, L, H, zl, at, vStrip, back, fixed, ends } = k, vr = D - P - SEAT, vEnd = back ? D - P : D;
  b.begin('Seat strip', 'fixed board along the wall, the lids hang on it');
  A.block('Seat strip', '21x118', [0, vStrip, zl], [L, vEnd, H], { rip: vEnd - vStrip < 117.9 ? vEnd - vStrip : undefined, ripCuts: 1, visible: 'upper' });
  const u0 = ends[0] === 'panel' ? SEAT : 0, u1 = L - (ends[1] === 'panel' ? SEAT : 0);
  const gaps = at.slice(0, -1).map((u, i) => [Math.max(u + P, u0), Math.min(at[i + 1], u1)]).filter(([a, c]) => c - a > 40);
  for (const [a, c] of gaps) {
    const cleat = cornerCleat(A, { u0: a, u1: c, v: vr, side: -1, z: zl, outside: false, receive: SEAT, label: 'corner cleat–rear rail (+ glue)' });
    const n = Math.max(2, Math.ceil((c - a - 40) / 250) + 1);
    for (let i = 0; i < n; i++) cleat.lower(a + 20 + (i * (c - a - 40)) / (n - 1), { receive: SEAT, label: 'corner cleat–seat strip (from below)' });
  }
  b.end();
  const v0 = -OV;
  if (fixed) {
    const uf = fixed;
    b.begin('Corner top', 'fixed boards in the corner, screwed from below through the bearers');
    // a whole board at the front: wide enough to reach past the front post
    for (const q of distribution(0, vStrip, 118, 0)) {
      A.block('Corner top board', '21x118', [0, q.a0, zl], [uf, q.a1, H], { rip: q.rip, ripCuts: q.rip ? 1 : 0, visible: 'upper' });
      // from below through the bearer, behind the front post
      const from = Math.max(q.a0, SEAT + P), to = Math.min(q.a1, vr), edge = Math.min(14, (to - from) / 2), lo = from + edge, hi = to - edge;
      if (to - from >= 16) for (const u of at.filter((x) => x + P / 2 <= uf)) for (const v of hi - lo > 20 ? [lo, hi] : [(lo + hi) / 2]) A.screw([u + P / 2, v, zl - 70], [0, 0, 1], { through: 70, receive: SEAT, insertion: 14, type: 'structuralScrew5', label: 'bearer–corner top (from below)' });
    }
    b.end();
  }
  // lids: from the middle of one bearer to the middle of the next, over the end boards at the ends
  const lidAt = fixed ? at.slice(1) : at;
  for (let i = 0; i + 1 < lidAt.length; i++) {
    const a = i === 0 ? (fixed ? fixed + 1.5 : 0) : lidAt[i] + P / 2 + 1.5;
    const c = i + 2 === lidAt.length ? L : lidAt[i + 1] + P / 2 - 1.5;
    b.begin('Lid', 'boards on two ledges, grip hole, hinged on the seat strip');
    const boards = distribution(v0, vStrip - 1, 118, 0, 'equal');
    const lu = [Math.max(a, lidAt[i] + P) + 15, Math.min(c, lidAt[i + 1]) - 15 - 69];
    lid(A, { size: '21x118', s: [a, c], boards, surface: zl, ledges: lu, ledgeSize: '21x69', flat: true, kv: [SEAT + 8, vStrip - 26] });
    const um = (a + c) / 2;
    gripHole(A, { pos: [um, (boards[0].a0 + boards[0].a1) / 2, H], L: SEAT });
    for (const u of [lu[0] + 90, lu[1] - 20]) jointHinge(b, { pos: A.p(u, vStrip - 0.5, H), out: A.d(0, 1, 0), as: A.d(1, 0, 0), explanation: 'let into the joint between seat strip and lid, knuckle on top' });
    b.end();
    for (const [u, side] of /** @type {[number, number][]} */ ([[lidAt[i] + P + 90, 1], [lidAt[i + 1] - 90, 0]])) b.hardware({ id: 'lidStay', count: side, pos: A.p(u, vr, zl - 62), n: A.d(0, -1, 0), as: A.d(1, 0, 0), size: [140, 30, 12], label: 'lid stay (soft close)', explanation: 'a pair per lid: holds it open and lets it close slowly' });
  }
}

/** Bending of the lid: a sitting adult between two bearers, spread over three boards by the ledges. */
export function benchStrength(b, L, bays) {
  const span = (L - P) / bays;
  b.bending({ name: 'Lid boards (person of 100 kg sitting in the middle)', L: span, t: SEAT, w: 118, n: 3, P: 1000 });
}
