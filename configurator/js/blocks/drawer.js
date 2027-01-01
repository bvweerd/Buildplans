// Drawer of planed pine on ball-bearing runners, with a glued solid front in front of the carcass (overlay).
//  - box: sides 15 mm, inner front and back 21 mm, from shop widths (69, 95 or two glued together); the sides are screwed and
//    glued to the end grain of front and back; bottom plywood 9 mm in a groove;
//  - the front (boards glued to one panel) is screwed on from inside the drawer: no screw heads outside;
//  - runner (12.7 mm wide, 45 high) on a bearer between the posts, or against a divider.
// Axes A: u = width, v = depth (+ to the back), z up; v = `y0` is the front of the carcass.
import { distribution } from './basis.js';
import { parseSize } from '../core/catalogue.js';
import { pull } from './pull.js';

/** Space for one runner beside the drawer. */
export const RUNNER = 13;
/** Smallest height of a drawer front: the runner bearer (69) and the box have to fit behind it. */
export const FRONT_MIN = 130;

/** Box heights from whole boards: [height, widths of the boards from below]. */
const HEIGHTS = /** @type {[number, number[]][]} */ ([[69, [69]], [95, [95]], [138, [69, 69]], [164, [95, 69]], [190, [95, 95]], [259, [95, 95, 69]], [285, [95, 95, 95]]]);

/** Nominal length of the runner (steps of 50) for a clear depth. */
export const runnerLength = (deep) => Math.min(600, Math.floor((deep - 5) / 50) * 50);

/** Middle of the runner for a front whose lower edge is at z0: the bearers go in before the drawer. */
export const runnerHeight = (z0, low) => Math.max(low, z0 + 12) + 35;

/**
 * u0/u1: faces of the runner bearers; y0: front of the carcass; NL: runner length; front: { x0, x1, z0, z1 }; low/high: the
 * box stays between these heights; frontSize: boards of the front.
 * Returns { zRunner (middle of the runner), h (height of the box), w, inside }.
 */
export function drawer(A, { u0, u1, y0, NL, front, low, high, frontSize = '21x118' }) {
  const { b } = A, { x0, x1, z0, z1 } = front;
  const a = u0 + RUNNER, c = u1 - RUNNER, zb = Math.max(low, z0 + 12), y1 = y0 + NL;
  const fits = HEIGHTS.filter(([h]) => zb + h <= Math.min(high, z1 - 10));
  const [h, widths] = fits[fits.length - 1] ?? HEIGHTS[0];
  const zRunner = runnerHeight(z0, low);
  b.begin(`Drawer ${Math.round(x1 - x0)} × ${Math.round(z1 - z0)}`, 'box of planed pine: slide the bottom (plywood 9 mm) in its groove before the second side goes on; front screwed on from inside');
  // box
  const side = (u, w, zs) => A.block('Drawer side', `15x${w}`, [u, y0, zs], [u + 15, y1, zs + w], { ...(widths.length > 1 ? { glued: true } : {}), remark: 'groove 9 × 7 for the bottom, 12 mm from the lower edge' });
  let z = zb;
  for (const w of widths) {
    const joined = widths.length > 1 ? { glued: true } : {};
    side(a, w, z);
    for (const [name, v] of /** @type {[string, number][]} */ ([['Inner drawer front', y0], ['Drawer back', y1 - 21]])) {
      A.block(name, `21x${w}`, [a + 15, v, z], [c - 15, v + 21, z + w], joined);
      for (const s of [-1, 1]) for (const dz of [18, w - 18]) A.screw([s < 0 ? a : c, v + 10.5, z + dz], [-s, 0, 0], { through: 15, receive: 60, insertion: 30, type: 'woodScrew', label: 'drawer side–front/back (+ glue)' });
      b.glue(1);
    }
    z += w;
  }
  // bottom in the groove, glued all round
  const zg = zb + 12, bw = c - a - 30, bl = NL - 42, zm = zg + 4.5;
  const P0 = A.p(a + 15, y0 + 21, zg), P1 = A.p(c - 15, y1 - 21, zg + 9);
  b.sheet({ name: 'Drawer bottom', kind: 'plywood', thickness: 9, min: P0.map((x, i) => Math.min(x, P1[i])), max: P0.map((x, i) => Math.max(x, P1[i])), visible: 'upper', remark: 'in the groove all round (+ 7 mm on every side), glued' });
  // the second side last: the groove holds the bottom on all four sides
  for (const [i, w] of widths.entries()) side(c - 15, w, zb + widths.slice(0, i).reduce((q, v) => q + v, 0));
  for (const u of [a + 15, c - 15]) b.glueSeamLine(A.p(u, y0 + 40, zm), A.p(u, y1 - 40, zm));
  for (const v of [y0 + 21, y1 - 21]) b.glueSeamLine(A.p(a + 30, v, zm), A.p(c - 30, v, zm));
  b.glue(2);
  // front: boards glued to one panel, screwed on from inside
  const boards = distribution(z0, z1, parseSize(frontSize).w, 0, 'equal');
  for (const q of boards) {
    A.block('Drawer front', frontSize, [x0, y0 - 21, q.a0], [x1, y0, q.a1], { rip: q.rip, ripCuts: q.rip ? 1 : 0, visible: 'front', ...(boards.length > 1 ? { glued: true } : {}), remark: 'round over the edges' });
    const lo = Math.max(q.a0, zg + 9), hi = Math.min(q.a1, zb + h);
    if (hi - lo < 24) continue;
    const n = Math.max(2, Math.ceil((c - a - 130) / 300) + 1);
    for (let i = 0; i < n; i++) A.screw([a + 65 + (i * (c - a - 130)) / (n - 1), y0 + 21, clear((lo + hi) / 2)], [0, -1, 0], { through: 21, receive: 21, insertion: 14, type: 'woodScrew', label: 'inner front–drawer front (from inside)' });
  }
  if (boards.length > 1) b.glue(boards.length - 1);
  const wide = x1 - x0 > 700;
  pull(A.b, { pos: A.p((x0 + x1) / 2, y0 - 21, (z0 + z1) / 2), n: A.d(0, -1, 0), as: A.d(1, 0, 0), long: wide, pair: wide });
  // runners: one pair per drawer
  for (const s of [-1, 1]) b.hardware({ id: 'drawerRunner', count: s < 0 ? 1 : 0, pos: A.p(s < 0 ? u0 : u1, y0 + 2 + NL / 2, zRunner), n: A.d(-s, 0, 0), as: A.d(0, 1, 0), size: [NL, 45, RUNNER], colour: '#8a8d91', label: `drawer runner ${NL}`, explanation: 'full extension, 2 mm behind the front of the carcass; the inner part on the drawer side' });
  b.end();
  return { zRunner, h, w: c - a, inside: bw, deep: bl };

  /** Keeps a screw off the seam between two box boards. */
  function clear(v) {
    let s = zb;
    for (const w of widths) { s += w; if (Math.abs(v - s) < 8 && s < zb + h) return s - 10; }
    return v;
  }
}
