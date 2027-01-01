// Working table on a leg frame: a top of long boards on flat bearers between the long rails, and a slatted shelf below. All
// screwed from below, so nothing shows in the top. Butcher table, machine stand, assembly table, sharpening station.
import { axes, cornerCleat, distribution } from './basis.js';
import { parseSize } from '../core/catalogue.js';
import { LEG, legFrame, RAIL } from './legFrame.js';
import { screwType } from './parameters.js';

/** Text step for a glued top on bearers. */
export const SLOTS = 'Drill the holes in the bearers Ø6: round in the middle, and as slots from front to rear (two holes side by side, cut out between them) where they are more than 100 mm from the middle. Screw the top on from below with a washer under every head in a slot: the glued top swells and shrinks several millimetres and must be able to slide.';

const T = 28, END = RAIL + LEG;                            // shelf slat; end rail and leg

/**
 * Table 2X × 2Y over the rails, top at H. top: section of the boards along u (gap: between them; glued: one panel); over: how
 * far it reaches past the rails (overU: at the ends); shelf: top of the low rails above z0 (0: only a rail ring at 70, no slats); z0: underside of the legs.
 * Returns { zt (underside of the top), t, xi, yi (inside of the rails), legs (centre u, v of a leg) }.
 * @param {any} b
 * @param {{ X: number, Y: number, H: number, top?: string, topGroups?: string[], gap?: number, glued?: boolean, over?: number, overU?: number, shelf?: number, z0?: number, name?: string, outside?: boolean, remark?: string }} o
 */
export function workTable(b, { X, Y, H, top = '45x95', topGroups = ['structural'], gap = 0, glued = true, over = 20, overU = over, shelf = 270, z0 = 0, name = 'Top', outside = false, remark = undefined }) {
  const { t, w } = parseSize(top), zt = H - t, yi = Y - RAIL, A = axes(b, { o: [0, 0, z0] }), h = zt - z0;
  b.begin('Base', 'four legs, long rails bolted outside them, bearers under the top');
  legFrame(A, { X, Y, top: h, rails: [{ name: 'Top', z: h - 95, h: 95 }, { name: 'Low', z: (shelf ? shelf - 70 : 70), h: 70 }], remark });
  // flat bearers beside the legs and at most 500 apart
  const ua = X - END - 35, n = Math.max(2, Math.ceil((2 * ua) / 500) + 1), us = Array.from({ length: n }, (_, i) => -ua + (i * 2 * ua) / (n - 1));
  for (const u of us) {
    A.block('Top bearer', '45x70', [u - 35, -yi, h - 45], [u + 35, yi, h]);
    for (const d of [-1, 1]) for (const du of [-20, 20]) A.screw([u + du, d * Y, h - 22], [0, -d, 0], { through: RAIL, receive: 2 * yi, insertion: 55, type: 'structuralScrew5', label: 'long rail–top bearer' });
  }
  b.end();
  if (shelf) slattedShelf({ b, A, X, Y, yi, outside }, shelf);
  const B = axes(b), ins = Math.min(t - 8, 30), rows = distribution(-Y - over, Y + over, w, gap, 'equal');
  b.begin(name, glued ? 'boards glued to one panel, screwed on from below through the bearers' : 'boards screwed on from below through the bearers');
  // a wide glued panel moves across the grain: only the screws in the middle are tight, the others stand in slots
  const moves = glued && 2 * Y > 400, long = 6 + 2 * Math.ceil(Y * 0.006);
  const slot = (u, v) => {
    B.hole([u, v - (long - 6) / 2, zt - 45], [0, 0, 1], { d: 6, L: 45, to: [u, v + (long - 6) / 2, zt - 45], label: `slot 6 × ${long}` });
    b.article('washer5', 1, 'under the screw heads in the slots');
  };
  for (const q of rows) {
    B.block(`${name} board`, top, [-X - overU, q.a0, zt], [X + overU, q.a1, H], { groups: topGroups, rip: q.rip, ripCuts: q.rip ? 1 : 0, visible: 'upper', ...(glued ? { glued: true } : {}), remark: 'round over the edges' });
    const lo = Math.max(q.a0 + 16, -yi + 12), hi = Math.min(q.a1 - 16, yi - 12);
    for (const u of us) for (const [v, du] of hi - lo >= 20 ? [[lo, -12], [hi, 12]] : [[(lo + hi) / 2, -14], [(lo + hi) / 2, 14]]) if (hi > lo - 8) {
      if (moves && Math.abs(v) > 100) slot(u + du, v);
      B.screw([u + du, v, zt - 45], [0, 0, 1], { through: 45, receive: t, insertion: ins, type: screwType(45 + ins, outside), label: 'top bearer–top board (from below)' });
    }
  }
  if (glued) b.glue(rows.length - 1);
  b.end();
  return { zt, t, yi, us, legs: { u: X - RAIL - LEG / 2, v: yi - LEG / 2 } };
}

/** Slatted shelf between the legs, on cleats against the long rails (k: b, A, X, Y, yi; outside: treated timber); zt: top of the rails. */
export function slattedShelf({ b, A, X, Y, yi, outside = false }, zt) {
  const u1 = X - END - 6;
  const cleats = [-1, 1].map((d) => cornerCleat(A, { name: 'Shelf cleat', u0: -u1, u1, v: d * yi, side: -d, z: zt, outside, receive: RAIL, label: 'corner cleat–shelf rail (+ glue)' }));
  b.begin('Shelf', 'slats from front to rear between the legs, screwed from below');
  for (const q of distribution(-u1, u1, 70, 18, 'equal')) {
    A.block('Shelf slat', '28x70', [q.a0, -Y, zt], [q.a1, Y, zt + T], { groups: [outside ? 'pressureTreated' : 'batten'], rip: q.rip, ripCuts: q.rip ? 1 : 0, visible: 'upper' });
    for (const c of cleats) for (const u of [q.a0 + 16, q.a1 - 16]) c.lower(u, { receive: T, label: 'slat–cleat (from below)' });
  }
  b.end();
}
