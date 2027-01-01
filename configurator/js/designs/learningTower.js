// Learning tower (kitchen helper): a stand for a toddler at the worktop. Front stiles plumb against the cabinets, rear stiles
// sloping outwards; platform on bearers with bolts; upright slats in front and at the sides, a rail behind the child.
// No product standard existed when this was made; the openings and the 10° slope test follow EN 71-8 (4.3.1, 6.2.1).
import { dowelJoint } from '../blocks/dowel.js';
import { axes, clearOfBolts, distribution, fasten } from '../blocks/basis.js';
import { finishParameter, number } from '../blocks/parameters.js';
import { norm } from '../core/geo.js';

const T = 45, WS = 70, TAN = 0.1;                           // stiles 45 × 70, slope of the rear stile
const RAIL = 95;                                            // height of the rails
const MAX_GAP = 85;                                         // openings < 89 mm (torso probe C of EN 71-8)

export default {
  id: 'learningTower', name: 'Learning tower (kitchen helper)', sv: 'Utforskartorn / hjälptorn', category: 'Bedroom & kids\' room',
  description: 'Stable stand that brings a small child to the height of the worktop: platform with step, slats on three sides and a rail behind. The rear legs slope outwards so it does not tip when the child climbs in.',
  parameters: [
    number('width', 'Width', 520, 700, 580),
    number('depth', 'Depth at the floor', 520, 700, 600),
    number('height', 'Height', 850, 1000, 920, { hint: 'just above or below the worktop (usually 900)' }),
    number('platform', 'Platform height', 300, 500, 400, { hint: 'worktop at the height of the child\'s elbow; lower it as the child grows' }),
    finishParameter('lacquer'),
  ],
  groups: () => ['structural', 'planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const W = p.width, B = p.depth, H = p.height;
    let zp = p.platform;
    if (H - zp < 450) { zp = H - 450; b.adjusted(`Platform lowered to ${zp} mm: the rail has to be at least 450 mm above it.`); }
    const c = Math.hypot(1, TAN), wh = WS * c;                 // horizontal width of the sloping stile
    const yb = (z) => B - z * TAN, yi = (z) => yb(z) - wh;     // rear face and front face of the rear stile
    const xs = W / 2 - T;                                      // inside of the stiles
    const k = { b, W, B, H, zp, c, yb, yi, xs };
    sides(k); front(k); platform(k); rear(k);
    checks(k);
  },
};

/** Upright slats between two rails, a dowel in each end. at(u, z) is a point in the middle of the slats; spans: where they may stand. */
function slats(k, name, { u0, u1, slack, zl, zh, at, size }) {
  const { b } = k, w = 69, n = Math.max(1, Math.ceil((u1 - u0 + slack - MAX_GAP) / (w + MAX_GAP - slack))), g = (u1 - u0 - n * w) / (n + 1);
  for (let i = 0; i < n; i++) {
    const a = u0 + g + i * (w + g), m = a + w / 2;
    b.block({ name, visible: 'front', section: '21x69', ...size(a, a + w, zl, zh), remark: 'round the edges' });
    for (const [z, e] of [[zl, -1], [zh, 1]]) dowelJoint(b, { at: [at(m - 17, z), at(m + 17, z)], dir: [0, 0, e], d: 8, L: 40, seam: [at(a + 4, z), at(a + w - 4, z)], label: 'slat–rail' });
  }
  return g + slack;
}

