// Open machine shed (maskinskjul) for ride-on mower, trailer and snow blower: posts on footings, a double header over the open
// front, lean-to roof that throws the snow off at the rear, and rails with upright boards on three sides. Gravel floor.
import { axes } from '../blocks/basis.js';
import { fits, kskr } from '../blocks/beam.js';
import { knee } from '../blocks/brace.js';
import { leanRoof } from '../blocks/leanRoof.js';
import { finishParameter, number, snowParameter, WIND_QP, windParameter } from '../blocks/parameters.js';
import { reportPermit } from '../blocks/permit.js';
import { uprightBoards } from '../blocks/smallWall.js';
import { rad } from '../core/geo.js';
import { ballast, CP, footingSide, GAMMA, rafterLoad, snowShape, uplift } from '../core/loads.js';
import { template } from '../language.js';

const TC = 20, RT = 45, PW = 95, OV = 300, OVR = 200, G_ROOF = 0.35;
/** Net pressure on the roof with one side open: suction on top (0.7) and wind blowing in (0.9 × 0.8), EN 1991-1-4 7.2.9. */
const CP_OPEN = 1.45;
const TREATED = { groups: ['pressureTreated'] };
const line = (a, c, max) => { const n = Math.max(1, Math.ceil((c - a) / max - 1e-6)); return Array.from({ length: n + 1 }, (_, i) => a + (i * (c - a)) / n); };
const nl = (/** @type {number} */ v) => v.toFixed(1);

export default {
  id: 'machineShed', name: 'Machine shed (open front)', sv: 'Maskinskjul / redskapsskjul med öppen front', category: 'Garden & patio', outside: true,
  description: 'Shed with an open front for a ride-on mower, trailer and snow blower: drive straight in. Treated posts on footings, a double header calculated for the snow, a roof that falls to the rear and walls of upright boards on a gravel floor.',
  parameters: [
    number('length', 'Length (front)', 2400, 5300, 5000, { step: 50 }),
    number('depth', 'Depth', 1800, 3600, 2900, { step: 50 }),
    number('clearHeight', 'Clear height of the opening', 1900, 2500, 2100),
    { id: 'bays', label: 'Openings in the front', group: 'Dimensions', type: 'choice', defaultValue: '2', options: [{ value: '1', label: '1 (no post in the middle)' }, { value: '2', label: '2' }, { value: '3', label: '3' }], hint: 'fewer posts need a higher header' },
    { id: 'pitch', label: 'Roof pitch', group: 'Dimensions', type: 'number', unit: '°', min: 5, max: 15, step: 1, defaultValue: 7, hint: 'roofing felt: at least 5°' },
    snowParameter(), windParameter(), finishParameter('linseedPaint'),
  ],
  groups: () => ['structural', 'pressureTreated', 'panel'],
  fixMat: () => 'hotDipGalvanised',
  build(p, b) {
    const k = layout(p, b);
    posts(k); beams(k); rails(k); roof(k); cladding(k); braces(k); report(k);
  },
};

