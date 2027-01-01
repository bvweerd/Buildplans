// Canopy above the front door (skärmtak): lean-to roof of ledger, rafters and front beam, on wooden brackets or two posts.
// Built as one frame on the ground (screwed from behind through the ledger), then lifted against the wall.
import { footings } from '../blocks/footings.js';
import { knee } from '../blocks/brace.js';
import { orderHouseFixings } from './houseParts/fixings.js';
import { bevelledSurface } from '../blocks/basis.js';
import { fits } from '../blocks/beam.js';
import { distributeBoards } from '../blocks/distribute.js';
import { finishParameter, fixMatParameter, number, snowParameter, speciesParameter, WIND_QP } from '../blocks/parameters.js';
import { dripEdge, roofBoarding, roofCovering } from '../blocks/roof.js';
import { rad } from '../core/geo.js';
import { CP, driftShape, uplift } from '../core/loads.js';
import { bendingStrength, shopGrade } from '../core/strength.js';

const T = 45, OV = 30, BOARD = 120, BT = 20;
/** Does a section h × 45 on edge carry q (N/mm) over L, outdoors under snow? */
const carries = (h, L, q) => fits(h, T, L, q, 1.5, { grade: shopGrade(h, T, true), fmd: bendingStrength({ t: h, w: T, duration: 'medium', serviceClass: 3, outdoor: true }) });
const WOOD = {
  spruce: { label: 'Untreated spruce (paint)', groups: ['structural', 'panel'] },
  treated: { label: 'Pressure-treated (tryckimpregnerat)', groups: ['pressureTreated', 'panel'] },
};

export default {
  id: 'doorCanopy', name: 'Canopy above the front door', sv: 'Skärmtak över entré', category: 'Decks, fences & paths', outside: true,
  description: 'Lean-to canopy for the front door, on bolted wooden brackets or on two posts, with råspont and shingles. Calculated for snow that piles up against the house.',
  parameters: [
    number('width', 'Width', 1300, 3000, 1800, { step: 20 }),
    number('depth', 'Depth from the wall', 700, 1500, 1000, { step: 20 }),
    number('clearHeight', 'Clear height under the front beam', 2100, 2600, 2200),
    { id: 'pitch', label: 'Roof pitch', group: 'Dimensions', type: 'number', unit: '°', min: 14, max: 30, step: 1, defaultValue: 20 },
    { id: 'support', label: 'Support', group: 'Layout', type: 'choice', defaultValue: 'brackets', options: [{ value: 'brackets', label: 'brackets on the wall' }, { value: 'posts', label: 'two posts at the front' }] },
    { id: 'roofing', label: 'Roof covering', group: 'Layout', type: 'choice', defaultValue: 'shingles', options: [{ value: 'shingles', label: 'shingles on underlay' }, { value: 'capSheet', label: 'roofing felt (ytpapp)' }] },
    snowParameter(), speciesParameter(WOOD, 'spruce'), fixMatParameter('hotDipGalvanised'), finishParameter('linseedPaint'),
  ],
  groups: (p) => WOOD[p.material].groups,
  build(p, b) {
    const a = rad(p.pitch), C = Math.cos(a), S = Math.sin(a), tan = Math.tan(a), depth = p.depth;
    if (p.support !== 'posts' && depth > 1200) b.adjusted(`Depth ${depth} → 1200 mm: deeper needs posts, the brackets would come down beside your head.`);
    if (p.support !== 'posts') p = { ...p, depth: Math.min(1200, depth) };
    const asked = p.depth;
    let k = calculate(p);
    while (!k.ok && p.depth > 700) k = calculate(p = { ...p, depth: p.depth - 20 });
    if (p.depth < asked) b.adjusted(`Snow and width leave at most ${p.depth} mm of depth for this canopy: depth ${asked} mm is reduced to that.`);
    Object.assign(k, { b, p, C, S, tan });
    frame(k);
    if (p.support === 'posts') posts(k); else brackets(k);
    roof(k); orderHouseFixings(b);
    b.bending({ name: 'Rafter (snow)', L: k.span, t: k.w, w: T, P: 0.625 * k.q * k.s * k.span, duration: 'medium', consequence: 'high' });
    b.bending({ name: 'Front beam (snow)', L: k.field, t: k.HB - (k.plies * T * k.tan) / 2, w: T, n: k.plies, P: 0.625 * k.qb * k.field, duration: 'medium', consequence: 'high' });
    b.infoLine('Snow on the canopy', `${k.snow.toFixed(1)} kN/m² (shape factor ${k.mu.toFixed(1)}: drift against the house)`);
    b.infoLine('Outside dimension (W × D)', `${p.width + 2 * OV} × ${p.depth} mm, highest point at the wall ${Math.round(k.zTop)} mm`);
    texts(k);
  },
};

