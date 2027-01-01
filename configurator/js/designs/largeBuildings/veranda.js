// Glazed veranda (uterum) against the house: ledger, rafters and posts, a multiwall roof and sliding glass bought as a system.
// The sheets decide the width: whole sheets of 1050 mm, every seam on a rafter.
import { bevelledSurface } from '../../blocks/basis.js';
import { fits } from '../../blocks/beam.js';
import { deck, deckLevels, joistLine } from '../../blocks/deck.js';
import { footings } from '../../blocks/footings.js';
import { finishParameter, number, snowParameter, WIND_QP, windParameter } from '../../blocks/parameters.js';
import { reportPermit, reportPreliminary } from '../../blocks/permit.js';
import { doorstepMessage } from '../../blocks/stairs.js';
import { norm, rad } from '../../core/geo.js';
import { driftShape, footingSide, uplift } from '../../core/loads.js';
import { shopGrade } from '../../core/strength.js';

const T = 45, PW = 95, OV = 150, SHEET = 16, PITCH = 1070, END = 1021.5;
/** Snow (kN/m²) up to which a sheet of 16 mm spans from seam to seam; more: a rafter halfway. */
const SHEET_LOAD = 2.5;
const sizes = [145, 170, 195, 220];

export default {
  id: 'glazedVeranda', name: 'Glazed veranda (preliminary design)', sv: 'Uterum (preliminär)', category: 'Outbuildings', outside: true,
  description: 'Preliminary design of a glazed veranda against the house: timber frame, roof of multiwall sheet and sliding glass bought as a system. Not a drawing to submit or build from unchecked: a structural engineer checks foundation, structure and the fixing to the house, the municipality the permit.',
  parameters: [
    { id: 'sheets', label: 'Width', group: 'Dimensions', type: 'choice', defaultValue: '4', options: [3, 4, 5].map((n) => ({ value: String(n), label: `${n} roof sheets (${Math.round(2 * END + (n - 2) * PITCH + T)} mm)` })), hint: 'whole roof sheets of 1050 mm' },
    number('depth', 'Depth from the wall', 2000, 3600, 3000),
    number('clearHeight', 'Clear height under the front beam', 1990, 2300, 2100),
    { id: 'pitch', label: 'Roof pitch', group: 'Dimensions', type: 'number', unit: '°', min: 6, max: 14, step: 1, defaultValue: 8, hint: 'multiwall sheet: at least 5°' },
    { id: 'floor', label: 'Floor', group: 'Layout', type: 'choice', defaultValue: 'deck', options: [{ value: 'deck', label: 'timber floor on footings' }, { value: 'slab', label: 'concrete slab' }] },
    number('floorHeight', 'Floor above the ground', 300, 600, 400, { isVisible: (p) => p.floor === 'deck' }),
    { id: 'sides', label: 'Sides', group: 'Layout', type: 'choice', defaultValue: 'glass', options: [{ value: 'glass', label: 'sliding glass on both sides' }, { value: 'open', label: 'open sides' }] },
    { id: 'houseRoof', label: 'Roof of the house above', group: 'Load', type: 'choice', defaultValue: 'gable', options: [{ value: 'gable', label: 'gable end, no roof slope towards the veranda' }, { value: 'eaves', label: 'roof slopes towards the veranda (snow slides down)' }] },
    snowParameter(), windParameter(), finishParameter('linseedPaint'),
  ],
  groups: () => ['structural', 'pressureTreated', 'deckingBoards'], fixMat: () => 'hotDipGalvanised',
  build(p, b) {
    let k = calculate(p);
    const asked = p.depth;
    while (!k.ok && p.depth > 2000) k = calculate(p = { ...p, depth: p.depth - 50 });
    if (p.depth < asked) b.adjusted(`The snow leaves at most ${p.depth} mm of depth for double rafters of 45 × 220: depth ${asked} mm is reduced to that.`);
    if (!k.ok) b.message('error', 'The snow on this veranda is too heavy for timber from the DIY store. Choose a smaller depth, or let a structural engineer design it in glulam.', 'strength.failure');
    Object.assign(k, { b, p });
    floor(k); frame(k); sides(k); roof(k); glass(k); checks(k); texts(k);
  },
};