/** Sections by the snow, posts and heights. */
function layout(p, b) {
  const X = p.length / 2, Y = p.depth / 2, a = rad(p.pitch), ta = Math.tan(a), ca = Math.cos(a);
  const xo = X - TC - RT - PW / 2;                                          // centre of the outer posts
  const q = (snowShape(p.pitch) * +p.snow + G_ROOF) * 1e-3;                  // N/mm² on plan
  const depth = p.depth + OV + OVR, trib = depth / 2, high = [95, 120, 145, 170, 195, 220];
  // double header of 2 × 45: the lowest that carries the widest bay, otherwise one opening more
  let bays = +p.bays, H = 0;
  for (; bays <= 4 && !H; bays++) H = high.slice(2).find((h) => fits(h - 6 * ta * 10, 90, (2 * xo) / bays, q * trib)) ?? 0;
  bays = H ? bays - 1 : 4; H = H || 220;
  if (bays > +p.bays) b.adjusted(`${p.bays} opening(s) → ${bays}: with this snow load a header of 2 × 45 × 220 mm does not span further.`);
  const xf = line(-xo, xo, (2 * xo) / bays + 1), xr = line(-xo, xo, 1700);
  const yf = -Y + PW / 2, yb = Y - TC - RT - PW / 2, ys = line(yf, yb, 1700).slice(1, -1);
  const fr = xr[1] - xr[0], HR = high.slice(1).find((h) => fits(h - 60 * ta, 90, fr, q * trib)) ?? 220;
  // rafters: span between the beams, at most 600 apart
  const span = (yb - yf - 45) / ca, spacing = (2 * (X - TC) - RT) / Math.ceil((2 * (X - TC) - RT) / 600);
  const qR = rafterLoad({ sk: +p.snow, pitch: p.pitch, g: G_ROOF, spacing: spacing / 1000 });
  const hS = high.slice(2).find((h) => fits(h, RT, span, (qR * ca * ca) / GAMMA.q)) ?? 220;
  const xs = Array.from({ length: Math.ceil((2 * (X - TC) - RT) / 600) + 1 }, (_, i) => -X + TC + i * spacing);
  const zf = p.clearHeight + H, zR = (y) => zf - (y + Y) * ta;               // underside of the rafters, over the front edge of the header
  const y0b = yb - PW / 2, zRear = zR(y0b) - HR;                             // top of the rear posts
  return { b, p, X, Y, ta, ca, xo, xf, xr, yf, yb, ys, bays, H, HR, hS, span, spacing, xs, zR, zRear, y0b, q, qR, trib, fr };
}

function posts(k) {
  const { b, p, X, xf, xr, yf, yb, ys, xo, zR, zRear, hS, ca } = k, post = (name, x, y, top, extra = {}) => {
    b.block({ name, section: '95x95', ...TREATED, min: [x - PW / 2, y - PW / 2, 0], max: [x + PW / 2, y + PW / 2, top], ...extra });
    b.hardware({ id: 'postShoe96', pos: [x, y, 0], n: [0, 0, -1], as: [1, 0, 0], size: [95, 95, 6], colour: '#555', label: 'post base', explanation: 'cast in the concrete footing, 50 mm above the gravel; two bolts or 8 screws in the post' });
  };
  b.begin('Posts', 'on post bases, sawn to height after they stand plumb');
  for (const x of xf) post('Front post', x, yf, p.clearHeight);
  for (const x of xr) post('Rear post', x, yb, zRear);
  // side posts beside the end rafter, which is screwed to them
  for (const s of [-1, 1]) for (const y of ys) {
    const zt = (yy) => zR(yy) + hS / ca - 25, x = s * xo;
    b.part({ name: 'Side post', section: '95x95', ...TREATED, poly: [[x - PW / 2, y - PW / 2, 0], [x - PW / 2, y + PW / 2, 0], [x - PW / 2, y + PW / 2, zt(y + PW / 2)], [x - PW / 2, y - PW / 2, zt(y - PW / 2)]], n: [1, 0, 0], as: [0, 0, 1], remark: 'top sawn along the roof, beside the end rafter' });
    b.hardware({ id: 'postShoe96', pos: [x, y, 0], n: [0, 0, -1], as: [1, 0, 0], size: [95, 95, 6], colour: '#555', label: 'post base', explanation: 'cast in the concrete footing, 50 mm above the gravel; two bolts or 8 screws in the post' });
  }
  b.end();
  k.n = xf.length + xr.length + 2 * ys.length;
  b.article('concreteFooting', k.n, `${k.n} footings below the frost line, each on a base plate (size in the info)`);
}