/** The two side frames: stiles, rails with slats between them (dowels), bearers of platform and step (carriage bolts). */
function sides(k) {
  const { b, H, zp, c, yb, yi, xs } = k;
  const zb = zp - 21 - WS, zs = Math.round(zp / 2) - 21 - WS;   // underside of the bearers (platform, step)
  Object.assign(k, { zb, zs });
  for (const s of [1, -1]) {
    b.begin('Side frame', 'plumb front stile, sloping rear stile, two rails with slats between them, two bearers with carriage bolts');
    const x0 = s > 0 ? xs : -xs - T, xr = x0 + 12, xm = x0 + T / 2;
    b.block({ name: 'Front stile', section: '45x70', min: [x0, 0, 0], max: [x0 + T, WS, H], remark: 'round all edges (radius 5 mm)' });
    b.part({ name: 'Rear stile', section: '45x70', poly: [[x0, yb(0), 0], [x0, yb(H), H], [x0, yi(H), H], [x0, yi(0), 0]], n: [1, 0, 0], as: norm([0, -TAN, 1]), length: H * c + WS * TAN, angleA: 5.7, angleB: 5.7, remark: 'both ends parallel, horizontal when installed; round all edges' });
    for (const [name, z] of /** @type {[string, number][]} */ ([['Side bottom rail', zp], ['Side top rail', H - RAIL]])) {
      b.part({ name, visible: 'front', section: '21x95', poly: [[xr, WS, z], [xr, yi(z), z], [xr, yi(z + RAIL), z + RAIL], [xr, WS, z + RAIL]], n: [1, 0, 0], as: [0, 1, 0], length: yi(z) - WS, angleB: 5.7, remark: 'between the stiles, rear end parallel to the stile; round the edges: the child holds on here' });
      for (const e of [-1, 1]) {
        const P = (/** @type {number} */ q) => [xm, e < 0 ? WS : yi(q), q];
        dowelJoint(b, { at: [P(z + 22), P(z + RAIL - 22)], dir: [0, e, 0], d: 8, L: 50, seam: [P(z + 4), P(z + RAIL - 4)], label: 'side rail–stile' });
      }
    }
    const zl = zp + RAIL, zh = H - RAIL, zm = (zl + zh) / 2;
    k.gapSide = slats(k, 'Side slat', { u0: WS, u1: yi(zm), slack: (zm - zl) * TAN, zl, zh, at: (y, z) => [xm, y, z], size: (y0, y1, z0, z1) => ({ min: [xr, y0, z0], max: [xr + 21, y1, z1] }) });
    // bearers on the inside of the stiles, rear end parallel to the stile
    const xi = s > 0 ? xs - T : -xs, out = s * (xs + T);
    for (const [name, z] of /** @type {[string, number][]} */ ([['Platform bearer', zb], ['Step bearer', zs]])) {
      b.part({ name, section: '45x70', poly: [[xi, 0, z], [xi, yb(z), z], [xi, yb(z + WS), z + WS], [xi, 0, z + WS]], n: [1, 0, 0], as: [0, 1, 0], length: yb(z), angleB: 5.7, remark: 'flush with the stiles at the front and the rear' });
      for (const dz of [-18, 18]) for (const y of [WS / 2, (yb(z + 35 + dz) + yi(z + 35 + dz)) / 2]) b.bolt({ pos: [out, y, z + 35 + dz], dir: [-s, 0, 0], clamp: 2 * T, d: 8, label: 'stile–bearer' });
    }
    b.end();
  }
}

/** Front: two rails between the stiles with upright slats between them, all with dowels. */
function front(k) {
  const { b, H, zp, xs } = k, y = 12, ym = y + 10.5;
  b.begin('Front', 'two rails with upright slats between them, dowels and glue');
  for (const [name, z] of /** @type {[string, number][]} */ ([['Front bottom rail', zp], ['Front top rail', H - RAIL]])) {
    b.block({ name, visible: 'front', section: '21x95', min: [-xs, y, z], max: [xs, y + 21, z + RAIL], remark: 'round the edges' });
    for (const s of [1, -1]) dowelJoint(b, { at: [[s * xs, ym, z + 22], [s * xs, ym, z + RAIL - 22]], dir: [s, 0, 0], d: 8, L: 50, seam: [[s * xs, ym, z + 4], [s * xs, ym, z + RAIL - 4]], label: 'front rail–stile' });
  }
  k.gapFront = slats(k, 'Front slat', { u0: -xs, u1: xs, slack: 0, zl: zp + RAIL, zh: H - RAIL, at: (x, z) => [x, ym, z], size: (a, c, z0, z1) => ({ min: [a, y, z0], max: [c, y + 21, z1] }) });
  b.end();
}

/** Platform and step: boards on the bearers, screwed from below. */
function platform(k) {
  const { b, zp, yb, xs, zb, zs } = k, A = axes(b);
  const board = (name, y0, y1, z, filter) => {
    for (const q of distribution(y0, y1, 95, 4, 'equal')) {
      const d = b.block({ name, visible: 'upper', section: '21x95', rip: q.rip, ripCuts: q.rip ? 1 : 0, min: [-xs, q.a0, z], max: [xs, q.a1, z + 21] });
      fasten(b, { r0: q.a0, r1: q.a1, s0: -xs, s1: xs, rear: (s, r) => [s, r, z - 6], rOf: A.vOf, except: [d], filter,
        place: (s, r) => b.screw({ pos: [s, r + clearOfBolts(b, (k) => [s, r + k, z - WS], [0, 0, 1], 80), z - WS], dir: [0, 0, 1], through: WS, receive: 21, insertion: 12, type: 'structuralScrew5', label: `${name.toLowerCase()}–bearer (from below)` }) });
    }
  };
  board('Platform board', 0, yb(zp), zb + WS, /Platform bearer/);
  const zt = zs + WS, y1 = yb(zt + 21);
  board('Step board', y1 - 194, y1, zt, /Step bearer/);
}