/** Loads and sections; ok: rafters and front beam carry the snow. */
function calculate(p) {
  const n = +p.sheets, W = 2 * END + (n - 2) * PITCH + T, X = W / 2, D = p.depth, a = rad(p.pitch), C = Math.cos(a), S = Math.sin(a), tan = Math.tan(a), sk = +p.snow, b2 = D / 1000;
  // drift against the house (EN 1991-1-3 5.3.6, house 8 m deep, worst height) and, under its eaves, half the snow of 5 m of roof sliding down
  const mu = driftShape({ b1: 8, b2, h: Math.sqrt((8 + b2) * sk) / 2, sk }) + (p.houseRoof === 'eaves' ? 0.8 : 0), snow = mu * sk, q = (snow + 0.3) * 1e-3;
  const seams = Array.from({ length: n + 1 }, (_, i) => (i === 0 ? -X + T / 2 : i === n ? X - T / 2 : -X + T / 2 + END + (i - 1) * PITCH));
  const half = snow > SHEET_LOAD, xs = half ? seams.flatMap((x, i) => (i < n ? [x, (x + seams[i + 1]) / 2] : [x])) : seams, s = half ? PITCH / 2 : PITCH;
  const span = (D - PW - T) / C, fitting = (m) => sizes.find((h) => fits(h, m * T, span, q * s, 1.5, { grade: shopGrade(h, T, true) })), twin = fitting(1) ? 1 : 2, hS = fitting(twin);
  // front beam 2 × 45, more posts under it when the drift is heavy
  const qb = q * (D / 2 + OV), beamFor = (m) => sizes.find((h) => fits(h - 90 * tan, 90, (W - PW) / m, qb, 1.5, { grade: shopGrade(h, T, true) })), least = Math.ceil((W - PW) / 2200);
  const fields = [least, least + 1, least + 2].find(beamFor) ?? least + 2, HB = beamFor(fields), xP = Array.from({ length: fields + 1 }, (_, i) => -X + PW / 2 + (i * (W - PW)) / fields), field = xP[1] - xP[0];
  const onDeck = p.floor === 'deck', zF = onDeck ? p.floorHeight : 100, zb = zF + p.clearHeight, hv = (hS ?? 220) / C, yo = -D + 2.5, y1 = yo + 90;
  const zU = (y) => zb + (HB ?? 220) + (y - y1) * tan, zR = (y) => zU(y) + hv, HL = [170, 195, 220].find((h) => h >= hv) ?? 220;
  return { b: null, HL, zL: zR(-T) - HL, p, n, W, X, D, C, S, tan, mu, snow, q, qb, seams, xs, s, half, twin, span, hS: hS ?? 220, HB: HB ?? 220, field, xP, onDeck, zF, zb, zP: onDeck ? 50 : 110, yo, y1, zU, zR, hv, ok: !!hS && !!HB };
}

/** Timber floor between the posts, or the slab by others; posts on their bases. */
function floor(k) {
  const { b, p, X, D, onDeck, zF, xP } = k;
  if (onDeck) {
    const x0 = -X + PW, x1 = X - PW, K = deckLevels(b, { H: zF, board: '28x120', joist: '45x145' }), xj = joistLine(x0, x1);
    deck(b, { x0, x1, y0: -D + PW, y1: -50, H: zF, board: '28x120', gap: 5, K, xj, edgePairs: true, beforeBoards: () => {
      k.xj = xj; k.K = K;
      posts(k);
      // sill rails between the posts: the glass stands on them. Their screws are out of reach under the boards
      for (let i = 0; i + 1 < xP.length; i++) sill(k, [xP[i] + PW / 2, xP[i + 1] - PW / 2], null);
      if (p.sides === 'glass') for (const s of [-1, 1]) sill(k, [-D + PW, -T], s);
    } });
  } else b.cladding({ name: 'Concrete slab (by others)', poly: [[-X - 20, -D - 20, 0], [X + 20, -D - 20, 0], [X + 20, 0, 0], [-X - 20, 0, 0]], n: [0, 0, 1], as: [1, 0, 0], t: zF, colour: '#a9a7a1', kg: 0 });
  if (!onDeck) posts(k);
}

