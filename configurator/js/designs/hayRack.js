// Hay rack for sheep or goats: hay box with upright slats, trough under it and a roof over both, open to eat from both long sides.
// Room per animal: SJVFS 2019:21 (sheep, reprint SJVFS 2023:34) chapter 3 table 1 and the goat rules in SJVFS 2023:35 (read
// 2026-12-26). They give no distance between bars; the gap here is our own choice: a muzzle goes in, a head or horn does not.
import { axes, bevelledSurface, distribution } from '../blocks/basis.js';
import { fits } from '../blocks/beam.js';
import { leverGeometry, leverInfo, leverParameters, leverStep, leverWheels } from '../blocks/leverWheel.js';
import { balance } from '../blocks/moving.js';
import { finishParameter, number, snowParameter } from '../blocks/parameters.js';
import { dripEdge, roofArticles, roofCovering } from '../blocks/roof.js';
import { rad } from '../core/geo.js';
import { snowShape } from '../core/loads.js';
import { bendingStrength, shopGrade } from '../core/strength.js';

const S = 45, YP = 350, PO = YP + S, PX = 95, TB = 20, FL = 28, ST = 34, SLAT = 70, YB = 190, BB = 22, PITCH = 10;
const Z_RIM = 230, Z_FLOOR = Z_RIM + 105, RIM = 195, OVER = 190, END = 120;                       // trough: floor 105 above the underside of the sides
const KV = { groups: ['structural'] }, PANEL = { groups: ['panel'] };
/** Metres of rack per animal: all eating at once. */
export const PLACE = { sheep: { label: 'adult sheep or growing lambs', m: 0.35 }, ewe: { label: 'ewes in the last two months before lambing', m: 0.45 }, goat: { label: 'goats', m: 0.35 } };

export default {
  id: 'hayRack', name: 'Hay rack', sv: 'Höhäck med tak', category: 'Animals', outside: true,
  description: 'Roofed hay rack for sheep or goats that eat from both long sides. Narrow gaps between smooth upright slats keep heads and horns out, and a trough catches what falls.',
  parameters: [
    { id: 'animal', label: 'Animals', group: 'Dimensions', type: 'choice', defaultValue: 'sheep', options: Object.entries(PLACE).map(([value, a]) => ({ value, label: a.label })) },
    number('length', 'Length', 1200, 2400, 1800, { step: 50 }),
    number('height', 'Height of the hay box', 950, 1250, 1050, { hint: 'top of the slats above the ground; higher for goats' }),
    number('gap', 'Largest gap between the slats', 40, 60, 50, { step: 5, hint: 'narrower wastes less hay; never wider than 60 mm for horned animals and lambs' }),
    snowParameter(), ...leverParameters('Standing on its runners'), finishParameter('none'),
  ],
  groups: () => ['structural', 'panel', 'deckingBoards_spruce'],
  fixMat: () => 'hotDipGalvanised',
  build(p, b) {
    const X = p.length / 2, ta = Math.tan(rad(PITCH)), ca = Math.cos(rad(PITCH)), sa = Math.sin(rad(PITCH)), zt = p.height;
    const zr = (/** @type {number} */ y) => zt + 320 + (PO - y) * ta;                                    // underside of the roof boards
    const q = (snowShape(PITCH) * Number(p.snow) + 0.25) * 1e-3 * (PO + OVER), Ls = 2 * X - PX;
    const hp = [95, 120, 145].find((h) => fits(h, S, Ls, q, 1.5, { grade: shopGrade(h, S, true), fmd: bendingStrength({ t: h, w: S, duration: 'medium', serviceClass: 3, outdoor: true }) })) ?? 145;
    const k = { b, p, X, ta, ca, sa, zt, zr, q, hp, Ls, yr: 700 };
    feet(k); trough(k); hayBox(k); roof(k);
    const m = balance(b);
    // pair on the trough sides beside the middle: with one end on the ground it cannot tip over;
    // the handle stays under the eaves and, leaning 43° at the start, clear of the left-hand post
    k.lever = p.wheels === 'lever' ? leverGeometry({ along: 0, dir: 1, faces: [[-YP, -1], [YP, 1]], past: 7, pivot: [-38, Z_RIM + 135], pegZ: Z_RIM + 32, lift: 80, handle: Math.min(900, zr(PO) - Z_RIM - 155, (X - PX - 110) / 0.68), width: 2 * k.yr }) : null;
    if (k.lever) leverInfo(b, k.lever, m, X - PX / 2);
    report(k);
    if (k.lever) leverWheels(b, k.lever, { moving: p.position === 'moving', store: [-600, k.yr + 300] });
  },
};

