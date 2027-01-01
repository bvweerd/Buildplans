// Entrance porch (farstukvist): gable roof across the facade on two frames of posts, a floor with steps, and low side walls with or
// without benches. Stands on its own footings; ledger and floor bearer keep it upright against the house. Calculated for snow that
// drifts against the house, like designs/doorCanopy.js.
import { axes, layer } from '../blocks/basis.js';
import { fits, kskr } from '../blocks/beam.js';
import { knee } from '../blocks/brace.js';
import { hangStairs } from '../blocks/deck.js';
import { distributeBoards } from '../blocks/distribute.js';
import { footings } from '../blocks/footings.js';
import { gableRoof } from '../blocks/gableRoof.js';
import { translated } from '../blocks/moveTo.js';
import { finishParameter, number, screwType, snowParameter, WIND_QP } from '../blocks/parameters.js';
import { reportPermit } from '../blocks/permit.js';
import { roofArticles } from '../blocks/roof.js';
import { studs, uprightBoards } from '../blocks/smallWall.js';
import { stairMessages, stairs, stairSizes, treadParameter } from '../blocks/stairs.js';
import { norm, rad } from '../core/geo.js';
import { CP, driftShape, uplift } from '../core/loads.js';

const PW = 95, S = 45, TB = 20, OV = 250, OVF = 260, GAP = 20, YR = -GAP - S, JH = 145, BH = 195, SEAT = 440, SEAT_V = 399, WALL = 850, TREATED = { groups: ['pressureTreated'] }, KV = { groups: ['structural'] };
/** Floor load: 3.5 kN/m² as on a balcony + own weight (N/mm²). */
const Q_FLOOR = 3.85e-3;
/** Two screws side by side across a 45 mm edge. */
const pair = [-10, 10];

export default {
  id: 'entrancePorch', name: 'Entrance porch (farstukvist)', sv: 'Farstukvist', category: 'Outbuildings', outside: true,
  description: 'Swedish porch for the front door: a gable roof on four posts, a raised floor with steps, and low boarded side walls, with a bench on both sides if you like. On its own footings and calculated for snow that drifts against the house.',
  parameters: [
    number('width', 'Width (outside of the posts)', 1700, 2600, 2200, { step: 20 }),
    number('depth', 'Depth from the house', 1200, 2200, 1700, { step: 20 }),
    number('floorHeight', 'Floor height above ground', 260, 500, 420, { hint: 'at most the door sill, better 20–50 mm lower' }),
    number('clearHeight', 'Clear height under the beams', 2080, 2400, 2150, { hint: 'the front door has to open under it' }),
    { id: 'pitch', label: 'Roof pitch', group: 'Dimensions', type: 'number', unit: '°', min: 22, max: 40, step: 1, defaultValue: 30, hint: 'same pitch as the house looks best' },
    { id: 'sides', label: 'Sides', group: 'Layout', type: 'choice', defaultValue: 'bench', options: [{ value: 'bench', label: 'low walls with a bench on both sides' }, { value: 'wall', label: 'low walls' }, { value: 'open', label: 'open' }] },
    treadParameter(), snowParameter(), finishParameter('linseedPaint'),
  ],
  groups: () => ['structural', 'pressureTreated', 'deckingBoards', 'panel', 'planed'],
  fixMat: () => 'hotDipGalvanised',
  build(p, b) {
    const k = layout(p, b);
    frames(k); floorFrame(k); steps(k); floorBoards(k); roofFrame(k); gable(k); roof(k); sides(k); report(k);
  },
};

