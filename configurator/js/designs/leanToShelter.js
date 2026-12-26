// Open lean-to shelter (vindskydd): high open front, roof falling to a low back wall, closed sides and a raised floor that is a
// bench at the front and a bed behind it. Posts on post bases, double beams on top of the posts, rafters on sawn wedges.
import { axes, bevelledSurface } from '../blocks/basis.js';
import { fits, maxField } from '../blocks/beam.js';
import { brace, knee } from '../blocks/brace.js';
import { distributeBoards, equalBoards } from '../blocks/distribute.js';
import { finishParameter, fixMatParameter, number, snowParameter, speciesParameter, WIND_QP, windParameter, WOOD_OUTSIDE_PANEL } from '../blocks/parameters.js';
import { reportPermit } from '../blocks/permit.js';
import { dripEdge, roofBoarding, roofCovering } from '../blocks/roof.js';
import { norm, rad } from '../core/geo.js';
import { ballast, CP, footingSide, snowShape, uplift } from '../core/loads.js';
import { bendingStrength, shopGrade } from '../core/strength.js';

const PW = 95, T = 45, BEAM = 90, CLAD = 22, LATH = 28, FRONT = 350, SIDE = 110, BT = 20, FLOOR = 450, LOW = 100, SEAT = 28;
/** Strength of a plank 45 mm thick and h high from the shop, outdoors under snow. */
const snowOn = (h) => ({ grade: shopGrade(h, T, true), fmd: bendingStrength({ t: h, w: T, duration: 'medium', serviceClass: 3, outdoor: true }) });
const spread = (a, c, max) => { const n = Math.max(1, Math.ceil((c - a) / max - 1e-6)); return Array.from({ length: n + 1 }, (_, i) => a + (i * (c - a)) / n); };

/** All sizes shared by the functions below; null when the back becomes too low. */
function measure(p) {
  const X = p.length / 2, D = p.depth, a = rad(p.pitch), tan = Math.tan(a), cos = Math.cos(a), hF = p.height, snow = Number(p.snow);
  const g = 0.35, q = (snowShape(p.pitch) * snow + g / cos) * 1e-3;                 // N/mm² on plan
  // rafters: 45 × 120 … 195, at most 600 mm apart
  const s = (2 * X - T) / Math.ceil((2 * X - T) / 600), hR = [120, 145, 170, 195].find((h) => fits(h, T, D - BEAM, q * s, 1.5, snowOn(h))) ?? 0;
  // front beam: two planks on edge, with a post in the middle when the span asks for it
  const load = q * (D / 2 + FRONT + 50);
  let fields = 1, hB = 0;
  for (; fields <= 2 && !hB; fields++) hB = [145, 170, 195].find((h) => fits(h, BEAM, (2 * X - PW) / fields, load, 1.5, snowOn(h))) ?? 0;
  fields--;
  const zF = hF + hB, zU = (/** @type {number} */ y) => zF + (BEAM - y) * tan, hB2 = 145, zR = zU(D);
  const xf = spread(-X + PW / 2, X - PW / 2, (2 * X - PW) / fields + 1), xr = spread(-X + PW / 2, X - PW / 2, 1600);
  const ok = hR > 0 && hB > 0 && zR - hB2 > FLOOR + 450;
  return { X, D, tan, cos, sin: Math.sin(a), hF, hR, hv: hR / cos, hB, hB2, zF, zU, zR, q, s, load, fields, xf, xr, ok };
}

