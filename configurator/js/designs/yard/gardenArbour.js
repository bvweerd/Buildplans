// Arbour with a seat: four posts on post bases in concrete, a seat with a sloped back between the side frames, trellis on the
// sides and above the back for climbing plants, and a roof of slats or boards that falls to the rear. The wind is taken as if
// the trellis were completely overgrown.
import { axes, cornerCleat, distribution } from '../../blocks/basis.js';
import { knee } from '../../blocks/brace.js';
import { WOOD_OUTSIDE, finishParameter, fixMatParameter, number, speciesParameter, snowParameter, windParameter, WIND_QP } from '../../blocks/parameters.js';
import { smallRoof } from '../../blocks/postBox.js';
import { norm, rad } from '../../core/geo.js';

const P = 95, SHOE = 50, T = 28, LW = 45, RH = 120, SEAT = 440, BACK = 12, PITCH = 10;
const tb = Math.tan(rad(BACK)), cb = Math.cos(rad(BACK)), sb = Math.sin(rad(BACK)), tp = Math.tan(rad(PITCH)), cp = Math.cos(rad(PITCH)), sp = Math.sin(rad(PITCH));
const STILE = 70 / cb;                                    // horizontal width of a sloped back stile 45 × 70

export default {
  id: 'gardenArbour', name: 'Arbour with a seat', sv: 'Berså med bänk', category: 'Garden furniture', outside: true,
  description: 'Seat for two or three in an arbour: trellis on both sides and behind your head, a sloped back, and a slatted or boarded roof for climbing plants. Posts on bases in concrete.',
  parameters: [
    number('width', 'Width between the posts', 1200, 2000, 1500, { step: 50 }), number('depth', 'Depth (outside of the posts)', 700, 900, 750), number('height', 'Height under the front beam', 1950, 2200, 2050),
    { id: 'roof', label: 'Roof', group: 'Layout', type: 'choice', defaultValue: 'slats', options: [{ value: 'slats', label: 'slats for plants to grow over' }, { value: 'boards', label: 'boards with EPDM, dry to sit under' }] },
    snowParameter(), windParameter({ sheltered: true }), speciesParameter(WOOD_OUTSIDE), fixMatParameter('hotDipGalvanised'), finishParameter('none'),
  ],
  groups: (p) => WOOD_OUTSIDE[p.material].groups,
  build(p, b) {
    const Xi = p.width / 2, Xo = Xi + P, yf = -p.depth / 2, yb = p.depth / 2, yPf = yb - P, Hf = p.height + 120;
    const zT = (y) => Hf - (y - yf) * tp;                  // roof plane: tops of posts and cross beams, falling to the rear
    const k = { b, p, Xi, Xo, yf, yb, yPf, Hf, zT, zRB: SEAT - T - RH, middle: p.width > 1400 };
    posts(k);
    roofFrame(k);
    seat(k);
    back(k);
    trellis(k);
    cover(k);
    checks(k);
  },
};

function posts({ b, Xi, Xo, yf, yb, yPf, zT }) {
  for (const x0 of [-Xo, Xi]) for (const [y0, name] of /** @type {[number, string][]} */ ([[yf, 'Front post'], [yPf, 'Rear post']])) {
    b.part({ name, section: '95x95', poly: [[x0, y0, SHOE], [x0, y0 + P, SHOE], [x0, y0 + P, zT(y0 + P)], [x0, y0, zT(y0)]], n: [1, 0, 0], as: [0, 0, 1], length: zT(y0) - SHOE, angleB: PITCH, remark: 'top sawn at 10° to the roof pitch' });
    b.hardware({ id: 'postShoe96', pos: [x0 + P / 2, y0 + P / 2, SHOE], n: [0, 0, -1], as: [1, 0, 0], size: [95, 95, 6], colour: '#555', label: 'post base', explanation: 'with the anchor rod in the wet concrete footing, post 50 mm above ground' });
  }
  void yb;
}