/** Underside of the roof plate on the high (−1) or low (1) side. */
const plateZ = (k, e) => k.zr(e > 0 ? YP : -YP + S) - k.hp;

/** End frames: two posts on a runner across the rack, supports for the top rails of the hay box. */
function feet(k) {
  const { b, X, zr, zt, yr, hp } = k;
  for (const s of [-1, 1]) {
    const A = axes(b, { o: [s * X, 0, 0], u: [-s, 0, 0], v: [0, 1, 0] });                                // u: inwards from the end
    b.begin('End frame', 'posts bolted to a runner, with a support for each top rail');
    A.block('Runner', '45x145', [PX, -yr, 0], [PX + S, yr, 145], { ...KV, chamfer: { direction: [0, 0, 1], size: 60 }, remark: 'on paving slabs; untreated, because animals gnaw: replace it when it rots' });
    for (const e of [-1, 1]) {
      const y0 = e > 0 ? YP : -PO;
      A.block(e < 0 ? 'High post' : 'Low post', '45x95', [0, y0, 0], [PX, y0 + S, zr(y0 + S) - 6], KV);
      for (const [y, z] of [[-1, 42], [1, 102]]) b.bolt({ pos: A.p(0, y0 + S / 2 + y, z), dir: A.d(1, 0, 0), clamp: PX + S, d: 10, label: 'post–runner' });
      A.block('Rail support', '45x70', [0, e * YB, zt - S - 70], [S, e * YP, zt - S], { ...KV, remark: 'carries the top rail of the hay box' });
      for (const z of [18, 50]) A.screw([S / 2, e * PO, zt - S - 70 + z], [0, -e, 0], { through: S, receive: 160, insertion: 55, type: 'structuralScrew5', label: 'post–rail support' });
      b.bolt({ pos: A.p(PX / 2, e * PO, plateZ(k, e) + hp - 55), dir: [0, -e, 0], clamp: 2 * S, d: 10, label: 'post–roof plate' });
      for (const u of [18, 77]) A.screw([u, e * (YP - S), plateZ(k, e) + 24], [0, e, 0], { through: S, receive: S, insertion: 35, type: 'structuralScrew5', label: 'roof plate–post' });
      for (const [u, z] of [[43, 45], [52, RIM - 45]]) b.bolt({ pos: A.p(u, e * PO, Z_RIM + z), dir: [0, -e, 0], clamp: 2 * S, d: 10, label: 'post–trough side' });
    }
    b.end();
  }
}

/** Trough: two sides, bearers between them and floor boards with drain gaps. */
function trough(k) {
  const { b, X } = k, yi = YP - S;
  b.begin('Trough', 'sides, bearers and floor: catches leaves and seeds, drains through the gaps');
  for (const e of [-1, 1]) b.block({ name: 'Trough side', section: '45x195', ...KV, min: [-X, e > 0 ? yi : -YP, Z_RIM], max: [X, e > 0 ? YP : -yi, Z_RIM + RIM], remark: 'round the top edges: throats rub over them' });
  const zb = Z_FLOOR - FL, xe = X - PX - S - 5 - S / 2, n = Math.ceil((2 * xe) / 600), bearers = Array.from({ length: n + 1 }, (_, i) => -xe + (i * 2 * xe) / n);
  for (const x of bearers) {
    b.block({ name: 'Trough bearer', section: '45x70', ...KV, min: [x - S / 2, -yi, zb - 70], max: [x + S / 2, yi, zb] });
    for (const e of [-1, 1]) for (const z of [-52, -18]) b.screw({ pos: [x, e * YP, zb + z], dir: [0, -e, 0], through: S, receive: 400, insertion: 55, type: 'structuralScrew5', label: 'trough side–bearer' });
  }
  for (const q of distribution(-yi + 2, yi - 2, 120, 3, 'equal')) {
    b.block({ name: 'Trough floor board', section: '28x120', groups: ['deckingBoards_spruce'], rip: q.rip, ripCuts: q.rip ? 1 : 0, min: [-X, q.a0, zb], max: [X, q.a1, Z_FLOOR], remark: 'untreated' });
    for (const x of bearers) for (const f of [0.25, 0.75]) b.screw({ pos: [x + (f > 0.5 ? 8 : -8), q.a0 + f * (q.a1 - q.a0), Z_FLOOR], dir: [0, 0, -1], through: FL, receive: 70, insertion: 42, type: 'structuralScrew5', label: 'trough floor–bearer' });
  }
  b.end();
  k.bearerGap = (2 * xe) / n;
}