/** Double header over the opening and double beam on the rear posts; tops ripped to the roof pitch. */
function beams(k) {
  const { b, p, X, Y, ta, xf, xr, yf, y0b, zR, zRear, H, HR } = k, xe = X - TC;
  for (const [name, y0, z, h, xs, bearing] of /** @type {any[]} */ ([['Header', -Y, p.clearHeight, H, xf, yf], ['Rear beam', y0b, zRear, HR, xr, k.yb]])) {
    b.begin(name, 'two planks on edge, screwed together, on top of the posts');
    for (const i of [0, 1]) {
      const y = y0 + i * RT, up = [0, 0, -RT * ta], hp = zR(y) - z;
      b.part({ name, section: `45x${h}`, groups: ['structural'], poly: [[-xe, y, z], [xe, y, z], [xe, y, zR(y)], [-xe, y, zR(y)]], translate: [[0, 0, 0], [0, 0, 0], up, up], n: [0, 1, 0], as: [1, 0, 0], w: hp, rip: hp < h - 0.5 ? hp : undefined, ripCuts: 1, remark: `top planed or ripped to the roof pitch (${p.pitch}°); crown upwards` });
    }
    const n = Math.ceil((2 * xe - 120) / 400) + 1, zt = zR(y0 + 2 * RT) - z;
    for (let i = 0; i < n; i++) for (const dz of [30, zt - 30]) b.screw({ pos: [-xe + 60 + (i * (2 * xe - 120)) / (n - 1), y0, z + dz], dir: [0, 1, 0], through: RT, receive: RT, insertion: 35, type: 'structuralScrew5', label: 'both planks together' });
    b.end();
    // against lifting: brackets on the inside of the post and at the back of it, plus two screws at a slant
    for (const x of xs) {
      const s = x > 0 ? -1 : 1, inner = Math.abs(x) < xe - 200, r = y0 < 0 ? 1 : -1;
      b.angleBracket({ c: [x + (s * PW) / 2, y0 + RT, z], nA: [s, 0, 0], nB: [0, 0, -1], explanation: 'post to beam, against wind lifting the roof; anchor screws 5 × 35' });
      if (inner) b.angleBracket({ c: [x - (s * PW) / 2, y0 + RT, z], nA: [-s, 0, 0], nB: [0, 0, -1], explanation: 'post to beam, against wind lifting the roof; anchor screws 5 × 35' });
      for (const d of [-22, 22]) b.screw({ pos: [x + d, bearing + (r * PW) / 2, z - 50], dir: [0, -r * 0.5, 0.866], through: 58, receive: 90, insertion: 50, type: 'structuralScrew6', label: 'post–beam (at a slant)' });
    }
  }
}

/** Horizontal rails on the outside of the posts: they carry the upright boards. */
function rails(k) {
  const { b, X, Y, xr, yf, yb, ys, zR } = k;
  const wall = (name, A, u0, u1, at, zTop, zPost = 0) => {
    b.begin(name, 'rails on the outside of the posts');
    const z0 = 130, z1 = zTop - 95, n = Math.max(1, Math.ceil((z1 - z0) / 800));
    for (let i = 0; i <= n; i++) {
      const z = z0 + (i * (z1 - z0)) / n;
      A.block(i ? 'Wall rail' : 'Bottom wall rail', '45x95', [u0, 0, z], [u1, RT, z + 95], i ? { groups: ['structural'] } : TREATED);
      // the top rail of the rear wall lies on the beam: both screws in the beam, not one in the post under it
      const lo = i === n && zPost ? Math.max(z + 22.5, zPost + 14) : z + 22.5;
      for (const u of at) for (const d of [-1, 1]) A.screw([Math.min(Math.max(u + d * 14, u0 + 12), u1 - 12), 0, d < 0 ? lo : z + 72.5], [0, 1, 0], { through: RT, receive: PW, insertion: 65, type: kskr(RT + 65), label: 'wall rail–post' });
    }
    b.end();
  };
  k.AR = axes(b, { o: [0, Y - TC, 0], u: [1, 0, 0], v: [0, -1, 0] });
  k.zRail = zR(Y - TC) - 5;
  wall('Rear wall', k.AR, -X + TC, X - TC, xr, k.zRail, k.zRear);
  k.AS = [-1, 1].map((s) => axes(b, { o: [s * (X - TC), 0, 0], u: [0, 1, 0], v: [-s, 0, 0] }));
  for (const A of k.AS) wall('Side wall', A, -Y, Y - TC - RT, [yf, ...ys, yb], k.zRear - 5);
}