/** Cross beams between the posts, side rails, knee braces and the rafters on top. */
function roofFrame(k) {
  const { b, Xi, Xo, yf, yb, yPf, zT } = k, BH = 120;
  b.begin('Head frame', 'cross beams and side rails between the posts, with knee braces');
  for (const [y0, name] of /** @type {[number, string][]} */ ([[yf + 25, 'Front cross beam'], [yPf + 25, 'Rear cross beam']])) {
    const y1 = y0 + 45, z = zT(y0) - BH, pts = (y) => [-Xi, Xi].map((x) => [x, y0, y]);
    const [l0, r0] = pts(z), [l1, r1] = pts(zT(y0)), drop = [0, 0, zT(y1) - zT(y0)];
    b.part({ name, section: '45x120', poly: [l0, r0, r1, l1], n: [0, 1, 0], as: [1, 0, 0], length: 2 * Xi, translate: [[0, 0, 0], [0, 0, 0], drop, drop], remark: 'top edge sawn at 10° to the roof pitch' });
    for (const s of [-1, 1]) for (const dz of [30, 80]) b.screw({ pos: [s * Xo, y0 + 22, z + dz], dir: [-s, 0, 0], through: P, receive: 2 * Xi, insertion: 65, type: 'structuralScrew8', label: 'post–cross beam' });
    for (const s of [-1, 1]) knee(b, { size: '45x95', corner: [s * Xi, y0, z], post: [0, 0, -1], beam: [-s, 0, 0], r: 320, n: [0, 1, 0], fastening: { a: 70, k: 45, post: { receive: P, insertion: 55, type: 'structuralScrew5', label: 'knee brace–post' }, beam: { receive: BH - 10, insertion: 50, type: 'structuralScrew5', label: 'knee brace–cross beam' } } });
  }
  const zs = zT(yb) - 130;                                 // side rails under the low rear beam
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -Xo + 25 : Xi + 25;
    b.block({ name: 'Head side rail', section: '45x95', min: [x0, yf + P, zs - 95], max: [x0 + 45, yPf, zs] });
    for (const [y, d] of [[yf, 1], [yb, -1]]) for (const dz of [25, 70]) b.screw({ pos: [x0 + 22, y, zs - 95 + dz], dir: [0, d, 0], through: P, receive: yPf - yf - P, insertion: 65, type: 'structuralScrew8', label: 'post–side rail' });
    for (const [y, d] of [[yf + P, 1], [yPf, -1]]) knee(b, { size: '45x70', corner: [x0, y, zs - 95], post: [0, 0, -1], beam: [0, d, 0], r: 200, n: [1, 0, 0], fastening: { a: 45, k: 35, post: { receive: P, insertion: 45, type: 'structuralScrew5', label: 'knee brace–post' }, beam: { receive: 85, insertion: 40, type: 'structuralScrew5', label: 'knee brace–side rail' } } });
  }
  b.end();
  const n = Math.ceil((2 * Xo - 45) / 600), xs = Array.from({ length: n + 1 }, (_, i) => -Xo + 25 + (i * (2 * Xo - 95)) / n);
  k.rafters = xs;
  const y0 = yf - 120, y1 = yb + 120, at = (y, h) => [y - h * 0, y, zT(y) + h / cp];
  b.begin('Rafters', 'along the slope on the two cross beams');
  for (const x of xs) {
    b.part({ name: 'Rafter', section: '45x70', poly: [[x, y0, zT(y0)], [x, y1, zT(y1)], [x, y1, zT(y1) + 70 / cp], [x, y0, zT(y0) + 70 / cp]], n: [1, 0, 0], as: [0, cp, -sp], length: (y1 - y0) / cp, angleA: PITCH, angleB: PITCH, remark: 'ends sawn plumb' });
    for (const y of [yf + 47, yPf + 47]) b.screw({ pos: [x + 22, y, zT(y) + 70 / cp], dir: [0, 0, -1], through: 70 / cp, receive: 110, insertion: 55, type: 'structuralScrew6', label: 'rafter–cross beam (from above)' });
  }
  b.end();
  void at;
}

/** Front face of the sloped back stiles at height z (y). */
const frontFace = (k, z) => k.yPf - STILE - (k.zr - z) * tb;