function layout(p, b) {
  const W = p.width, X = W / 2, D = p.depth, H = p.floorHeight, a = rad(p.pitch), ta = Math.tan(a), ca = Math.cos(a), sa = Math.sin(a);
  // snow that drifts against the house: worst case of EN 1991-1-3 5.3.6 for a house 8 m deep, whatever the height difference
  const sk = +p.snow, b2 = (D + OVF) / 1000, mu = driftShape({ b1: 8, b2, h: Math.sqrt((8 + b2) * sk) / 2, sk }), q = (mu * sk + 0.45) * 1e-3;
  const xb = X - PW / 2, xo = xb + S / 2, len = D + OVF;                   // xb: centre of post and side beam
  const high = [120, 145, 170, 195, 220], sp = (D - GAP - S) / Math.ceil((D - GAP - S) / 600);
  const RH = [95, 120, 145].find((h) => fits(h, S, xb / ca, q * sp * ca)) ?? 145;
  // the ridge beam reaches below the rafters, so the king post (95 wide) stays clear of them
  const HR = high.slice(1).find((h) => h >= RH / ca + 26 * ta && fits(h, S, D - 90, (q * X) * 1.1)) ?? 220;
  // front and rear beam: the ridge beam stands on their middle (point load → equivalent line load × 2 / L)
  const Pr = q * X * (len / 2), HB = high.slice(1).find((h) => fits(h, 90, 2 * xb, (1.6 * Pr) / (2 * xb))) ?? 220;
  // side beam: half the span of the rafters and the overhang; its top is ripped, so the low side counts
  const HSB = high.find((h) => fits(h - S * ta, S, D - 90, q * (xb / 2 + OV))) ?? 220;
  const zp = H + p.clearHeight, z1 = zp + HB, zs = z1 + HSB - S * ta;       // top of posts, of the beams, of the side beam (outer edge)
  const zU = (x) => zs + (xo - Math.abs(x)) * ta, zT = (x) => zU(x) + RH / ca;
  return { b, p, W, X, D, H, ta, ca, sa, mu, q, xb, xo, sp, RH, HR, HB, HSB, Pr, zp, z1, zs, zU, zT, yf: -D, ys: studs(-D, -GAP, 600), xi: X - PW, xj: studs(-X + PW + 3, X - PW - 3, 600).map((x) => x + S / 2) };
}

/** Two equal frames: posts on their own footings, a double beam; knee braces in the front one. */
function frames(k) {
  const { b, W, X, D, xb, zp, HB, HR, z1, zT } = k, zr = zT(S / 2) - HR;
  k.zr = zr;
  for (const [name, y0] of /** @type {[string, number][]} */ ([['Front frame', -D], ['Rear frame', YR - PW]])) {
    const front = y0 === -D, yb = front ? y0 : y0 + PW - 90;
    b.begin(name, front ? 'two posts, double beam and knee braces' : 'like the front frame, without knee braces; with the ledger and the floor beam that are screwed to the house');
    for (const x of [-xb, xb]) {
      b.block({ name: 'Porch post', section: '95x95', ...TREATED, min: [x - PW / 2, y0, 0], max: [x + PW / 2, y0 + PW, zp], remark: 'plane or round the edges; foot free of the ground on a post base' });
      b.hardware({ id: 'postShoe96', pos: [x, y0 + PW / 2, 0], n: [0, 0, -1], as: [1, 0, 0], size: [95, 95, 6], colour: '#555', label: 'post base', explanation: 'cast in the concrete footing, 50 mm above ground' });
    }
    for (const i of [0, 1]) b.block({ name: front ? 'Front beam' : 'Rear beam', section: `45x${HB}`, ...KV, min: [-X, yb + i * S, zp], max: [X, yb + i * S + S, z1], remark: 'on top of the posts' });
    const n = Math.ceil((W - 120) / 400) + 1;
    for (let i = 0; i < n; i++) for (const dz of [32, HB - 32]) b.screw({ pos: [-X + 60 + (i * (W - 120)) / (n - 1), yb + 90, zp + dz], dir: [0, -1, 0], through: S, receive: S, insertion: 35, type: 'structuralScrew5', label: 'both halves of the beam together (from the inside)' });
    for (const x of [-xb, xb]) {
      const s = -Math.sign(x), r = front ? 1 : -1;
      b.angleBracket({ c: [x + (s * PW) / 2, yb + S, zp], nA: [s, 0, 0], nB: [0, 0, -1], explanation: 'post to beam, on the inside; anchor screws 5 × 35' });
      for (const d of [-22, 22]) b.screw({ pos: [x + d, front ? y0 + PW : y0, zp - 50], dir: [0, -r * 0.5, 0.866], through: 58, receive: 90, insertion: 50, type: 'structuralScrew6', label: 'post–beam (at a slant)' });
    }
    if (!front) toHouse(k);
    if (front) for (const s of [-1, 1]) knee(b, { size: '45x95', corner: [s * (xb - PW / 2), y0 + 25, zp], post: [0, 0, -1], beam: [-s, 0, 0], r: 330, n: [0, 1, 0], remark: 'both ends 45°; saw the free edge to a curve if you like',
      fastening: { a: 55, k: 45, spread: pair, post: { receive: PW, insertion: 55, type: 'structuralScrew5', label: 'knee brace–post' }, beam: { receive: HB, insertion: 55, type: 'structuralScrew5', label: 'knee brace–front beam' } } });
    b.end();
  }
}

