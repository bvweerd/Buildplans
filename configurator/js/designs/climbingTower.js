// Climbing tower with a bought slide: four posts in concrete, a platform with a barrier, a ladder, a climbing wall and a small roof.
// Sizes after EN 71-8 (activity toys for home use), read in the 2011 edition: barrier ≥ 600 mm from a platform of 1 m (4.2.1), rungs
// ≤ 310 mm apart and 16–45 mm thick, ladder 55–90° and ≥ 240 mm wide (4.2.2), openings < 89 or > 230 mm (4.3.1), nothing to stand
// on above 2500 mm. Each side is drawn in its own axes: u along it, v outwards with v = 0 the outside of the rim, z up.
import { axes } from '../blocks/basis.js';
import { fits } from '../blocks/beam.js';
import { distributeBoards } from '../blocks/distribute.js';
import { gableRoof } from '../blocks/gableRoof.js';
import { groundPost } from '../blocks/groundPost.js';
import { finishParameter, fixMatParameter, number, snowParameter, WIND_QP, windParameter } from '../blocks/parameters.js';
import { moveClear } from '../blocks/railing.js';
import { roofArticles } from '../blocks/roof.js';
import { clip, norm, rad } from '../core/geo.js';
import { CP, uplift } from '../core/loads.js';
import { bendingStrength, shopGrade } from '../core/strength.js';

const PW = 95, S = 45, RH = 145, DT = 28, JW = 70, RAIL = 70, BT = 22, DG = 800, PITCH = 35, HEAD = 1650, RR = 95, OVER = 130;
/** Clear width of the openings: slide (± 490 wide), ladder, climbing wall. */
const OPEN = { slide: 520, ladder: 520, wall: 700 };

/** Upright boards over a … e, at most 86 mm between them: [[start, width], …]; one board alone in the middle. */
function uprights(a, e) {
  const n = Math.max(1, Math.ceil((e - a + 86) / 181 - 1e-6)), w = Math.min(95, (e - a - 5 * (n - 1)) / n);
  return n === 1 ? [[(a + e - w) / 2, w]] : Array.from({ length: n }, (_, i) => [a + (i * (e - a - w)) / (n - 1), w]);
}

export default {
  id: 'climbingTower', name: 'Climbing tower with slide', sv: 'Klättertorn med rutschkana', category: 'Garden & patio', outside: true,
  description: 'Play tower on four posts in concrete with a bought slide, a ladder and a climbing wall. Platform, barrier and openings follow the European standard for play equipment at home.',
  parameters: [
    { id: 'platform', label: 'Height of the platform', group: 'Dimensions', type: 'choice', defaultValue: '1200', options: [{ value: '1200', label: '1200 mm (slide of 2.2 m)' }, { value: '1500', label: '1500 mm (slide of 2.65 m)' }], hint: 'the slide decides it: check the height your slide asks for' },
    number('width', 'Width (side of the slide)', 1300, 1800, 1400, { step: 50 }), number('depth', 'Depth', 1300, 1800, 1400, { step: 50 }),
    number('barrier', 'Height of the barrier', 700, 900, 800, { hint: 'the standard asks at least 600 mm' }),
    { id: 'wall', label: 'Climbing wall', group: 'Layout', type: 'tick', defaultValue: true },
    { id: 'roof', label: 'Roof', group: 'Layout', type: 'tick', defaultValue: true },
    { ...snowParameter(), isVisible: (p) => p.roof }, { ...windParameter({ sheltered: true }), isVisible: (p) => p.roof },
    fixMatParameter('hotDipGalvanised'), finishParameter('woodOil'),
  ],
  groups: () => ['pressureTreated', 'deckingBoards'],
  build(p, b) {
    const X = p.width / 2, Y = p.depth / 2, Hp = Number(p.platform), cx = X - PW, cy = Y - PW, tan = Math.tan(rad(PITCH));
    const k = { p, b, X, Y, Hp, cx, cy, tan, zr: Hp - DT - RH, zB: Hp + p.barrier, zO: Hp + HEAD, xj: [] };
    const n = Math.max(2, Math.ceil((2 * cx - S) / 560)), jambs = [-1, 1].map((s) => (s * (OPEN.slide + JW)) / 2);
    k.xj = Array.from({ length: n + 1 }, (_, i) => { const x = -cx + S / 2 + (i * (2 * cx - S)) / n; return i === 0 || i === n ? x : moveClear(x, jambs, 60); });
    k.sides = {
      front: { A: axes(b, { o: [0, -cy, 0], u: [1, 0, 0], v: [0, -1, 0] }), c: cx, long: true, open: 'slide' },
      rear: { A: axes(b, { o: [0, cy, 0], u: [1, 0, 0], v: [0, 1, 0] }), c: cx, long: true, open: 'ladder' },
      left: { A: axes(b, { o: [-cx, 0, 0], u: [0, 1, 0], v: [-1, 0, 0] }), c: cy, long: false, open: null },
      right: { A: axes(b, { o: [cx, 0, 0], u: [0, 1, 0], v: [1, 0, 0] }), c: cy, long: false, open: p.wall ? 'wall' : null },
    };
    platform(k);
    for (const side of Object.values(k.sides)) barrier(k, side);
    ladder(k); if (p.wall) climbingWall(k); slide(k);
    if (p.roof) roof(k);
    report(k); texts(k);
  },
};

