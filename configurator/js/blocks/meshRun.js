// Walk-in run for animals (chicken run, dog run): walls of treated 45 × 70 with braces in the end bays, rafters and purlins with a
// roof of profiled sheet or mesh, mesh on the frames and ground anchors on the studs.
// k holds what they share: b, p, L (length), h (half the width), xs (left sides of the studs), zr(y) (underside of the rafters =
// top of the walls), zn (rail halfway), RH and hv (rafter height, square and plumb), ta, ca, sa (roof pitch), purlinMax.
import { axes, bevelledSurface } from './basis.js';
import { brace } from './brace.js';
import { norm } from '../core/geo.js';

/** Underside of the frames above the ground; thickness and depth of the timber; height of the purlins; pitch of the roof. */
export const Z0 = 50, S = 45, DEEP = 70, PH = 70, SLOPE = 8;
const WOOD = { groups: ['pressureTreated'] };

/** Two screws through a stud into the end of a rail or brace that butts against it. */
function butt(b, pos, dir, receive, label, dy = [-12, 12], through = S, insertion = 55) {
  for (const d of dy) b.screw({ pos: [pos[0], pos[1] + d, pos[2]], dir, through, receive, insertion, type: 'structuralScrew5', label });
}

/** Front (side = −1) or rear (+1) wall: bottom rail, studs under the rafters, top rail planed to the slope, rails and braces. */
export function longWall(k, side) {
  const { b, L, h, xs, zr, zn } = k;
  const y0 = side < 0 ? -h : h - DEEP, yc = y0 + DEEP / 2, high = zr(y0), zb = high - S;      // bottom of the top rail
  k[side < 0 ? 'zbFront' : 'zbRear'] = zb;
  b.begin(k.names?.[side < 0 ? 0 : 1] ?? (side < 0 ? 'Front wall' : 'Rear wall'), 'bottom rail, studs, a rail halfway, a top rail planed to the roof slope and braces in the end bays');
  const joints = railJoints(L, xs), pieces = [0, ...joints.map((j) => j.at), L];
  const perPiece = (f) => pieces.slice(1).forEach((e, i) => f(pieces[i], e));
  perPiece((x0, x1) => b.block({ name: 'Bottom rail', section: '45x70', ...WOOD, min: [x0, y0, Z0], max: [x1, y0 + DEEP, Z0 + S] }));
  xs.forEach((x) => {
    b.block({ name: 'Stud', section: '45x70', ...WOOD, min: [x, y0, Z0 + S], max: [x + S, y0 + DEEP, zb] });
    for (const d of [-18, 18]) b.screw({ pos: [x + S / 2, yc + d, Z0], dir: [0, 0, 1], through: S, receive: 300, insertion: 55, type: 'structuralScrew5', label: 'bottom rail–stud (from below)' });
  });
  const down = zr(y0) - zr(y0 + DEEP);
  perPiece((x0, x1) => b.part({ name: 'Top rail', section: '45x70', ...WOOD, poly: [[x0, y0, zb], [x1, y0, zb], [x1, y0 + DEEP, zb], [x0, y0 + DEEP, zb]].map(([x, y]) => [x, y, zb]), n: [0, 0, 1], as: [1, 0, 0], length: x1 - x0,
    translate: [0, 1, 2, 3].map((i) => [0, 0, i >= 2 ? -down : 0]), remark: 'top planed to the slope of the roof' }));
  for (const j of joints) splice(k, j, y0, zb);
  // the wind lifts the roof: screws at an angle from the stud's face into the rail (screws into end grain do not hold a pull)
  for (const x of xs) for (const dx of [11, S - 11]) b.screw({ pos: [x + dx, side < 0 ? y0 + DEEP : y0, zb - 35], dir: norm([0, side, 1]), through: 50, receive: 60, insertion: 40, type: 'structuralScrew5', label: 'stud–top rail (at an angle)' });
  for (const x of xs) for (const d of [-16, 16]) b.screw({ pos: [x + S / 2, yc + d, zr(yc + d) - 1], dir: [0, 0, -1], through: zr(yc + d) - 1 - zb, receive: 300, insertion: 55, type: 'structuralScrew5', label: 'top rail–stud (from above)' });
  const A = axes(b, { o: [0, side < 0 ? -h : h, 0], u: [1, 0, 0], v: [0, -side, 0] });
  // the end bays with their braces first: the rail of the next bay comes in front of the screws through the stud
  const bays = xs.slice(1).map((x1, i) => ({ x1, i, last: i === xs.length - 2 })).sort((p, q) => Number(q.i === 0 || q.last) - Number(p.i === 0 || p.last));
  bays.forEach(({ x1, i, last }) => {
    const a = xs[i] + S, z = zn + (i % 2) * S;
    b.block({ name: i === 0 || last ? 'Wall rail of the end bay' : 'Wall rail', section: '45x70', ...WOOD, min: [a, y0, z], max: [x1, y0 + DEEP, z + S] });
    butt(b, [a - S, yc, z + S / 2], [1, 0, 0], x1 - a, 'stud–wall rail');
    butt(b, [x1 + S, yc, z + S / 2], [-1, 0, 0], x1 - a, 'stud–wall rail');
    if (i === 0 || last) braces(k, A, i === 0 ? [a, x1] : [x1, a], z, zb);
  });
  anchors(k, side);
  b.end();
}