/** Hay box: slats on the hay side of a flat top rail and a rail on the trough floor, closed ends. */
function hayBox(k) {
  const { b, p, X, zt } = k, n = Math.ceil((2 * X - p.gap) / (SLAT + p.gap) - 1e-9), g = (2 * X - n * SLAT) / (n + 1), m = Math.ceil(X / 200);
  k.gap = g;
  for (const e of [-1, 1]) {
    const A = axes(b, { o: [0, e * YB, 0], u: [1, 0, 0], v: [0, e, 0] });                               // v: from the hay outwards
    b.begin('Slatted side', 'upright slats with equal gaps, screwed on from the hay side');
    A.block('Top rail', '45x95', [-X, 0, zt - S], [X, 95, zt], { ...KV, remark: 'laid flat; round all edges' });
    A.block('Lower rail', '45x45', [-X, 0, Z_FLOOR], [X, S, Z_FLOOR + S], KV);
    for (const s of [-1, 1]) for (const v of [25, 70]) A.screw([s * (X - S / 2), v, zt], [0, 0, -1], { through: S, receive: 70, insertion: 50, type: 'structuralScrew5', label: 'top rail–rail support' });
    for (let i = 0; i < m; i++) A.screw([-X + 70 + (i * (2 * X - 140)) / (m - 1), S / 2, Z_FLOOR - FL], [0, 0, 1], { through: FL, receive: S, insertion: 27, type: 'deckScrew', label: 'trough floor–lower rail (from below)' });
    for (let i = 0; i < n; i++) {
      const u = -X + g + i * (SLAT + g);
      A.block('Slat', '34x70', [u, -ST, Z_FLOOR + 1], [u + SLAT, 0, zt - 2], { ...KV, remark: 'round all edges, no splinters' });
      for (const z of [Z_FLOOR + S / 2, zt - S / 2]) for (const d of [-1, 1]) A.screw([u + SLAT / 2 + d * 18, -ST, z + d * 7], [0, 1, 0], { through: ST, receive: S, insertion: 36, type: 'structuralScrew5', label: 'slat–rail (from the hay side)' });
    }
    b.end();
  }
  for (const s of [-1, 1]) {
    b.begin('Closed end', 'boards on the outside of the posts: they also keep the frame square');
    for (const q of distribution(Z_RIM, zt, 120, 0, 'equal')) {
      b.block({ name: 'End board', section: '22x120', ...PANEL, rip: q.rip, ripCuts: q.rip ? 1 : 0, min: [s > 0 ? X : -X - BB, -PO, q.a0], max: [s > 0 ? X + BB : -X, PO, q.a1], remark: 'planed side out, round the edges' });
      for (const e of [-1, 1]) for (const f of [0.25, 0.75]) b.screw({ pos: [s * (X + BB), e * (YP + S / 2 + (f > 0.5 ? 5 : -5)), q.a0 + f * (q.a1 - q.a0)], dir: [-s, 0, 0], through: BB, receive: PX, insertion: 38, type: 'structuralScrew5', label: 'end board–post' });
      if (q.a1 > zt - S - 60) for (const e of [-1, 1]) for (const y of [YB + 30, YB + 110]) b.screw({ pos: [s * (X + BB), e * y, Math.max(q.a0 + 20, zt - S - 35)], dir: [-s, 0, 0], through: BB, receive: S, insertion: 32, type: 'deckScrew', label: 'end board–rail support' });
    }
    b.end();
  }
}