function roof(k) {
  const { b, p, X, Y, ca, xs, hS, zR, ys, y0b } = k;
  const R = leanRoof(b, { xs, X, tc: TC, hS, y0: -Y - OV, y1: Y + OVR, Y, zR, pitch: p.pitch, cover: 'capSheet' });
  k.R = R;
  const nR = [0, Math.sin(rad(p.pitch)), ca];
  for (const [i, x] of xs.entries()) {
    const s = i === xs.length - 1 ? -1 : 1, xc = x + RT / 2;
    for (const y of [-Y + RT, y0b + RT]) {
      b.screw({ pos: [xc - 10, y - 15, zR(y - 15) + hS / ca], dir: [0, 0, -1], through: hS / ca, receive: 95, insertion: 60, type: kskr(hS / ca + 60), label: 'rafter–beam (from above)' });
      b.screw({ pos: [xc + 10, y + 15, zR(y + 15) + hS / ca], dir: [0, 0, -1], through: hS / ca, receive: 95, insertion: 60, type: kskr(hS / ca + 60), label: 'rafter–beam (from above)' });
      b.angleBracket({ c: [s > 0 ? x + RT : x, y, zR(y)], nA: nR, nB: [s, 0, 0], explanation: 'storm anchor: rafter on beam; anchor screws 5 × 35' });
    }
  }
  for (const s of [-1, 1]) for (const y of ys) for (const [dy, dz] of [[-25, 30], [25, 30], [-25, hS / 2 + 15], [25, hS / 2 + 15]]) b.screw({ pos: [s * (X - TC), y + dy, zR(y + dy) + dz], dir: [-s, 0, 0], through: RT, receive: PW, insertion: 65, type: kskr(RT + 65), label: 'end rafter–side post' });
  // the wall closes between the rafters, a slit under the boarding stays open
  let run = 0, slit = 0;
  for (let i = 0; i + 1 < xs.length; i++) {
    const a = xs[i] + RT, c = xs[i + 1], y1 = Y - TC, z0 = zR(y1 - RT), h = [145, 120, 95].find((x) => x <= hS - 40) ?? 95;
    b.block({ name: 'Eaves board', section: `45x${h}`, groups: ['structural'], min: [a, y1 - RT, z0], max: [c, y1, z0 + h], remark: 'between the rafters over the rear wall; the slit above it is the ventilation' });
    for (const [x, d] of [[a - RT, 1], [c + RT, -1]]) for (const dz of [-1, 1]) b.screw({ pos: [x, y1 - RT / 2 + d * 8, z0 + h / 2 + dz * (h / 4) + d * 7], dir: [d, 0, 0], through: RT, receive: c - a, insertion: 60, type: 'structuralScrew5', label: 'rafter–eaves board' });
    const zt = R.zB(y1) - 1;
    b.cladding({ name: 'Insect mesh', poly: [[a, y1, z0 + h - 15], [c, y1, z0 + h - 15], [c, y1, zt], [a, y1, zt]], n: [0, 1, 0], as: [1, 0, 0], t: 1, colour: '#8b8f92', kg: 0 });
    run += c - a; slit = zt - z0 - h;
  }
  b.article('insectMesh', Math.ceil((run * (slit + 40)) / 1e5) / 10, `over the slit of ${Math.round(slit)} mm above the eaves boards, stapled on`);
  b.article('anchorBolt', Math.ceil((xs.length * 2 * 8 + (k.xf.length + k.xr.length) * 14) / 100), 'anchor screws for the angle brackets, 8 per bracket');
}

function cladding(k) {
  const { b, p, X, Y, zR, R } = k, size = '20x120', z0 = 100;
  b.begin('Cladding', 'upright tongue-and-groove boards, screwed from the inside through the rails');
  uprightBoards(k.AR, { size, boardsMeet: true, u0: -X + TC, u1: X - TC, z0, top: () => zR(Y) - 2 });
  // also over the eaves boards, up to the boarding between the rafters
  k.AS.forEach((A) => uprightBoards(A, { size, boardsMeet: true, u0: -Y, u1: Y, z0, top: (y) => R.zB(y) - 2, under: k.hS / k.ca }));
  b.end();
  // cover boards at the open front, over the ends of boards and rails
  for (const s of [-1, 1]) {
    const x = s * X, w = 145;
    b.block({ name: 'Front cover board', section: '22x145', groups: ['panel'], min: [Math.min(x, x - s * w), -Y - 22, z0], max: [Math.max(x, x - s * w), -Y, zR(-Y) - 2], remark: 'covers the ends of the side rails and boards' });
    const n = 5;
    for (let i = 0; i < n; i++) for (const d of [30, 60]) b.screw({ pos: [x - s * (TC + RT + d), -Y - 22, 180 + (i * (p.clearHeight - 260)) / (n - 1) + (d > 30 ? 12 : 0)], dir: [0, 1, 0], through: 22, receive: PW, insertion: 50, type: 'deckScrew', label: 'front cover board–front post' });
  }
}