/** Posts on post bases, double beams on top and knee braces in the front corners. */
function frame(c) {
  const { b, X, D, hF, hB, hB2, zF, zR, xf, xr } = c;
  const base = (x, y) => b.hardware({ id: 'postShoe96', pos: [x, y, 0], n: [0, 0, -1], as: [1, 0, 0], size: [95, 95, 6], colour: '#555', label: 'post base', explanation: 'cast in the concrete footing, 50 mm above ground' });
  b.begin('Front frame', 'posts with a double beam on top and two knee braces');
  const beam = (name, y0, h, top, posts, H) => {
    for (const y of [y0, y0 + T]) b.block({ name, section: `45x${h}`, min: [-X, y, top - h], max: [X, y + T, top], remark: 'two planks screwed together, crown upwards' });
    for (const x of spread(-X + 90, X - 90, 420)) for (const [i, z] of [35, h - 35].entries()) b.screw({ pos: [x + (i ? 25 : -25), y0, top - z], dir: [0, 1, 0], through: T, receive: T, insertion: 35, type: 'structuralScrew5', label: 'beam planks together' });
    const y = y0 === 0 ? 0 : D - PW;
    for (const x of posts) {
      const middle = Math.abs(x) < X - PW;
      b.block({ name: y0 === 0 ? (middle ? 'Middle front post' : 'Front post') : middle ? 'Middle rear post' : 'Rear post', section: '95x95', min: [x - PW / 2, y, 0], max: [x + PW / 2, y + PW, H] });
      base(x, y + PW / 2);
      // a post in the middle has no knee brace or rail beside its top: two screws at an angle as well
      if (middle) for (const s of [-1, 1]) b.screw({ pos: [x + (s * PW) / 2, y0 === 0 ? 68 : D - 68, H - 45], dir: [-s * 0.42, 0, 1], through: 49, receive: h, insertion: 57, type: 'structuralScrew5', label: 'post–beam (at an angle)' });
      for (const s of [-1, 1]) if (Math.abs(x + s * 60) < X) b.angleBracket({ c: [x + s * PW / 2, y0 === 0 ? 22 : D - 25, H], nA: [s, 0, 0], nB: [0, 0, -1], explanation: 'post to beam; anchor screws 5 × 35' });
    }
  };
  beam('Front beam', 0, hB, zF, xf, hF);
  for (const s of [-1, 1]) knee(b, {
    name: 'Knee brace', size: '45x95', corner: [s * (X - PW), 47, hF], post: [0, 0, -1], beam: [-s, 0, 0], r: 480, n: [0, 1, 0],
    fastening: { a: 55, k: 45, spread: [-10, 8], post: { receive: 90, insertion: 55, type: 'structuralScrew5', label: 'knee brace–post' }, beam: { receive: 140, insertion: 55, type: 'structuralScrew5', label: 'knee brace–beam' } },
  });
  b.end();
  b.begin('Back frame', 'low posts with a double beam on top');
  beam('Rear beam', D - BEAM, hB2, zR, xr, zR - hB2);
  b.end();
}

