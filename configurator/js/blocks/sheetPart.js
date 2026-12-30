// A piece of sheet with any convex outline (sloped side, gable, roof panel). b.sheet() only makes rectangles along the axes.
import { cross, dot, norm } from '../core/geo.js';

/**
 * poly: corners of one face in world coordinates; n: normal towards the other face; as: length direction of the piece.
 * translate: shift per corner at the other face, for a bevelled edge.
 * The sheet plan takes the rectangle round the outline.
 */
export function sheetPart(b, { name, kind, thickness, poly, n, as, remark, visible = undefined, translate = undefined }) {
  const U = norm(as), V = cross(norm(n), U);
  const span = (a) => Math.max(...poly.map((p) => dot(p, a))) - Math.min(...poly.map((p) => dot(p, a)));
  const l = span(U), w = span(V);
  if (!b.cat.chooseSheetFormat(kind, thickness, w, l)) b.message('error', `${name}: ${Math.round(w)} × ${Math.round(l)} mm is larger than the largest standard sheet ${b.cat.sheet(kind)?.name_sv ?? kind}. Choose boards or a smaller size.`, 'material.sheetFormat');
  const d = b.part({ name, section: `${thickness}x${Math.ceil(w)}`, group: kind, kind: 'sheet', poly, n, as: U, length: l, sheet: { kind, thickness, b: w, l }, remark, visible, translate });
  d.section = `${thickness}`;
  return d;
}