/** Posts, rims bolted against their inner faces, joists and the deck. */
function platform(k) {
  const { p, b, X, Y, Hp, cx, cy, zr, zB, zO, xj, sides } = k, top = p.roof ? zO : zB + 60;
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) groundPost(b, { x: sx * (X - PW / 2), y0: sy < 0 ? -Y : Y - PW, top, dg: DG, name: 'Post', chamfer: p.roof ? undefined : [{ direction: [sx, 0, 1], size: 15 }, { direction: [0, sy, 1], size: 15 }], remark: `${DG} mm in the ground${p.roof ? '' : '; top bevelled'}` });
  b.begin('Platform', 'rims and joists, boards on top');
  for (const { A, c, long } of Object.values(sides)) A.block(long ? 'Rim' : 'Side joist', `45x${RH}`, [long ? -c - PW : S - c, -S, zr], [long ? c + PW : c - S, 0, zr + RH]);
  for (const x of xj.slice(1, -1)) b.block({ name: 'Joist', section: `45x${RH}`, min: [x - S / 2, S - cy, zr], max: [x + S / 2, cy - S, zr + RH] });
  for (const { A } of [sides.front, sides.rear]) for (const x of xj) for (const [i, z] of [32, 72, 112].entries()) A.screw([x + (i % 2 ? 8 : -8), 0, zr + z], [0, -1, 0], { through: S, receive: 800, insertion: 75, type: 'structuralScrew6', label: 'rim–joist' });
  for (const q of distributeBoards(-cy, cy, 120, 5, 90)) {
    b.block({ name: 'Deck board', section: '28x120', min: [-cx, q.a0, Hp - DT], max: [cx, q.a1, Hp], rip: q.rip, ripCuts: q.rip ? 1 : 0, remark: 'round over the edges at the openings' });
    // into the joist; an edge board that lies almost only on the rim gets its two screws there
    const lo = Math.max(q.a0, S - cy) + 12, hi = Math.min(q.a1, cy - S) - 12, pts = hi - lo >= 14 ? [[0, lo], [0, hi]] : [-10, 10].map((d) => [d, q.a0 < 0 ? S / 2 - cy : cy - S / 2]);
    for (const x of xj) for (const [d, y] of pts) b.screw({ pos: [x + d, y, Hp], dir: [0, 0, -1], through: DT, receive: RH, insertion: 32, type: 'deckScrew', label: 'deck board–joist' });
  }
  b.end();
  for (const { A, c } of [sides.front, sides.rear]) for (const s of [-1, 1]) for (const z of [42, 103]) b.bolt({ pos: A.p(s * (c + PW / 2), PW, zr + z), dir: A.d(0, -1, 0), clamp: PW + S, d: 10, label: 'post–rim' });
}