/** Posts on their bases and the studs on the facade that carry the ends of the ledger. */
function posts(k) {
  const { b, X, D, onDeck, zP, zb, xP, zL } = k;
  for (const x of xP) {
    b.block({ name: 'Post', section: '95x95', groups: ['pressureTreated'], min: [x - PW / 2, -D, zP], max: [x + PW / 2, -D + PW, zb], remark: 'straight under the front beam' });
    b.hardware({ id: 'postShoe96', pos: [x, -D + PW / 2, zP], n: [0, 0, -1], as: [1, 0, 0], size: [95, 95, 6], colour: '#555', label: 'post base', explanation: onDeck ? 'cast in the concrete footing, 50 mm above ground' : 'on the slab, anchored as the structural engineer says' });
    if (onDeck) b.cladding({ name: 'Concrete footing', poly: [[x - 125, -D - 78, 0], [x + 125, -D - 78, 0], [x + 125, -D + 172, 0], [x - 125, -D + 172, 0]], n: [0, 0, 1], as: [1, 0, 0], t: 44, colour: '#b9b6ae', kg: 0 });
  }
  for (const s of [-1, 1]) {
    const x0 = Math.min(s * X, s * (X - PW));
    b.block({ name: 'Wall stud', section: '45x95', groups: ['pressureTreated'], min: [x0, -T, zP], max: [x0 + PW, 0, zL], remark: 'against the house, carries the end of the ledger' });
    for (let i = 0; i < 4; i++) b.hole({ pos: [x0 + PW / 2, -T, zP + 200 + (i * (zL - zP - 400)) / 3], dir: [0, 1, 0], d: 10, L: T, label: 'wall screw 10 × 140 with washer (in the studs of the house)' });
  }
}

/** Double sill rail along the front (side null) or on side −1/1, on hidden brackets at the posts. */
function sill(k, [a, e], side) {
  const { b, X, D, zF, K, xj } = k, z0 = zF - 145, P = (u, v, z) => (side ? [side * (X - 5 - v), u, z] : [u, -D + 5 + v, z]), box = (v0, v1) => { const q0 = P(a, v0, z0), q1 = P(e, v1, zF); return { min: q0.map((v, i) => Math.min(v, q1[i])), max: q0.map((v, i) => Math.max(v, q1[i])) }; };
  const inw = side ? [-side, 0, 0] : [0, 1, 0];
  b.begin('Sill rails', 'two planks screwed together before they go between the posts');
  for (const v of [0, T]) b.block({ name: 'Sill rail', section: '45x145', groups: ['pressureTreated'], ...box(v, v + T), remark: 'double; the sliding glass stands on it' });
  const n = Math.max(2, Math.ceil((e - a) / 500) + 1);
  for (let i = 0; i < n; i++) for (const dz of [35, 110]) b.screw({ pos: P(a + 90 + (i * (e - a - 180)) / (n - 1), 90, z0 + dz), dir: inw.map((v) => -v), through: T, receive: T, insertion: 35, type: 'structuralScrew5', label: 'sill rail–sill rail' });
  b.end();
  // through the rim or the outer joist of the floor into sill rail and posts, before the boards are laid
  const m = Math.max(2, Math.ceil((e - a) / 500) + 1), free = (u) => (side || !xj.some((x) => Math.abs(x - u) < 50) ? u : u + 80);
  const inner = side ? [] : [a - 47, e + 47].filter((u) => Math.abs(u) < X - PW - 20);
  for (const u of [...inner, ...Array.from({ length: m }, (_, i) => a + 100 + (i * (e - a - 200)) / (m - 1))]) for (const dz of [35, 100]) b.screw({ pos: P(inner.includes(u) ? u : free(u), 135, K.zj + dz), dir: inw.map((v) => -v), through: T, receive: 90, insertion: 55, type: 'structuralScrew5', label: 'floor frame–sill rail and posts (from inside)' });
  // at an angle into the posts and the wall stud
  const along = side ? [0, 1, 0] : [1, 0, 0];
  for (const [u, d] of [[a + 40, -1], [e - 40, 1]]) for (const v of [22, 68]) b.screw({ pos: P(u, v, zF), dir: [along[0] * d * 0.707, along[1] * d * 0.707, -0.707], through: 56, receive: 60, insertion: 40, type: 'structuralScrew5', label: 'sill rail–post or wall stud (at an angle)' });
}