/** Rails, studs and braces of the walls, flush with the outside of the posts. */
function wallFrame(c) {
  const { b, p, X, D, zU, zR, hB2, xr } = c, ya = p.floor ? PW + T : PW, yb = D - ya, ym = D / 2, zm = [Math.round(FLOOR + 380), Math.round(FLOOR + 280)];
  const end = (pos, dir, through, label) => b.screw({ pair: true, pos, dir, through, receive: 400, insertion: 65, type: 'structuralScrew6', label });
  for (const s of [-1, 1]) {
    const A = axes(b, { o: [s * X, 0, 0], u: [0, 1, 0], v: [-s, 0, 0] });
    b.begin('Side wall frame', 'rails, stud and braces between the posts, flush with their outside');
    A.block('Bottom wall rail', '45x95', [ya, 0, LOW], [yb, T, LOW + 95]);
    if (p.floor) { end(A.p(PW, T / 2, LOW + 47), A.d(1, 0, 0), T, 'floor bearer–wall rail'); end(A.p(D - PW, T / 2, LOW + 47), A.d(-1, 0, 0), T, 'floor bearer–wall rail'); }
    else { end(A.p(0, T / 2, LOW + 47), A.d(1, 0, 0), PW, 'post–wall rail'); end(A.p(D, T / 2, LOW + 47), A.d(-1, 0, 0), PW, 'post–wall rail'); }
    const u0 = ym - T / 2, u1 = ym + T / 2;
    A.part('Wall stud', '45x95', [[u0, 0, LOW + 95], [u1, 0, LOW + 95], [u1, 0, zU(u1)], [u0, 0, zU(u0)]], [0, 1, 0], [0, 0, 1], { section: '45x45', angleB: p.pitch, remark: 'top sawn to the roof pitch, against the rafter' });
    b.screw({ pos: A.p(ym, T / 2, LOW), dir: [0, 0, 1], through: 95, receive: 400, insertion: 75, type: 'structuralScrew6', label: 'wall rail–stud (from below)' });
    b.screw({ pos: A.p(ym - 12, 0, LOW + 95 + 45), dir: A.d(0.1, 0.35, -1), through: 50, receive: 90, insertion: 45, type: 'structuralScrew5', label: 'stud–wall rail (at an angle)' });
    for (const d of [-1, 1]) b.screw({ pos: A.p(ym + (d * T) / 2, T / 2, zU(ym) - 45), dir: A.d(-d * 0.4, 0, 1), through: 48, receive: 90, insertion: 50, type: 'structuralScrew5', label: 'stud–rafter (at an angle)' });
    // middle rails at two heights, so both can be screwed straight through the stud
    for (const [i, a, e] of /** @type {[number, number, number][]} */ ([[0, PW, u0], [1, u1, D - PW]])) {
      A.block('Middle wall rail', '45x70', [a, 0, zm[i]], [e, T, zm[i] + 70]);
      end(i ? A.p(D, T / 2, zm[i] + 35) : A.p(0, T / 2, zm[i] + 35), A.d(i ? -1 : 1, 0, 0), PW, 'post–wall rail');
      end(i ? A.p(u0, T / 2, zm[i] + 35) : A.p(u1, T / 2, zm[i] + 35), A.d(i ? 1 : -1, 0, 0), T, 'stud–wall rail');
    }
    c.braces[s] = [
      { ...brace(A, { name: 'Wall brace', size: '45x95', u0: ya, v0: LOW + 95, u1: u0, v1: zm[0] }), a: ya, e: u0 },
      { ...brace(A, { name: 'Wall brace', size: '45x95', u0: yb, v0: LOW + 95, u1: u1, v1: zm[1] }), a: u1, e: yb },
    ];
    b.end();
  }
  const R = axes(b, { o: [0, D, 0], u: [1, 0, 0], v: [0, -1, 0] }), low = zR - hB2;
  b.begin('Back wall frame', 'bottom rails and two braces between the rear posts, flush with their outside');
  xr.slice(1).forEach((x1, i) => {
    const a = xr[i] + PW / 2, e = x1 - PW / 2, z = LOW + (i % 2 ? 0 : 0);
    R.block('Bottom wall rail', '45x95', [a, 0, z], [e, T, z + 95]);
    // against an outside post straight through it, against a middle post at an angle
    for (const [u, d, outer] of /** @type {[number, number, boolean][]} */ ([[a, 1, i === 0], [e, -1, i === xr.length - 2]])) {
      if (outer) end(R.p(u - d * PW, T / 2, z + 47), R.d(d, 0, 0), PW, 'post–wall rail');
      else for (const h of [28, 66]) b.screw({ pos: R.p(u + d * 45, T, z + h), dir: R.d(-d, -0.25, 0), through: 47, receive: PW, insertion: 60, type: 'structuralScrew5', label: 'wall rail–post (at an angle)' });
    }
    if (i === 0) c.braces.rear.push({ ...brace(R, { name: 'Wall brace', size: '45x95', u0: a, v0: z + 95, u1: e, v1: low }), a, e });
    else if (i === xr.length - 2) c.braces.rear.push({ ...brace(R, { name: 'Wall brace', size: '45x95', u0: e, v0: z + 95, u1: a, v1: low }), a, e });
  });
  b.end();
}