/** Barrier of one side: rail, upright boards from the rim to the rail, and two grab posts beside an opening. */
function barrier(k, { A, c, long, open }) {
  const { b, zr, zB, Hp, xj, sides } = k, end = long ? c + PW : c - S, w = open ? OPEN[open] : 0, through = open === null || open === 'slide';
  const zTop = through ? zB : Hp + 950, zLow = open === 'ladder' ? Hp - 330 : zr - 30, taken = long ? xj : [];
  b.begin({ slide: 'Barrier at the slide', ladder: 'Barrier at the ladder', wall: 'Barrier at the climbing wall' }[open ?? ''] ?? 'Closed barrier', 'rail inside, upright boards outside, screwed from inside');
  const runs = through ? [[-end, end]] : [[-end, -w / 2], [w / 2, end]];
  for (const [a, e] of runs) A.block('Barrier rail', '45x70', [a, -S, zB - RAIL], [e, 0, zB], { remark: 'round over the edges' });
  if (long) for (const s of [-1, 1]) for (const [e, z] of [[18, 20], [47, 50], [76, 20]]) A.screw([s * (c + e), -S, zB - RAIL + z], [0, 1, 0], { through: S, receive: PW, insertion: 45, type: 'structuralScrew5', label: 'barrier rail–post (from inside)' });
  else for (const { A: F, s } of [{ A: sides.front.A, s: -1 }, { A: sides.rear.A, s: 1 }]) for (const z of [18, 52]) { const x = A.p(0, -S / 2, 0)[0]; F.screw([x + (z > 30 ? 8 : -8), 0, zB - RAIL + z], [0, -1, 0], { through: S, receive: 500, insertion: 75, type: 'structuralScrew6', label: 'barrier rail–side rail' }); void s; }
  const jambs = open ? [-1, 1].map((s) => (s * (w + JW)) / 2) : [0], ce = long ? c : c - S;     // a closed side: one post in the middle
  for (const u of jambs) {
    A.block(open ? 'Grab post' : 'Barrier post', '45x70', [u - JW / 2, 0, zLow], [u + JW / 2, S, zTop], { chamfer: through ? undefined : { direction: A.d(0, 1, 1), size: 15 }, remark: 'round over all edges' });
    for (const z of [25, 85]) b.bolt({ pos: A.p(u, S, zr + z), dir: A.d(0, -1, 0), clamp: 2 * S, d: 10, label: 'grab post–rim' });
    for (const [e, z] of [[-20, 20], [20, 50]]) A.screw([u + e, -S, zB - RAIL + z], [0, 1, 0], { through: S, receive: S, insertion: 35, type: 'structuralScrew5', label: 'barrier rail–grab post (from inside)' });
  }
  for (const [a, e] of open ? [[-ce, -w / 2 - JW], [w / 2 + JW, ce]] : [[-ce, -JW / 2], [JW / 2, ce]]) {
    const us = uprights(a, e), lim = c - S - 10;
    k.gap = Math.max(k.gap ?? 0, us.length > 1 ? us[1][0] - us[0][0] - us[0][1] : (e - a - us[0][1]) / 2);
    for (const [u, wb] of us) {
      A.block('Barrier board', '22x95', [u, 0, zr], [u + wb, BT, zB], { visible: 'front', rip: wb < 95 ? wb : undefined, ripCuts: 1 });
      // two screws side by side at each rail, clear of the joists and of the side rails in the corners
      const lo = Math.max(u + 14, -lim), hi = Math.min(u + wb - 14, lim), pair = [Math.min(lo + 8, hi), Math.max(hi - 8, lo)];
      const [r1, r2] = pair.map((x) => Math.max(lo, Math.min(hi, moveClear(x, taken, 34))));
      for (const z of [zr + 40, zr + 105]) for (const [x, d] of [[r1, 0], [Math.abs(r2 - r1) < 16 ? (r1 + 16 > hi ? r1 - 16 : r1 + 16) : r2, 6]]) A.screw([x, -S, z + d], [0, 1, 0], { through: S, receive: BT, insertion: 15, type: 'structuralScrew5', label: 'rim–barrier board (from inside)' });
      for (const [i, x] of pair.entries()) A.screw([x, -S, zB - RAIL + 22 + 26 * i], [0, 1, 0], { through: S, receive: BT, insertion: 15, type: 'structuralScrew5', label: 'barrier rail–barrier board (from inside)' });
    }
  }
  if (open === 'ladder') {
    A.block('Closing board', '28x145', [-w / 2 - JW, -DT, zr - 145], [w / 2 + JW, 0, zr], { remark: 'closes the gap between the top rung and the rim: no opening where a head sticks' });
    for (const u of jambs) for (const [e, z] of [[-18, 40], [18, 105]]) A.screw([u + e, -DT, zr - 145 + z], [0, 1, 0], { through: DT, receive: S, insertion: 40, type: 'deckScrew', label: 'closing board–grab post (from inside)' });
  }
  b.end();
}

