// Small outdoor box: four corner posts with rails between them, walls of upright laths and a boarded roof with EPDM (heat pump
// cover, mower garage). The tops of posts and rails lie in the roof plane zT(y), so laths and roof close without a wedge.
//  - postFrame: posts and the rails along the sides, front and rear; T-joints with screws ≤ 100 mm through the post;
//  - lathWall:  upright laths over a whole face, evenly spaced, screwed from inside through rail or post;
//  - smallRoof: boarding across the slope, EPDM in one piece and a drip edge all round.
import { parseSize } from '../core/catalogue.js';
import { equalBoards } from './distribute.js';
import { norm } from '../core/geo.js';
import { componentAt, distribution, freeHeight } from './basis.js';
import { dripEdge, roofBoarding } from './roof.js';

const P = 45;                                             // posts 45 × 45

/**
 * Posts in the corners of [-X, X] × [yv, ya] from the ground to zT(y); zT is a straight line in y.
 * sides / front / rear: height of the underside of each horizontal rail; `top: true` puts one directly under the roof plane.
 * @param {any} b
 * @param {{ X: number, yv: number, ya: number, zT: (y: number) => number, rail: string, sides: number[],
 * front: { top?: boolean, z?: number[] }, rear: { top?: boolean, z?: number[] } }} o
 */
export function postFrame(b, { X, yv, ya, zT, rail, sides, front, rear }) {
  const { w: h } = parseSize(rail), tan = (zT(ya) - zT(yv)) / (ya - yv);
  for (const s of [-1, 1]) for (const [name, y0] of /** @type {[string, number][]} */ ([['Front post', yv], ['Rear post', ya - P]])) {
    const x0 = s < 0 ? -X : X - P;
    b.part({ name, section: '45x45', poly: [[x0, y0, 0], [x0, y0 + P, 0], [x0, y0 + P, zT(y0 + P)], [x0, y0, zT(y0)]], n: [1, 0, 0], as: [0, 0, 1], length: Math.max(zT(y0), zT(y0 + P)), remark: 'top cut to the roof pitch' });
  }
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -X : X - P, xm = x0 + P / 2, a = yv + P, c = ya - P, hv = h * Math.hypot(1, tan);
    b.part({ name: 'Top side rail', section: rail, poly: [[x0, a, zT(a) - hv], [x0, c, zT(c) - hv], [x0, c, zT(c)], [x0, a, zT(a)]], n: [1, 0, 0], as: norm([0, 1, tan]), length: (c - a) * Math.hypot(1, tan), remark: 'ends cut plumb, top in the roof plane' });
    for (const [y, d, yr] of [[yv, 1, a], [ya, -1, c]]) for (const f of [0.22, 0.78]) b.screw({ pos: [xm, y, zT(yr) - f * h], dir: [0, d, 0], through: P, receive: c - a, insertion: 53, type: 'structuralScrew5', label: 'post–side rail' });
    for (const z of sides) {
      b.block({ name: 'Side rail', section: rail, min: [x0, a, z], max: [x0 + P, c, z + h] });
      for (const [y, d] of [[yv, 1], [ya, -1]]) for (const f of [0.22, 0.78]) b.screw({ pos: [xm, y, z + f * h], dir: [0, d, 0], through: P, receive: c - a, insertion: 53, type: 'structuralScrew5', label: 'post–side rail' });
    }
  }
  const cross = (name, y0, z) => {
    b.block({ name, section: rail, min: [-X + P, y0, z], max: [X - P, y0 + P, z + h] });
    for (const s of [-1, 1]) for (const f of h > 60 ? [0.38, 0.62] : [0.5]) b.screw({ pos: [s * X, y0 + P / 2, z + f * h], dir: [-s, 0, 0], through: P, receive: 2 * X - 2 * P, insertion: 53, type: 'structuralScrew5', label: 'post–cross rail' });
  };
  // under the roof the top of the cross rail follows the pitch over its thickness (bevelled on the table saw)
  const crossTop = (name, y0) => {
    const y1 = y0 + P, zHigh = Math.max(zT(y0), zT(y1)), z = zHigh - h, up = (y) => [-X + P, X - P].map((x) => [x, y0, y]);
    const [l0, r0] = up(z), [l1, r1] = up(zT(y0)), lift = [0, 0, zT(y1) - zT(y0)];
    b.part({ name, section: rail, poly: [l0, r0, r1, l1], n: [0, 1, 0], as: [1, 0, 0], length: 2 * X - 2 * P, translate: [[0, 0, 0], [0, 0, 0], lift, lift], remark: 'top edge bevelled to the roof pitch' });
    for (const s of [-1, 1]) for (const f of h > 60 ? [0.38, 0.62] : [0.5]) b.screw({ pos: [s * X, y0 + P / 2, z + f * h], dir: [-s, 0, 0], through: P, receive: 2 * X - 2 * P, insertion: 53, type: 'structuralScrew5', label: 'post–cross rail' });
  };
  if (front.top) crossTop('Front top rail', yv);
  if (rear.top) crossTop('Rear top rail', ya - P);
  for (const z of front.z ?? []) cross('Front rail', yv, z);
  for (const z of rear.z ?? []) cross('Rear rail', ya - P, z);
}

/** Even division: whole laths of width w over [u0, u1], first and last flush, gap as close to `gap` as possible. */
export function evenLaths(u0, u1, w, gap) {
  const n = Math.max(2, Math.round((u1 - u0 + gap) / (w + gap))), g = (u1 - u0 - n * w) / (n - 1);
  const k = g < 0 ? n - 1 : n, gg = (u1 - u0 - k * w) / (k - 1);
  return { gap: gg, u: Array.from({ length: k }, (_, i) => u0 + i * (w + gg)) };
}