/** Sections and spacing under the drifted snow; ok: everything carries it. */
function calculate(p) {
  const X = p.width / 2, sk = Number(p.snow), b2 = p.depth / 1000, onPosts = p.support === 'posts';
  // snow that drifts against the house: worst case of EN 1991-1-3 5.3.6 for a house 8 m deep, whatever the height difference
  const mu = driftShape({ b1: 8, b2, h: Math.sqrt((8 + b2) * sk) / 2, sk }), q = (mu * sk + 0.35) * 1e-3, qb = (q * p.depth) / 2;
  // supports: posts at the ends; brackets further in, but with room for the door between them
  const xs = onPosts ? X - 60 : Math.min(X - 80, Math.max(700, 0.3 * p.width)), field = 2 * xs;
  const beam = onPosts ? [] : [[145, 1]];
  const [HB, plies] = [...beam, [145, 2], [195, 2]].find(([h, n]) => carries(h - (n * T * Math.tan(rad(p.pitch))) / 2, field, qb / n)) ?? [195, 0];
  const span = p.depth - OV - T * (1 + (plies || 2)), room = p.width - T;
  // rafters at most 600 apart, closer together where 45 × 120 does not carry the drift
  let n = Math.max(2, Math.ceil(room / 600) + 1);
  while (!carries(120, span, (q * room) / (n - 1)) && n < 10) n++;
  const s = room / (n - 1), ok = plies > 0 && carries(120, span, q * s);
  return { b: null, p, X, C: 1, S: 0, tan: 0, q, qb, mu, snow: mu * sk, xs: Array.from({ length: n }, (_, i) => -X + T / 2 + i * s), s, xSup: xs, field, HB, plies: plies || 2, span, w: carries(95, span, q * s) ? 95 : 120, yb: -(p.depth - OV), zb: p.clearHeight, ok, zTop: 0, zR: null, zL: 0 };
}

