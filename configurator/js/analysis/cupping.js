// Boards that are free to cup: a wide board with one screw where it crosses a support. Dry on one side it bends hollow, and the
// edges come loose: two screws, each about a quarter from the edge. Pure; used by tests/cupping.test.mjs.
import { add, dot, inside, mul, spaceIndex } from '../core/geo.js';
import { isSteel, woodParts } from '../core/model.js';

/** From this width (mm) a board of at most THICK mm gets two screws per crossing, when support and board overlap at least ROOM mm across it. */
export const WIDE = 70, THICK = 34, ROOM = 50;
/** Another screw this near along the board (mm) and this far across it makes it a pair, also in the next support. */
const NEAR = 80, APART = 20;

/**
 * Crossings with one screw: the board, its support and the screw. Left out: what is glued, and boards that hold each other
 * (tongue and groove, weatherboarding that overlaps): they have to move, one screw per support is right there.
 * @param {any} model
 * @returns {{ board: any, support: any, screw: any }[]}
 */
export function singleScrews(model) {
  const parts = woodParts(model).filter((/** @type {any} */ d) => !isSteel(d)), idx = spaceIndex(parts), per = new Map(), through = new Map(), out = [];
  for (const f of model.fastening) {
    if (!f.pos || !f.dir) continue;
    const L = f.L ?? f.clamp ?? 0, head = idx.at(add(f.pos, mul(f.dir, 1))), point = idx.at(add(f.pos, mul(f.dir, L - 1)), 0.6, head);
    if (!head || !point) continue;
    for (let q = 5; q < L; q += 6) { const d = idx.at(add(f.pos, mul(f.dir, q))); if (d) (through.get(d) ?? through.set(d, new Set()).get(d)).add(f); }
    for (const [board, support] of [[head, point], [point, head]]) {
      const k = per.get(board) ?? per.set(board, new Map()).get(board);
      (k.get(support) ?? k.set(support, []).get(support)).push(f);
    }
  }
  /** Place of a fastening in the plane of a board: along its length, across its width. */
  const at = (/** @type {any} */ board, /** @type {any} */ f) => [dot(f.pos, board.U), dot(f.pos, board.V)];
  for (const [board, k] of per) {
    if (board.kind !== 'beam' || board.glued || board.works || board.t > THICK || (board.rip ?? board.w) < WIDE) continue;
    const across = board.V, all = [...through.get(board) ?? []].map((f) => at(board, f));
    for (const [support, list] of k) {
      const f = list[0];
      if (list.length > 1 || f.kind !== 'screw' || /glue|tongue|weatherboard/i.test(f.label ?? '') || Math.abs(dot(f.dir, board.n)) < 0.9) continue;
      const [u, v] = at(board, f);
      if (all.some(([u2, v2]) => Math.abs(u2 - u) <= NEAR && Math.abs(v2 - v) >= APART)) continue;   // a support beside it holds the other edge
      // how far board and support overlap across the board, measured through the screw
      const both = (/** @type {number} */ s) => [1, f.L - 1].every((q) => { const p = add(add(f.pos, mul(f.dir, q)), mul(across, s)); return inside(board, p, 0.3) || inside(support, p, 0.3); });
      let a = 0, c = 0; while (a < 200 && both(-a - 2)) a += 2; while (c < 200 && both(c + 2)) c += 2;
      if (a + c >= ROOM) out.push({ board, support, screw: f });
    }
  }
  return out;
}
