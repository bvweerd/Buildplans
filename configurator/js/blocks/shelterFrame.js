// Frame of an open shelter with a lean-to roof: posts on post bases, double beams on top, rafters on sawn wedges and a felt roof.
// Used by the lean-to shelter and the field shelter; c holds the sizes both measure: X (half the length), D, tan, cos, sin, hF,
// hR, hv, hB, hB2, zF, zU(y), zR, q, s, load, fields, xf and xr (posts), and b and p.
import { bevelledSurface } from './basis.js';
import { knee } from './brace.js';
import { distributeBoards } from './distribute.js';
import { dripEdge, roofBoarding, roofCovering } from './roof.js';
import { norm } from '../core/geo.js';
import { bendingStrength, shopGrade } from '../core/strength.js';

/** Post, plank and double beam; roof past the front posts and the sides; roof boarding. */
export const PW = 95, T = 45, BEAM = 90, FRONT = 350, SIDE = 110, BT = 20;
/** Strength of a plank 45 mm thick and h high from the shop, outdoors under snow. */
export const snowOn = (/** @type {number} */ h) => ({ grade: shopGrade(h, T, true), fmd: bendingStrength({ t: h, w: T, duration: 'medium', serviceClass: 3, outdoor: true }) });
/** Points from a to c, both included, at most max apart. */
export const spread = (a, c, max) => { const n = Math.max(1, Math.ceil((c - a) / max - 1e-6)); return Array.from({ length: n + 1 }, (_, i) => a + (i * (c - a)) / n); };

/**
 * Posts on post bases, double beams on top and knee braces in the front corners.
 * @param {any} c
 * @param {{ rearName?: string, extra?: object, post?: object }} [o] extra: properties of all timber (groups); post: of the posts
 */
export function shelterFrame(c, { rearName = 'Back frame', extra = {}, post = {} } = {}) {
  const { b, X, D, hF, hB, hB2, zF, zR, xf, xr } = c;
  const base = (x, y) => b.hardware({ id: 'postShoe96', pos: [x, y, 0], n: [0, 0, -1], as: [1, 0, 0], size: [95, 95, 6], colour: '#555', label: 'post base', explanation: 'cast in the concrete footing, 50 mm above ground' });
  b.begin('Front frame', 'posts with a double beam on top and two knee braces');
  const beam = (name, y0, h, top, posts, H) => {
    for (const y of [y0, y0 + T]) b.block({ name, section: `45x${h}`, ...extra, min: [-X, y, top - h], max: [X, y + T, top], remark: 'two planks screwed together, crown upwards' });
    for (const x of spread(-X + 90, X - 90, 420)) for (const [i, z] of [35, h - 35].entries()) b.screw({ pos: [x + (i ? 25 : -25), y0, top - z], dir: [0, 1, 0], through: T, receive: T, insertion: 35, type: 'structuralScrew5', label: 'beam planks together' });
    const y = y0 === 0 ? 0 : D - PW;
    for (const x of posts) {
      const middle = Math.abs(x) < X - PW;
      b.block({ name: y0 === 0 ? (middle ? 'Middle front post' : 'Front post') : middle ? 'Middle rear post' : 'Rear post', section: '95x95', ...extra, ...post, min: [x - PW / 2, y, 0], max: [x + PW / 2, y + PW, H] });
      base(x, y + PW / 2);
      // a post in the middle has no knee brace or rail beside its top: two screws at an angle as well
      if (middle) for (const s of [-1, 1]) b.screw({ pos: [x + (s * PW) / 2, y0 === 0 ? 68 : D - 68, H - 45], dir: [-s * 0.42, 0, 1], through: 49, receive: h, insertion: 57, type: 'structuralScrew5', label: 'post–beam (at an angle)' });
      for (const s of [-1, 1]) if (Math.abs(x + s * 60) < X) b.angleBracket({ c: [x + s * PW / 2, y0 === 0 ? 22 : D - 25, H], nA: [s, 0, 0], nB: [0, 0, -1], explanation: 'post to beam; anchor screws 5 × 35' });
    }
  };
  beam('Front beam', 0, hB, zF, xf, hF);
  for (const s of [-1, 1]) knee(b, {
    name: 'Knee brace', size: '45x95', corner: [s * (X - PW), 47, hF], post: [0, 0, -1], beam: [-s, 0, 0], r: 480, n: [0, 1, 0], extra,
    fastening: { a: 55, k: 45, spread: [-10, 8], post: { receive: 90, insertion: 55, type: 'structuralScrew5', label: 'knee brace–post' }, beam: { receive: 140, insertion: 55, type: 'structuralScrew5', label: 'knee brace–beam' } },
  });
  b.end();
  b.begin(rearName, 'low posts with a double beam on top');
  beam('Rear beam', D - BEAM, hB2, zR, xr, zR - hB2);
  b.end();
}

/**
 * Wedges, rafters and closing boards between them above the rear beam. Sets c.rx, c.y0 and c.y1.
 * @param {any} c
 * @param {number} behind how far the rafters run past the rear posts
 * @param {object} [extra] properties of all timber (groups)
 */
