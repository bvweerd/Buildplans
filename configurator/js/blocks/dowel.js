// Dowel joint with glue: dowels at the given points on the joint face, half in each part.
import { add, mul, norm } from '../core/geo.js';

/**
 * at: points on the joint face, one per dowel; dir: from the piece with the end grain into the other part; into: depth in
 * the other part (the rest goes into the end grain); seam: the glue line [p1, p2] on the drawing.
 * @param {any} b
 * @param {{ at: number[][], dir: number[], d?: number, L?: number, into?: number, seam: [number[], number[]], label: string }} o
 */
export function dowelJoint(b, { at, dir, d = 8, L = 50, into = L / 2, seam, label }) {
  const n = norm(dir);
  for (const p of at) b.hole({ pos: add(p, mul(n, into - L)), dir: n, d, L, label: `dowel Ø${d} × ${L} + glue (${label})` });
  b.glueSeamLine(...seam);
  b.glue(1);
  b.article('woodDowel', at.length, 'fluted wood dowels, with wood glue');
}
