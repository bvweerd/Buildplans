// Room for the screwdriver: a screw driven from inside is of no use when a corner block or a batten that is already there covers its head.
import { boundsOf, inside, lineDistance } from '../core/geo.js';

const ROOM = 150;                                          // a right-angle head with the longest bit that still turns
const COVERED = 60;                                        // less than this: nothing gets at the head
const STEPS = [0, ...Array.from({ length: 12 }, (_, i) => 10 * (i + 1)).flatMap((k) => [k, -k])];

/** Free distance straight behind a screw head (at most ROOM): up to the first part of `parts` there. */
export function freeBehind(parts, pos, dir, max = ROOM) {
  const side = [0, 1, 2].filter((i) => Math.abs(dir[i]) < 0.7).slice(0, 2), far = pos.map((x, i) => x - max * dir[i]);
  const near = parts.filter((d) => boundsOf(d).every(([lo, hi], i) => Math.min(pos[i], far[i]) - 6 <= hi && Math.max(pos[i], far[i]) + 6 >= lo));
  if (near.length) for (let k = 3; k < max; k += 6) {
    const p = pos.map((x, i) => x - k * dir[i]);
    const ring = [p, ...side.flatMap((i) => [-5, 5].map((h) => p.map((x, j) => (j === i ? x + h : x))))];
    if (ring.some((q) => near.some((d) => inside(d, q, -0.5)))) return k;
  }
  return max;
}

/**
 * Shift [ds, dr] that brings a covered screw head into the open, [0, 0] when it can be reached as it is or nowhere else.
 * @param {any} b @param {(ds: number, dr: number) => number[]} at  head for a shift along and across the board
 * @param {number[]} dir @param {{ through: number, L: number, from: any, into: any }} o  from: part with the head, into: part with the point (glued: any board of that panel)
 */
export function clearHead(b, at, dir, { through, L, from, into }) {
  const start = at(0, 0);
  if (freeBehind(b.parts, start, dir) >= COVERED) return [0, 0];
  const on = (p, k, part, tol) => inside(part, p.map((x, i) => x + k * dir[i]), tol);
  const panel = into.glued ? b.parts.filter((d) => d.glued && d.name === into.name) : [into];
  const fits = (p) => on(p, 4, from, -4) && panel.some((d) => on(p, through + 4, d, -3))
    && b.fastening.every((f) => lineDistance(p, dir, L, f.pos, f.dir, f.L ?? f.clamp ?? 0) >= 9);
  let best = null, most = COVERED;
  const shifts = STEPS.flatMap((k) => (k ? [[k, 0], [0, k]] : [])).concat([-1, 1].flatMap((s) => [-1, 1].flatMap((r) => [20, 40, 60].flatMap((k) => [[s * k, r * 20], [s * 20, r * k]]))));
  for (const [ds, dr] of shifts) {
    const p = at(ds, dr);
    if (!fits(p)) continue;
    const room = freeBehind(b.parts, p, dir);
    if (room >= ROOM) return [ds, dr];
    if (room > most) { most = room; best = [ds, dr]; }
  }
  return best ?? [0, 0];
}