export function shelterRafters(c, behind, extra = {}) {
  const { b, p, X, D, tan, cos, hR, hv, zU, zF, zR, s } = c, y0 = -FRONT, y1 = D + behind, n = Math.round((2 * X - T) / s);
  c.rx = Array.from({ length: n + 1 }, (_, i) => -X + T / 2 + i * s); c.y0 = y0; c.y1 = y1;
  const size = BEAM * tan <= 45 ? '45x45' : '45x70';
  b.begin('Rafters', 'each on two sawn wedges, square on the beams');
  for (const [i, x] of c.rx.entries()) {
    const P = (y, z) => [x - T / 2, y, z];
    b.part({ name: 'Rafter', section: `45x${hR}`, ...extra, poly: [P(y0, zU(y0)), P(y1, zU(y1)), P(y1, zU(y1) + hv), P(y0, zU(y0) + hv)], n: [1, 0, 0], as: norm([0, 1, -tan]), length: (y1 - y0) / cos + hR * tan, angleA: p.pitch, angleB: p.pitch, remark: 'both ends vertical' });
    for (const [ya, z] of [[0, zF], [D - BEAM, zR]]) {
      b.part({ name: 'Rafter wedge', section: size, ...extra, poly: [P(ya, z), P(ya + BEAM, z), P(ya, z + BEAM * tan)], n: [1, 0, 0], as: [0, 1, 0], length: BEAM, w: BEAM * tan, rip: BEAM * tan, ripCuts: 1, angleB: 90 - p.pitch, remark: 'sawn to the roof pitch from one long piece' });
      const side = i === 0 ? 1 : i === n ? -1 : i % 2 ? 1 : -1, ym = ya + 38;
      b.angleBracket({ c: [x + (side * T) / 2, ya + 45, z], nA: [side, 0, 0], nB: [0, 0, 1], explanation: 'rafter to beam against uplift, over the wedge; anchor screws 5 × 35' });
      for (const dy of [-22, 22]) { const hh = zU(ym + dy) - z; b.screw({ pos: [x - (side * T) / 2, ym + dy, z + hh + 25], dir: [side * 0.42, 0, -1], through: Math.hypot(0.42, 1) * (hh + 25), receive: 100, insertion: 45, type: hh + 25 > 60 ? 'structuralScrew6' : 'structuralScrew5', label: 'rafter through the wedge into the beam (at an angle)' }); }
    }
  }
  c.rx.slice(1).forEach((x, i) => {
    const a = c.rx[i] + T / 2, e = x - T / 2;
    b.block({ name: 'Closing board above the rear beam', section: `45x${hR}`, ...extra, min: [a, D - T, zR], max: [e, D, zR + hR], remark: 'keeps rain and birds out; the gap above it airs the roof' });
    for (const v of [a + 60, e - 60]) b.screw({ pos: [v, D - T, zR + 45], dir: [0, 0.42, -1], through: 49, receive: 140, insertion: 50, type: 'structuralScrew5', label: 'closing board–rear beam (at an angle)' });
  });
  b.end();
}

/** Råspont, drip edges and roofing felt, with the strength of rafters and beams under snow. Sets c.m2. */
export function shelterRoof(c) {
  const { b, X, D, cos, sin, hv, zU, rx, y0, y1 } = c, dir = [0, cos, -sin], nrm = [0, sin, cos];
  const Q = bevelledSurface([0, y0, zU(y0) + hv], dir, nrm), S = (y1 - y0) / cos, x0 = -X - SIDE, x1 = X + SIDE;
  b.begin('Roof boarding', 'råspont over the rafters, joints tight');
  roofBoarding(b, Q, { rows: distributeBoards(0, S, 120, 0, 40), x0, x1, n: nrm, part: { name: 'Roof boarding', section: '20x120', groups: ['panel'] },
    attach: (sm) => { for (const x of rx) b.screw({ pair: true, pos: Q(sm, x, BT), dir: nrm.map((v) => -v), through: BT, receive: 100, insertion: 40, type: 'structuralScrew5', label: 'roof boarding–rafter' }); } });
  b.end();
  dripEdge(b, Q, { s0: 0, s1: S, x0, x1, hTop: BT + 3, flap: 45, edges: ['begin', 'end', 'left', 'right'], dir });
  c.m2 = roofCovering(b, Q, { kind: 'capSheet', s0: -10, s1: S + 10, x0: x0 - 10, x1: x1 + 10, h: BT, n: nrm, articles: true });
  b.bending({ name: 'Rafter (snow)', L: D - BEAM, t: c.hR, w: T, P: 0.625 * c.q * c.s * (D - BEAM), duration: 'medium', consequence: 'high' });
  b.bending({ name: 'Front beam (half the roof with snow)', L: (2 * X - PW) / c.fields, t: c.hB, w: T, n: 2, P: (0.625 * c.load * (2 * X - PW)) / c.fields, duration: 'medium', consequence: 'high' });
  b.bending({ name: 'Rear beam (half the roof with snow)', L: c.xr[1] - c.xr[0], t: c.hB2, w: T, n: 2, P: 0.625 * c.q * (D / 2 + 100) * (c.xr[1] - c.xr[0]), duration: 'medium', consequence: 'high' });
}