/** Ledger, front beam and rafters: one frame, all screws from the outside before it hangs. */
function frame(k) {
  const { b, X, C, tan, yb, zb, w, xs, HB, plies } = k, hv = w / C;
  // underside of the boarding, over the rear top edge of the front beam (its top is ripped to the roof pitch)
  const y1 = yb + plies * T, y2 = -T, zR = (y) => zb + HB + (y - y1) * tan;
  const HL = 145 - T * tan >= hv ? 145 : 195, zL = zR(0) - HL, sec = `45x${w}`, up = [0, 0, T * tan];
  Object.assign(k, { zR, zL });
  b.begin('Roof frame', 'ledger, rafters and front beam; assemble on the ground');
  b.part({ name: 'Ledger', section: `45x${HL}`, poly: [[-X, -T, zL], [X, -T, zL], [X, -T, zR(-T)], [-X, -T, zR(-T)]], translate: [[0, 0, 0], [0, 0, 0], up, up], n: [0, 1, 0], as: [1, 0, 0], w: HL, remark: `top ripped to the roof pitch (${k.p.pitch}°); against the wall, on 20 mm spacers on wooden cladding` });
  for (let i = 0; i < plies; i++) {
    const y0 = yb + i * T, h = zR(y0 + T) - zb;
    b.part({ name: 'Front beam', section: `45x${HB}`, poly: [[-X, y0, zb], [X, y0, zb], [X, y0, zR(y0)], [-X, y0, zR(y0)]], translate: [[0, 0, 0], [0, 0, 0], up, up], n: [0, 1, 0], as: [1, 0, 0], w: h, rip: h < HB - 0.5 ? h : undefined, ripCuts: 1, remark: `top ripped to the roof pitch (${k.p.pitch}°)${plies > 1 && i ? '; inner half: the rafters are screwed to this one first' : ''}` });
  }
  const yi = y1 - T;
  for (const x of xs) {
    b.part({ name: 'Rafter', section: sec, poly: [[x - T / 2, y1, zR(y1) - hv], [x - T / 2, y2, zR(y2) - hv], [x - T / 2, y2, zR(y2)], [x - T / 2, y1, zR(y1)]], n: [1, 0, 0], as: [0, 1, tan], angleA: k.p.pitch, angleB: k.p.pitch, remark: 'both ends plumb' });
    // the screws are level, the rafter slopes: 75 mm further on it still has to be there
    const lift = 75 * tan, lo = Math.max(zb, zR(y1) - hv + lift), zf = (lo + zb + HB) / 2, ef = Math.min(24, (zb + HB - lo) / 2 - 8);
    const wl = zR(y2) - hv, zw = (wl + zR(y2) - lift) / 2, ew = Math.min(24, (hv - lift) / 2 - 8), side = x > 0 ? -1 : 1;
    for (const i of [-1, 0, 1]) {
      b.screw({ pos: [x + i * 9, yi, zf + i * ef], dir: [0, 1, 0], through: T, receive: 400, insertion: 75, type: 'structuralScrew6', label: 'front beam–rafter' });
      b.screw({ pos: [x + i * 9, 0, zw + i * ew], dir: [0, -1, 0], through: T, receive: 400, insertion: 75, type: 'structuralScrew6', label: 'ledger–rafter (from behind)' });
    }
    // snow load: the brackets in the corner carry the shear, not the screws in the end grain
    for (const [y, n, z] of /** @type {[number, number, number][]} */ ([[y1, 1, zf], [y2, -1, zw]])) b.angleBracket({ c: [x + (side * T) / 2, y, z], nA: [side, 0, 0], nB: [0, n, 0], explanation: 'rafter in ledger and front beam, on the inside; anchor screws 5 × 35' });
  }
  if (plies > 1) for (let i = 0, n = Math.ceil((2 * X - 120) / 400) + 1; i < n; i++) for (const z of [35, zR(yb) - zb - 30]) b.screw({ pos: [-X + 60 + (i * (2 * X - 120)) / (n - 1), yb, zb + z], dir: [0, 1, 0], through: T, receive: T, insertion: 35, type: 'structuralScrew5', label: 'front beam: both halves together' });
  b.end();
  // wall screws through the ledger, between the rafters
  const s = xs[1] - xs[0];
  for (let i = 0; i + 1 < xs.length; i++) for (const [f, z] of /** @type {[number, number][]} */ (s > 350 ? [[0.3, 45], [0.7, 105]] : [[0.5, 45]])) b.hole({ pos: [xs[i] + f * s, -T, zL + z], dir: [0, 1, 0], d: 10, L: T, label: 'wall screw 10 × 140 with washer (in the studs of the house)' });
}

