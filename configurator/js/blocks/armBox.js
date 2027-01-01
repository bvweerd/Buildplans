// Arm boxes and sloping back of indoor seats (sofa, armchair, rocking chair, pull-out kitchen bench). Seat and back stand between two arm
// boxes that run from front to rear; all screws come from inside.
//  - arm box, from the inside out: seat side rail and upper arm rail (45), then the legs (45); slats between the legs; arm board on top;
//  - back: a sloping stile on each side against the inside of the seat side rail (ends flush with its underside) and the upper arm rail,
//    two or three rails across in front of the stiles, upright boards in front of the rails, a capping board on top.
import { norm } from '../core/geo.js';
import { parseSize } from '../core/catalogue.js';
import { distribution } from './basis.js';

/** Thickness of an arm box (rail + leg), and of the back measured square to it (board + rail + stile). */
export const ARM = 90;
/** Width of the arm board: flush with the inside of the box, the rest sticks out on the outside. */
export const CAP = 118;
export const BACK = { board: 21, rail: 45, stile: 70 };

/**
 * One arm box. s: side (±1); xi: inside of the box; yF/yR: front and rear of the legs; railY: front of the seat side rail;
 * zS/seatRail: underside and size of the seat side rail; zArm: underside of the arm board; feet: underside of front and rear leg.
 */
export function armBox(A, { s, xi, yF, yR, railY, zS, seatRail = '45x95', zArm, feet = [0, 0], slats = true, name = 'Arm box' }) {
  const { b } = A, hR = parseSize(seatRail).w, xm = xi + 45, xo = xi + ARM, X = (x) => s * x;
  const span = (x0, x1) => (s > 0 ? [x0, x1] : [-x1, -x0]);
  b.begin(name, `legs, seat side rail, upper arm rail${slats ? ', slats' : ''} and arm board; all screws from inside`);
  const [l0, l1] = span(xm, xo), [r0, r1] = span(xi, xm);
  A.block('Front arm leg', '45x95', [l0, yF, feet[0]], [l1, yF + 95, zArm], { visible: 'front', remark: 'round over the edges' });
  A.block('Rear arm leg', '45x70', [l0, yR - 70, feet[1]], [l1, yR, zArm], { remark: 'round over the edges' });
  A.block('Seat side rail', seatRail, [r0, railY, zS], [r1, yR, zS + hR]);
  A.block('Upper arm rail', '45x45', [r0, yF + 30, zArm - 45], [r1, yR, zArm], { chamfer: { direction: [0, -1, -1], size: 25 }, remark: 'front chamfered at 45°' });
  const legs = [[Math.max(yF, railY) + 14, yF + 95 - 12], [yR - 58, yR - 12]];
  for (const [y0, y1] of legs) for (const [y, z] of [[y0, zS + 22], [y1, zS + hR / 2], [y0, zS + hR - 22]]) A.screw([X(xi), y, z], [s, 0, 0], { through: 45, receive: 45, insertion: 35, type: 'structuralScrew6', label: 'seat side rail–arm leg (from inside, + glue)' });
  for (const [y0, y1] of [[yF + 62, yF + 83], legs[1]]) for (const y of [y0, y1]) A.screw([X(xi), y, zArm - 22.5 + (y === y0 ? 8 : -8)], [s, 0, 0], { through: 45, receive: 45, insertion: 35, type: 'structuralScrew6', label: 'upper arm rail–arm leg (from inside, + glue)' });
  b.glue(2);
  if (slats) {
    const y0 = yF + 95, y1 = yR - 70, n = Math.max(2, Math.round((y1 - y0 - 30) / (69 + 30))), gap = (y1 - y0 - n * 69) / (n + 1), [a0, a1] = span(xm, xm + 21);
    for (let i = 0; i < n; i++) {
      const y = y0 + gap + i * (69 + gap);
      A.block('Arm slat', '21x69', [a0, y, zS], [a1, y + 69, zArm], { visible: 'front' });
      for (const z of [zS + hR / 2 - 15, zS + hR / 2 + 15, zArm - 22.5]) A.screw([X(xi), y + 34.5 + (z > zS + hR / 2 ? 12 : -12), z], [s, 0, 0], { through: 45, receive: 21, insertion: 15, type: 'structuralScrew5', label: 'rail–arm slat (from inside)' });
    }
  }
  const [p0, p1] = span(xi, xi + CAP), n = Math.max(3, Math.ceil((yR - yF) / 220));
  A.block('Arm board', '21x118', [p0, yF - 15, zArm], [p1, yR, zArm + 21], { visible: 'upper', chamfer: { direction: [0, -1, 0], size: 25 }, remark: 'round over all edges well' });
  for (let i = 0; i < n; i++) A.screw([X(xi + (i % 2 ? 12 : 33)), yF + 75 + (i * (yR - yF - 115)) / (n - 1), zArm - 45], [0, 0, 1], { through: 45, receive: 21, insertion: 15, type: 'structuralScrew5', label: 'upper arm rail–arm board (from below)' });
  b.end();
}

/**
 * Sizes of the sloping back. yB/z0: front of the boards at the top of the seat; beta: slope from vertical (radians); L: height along the
 * slope from z0. Q(s, x, h): point s up along the slope, h behind the front of the boards.
 */