/** Joints of rails longer than the shop sells: in the middle of a bay without braces, with the bay for the splice. */
function railJoints(L, xs, max = 5200) {
  const out = [];
  for (let from = 0; L - from > max;) {
    const bays = xs.slice(2, -1).map((x, i) => ({ a: xs[i + 1] + S, c: x, at: (xs[i + 1] + S + x) / 2 })).filter((j) => j.at > from + 600 && j.at - from <= max);
    if (!bays.length) break;
    out.push(bays.at(-1)); from = bays.at(-1).at;
  }
  return out;
}

/** A splice as long as the bay on the bottom rail and one under the top rail, three screws on both sides of the joint. */
function splice(k, { a, c, at }, y0, zb) {
  const { b } = k, xs = [a + 45, (a + at) / 2, at - 45, at + 45, (at + c) / 2, c - 45];
  b.block({ name: 'Splice of the bottom rail', section: '45x70', ...WOOD, min: [a, y0, Z0 + S], max: [c, y0 + DEEP, Z0 + 2 * S], remark: 'over the joint, between two studs' });
  b.block({ name: 'Splice of the top rail', section: '45x70', ...WOOD, min: [a, y0, zb - S], max: [c, y0 + DEEP, zb], remark: 'under the joint, between two studs' });
  xs.forEach((x, i) => {
    const y = y0 + (i % 2 ? 50 : 20);
    b.screw({ pos: [x, y, Z0], dir: [0, 0, 1], through: S, receive: S, insertion: 37, type: 'structuralScrew5', label: 'bottom rail–splice (from below)' });
    b.screw({ pos: [x, y, zb - S], dir: [0, 0, 1], through: S, receive: 34, insertion: 28, type: 'structuralScrew5', label: 'splice–top rail (from below)' });
  });
}

/** Two braces in one bay, from the outer stud below to the inner stud at the rail, and back up to the top. */
function braces(k, A, [outer, inner], z, zTop) {
  const { b } = k, w = S;
  for (const [u0, z0, u1, z1] of [[outer, Z0 + S, inner, z], [inner, z + S, outer, zTop]]) {
    brace(A, { name: 'Wall brace', size: '45x45', u0, v0: z0, u1, v1: z1, surface: 0, extra: WOOD });
    const phi = Math.atan2(z1 - z0, Math.abs(u1 - u0)), dz = (w / 4) / Math.cos(phi) + 4;
    for (const [u, zz, to] of [[u0, z0 + dz, Math.sign(u1 - u0)], [u1, z1 - dz, Math.sign(u0 - u1)]]) {
      butt(b, A.p(u - to * S, S / 2, zz), A.d(to, 0, 0), 40, 'stud–brace', [-10, 10], S, 30);
    }
  }
}