/** Råspont, covering, drip edges and the flashing against the wall. */
function roof(k) {
  const { b, p, X, C, S, zR, xs, w } = k, zW = zR(0), end = p.depth / C;
  const Q = bevelledSurface([0, 0, zW], [0, -C, -S], [0, -S, C]);
  const xa = -X - OV, xc = X + OV, y1 = k.yb + k.plies * T;
  // the board screws lean with the roof: start and point in the same timber (front beam, rafters or ledger)
  const lean = (BT + 35) * S, timber = [[k.yb, y1], [y1, -T], [-T, 0]];
  b.begin('Roof', 'råspont, covering and drip edges');
  // from the front edge upwards: a whole board at the edge, the last ones ripped at the wall
  const rows = distributeBoards(0, end, BOARD, 0, 90).map((q) => ({ a0: end - q.a1, a1: end - q.a0, rip: q.rip }));
  roofBoarding(b, Q, { rows, x0: xa, x1: xc, n: [0, -S, C], part: { name: 'Roof board (råspont)', section: '20x120', groups: ['panel'] }, attach: (_, q) => {
    const room = q.a1 - q.a0 - 36, all = Array.from({ length: 16 }, (_, i) => q.a0 + 18 + (i * room) / 15);
    const inTimber = timber.map(([y0, yEnd]) => all.filter((s) => -s * C + BT * S >= y0 + 7 && -s * C + lean <= yEnd - 5)), rafter = inTimber[1].length;
    for (const [i, at] of inTimber.entries()) {
      // beam and ledger only where the board does not lie on the rafters
      if (!at.length || (i !== 1 && rafter && room - (at.at(-1) - at[0]) > 20 && at.length < 5)) continue;
      for (const x of xs) {
        const dx = i === 1 ? 0 : x > 0 ? -28 : 28;                             // beside the screws in the rafter ends
        const pair = at.at(-1) - at[0] >= 30 ? [[at[0], 0], [at.at(-1), 0]] : [[at[0], -12], [at[0], 12]];
        for (const [s, d] of pair) b.screw({ pos: Q(s, x + dx + d, BT), dir: [0, S, -C], through: BT, receive: 95, insertion: 35, type: 'deckScrew', label: 'roof board–rafter' });
      }
    }
  } });
  const m2 = ((xc - xa) * end) / 1e6;
  roofCovering(b, Q, { kind: p.roofing, s0: 0, s1: end, x0: xa, x1: xc, h: BT, n: [0, -S, C], m2, articles: true });
  dripEdge(b, Q, { s0: 0, s1: end, x0: xa, x1: xc, hTop: BT + 6, dir: [0, -C, -S] });
  b.cladding({ name: 'Wall flashing', poly: [Q(0, xa, BT + 6), Q(0, xc, BT + 6), Q(100, xc, BT + 6), Q(100, xa, BT + 6)], n: [0, -S, C], as: [1, 0, 0], t: 1.5, colour: '#1f2022', kg: 1 });
  b.article('dripFlashing', Math.ceil((xc - xa) / 100) / 10, 'flashing against the wall, upstand behind the cladding');
  b.end();
  k.zTop = Q(0, 0, BT + 8)[2];
}

/**
 * Brackets: wall post 70 × 70, two arms 45 × 95 beside it and a 45° brace between them. The front beam stands on the upper end of
 * the brace, a block on the wall post carries its lower end: the load goes through wood on wood, the bolts only hold it together.
 */
function brackets(k) {
  const { b, yb, zb, zL, plies } = k, PP = 70, zP = Math.min(zL, Math.floor(k.zR(-PP) - k.w / k.C) - 2), r = -yb - PP, h45 = PP * Math.SQRT2, zF = zb - r - 175;
  for (const x of [-k.xSup, k.xSup]) {
    b.begin('Bracket', 'wall post, two arms and a knee brace; carriage bolts M10');
    b.block({ name: 'Wall post', section: '70x70', min: [x - 35, -PP, zF], max: [x + 35, 0, zP] });
    for (const s of [-1, 1]) b.block({ name: 'Bracket arm', section: '45x95', min: [s > 0 ? x + 35 : x - 80, yb, zb - 95], max: [s > 0 ? x + 80 : x - 35, 0, zb], chamfer: { direction: [0, -1, -1], size: 24 }, remark: 'front end bevelled' });
    knee(b, { name: 'Bracket brace', size: '70x70', corner: [x - 35, -PP, zb], post: [0, 0, -1], beam: [0, -1, 0], r, n: [1, 0, 0], remark: 'both ends 45°; the front beam stands on the upper end' });
    b.block({ name: 'Brace block', section: '45x70', min: [x - 35, -PP - 45, zF], max: [x + 35, -PP, zb - r], chamfer: { direction: [0, -1, -1], size: 35 }, remark: 'carries the lower end of the brace: press it up against it' });
    for (const [i, z] of [30, 65, 100, 135].entries()) b.screw({ pos: [x + (i % 2 ? 14 : -14), -PP - 45, zb - r - z + 5], dir: [0, 1, 0], through: 45, receive: PP, insertion: 55, type: 'structuralScrew6', label: 'brace block–wall post' });
    for (const z of [zb - 28, zb - 68]) b.bolt({ pos: [x - 80, -43, z], dir: [1, 0, 0], clamp: 160, d: 10, label: 'arm–wall post–arm' });
    b.bolt({ pos: [x - 80, -PP - (r - h45 / 2 - 47.5), zb - 47.5], dir: [1, 0, 0], clamp: 160, d: 10, label: 'arm–brace–arm' });
    for (const d of [-15, 15]) b.screw({ pos: [x + d, -PP - 45, zb - r + 60], dir: [0, 1, 0], through: 45, receive: PP, insertion: 45, type: 'structuralScrew5', label: 'bracket brace–wall post' });
    b.end();
    for (const s of [-1, 1]) b.screw({ pos: [x + s * 57.5, yb + (plies - 1) * T + 31, zb - 95], dir: [0, 0, 1], through: 95, receive: k.HB, insertion: 45, type: 'structuralScrew6', label: 'arm–front beam (from below)' });
    for (const z of [zF + 45, zb - r / 2 - 60, zb - 140, zP - 40]) b.hole({ pos: [x, -PP, z], dir: [0, 1, 0], d: 11, L: PP, label: 'wall screw 10 × 160 with washer (in the studs of the house)' });
  }
}