/** Front beam on the posts, ledger on the wall and the rafters between them. */
function frame(k) {
  const { b, p, X, D, tan, yo, y1, zb, HB, HL, zL, zU, zR, xs, xP } = k, up = [0, 0, T * tan], KV = { groups: ['structural'] };
  b.begin('Front beam', 'two planks screwed together');
  for (const i of [0, 1]) {
    const y = yo + i * T, h = zU(y + T) - zb;
    b.part({ name: 'Front beam', section: `45x${HB}`, ...KV, poly: [[-X, y, zb], [X, y, zb], [X, y, zU(y)], [-X, y, zU(y)]], translate: [[0, 0, 0], [0, 0, 0], up, up], n: [0, 1, 0], as: [1, 0, 0], w: h, rip: h < HB - 0.5 ? h : undefined, ripCuts: 1, remark: `top ripped to the roof pitch (${p.pitch}°)` });
  }
  for (let i = 0, n = Math.ceil((2 * X - 120) / 400) + 1; i < n; i++) for (const z of [35, HB - 50]) b.screw({ pos: [-X + 60 + (i * (2 * X - 120)) / (n - 1), y1, zb + z], dir: [0, -1, 0], through: T, receive: T, insertion: 35, type: 'structuralScrew5', label: 'front beam: both halves together' });
  b.end();
  for (const [i, x] of xP.entries()) {
    const s = i === xP.length - 1 ? -1 : 1;
    b.angleBracket({ c: [x + (s * PW) / 2, -D + PW / 2, zb], nA: [s, 0, 0], nB: [0, 0, -1], explanation: 'post to front beam, behind the top track of the glass; anchor screws 5 × 35' });
    b.screw({ pos: [x - 20, -D + PW, zb - 45], dir: [0, -0.5, 0.866], through: 52, receive: 145, insertion: 60, type: 'structuralScrew6', label: 'post–front beam (at an angle)' });
    b.screw({ pos: [x + 20, -D + PW, zb - 45], dir: [0, -0.5, 0.866], through: 52, receive: 145, insertion: 60, type: 'structuralScrew6', label: 'post–front beam (at an angle)' });
  }
  const zT = zR(-T);
  b.block({ name: 'Ledger', section: `45x${HL}`, ...KV, min: [-X, -T, zL], max: [X, 0, zT], remark: 'in the load-bearing studs of the house or in masonry, never only in the cladding' });
  const nH = Math.ceil((2 * X - 200) / 600) + 1;
  b.article('ledgerScrew', 2 * nH + 8, 'ledger and wall studs to the studs of the house');
  for (let i = 0; i < nH; i++) for (const z of [45, HL - 45]) { let x = -X + 100 + (i * (2 * X - 200)) / (nH - 1); if (xs.some((r) => Math.abs(r - x) < 70)) x += x > 0 ? -90 : 90; b.hole({ pos: [x, -T, zL + z], dir: [0, 1, 0], d: 10, L: T, label: 'wall screw 10 × 140 with washer (in the studs of the house)' }); }
  const ends = xs.map((x) => rafter(k, x));
  // boards on edge between the rafters close the gap above the front beam
  for (let i = 0; i + 1 < ends.length; i++) {
    const x0 = ends[i][1], x1 = ends[i + 1][0], ya = yo + T;
    b.part({ name: 'Eaves blocking', section: `45x${k.hS}`, ...KV, poly: [[x0, yo, zU(yo)], [x1, yo, zU(yo)], [x1, yo, zU(yo) + k.hS], [x0, yo, zU(yo) + k.hS]], translate: [up, up, up, up], n: [0, 1, 0], as: [1, 0, 0], remark: `between the rafters, closes the gap under the roof; bevel the lower edge to the roof pitch (${p.pitch}°)` });
    for (const x of [x0 + 40, (x0 + x1) / 2, x1 - 40]) b.screw({ pos: [x, ya, zU(ya) + 40], dir: [0, -0.42, -0.9075], through: 47, receive: HB, insertion: 32, type: 'structuralScrew5', label: 'eaves blocking–front beam (at an angle, from inside)' });
  }
}