/**
 * End wall at the near end (0) or with the door (1): bottom rail, two studs round the opening of 2 × half wide, header with its
 * underside at head, rails halfway beside it. opening: 'rail' = no opening, the header is one more rail; false = nothing between them.
 */
export function endWall(k, far, { half, head, opening }) {
  const { b, L, h, zr, zn } = k;
  const x0 = far ? L - DEEP : 0, xm = x0 + DEEP / 2, inner = h - DEEP;
  b.begin(far ? 'Far end wall' : 'Near end wall', far ? 'studs and a header round the door opening, rails and braces beside it' : opening === 'rail' ? 'two studs with a rail halfway' : 'studs round the passage opening, rails and braces beside it');
  b.block({ name: 'Bottom rail', section: '45x70', ...WOOD, min: [x0, -inner, Z0], max: [x0 + DEEP, inner, Z0 + S] });
  for (const s of [-1, 1]) butt(b, [xm, s * h, Z0 + S / 2], [0, -s, 0], 300, 'long wall–end rail', [0], DEEP);
  for (const s of [-1, 1]) {
    const ya = s < 0 ? -half - S : half, rise = zr(ya + S) - zr(ya);
    b.part({ name: far ? 'Door stud' : 'End stud', section: '45x70', ...WOOD, poly: [[x0, ya, Z0 + S], [x0 + DEEP, ya, Z0 + S], [x0 + DEEP, ya, zr(ya)], [x0, ya, zr(ya)]], n: [0, 1, 0], as: [0, 0, 1], length: zr(ya) - Z0 - S,
      translate: [[0, 0, 0], [0, 0, 0], [0, 0, rise], [0, 0, rise]], remark: 'top cut under the rafter' });
    for (const d of [-18, 18]) b.screw({ pos: [xm + d, ya + S / 2, Z0], dir: [0, 0, 1], through: S, receive: 300, insertion: 55, type: 'structuralScrew5', label: 'end rail–stud (from below)' });
    // halfway rail and brace between the long wall and the stud
    const bay = inner - half - S;
    if (bay < 120) continue;
    const a = s < 0 ? -inner : half + S, c = a + bay;
    b.block({ name: 'End wall rail', section: '45x70', ...WOOD, min: [x0, a, zn], max: [x0 + DEEP, c, zn + S] });
    butt(b, [xm, s * h, zn + S / 2], [0, -s, 0], bay, 'long wall–end wall rail', [0], DEEP);
    for (const d of [-20, 20]) b.screw({ pos: [xm + d, s * half, zn + S / 2], dir: [0, s, 0], through: S, receive: bay, insertion: 55, type: 'structuralScrew5', label: 'stud–end wall rail' });
  }
  if (opening) {
    b.block({ name: opening === 'rail' ? 'End wall rail' : 'Header', section: '45x70', ...WOOD, min: [x0, -half, head], max: [x0 + DEEP, half, head + S] });
    for (const s of [-1, 1]) for (const d of [-20, 20]) b.screw({ pos: [xm + d, s * (half + S), head + S / 2], dir: [0, -s, 0], through: S, receive: 2 * half, insertion: 55, type: 'structuralScrew5', label: opening === 'rail' ? 'stud–end wall rail' : 'stud–header' });
  }
  b.end();
}

/**
 * Batten 45 × 70 beside a door that lies on the studs: as thick as the door, so the short leaf of the hinges and the eye of the hasp lie flush with
 * it. x: outside of the door frame, out: direction of the door from there (±1), s: side of the opening, edge: edge of the door, half: half the clear opening. Screwed through
 * the stud, the bottom rail and the rail halfway, from the other side; the mesh runs under it.
 */