/** Bearers against the posts, joists on top, boards and the front board of the seat. */
function floorDeck(c) {
  const { b, X, D, xf, xr } = c, zj = FLOOR - SEAT - 145, zb = zj - 145, live = 3.85e-3, span = D - 2 * PW, field = [500, 400, 300].find((s) => fits(145, T, span, live * s, 1.5, { grade: 'C24', fmd: bendingStrength({ t: 145, w: T, duration: 'short', serviceClass: 3, outdoor: true }) })) ?? 300, x0 = -X + T + 3, x1 = -x0;
  const jx = spread(-X + PW + 24, X - PW - 24, field).map((x) => { const q = xr.find((v) => Math.abs(v - x) < 74); return q === undefined ? x : q + (x < q ? -74 : 74); });
  b.begin('Floor', 'bearers bolted to the posts, joists on top, boards across them');
  const reach = maxLeg((D / 2 + 20) * live);
  for (const [y, d, posts, name] of /** @type {[number, number, number[], string][]} */ ([[PW, 1, xf, 'Front floor bearer'], [D - PW - T, -1, xr, 'Rear floor bearer']])) {
    b.block({ name, section: '45x145', min: [-X, y, zb], max: [X, y + T, zb + 145] });
    for (const x of posts) for (const [i, z] of [45, 100].entries()) b.bolt({ pos: [x - Math.sign(Math.round(x)) * (i ? 14 : 4), d > 0 ? 0 : D, zb + z], dir: [0, d, 0], clamp: PW + T, d: 10, label: 'post–floor bearer' });
    posts.slice(1).forEach((x, i) => {
      for (const v of spread(posts[i], x, reach).slice(1, -1)) {
        const yc = d > 0 ? y : y + T - PW;
        b.block({ name: 'Bearer leg', section: '95x95', min: [v - PW / 2, yc, 0], max: [v + PW / 2, yc + PW, zb] });
        b.hardware({ id: 'postShoe96', pos: [v, yc + PW / 2, 0], n: [0, 0, -1], as: [1, 0, 0], size: [95, 95, 6], colour: '#555', label: 'post base', explanation: 'cast in the concrete footing, 50 mm above ground' });
        b.angleBracket({ c: [v, d > 0 ? y + T : y, zb], nA: [0, 0, -1], nB: [0, d, 0], explanation: 'bearer on its leg; anchor screws 5 × 35' });
        for (const q of [-25, 25]) b.screw({ pos: [v + q, d > 0 ? y : y + T, zb + 40], dir: [0, d * 0.42, -1], through: 43, receive: 200, insertion: 57, type: 'structuralScrew5', label: 'bearer–leg (at an angle)' });
        c.legs++;
      }
    });
  }
  const ye = D - T - 3;
  for (const x of jx) {
    b.block({ name: 'Floor joist', section: '45x145', min: [x - T / 2, PW, zj], max: [x + T / 2, ye, zj + 145] });
    for (const y of [PW + T / 2, D - PW - T / 2]) for (const s of [-1, 1]) b.screw({ pos: [x + (s * T) / 2, y + s * 8, zj + 40], dir: [-s * 0.4, 0, -1], through: 43, receive: 140, insertion: 57, type: 'structuralScrew5', label: 'joist–bearer (at an angle)' });
  }
  const boardOn = (name, section, y0, y1, a, e, rip) => {
    b.block({ name, section, min: [a, y0, FLOOR - SEAT], max: [e, y1, FLOOR], rip, ripCuts: rip ? 1 : 0, visible: false });
    for (const x of jx) if (x > a + 12 && x < e - 12) for (const f of y1 - y0 > 60 ? [0.25, 0.75] : [0.35, 0.65]) b.screw({ pos: [x + (f < 0.5 ? -8 : 8), y0 + f * (y1 - y0), FLOOR], dir: [0, 0, -1], through: SEAT, receive: 145, insertion: 42, type: 'structuralScrew5', label: 'floor board–joist' });
  };
  for (const r of distributeBoards(PW, D - PW - 2, 120, 5, 50)) boardOn('Floor board', '28x120', r.a0, r.a1, x0, x1, r.rip);
  xr.slice(1).forEach((x, i) => boardOn('Floor board between the rear posts', '28x70', D - PW + 3, ye, xr[i] + PW / 2 + 3, x - PW / 2 - 3, ye - (D - PW + 3)));
  xf.slice(1).forEach((x, i) => {
    const a = xf[i] + PW / 2, e = x - PW / 2;
    b.block({ name: 'Seat front board', section: '28x145', min: [a, PW - SEAT, FLOOR - 145], max: [e, PW, FLOOR], remark: 'front of the bench; round the top edge' });
    for (const j of jx) if (j > a + 14 && j < e - 14) for (const z of [45, 85]) b.screw({ pos: [j + (z - 65) / 5, PW - SEAT, FLOOR - SEAT - z], dir: [0, 1, 0], through: SEAT, receive: 300, insertion: 60, type: 'structuralScrew5', label: 'seat front board–joist' });
  });
  b.end();
  b.bending({ name: 'Floor joist (350 kg/m² on the floor)', L: D - 2 * PW, t: 145, w: T, P: 0.625 * live * field * (D - 2 * PW), consequence: 'low' });
}
/** Largest distance between two supports of a floor bearer under q (N/mm). */
const maxLeg = (q) => Math.min(1500, maxField(145, T, q));