/**
 * Wall of upright laths against the plane v = 0 of axes A (u along the wall, v outwards), from z0 to top(u). `rows(u)` gives
 * the middle of the rails behind it; every lath is screwed there from inside, 2 screws when it is ≥ 70 wide: side by side in
 * a wide board, above each other in a narrow lath on a high rail (`railH`).
 * Returns the real gap between the laths.
 */
export function lathWall(A, { name, size, u0, u1, z0, top, rows, gap, railH = 45, closed = false, within = [-Infinity, Infinity] }) {
  const { t, w: full } = parseSize(size), b = A.b, even = evenLaths(u0, u1, full, gap);
  // closed: a tight wall, all boards ripped equally; else whole laths with the rest spread over the gaps
  const boards = closed ? equalBoards(u0, u1, full, gap) : even.u.map((a) => [a, a + full]), g = closed ? gap : even.gap;
  for (const [a, end] of boards) {
    const w = end - a < full - 0.01 ? end - a : full;
    const za = top(a), zc = top(a + w), sloping = Math.abs(za - zc) > 0.01;
    const lath = A.part(name, size, [[a, 0, z0], [a + w, 0, z0], [a + w, 0, zc], [a, 0, za]], [0, 1, 0], [0, 0, 1], { visible: 'front', length: Math.max(za, zc) - z0, ...(sloping ? { remark: 'top cut to the roof pitch' } : {}), ...(w < full ? { rip: w, ripCuts: 1 } : {}) });
    for (const zr of rows(a + w / 2)) for (const [du, dz] of w >= 70 ? [[-w / 2 + 16, 0], [w / 2 - 16, 0]] : railH >= 70 ? [[0, -railH / 2 + 18], [0, railH / 2 - 18]] : [[0, 0]]) {
      const z1 = zr + dz;
      // the outer laths lie partly beside the post: stay over the timber behind
      const um = [du, du / 2, 0, 10, -10].map((d) => a + w / 2 + d).find((x) => x >= within[0] && x <= within[1] && componentAt(b, A.p(x, -8, z1), [lath]));
      if (um === undefined) continue;
      // in a corner post: above or below the rail that butts on its other side
      const z = freeHeight(b, (h) => A.p(um, -8, h), A.d(0, 1, 0), z1, { except: [lath], on: (h) => h > z0 + 20 && h < Math.min(za, zc) - 20 });
      b.screw({ fromRear: true, pos: A.p(um, t, z), dir: A.d(0, -1, 0), through: t, receive: P, insertion: 20, type: 'deckScrew', label: `${name.toLowerCase()}–rail` });
    }
  }
  return g;
}

/**
 * Boarding 20 × 95 on plane Q (h = 0: top of the rafters) over s = [0, Ls] and x = [x0, x1], with EPDM in one piece over it,
 * clamped by the drip edge. `supports`: middle of every rafter or ledge.
 * - across the slope: supports at x, over s = [from, to] of the rafters;
 * - `down` the slope (lid on cross ledges): supports at s, over x = [from, to] of the ledges.
 */
export function smallRoof(b, Q, { Ls, x0, x1, n, dir, supports, from, to, down = false, flap = 30, label = 'roof boarding–rafter' }) {
  const t = 20, part = { name: 'Roof boarding', section: '20x95', groups: ['panel'], remark: 'tongue and groove' };
  const at = (along, over, h = 0) => (down ? Q(along, over, h) : Q(over, along, h));        // along: supports, over: across the board
  const attach = (q) => {
    const lo = Math.max(q.a0 + 14, from + 8), hi = Math.min(q.a1 - 14, to - 8);
    if (hi < lo) return;
    for (const c of supports) {
      const rows = hi - lo >= 20 ? [lo, hi] : [(lo + hi) / 2];
      // one row, or two rows in different parts (post and rail): 2 screws side by side in each
      const wide = rows.length === 1 || componentAt(b, at(c, lo, -10)) !== componentAt(b, at(c, hi, -10));
      for (const v of rows) for (const dc of wide ? [-11, 11] : [0]) b.screw({ pos: at(c + dc, v, t), dir: n.map((k) => -k), through: t, receive: 45, insertion: 25, type: 'deckScrew', label });
    }
  };
  if (down) for (const q of distribution(x0, x1, 95, 0, 'equal')) {
    b.part({ ...part, poly: [Q(0, q.a0), Q(0, q.a1), Q(Ls, q.a1), Q(Ls, q.a0)], n, as: dir, length: Ls, rip: q.rip, ripCuts: q.rip ? 1 : 0 });
    attach(q);
  } else roofBoarding(b, Q, { rows: distribution(0, Ls, 95, 0), x0, x1, n, part, attach: (_, q) => attach(q) });
  const m2 = ((x1 - x0 + 100) * (Ls + 100)) / 1e6;
  b.cladding({ name: 'EPDM roof', poly: [Q(-2, x0 - 2, t), Q(-2, x1 + 2, t), Q(Ls + 2, x1 + 2, t), Q(Ls + 2, x0 - 2, t)], n, as: [1, 0, 0], t: 1.5, colour: '#2f3033', kg: m2 * 1.4 });
  dripEdge(b, Q, { s0: -2, s1: Ls + 2, x0: x0 - 2, x1: x1 + 2, hTop: t + 3, flap, edges: ['begin', 'end', 'left', 'right'], dir });
  b.article('epdm', Math.ceil(m2 * 10) / 10, 'roof in one piece, folded 50 mm over the edges and clamped by the drip edge');
}