/** Sloping stringers between the grab posts of an opening: plumb against the rim, level on a slab. Returns the outer edge v(z). */
function stringers(k, { A, w, beta, us, name }) {
  const { b, zr, Hp } = k, t = Math.tan(rad(beta)), vi = (z) => (zr - z) / t, vo = (z) => vi(z) + 95 / Math.sin(rad(beta));
  for (const u of us) A.part(name, '45x95', [[0, zr], [vi(0), 0], [vo(0), 0], [vo(Hp), Hp], [0, Hp]].map(([v, z]) => [u - S / 2, v, z]), [1, 0, 0], norm([0, -1 / t, 1]), { remark: `${beta}° to the ground: foot level on a slab, top plumb against the rim` });
  for (const s of [-1, 1]) for (const z of [52, 113]) b.bolt({ pos: A.p((s * w) / 2 + s * JW, S / 2, zr + z), dir: A.d(-s, 0, 0), clamp: JW + S, d: 10, label: `grab post–${name.toLowerCase()}` });
  return { vi, vo };
}

function ladder(k) {
  const { b, Hp } = k, { A } = k.sides.rear, w = OPEN.ladder, n = Math.ceil(Hp / 300), us = [-1, 1].map((s) => s * (w / 2 - S / 2));
  b.begin('Ladder', 'two stringers with rungs between them');
  const { vi } = stringers(k, { A, w, beta: 75, us, name: 'Ladder stringer' });
  for (let i = 1; i < n; i++) {
    const z = (i * Hp) / n, v = vi(z - 22.5) + 49;
    A.block('Rung', '45x45', [-w / 2 + S, v - 22.5, z - S], [w / 2 - S, v + 22.5, z], { remark: 'round over all four edges (r 8)' });
    for (const s of [-1, 1]) for (const d of [-9, 9]) A.screw([(s * w) / 2, v + d, z - 22.5 + d], [-s, 0, 0], { through: S, receive: 400, insertion: 75, type: 'structuralScrew6', label: 'ladder stringer–rung' });
  }
  b.end();
  k.rung = Hp / n; k.nR = n - 1; k.foot = vi(0) + 98;
}