/** One rafter, single or double: the seam of the sheets lies on its middle, at the ends it stays flush with the posts. Returns its sides. */
function rafter(k, xm) {
  const { b, p, X, D, C, S, tan, yo, hS, hv, zU, zR, HB, zL, twin } = k, ye = -D - OV, nU = [0, -S, C], t = twin * T;
  const x0 = Math.max(-X, Math.min(X - t, xm - t / 2)), x1 = x0 + t, zT = zR(-T), zm = (Math.max(zL, zU(-T)) + zT) / 2, yc = yo + T;
  for (let i = 0; i < twin; i++) b.part({ name: 'Rafter', section: `45x${hS}`, groups: ['structural'], poly: [[x0 + i * T, ye, zU(ye)], [x0 + i * T, -T, zU(-T)], [x0 + i * T, -T, zR(-T)], [x0 + i * T, ye, zR(ye)]], n: [1, 0, 0], as: [0, C, S], length: (-T - ye) / C + hS * tan, angleA: p.pitch, angleB: p.pitch, remark: `both ends plumb${twin > 1 ? '; two side by side, screwed together' : ''}` });
  if (twin > 1) for (let y = ye + 120, i = 0; y < -T - 100; y += 450, i++) for (const f of [0.25, 0.75]) b.screw({ pos: [i % 2 ? x0 : x1, y, zU(y) + f * hv], dir: [i % 2 ? 1 : -1, 0, 0], through: T, receive: T, insertion: 35, type: 'structuralScrew5', label: 'rafter–rafter' });
  const faces = /** @type {[number, number][]} */ ([[x0, -1], [x1, 1]]).filter(([f]) => Math.abs(f) < X - 1);
  for (const [f, d] of faces) b.angleBracket({ c: [f, -T, zm], nA: [d, 0, 0], nB: [0, -1, 0], explanation: 'rafter to ledger, both sides; anchor screws 5 × 35' });
  for (const [f, d, dz] of /** @type {[number, number, number][]} */ (twin > 1 ? [[x1, 1, 0.34], [x1, 1, -0.34], [x0, -1, 0.34], [x0, -1, -0.34]] : [[x1, 1, 0.3], [x0, -1, 0.36]])) b.screw({ pos: [f, -T - 32, zm + dz * hv], dir: [-d * 0.42, 0.9, 0], through: 36, receive: 60, insertion: 40, type: 'structuralScrew5', label: 'rafter–ledger (at an angle)' });
  const [f, d] = faces[0];
  b.angleBracket({ c: [f, yc + 23, zU(yc + 23)], nA: [d, 0, 0], nB: nU, explanation: 'rafter to front beam, against lifting by the wind' });
  for (const [g, h] of /** @type {[number, number][]} */ (twin > 1 ? [[x0, 1], [x1, -1]] : [[d > 0 ? x0 : x1, d]])) for (const y of twin > 1 ? [yc - 34, yc - 6] : [yc - 34, yc - 8]) b.screw({ pos: [g, y, zU(y) + 40], dir: [h * 0.42, 0, -0.9], through: 45, receive: HB, insertion: 45, type: 'structuralScrew5', label: 'rafter–front beam (at an angle)' });
  return [x0, x1];
}

