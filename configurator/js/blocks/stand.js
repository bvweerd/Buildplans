// Workshop stand of posts and rails (shop cart, router table): two side frames – legs with short rails on their inside – joined
// by long rails on the outside of the legs, all screwed twice per crossing; shelves on corner cleats against the long rails.
import { distributeBoards } from './distribute.js';
import { parseSize } from '../core/catalogue.js';
import { axes, cornerCleat } from './basis.js';

/**
 * X, Y: outside of the rails; zFoot: underside of the legs; zTop: top of legs and top rails; leg: section (wide side along x);
 * levels: [{ z (underside of the rails), shelf (boards on them), name }] below the top; extend: the top rails run this far
 * past +X (push handle).
 * Returns { xInner (inner face of the short rails), yInner (inner face of the long rails), xLeg (inner face of the legs), wr }.
 */
export function stand(b, { X, Y, zFoot = 0, zTop, leg = '45x70', rail = '45x70', levels = [], extend = 0 }) {
  const { t: tl, w: wl } = parseSize(leg), { t: tr, w: wr } = parseSize(rail);
  const xInner = X - wl - tr, yInner = Y - tr, rows = [{ z: zTop - wr, name: 'top rail', shelf: false }, ...levels];
  for (const s of [1, -1]) {
    b.begin('Side frame', '2 legs with short rails on the inside, screwed through the legs');
    for (const sy of [1, -1]) {
      const x0 = s > 0 ? X - wl : -X, y0 = sy > 0 ? yInner - tl : -yInner;
      b.block({ name: 'Leg', section: leg, min: [x0, y0, zFoot], max: [x0 + wl, y0 + tl, zTop] });
    }
    for (const { z, name } of rows) {
      const x0 = s > 0 ? xInner : -xInner - tr;
      b.block({ name: `Short ${name}`, section: rail, min: [x0, -yInner, z], max: [x0 + tr, yInner, z + wr] });
      for (const sy of [1, -1]) for (const dz of [-0.25, 0.25])
        b.screw({ pos: [s * X, sy * (yInner - tl / 2), z + wr / 2 + dz * wr], dir: [-s, 0, 0], through: wl, receive: tr, insertion: 40, type: 'structuralScrew6', label: 'leg–short rail' });
    }
    b.end();
  }
  for (const { z, name } of rows) for (const s of [1, -1]) {
    const x1 = name === 'top rail' ? X + extend : X;
    b.block({ name: `Long ${name}`, section: rail, min: [-X, Math.min(s * Y, s * yInner), z], max: [x1, Math.max(s * Y, s * yInner), z + wr], ...(x1 > X ? { chamfer: { direction: [1, 0, -1], size: 25 } } : {}), remark: 'screwed onto the legs (outside)' });
    for (const sx of [1, -1]) for (const dz of [-0.25, 0.25]) {
      b.screw({ pos: [sx * (X - wl / 2), s * Y, z + wr / 2 + dz * wr], dir: [0, -s, 0], through: tr, receive: tl, insertion: 35, type: 'structuralScrew6', label: 'long rail–leg' });
      b.screw({ pos: [sx * (xInner + tr / 2), s * Y, z + wr / 2 + dz * wr], dir: [0, -s, 0], through: tr, receive: 80, insertion: 75, type: 'structuralScrew6', label: 'long rail–short rail' });
    }
  }
  for (const { z, shelf, title = 'Lower shelf' } of levels) if (shelf) shelfOn(b, { x0: -(X - wl), x1: X - wl, Y, xInner, yInner, z: z + wr, title });
  return { xInner, yInner, xLeg: X - wl, wr };
}

/** Shelf boards 22 × 145 across the long rails, from below through a corner cleat on their inside. */
function shelfOn(b, { x0, x1, Y, xInner, yInner, z, title }) {
  const cleats = [1, -1].map((s) => cornerCleat(axes(b), { name: 'Rail corner cleat', u0: -xInner, u1: xInner, v: s * yInner, side: -s, z, outside: false, receive: 45, label: 'corner cleat–rail (+ glue)' }));
  for (const q of distributeBoards(x0, x1, 145, 3, 110)) {      // outer boards ≥ 110: they reach past the short rail onto the cleat
    b.block({ name: title, visible: 'upper', section: '22x145', rip: q.rip, ripCuts: 1, min: [q.a0, -Y, z], max: [q.a1, Y, z + 22] });
    const a = Math.max(q.a0 + 10, -xInner + 12), c = Math.min(q.a1 - 10, xInner - 12), m = (c - a) * 0.15;
    for (const k of cleats) for (const x of [a + m, c - m]) k.lower(x, { receive: 22, label: 'shelf–corner cleat (from below)' });
  }
}