function climbingWall(k) {
  const { b, Hp } = k, { A } = k.sides.right, w = OPEN.wall, beta = 68, sb = Math.sin(rad(beta)), cb = Math.cos(rad(beta)), us = [-(w - S) / 2, 0, (w - S) / 2];
  b.begin('Climbing wall', 'boards with climbing holds on three stringers');
  const { vo } = stringers(k, { A, w, beta, us, name: 'Wall stringer' });
  for (const [e, z] of [[-9, 50], [9, 100]]) A.screw([e, -S, k.zr + z], [0, 1, 0], { through: S, receive: 95, insertion: 45, type: 'structuralScrew5', label: 'side joist–wall stringer (from inside)' });
  const z0 = 60, Ls = (Hp - 12 - z0) / sb, P = (u, s, h = 0) => [u, vo(z0) - s * cb + h * sb, z0 + s * sb + h * cb], hx = w / 2 - 3;
  let holds = 0;
  for (const [i, q] of distributeBoards(0, Ls, 145, 5, 60).entries()) {
    A.part('Wall board', '28x145', [P(-hx, q.a0), P(hx, q.a0), P(hx, q.a1), P(-hx, q.a1)], [0, sb, cb], [1, 0, 0], { rip: q.rip, ripCuts: q.rip ? 1 : 0 });
    const wide = q.a1 - q.a0, e = Math.min(30, wide / 4);
    for (const u of us) for (const s of [q.a0 + e, q.a1 - e]) A.screw(P(u, s, DT), [0, -sb, -cb], { through: DT, receive: 90, insertion: 42, type: 'deckScrew', label: 'wall board–wall stringer' });
    if (wide < 110) continue;
    for (const u of i % 2 ? [-120, 225] : [-225, 120]) { holds++; b.hardware({ id: 'climbingHold', pos: A.p(...P(u, (q.a0 + q.a1) / 2, DT)), n: A.d(0, sb, cb), as: A.d(1, 0, 0), size: [95, 75, 45], colour: ['#d8432f', '#2f7fc4', '#f0b429'][holds % 3], label: 'climbing hold', explanation: 'bolt M10 through the board, drive-in nut at the back' }); }
  }
  b.end();
  k.holds = holds;
}

/** The bought slide (display): start, slope and run-out, with raised sides. */
function slide(k) {
  const { b, Hp } = k, { A } = k.sides.front, L = Hp > 1300 ? 2650 : 2200, run = Math.sqrt((L - 550) ** 2 - (Hp - 190) ** 2);
  const pts = [[0, Hp + 8], [230, Hp - 10], [230 + run, 190], [230 + run + 320, 160]], C = { colour: '#2f9e5b' }, w = 245;
  for (let i = 0; i < 3; i++) {
    const [[v0, z0], [v1, z1]] = [pts[i], pts[i + 1]], n = norm([0, z0 - z1, v1 - v0]);
    b.cladding({ name: 'Slide (bought)', poly: [[-w, v0, z0], [w, v0, z0], [w, v1, z1], [-w, v1, z1]].map((q) => A.p(...q)), n: A.d(...n), as: A.d(1, 0, 0), t: 12, ...C });
    for (const s of [-1, 1]) b.cladding({ name: 'Slide (bought)', poly: [[s * w - (s > 0 ? 12 : 0), v0, z0], [s * w - (s > 0 ? 12 : 0), v1, z1], [s * w - (s > 0 ? 12 : 0), v1, z1 + 120], [s * w - (s > 0 ? 12 : 0), v0, z0 + 120]].map((q) => A.p(...q)), n: A.d(1, 0, 0), as: A.d(0, 1, 0), t: 12, ...C });
  }
  b.article(Hp > 1300 ? 'slide150' : 'slide120', 1, `for a platform of ${Hp} mm; screw it to the deck and the rim as its manual says`);
  k.out = pts[3][0];
}