/** Knee braces in the open front; crossed straps on the inside of the closed walls. */
function braces(k) {
  const { b, p, xf, xr, yf, yb, zRear } = k, r = Math.min(500, (xf[1] - xf[0] - PW) / 2 - 150), y = yf - 22.5;
  b.begin('Knee braces', 'in every corner of the openings');
  for (let i = 0; i + 1 < xf.length; i++) for (const s of [1, -1]) {
    const x = s > 0 ? xf[i] + PW / 2 : xf[i + 1] - PW / 2;
    knee(b, { size: '45x95', corner: [x, y - 2.5, p.clearHeight], post: [0, 0, -1], beam: [s, 0, 0], r, n: [0, 1, 0], remark: 'both ends 45°, against post and header',
      fastening: { a: 55, k: 45, spread: [-11, 11], post: { receive: PW, insertion: 65, type: 'structuralScrew5', label: 'knee brace–post' }, beam: { receive: 145, insertion: 65, type: 'structuralScrew5', label: 'knee brace–header' } } });
  }
  b.end();
  k.r = r;
  let m = 0, n = 0;
  const cross = (p0, p1, z0, z1, nrm) => { for (const [a, c] of [[p0, p1], [p1, p0]]) {
    const v = [c[0] - a[0], c[1] - a[1], z1 - z0], L = Math.hypot(...v);
    b.hardware({ id: 'bracing', count: 0, pos: [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (z0 + z1) / 2], n: nrm, as: v.map((x) => x / L), size: [L, 40, 2], label: 'wind bracing strip', explanation: 'crosswise over the posts, pulled tight and nailed with anchor nails' });
    m += L / 1000; n++;
  } };
  const yi = yb - PW / 2;
  cross([xr[0], yi], [xr.at(-1), yi], 200, zRear - 60, [0, -1, 0]);
  for (const s of [-1, 1]) { const x = s * (k.xo - PW / 2); cross([x, yf], [x, yb], 200, zRear - 60, [-s, 0, 0]); }
  b.article('bracing', Math.ceil((m * 1.1) / 10), `${m.toFixed(1)} m of strap`);
  b.article('anchorNail', 1, `10 ring-shank nails per strip end, ${2 * n} ends`);
}