export function doorBatten(k, { x, out, s, edge, z1, half }) {
  const { b, zn } = k, y0 = edge + s * 5, y1 = y0 + s * DEEP, lo = Math.min(y0, y1), xa = x - out * DEEP;
  b.block({ name: 'Door batten', section: '45x70', ...WOOD, min: [Math.min(x, x + out * S), lo, Z0], max: [Math.max(x, x + out * S), lo + DEEP, z1], remark: 'as thick as the door, over the mesh' });
  const drive = (y, z, to) => b.screw({ pos: [xa, y, z], dir: [out, 0, 0], through: DEEP, receive: S, insertion: 30, type: 'structuralScrew5', label: `${to}–door batten (from the other side)` });
  const stud = y0 + s * 11, n = Math.ceil((z1 - Z0 - 300) / 450);
  for (let i = 0; i <= n; i++) drive(stud, Z0 + 130 + (i * (z1 - Z0 - 200)) / n, 'door stud');
  for (const [z, to] of [[Z0 + S / 2, 'end rail'], [zn + S / 2, 'end wall rail']]) if (to === 'end rail' || k.h - DEEP - half - S >= 120) for (const d of [36, 58]) drive(y0 + s * d, z, to);
}

/** Rafter at x (left side), rh high, from y0 to y1, held by screws at an angle in both top rails. */
export function rafter(k, { x, y0, y1, rh, name = 'Rafter' }) {
  const { b, h, ta, ca, zr } = k, hv = rh / ca, P = (y, z) => [x, y, z];
  b.part({ name, section: `45x${rh}`, ...WOOD, poly: [P(y0, zr(y0)), P(y1, zr(y1)), P(y1, zr(y1) + hv), P(y0, zr(y0) + hv)], n: [1, 0, 0], as: norm([0, 1, -ta]), length: (y1 - y0) / ca + rh * ta, angleA: SLOPE, angleB: SLOPE, remark: 'both ends plumb' });
  for (const y of [-h + DEEP / 2, h - DEEP / 2]) for (const s of [-1, 1]) b.screw({ pos: [x + (s < 0 ? 0 : S), y, zr(y) + 30], dir: norm([-s * 0.42, 0, -1]), through: 33, receive: 60, insertion: 45, type: 'structuralScrew5', label: 'rafter–top rail (at an angle)' });
}

/** Rafters over the studs xs, purlins across them, and the roof sheet or mesh from x = −near to `end` (default the whole run). */
export function roof(k, { near = 100, xs = k.xs, end = k.L } = {}) {
  const { b, p, h, ca, sa, zr, hv, RH } = k;
  const front = 150, rear = 200, y0 = -h - front, y1 = h + rear, x0 = -near, x1 = end + 100;
  b.begin('Rafters', 'one over every pair of studs, down to the rear');
  for (const x of xs) rafter(k, { x, y0, y1, rh: RH });
  b.end();
  const d = [0, ca, -sa], n = [0, sa, ca], Q = bevelledSurface([0, y0, zr(y0) + hv], d, n), len = (y1 - y0) / ca;
  const count = Math.ceil((len - S) / k.purlinMax) + 1, ss = Array.from({ length: count }, (_, i) => (i * (len - S)) / (count - 1));
  b.begin('Purlins', 'across the rafters, on edge');
  for (const s of ss) {
    b.part({ name: 'Purlin', section: `45x${PH}`, ...WOOD, poly: [Q(s, x0), Q(s, x1), Q(s, x1, PH), Q(s, x0, PH)], n: d, as: [1, 0, 0], length: x1 - x0, remark: 'on edge' });
    for (const x of xs) for (const e of [1, -1]) b.screw({ pos: Q(e > 0 ? s : s + S, x + S / 2, 30), dir: norm(d.map((v, i) => v * 0.42 * e - n[i])), through: 33, receive: 80, insertion: 45, type: 'structuralScrew5', label: 'purlin–rafter (at an angle)' });
  }
  b.end();
  const m2 = ((x1 - x0) * len) / 1e6, sheet = p.roof === 'sheet';
  const poly = [Q(-30, x0 - 10, PH), Q(-30, x1 + 10, PH), Q(len + 30, x1 + 10, PH), Q(len + 30, x0 - 10, PH)];
  if (sheet) {
    b.cladding({ name: 'Profiled roof sheet', poly, n, as: [1, 0, 0], t: 20, colour: '#55595e', kg: m2 * 5 });
    b.article('roofSheet', Math.ceil(m2 * 1.15 * 10) / 10, 'on the purlins, profiles down the slope, side overlap one profile');
    b.article('roofSheetScrew', Math.ceil((m2 * 7) / 100), 'with sealing washer, through the crest into the purlins');
  } else {
    b.cladding({ name: 'Roof mesh', poly, n, as: [1, 0, 0], t: 1, colour: '#8c9196', kg: m2 * 1.2, seeThrough: 0.6, mesh: true });
    k.meshM2 = (k.meshM2 ?? 0) + m2 * 1.1;
  }
  Object.assign(k, { y0, y1, x0, x1, m2, len, Q, purlinGap: ss[1] - ss[0] });
}