/** Gable roof: plates on the inside of the posts, trusses (rafters, tie, collar) and boards with shingles. */
function roof(k) {
  const { b, p, X, Y, cx, cy, tan, zO, sides } = k, ca = Math.cos(rad(PITCH)), sa = Math.sin(rad(PITCH)), hv = RR / ca, yE = Y + OVER, zI = zO + S * tan;
  const q = (0.8 * Number(p.snow) + 0.3) * 1e-3, ql = q * yE, L = 2 * cx, gr = (h) => ({ grade: shopGrade(h, S, true), fmd: bendingStrength({ t: h, w: S, duration: 'medium', serviceClass: 3, outdoor: true }) });
  const h = [145, 195].find((v) => fits(v, S, L, ql, 1.5, gr(v))) ?? 195, zp = zI - h, zU = (y) => zO + (cy - Math.abs(y)) * tan, zT = (y) => zU(y) + hv;
  for (const [s, { A }] of /** @type {[number, any][]} */ ([[-1, sides.front], [1, sides.rear]])) {
    const y = s < 0 ? -cy : cy - S, za = s < 0 ? zO : zI, up = [0, 0, -s * S * tan];
    b.part({ name: 'Wall plate', section: `45x${h}`, poly: [[-X, y, zp], [X, y, zp], [X, y, za], [-X, y, za]], translate: [[0, 0, 0], [0, 0, 0], up, up], n: [0, 1, 0], as: [1, 0, 0], w: h, ripCuts: 1, remark: `top planed to the roof pitch (${PITCH}°)` });
    for (const e of [-1, 1]) for (const z of [42, h - 72]) b.bolt({ pos: A.p(e * (cx + PW / 2), PW, zp + z), dir: A.d(0, -1, 0), clamp: PW + S, d: 10, label: 'post–wall plate' });
  }
  const n = Math.max(2, Math.ceil((2 * cx - S) / 600)), xs = Array.from({ length: n + 1 }, (_, i) => -cx + S / 2 + (i * (2 * cx - S)) / n);
  const below = (poly) => [-1, 1].reduce((q2, s) => clip(q2, [s * sa, ca], ca * (zT(0) - 2)), poly);
  for (const [i, x] of xs.entries()) {
    const e = i === n ? -1 : 1, xt = e > 0 ? x + S / 2 : x - S / 2 - S, P = (y, z) => [x - S / 2, y, z], from = x + e * (S / 2 + S);
    b.begin('Truss', 'two rafters with a tie and a collar; assemble it flat');
    for (const s of [-1, 1]) {
      b.part({ name: 'Rafter', section: `45x${RR}`, poly: [P(s * yE, zU(yE)), P(0, zU(0)), P(0, zT(0)), P(s * yE, zT(yE))], n: [1, 0, 0], as: norm([0, -s * ca, sa]), length: yE / ca + RR * tan, angleA: PITCH, angleB: PITCH, remark: 'both ends plumb' });
      for (const [y, z] of [[cy - 28, zO + 58], [cy - 28, zO + 92], [cy - 78, zO + 82], [cy - 78, zO + 112]]) b.screw({ pos: [from, s * y, z], dir: [-e, 0, 0], through: S, receive: S, insertion: 35, type: 'structuralScrew5', label: 'truss tie–rafter' });
      for (const [y, d] of [[40, 95], [90, 100], [140, 140]]) b.screw({ pos: [from, s * y, zT(0) - d], dir: [-e, 0, 0], through: S, receive: S, insertion: 35, type: 'structuralScrew5', label: 'collar–rafter' });
    }
    for (const [name, z0, z1, y] of /** @type {[string, number, number, number][]} */ ([['Truss tie', zI, zI + 95, cy], ['Collar', zT(0) - 155, zT(0) - 60, 200]])) b.part({ name, section: '45x95', poly: below([[-y, z0], [y, z0], [y, z1], [-y, z1]]).map(([yy, z]) => [xt, yy, z]), n: [1, 0, 0], as: [0, 1, 0], length: 2 * y, remark: 'ends sawn along the roof' });
    b.end();
    for (const s of [-1, 1]) for (const d of [-8, 8]) b.screw({ pos: [x + d, s * (cy - S / 2 + d), zT(cy - S / 2 + d)], dir: [0, 0, -1], through: hv, receive: 130, insertion: 60, type: 'structuralScrew8', label: 'rafter–wall plate (countersunk head)' });
  }
  b.begin('Roof', 'tongue-and-groove boarding with underlay and shingles');
  const xv = X + 90;
  for (const e of [-1, 1]) for (const s of [-1, 1]) { const x = e > 0 ? xv - S : -xv, P = (y, z) => [x, y, z]; b.part({ name: 'Barge rafter', section: `45x${RR}`, poly: [P(s * yE, zU(yE)), P(0, zU(0)), P(0, zT(0)), P(s * yE, zT(yE))], n: [1, 0, 0], as: norm([0, -s * ca, sa]), length: yE / ca + RR * tan, angleA: PITCH, angleB: PITCH, remark: 'under the ends of the roof boards' }); }
  const at = [-xv + S / 2, ...xs, xv - S / 2], r = gableRoof(b, { pitch: PITCH, H: yE, zr: zT(0), x0: -xv, x1: xv, section: '20x120', part: { name: 'Roof boarding (råspont)', groups: ['panel'], works: true, remark: 'tongue and groove, tongue upwards' }, cover: 'shingles',
    attach: (Q, down, sm, d) => { const w = d.a1 - d.a0; for (const x of at) for (const e of w >= 70 ? [-w / 4, w / 4] : [-9, 9]) { const l = sm + (w >= 70 ? e : 0); if (l > 58 && l < yE / ca - 12) b.screw({ pos: Q(l, x + (w >= 70 ? 0 : e), 20), dir: down, through: 20, receive: RR, insertion: 35, type: 'deckScrew', label: 'roof board–rafter' }); } } });
  roofArticles(b, 'shingles', r.m2);
  b.end();
  b.bending({ name: 'Wall plate (snow)', L, t: h, w: S, P: 0.625 * ql * L, duration: 'medium', consequence: 'high' });
  b.bending({ name: 'Rafter (snow)', L: cy / ca, t: RR, w: S, P: 0.625 * q * (xs[1] - xs[0]) * cy, duration: 'medium', consequence: 'high' });
  b.infoLine('Wind', `the storm lifts each post with up to ${(uplift({ qp: WIND_QP[p.wind], cp: CP.canopy, area: 4 * xv * yE * 1e-6, g: 0.3 }) / 4).toFixed(1)} kN; the footing with the earth round it weighs more`);
  k.zTop = zT(0) + 30; k.xv = xv; k.yE = yE;
}