/**
 * What fixes the porch to the house is made with the rear frame while that lies flat: afterwards the facade is 20 mm behind it. The
 * raised frame is screwed to the studs of the house from the front, through rear beam and ledger and through the floor beam.
 */
function toHouse(k) {
  const { b, X, W, zp, HB, z1 } = k;
  b.block({ name: 'Wall ledger', section: `45x${HB}`, ...KV, min: [-X, YR, zp], max: [X, YR + S, z1], remark: 'fills the space between rear beam and facade; on 20 mm spacers, so the cladding dries' });
  for (const x of [-0.42, -0.14, 0.14, 0.42]) for (const dz of [-25, 25]) b.screw({ pos: [x * W, YR - 90, zp + HB / 2 + dz], dir: [0, 1, 0], through: 90, receive: S, insertion: 35, type: 'structuralScrew6', label: 'rear beam–wall ledger' });
  for (const x of [-0.45, -0.22, 0.22, 0.45]) b.hole({ pos: [x * W, YR - 90, zp + HB / 2], dir: [0, 1, 0], d: 10, L: 90 + S, label: 'wall screw 10 × 240 with washer and 20 mm spacer (in the studs of the house)' });
  floorBeam(k, 'Rear floor beam', YR, -1);
  const zb = k.H - 28 - BH, at = k.xj.slice(1).map((x, i) => (x + k.xj[i]) / 2);          // between the joists
  for (const x of at) b.hole({ pos: [x, YR, zb + BH / 2], dir: [0, 1, 0], d: 10, L: S, label: 'wall screw 10 × 140 with washer and 20 mm spacer (in the studs of the house)' });
  b.article('ledgerScrew240', 4, 'through rear beam and ledger into the studs of the house');
  b.article('ledgerScrew', at.length, 'through the rear floor beam into the studs or the sill of the house');
  b.article('wallSpacer20', 4 + at.length, 'behind ledger and rear floor beam, one at every wall screw');
}

/** Floor beam along the front (d = 1) or the house (d = −1), bolted to the posts. */
function floorBeam(k, name, y0, d) {
  const { b, X, H } = k, zb = H - 28 - BH;
  b.block({ name, section: `45x${BH}`, ...TREATED, min: [-X, y0, zb], max: [X, y0 + S, zb + BH], remark: d > 0 ? 'against the front of the posts: the edge of the floor' : 'behind the posts, 20 mm clear of the facade' });
  for (const x of [-k.xb, k.xb]) for (const [dx, dz] of [[-5, 55], [5, BH - 50]]) b.bolt({ pos: [x + dx, d > 0 ? y0 : YR + S, zb + dz], dir: [0, d, 0], clamp: S + PW, d: 10, label: 'bearer–post' });
}

/** Floor: bearers bolted to the posts, joists between them. */
function floorFrame(k) {
  const { b, D, H, xi, xj } = k, tb = 28, zb = H - tb - BH, zj = H - tb - JH, xe = xi - 3;
  b.begin('Floor frame', 'front bearer bolted to the posts, joists between the bearers');
  floorBeam(k, 'Front floor beam', -D - S, 1);
  for (const x of xj) {
    b.block({ name: 'Joist', section: `45x${JH}`, ...TREATED, min: [x - S / 2, -D, zj], max: [x + S / 2, YR, zj + JH] });
    const s = x > 0 ? -1 : 1;
    for (const [y, d] of [[-D - S, 1], [YR + S, -1]]) {
      for (const [i, dz] of [30, JH / 2, JH - 30].entries()) b.screw({ pos: [x + (i % 2 ? 8 : -8), y, zj + dz], dir: [0, d, 0], through: S, receive: 400, insertion: 75, type: 'structuralScrew6', label: 'bearer–joist' });
      b.angleBracket({ c: [x + (s * S) / 2, d > 0 ? -D : YR, zj + 60], nA: [s, 0, 0], nB: [0, d, 0], explanation: 'joist in the bearer; anchor screws 5 × 35' });
    }
  }
  b.end();
  Object.assign(k, { zb, zj, xe });
}

