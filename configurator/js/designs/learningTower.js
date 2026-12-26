// Learning tower (kitchen helper): a stand for a toddler at the worktop. Front stiles plumb against the cabinets, rear stiles
// sloping outwards; platform on bearers with bolts; upright slats in front and at the sides, a rail behind the child.
// No product standard existed when this was made; the openings and the 10° slope test follow EN 71-8 (4.3.1, 6.2.1).
import { distribution, fasten } from '../blocks/basis.js';
import { axes } from '../blocks/basis.js';
import { finishParameter, number, screwType } from '../blocks/parameters.js';
import { norm } from '../core/geo.js';

const T = 45, WS = 70, TAN = 0.1;                           // stiles 45 × 70, slope of the rear stile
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
    const k = { b, p, W, B, H, zp, c, yb, yi, xs };
    sides(k); front(k); platform(k); rear(k);
    checks(k);
  },
};

/** The two side frames: stiles, bearers of platform and step (carriage bolts), top rail and upright slats. */
function sides(k) {
  const { b, H, zp, c, yb, yi, xs, W } = k;
  const zb = zp - 21 - WS, zs = Math.round(zp / 2) - 21 - WS;   // underside of the bearers (platform, step)
  Object.assign(k, { zb, zs });
  for (const s of [1, -1]) {
    b.begin('Side frame', 'plumb front stile, sloping rear stile, two bearers with carriage bolts, top rail and slats');
    const X = (a) => (s > 0 ? xs + a : -xs - T + a), x0 = X(0);
    b.block({ name: 'Front stile', section: '45x70', min: [x0, 0, 0], max: [x0 + T, WS, H], remark: 'round all edges (radius 5 mm)' });
    b.part({ name: 'Rear stile', section: '45x70', poly: [[x0, yb(0), 0], [x0, yb(H), H], [x0, yi(H), H], [x0, yi(0), 0]], n: [1, 0, 0], as: norm([0, -TAN, 1]), length: H * c + WS * TAN, angleA: 5.7, angleB: 5.7, remark: 'both ends parallel, horizontal when installed; round all edges' });
    // bearers on the inside of the stiles, rear end parallel to the stile
    const xr = s > 0 ? xs - T : -xs, out = s > 0 ? xs + T : -xs - T;
    for (const [name, z] of /** @type {[string, number][]} */ ([['Platform bearer', zb], ['Step bearer', zs]])) {
      b.part({ name, section: '45x70', poly: [[xr, 0, z], [xr, yb(z), z], [xr, yb(z + WS), z + WS], [xr, 0, z + WS]], n: [1, 0, 0], as: [0, 1, 0], length: yb(z), angleB: 5.7, remark: 'rear end parallel to the stile' });
      for (const dz of [-18, 18]) for (const y of [WS / 2, (yb(z + 35 + dz) + yi(z + 35 + dz)) / 2]) b.bolt({ pos: [out, y, z + 35 + dz], dir: [-s, 0, 0], clamp: 2 * T, d: 8, label: 'stile–bearer' });
    }
    // top rail against the inside of the stiles
    const xt = s > 0 ? xs - 21 : -xs, zt = H - 95;
    b.part({ name: 'Side top rail', section: '21x95', poly: [[xt, 0, zt], [xt, yb(zt), zt], [xt, yb(H), H], [xt, 0, H]], n: [1, 0, 0], as: [0, 1, 0], length: yb(zt), angleB: 5.7, remark: 'round the top edge: this is where the child holds on' });
    const inner = s > 0 ? xt : xt + 21;
    for (const y0 of [WS / 2, (yb(H - 47) + yi(H - 47)) / 2]) for (const [dy, dz] of [[-12, -25], [12, 25]]) b.screw({ pos: [inner, y0 + dy, H - 47 + dz], dir: [s, 0, 0], through: 21, receive: T, insertion: 28, type: 'woodScrew', label: 'top rail–stile (from inside, + glue)' });
    b.glue(6);
    // slats in the plane of the stiles, against the outside of bearer and top rail; the last one 28 mm from the rear stile at the top
    const zTop = H - 15, a0 = WS, a1 = yi(zTop) - 28, w = 69, n = Math.max(1, Math.ceil((a1 - a0 - 0.001) / (w + MAX_GAP - 10))), g = (a1 - a0 - n * w) / n;
    k.gapSide = Math.max(g, 28 + (zTop - zp) * TAN);
    const xl = s > 0 ? xs : -xs - 21;
    for (let i = 0; i < n; i++) {
      const y0 = a0 + g + i * (w + g), ym = y0 + w / 2;
      b.block({ name: 'Side slat', section: '21x69', min: [xl, y0, zb], max: [xl + 21, y0 + w, zTop] });
      for (const dy of [-18, 18]) {
        b.screw({ pos: [s > 0 ? xs - T : -xs + T, ym + dy, zb + 35], dir: [s, 0, 0], through: T, receive: 21, insertion: 15, type: 'woodScrew', label: 'bearer–slat (from inside)' });
        b.screw({ pos: [inner, ym + dy, H - 55], dir: [s, 0, 0], through: 21, receive: 21, insertion: 14, type: 'woodScrew', label: 'top rail–slat (from inside)' });
      }
    }
    b.end();
    void W; void yi; void zp;
  }
}