function seat(k) {
  const { b, Xi, Xo, yf, yb, yPf, zRB, middle } = k, zs = SEAT - T;
  k.zTop = SEAT + (40 + 4 * 128 - 8) * cb;                 // top of the back stiles and the top back board
  k.zr = k.zTop - 90;                                      // where the rear face of a stile meets the rear posts
  const yr = yPf - 45;                                    // front of the rear seat rail: behind the back stiles
  const xr = Xi - 45;                                      // inside of the seat rails
  b.begin('Seat frame', 'seat rails bolted to the posts, long rails and cleats');
  for (const s of [-1, 1]) {
    b.block({ name: 'Seat rail', section: '45x120', min: [s < 0 ? -Xi : xr, yf, zRB], max: [s < 0 ? -xr : Xi, yb, zs] });
    for (const y of [yf + P / 2, yPf + P / 2]) for (const dz of [35, 80]) b.bolt({ pos: [s * Xo, y, zRB + dz], dir: [-s, 0, 0], clamp: P + 45, d: 10, label: 'post–seat rail' });
  }
  for (const [y, name] of /** @type {[number, string][]} */ ([[yf + 20, 'Front long rail'], [yr, 'Rear long rail']])) {
    b.block({ name, section: '45x120', min: [-xr, y, zRB], max: [xr, y + 45, zs], chamfer: name === 'Front long rail' ? { direction: [0, -1, -1], size: 20 } : undefined });
    for (const s of [-1, 1]) for (const dz of [57, 102]) b.screw({ pos: [s * Xi, y + 22.5, zRB + dz], dir: [-s, 0, 0], through: 45, receive: 2 * xr, insertion: 55, type: 'structuralScrew5', label: 'seat rail–long rail' });
  }
  const AY = axes(b, { u: [0, 1, 0], v: [1, 0, 0] });
  const u0 = yf + 65, u1 = Math.floor(frontFace(k, zs - T)) - 2;      // the cleats stop before the back stiles
  const cleats = [-1, 1].map((s) => cornerCleat(AY, { name: 'Seat rail cleat', u0, u1, v: s * xr, side: -s, z: zs, receive: 45, label: 'corner cleat–seat rail (+ glue)' }));
  if (middle) {
    b.block({ name: 'Middle seat rail', section: '45x120', min: [-22.5, yf + 65, zRB], max: [22.5, yr, zs] });
    for (const [y, d] of [[yf + 20, 1], [yr + 45, -1]]) for (const dz of [35, 85]) b.screw({ pos: [0, y, zRB + dz], dir: [0, d, 0], through: 45, receive: yr - yf - 65, insertion: 55, type: 'structuralScrew5', label: 'long rail–middle rail' });
    cleats.push(cornerCleat(AY, { name: 'Middle rail cleat', u0, u1, v: 22.5, side: 1, z: zs, receive: 45, label: 'corner cleat–middle rail (+ glue)' }));
  }
  b.end();
  b.begin('Seat', 'boards across, screwed from below');
  const yEnd = frontFace(k, SEAT) - 8;
  k.depth = yEnd - yf;
  for (const q of distribution(yf, yEnd, 120, 7, 'equal')) {
    b.block({ name: 'Seat board', section: '28x120', min: [-Xi, q.a0, zs], max: [Xi, q.a1, SEAT], rip: q.a1 - q.a0 < 119.9 ? q.a1 - q.a0 : undefined, ripCuts: 1, visible: 'upper', remark: 'round over the edges' });
    for (const c of cleats) {
      const a = Math.max(q.a0 + 12, u0 + 10), e = Math.min(q.a1 - 12, u1 - 10);
      if (e >= a) for (const y of e - a >= 20 ? [a, e] : [(a + e) / 2]) c.lower(y, { receive: T, label: 'seat board–cleat (from below)' });
    }
  }
  b.end();
}