/** Boards along the house, after the stairs: their screws are driven from behind the front floor beam. */
function floorBoards(k) {
  const { b, D, H, xj, xe } = k, tb = 28;
  b.begin('Floor boards', 'boards along the house, 5 mm apart, 2 deck screws per joist');
  for (const r of distributeBoards(-D - S, -GAP, 120, 5, 60)) {
    const w = r.a1 - r.a0, e = Math.min(30, w / 4);
    b.block({ name: 'Floor board', section: '28x120', groups: ['deckingBoards'], rip: r.rip, ripCuts: r.rip ? 1 : 0, min: [-xe, r.a0, H - tb], max: [xe, r.a1, H], remark: r.rip ? 'at the house' : undefined });
    // the front board and the one at the house lie half on a bearer: two screws in the bearer and two in the joist
    const at = r.a0 < -D - 1 ? [[-12, r.a0 + 22], [12, r.a0 + 22], [0, -D + 18], [0, r.a1 - 16]] : r.a1 > YR + 1 ? [[-12, r.a1 - 22], [12, r.a1 - 22], ...(YR - r.a0 > 50 ? [[0, YR - 18], [0, r.a0 + 16]] : [])] : [[0, r.a0 + e], [0, r.a1 - e]];
    for (const x of xj) for (const [dx, y] of at) b.screw({ pos: [x + dx, y, H], dir: [0, 0, -1], through: tb, receive: JH, insertion: 27, type: 'deckScrew', label: 'floor board–joist' });
  }
  b.end();
}

/** Side beams on front and rear beam, ridge beam on the king posts, and rafters. */
function roofFrame(k) {
  const { b, p, X, D, ta, ca, sa, xb, xo, RH, HR, HSB, zp, HB, z1, zs, zU, zT, zr, ys } = k, xE = X + OV;
  b.begin('Roof frame', 'side beams, king posts, ridge beam and rafters');
  // side beams: top ripped along the roof
  const drop = -S * ta;
  for (const s of [-1, 1]) {
    const x = s > 0 ? xo - S : -xo, up = [0, 0, s > 0 ? drop : -drop], z = s > 0 ? zs - drop : zs, o = [0, 0, 0];
    b.part({ name: 'Side beam', section: `45x${HSB}`, ...KV, poly: [[x, -D, z1], [x, -GAP, z1], [x, -GAP, z], [x, -D, z]], translate: [o, o, up, up], n: [1, 0, 0], as: [0, 1, 0], w: HSB, remark: `top ripped to the roof pitch (${p.pitch}°), high side inwards` });
    for (const y of [-D + S, YR - S]) for (const e of [-12, 12]) b.screw({ pos: [s * xb + e / 2, y + e * 1.6, zU(s * xb + e / 2)], dir: [0, 0, -1], through: zU(s * xb + e / 2) - z1, receive: HB, insertion: 70, type: kskr(zU(s * xb + e / 2) - z1 + 70), label: 'side beam–front and rear beam' });
    for (const y of [-D + S, YR - S]) b.angleBracket({ c: [s * (xo - S), y, z1], nA: [0, 0, 1], nB: [-s, 0, 0], leg: 70, explanation: 'side beam on the beams, against wind lifting the roof' });
  }
  // king posts and ridge beam
  for (const y of [-D, YR - 90 + S]) {
    b.block({ name: 'King post', section: '45x95', ...KV, min: [-PW / 2, y, z1], max: [PW / 2, y + S, zr], remark: 'under the ridge beam' });
    for (const d of [-28, 28]) b.screw({ pos: [d, y + (y === -D ? S : 0), z1 + 42], dir: [0, y === -D ? -0.35 : 0.35, -0.94], through: 45, receive: HB, insertion: 50, type: 'structuralScrew5', label: 'king post–beam (at a slant)' });
    for (const d of [-9, 9]) b.screw({ pos: [d, y + S / 2 + d, zr + HR], dir: [0, 0, -1], through: HR, receive: zr - z1, insertion: 70, type: kskr(HR + 70), label: 'ridge beam–king post' });
  }
  b.block({ name: 'Ridge beam', section: `45x${HR}`, ...KV, min: [-S / 2, -D, zr], max: [S / 2, -GAP, zr + HR] });
  for (const y of ys) for (const s of [-1, 1]) {
    const P = (/** @type {number} */ x, /** @type {number} */ z) => [x, y, z], x0 = (s * S) / 2;
    b.part({ name: 'Roof rafter', section: `45x${RH}`, ...KV, poly: [P(s * xE, zU(xE)), P(x0, zU(x0)), P(x0, zT(x0)), P(s * xE, zT(xE))], n: [0, 1, 0], as: norm([-s * ca, 0, sa]), length: (xE - S / 2) / ca + RH * ta, angleA: p.pitch, angleB: p.pitch, remark: 'both ends plumb' });
    const zc = (zU(x0) + zT(x0)) / 2 - 30 * ta;
    for (const e of [-1, 1]) b.screw({ pos: [-x0, y + S / 2 + e * 11, zc + (s > 0 ? 7 : -7)], dir: [s, 0, 0], through: S, receive: 300, insertion: 65, type: 'structuralScrew6', label: 'ridge beam–rafter' });
    for (const e of [-9, 9]) b.screw({ pos: [s * (xb + e), y + S / 2 + e, zT(xb + e)], dir: [0, 0, -1], through: RH / ca, receive: HSB - 40, insertion: 55, type: kskr(RH / ca + 55), label: 'rafter–side beam (from above)' });
  }
  b.end();
  k.xE = xE;
}