/** Wedges, rafters and closing boards between them above the rear beam. */
function rafters(c) {
  const { b, p, X, D, tan, cos, hR, hv, zU, zF, zR, s } = c, y0 = -FRONT, y1 = D + CLAD + LATH + 40, n = Math.round((2 * X - T) / s);
  c.rx = Array.from({ length: n + 1 }, (_, i) => -X + T / 2 + i * s); c.y0 = y0; c.y1 = y1;
  const size = BEAM * tan <= 45 ? '45x45' : '45x70';
  b.begin('Rafters', 'each on two sawn wedges, square on the beams');
  for (const [i, x] of c.rx.entries()) {
    const P = (y, z) => [x - T / 2, y, z];
    b.part({ name: 'Rafter', section: `45x${hR}`, poly: [P(y0, zU(y0)), P(y1, zU(y1)), P(y1, zU(y1) + hv), P(y0, zU(y0) + hv)], n: [1, 0, 0], as: norm([0, 1, -tan]), length: (y1 - y0) / cos + hR * tan, angleA: p.pitch, angleB: p.pitch, remark: 'both ends vertical' });
    for (const [ya, z] of [[0, zF], [D - BEAM, zR]]) {
      b.part({ name: 'Rafter wedge', section: size, poly: [P(ya, z), P(ya + BEAM, z), P(ya, z + BEAM * tan)], n: [1, 0, 0], as: [0, 1, 0], length: BEAM, w: BEAM * tan, rip: BEAM * tan, ripCuts: 1, angleB: 90 - p.pitch, remark: 'sawn to the roof pitch from one long piece' });
      const side = i === 0 ? 1 : i === n ? -1 : i % 2 ? 1 : -1, ym = ya + 38, h = zU(ym) - z;
      b.angleBracket({ c: [x + (side * T) / 2, ya + 45, z], nA: [side, 0, 0], nB: [0, 0, 1], explanation: 'rafter to beam against uplift, over the wedge; anchor screws 5 × 35' });
      for (const dy of [-22, 22]) { const hh = zU(ym + dy) - z; b.screw({ pos: [x - (side * T) / 2, ym + dy, z + hh + 25], dir: [side * 0.42, 0, -1], through: Math.hypot(0.42, 1) * (hh + 25), receive: 100, insertion: 45, type: hh + 25 > 60 ? 'structuralScrew6' : 'structuralScrew5', label: 'rafter through the wedge into the beam (at an angle)' }); }
      void h;
    }
  }
  c.rx.slice(1).forEach((x, i) => {
    const a = c.rx[i] + T / 2, e = x - T / 2;
    b.block({ name: 'Closing board above the rear beam', section: `45x${hR}`, min: [a, D - T, zR], max: [e, D, zR + hR], remark: 'keeps rain and birds out; the gap above it airs the roof' });
    for (const v of [a + 60, e - 60]) b.screw({ pos: [v, D - T, zR + 45], dir: [0, 0.42, -1], through: 49, receive: 140, insertion: 50, type: 'structuralScrew5', label: 'closing board–rear beam (at an angle)' });
  });
  b.end();
}