/** Two posts under the double front beam, an angle bracket on both sides against lifting by the wind. */
function posts(k) {
  const { b, p, yb, zb } = k, yc = yb + T;
  for (const x of [-k.xSup, k.xSup]) {
    b.block({ name: 'Post', section: '95x95', min: [x - 47.5, yc - 47.5, 0], max: [x + 47.5, yc + 47.5, zb], remark: 'straight under the front beam' });
    // the outer side of the post is flush with the end of the beam: one bracket on the inside, one at the rear
    b.angleBracket({ c: [x - Math.sign(x) * 47.5, yc, zb], nA: [-Math.sign(x), 0, 0], nB: [0, 0, -1], explanation: 'post to front beam; anchor screws 5 × 35' });
    b.screw({ pos: [x, yc - 47.5, zb - 45], dir: [0, 0.5, 0.866], through: 52, receive: 145, insertion: 60, type: 'structuralScrew6', label: 'post–front beam (at a slant)' });
    b.hardware({ id: 'postShoe96', pos: [x, yc, 0], n: [0, 0, -1], as: [1, 0, 0], size: [95, 95, 6], colour: '#555', label: 'post base', explanation: 'cast in the concrete footing, 50 mm above ground' });
  }
  const area = ((2 * (k.X + OV)) * (p.depth + OV)) / 4e6, foot = footings(b, 2, { N: k.q * 1e3 * area + 0.5, U: uplift({ qp: WIND_QP.garden, cp: CP.canopy, area, g: 0.35 }) });
  b.infoLine('Footing per post', `${foot.text} (bearing capacity of the ground 100 kN/m²)`);
}

function texts({ b, p, X, yb, zb, xSup }) {
  const br = p.support !== 'posts';
  if (br) b.infoLine('Clear width between the brackets', `${Math.round(2 * xSup - 160)} mm`);
  if (br && 2 * xSup - 160 < 1100) b.message('info', 'Check that the door with its frame and architrave fits between the brackets; otherwise choose a wider canopy.');
  b.message('info', 'Fix ledger and brackets in the load-bearing studs of the house or in masonry, never only in the cladding; the holes can move sideways to meet the studs. Snow sliding off the roof of the house is not included: fit snow guards (snörasskydd) above the entrance.');
  b.message('info', 'Permit in Sweden: a canopy (skärmtak) on the house counts as an extension (tillbyggnad): together with earlier extensions up to 30 m² without a building permit (bygglov). Closer than 4.5 m to the boundary only with the neighbours\' written consent. Ask your municipality.', 'permit.info');
  b.size('front', [-X, 0, zb], [X, 0, zb], 'h', 'lower', 0);
  b.size('side', [0, -p.depth, zb], [0, 0, zb], 'h', 'lower', 0);
  if (!br) b.size('front', [-X, yb, 0], [-X, yb, zb], 'v', 'left', 0);
  b.step('Assemble the roof frame on the ground: rafters between ledger and front beam, three screws per end and an angle bracket on the inside; check the diagonals.');
  if (br) {
    b.step('Bolt the brackets together: arms on both sides of wall post and brace, the brace block tight under the brace. Screw them plumb and level to the wall (find the studs first).');
    b.step('Lay the frame on the arms, screw the ledger to the wall and the front beam from below through the arms.');
  } else b.step('Set the posts on their footings and prop them. Lift the frame onto the posts, screw the ledger to the wall and fix the front beam to the posts.');
  b.step('Screw the råspont from the front edge upwards, a full board at the front, and rip the last one at the wall.');
  b.step('Nail the drip edges, lay the roof covering and fit the flashing at the wall: its upstand goes behind the cladding.');
}