/** Front: two rails on the front face of the stiles with upright slats behind them. */
function front(k) {
  const { b, H, W, zb, xs } = k;
  const rails = /** @type {[string, number][]} */ ([['Front bottom rail', zb], ['Front top rail', H - 95]]);
  for (const [name, z] of rails) {
    b.block({ name, visible: 'front', section: '21x95', min: [-W / 2, -21, z], max: [W / 2, 0, z + 95], remark: 'round the edges' });
    for (const s of [1, -1]) for (const [dx, dz] of [[-12, -25], [12, 25]]) b.screw({ pos: [s * (W / 2 - T / 2) + dx, WS, z + 47.5 + dz], dir: [0, -1, 0], through: WS, receive: 21, insertion: 13, type: 'structuralScrew5', label: 'front rail–stile (from behind, + glue)' });
  }
  // the outer slats lie against the platform bearers, so what stays open beside them is only 45 mm
  const a0 = -(xs - T), a1 = xs - T, w = 69, n = Math.max(2, Math.ceil((a1 - a0 + MAX_GAP - 10) / (w + MAX_GAP - 10))), g = (a1 - a0 - n * w) / (n - 1);
  k.gapFront = Math.max(g, T);
  for (let i = 0; i < n; i++) {
    const x0 = a0 + i * (w + g);
    b.block({ name: 'Front slat', section: '21x69', min: [x0, 0, zb], max: [x0 + w, 21, H - 15] });
    for (const [z, dz] of [[zb + 47, 22], [H - 55, 20]]) for (const e of [-1, 1]) b.screw({ pos: [x0 + w / 2 + e * 16, 21, z + e * dz], dir: [0, -1, 0], through: 21, receive: 21, insertion: 14, type: 'woodScrew', label: 'slat–front rail (from behind)' });
  }
  b.glue(8);
}

/** Platform and step: boards on the bearers, screwed from below. */
function platform(k) {
  const { b, zp, yb, xs, zb, zs } = k, A = axes(b);
  const board = (name, y0, y1, z, filter) => {
    for (const q of distribution(y0, y1, 95, 4, 'equal')) {
      const d = b.block({ name, visible: 'upper', section: '21x95', rip: q.rip, ripCuts: q.rip ? 1 : 0, min: [-xs, q.a0, z], max: [xs, q.a1, z + 21] });
      fasten(b, { r0: q.a0, r1: q.a1, s0: -xs, s1: xs, rear: (s, r) => [s, r, z - 6], rOf: A.vOf, except: [d], filter,
        place: (s, r) => b.screw({ pos: [s, r, z - WS], dir: [0, 0, 1], through: WS, receive: 21, insertion: 12, type: 'structuralScrew5', label: `${name.toLowerCase()}–bearer (from below)` }) });
    }
  };
  board('Platform board', 21, yb(zp), zb + WS, /Platform bearer/);
  const zt = zs + WS, y1 = yb(zt + 21);
  board('Step board', y1 - 194, y1, zt, /Step bearer/);
  void screwType;
}