export function backPlane({ yB, z0, beta, L }) {
  const cb = Math.cos(beta), sb = Math.sin(beta), tb = Math.tan(beta), d = [0, sb, cb], nF = [0, -cb, sb];
  const Q = (s, x, h = 0) => [x, yB + s * sb + h * cb, z0 + s * cb - h * sb];
  const yAt = (z, h = 0) => yB + (z - z0) * tb + h / cb;      // y at height z, h behind the front (square to the back)
  return { cb, sb, tb, d, nF, Q, yAt, L, top: z0 + L * cb };
}

/** Rails across the back: a third one halfway in a wide back. */
export const backRails = (xi) => (xi > 800 ? 3 : 2);

/** The back between the arm boxes. V: backPlane; xi: inside of the arm boxes; zS: underside of the stiles; zArm: as armBox; s0: start of the boards. */
export function slopingBack(A, V, { xi, zS, zSeat, zArm, s0 = 12, board = '21x95' }) {
  const { b } = A, { cb, sb, d, nF, Q, yAt, L } = V, hR = BACK.board + BACK.rail, hS = hR + BACK.stile;
  const sTop = L - 25;                                      // stile ends below the capping board
  const r0 = Math.max(s0 + 18, 40), rails = Array.from({ length: backRails(xi) }, (_, i, n = backRails(xi) - 1) => r0 + (i * (L - 70 - r0)) / n);
  b.begin('Back', 'rails across with upright boards screwed on from behind, capping board, then two sloping stiles');
  for (const r of rails) {
    b.part({ name: 'Back rail', section: '45x70', poly: [Q(r, -xi, hR), Q(r, xi, hR), Q(r + 70, xi, hR), Q(r + 70, -xi, hR)], n: nF, as: [1, 0, 0], length: 2 * xi });
  }
  const { t, w } = parseSize(board);
  for (const q of distribution(-xi, xi, w, 3, 'equal')) {
    b.part({ name: 'Back board', visible: 'front', section: board, rip: q.rip, ripCuts: q.rip ? 1 : 0, poly: [Q(s0, q.a0, t), Q(L, q.a0, t), Q(L, q.a1, t), Q(s0, q.a1, t)].reverse(), n: nF, as: norm(d), length: L - s0, remark: 'round over the front edges' });
    const e = Math.min(18, (q.a1 - q.a0) / 2 - 12), free = xi - 45 - 8;   // free: clear of the stile behind the ends of the rails
    const lo = Math.max((q.a0 + q.a1) / 2 - e, -free), hi = Math.min((q.a0 + q.a1) / 2 + e, free), us = lo === -free ? [lo, Math.max(hi, lo + 24)] : [Math.min(lo, hi - 24), hi];
    for (const r of rails) for (const f of [-1, 1]) b.screw({ pos: Q(r + 35 + f * 12, us[(f + 1) / 2], hR), dir: nF, through: BACK.rail, receive: t, insertion: 15, type: 'structuralScrew5', label: 'back rail–back board (from behind)' });
  }
  // capping board square to the slope: 8 mm in front of the boards, over the rail and the stiles
  b.part({ name: 'Back capping board', visible: 'upper', section: '21x118', poly: [Q(L, -xi, -8), Q(L, xi, -8), Q(L, xi, 110), Q(L, -xi, 110)], n: d, as: [1, 0, 0], length: 2 * xi, remark: 'round over all edges well' });
  const n = Math.max(3, Math.ceil((2 * xi) / 350));
  for (let i = 0; i < n; i++) b.screw({ pos: Q(L - 70, -xi + 60 + (i * (2 * xi - 120)) / (n - 1), t + BACK.rail / 2 + (i % 2 ? 8 : -8)), dir: d, through: 70, receive: 21, insertion: 14, type: 'structuralScrew5', label: 'back rail–capping board (from below)' });
  // the stiles last: they stand in front of the screws of the outer boards
  for (const s of [-1, 1]) {
    const x = s > 0 ? xi - 45 : -xi, P = (q) => [x, q[1], q[2]];
    b.part({ name: 'Back stile', section: '45x70', poly: [[x, yAt(zS, hR), zS], [x, yAt(zS, hS), zS], P(Q(sTop, x, hS)), P(Q(sTop, x, hR))], n: [1, 0, 0], as: norm(d), length: sTop + (V.Q(0, 0)[2] - zS) / cb, angleA: +((Math.atan2(sb, cb) * 180) / Math.PI).toFixed(1), angleB: 0, remark: 'bottom horizontal when installed, top square' });
    for (const [z0, z1, lab] of /** @type {[number, number, string][]} */ ([[zS + 24, zSeat - 24, 'seat side rail'], [zArm - 32, zArm - 13, 'upper arm rail']])) for (const [z, f] of [[z0, -16], [z1, 16]])
      b.screw({ pos: [s * (xi - 45), yAt(z, hR + BACK.stile / 2 + (z1 - z0 < 30 ? f : f / 2)), z], dir: [s, 0, 0], through: 45, receive: 45, insertion: 35, type: 'structuralScrew6', label: `back stile–${lab} (from inside, + glue)` });
    b.glue(1);
  }
  for (const r of rails) {
    for (const s of [-1, 1]) for (const f of [-14, 14]) b.screw({ pos: Q(r + Math.min(35, sTop - r - 14 - 8) + f, s * (xi - 22.5 - f / 2), hS), dir: nF, through: BACK.stile, receive: BACK.rail, insertion: 30, type: 'structuralScrew5', label: 'back stile–back rail (from behind, + glue)' });
    b.glue(1);
  }
  b.end();
}