/** Lean-to roof: two plates between the end frames and boards straight down the slope. */
function roof(k) {
  const { b, X, ca, sa, zr, hp } = k, x1 = X + END, ya = -PO - OVER, ye = PO + OVER, L = (ye - ya) / ca, d = [0, ca, -sa], n = [0, sa, ca];
  const Q = bevelledSurface([0, ya, zr(ya)], d, n), sOf = (y) => (y - ya) / ca;
  b.begin('Roof', 'boards on two plates, roofing felt and drip edge');
  for (const e of [-1, 1]) b.block({ name: e < 0 ? 'High roof plate' : 'Low roof plate', section: `45x${hp}`, ...KV, min: [-x1 + 10, e > 0 ? YP - S : -YP, plateZ(k, e)], max: [x1 - 10, e > 0 ? YP : -YP + S, plateZ(k, e) + hp], chamfer: { direction: [0, 0, -1], size: 40 }, remark: 'crown upwards' });
  for (const q of distribution(-x1, x1, 120, 0, 'full')) {
    b.part({ name: 'Roof boarding (råspont)', section: '20x120', ...PANEL, works: true, rip: q.rip, ripCuts: q.rip ? 1 : 0, poly: [Q(0, q.a0), Q(0, q.a1), Q(L, q.a1), Q(L, q.a0)], n, as: d, length: L, remark: 'tongue and groove, down the slope' });
    const lo = Math.max(q.a0, -x1 + 10) + 12, hi = Math.min(q.a1, x1 - 10) - 12;
    for (const e of [-1, 1]) for (const x of hi - lo > 30 ? [lo + 5, hi - 5] : [(lo + hi) / 2]) b.screw({ pos: Q(sOf(e * (YP - S / 2)), x, TB), dir: n.map((v) => -v), through: TB, receive: hp, insertion: 35, type: 'deckScrew', label: 'roof board–roof plate (under the felt)' });
  }
  roofCovering(b, Q, { kind: 'capSheet', s0: -5, s1: L + 5, x0: -x1 - 5, x1: x1 + 5, h: TB, n });
  k.m2 = (2 * x1 * L) / 1e6;
  roofArticles(b, 'capSheet', k.m2);
  dripEdge(b, Q, { s0: -5, s1: L + 5, x0: -x1 - 5, x1: x1 + 5, hTop: TB + 3, flap: 40, edges: ['begin', 'end', 'left', 'right'], dir: d });
  b.end();
  Object.assign(k, { x1, ya, ye, zTop: Q(0, 0, TB)[2] });
}

