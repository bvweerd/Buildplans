// Learning tower (kitchen helper): a stand for a toddler at the worktop. Front stiles plumb against the cabinets, rear stiles
// sloping outwards; platform on bearers with bolts; upright slats in front and at the sides, a rail behind the child.
// No product standard existed when this was made; the openings and the 10° slope test follow EN 71-8 (4.3.1, 6.2.1).
import { dowelJoint } from '../blocks/dowel.js';
import { BODY, openingsIn, trapping } from '../blocks/openings.js';
import { axes, clearOfBolts, distribution, fasten } from '../blocks/basis.js';
import { finishParameter, number } from '../blocks/parameters.js';
import { norm } from '../core/geo.js';

const T = 45, WS = 70, TAN = 0.1;                           // stiles 45 × 70, slope of the rear stile
const RAIL = 95;                                            // height of the rails
const MAX_GAP = 85, LOW_RAIL = 69, TOES = 82;                                        // openings < 89 mm (torso probe C of EN 71-8)

export default {
  id: 'learningTower', name: 'Learning tower (kitchen helper)', sv: 'Utforskartorn / hjälptorn', category: 'Bedroom & kids\' room',
  description: 'Stable stand that brings a small child to the height of the worktop: platform with step, slats on three sides and a rail behind. The rear legs slope outwards so it does not tip when the child climbs in.',
  parameters: [
    number('width', 'Width', 520, 700, 580),
    number('depth', 'Depth at the floor', 520, 700, 600),
    number('height', 'Height', 850, 1000, 920, { hint: 'just above or below the worktop (usually 900)' }),
    number('platform', 'Platform height', 300, 500, 400, { hint: 'worktop at the height of the child\'s elbow now; the platform stays where you build it' }),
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
    sides(k);
    // everything between the two sides goes in together: dowels at both ends
    b.begin('Front and rear', 'front with its slats, rear rail and risers, all between the two side frames in one go', { together: true });
    front(k); rear(k);
    b.end();
    platform(k);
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
    b.begin('Side frame', 'plumb front stile, sloping rear stile, rails with slats between them, two bearers with carriage bolts', { together: ['Front stile', 'Rear stile', 'Side bottom rail', 'Side top rail', 'Low side rail', 'Side slat'] });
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
    // below the platform a rail in every opening that a body could slip through: under the step and between the two bearers
    for (const [a, c2] of [[0, zs], [zs + WS, zb]]) if (c2 - a > MAX_GAP) {
      const z = (a + c2 - LOW_RAIL) / 2, P = (/** @type {number} */ e, /** @type {number} */ q) => [xm, e < 0 ? WS : yi(q), q];
      b.part({ name: 'Low side rail', visible: 'front', section: '21x69', poly: [[xr, WS, z], [xr, yi(z), z], [xr, yi(z + LOW_RAIL), z + LOW_RAIL], [xr, WS, z + LOW_RAIL]], n: [1, 0, 0], as: [0, 1, 0], length: yi(z) - WS, angleB: 5.7, remark: 'closes the opening below the platform; rear end parallel to the stile; round the edges' });
      for (const e of [-1, 1]) dowelJoint(b, { at: [P(e, z + 18), P(e, z + LOW_RAIL - 18)], dir: [0, e, 0], d: 8, L: 50, seam: [P(e, z + 4), P(e, z + LOW_RAIL - 4)], label: 'side rail–stile' });
    }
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

/** Rear: a rail behind the child between the sloping stiles, and a riser under platform and step between the bearers. */
function rear(k) {
  const { b, H, zb, zs, yb, c, xs } = k;
  const n = [0, -1 / c, -TAN / c];                                // from the rear face inwards
  /** deep: how far the board lies in front of the rear of the stiles; held: the part of its height (from the top) that has timber beside it. */
  const on = (name, size, zTop, h, half, deep, held, label) => {
    const full = +size.split('x')[1], two = h > full;            // higher than one board: two boards glued edge to edge
    const P = (x, u, v) => [x, yb(zTop) - (u - h) * (TAN / c) + v * n[1], zTop + (u - h) / c + v * n[2]];
    for (const [u0, u1] of two ? [[0, h / 2], [h / 2, h]] : [[0, h]]) {
      const w = u1 - u0;
      b.part({ name, visible: 'front', section: size, rip: w < full - 0.1 ? w : undefined, ripCuts: w < full - 0.1 ? 1 : 0, poly: [P(-half, u0, deep), P(half, u0, deep), P(half, u1, deep), P(-half, u1, deep)], n, as: [1, 0, 0], length: 2 * half, remark: 'round the edges', ...(two ? { glued: true } : {}) });
    }
    if (two) b.glue(1);
    const lo = Math.max(0, h - held);
    for (const s of [1, -1]) dowelJoint(b, { at: (h - lo > 60 ? [lo + 16, h - 18] : [(lo + h) / 2 - 9, (lo + h) / 2 + 9]).map((u) => P(s * half, u, deep + 10.5)), dir: [s, 0, 0], d: 8, L: 50, into: 25, seam: [P(s * half, lo + 4, deep + 10.5), P(s * half, h - 4, deep + 10.5)], label });
  };
  b.begin('Rear', 'rail behind the child, risers under platform and step, dowels and glue');
  on('Rear rail', '21x118', H - 3, 118, xs, 24, 118, 'rear rail–stile');
  // room for the toes stays below each riser, but no room for a body; the risers lie in front of the nuts of the bearers
  for (const [floor, top] of [[zs + WS + 21, zb + WS], [0, zs + WS]]) {
    const h = top - 3 - floor - TOES;
    if (top - floor > MAX_GAP) on('Riser', h > 95 && h <= 118 ? '21x118' : '21x95', top - 3, Math.max(45, h), xs - T, WS - 21, WS - 3, 'riser–bearer');
  }
  b.end();
}

/** Openings of the sides and the rear, measured on the parts that are there; a warning when a body fits and a head does not. */
function measureOpenings(k) {
  const { b, H, B, xs } = k, mid = (/** @type {any} */ d, /** @type {number} */ i) => d.middle[i];
  const side = b.parts.filter((d) => mid(d, 0) > xs - T - 1), back = b.parts.filter((d) => mid(d, 1) > B / 2 || /stile/.test(d.name)), front = b.parts.filter((d) => mid(d, 1) < WS);
  const found = [
    ...openingsIn(side, { axis: 1, from: [0, 0], to: [B, H] }),
    ...openingsIn(back, { axis: 0, from: [-xs - T, 0], to: [xs + T, H] }),
    ...openingsIn(front, { axis: 0, from: [-xs - T, k.zp], to: [xs + T, H] }),
  ];
  const wrong = trapping(found), largest = Math.max(...found.filter((o) => o.size < BODY).map((o) => o.size));
  b.article('feltPads', 1, 'under the stiles');
  if (wrong.length) b.message('warning', `An opening of ${Math.round(wrong[0].size)} mm: a small body slips through and the head stays behind. Choose another platform height.`);
  b.infoLine('Openings in sides, front and rear', `${Math.round(wrong[0]?.size ?? largest)} mm at most (< ${BODY}: a small body cannot slip through); above the platform at the rear the child climbs in through ${Math.round(Math.max(...found.map((o) => o.size)))} mm`);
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
  measureOpenings(k);
  b.infoLine('Rail above the platform', `${H - zp} mm`);
  b.message('info', 'For children who stand steadily (± 1.5 to 5 years, up to 25 kg), one at a time and always with an adult within reach.');
  b.message('info', 'Place it with the front against the cabinets, on a dry level floor, away from hob, kettle and knives. A hard push from the side can still tip a tower of this kind: no climbing on the outside.');
  b.message('info', 'Openings and the stability test follow EN 71-8 (toys for activity at home); there is no product standard for learning towers and this drawing is not a certified product. Choose a finish that is safe for toys (EN 71-3).');
  b.message('info', 'Towers have been recalled because the platform came loose: use the carriage bolts of the drawing and tighten them after a month. Do not bolt the platform lower later: the rails stay where they are, and an opening appears in which a child can get stuck.');
  b.size('front', [-W / 2, 0, H], [W / 2, 0, H], 'h', 'upper', 0);
  b.size('front', [-W / 2, 0, 0], [-W / 2, 0, H], 'v', 'left', 0);
  b.size('front', [W / 2, 0, 0], [W / 2, 0, zp], 'v', 'right', 0);
  b.size('side', [0, 0, 0], [0, B, 0], 'h', 'lower', 0);
  b.size('side', [0, 0, H], [0, yb(H), H], 'h', 'upper', 0);
  b.size('side', [0, B, 0], [0, B, zs + WS + 21], 'v', 'right', 0);
  b.step('Cut the stiles; the rear ones and the rear ends of bearers and side top rails at 5.7° (1 in 10). Round all edges with a router (5 mm) and sand: little hands hold on everywhere.');
  b.step('Drill all dowel holes Ø8 with a dowel jig, two in every end of the rails and slats. Dry-fit everything once.');
  b.step('Build two mirrored side frames: glue the slats between the two rails and all rails between the stiles, and clamp them. Then bolt the bearers to the inside of the stiles (drill Ø9, round heads outside).');
  b.step('Glue the front: slats between the two rails. Then put front, rear rail and risers with glue between the side frames in one go and clamp them. Check that the tower stands square and without wobbling.');
  b.step('Lay the platform and step boards on the bearers and screw them on from below.');
  b.step('Measure every opening, also those below the platform: none between 89 and 230 mm wide. Sand, finish with a varnish that is safe for toys and stick felt or rubber pads under the legs.');
}