/** Upright boards in the front gable, screwed from the inside to rafters, king post and a rail on the front beam. */
function gable(k) {
  const { b, D, xo, z1, zT, RH, ca } = k, A = axes(b, { o: [0, -D, 0], u: [1, 0, 0], v: [0, 1, 0] });
  b.begin('Gable', 'rail on the front beam, boards cut along the roof');
  for (const s of [-1, 1]) {
    const [a, c] = [PW / 2, xo - S].map((x) => s * x).sort((x, y) => x - y);
    A.block('Gable rail', '45x45', [a, 0, z1], [c, S, z1 + S], KV);
    for (const f of [0.08, 0.5, 0.92]) A.screw([a + f * (c - a), S / 2, z1 + S], [0, 0, -1], { through: S, receive: 145, insertion: 50, type: 'structuralScrew5', label: 'gable rail–front beam' });
  }
  uprightBoards(A, { name: 'Gable board', size: '20x120', u0: -xo, u1: xo, z0: z1 - 25, top: (x) => zT(x) - 2, breaks: [0], under: RH / ca, notInto: 'Front beam' });
  b.end();
}

/** Råspont and shingles with the ridge towards the house, barge rafters at the front, flashing against the facade. */
function roof(k) {
  const { b, p, D, ca, sa, xE, RH, zU, zT, ys } = k, T = translated(b, { rot: 90 }), y0 = -D - OVF, y1 = -4;   // local x = towards the house
  b.begin('Roof', 'tongue-and-groove boarding with underlay and shingles');
  for (const s of [-1, 1]) {
    const P = (/** @type {number} */ x, /** @type {number} */ z) => [x, y0, z];
    b.part({ name: 'Barge rafter', section: `45x${RH}`, ...KV, poly: [P(s * xE, zU(xE)), P(0, zU(0)), P(0, zT(0)), P(s * xE, zT(xE))], n: [0, 1, 0], as: norm([-s * ca, 0, sa]), length: xE / ca + RH * k.ta, angleA: p.pitch, angleB: p.pitch, remark: 'under the ends of the roof boards; paint before mounting' });
  }
  const at = [y0, ...ys];
  const r = gableRoof(T, { pitch: p.pitch, H: xE, zr: zT(0), x0: y0, x1: y1, section: '20x120', part: { name: 'Roof boarding (råspont)', groups: ['panel'], works: true, remark: 'tongue and groove, tongue upwards' }, cover: 'shingles',
    attach: (Q, down, sm, q) => {
      const w = q.a1 - q.a0;
      for (const y of at) for (const e of w >= 70 ? [-w / 4, w / 4] : [0]) if (sm + e > 30 + S / 2 / ca && sm + e < xE / ca - 12) T.screw({ pos: Q(sm + e, y + S / 2, TB), dir: down, through: TB, receive: RH, insertion: 35, type: screwType(55, true), label: 'roof board–rafter' });
    } });
  roofArticles(b, 'shingles', r.m2);
  // flashing up the facade along both slopes
  for (const s of [-1, 1]) {
    const F = (/** @type {number} */ x, /** @type {number} */ dz) => [s * x, -2, zT(x) + 26 / ca + dz];
    b.cladding({ name: 'Wall flashing', poly: [F(0, 0), F(xE, 0), F(xE, 100), F(0, 100)], n: [0, -1, 0], as: norm([s * ca, 0, -sa]), t: 1.5, colour: '#1f2022', kg: 1 });
  }
  b.article('dripFlashing', Math.ceil((2 * xE) / ca / 100) / 10, 'flashing along both slopes at the facade: upstand 100 mm behind the cladding, over the shingles');
  b.end();
  k.zMax = zT(0) + 26 / ca; k.m2 = r.m2;
}