/** Rear: a rail behind the child between the sloping stiles, and a riser under the platform between the bearers. */
function rear(k) {
  const { b, H, zb, zs, yb, c, xs } = k;
  const riser = Math.min(95, zb + WS - (zs + WS + 21) - 60);     // opening between step and riser 60: a foot fits, a body does not
  const n = [0, -1 / c, -TAN / c];                                // from the rear face inwards
  const on = (name, size, zTop, h, half, into, d, label) => {
    const full = +size.split('x')[1], deep = 24;   // 24 mm in front of the rear of the stiles: the middle of their thickness side
    const P = (x, u, v) => [x, yb(zTop) - (u - h) * (TAN / c) + v * n[1], zTop + (u - h) / c + v * n[2]];
    b.part({ name, visible: 'front', section: size, rip: h < full - 0.1 ? h : undefined, ripCuts: h < full - 0.1 ? 1 : 0, poly: [P(-half, 0, deep), P(half, 0, deep), P(half, h, deep), P(-half, h, deep)], n, as: [1, 0, 0], length: 2 * half, remark: 'round the edges' });
    for (const s of [1, -1]) dowelJoint(b, { at: (h > 60 ? [20, h - 24] : [h / 2 - 9, h / 2 + 9]).map((u) => P(s * half, u, deep + 10.5)), dir: [s, 0, 0], d, L: 50, into, seam: [P(s * half, 4, deep + 10.5), P(s * half, h - 4, deep + 10.5)], label });
  };
  b.begin('Rear', 'rail behind the child and riser under the platform, dowels and glue');
  on('Rear rail', '21x118', H - 3, 118, xs, 25, 8, 'rear rail–stile');
  if (riser >= 40) on('Riser', '21x95', zb + WS - 3, Math.min(riser, 66), xs - T, 25, 8, 'riser–bearer');
  b.end();
}

/** Stability, strength, sizes and the text about safety. */
function checks(k) {
  const { b, W, B, H, zp, yb, xs, zs } = k;
  // EN 71-8, 6.2.1: 25 kg at the worst place of the platform, on a slope of 10°, may not tip. Weight of the tower ± 17 kg.
  const kg = 17, child = 25, hG = (kg * H * 0.5 + child * (zp + 400)) / (kg + child);
  const edge = T + 100, arm = (kg * (W / 2) + child * edge) / (kg + child);
  b.tilt({ name: 'child of 25 kg against the side slats, on a slope of 10°', P: (kg + child) * 9.81 * Math.tan((10 * Math.PI) / 180), armLoad: hG, armWeight: arm, extraKg: child, advice: 'Make the tower wider.' });
  b.tilt({ name: 'child of 25 kg climbing in, leaning 150 mm back', P: child * 9.81, armLoad: 150, armWeight: B * 0.54, advice: 'Make the tower deeper.' });
  b.bending({ name: 'Platform (adult, foot over two boards)', L: 2 * xs - T, t: 21, w: 95, n: 2, P: 1000 });
  b.bending({ name: 'Step (adult, foot over two boards)', L: 2 * xs - T, t: 21, w: 95, n: 2, P: 1000 });
  b.bending({ name: 'Rear rail (child of 25 kg leaning on it, × 2)', L: W - T, t: 21, w: 118, P: 500 });
  b.infoLine('Outside dimension (W × D × H)', `${W} × ${B} × ${H} mm`);
  b.infoLine('Standing platform', `${zp} mm high, ${2 * xs} × ${Math.round(yb(zp))} mm; step at ${zs + WS + 21} mm`);
  b.infoLine('Openings between the slats', `${Math.round(Math.max(k.gapFront, k.gapSide))} mm at most (< 89: a small body cannot slip through)`);
  b.infoLine('Rail above the platform', `${H - zp} mm`);
  b.message('info', 'For children who stand steadily (± 1.5 to 5 years, up to 25 kg), one at a time and always with an adult within reach.');
  b.message('info', 'Place it with the front against the cabinets, on a dry level floor, away from hob, kettle and knives. A hard push from the side can still tip a tower of this kind: no climbing on the outside.');
  b.message('info', 'Openings and the stability test follow EN 71-8 (toys for activity at home); there is no product standard for learning towers and this drawing is not a certified product. Choose a finish that is safe for toys (EN 71-3).');
  b.message('info', 'Towers have been recalled because the platform came loose: use the carriage bolts of the drawing and tighten them after a month. As the child grows, drill new holes and bolt the platform lower.');
  b.size('front', [-W / 2, 0, H], [W / 2, 0, H], 'h', 'upper', 0);
  b.size('front', [-W / 2, 0, 0], [-W / 2, 0, H], 'v', 'left', 0);
  b.size('front', [W / 2, 0, 0], [W / 2, 0, zp], 'v', 'right', 0);
  b.size('side', [0, 0, 0], [0, B, 0], 'h', 'lower', 0);
  b.size('side', [0, 0, H], [0, yb(H), H], 'h', 'upper', 0);
  b.size('side', [0, B, 0], [0, B, zs + WS + 21], 'v', 'right', 0);
  b.step('Cut the stiles; the rear ones and the rear ends of bearers and side top rails at 5.7° (1 in 10). Round all edges with a router (5 mm) and sand: little hands hold on everywhere.');
  b.step('Drill all dowel holes Ø8 with a dowel jig, two in every end of the rails and slats. Dry-fit everything once.');
  b.step('Build two mirrored side frames: glue the slats between the two rails and the rails between the stiles, and clamp them. Then bolt the bearers to the inside of the stiles (drill Ø9, round heads outside).');
  b.step('Glue the front: slats between the two rails. Then put front, rear rail and riser with glue between the side frames in one go and clamp them. Check that the tower stands square and without wobbling.');
  b.step('Lay the platform and step boards on the bearers and screw them on from below.');
  b.step('Measure every opening between the slats: none wider than 89 mm. Sand, finish with a varnish that is safe for toys and stick felt or rubber pads under the legs.');
}