/** A piece of mesh 1 mm outside poly along n; counts it in k.meshM2. */
export function mesh(k, name, poly, n) {
  const len = (a, c) => Math.hypot(...a.map((v, i) => v - c[i]));
  const area = (len(poly[0], poly[1]) * len(poly[1], poly[2])) / 1e6;
  k.meshM2 = (k.meshM2 ?? 0) + area * 1.1;
  k.b.cladding({ name, poly: poly.map((q) => q.map((v, i) => v + n[i])), n, as: norm(poly[1].map((v, i) => v - poly[0][i])), t: 1, colour: '#8c9196', kg: area * 1.2, seeThrough: 0.6, mesh: true });
}

/** Close the gaps under the roof: between the rafters over the long walls, and between the purlins over the end walls. */
export function eavesMesh(k, { xs = k.xs, ends = [[0, -1], [k.L, 1]] } = {}) {
  const { h, zr, hv, ca } = k;
  const roof = (y) => zr(y) + hv + PH / ca;                     // underside of the roof sheet or mesh
  for (const s of [-1, 1]) xs.slice(1).forEach((x1, i) => {
    const a = xs[i] + S, y = s * h;
    mesh(k, 'Eaves mesh', [[a, y, zr(y)], [x1, y, zr(y)], [x1, y, roof(y)], [a, y, roof(y)]], [0, s, 0]);
  });
  for (const [x, dir] of ends) mesh(k, 'Eaves mesh', [[x, -h, zr(-h) + hv], [x, h, zr(h) + hv], [x, h, roof(h)], [x, -h, roof(-h)]], [dir, 0, 0]);
}

/**
 * A flat post iron on every stud of a long wall, over the bottom rail, cast into the footing: the wind lifts a roof. Four anchor
 * screws 5 × 35 into the stud (15 mm from its edges, at least 75 mm above its foot) carry some 4 kN in design, more than twice
 * the largest uplift this design accepts (1.8 kN per footing); a bolt through the lowest hole holds the iron in the concrete.
 */
function anchors(k, side) {
  const { b, h } = k, xs = k.anchored ?? k.xs;
  for (const x of xs) b.hardware({ id: 'postIron', pos: [x + S / 2, side * h, Z0 + 105], n: [0, side, 0], as: [0, 0, 1], size: [210, 40, 8], colour: '#555', label: 'ground anchor', explanation: k.anchored ? 'on the outside of the studs under the roof and at the far end, with 4 anchor screws in the stud at least 75 mm above its foot and a bolt through the lowest hole, 290 mm down in the concrete' : 'on the outside of every stud under the mesh, with 4 anchor screws in the stud at least 75 mm above its foot and a bolt through the lowest hole, 290 mm down in the concrete' });
  b.article('ironBolt', xs.length, 'one through the lowest hole of every ground anchor, in the concrete');
  b.anchorScrews(4 * xs.length);
}