function roof(c) {
  const { b, p, X, D, tan, cos, sin, hv, zU, rx, y0, y1 } = c, dir = [0, cos, -sin], nrm = [0, sin, cos];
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
  void tan; void p;
}

/** Upright boards with cover laths on the outside of the sides (up to the roof boarding) and the back. */
function cladding(c) {
  const { b, p, X, D, zU, hv, zR, hB2, xr } = c, W = 145, ym = D / 2;
  const wall = (A, { u0, u1, top, lines, braces, name, laths, slope }) => {
    const boards = equalBoards(u0, u1, W, 8);
    b.begin(name, 'upright boards, 8 mm apart');
    for (const [a, e] of boards) {
      A.part('Wall board', '22x145', [[a, -CLAD, LOW - 20], [e, -CLAD, LOW - 20], [e, -CLAD, top(e)], [a, -CLAD, top(a)]], [0, 1, 0], [0, 0, 1], { rip: e - a < W - 0.01 ? e - a : undefined, ripCuts: 1, length: top(a) - LOW + 20, angleB: slope, remark: 'heart side out' });
      for (const line of lines) for (const f of [0.2, 0.8]) {
        const u = a + f * (e - a), z = line(u);
        if (z != null) b.screw({ pos: A.p(u, -CLAD, z), dir: A.d(0, 1, 0), through: CLAD, receive: T, insertion: 33, type: 'deckScrew', label: 'wall board–frame' });
      }
      for (const g of braces) { const u = (a + e) / 2; if (u > g.a + 70 && u < g.e - 70) for (const d of [-1, 1]) b.screw({ pos: A.p(u + d * 25, -CLAD, g.centre(u + d * 25)), dir: A.d(0, 1, 0), through: CLAD, receive: T, insertion: 33, type: 'deckScrew', label: 'wall board–brace' }); }
    }
    b.end();
    b.begin(laths, 'over the joints between the boards');
    for (const [, e] of boards.slice(0, -1)) {
      const m = e + 4, l0 = m - 22.5, l1 = m + 22.5;
      A.part('Cover lath', '28x45', [[l0, -CLAD, LOW - 20], [l1, -CLAD, LOW - 20], [l1, -CLAD, top(l1)], [l0, -CLAD, top(l0)]], [0, -1, 0], [0, 0, 1], { groups: ['pressureTreated', 'batten'], length: top(l0) - LOW + 20, angleB: slope, remark: 'fixed on one side only, so the boards can move' });
      const n = Math.ceil((top(m) - LOW - 100) / 450) + 1;
      for (let i = 0; i < n; i++) b.screw({ pos: A.p(m - 13, -CLAD - LATH, LOW + 30 + (i * (top(l0) - LOW - 90)) / (n - 1)), dir: A.d(0, 1, 0), through: LATH, receive: CLAD, insertion: 14, type: 'deckScrew', label: 'cover lath–wall board (one side)' });
    }
    b.end();
  };
  const zm = [FLOOR + 415, FLOOR + 315], ya = PW + 6, yb = D - PW - 6;
  for (const s of [-1, 1]) wall(axes(b, { o: [s * X, 0, 0], u: [0, 1, 0], v: [-s, 0, 0] }), {
    name: 'Side wall cladding', laths: 'Cover laths of the side wall', u0: 0, u1: D + CLAD, slope: p.pitch, top: (u) => zU(u) + hv - 4, braces: c.braces[s],
    lines: [
      (u) => (u > D ? null : LOW + 40), (u) => (u > D ? null : u < ya || u > yb || Math.abs(u - ym) < 24 ? LOW + 70 : null),
      (u) => (u > D ? null : u < ym ? (Math.abs(u - ym) < 24 ? null : zm[0]) : (Math.abs(u - ym) < 24 ? null : zm[1])), (u) => (u > D ? null : zU(u) + 45), (u) => (u > D ? null : zU(u) + 85),
    ],
  });
  wall(axes(b, { o: [0, D, 0], u: [1, 0, 0], v: [0, -1, 0] }), {
    name: 'Back wall cladding', laths: 'Cover laths of the back wall', u0: -X, u1: X, slope: 0, top: () => zU(D + CLAD + LATH) - 3, braces: c.braces.rear,
    lines: [() => LOW + 40, (u) => (xr.some((x) => Math.abs(x - u) < 40) ? (LOW + zR - hB2) / 2 : LOW + 75), () => zR - 110, () => zR - 60],
  });
}