/** Multiwall sheets, cover profiles on the seams, flashing at the wall and wind bracing under the rafters. */
function roof(k) {
  const { b, X, D, C, S, n, seams, xs, hS, zR } = k, end = (D + OV + 40) / C, Q = bevelledSurface([0, 0, zR(0)], [0, -C, -S], [0, -S, C]), nU = [0, -S, C];
  const flat = (name, s0, s1, x0, x1, h, t, colour, extra = {}) => b.cladding({ name, poly: [Q(s0, x0, h), Q(s0, x1, h), Q(s1, x1, h), Q(s1, x0, h)], n: nU, as: [0, -C, -S], t, colour, kg: 0, ...extra });
  let m2 = 0;
  for (let i = 0; i < n; i++) {
    const x0 = i ? seams[i] + 10 : -X - SHEET, x1 = i < n - 1 ? seams[i + 1] - 10 : X + SHEET;
    flat('Multiwall sheet roof', 12, end, x0, x1, 0, SHEET, '#d9ecf2', { seeThrough: 0.35 });
    m2 += (1050 * end) / 1e6;
  }
  for (const x of seams) flat('Cover profile', 12, end + 6, Math.max(-X - SHEET - 4, x - 30), Math.min(X + SHEET + 4, x + 30), SHEET, 6, '#b9bdc1');
  flat('Closing profile', end, end + 6, -X - SHEET, X + SHEET, -2, SHEET + 4, '#b9bdc1');
  flat('Wall flashing', 0, 130, -X - SHEET, X + SHEET, SHEET + 7, 1.5, '#1f2022');
  // crossed straps under the rafters: the roof is a disc that hangs on the house
  const s0 = (D - PW) / C, sA = 80, mid = Q((s0 + sA) / 2, 0, -hS), Lx = 2 * X - 120;
  for (const d of [-1, 1]) b.hardware({ id: 'bracing', count: 0, pos: mid, n: [0, S, -C], as: norm([d * Lx, -(s0 - sA) * C, -(s0 - sA) * S]), size: [Math.hypot(Lx, s0 - sA) - 20, 40, 2], label: 'wind bracing strip', explanation: 'crosswise under the rafters, pulled tight, nailed to every rafter with anchor nails; paint it with the timber' });
  b.article('bracing', Math.ceil((2 * Math.hypot(Lx, s0)) / 10000), 'crosswise under the rafters'); b.article('anchorNail', 1, '± 10 nails per strip end, 2 per rafter');
  b.article('multiwall16', Math.ceil(m2 + k.gableM2), `roof ${n} sheets of 1050 × ${Math.round(end)} mm and the two triangles at the sides`);
  b.article('channelProfile', Math.ceil(((seams.length * end + 2 * 2 * X) / 1000) * 1.05), 'cover profiles on every seam, U-profiles with anti-dust tape along the upper and lower edges');
  b.article('sheetScrew', Math.ceil((xs.length * 6) / 100), 'with EPDM washer, pre-drill 2 mm larger');
  b.article('dripFlashing', Math.ceil((2 * X + 40) / 100) / 10, 'flashing against the wall, upstand behind the cladding of the house');
}

/** Side walls: head rail, multiwall triangle with a ventilation grille above it. */
function sides(k) {
  const { b, X, D, zb, zR } = k, tri = [[-D - 2, zb - 25], [0, zb - 25], [0, zR(0) - 2], [-D - 2, zR(-D - 2) - 2]];
  for (const s of [-1, 1]) {
    const xo = s * X, face = (y, z) => [xo, y, z];
    // head rail, its outside flush with post and rafter
    const h0 = Math.min(xo, xo - s * T);
    b.block({ name: 'Side head rail', section: '45x95', groups: ['structural'], min: [h0, -D + PW, zb - PW], max: [h0 + T, -T, zb] });
    for (const [y, d] of [[-D + PW, -1], [-T, 1]]) for (const dx of [12, 33]) b.screw({ pos: [h0 + dx, y - d * 40, zb], dir: [0, d * 0.707, -0.707], through: 56, receive: d > 0 ? 60 : PW, insertion: 40, type: 'structuralScrew5', label: 'side head rail–post (at an angle)' });
    b.cladding({ name: 'Multiwall sheet side', poly: tri.map(([y, z]) => face(y, z)), n: [s, 0, 0], as: [0, 1, 0], t: SHEET, colour: '#d9ecf2', seeThrough: 0.35, kg: 0 });
    const zv = zb + 60; b.cladding({ name: 'Ventilation grille', poly: [[xo + s * SHEET, -T - 460, zv], [xo + s * SHEET, -T - 60, zv], [xo + s * SHEET, -T - 60, zv + 100], [xo + s * SHEET, -T - 460, zv + 100]], n: [s, 0, 0], as: [0, 1, 0], t: 6, colour: '#8d9196', kg: 0 });
  }
  b.article('ventGrille', 2, 'high in both sides, at the wall; cut the opening in the sheet');
  // two triangles, bounding rectangle
  k.gableM2 = (2 * D * (zR(0) - zb + 25)) / 1e6;
}

