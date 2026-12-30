// Frame of a tool that you walk behind: two beams from the wheel to the back, two sloping handles on their outside, struts above
// the tool and a crossbar as grip. Travels along +x; the axle is at x = 0. Wheel hoe and seed drill.
import { parseSize } from '../core/catalogue.js';
import { axes } from './basis.js';
import { WHEEL_R } from './cartWheels.js';

const S = 45;

/**
 * yb: inside of the beams from the centre; beam: section on edge; front: beams in front of the axle; tool: where the push goes into
 * the ground (x, negative); from: where the handle meets the beam (x); reach: crossbar behind the axle; grip: its height; bar: its
 * length; d: axle; onCentre: remark on the beams. Returns { zb, zt } of the beams.
 * @param {any} b
 * @param {{ yb: number, beam?: string, front?: number, tool: number, from?: number, reach?: number, grip: number, bar?: number, d?: number, hole?: number, holeLabel?: string }} o
 */
export function walkingFrame(b, { yb, beam = '45x45', front = 60, tool, from = -250, reach = 1180, grip, bar = 560, d = 20, hole = d + 1, holeLabel = `axle Ø${d}` }) {
  const A = axes(b), h = parseSize(beam).w, zb = WHEEL_R - h / 2, zt = zb + h, x1 = -reach, z1 = grip - S / 2;
  const L = Math.hypot(x1 - from, z1 - WHEEL_R), dir = [(x1 - from) / L, 0, (z1 - WHEEL_R) / L], n = [dir[2], 0, -dir[0]];      // n: square to the handle, up
  const at = (s, k, y) => [from + s * dir[0] + k * n[0], y, WHEEL_R + s * dir[2] + k * n[2]], centre = (x) => WHEEL_R + ((x - from) * dir[2]) / dir[0];
  const xs = tool, cos = Math.abs(dir[0]);
  for (const e of [-1, 1]) {
    A.block('Beam', beam, [tool - S, e * yb, zb], [front, e * (yb + S), zt], { chamfer: [{ direction: [1, 0, 0], size: 15 }], remark: `hole Ø${hole} at ${front} mm from the front end` });
    A.hole([0, e * (yb + S), WHEEL_R], [0, -e, 0], { d: hole, L: S, label: holeLabel });
    const y = e > 0 ? yb + S : -yb - 2 * S, yo = e * (yb + 2 * S);
    b.part({ name: 'Handle', section: '45x45', poly: [at(-45, -S / 2, y), at(L + 45, -S / 2, y), at(L + 45, S / 2, y), at(-45, S / 2, y)], n: [0, 1, 0], as: dir, remark: 'round over all edges' });
    b.bolt({ pos: [from, yo, WHEEL_R], dir: [0, -e, 0], clamp: 2 * S, d: 8, label: 'handle–beam' });
    // the strut stands on the beam above the tool, so the push goes into the ground there
    const upper = (x) => centre(x) + S / 2 / cos + 14;
    b.part({ name: 'Strut', section: '45x45', poly: [[xs - S / 2, zt], [xs + S / 2, zt], [xs + S / 2, upper(xs + S / 2)], [xs - S / 2, upper(xs - S / 2)]].map(([x, z]) => [x, e > 0 ? yb : -yb - S, z]), n: [0, 1, 0], as: [0, 0, 1], remark: 'upper end parallel to the handle, 14 mm past it' });
    b.bolt({ pos: [xs, yo, centre(xs)], dir: [0, -e, 0], clamp: 2 * S, d: 8, label: 'handle–strut' });
    for (const [dx, dy] of [[-10, 14], [10, 31]]) A.screw([xs + dx, e * (yb + dy), zb], [0, 0, 1], { through: h, receive: 150, insertion: 50, type: 'structuralScrew5', label: 'beam–strut (from below)' });
  }
  const ends = [at(L - 45, S / 2, -bar / 2), at(L, S / 2, -bar / 2), at(L, S / 2, bar / 2), at(L - 45, S / 2, bar / 2)];
  b.part({ name: 'Crossbar', section: '45x45', poly: ends, n, as: [0, 1, 0], remark: 'round to a comfortable grip' });
  for (const e of [-1, 1]) for (const [ds, dy] of [[-10, -10], [10, 10]]) b.screw({ pos: at(L - 22.5 + ds, -S / 2, e * (yb + 1.5 * S + dy)), dir: n, through: S, receive: S, insertion: 32, type: 'structuralScrew5', label: 'handle–crossbar (from below)' });
  b.bending({ name: 'Handle', L: Math.hypot(x1 - tool, z1 - centre(tool)), t: S, w: S, n: 2, P: 200, kind: 'cantilever' });
  return { zb, zt, back: tool - S, total: reach + 45 };
}

/** Board on edge between the two beams, screwed through them from both sides. */
export function crossPiece(A, { name, size, yb, x, z, remark = undefined, depth = 45 }) {
  const { w } = parseSize(size), b = A.b;
  A.block(name, size, [x, -yb, z], [x + 45, yb, z + w], { remark });
  for (const e of [-1, 1]) for (const f of [0.27, 0.73]) A.screw([x + 22.5 + (f > 0.5 ? 8 : -8), e * (yb + 45), z + f * Math.min(w, depth)], [0, -e, 0], { through: 45, receive: 2 * yb, insertion: 50, type: 'structuralScrew5', label: `beam–${name.toLowerCase()}` });
  return b;
}