const SHELTER = {
  id: 'leanToShelter', name: 'Open lean-to shelter', sv: 'Vindskydd', category: 'Garden & patio', outside: true,
  description: 'Open shelter for the forest edge or garden: high front, low back, closed sides and a raised floor to sit and sleep on. Calculated for snow and for wind under the roof.',
  parameters: [
    number('length', 'Length', 2000, 4200, 3000, { step: 50, hint: 'inside about 100 mm less; lying side by side: 700 mm per person' }),
    number('depth', 'Depth', 1500, 2600, 2100, { step: 50, hint: 'to lie with the feet to the front: at least 2100' }),
    number('height', 'Clear height at the front', 1700, 2200, 1900),
    { id: 'pitch', label: 'Roof pitch', group: 'Dimensions', type: 'number', unit: '°', min: 12, max: 28, step: 1, defaultValue: 20 },
    { id: 'floor', label: 'Raised floor (bench and bed)', group: 'Layout', type: 'tick', defaultValue: true },
    snowParameter(), windParameter(), speciesParameter(WOOD_OUTSIDE_PANEL, 'spruce'), fixMatParameter('hotDipGalvanised'), finishParameter('linseedPaint'),
  ],
  groups: (p) => WOOD_OUTSIDE_PANEL[p.material].groups,
  build(p, b) {
    const asked = p.pitch, wanted = p.length, snow = p.snow;
    let m = measure(p);
    while (!m.ok && m.hR && m.hB && p.pitch > 12) m = measure(p = { ...p, pitch: p.pitch - 1 });
    while (!m.ok && p.length > 2000) m = measure(p = { ...p, length: p.length - 50 });
    if (p.pitch < asked) b.adjusted(`Roof pitch ${asked}° → ${p.pitch}°: steeper leaves too little height at the back.`);
    if (p.length < wanted) b.adjusted(`Length ${wanted} → ${p.length} mm: with this snow load the front beam cannot span more.`);
    if (!m.ok) { b.message('error', 'The back becomes too low for this depth: choose a higher front or less depth.'); b.abort(); return; }
    const c = { ...m, b, p, braces: { [-1]: [], 1: [], rear: [] }, legs: 0 };
    frame(c); wallFrame(c); if (p.floor) floorDeck(c); rafters(c); roof(c); cladding(c); report(c, snow);
  },
};

