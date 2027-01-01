// Shelf between the posts of two frames: a lath on both frames, screwed to the faces of the posts, and boards along the shelf that
// are screwed on from below. For open wardrobes, bars and racks where the posts of a frame stand in one plane.
// Axes A: u along the shelf, v across it (−: front), z up.
import { parseSize } from '../core/catalogue.js';

/** Height of a shelf lath: half a board of 95. */
export const LATH_HIGH = 45;

/**
 * Lath on the faces of the posts of a frame, top at z; u = face of the posts; s = −1: on the left side of the bay, 1: on the right.
 * v: [front, rear] of the lath; at: middles (v) of the posts; rip: real height when the lath is ripped; receive: depth of the posts;
 * pair(k): height of the screws k = −1 and 1 from the middle of the lath (default one diagonal).
 */
export function postLath(A, { name = 'Shelf lath', size = '22x95', rip = undefined, u, s, z, v: [v0, v1], at, receive = 45, label = 'shelf lath–post (+ glue)', remark = 'front end bevelled', insertion = 20, later = false }) {
  const { t, w } = parseSize(size), h = rip ?? w, x = s < 0 ? u : u - t;
  A.block(name, size, [x, v0, z - h], [x + t, v1, z], { chamfer: { direction: A.d(0, -1, -1), size: 20 }, remark, ...(rip ? { rip } : {}) });
  const fix = () => { for (const v of at) for (const k of [-1, 1]) A.screw([s < 0 ? u + t : u - t, v + k * 9, z - h / 2 + s * k * (h > 60 ? 20 : 9)], [s, 0, 0], { through: t, receive, insertion, type: 'woodScrew', label }); };
  if (!later) fix();
  return fix;
}

/**
 * Boards on two laths, screwed on from below; z = top, rows = their places across ([{ a0, a1, rip }]), clear = the screws stay between
 * these v values (beside the screws of the laths).
 * @param {any} A @param {{ name?: string, size: string, u: number[], rows: any[], z: number, clear: number[], lath?: { t: number, h: number }, extra?: any }} o
 */
export function lathBoards(A, { name = 'Shelf board', size, u: [u0, u1], rows, z, clear: [c0, c1], lath = { t: 22, h: LATH_HIGH }, extra = {} }) {
  const { t } = parseSize(size);
  for (const q of rows) {
    A.block(name, size, [u0, q.a0, z - t], [u1, q.a1, z], { visible: 'upper', ...(q.rip ? { rip: q.rip, ripCuts: 1 } : {}), ...extra });
    for (const u of [u0 + lath.t / 2, u1 - lath.t / 2]) for (const v of acrossBoard(q, [c0, c1])) A.screw([u, v, z - t - lath.h], [0, 0, 1], { through: lath.h, receive: t, insertion: t - 7, type: 'woodScrew', label: 'shelf lath–shelf board (from below)' });
  }
}

/** Two screws across a board, between the given limits. @param {any} q @param {number[]} clear */
export function acrossBoard(q, [c0, c1]) {
  const lo = Math.max(q.a0 + 15, c0), hi = Math.min(q.a1 - 15, c1);
  return [lo + (hi - lo) * 0.12, hi - (hi - lo) * 0.12];
}