function report(k) {
  const { b, p, X, zt, zr, zTop, x1, ya, ye, gap, yr } = k, a = PLACE[p.animal] ?? PLACE.sheep;
  const once = 2 * Math.floor((2 * X) / 1000 / a.m + 1e-6), kg = Math.round(((2 * (YB - ST) * (zt - Z_FLOOR) * 2 * X) / 1e9) * 70);
  b.bending({ name: 'Slat (an animal pushes or stands up against it, 50 kg)', L: zt - S - Z_FLOOR - S, t: ST, w: SLAT, P: 500 });
  b.bending({ name: 'Top rail (100 kg pushes against it)', L: 2 * X - S, t: 95, w: S, P: 1000 });
  b.bending({ name: 'Trough floor (a goat of 80 kg stands in it)', L: k.bearerGap, t: FL, w: 120, P: 800 });
  b.bending({ name: 'Roof plate (snow)', L: k.Ls, t: k.hp, w: S, P: 0.625 * k.q * k.Ls, duration: 'medium' });
  b.bending({ name: 'Roof boards (snow)', L: 2 * YP, t: TB, w: 1000, P: 0.625 * (k.q / (PO + OVER)) * 1000 * 2 * YP, duration: 'medium' });
  b.tilt({ name: 'animals push with 45 kg against the top of the hay box', P: 450, armLoad: zt, armWeight: yr, advice: 'Peg the runners to the ground.' });
  b.anchorScrews(16); b.article('groundPeg', 4, 'one at every end of the runners, driven in beside them and screwed on: the wind can lift or tip an empty rack');
  b.infoLine('Outside dimension (L × W × H)', `${2 * x1} × ${Math.round(Math.max(2 * yr, ye - ya))} × ${Math.round(zTop)} mm`);
  b.infoLine('Eating places', `${once} animals at once (${a.m.toFixed(2)} m each, both sides)`);
  b.infoLine('Gap between the slats', `${Math.round(gap)} mm, the same everywhere`);
  b.infoLine('Hay', `approx. ${kg} kg of loose hay, filled over the high side: opening ${Math.round(plateZ(k, -1) - zt)} mm`);
  b.message('info', 'Heads and horns: a gap of 40–60 mm lets a muzzle in and keeps the head out. The rules we read give no number; this is our own choice. Check with your smallest lamb or kid and the thinnest horn, and never leave out a slat.');
  if (k.lever) b.message('info', 'Move the rack only when it is empty and the animals are in another field. Take the levers and pins away straight after, press the plugs into the holes and peg the runners to the ground again.');
  b.message('info', 'Hang no hay net in or beside the rack: feet and horns get caught in it.');
  b.message('info', 'Place it level on paving slabs or gravel, at least 2 m clear of walls on both long sides (SJVFS 2023:34 for sheep). Clean the trough every day: wet or mouldy hay makes animals ill.');
  b.message('info', 'All timber is untreated because animals gnaw on it. Use no paint or oil where they can reach.');
  b.size('front', [-X - BB, 0, 0], [X + BB, 0, 0], 'h', 'lower', 0);
  b.size('front', [x1, 0, 0], [x1, 0, Z_RIM + RIM], 'v', 'right', 0);
  b.size('front', [x1, 0, Z_RIM + RIM], [x1, 0, zt], 'v', 'right', 0);
  b.size('front', [-x1, 0, 0], [-x1, 0, zTop], 'v', 'left', 0);
  b.size('side', [0, -yr, 0], [0, yr, 0], 'h', 'lower', 0);
  b.size('side', [0, -PO, 0], [0, PO, 0], 'h', 'lower', 1);
  b.size('side', [0, ye, 0], [0, ye, zr(ye)], 'v', 'right', 0);
  b.size('side', [0, ya, 0], [0, ya, zt], 'v', 'left', 0);
  b.step('Bolt two posts to each runner and screw a rail support to the inside of each post. Saw off bolts that stick out past the nuts.');
  b.step('Screw the bearers between the trough sides and the floor boards on them, 3 mm apart.');
  b.step('Round the edges of the slats. Lay both rails of each side flat on the floor and screw the slats on with a spacer between them. Screw the sides to the trough floor from below.');
  b.step('Bolt the trough between the end frames and screw the top rails on their supports.');
  if (k.lever) b.step('Drill two holes Ø20 square through each trough side at the drawn places and press plugs into both sides.');
  b.step('Screw the end boards on. Feel along every edge with your hand: no splinter, screw point or sharp corner where animals eat.');
  b.step('Bolt the roof plates to the posts, screw the boards on down the slope and nail on the drip edge and the roofing felt.');
  b.step('Set the rack level, drive the pegs in at the ends of the runners and screw them on.');
  if (k.lever) {
    leverStep(b, k.lever);
    b.step('To move the rack with two people: pull the pegs out and take the plugs out. Put the two lower pins through the trough sides first, they are the stops. Hang a lever on each side with its pin, the handles leaning to the left, and secure the pins with their linch pins. Pull the handles up and to the right until the levers rest against the stops.');
    b.step('Lay the rope round the two posts at the right-hand end, under the trough, lift that end a little and pull; the other person steadies the rack. Go straight up or down a slope, never across it.');
  }
}