function report(c, snow) {
  const { b, p, X, D, hF, hv, zU, zR, hB2, xf, xr, y0, y1, m2, legs, fields } = c, top = zU(y0) + hv + BT, posts = xf.length + xr.length;
  const share = (((2 * X + 2 * SIDE) / fields) * (D / 2 + FRONT)) / 1e6 / (fields === 1 ? 2 : 1), up = uplift({ qp: WIND_QP[p.wind], cp: CP.canopy, area: share, g: 0.25 });
  const N = (c.load * (2 * X)) / 1000 / (fields === 1 ? 2 : fields) + (p.floor ? 2 : 0), side = footingSide(N);
  b.article('concreteFooting', posts + legs, `one per post, below the frost line; bottom at least ${side} × ${side} mm`);
  b.infoLine('Outside dimension (L × D × H)', `${2 * X + 2 * SIDE} × ${Math.round(y1 - y0)} × ${Math.round(top)} mm (floor plan ${2 * X} × ${D} mm)`);
  b.infoLine('Clear height', `${hF} mm at the front, ${Math.round(zR - hB2 - (p.floor ? FLOOR : 0))} mm at the back${p.floor ? ' above the floor' : ''}`);
  b.infoLine('Snow', `${snow} kN/m² on the ground: ${m2.toFixed(1)} m² of roof, up to ${N.toFixed(1)} kN on a front footing`);
  b.infoLine('Uplift', `wind blows in at the front and lifts the roof: ${up.toFixed(1)} kN on a front post, so its footing with the soil on it weighs at least ${ballast(up)} kg`);
  if (p.floor) b.infoLine('Floor', `${FLOOR} mm high as a bench, ${Math.floor((2 * X - 100) / 700)} people lie side by side`);
  b.message('info', 'Turn the back to the wind and the open front away from it, on a dry spot that falls away from the shelter. Lift the timber clear of the ground: 50 mm under the posts, 130 mm under the wall boards.');
  b.message('info', 'Fire: keep a campfire at least 3–4 m in front of the opening, on stone, gravel or sand and never under the roof (our own advice; ask the rescue service about your place). Sparks fly with the wind: keep water at hand, and follow the fire ban (eldningsförbud).');
  b.message('info', 'Shelter on another person\'s land: the right of public access (allemansrätten) lets you camp a night, but not build. You need the landowner\'s permission. Within the shore protection (strandskydd) and in a nature reserve you need an exemption as well, even when no building permit (bygglov) is needed.', 'permit.info');
  reportPermit(b, { m2: (2 * X * D) / 1e6, ridge: top + 50 });
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [X, 0, 0], [X, 0, hF], 'v', 'right', 0);
  b.size('side', [0, 0, 0], [0, D, 0], 'h', 'lower', 0);
  b.size('side', [0, y0, 0], [0, y0, zU(y0) + hv + BT], 'v', 'left', 0);
  b.size('side', [0, D, 0], [0, D, zR], 'v', 'right', 0);
  if (p.floor) b.size('front', [-X, 0, 0], [-X, 0, FLOOR], 'v', 'left', 0);
  b.text('side', [0, D / 2, zU(D / 2) + hv + 120], `${p.pitch}°`);
  b.step('Mark out the footings (equal diagonals), dig them to below the frost line and pour them with the post bases in the wet concrete, all at one level.');
  b.step('Screw the beam planks together. Set the posts plumb with temporary braces, lay the beams on top and fix them with the angle brackets, then the knee braces at the front.');
  if (p.floor) b.step('Bolt the floor bearers to the posts and set their legs under them.');
  b.step('Screw the wall rails and studs between the posts and fit the braces tight in their corners.');
  b.step('Saw the wedges to the roof pitch. Set every rafter on its wedges, fix it with a bracket on one side and two screws at an angle on the other; then the closing boards above the rear beam.');
  b.step('Screw the råspont on the rafters from the low side, nail the drip edges on and lay the roofing felt over them.');
  b.step('Screw the wall boards on, first the back, then the sides over its ends; cover the joints with laths, each fixed on one side only.');
  if (p.floor) b.step('Lay the joists on the bearers, screw the floor boards on with 5 mm between them and close the front with the seat board.');
}

export default SHELTER;