function back(k) {
  const { b, Xi, Xo, yPf, zRB, zTop, zr, middle } = k;
  const yF = (z) => frontFace(k, z), xr = Xi - 45;
  b.begin('Back rail', 'rail between the rear posts that the back stiles lean against');
  b.block({ name: 'Back rail', section: '45x95', min: [-Xi, yPf, zr - 5], max: [Xi, yPf + 45, zr + 90] });
  for (const s of [-1, 1]) for (const dz of [20, 70]) b.screw({ pos: [s * Xo, yPf + 22, zr - 5 + dz], dir: [-s, 0, 0], through: P, receive: 2 * Xi, insertion: 65, type: 'structuralScrew8', label: 'post–back rail' });
  b.end();
  b.begin('Back', 'sloped stiles with the back boards screwed from behind');
  // stiles: against the seat rails at the sides, on the middle rail halfway
  const stiles = [[-xr, -xr + 45, -1], [xr - 45, xr, 1], ...(middle ? [[22.5, 67.5, 0]] : [])];
  for (const [x0, x1, s] of stiles) {
    const poly = [[x0, yF(zRB), zRB], [x0, yF(zRB) + STILE, zRB], [x0, yPf, zr], [x0, yPf, zTop], [x0, yF(zTop), zTop]];
    b.part({ name: 'Back stile', section: '45x70', poly, n: [1, 0, 0], as: norm([0, tb, 1]), length: (zTop - zRB) / cb, angleA: BACK, angleB: BACK, remark: 'bottom level, top with a plumb face against the back rail' });
    const zm = zRB + 60;
    b.bolt({ pos: [s ? s * Xi : x1, yF(zm) + STILE / 2, zm], dir: [s ? -s : -1, 0, 0], clamp: 90, d: 10, label: 'seat rail–back stile' });
    for (const dy of [-18, 16]) b.screw({ pos: [s ? s * (xr - 45) : x1, yF(zm + 40) + STILE / 2 + dy, zm + 40], dir: [s ? s : -1, 0, 0], through: 45, receive: 45, insertion: 35, type: 'structuralScrew5', label: 'back stile–seat rail (from inside)' });
    for (const dz of [28, 66]) b.screw({ pos: [(x0 + x1) / 2, yF(zr + dz), zr + dz], dir: [0, 1, 0], through: yPf - yF(zr + dz), receive: 45, insertion: 36, type: 'structuralScrew5', label: 'back stile–back rail' });
  }
  const d = [0, sb, cb], nF = [0, -cb, sb], o = [0, yF(SEAT), SEAT];
  const AR = axes(b, { o, u: d, v: [1, 0, 0], w: nF });
  const s0 = 40, s1 = 40 + 4 * 128 - 8;
  const cleats = stiles.map(([x0, x1, s]) => cornerCleat(AR, { name: 'Back stile cleat', u0: s0, u1: s1, v: s > 0 ? x0 : x1, side: s > 0 ? -1 : 1, z: 0, receive: 45, label: 'corner cleat–back stile (+ glue)' }));
  for (let i = 0; i < 4; i++) {
    const a = s0 + i * 128, c = a + 120;
    const at = (s, x, h) => [x, o[1] + s * d[1] + h * nF[1], o[2] + s * d[2] + h * nF[2]];
    b.part({ name: 'Back board', section: '28x120', poly: [at(a, -Xi, 0), at(a, Xi, 0), at(c, Xi, 0), at(c, -Xi, 0)], n: nF, as: [1, 0, 0], length: 2 * Xi, visible: 'front', remark: 'round over the edges' });
    for (const cl of cleats) for (const f of [-26, 26]) cl.lower((a + c) / 2 + f, { receive: T, label: 'back board–cleat (from behind)' });
  }
  b.end();
}

/** Trellis on both sides (outside the posts) and above the back (behind the rear posts). */
function trellis(k) {
  const { b, Xi, Xo, yf, yb, yPf, zT } = k, z0 = SEAT + 260, top = zT(yb) - 140;
  const nH = Math.max(3, Math.round((top - z0) / 200));       // screws in the rear posts 15 mm aside: the knee braces have theirs in the middle
  const zs = Array.from({ length: nH + 1 }, (_, i) => z0 + (i * (top - z0 - LW)) / nH);
  b.begin('Side trellis', 'level laths on the posts, upright laths over them');
  const yv = [yf + P + (yPf - yf - P) * 0.33 - LW / 2, yf + P + (yPf - yf - P) * 0.67 - LW / 2];
  for (const s of [-1, 1]) {
    const x = (a, c) => [Math.min(s * a, s * c), Math.max(s * a, s * c)];
    const [h0, h1] = x(Xo, Xo + T), [v0, v1] = x(Xo + T, Xo + 2 * T);
    for (const z of zs) {
      b.block({ name: 'Trellis lath', section: '28x45', min: [h0, yf, z], max: [h1, yb, z + LW] });
      for (const y of [yf + P / 2, yPf + P / 2 - 15]) b.screw({ pos: [s * (Xo + T), y, z + LW / 2], dir: [-s, 0, 0], through: T, receive: P, insertion: 30, type: 'deckScrew', label: 'trellis lath–post' });
    }
    for (const y of yv) {
      b.block({ name: 'Upright trellis lath', section: '28x45', min: [v0, y, zs[0] - 60], max: [v1, y + LW, zs.at(-1) + LW + 60] });
      for (const z of zs) b.screw({ pos: [s * (Xo + 2 * T), y + LW / 2, z + LW / 2], dir: [-s, 0, 0], through: T, receive: T, insertion: 22, type: 'deckScrew', label: 'upright lath–trellis lath' });
    }
  }
  b.end();
  b.begin('Back trellis', 'level laths on the rear posts, upright laths over them');
  const zb = k.zTop + 90, nB = Math.max(2, Math.round((top - zb) / 200));
  const rows = Array.from({ length: nB + 1 }, (_, i) => zb + (i * (top - zb - LW)) / nB);
  for (const z of rows) {
    b.block({ name: 'Back trellis lath', section: '28x45', min: [-Xo, yb, z], max: [Xo, yb + T, z + LW] });
    for (const s of [-1, 1]) b.screw({ pos: [s * (Xi + P / 2 - 15), yb + T, z + LW / 2], dir: [0, -1, 0], through: T, receive: P, insertion: 30, type: 'deckScrew', label: 'trellis lath–post' });
  }
  const nV = Math.max(3, Math.round((2 * Xi) / 250) - 1);
  for (let i = 1; i <= nV; i++) {
    const x = -Xi + (i * 2 * Xi) / (nV + 1) - LW / 2;
    b.block({ name: 'Back upright lath', section: '28x45', min: [x, yb + T, rows[0] - 60], max: [x + LW, yb + 2 * T, rows.at(-1) + LW + 60] });
    for (const z of rows) b.screw({ pos: [x + LW / 2, yb + 2 * T, z + LW / 2], dir: [0, -1, 0], through: T, receive: T, insertion: 22, type: 'deckScrew', label: 'upright lath–trellis lath' });
  }
  b.end();
}