function report(k) {
  const { b, p, X, Y, xf, H, hS, span, qR, ca, ta, q, trib, bays, R, zR, zRear, spacing } = k, field = xf[1] - xf[0], free = field - PW;
  b.bending({ name: 'Rafter (roof + snow)', L: span, t: hS, w: RT, P: ((0.625 * qR * ca * ca) / GAMMA.q) * span, grade: 'C24', duration: 'medium', serviceClass: 3 });
  b.bending({ name: 'Header over the opening (roof + snow)', L: field, t: H - 60 * ta, w: 90, P: 0.625 * q * trib * field, grade: 'C24', duration: 'medium', serviceClass: 3 });
  b.bending({ name: 'Rear beam (roof + snow)', L: k.fr, t: k.HR - 60 * ta, w: 90, P: 0.625 * q * trib * k.fr, grade: 'C24', duration: 'medium', serviceClass: 3 });
  // forces on the busiest post: a front post between two openings carries a whole field
  const wide = bays > 1 ? field : field / 2 + 150, A = (wide * trib) / 1e6, qp = WIND_QP[p.wind] ?? 0.55, N = q * 1e3 * A + 0.5;
  const U = uplift({ qp, cp: CP_OPEN, area: A, g: G_ROOF }), kg = ballast(U);
  const side = Math.max(300, footingSide(N), Math.ceil(Math.sqrt(kg / 1500) * 20) * 50);
  b.infoLine('Openings', `${bays} × ${Math.round(free)} mm wide and ${p.clearHeight} mm high (${Math.round(p.clearHeight - k.r)} mm beside the posts, under the knee braces)`);
  b.infoLine('Header', `2 × 45 × ${H} mm over ${Math.round(field)} mm`);
  b.infoLine('Force per post', `snow and roof ${nl(N)} kN down, wind under the roof ${nl(U)} kN up (design value)`);
  b.infoLine('Footing per post', `base plate at least ${side} × ${side} mm, 1 m deep; concrete with the soil on it together at least ${kg} kg`);
  if (U > 0) b.message('info', template('Uplift: the wind blows in at the open front and lifts the roof with up to {U} kN per post. Post bases, brackets and base plates on the footings hold it down: fill the holes with the base plate at the bottom and ram the soil on it in layers. A loose tube of concrete is too light ({kg} kg needed).', { U: nl(U), kg }), 'wind.uplift');
  // wind on the closed rear wall and the roof edge, taken by the straps
  const side1 = (1.5 * qp * CP.wall * (p.length / 1000) * (R.zMax / 2000)) / 2;
  b.infoLine('Wind bracing', `crossed straps 40 × 2 on the rear wall and both side walls (wind ${nl(side1)} kN per side wall), knee braces in the front`);
  if (free < 1200) b.message('info', `Openings of ${Math.round(free)} mm: a ride-on mower with its deck is 1.0–1.3 m wide, a trailer 1.3–1.6 m. Choose fewer openings if a machine does not fit.`);
  reportPermit(b, { m2: (4 * X * Y) / 1e6, ridge: R.zMax });
  b.message('info', 'Turn the open front away from the prevailing wind and from drifting snow. The snow slides off at the rear: keep 2 m free there, and do not build against a higher roof, where the snow drifts.');
  b.message('info', 'Floor: remove the topsoil, lay fibre cloth and 150–200 mm of compacted crushed stone 0–16, sloping 1:50 to the front. Petrol: keep the machines and the fuel can away from any flame, heater or charger; the open front ventilates.');
  b.infoLine('Outside dimension', `${p.length} × ${p.depth} mm (${nl((p.length * p.depth) / 1e6)} m²)`);
  b.infoLine('Roof size', `${Math.round(R.width)} × ${Math.round(R.depth)} mm, highest point ${Math.round(R.zMax)} mm`);
  b.infoLine('Clear height at the rear', `${Math.round(zRear)} mm under the rear beam`);
  b.infoLine('Roof', `lean-to ${p.pitch}°, rafters 45 × ${hS} every ${Math.round(spacing)} mm, råspont and roofing felt`);
  if (zRear < 1500) b.message('warning', 'Low at the rear: less than 1.5 m under the rear beam. Choose a smaller pitch, a higher opening or a less deep shed.');
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [xf[0] + PW / 2, -Y, 0], [xf[1] - PW / 2, -Y, 0], 'h', 'lower', 1);
  b.size('front', [-X, -Y, 0], [-X, -Y, p.clearHeight], 'v', 'left', 0);
  b.size('front', [X, -Y, 0], [X, -Y, R.zMax], 'v', 'right', 0);
  b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
  b.size('side', [0, Y, 0], [0, Y, zR(Y)], 'v', 'right', 0);
  b.step('Mark out the posts (equal diagonals), dig the holes to below the frost line, lay the base plates and cast the footings with the post bases, all at one height.');
  b.step('Stand the posts up, brace them plumb in both directions and saw them to height with a level line.');
  b.step('Rip the tops of the beam planks to the roof pitch, screw the planks together and lift the header and the rear beam onto the posts. Fix them with the brackets.');
  b.step('Screw the wall rails to the outside of the posts, the treated one at the bottom. Fit the knee braces and pull the straps tight, then remove the temporary braces.');
  b.step('Lay the rafters, screw them from above into the beams and fix the storm anchors. Fit the eaves boards between them and staple insect mesh over the slit above.');
  b.step('Screw the råspont from the rear to the front, two screws per rafter. Fascias, bargeboards and drip edges, then roll the roofing felt from the low edge up.');
  b.step('Screw the upright boards on from the inside, starting at a front corner; cut the tops along the roof. Fit the cover boards at the front and paint.');
  b.step('Lay the crushed stone, compact it in layers and drive in.');
}