/** Low walls between the posts and the benches. */
function sides(k) {
  const { b, p, X, D, H, xi } = k;
  if (p.sides === 'open') return;
  let bench = p.sides === 'bench';
  if (bench && 2 * (xi - SEAT_V - 18 - TB + PW) < 850) { bench = false; b.adjusted('Benches left out: less than 850 mm would remain between them. Choose a wider porch.'); }
  k.bench = bench;
  const ya = -D + PW, yc = YR - PW, zS = H + SEAT, zT = H + WALL, zlo = H - 190, zm = zS - 28 - 70;
  for (const s of [-1, 1]) {
    const A = axes(b, { o: [s * (X - TB), 0, 0], u: [0, 1, 0], v: [-s, 0, 0] });
    const from = b.parts.length, zs = [H + 60, zm - 50, zm + 120, zT - 165];   // screws into the posts: above the floor, clear of the ends of the rails
    b.begin('Low side wall', 'made flat with its boards, then set between the posts; capping board last');
    for (const u of [ya, yc - S]) {
      A.block('Side stile', '45x45', [u, 0, zlo + 25], [u + S, S, zT - 45], KV);
      const e = u === ya;
      for (const [i, z] of zs.entries()) A.screw([e ? u + S : u, S / 2 + (i > 1 ? 6 : -6), z], [e ? -1 : 1, 0, 0], { through: S, receive: PW, insertion: 50, type: 'structuralScrew5', label: 'side stile–post' });
    }
    for (const [name, z] of /** @type {[string, number][]} */ ([['Lower side rail', H - 28 - 110], ['Middle side rail', zm], ['Upper side rail', zT - 45 - 70]])) {
      A.block(name, '45x70', [ya + S, 0, z], [yc - S, S, z + 70], KV);
      for (const [u, d] of [[ya, 1], [yc, -1]]) for (const dz of [-15, 15]) A.screw([u, S / 2 + dz / 2, z + 35 + dz], [d, 0, 0], { through: S, receive: 400, insertion: 60, type: 'structuralScrew5', label: 'side stile–rail (before the frame goes between the posts)' });
    }
    // the bearers of the bench, while the middle rail can be reached from outside
    const vi = SEAT_V, us = bench ? [ya + S + 40, (ya + yc - S) / 2, yc - S - 85] : [];
    for (const u of us) {
      A.block('Bench bearer', '45x70', [u, S, zm], [u + S, vi, zm + 70], TREATED);
      for (const d of [-14, 14]) A.screw([u + S / 2 + d / 2, 0, zm + 35 + d], [0, 1, 0], { through: S, receive: 280, insertion: 55, type: 'structuralScrew5', label: 'middle side rail–bench bearer (before the boards)' });
    }
    uprightBoards(A, { name: 'Side board', size: '20x120', u0: ya, u1: yc, z0: zlo, top: () => zT - 45, from });
    // capping board, screwed from below through the upper rail
    A.block('Capping board', '45x145', [ya, -TB - 27, zT - 45], [yc, 98, zT], { ...KV, visible: 'upper', remark: 'round the edges; between the posts' });
    const n = Math.max(3, Math.ceil((yc - ya - 200) / 400) + 1);
    for (let i = 0; i < n; i++) for (const d of pair) A.screw([ya + 110 + (i * (yc - ya - 220)) / (n - 1) + d * 1.5, S / 2 + d, zT - 115], [0, 0, 1], { through: 70, receive: 45, insertion: 30, type: 'structuralScrew5', label: 'upper side rail–capping board (from below)' });
    b.end();
    if (!bench) continue;
    // bench: a leg under every bearer, boards along the wall, screwed from below
    b.begin('Bench', 'a leg under every bearer, seat boards screwed from below');
    for (const u of us) {
      A.block('Bench leg', '45x70', [u, vi - 70, H], [u + S, vi, zm], TREATED);
      for (const d of [-14, 14]) A.screw([u + S / 2 + d / 2, vi - 35 + d, zm + 70], [0, 0, -1], { through: 70, receive: 300, insertion: 50, type: 'structuralScrew5', label: 'bench bearer–leg (from above, under the seat)' });
      A.b.angleBracket({ c: A.p(u + S / 2, vi - 70, H), nA: [0, 0, 1], nB: A.d(0, -1, 0), id: 'bracket40', leg: 40, wide: 20, explanation: 'bench leg on the floor, at the back' });
    }
    layer(A, { name: 'Bench seat board', size: '28x120', s: [ya + 2, yc - 2], r: [S + 2, vi + 18], surface: zS - 28, gap: 5, label: 'bench bearer–seat board', outside: true, visible: 'upper', filter: /^Bench bearer$/, extra: { groups: ['deckingBoards'], remark: 'round the edges, sand smooth' } });
    b.end();
  }
  k.free = 2 * xi - (bench ? 2 * (SEAT_V + 18 + TB - PW) : 0);
}