/** Sliding glass as bought: two or three panes per opening behind each other. */
function glass(k) {
  const { b, p, X, D, xP, zF, zb } = k, frameC = '#3a3d40';
  let m = 0;
  const section = (A, w, top) => {
    const n = Math.max(2, Math.round(w / 800)), g = w / n;
    const bar = (u0, u1, z0, z1, v, t, colour, extra = {}) => b.cladding({ name: extra.name ?? 'Frame of the sliding glass (bought)', poly: [A(u0, v, z0), A(u1, v, z0), A(u1, v, z1), A(u0, v, z1)], n: A(0, 1, 0).map((c, i) => c - A(0, 0, 0)[i]), as: [0, 0, 1], t, colour, kg: 0, ...extra });
    bar(3, w - 3, zF + 1, zF + 26, 15, 65, frameC); bar(3, w - 3, top - 41, top - 1, 15, 65, frameC);
    for (let i = 0; i < n; i++) {
      const v = 20 + (i % 2) * 28, u0 = i * g + (i ? -20 : 3), u1 = (i + 1) * g + (i < n - 1 ? 20 : -3);
      bar(u0 + 30, u1 - 30, zF + 60, top - 70, v + 8, 6, '#cfe6ee', { name: 'Sliding glass (bought)', seeThrough: 0.3 });
      for (const [a, e] of [[u0, u0 + 30], [u1 - 30, u1]]) bar(a, e, zF + 27, top - 42, v, 22, frameC);
      for (const [z0, z1] of [[zF + 27, zF + 60], [top - 72, top - 42]]) bar(u0 + 30, u1 - 30, z0, z1, v, 22, frameC);
    }
    m += w / 1000;
  };
  for (let i = 0; i + 1 < xP.length; i++) section((u, v, z) => [xP[i] + PW / 2 + u, -D + v, z], xP[i + 1] - xP[i] - PW, zb);
  if (p.sides === 'glass') for (const s of [-1, 1]) section((u, v, z) => [s * (X - v), -D + PW + u, z], D - PW - T, zb - PW);
  k.glassW = xP[1] - xP[0] - PW;
  b.article('slidingGlass', Math.ceil(m * 10) / 10, `front ${xP.length - 1} × ${Math.round(k.glassW)} mm${p.sides === 'glass' ? `, sides 2 × ${D - PW - T} mm` : ''}: measure the openings before you order`);
}

function checks(k) {
  const { b, p, D, X, s, q, qb, span, hS, HB, field, xP, tan } = k, own = { duration: 'medium', consequence: 'high' };
  b.bending({ name: 'Rafter (snow)', L: span, t: hS, w: T, n: k.twin, P: 0.625 * q * s * span, ...own });
  b.bending({ name: 'Front beam (snow)', L: field, t: HB - 90 * tan, w: T, n: 2, P: 0.625 * qb * field, ...own });
  const N = (qb * field) / 1000, qp = WIND_QP[p.wind] ?? 0.55, U = uplift({ qp, cp: 1.3, area: ((field / 1000) * (D / 2 + OV)) / 1000, g: 0.25 });
  const side = footingSide(N), foot = k.onDeck ? footings(b, xP.length, { N, U }).text : `a foot of at least ${side} × ${side} mm`;
  b.infoLine('Snow on the roof', `${k.snow.toFixed(1)} kN/m² (shape factor ${k.mu.toFixed(1)}: drift against the house${p.houseRoof === 'eaves' ? ' and snow sliding down' : ''})`);
  b.infoLine('Footings of the posts', `${xP.length} pieces, ± ${N.toFixed(1)} kN down (${foot}) and ${U.toFixed(1)} kN up in a storm`);
  b.infoLine('Outside dimension (W × D)', `${Math.round(2 * X)} × ${D} mm (${((2 * X * D) / 1e6).toFixed(1)} m²)`);
  b.infoLine('Height at the wall', `${Math.round(k.zR(0) + 60)} mm above the ground, with the flashing`);
  b.infoLine('Rafters', `${k.twin > 1 ? '2 × ' : ''}45 × ${hS} c/c ${Math.round(s)} mm, front beam 2 × 45 × ${HB}`);
}