function report({ b, p, X, Hp, cx, cy, xj }) {
  b.bending({ name: 'Joist (350 kg/m² on the platform)', L: 2 * cy, t: RH, w: S, P: 0.625 * 3.85e-3 * (xj[1] - xj[0]) * 2 * cy, duration: 'medium', consequence: 'high' });
  b.bending({ name: 'Deck board (jump of 80 kg)', L: Math.max(...xj.slice(1).map((x, i) => x - xj[i])) - S, t: DT, w: 120, P: 1000, duration: 'instantaneous' });
  b.bending({ name: 'Barrier rail (adult of 100 kg leaning on it)', L: Math.max(cx, cy), t: S, w: RAIL, P: 500, duration: 'short' });
  b.bending({ name: 'Rung (adult of 100 kg)', L: OPEN.ladder - 2 * S, t: S, w: S, P: 1000 });
  b.bending({ name: 'Posts (four children swaying, 500 N each)', L: Hp, t: PW, w: PW, n: 4, P: 2000, kind: 'cantilever', duration: 'instantaneous', consequence: 'high' });
  b.tilt({ name: 'four children pushing to one side (500 N each)', P: 2000, armLoad: Hp, armWeight: X, extraKg: 4 * 150, advice: 'Deeper footings or a wider tower.' });
  b.article('concreteFooting', 8, `4 posts, ${DG} mm deep, two sets per hole; top of the concrete 200 mm below the lawn, rounded off`);
  b.article('pavingSlab', p.wall ? 4 : 2, 'under the feet of ladder and climbing wall, 300 mm below the bark or sand');
}