function steps(k) {
  const { b, p, D, H, xi, zb, xj } = k, S1 = stairSizes(H, p.going), W = Math.min(1500, Math.floor((2 * xi) / 10) * 10), yRim = -D - S;
  const { zB } = stairs(axes(b, { o: [-W / 2, yRim - S1.end, 0], u: [0, 1, 0], v: [1, 0, 0] }), S1, { width: W });
  hangStairs(b, { x0: -W / 2 + S, x1: W / 2 - S, yRim, K: { zj: zb, jh: BH }, xj, zB });
  stairMessages(b);
  b.size('side', [0, yRim - S1.end, 0], [0, yRim, 0], 'h', 'lower', 0);
  k.stair = { W, ...S1 };
}

function report(k) {
  const { b, p, W, X, D, H, ca, mu, q, xb, sp, RH, HR, HB, HSB, Pr, zp, z1, zMax, stair } = k, C = { duration: 'medium', consequence: 'high', grade: 'C24' };
  b.bending({ name: 'Rafter (drifted snow)', L: xb / ca, t: RH, w: S, P: 0.625 * q * sp * ca * (xb / ca), ...C });
  b.bending({ name: 'Ridge beam (drifted snow)', L: D - 90, t: HR, w: S, P: 0.625 * q * X * 1.1 * (D - 90), ...C });
  b.bending({ name: 'Front beam (ridge beam in the middle)', L: 2 * xb, t: HB, w: 90, P: Pr, ...C });
  b.bending({ name: 'Side beam (drifted snow)', L: D - 90, t: HSB - S * k.ta, w: S, P: 0.625 * q * (xb / 2 + OV) * (D - 90), ...C });
  b.bending({ name: 'Floor beam (350 kg/m² on the floor)', L: 2 * xb, t: BH, w: S, P: 0.625 * Q_FLOOR * (D / 2) * 2 * xb, ...C, grade: undefined });
  b.bending({ name: 'Joist (350 kg/m² on the floor)', L: D - 65, t: JH, w: S, P: 0.625 * Q_FLOOR * 600 * (D - 65), ...C, grade: undefined });
  b.bending({ name: 'Floor board (foot of 100 kg, over several joists)', L: k.xj[1] - k.xj[0] - S, t: 28, w: 120, P: 800 });
  if (k.bench) b.bending({ name: 'Bench seat (person of 100 kg on two boards)', L: (D - 65 - 2 * PW) / 2, t: 28, w: 120, n: 2, P: 1000 });
  const N = (q * 1e3 * (2 * (X + OV)) * (D + OVF)) / 1e6 / 4 * 1.2 + (Q_FLOOR * 1e3 * W * D) / 4e6 + 1, U = uplift({ qp: WIND_QP.open, cp: CP.canopy, area: ((2 * (X + OV)) * (D + OVF)) / 4e6, g: 0.45 }), { text: foot } = footings(b, 4, { N, U });
  b.infoLine('Snow on the roof', `${(mu * +p.snow).toFixed(1)} kN/m² (shape factor ${mu.toFixed(1)}: drift against the house)`);
  b.infoLine('Footing per post', `${N.toFixed(1)} kN: ${foot}, on firm ground (100 kN/m²); wind under the roof ${U.toFixed(1)} kN up`);
  b.infoLine('Outside dimension (W × D)', `${W} × ${D + S} mm`);
  b.infoLine('Roof size', `${Math.round(2 * k.xE)} × ${D + OVF} mm`);
  b.infoLine('Stairs in front of the floor', `${stair.end} mm deep, ${stair.W} mm wide`);
  b.infoLine('Highest point at the facade', `${Math.round(zMax + 100)} mm above ground, with the flashing: stay below windows and eaves`);
  b.infoLine('Doorway between the posts', `${Math.round(2 * k.xi)} mm wide, ${zp - H} mm high`);
  if (k.free) b.infoLine('Free width on the floor', `${Math.round(k.free)} mm`);
  if (k.free && k.free < 1100) b.message('info', 'Narrow between the benches: check that the front door opens all the way, or choose low walls without benches.');
  b.message('info', 'Own footings below the frost line (Värmland ± 1 m), as deep as those of the house: otherwise frost lifts the porch and the flashing tears. House on a shallow slab: insulate the ground around the footings too.');
  b.message('info', 'Fix ledger and rear floor beam in the load-bearing studs or the sill of the house or in masonry, never only in the cladding, with 20 mm spacers behind them. The flashing goes behind the cladding above the roof. Snow that slides off the roof of the house is not included: fit snow guards (snörasskydd) above the entrance.');
  b.message('info', 'Escape and access: keep the floor at most 20–50 mm below the door sill, let water run away from the house and do not close the ventilation of the foundation. An electrician fits light and doorbell.');
  b.message('info', 'Handrail: not drawn and not in the lists. Fix one you can grip to a front post and a post of its own at the foot of the stairs, 900 mm above the front of the treads.');
  reportPermit(b, { m2: ((2 * k.xE) * (D + OVF)) / 1e6, ridge: zMax, extension: true });
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [-X, -D, 0], [-X, -D, H], 'v', 'left', 0);
  b.size('front', [-X, -D, H], [-X, -D, zp], 'v', 'left', 0);
  b.size('front', [X, -D, 0], [X, -D, zMax], 'v', 'right', 0);
  b.size('side', [0, -D, 0], [0, 0, 0], 'h', 'lower', 0);
  b.size('side', [0, 0, 0], [0, 0, z1], 'v', 'right', 0);
  b.step('Find the studs of the house and take the cladding off where the roof meets the facade. Mark out the four posts, dig to below the frost line and cast the footings, foot and tube in one, with the post bases.');
  b.step('Screw the double beams together. Assemble the front and rear frame flat on the ground (posts, beam, knee braces); on the back of the rear frame come the ledger and, with its bolts, the rear floor beam: later you cannot reach them. Check the diagonals, raise the frames on the post bases and brace them plumb.');
  b.step('Screw the rear frame to the studs of the house from the front, with a 20 mm spacer at every screw: long wall screws through beam and ledger, shorter ones through the floor beam. Bolt the front floor beam to the posts. Fit the joists between the bearers.');
  b.step('Screw the stairs together on level slabs and hang them on the front floor beam, with the screws from behind, between the joists: under the floor boards you cannot reach them. Lay the treads from the bottom upwards, then the floor boards.');
  b.step('Lay the side beams (top ripped to the roof pitch) and the ridge beam. Saw one pair of rafters, try it, and use it as a template for the others.');
  b.step('Screw the gable boards on from the inside, before the roof boarding. Lay the råspont from the eaves up; at the ridge one side runs over the other.');
  b.step('Nail on underlay, drip edges and shingles. Fit the flashing along the facade: behind the cladding, over the shingles. Put the cladding back 50 mm above the roof.');
  if (p.sides !== 'open') b.step('Build the side frames flat' + (k.bench ? ', with the bearers of the bench on the middle rail: behind the boards you cannot reach their screws' : '') + '. Screw the boards on from the back while the frame still lies flat: under the floor you cannot reach the lower rail any more. Set the frames between the posts and screw them on, then the capping board from below.');
  if (k.bench) b.step('Set the legs under the bearers of the bench and screw the seat boards from below.');
  b.step('Prime the end grain and paint everything.');
}
