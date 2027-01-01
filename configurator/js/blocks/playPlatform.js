// Parts of a play platform at home (climbing tower, tree house): a barrier of upright boards that nobody can climb and a ladder
// between two grab posts. Sizes after EN 71-8: openings < 89 or > 230 mm, rungs ≤ 310 mm apart and 16–45 mm thick, ladder 55–90°.
// Axes: u along the side, v outwards with v = 0 the outside of the rim, z up.
import { norm, rad } from '../core/geo.js';
import { moveClear } from './railing.js';

const S = 45, JW = 70, RAIL = 70, BT = 22;
/** Clear width of the ladder opening: at most 500 without a rail across it (EN 1176-1). */
export const LADDER = 500;

/** Upright boards over a … e, at most 86 mm between them: [[start, width], …]; one board alone in the middle. */
export function uprights(a, e) {
  const n = Math.max(1, Math.ceil((e - a + 86) / 181 - 1e-6)), w = Math.min(95, (e - a - 5 * (n - 1)) / n);
  return n === 1 ? [[(a + e - w) / 2, w]] : Array.from({ length: n }, (_, i) => [a + (i * (e - a - w)) / (n - 1), w]);
}

/**
 * The boards `us` ([start, width], from uprights) of a barrier, screwed from the inside into rim (145 high from zr) and rail (up to zB).
 * lim: where a screwdriver reaches the inside of the rim; taken: centres of joists against it.
 */
export function barrierBoards(A, { us, zr, zB, lim, taken = [] }) {
  for (const [u, wb] of us) {
    A.block('Barrier board', '22x95', [u, 0, zr], [u + wb, BT, zB], { visible: 'front', rip: wb < 95 ? wb : undefined, ripCuts: 1 });
    // two screws side by side at each rail, clear of the joists and of the side rails in the corners
    const lo = Math.max(u + 14, lim[0]), hi = Math.min(u + wb - 14, lim[1]), pair = [Math.min(lo + 8, hi), Math.max(hi - 8, lo)];
    const [r1, r2] = pair.map((x) => Math.max(lo, Math.min(hi, moveClear(x, taken, 34))));
    for (const z of [zr + 40, zr + 105]) for (const [x, d] of [[r1, 0], [Math.abs(r2 - r1) < 16 ? (r1 + 16 > hi ? r1 - 16 : r1 + 16) : r2, 6]]) A.screw([x, -S, z + d], [0, 1, 0], { through: S, receive: BT, insertion: 15, type: 'structuralScrew5', label: 'rim–barrier board (from inside)' });
    for (const [i, x] of pair.entries()) A.screw([x, -S, zB - RAIL + 22 + 26 * i], [0, 1, 0], { through: S, receive: BT, insertion: 15, type: 'structuralScrew5', label: 'barrier rail–barrier board (from inside)' });
  }
}

/** Sloping stringers between the grab posts of an opening: plumb against the rim, level on a slab. Returns the outer edge v(z). */
export function stringers(k, { A, w, beta, us, name }) {
  const { b, zr, Hp } = k, t = Math.tan(rad(beta)), vi = (z) => (zr - z) / t, vo = (z) => vi(z) + 95 / Math.sin(rad(beta));
  for (const u of us) A.part(name, '45x95', [[0, zr], [vi(0), 0], [vo(0), 0], [vo(Hp), Hp], [0, Hp]].map(([v, z]) => [u - S / 2, v, z]), [1, 0, 0], norm([0, -1 / t, 1]), { remark: `${beta}° to the ground: foot level on a slab, top plumb against the rim` });
  for (const s of [-1, 1]) for (const z of [52, 113]) b.bolt({ pos: A.p((s * w) / 2 + s * JW, S / 2, zr + z), dir: A.d(-s, 0, 0), clamp: JW + S, d: 10, label: `grab post–${name.toLowerCase()}` });
  return { vi, vo };
}

/** Distance between the rungs: below 280 a head fits in between and sticks (89–230 mm clear), above 310 the step is too high. */
const PITCH = [280, 310];
/** Parts the ladder of height Hp is divided into (one more than its rungs). */
const parts = (Hp) => Math.max(1, Math.round(Hp / 298));

/** Platform height (whole cm) nearest to the asked one that gives a safe distance between the rungs; of two equally near ones the lower. */
export function ladderHeight(asked) {
  const safe = (H) => { const r = H / parts(H); return r >= PITCH[0] && r <= PITCH[1]; };
  for (let d = 0; ; d += 10) for (const H of [asked - d, asked + d]) if (safe(H)) return H;
}

/** Ladder of 75° between two grab posts 45 × 70 round u = 0; k: b, Hp (deck), zr (underside of the rim). Sets k.rung, k.nR and k.foot. */
export function ladder(k, A) {
  const { b, Hp } = k, w = LADDER, n = parts(Hp), us = [-1, 1].map((s) => s * (w / 2 - S / 2));
  b.begin('Ladder', 'two stringers with rungs between them');
  const { vi } = stringers(k, { A, w, beta: 75, us, name: 'Ladder stringer' });
  for (let i = 1; i < n; i++) {
    const z = (i * Hp) / n, v = vi(z - 22.5) + 49;
    A.block('Rung', '45x45', [-w / 2 + S, v - 22.5, z - S], [w / 2 - S, v + 22.5, z], { remark: 'round over all four edges (r 8)' });
    for (const s of [-1, 1]) for (const d of [-9, 9]) A.screw([(s * w) / 2, v + d, z - 22.5 + d], [-s, 0, 0], { through: S, receive: 400, insertion: 75, type: 'structuralScrew6', label: 'ladder stringer–rung' });
  }
  b.end();
  k.rung = Hp / n; k.nR = n - 1; k.foot = vi(0) + 98;
}