function texts(k) {
  const { b, p, X, Y, Hp, zB, zr, out, foot, cy } = k, long = Math.round(cy + out + cy + foot);
  b.infoLine('Outside dimension (L × D × H)', `${Math.round(2 * (k.xv ?? X))} × ${Math.round(2 * (k.yE ?? Y))} × ${Math.round(k.zTop ?? zB + 60)} mm`);
  b.infoLine('With slide and ladder', `${long} mm deep`);
  b.infoLine('Platform', `${2 * X - 2 * PW} × ${2 * cy} mm at ${Hp} mm, barrier ${p.barrier} mm (at least 600)`);
  b.infoLine('Openings in the barrier', `${Math.round(k.gap)} mm between the boards (less than 89); at the slide, ladder and climbing wall more than 230 mm`);
  b.infoLine('Ladder', `${k.nR} rungs, ${Math.round(k.rung)} mm apart (at most 310), ${Math.round(k.rung - S)} mm clear (more than 230)`);
  if (p.wall) b.infoLine('Climbing wall', `${OPEN.wall} mm wide at 68°, ${k.holds} holds`);
  b.message('info', 'Space: keep 2 m free on every side, also beyond the end of the slide and round the climbing wall: no fence, wall, tree, washing line or other toy.');
  b.message('info', `Ground: children can fall from ${Hp} mm and more. Lay 300 mm of loose bark or sand at least 2 m round the tower and at the end of the slide, and rake it level often. Grass is only enough for falls up to ± 1 m; never tiles, gravel or concrete.`);
  b.message('info', 'Slide: measure yours before you set the posts. The platform has to have the height its manual gives, and the end of the slide lies at most 300 mm above the ground. Place it facing north or in the shade: in the sun it gets hot. Close gaps beside it, so no cord of a jacket gets caught.');
  b.message('info', 'For children from 3 years, with an adult nearby; no helmet with a strap, scarf, cords or skipping ropes on the tower. At most four children at the same time.');
  b.message('info', 'Sizes follow EN 71-8 (climbing frames and slides at home) and the ideas of EN 1176; this drawing is not a certified product and not meant for a public playground.');
  b.message('warning', 'Safety: let the concrete harden for a week before the first child climbs. Cap or recess all bolt ends, sand every edge, and check bolts, holds, rungs and the posts at the ground every spring.');
  if ((k.zTop ?? 0) > 3000) b.message('info', 'Sweden: small play equipment normally needs no building permit; ask your municipality when the tower is higher than 3 m or stands closer than 4.5 m to the boundary.');
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [-X, 0, 0], [-X, 0, Hp], 'v', 'left', 0); b.size('front', [-X, 0, Hp], [-X, 0, zB], 'v', 'left', 0);
  b.size('front', [X, 0, -DG], [X, 0, 0], 'v', 'right', 0); b.size('front', [X, 0, 0], [X, 0, zr], 'v', 'right', 0);
  b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0); b.size('side', [0, cy, 0], [0, cy + foot, 0], 'h', 'lower', 0);
  b.size('side', [0, -cy - out, 0], [0, -cy, 0], 'h', 'lower', 0);
  b.step(`Mark out the four posts with equal diagonals and dig holes ${DG + 100} mm deep with 100 mm of gravel. Clamp the rims to the posts, check level and plumb, drill Ø11 and bolt them, then pour the concrete.`);
  b.step('Screw the side joists and joists between the rims through the rims, and lay the deck boards with 5 mm gaps.');
  b.step('Bolt the grab posts to the rims, then the rails to the posts, and screw the barrier boards from inside. Check with a block of 89 mm: it must not pass between the boards.');
  b.step(`Assemble the ladder flat, stand it on its slab between the grab posts and bolt it.${p.wall ? ' Do the same with the stringers of the climbing wall; then screw its boards from the bottom up and bolt the holds.' : ''}`);
  if (p.roof) b.step('Bolt the wall plates to the posts, assemble the trusses flat, screw them to the plates and lay the boards from the eaves up. Cover the roof at once with underlay and shingles.');
  b.step('Fix the slide to platform and rim as its manual says, bed its end in the ground, and lay the bark or sand.');
}