/** Rear: a rail behind the child and a riser under the platform, on the sloping stiles. */
function rear(k) {
  const { b, H, W, zb, zs, yb, c } = k;
  const riser = Math.min(95, zb + WS - (zs + WS + 21) - 60);     // opening between step and riser 60: a foot fits, a body does not
  const on = (name, size, zLow, h) => {
    const full = +size.split('x')[1];
    const n = [0, 1 / c, TAN / c], P = (x, z) => [x, yb(z), z], dz = h / c;
    b.part({ name, visible: 'front', section: size, rip: h < full - 0.1 ? h : undefined, ripCuts: h < full - 0.1 ? 1 : 0, poly: [P(-W / 2, zLow), P(W / 2, zLow), P(W / 2, zLow + dz), P(-W / 2, zLow + dz)], n, as: [1, 0, 0], length: W, remark: 'round the edges' });
    for (const s of [1, -1]) for (const e of [-1, 1]) {
      const z = zLow + dz / 2 + e * dz * 0.25, x = s * (W / 2 - T / 2) + e * 11;
      b.screw({ pos: [x, yb(z) - WS * n[1], z - WS * n[2]], dir: n, through: WS, receive: 21, insertion: 13, type: 'structuralScrew5', label: `${name.toLowerCase()}–stile (from the front, + glue)` });
    }
    b.glue(2);
  };
  on('Rear rail', '21x118', H - 118 / c, 118);
  if (riser >= 40) on('Riser', '21x95', zb + WS - riser / c, riser);
}

/** Stability, strength, sizes and the text about safety. */
function checks(k) {
  const { b, p, W, B, H, zp, yb, xs, zs } = k;
  // EN 71-8, 6.2.1: 25 kg at the worst place of the platform, on a slope of 10°, may not tip. Weight of the tower ± 17 kg.
  const kg = 17, child = 25, hG = (kg * H * 0.5 + child * (zp + 400)) / (kg + child);
  const edge = T + 100, arm = (kg * (W / 2) + child * edge) / (kg + child);
  b.tilt({ name: 'child of 25 kg against the side slats, on a slope of 10°', P: (kg + child) * 9.81 * Math.tan((10 * Math.PI) / 180), armLoad: hG, armWeight: arm, extraKg: child, advice: 'Make the tower wider.' });
  b.tilt({ name: 'child of 25 kg climbing in, leaning 150 mm back', P: child * 9.81, armLoad: 150, armWeight: B * 0.54, advice: 'Make the tower deeper.' });
  b.bending({ name: 'Platform (adult, foot over two boards)', L: 2 * xs - T, t: 21, w: 95, n: 2, P: 1000 });
  b.bending({ name: 'Step (adult, foot over two boards)', L: 2 * xs - T, t: 21, w: 95, n: 2, P: 1000 });
  b.bending({ name: 'Rear rail (child of 25 kg leaning on it, × 2)', L: W - T, t: 21, w: 118, P: 500 });
  b.infoLine('Outside dimension (W × D × H)', `${W} × ${B + 21} × ${H} mm`);
  b.infoLine('Platform', `${zp} mm high, ${2 * xs} × ${Math.round(yb(zp) - 21)} mm; step at ${zs + WS + 21} mm`);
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
  b.step('Build two mirrored side frames: bolt the bearers to the inside of the stiles (drill Ø9, round heads outside), glue and screw the top rail and fix the slats from the inside.');
  b.step('Stand the side frames up and glue and screw the front rails, rear rail and riser to them from the inside. Check that the tower stands square and without wobbling.');
  b.step('Screw the front slats to the rails from behind. Lay the platform and step boards on the bearers and screw them from below.');
  b.step('Measure every opening between the slats: none wider than 89 mm. Sand, finish with a varnish that is safe for toys and stick felt or rubber pads under the legs.');
  void p;
}