/** Slats or boarding with EPDM on the rafters. */
function cover(k) {
  const { b, p, Xo, yf, yb, zT, rafters } = k, y0 = yf - 120, y1 = yb + 120, Ls = (y1 - y0) / cp, xR = Xo + 80;
  const n = [0, sp, cp], dir = [0, cp, -sp], o = [0, y0, zT(y0) + 70 / cp];
  const Q = (s, x, h = 0) => [x, o[1] + s * dir[1] + h * n[1], o[2] + s * dir[2] + h * n[2]];
  const xs = rafters.map((x) => x + 22.5);
  b.begin('Roof', p.roof === 'boards' ? 'boarding on the rafters with EPDM and a drip edge' : 'slats across the rafters');
  if (p.roof === 'boards') smallRoof(b, Q, { Ls, x0: -xR, x1: xR, n, dir, supports: xs, from: 0, to: Ls });
  else for (const q of distribution(0, Ls, LW, 90, 'equal')) {
    b.part({ name: 'Roof slat', section: '28x45', poly: [Q(q.a0, -xR), Q(q.a0, xR), Q(q.a1, xR), Q(q.a1, -xR)], n, as: [1, 0, 0], length: 2 * xR, rip: q.a1 - q.a0 < LW - 0.01 ? q.a1 - q.a0 : undefined, ripCuts: 1 });
    for (const x of xs) b.screw({ pos: Q((q.a0 + q.a1) / 2, x, T), dir: n.map((v) => -v), through: T, receive: 70, insertion: 30, type: 'deckScrew', label: 'roof slat–rafter' });
  }
  b.end();
  k.Ls = Ls; k.xR = xR;
}