function texts(k) {
  const { b, p, X, D, onDeck, zP, zb } = k, m2 = (2 * X * D) / 1e6;
  reportPreliminary(b);
  reportPermit(b, { m2, ridge: 0, extension: true });
  b.message(p.houseRoof === 'eaves' ? 'warning' : 'info', 'Snow sliding from the roof of the house breaks a roof of multiwall sheet: fit snow guards (snörasskydd) on the house over the whole width of the veranda, and check the sheet\'s own load table for the snow in the info.', 'snow.slide');
  b.message('info', 'Order the sliding glass as a system with toughened or laminated safety glass, after the frame stands and the openings are measured. The glass does not carry anything: leave the play that the supplier asks under the front beam.');
  b.message('info', 'Room under the eaves: the veranda has to fit under the eaves or against the wall below the windows upstairs; keep every escape window free. Fix the ledger in the load-bearing structure and lead its flashing in behind the cladding of the house, never only sealed on it.');
  b.message('info', 'Unheated room for spring to autumn: keep the door and wall of the house insulated and closed. Ventilate low and high (grilles at the wall, sliding glass ajar) against heat and condensation; do not cover the air intakes, vents or drains of the house.');
  if (onDeck) doorstepMessage(b, k.zF);
  if (!onDeck) b.message('info', 'The concrete slab is only drawn for the shape and is not in the lists: a structural engineer sizes it for your ground, with a fall away from the house and frost protection.');
  b.message('info', 'Fire: a veranda closer than 8 m to the neighbour\'s building or 4.5 m to the boundary needs a check by the municipality. Electrics are work for a registered electrical installer.', 'permit.fire');
  if (onDeck) b.article('mouseMesh', Math.ceil(((2 * X + 2 * D) * 0.4) / 1000), 'under the floor, against mice');
  b.size('front', [-X, -D, 0], [X, -D, 0], 'h', 'lower', 0);
  b.size('front', [-X, -D, zP], [-X, -D, zb], 'v', 'left', 0);
  b.size('side', [0, -D, 0], [0, 0, 0], 'h', 'lower', 0);
  if (onDeck) b.step('Dig and cast the footings to frost-free depth, the post bases level. Build the frame of the floor: beams, joists and rim, no boards yet.');
  else b.step('Let the engineer design the slab and have it cast, with a fall of 1:100 away from the house.');
  b.step('Open the cladding of the house, find the studs and fix the two wall studs in them. Set the posts plumb in their bases and prop them.');
  if (onDeck) b.step('Screw the sill rails together and set them between the posts, their top level with the floor to come. Screw them from inside the floor frame: under the boards you cannot reach these screws. Then lay the boards of the floor.');
  b.step('Lift the front beam on the posts and screw it down, check the diagonals. Fix the ledger in the studs of the house and tuck the flashing in behind the cladding.');
  b.step('Lay the rafters from the ledger over the front beam: seams of the sheets exactly on the middle of a rafter. Brackets at both ends, the blocking between them on the front beam, then the crossed straps under the rafters, pulled tight.');
  b.step('Lay the sheets with the UV side up and the channels in the direction of the fall, tape on both ends, 3 mm of play per metre. Cover profiles on the seams, flashing at the wall.');
  b.step('Side head rails, triangles of multiwall sheet with their grilles. Paint the timber before the glass goes in.');
  b.step('Measure the openings, order the sliding glass and let it be fitted to the supplier\'s instructions. Gutter and downpipe are not in the lists.');
}
