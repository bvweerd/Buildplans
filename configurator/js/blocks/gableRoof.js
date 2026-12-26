// Gable roof of boards with the ridge along x, for small buildings (bird feeder, playhouse). At the ridge one half runs over the
// other, so the roof closes: the lower half stops t/tan 2a before the ridge line, the upper one goes t/sin 2a past it.
import { rad } from '../core/geo.js';
import { distribution } from './basis.js';
import { dripEdge, roofBoarding, roofCovering } from './roof.js';

const COVER_T = { shingles: 5, capSheet: 3, roofingFelt: 2 };

/**
 * pitch in degrees; H: horizontal distance ridge–eaves (including the overhang); zr: underside of the boarding at the ridge;
 * x0/x1: ends of the boards; section, part: what the boards are; attach(Q, down, sm, q): called per board, with sm = its middle
* along the slope and `down` the direction into the roof; flap: height of the edge strip; articles: also order the drip edge; spread: 'full' or 'equal' boards.
 * Returns { Ls, m2, t } (length of the slope, area of both planes, thickness of the boards).
 */
export function gableRoof(b, { pitch, H, zr, x0, x1, section, part, cover, flap = 50, articles = true, spread = 'full', edgeLabel = undefined, attach }) {
  const a = rad(pitch), ca = Math.cos(a), sa = Math.sin(a), t = +section.split('x')[0], w = +section.split('x')[1], Ls = H / ca;
  const over = t / Math.sin(2 * a), short = t / Math.tan(2 * a);
  for (const s of [1, -1]) {
    const d = [0, s * ca, -sa], n = [0, s * sa, ca], down = n.map((v) => -v);
    const Q = (/** @type {number} */ l, /** @type {number} */ x, h = 0) => [x, l * d[1] + h * n[1], zr + l * d[2] + h * n[2]];
    const s0 = s > 0 ? -over : Math.max(0, short);
    roofBoarding(b, Q, { rows: distribution(s0, Ls, w, 0, spread), x0, x1, n, part: { section, ...part }, attach: (sm, q) => attach(Q, down, sm, q) });
    roofCovering(b, Q, { kind: cover, s0: s0 - (s > 0 ? 4 : 0), s1: Ls + 8, x0: x0 - 8, x1: x1 + 8, h: t, n });
    dripEdge(b, Q, { s0: 0, s1: Ls + 8, x0: x0 - 8, x1: x1 + 8, hTop: t + COVER_T[cover], flap, edges: ['end', 'left', 'right'], dir: d, article: articles, ...(edgeLabel ? { label: edgeLabel } : {}) });
    // ridge strip, folded over both planes and over the upper edge of the half that runs over
    const hc = t + COVER_T[cover], r0 = s > 0 ? s0 - 5 : s0 + 3, X = /** @type {[number, number]} */ ([x0 - 8, x1 + 8]);
    const strip = (/** @type {number[][]} */ poly, /** @type {number[]} */ m) => b.cladding({ name: 'Ridge strip', poly, n: m, as: [1, 0, 0], t: 3, colour: '#26272a', kg: 0.3 });
    strip([Q(r0, X[0], hc), Q(r0, X[1], hc), Q(110, X[1], hc), Q(110, X[0], hc)], n);
    if (s > 0) strip([Q(r0, X[0], 2), Q(r0, X[1], 2), Q(r0, X[1], hc), Q(r0, X[0], hc)], d.map((v) => -v));
  }
  return { Ls, m2: (2 * Ls * (x1 - x0)) / 1e6, t };
}