function checks(k) {
  const { b, p, Xi, Xo, yf, yb, yPf, zT, Ls, xR, middle } = k, qp = WIND_QP[p.wind];
  // overgrown: the whole back as a closed face with cf 1.2, the roof with a suction of 1.0 × qp
  const height = zT(yf) / 1000, wide = (2 * Xo + 200) / 1000, A = wide * (height - 0.4), F = 1.2 * qp * A * 1000, hc = (height + 0.4) / 2;
  const up = (F * hc) / ((yb - yf - P) / 1000) / 2 + (qp * 1000 * ((2 * xR * Ls) / 1e6)) / 4 - 250;
  // the footing holds with its own weight and the friction of the soil round it (5 kN/m²), with 1.5 in reserve
  const hold = (d, h) => ((Math.PI * d * d) / 4) * h * 23000 + Math.PI * d * h * 5000;
  const F_SIZES = [[0.3, 0.9], [0.3, 1.2], [0.4, 1.2], [0.5, 1.2]];
  const [fd, fh] = F_SIZES.find(([d, h]) => hold(d, h) >= 1.5 * up) ?? F_SIZES.at(-1);
  const m3 = 4 * ((Math.PI * fd * fd) / 4) * fh;
  b.article('formTube', 4, `footing Ø${fd * 1000} × ${fh * 1000} mm under each post`);
  b.article('concrete', Math.ceil(m3 * 11) / 10, `four footings Ø${fd * 1000} × ${fh * 1000} mm, cast in form tubes`);
  if (hold(fd, fh) < 1.5 * up) b.message('error', 'The wind pulls harder than the footings hold: choose a smaller arbour or a more sheltered place.');
  b.bending({ name: 'Post (storm on the overgrown arbour)', L: (zT(yb) - 130 - (SEAT - T - RH / 2)) / 2, t: P, w: P, n: 4, P: F, kind: 'cantilever', duration: 'instantaneous' });
  const snow = +p.snow * 0.8, depth = (yb - yf + 240) / 2000;
  b.bending({ name: 'Cross beam (snow on the roof)', L: 2 * Xi, t: 120, w: 45, n: 1, P: 0.625 * snow * 1000 * depth * ((2 * Xi) / 1000), duration: 'medium', consequence: 'high' });
  b.bending({ name: 'Rafter (snow on the roof)', L: yPf - yf, t: 70, w: 45, n: 1, P: 0.625 * snow * 1000 * 0.6 * ((yPf - yf) / 1000), duration: 'medium', consequence: 'high' });
  const span = 2 * (Xi - 45) / (middle ? 2 : 1);
  b.bending({ name: 'Seat boards (1 person in the middle)', L: span, t: T, w: 120, n: 2, P: 1000 });
  b.bending({ name: 'Long rail (two people)', L: 2 * Xi - 90, t: RH, w: 45, n: 2, P: 1600 });
  b.bending({ name: 'Back board (leaning back)', L: span, t: T, w: 120, n: 2, P: 400 });
  b.size('front', [-Xi, 0, 0], [Xi, 0, 0], 'h', 'lower', 0);
  b.size('front', [-xR, 0, 0], [xR, 0, 0], 'h', 'lower', 1);
  b.size('front', [-Xo, 0, 0], [-Xo, 0, SEAT], 'v', 'left', 0);
  b.size('front', [-Xo, 0, 0], [-Xo, 0, p.height], 'v', 'left', 1);
  b.size('side', [0, yf, 0], [0, yb, 0], 'h', 'lower', 0);
  b.size('side', [0, yb, 0], [0, yb, zT(yb)], 'v', 'right', 0);
  b.size('side', [0, yf, SEAT], [0, yf + k.depth, SEAT], 'h', 'upper', 0);
  b.text('side', [0, frontFace(k, SEAT) - 60, SEAT + 260], `${90 + BACK}°`);
  b.infoLine('Outside dimension', `${Math.round(2 * xR)} × ${Math.round(Ls * cp)} × ${Math.round(zT(yf - 120) + 70 + T)} mm`);
  b.infoLine('Seat', `${Math.round(2 * Xi)} × ${Math.round(k.depth)} mm, ${SEAT} mm high`);
  b.infoLine('Uplift per post in a storm', `± ${Math.round(Math.max(0, up) / 100) * 10} kg`);
  b.infoLine('Footing under each post', `Ø${fd * 1000} × ${fh * 1000} mm`);
  b.message('info', 'Dig the footings below the frost line where you have clay or silt (Värmland ± 1 m), and keep the post bases level with each other. Stand it with the back to the usual wind.');
  b.message('info', 'Plant outside the trellis, 300 mm from the footings. Cut heavy growth back in autumn: wet leaves and snow weigh most then, and the storm has most to push against.');
  b.step('Set out the four footings with a string and check the diagonals. Cast the post bases, all at the same height, and let the concrete harden.');
  b.step('Make two side frames lying down: front and rear post with the seat rail (bolts), the head side rail and its knee braces.');
  b.step('Stand the side frames in the post bases, brace them with laths and join them with the cross beams, the long rails and the back rail. Screw on the knee braces.');
  b.step('Screw the rafters on the cross beams, then the slats or the roof boards.');
  b.step('Glue and screw the cleats, fit the back stiles and screw the seat boards from below and the back boards from behind.');
  b.step('Screw on the trellis: first the level laths, then the upright ones over them.');
}
