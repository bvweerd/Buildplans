// Cupboard under an existing staircase: pull-out units on castors under the low part and a fixed cupboard with doors under the high
// part. One front of upright boards closes the whole triangle; every top is sawn along the stairs. Nothing hangs on the stairs.
import { orderHouseFixings } from './fixings.js';
import { rad } from '../../core/geo.js';
import { axes, cornerCleat, distribution, layer, panel, pocket } from '../../blocks/basis.js';
import { boxBoards } from '../../blocks/boardBox.js';
import { tongueBoards } from '../../blocks/boarded.js';
import { brace } from '../../blocks/brace.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { handleParameter, pull } from '../../blocks/pull.js';

const P = 45, F = 70, T = 21, R = 22, RW = 95, LOW = 12, GAP = 4;       // posts, front boards, rails 22 × 95, play above the floor and between fronts
const WHEEL = 75, BEAM = 45, LEDGE = 17, ROUGH = { groups: ['panel'] };     // LEDGE: how far a front lies over the post it shares

export default {
  id: 'understairsCupboard', name: 'Cupboard and pull-out units under the stairs', sv: 'Förvaring under trappan med utdragsvagnar', category: 'Stairs, walls & floors', outside: false,
  description: 'Uses the whole triangle under a staircase: shelves on castors that roll out sideways under the low part, a cupboard with doors under the high part, behind one front of upright boards that follows the stairs.',
  parameters: [
    number('height', 'Height under the stairs at the high end', 1100, 2500, 2000, { hint: 'from the floor to the underside of the stairs, where the cupboard ends' }),
    { id: 'pitch', label: 'Pitch of the stairs', group: 'Dimensions', type: 'number', unit: '°', min: 32, max: 45, step: 1, defaultValue: 38, hint: 'hold a level and a protractor against the underside of the stairs' },
    number('depth', 'Depth (width of the stairs)', 600, 1100, 850, { hint: 'from the front of the stairs to the wall behind it' }),
    { id: 'units', label: 'Pull-out units', group: 'Layout', type: 'number', min: 1, max: 4, step: 1, defaultValue: 2 },
    number('highest', 'Highest pull-out unit', 800, 1200, 1100, { group: 'Layout', hint: 'above this comes the cupboard: a taller unit tips over when it is pulled out' }),
    number('shelfGap', 'Distance between the shelves', 250, 450, 330, { group: 'Layout' }),
    { id: 'coats', label: 'Coat rail in the tallest compartment', group: 'Layout', type: 'tick', defaultValue: true, isVisible: (p) => p.height >= 1400 },
    { id: 'openEnd', label: 'High end stands free', group: 'Layout', type: 'tick', defaultValue: false, hint: 'boards on the end; without it the cupboard ends against a wall' },
    { ...boxBoards('only the shelves; sand them'), label: 'Shelf boards', defaultValue: '22x120' },
    finishParameter('none', { hint: 'the calculated amount covers all timber; painting only the front takes about a third' }),
    handleParameter(),
  ],
  groups: () => ['structural', 'planed', 'tongueGroove', 'panel'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const c = layout(p, b);
    // the cupboard first: the boards of its partition are screwed on from the side where the units roll in later
    if (c.doors) cupboard(c);
    filler(c);
    for (const [i, q] of c.carts.entries()) cart(c, q, i);
    orderHouseFixings(b);
    info(c);
  },
};

/** Sizes. A: u from the foot of the stairs, v from the front into the depth, z up; top(u): upper edge of the fronts, 10 mm under the stairs. */
function layout(p, b) {
  const tan = Math.tan(rad(p.pitch)), L = p.height / tan, top = (u) => u * tan - 10, uLow = 340 / tan;
  const rest = p.height - p.highest, want = rest < 60 ? 0 : Math.max(520, rest / tan), wide = L - want - uLow < 400 ? 0 : want, doors = Math.ceil((wide - P) / 640), bw = doors ? (wide - P) / doors - P : 0;
  const x = (j) => L - P - (doors - j) * (bw + P), end = doors ? x(0) + LEDGE : L - 2, zone = end - uLow;
  const most = Math.max(1, Math.floor(zone / 380)), least = Math.ceil(zone / 800), n = Math.min(most, Math.max(least, p.units));
  if (n !== p.units) b.adjusted(`${n} pull-out ${n === 1 ? 'unit' : 'units'} used: a unit is 380 to 800 mm wide.`);
  if (want && !wide) b.adjusted(`No room for a cupboard beside the units: the highest unit is ${Math.round(p.height - 10)} mm high.`);
  const carts = Array.from({ length: n }, (_, i) => ({ f0: uLow + (i * zone) / n + GAP / 2, f1: uLow + ((i + 1) * zone) / n - GAP / 2, last: i === n - 1 }));
  return { p, b, A: axes(b, { o: [-L / 2, -p.depth / 2, 0] }), tan, L, top, uLow, doors, bw, x, end, carts, D: p.depth - 20, cos: Math.cos(rad(p.pitch)) };
}

/** Upright board front with a sloping top between u0 and u1, screwed from behind through rails: [z0, z1] level, 'slope' along the top. */
function front(c, { name, u0, u1, r0, r1, levels, visible = 'front' }) {
  const { A, top, tan, cos, p } = c, h = RW / cos, slope = (u) => top(u) - 25, boards = distribution(u0, u1, 118, 0, 'equal'), z = LOW;
  for (const q of boards) A.part(`${name} board`, '21x118', [[q.a0, z], [q.a1, z], [q.a1, top(q.a1)], [q.a0, top(q.a0)]].map(([u, zz]) => [u, -T, zz]), [0, 1, 0], [0, 0, 1], { groups: ['planed'], rip: q.rip, ripCuts: q.rip ? 1 : 0, visible, angleB: p.pitch, remark: 'top sawn along the stairs' });
  const rails = levels.map(([z0, z1]) => { A.block(`${name} rail`, '22x95', [r0, 0, z0], [r1, R, z1], ROUGH); return () => [z0, z1]; });
  A.part(`${name} top rail`, '22x95', [[r0, slope(r0) - h], [r1, slope(r1) - h], [r1, slope(r1)], [r0, slope(r0)]].map(([u, zz]) => [u, 0, zz]), [0, 1, 0], [1, 0, tan], { ...ROUGH, angleA: p.pitch, angleB: p.pitch, remark: 'along the stairs, ends cut plumb' });
  rails.push((u) => [slope(u) - h, slope(u)]);
  for (const q of boards) {
    const lo = Math.max(q.a0, r0) + 14, hi = Math.min(q.a1, r1) - 14;
    if (hi < lo) continue;
    for (const f of rails) for (const [u, k] of hi - lo > 24 ? [[lo, 0.3], [hi, 0.7]] : [[(lo + hi) / 2, 0.3], [(lo + hi) / 2, 0.7]]) {
      const [z0, z1] = f(u);
      A.screw([u, R, z0 + k * (z1 - z0)], [0, -1, 0], { through: R, receive: T, insertion: 13, type: 'woodScrew', label: 'rail–front board (from behind)' });
    }
  }
  return { slope: (u) => [slope(u) - h, slope(u)] };
}

/** Fixed front in the lowest corner, on a batten that is screwed to the floor. */
function filler({ b, A, tan, top, uLow, p }) {
  b.newUnit();
  b.begin('Front in the low corner', 'boards on a batten on the floor and a lath along the stairs; fixed');
  const u0 = 47 / tan, u1 = uLow - GAP / 2, a = 72 / tan, boards = distribution(u0, u1, 118, 0, 'equal'), l0 = 190 / tan;
  A.block('Floor batten', '45x45', [a, 0, 0], [u1 - 10, P, P], { remark: 'screwed to the floor behind the front' });
  const h = 43 / Math.cos(rad(p.pitch)), s = (u) => top(u) - 15;
  A.part('Lath along the stairs', '21x43', [[l0, s(l0) - h], [u1 - 10, s(u1 - 10) - h], [u1 - 10, s(u1 - 10)], [l0, s(l0)]].map(([u, z]) => [u, 0, z]), [0, 1, 0], [1, 0, tan], { angleA: p.pitch, angleB: p.pitch });
  for (const q of boards) {
    A.part('Corner front board', '21x118', [[q.a0, LOW], [q.a1, LOW], [q.a1, top(q.a1)], [q.a0, top(q.a0)]].map(([u, z]) => [u, -T, z]), [0, 1, 0], [0, 0, 1], { groups: ['planed'], rip: q.rip, ripCuts: q.rip ? 1 : 0, visible: 'front', angleB: p.pitch, remark: 'top sawn along the stairs' });
    for (const u of [Math.max(q.a0 + 16, a + 12), Math.min(q.a1, u1 - 10) - 14]) {
      if (top(u) > 40) A.screw([u, P, 28], [0, -1, 0], { through: P, receive: T, insertion: 13, type: 'woodScrew', label: 'floor batten–front board (from behind)' });
      if (u > l0 + 10) A.screw([u, 21, s(u) - h / 2], [0, -1, 0], { through: 21, receive: T, insertion: 13, type: 'woodScrew', label: 'lath–front board (from behind)' });
    }
  }
  for (const f of [0.25, 0.85]) A.hole([a + f * (u1 - 10 - a), P / 2, P], [0, 0, -1], { d: 6, L: P, label: 'structural screw 6 × 90 into the floor (look for pipes first)' });
  b.end();
}

/** Pull-out unit: two flat beams on fixed castors, four posts, side rails, shelves on cleats, and its piece of the front. */
function cart(c, { f0, f1, last }, i) {
  const { p, b, A, D, top } = c, r0 = f0 + 10, r1 = last && c.doors ? c.x(0) - 20 : f1 - (last ? 25 : 10), z0 = WHEEL, zb = z0 + BEAM, t = p.board === '21x118' ? 21 : 22;
  const pu = [r0 + R, r1 - R - P], y0 = R, y1 = D - R, tall = top((r0 + r1) / 2), levels = [];
  b.begin(`Pull-out unit ${i + 1}`, 'shelves on fixed castors that roll straight out, with a piece of the front');
  b.newUnit();
  const mid = tall > 800 ? [[tall / 2 - 40, tall / 2 - 40 + RW]] : [];
  b.begin(`Front of unit ${i + 1}`, 'boards screwed on their rails from behind, before the posts come on');
  const f = front(c, { name: 'Front', u0: f0, u1: f1, r0, r1, levels: [[z0, z0 + RW], ...mid] });
  pull(b, { pos: A.p((f0 + f1) / 2, -T, Math.min(top(f0) - 90, 850)), n: A.d(0, -1, 0), as: A.d(1, 0, 0) });
  b.end();
  // beams on castors
  for (const v of [y0, y1 - RW]) {
    A.block('Castor beam', '45x95', [r0 + R, v, z0], [r1 - R, v + RW, zb], { remark: 'flat, the castors go under it' });
    for (const u of [r0 + R + 25, r1 - R - 25]) b.hardware({ id: 'castorFixed50', pos: A.p(u, v + RW / 2, z0), n: [0, 0, -1], as: A.d(0, 1, 0), size: [60, 40, 6], label: 'fixed castor 50 mm', explanation: 'rolls only in and out; screws 5 × 35 up into the beam' });
  }
  // posts with their tops along the stairs
  for (const u of pu) for (const v of [y0, y1 - P]) {
    const s = (x) => f.slope(x)[1] - 4;
    A.part('Unit post', '45x45', [[u, zb], [u + P, zb], [u + P, s(u + P)], [u, s(u)]].map(([x, z]) => [x, v, z]), [0, 1, 0], [0, 0, 1], { angleB: p.pitch, remark: 'top sawn along the stairs' });
    for (const d of [-9, 9]) A.screw([u + P / 2 + d, v + P / 2 + d, z0], [0, 0, 1], { through: BEAM, receive: 200, insertion: 55, type: 'structuralScrew5', label: 'castor beam–post (from below)' });
  }
  const at = (z) => [z + 0.28 * RW, z + 0.72 * RW];
  for (const u of pu) for (const [rail, zs] of [['bottom rail', at(z0 + 38).map((z) => Math.min(z, z0 + RW - 10))], ['top rail', null], ...mid.map((m) => ['middle rail', at(m[0])])]) {
    const pts = Array.isArray(zs) ? zs.map((/** @type {number} */ z) => [u + P / 2 + 8, z]) : [[u + 12, 0.35], [u + P - 12, 0.6]].map(([x, k]) => { const [lo, hi] = f.slope(x); return [x, lo + k * (hi - lo)]; });
    for (const [x, z] of pts) A.screw([x, y0 + P, z], [0, -1, 0], { through: P, receive: R, insertion: 15, type: 'woodScrew', label: `post–${rail} of the front (from inside)` });
  }
  rear(c, { r0, r1, y1, z0, mid, f, pu });
  // bottom boards along the unit, between the posts
  for (const q of distribution(r0 + R, r1 - R, p.board === '21x118' ? 118 : 120, 2, 'equal')) {
    A.block('Bottom board', p.board, [q.a0, y0 + P + 2, zb], [q.a1, y1 - P - 2, zb + t], { rip: q.rip, ripCuts: q.rip ? 1 : 0, ...(p.board === '21x118' ? {} : ROUGH) });
    for (const v of [y0 + 72, y1 - 72]) for (const k of q.a1 - q.a0 < 70 ? [0.5] : [0.2, 0.8]) A.screw([q.a0 + k * (q.a1 - q.a0), v, zb + t], [0, 0, -1], { through: t, receive: BEAM, insertion: 28, type: 'woodScrew', label: 'bottom board–castor beam' });
  }
  sideRails(c, { r0, r1, y0, y1, z0, pu, zb: zb + t, t, levels, low: top(r0) });
  b.end();
  const wide = pu[1] + P - pu[0], kg = 12 + 0.02 * tall;
  b.tilt({ name: 'a push against the top of a pulled-out unit (loaded low)', P: 60, armLoad: top(r1), armWeight: (r1 - r0) / 2 - R - 25, kg, extraKg: 15 + (levels.length + 1) * 6, advice: 'Choose a lower highest unit or fewer, wider units.' });
  b.bending({ name: 'Shelf of a pull-out unit (15 kg)', L: wide, t, w: 118, n: 2, P: 150, duration: 'long' });
}

/** Back of a unit: the same rails as in front, without boards. */
function rear({ A, tan, p }, { r0, r1, y1, z0, mid, f, pu }) {
  for (const [z, name] of [[z0, 'Rear rail'], ...mid.map((m) => [m[0], 'Rear rail'])]) A.block(/** @type {string} */ (name), '22x95', [r0, y1, z], [r1, y1 + R, /** @type {number} */ (z) + RW], ROUGH);
  A.part('Rear top rail', '22x95', [[r0, f.slope(r0)[0]], [r1, f.slope(r1)[0]], [r1, f.slope(r1)[1]], [r0, f.slope(r0)[1]]].map(([u, z]) => [u, y1, z]), [0, 1, 0], [1, 0, tan], { ...ROUGH, angleA: p.pitch, angleB: p.pitch });
  for (const u of pu) {
    const spots = [[u + 14, z0 + 60], [u + P - 14, z0 + 80], ...mid.flatMap((m) => [[u + 14, m[0] + 28], [u + P - 14, m[0] + 67]]), ...[[u + 14, 0.35], [u + P - 14, 0.6]].map(([x, k]) => [x, f.slope(x)[0] + k * (f.slope(x)[1] - f.slope(x)[0])])];
    for (const [x, z] of spots) A.screw([x, y1 + R, z], [0, -1, 0], { through: R, receive: P, insertion: 32, type: 'woodScrew', label: 'rear rail–post' });
  }
}

/** Side rails outside the posts; every shelf lies on them, with a lath above it that keeps things in. */
function sideRails({ p, b, A }, { r0, r1, y0, y1, z0, pu, zb, t, levels, low }) {
  const rail = (name, size, s, z, h) => {
    const th = size === '21x43' ? T : R, ua = s < 0 ? r0 + R - th : r1 - R;
    A.block(name, size, [ua, y0, z], [ua + th, y1, z + h], size === '21x43' ? {} : ROUGH);
    const rows = z < z0 + BEAM ? [[10, 0.5], [27, 0.84]] : [[10, 0.28], [27, 0.72]];      // the bottom rail also lies against the castor beam
    for (const v of [y0 + 4, y1 - P + 4]) for (const [dv, k] of rows) A.screw([s < 0 ? ua : ua + th, v + dv, z + k * h], [-s, 0, 0], { through: th, receive: P, insertion: 32, type: 'woodScrew', label: 'side rail–post' });
  };
  for (const s of [-1, 1]) {
    rail('Side rail', '22x95', s, z0 + 20, RW);
    for (const v of [y0 + 20, y0 + 72, y1 - 72, y1 - 20]) A.screw([s < 0 ? r0 : r1, v, z0 + 33], [-s, 0, 0], { through: R, receive: 200, insertion: 38, type: 'woodScrew', label: 'side rail–castor beam' });
  }
  for (const s of [-1, 1]) if (low > zb + 190) rail('Guard lath', '21x43', s, zb + 70, 43);
  const S = axes(b, { o: A.p(0, 0, 0), u: A.d(0, 1, 0), v: A.d(1, 0, 0) });
  for (let z = zb + p.shelfGap; low - z > 200; z += p.shelfGap) {
    levels.push(z);
    const cleats = [-1, 1].map((s) => { rail('Side rail', '22x95', s, z - RW, RW); rail('Guard lath', '21x43', s, z + t + 60, 43); return cornerCleat(S, { name: 'Shelf cleat', u0: y0 + P + 3, u1: y1 - P - 3, v: s < 0 ? r0 + R : r1 - R, side: -s, z, outside: false, receive: R, label: 'shelf cleat–side rail (+ glue)' }); });
    for (const q of distribution(y0 + P + 3, y1 - P - 3, p.board === '21x118' ? 118 : 120, 3, 'equal')) {
      A.block('Shelf board', p.board, [r0 + R, q.a0, z], [r1 - R, q.a1, z + t], { rip: q.rip, ripCuts: q.rip ? 1 : 0, visible: 'upper', ...(p.board === '21x118' ? {} : ROUGH) });
      for (const k of cleats) for (const f of [0.2, 0.8]) k.lower(q.a0 + f * (q.a1 - q.a0), { receive: t, label: 'shelf cleat–shelf board (from below)' });
    }
  }
}

/** Fixed cupboard under the high part: frames, floor, shelves or coat rail, and overlay doors. */
function cupboard(c) {
  const { p, b, A, D, doors, bw, x, top, tan, cos } = c, ZB = 70, ZF = ZB + R, y1 = D, clearTop = 28;
  b.begin('Frames of the cupboard', 'front posts on cross rails, joined by rails along the front');
  const tops = [], rearPosts = [];
  for (let j = 0; j <= doors; j++) {
    const u = x(j), s = (q) => top(q) - clearTop + 20, zc = s(u) - F - 5; tops.push(zc);
    A.block('Front post', '45x70', [u, 0, 0], [u + P, F, s(u)]);
    A.block('Cross rail', '45x70', [u, F, 0], [u + P, y1, ZB], { remark: 'on the floor; pack out where it is not level' });
    for (const z of [20, 50]) b.screw({ pos: A.p(u + P / 2, F + 25, z), dir: A.d(0, -1, 0), through: 25, receive: 60, insertion: 38, type: 'skewScrew', label: 'cross rail–front post (pocket hole out of sight, + glue)' });
    // after the floor: the rear post stands on the boards, so nothing has to come from below
    rearPosts.push(() => {
      A.block('Rear post', '45x45', [u, y1 - P, ZF], [u + P, y1, s(u)], { remark: 'stands on the floorboards, above the cross rail' });
      A.block('Upper cross rail', '45x70', [u, F, zc], [u + P, y1 - P, zc + F]);
      // halfway between the heights of the head rail's screws, which come into the same post from the side
      const off = zc + F / 2 - (top(u + P + 25) - 65 - F / cos / 2), between = 10 - (((off % 20) + 20) % 20);
      pocket(A, { pos: [u + P, F + 25, zc + F / 2 + between], dir: [0, -1, 0], label: 'upper cross rail–front post', through: 25, receiveThickness: F });
      pocket(A, { pos: [u + P, y1 - P - 25, zc + F / 2], dir: [0, 1, 0], label: 'upper cross rail–rear post', through: 25, receiveThickness: P });
      for (const du of [11, 34]) b.screw({ pos: A.p(u + du, y1 - P / 2, ZF + 25), dir: [0, 0, -1], through: 25, receive: R + ZB, insertion: 38, type: 'skewScrew', label: 'rear post–floorboard and cross rail (pocket hole)' });
      A.hole([u + P / 2, y1 - P, s(u) - 150], [0, 1, 0], { d: 8, L: P, label: 'frame screw 7.5 × 100 through the rear post into the wall, packed out' });
    });
    for (const v of [F + 80, y1 - 160]) A.hole([u + P / 2, v, ZB], [0, 0, -1], { d: 6, L: ZB, label: 'structural screw 6 × 120 into the floor (look for pipes first)' });
    b.glue(2);
  }
  for (let j = 0; j < doors; j++) {
    const a = x(j) + P, e = a + bw, s = (u) => top(u) - 65, h = F / cos;
    A.block('Bottom front rail', '45x70', [a, 25, 0], [e, F, ZB]);
    A.part('Head rail', '45x70', [[a, s(a) - h], [e, s(e) - h], [e, s(e)], [a, s(a)]].map(([u, z]) => [u, 25, z]), [0, 1, 0], [1, 0, tan], { angleA: p.pitch, angleB: p.pitch, remark: 'along the stairs, behind the top of the door' });
    A.block('Floor strip', '22x95', [a, 25, ZB], [e, F, ZF], { ...ROUGH, rip: P, ripCuts: 1 });
    for (const [q, k] of [[a, 1], [e, -1]]) {
      pocket(A, { pos: [q + k * 25, F, 35 + k * 4], dir: [-k, 0, 0], label: 'bottom front rail–post', through: 25 });
      pocket(A, { pos: [q + k * 25, F, s(q + k * 25) - h / 2], dir: [-k, 0, 0], label: 'head rail–post', through: 25 });
    }
    const n = Math.max(2, Math.ceil(bw / 300));
    for (let i = 0; i < n; i++) A.screw([a + 40 + (i * (bw - 80)) / (n - 1), 47, ZF], [0, 0, -1], { through: R, receive: F, insertion: 30, type: 'woodScrew', label: 'floor strip–bottom front rail' });
    b.glue(4);
  }
  b.end();
  b.begin('Floor of the cupboard', 'boards on the cross rails');
  layer(A, { name: 'Floorboard', size: '22x120', s: [x(0), x(doors) + P], r: [F + 2, y1], surface: ZB, gap: 2, filter: /^cross rail/i, fastening: 'outside', label: 'floorboard–cross rail (inside the cupboard)', extra: ROUGH });
  b.end();
  b.begin('Rear posts of the cupboard', 'on the floor, with a cross rail at the top to every front post');
  for (const put of rearPosts) put();
  b.end();
  sides(c, tops[0]);
  for (let j = 0; j < doors; j++) { inside(c, j, tops[j], ZF); door(c, j); }
}

/** Boards between the cupboard and the pull-out units, a strip beside the last door and, when it stands free, a closed end. */
function sides({ p, b, A, D, x, doors, top, tan, cos }, zc) {
  b.begin('Partition', 'tongue-and-groove boards against the pull-out units');
  const E = axes(b, { o: A.p(x(0), 0, 0), u: [0, 0, 1], v: A.d(-1, 0, 0), w: A.d(0, 1, 0) });
  tongueBoards(E, { name: 'Partition board', size: '12x85', u: [2, zc + F], s: [R + 4, D], v: 0, supports: [F / 2 + 8, D - P / 2], depth: P, L: 40, visible: undefined, edgeLabel: 'inside the cupboard' });
  b.end();
  const xe = x(doors), o = p.openEnd ? T : 0;
  b.begin('High end', p.openEnd ? 'end boards screwed from the inside (+ glue), and a strip beside the door' : 'a strip beside the last door');
  if (p.openEnd) {
    const G = axes(b, { o: A.p(xe + P, 0, 0), u: A.d(0, 1, 0), v: A.d(1, 0, 0) });
    // beside the bottom front rail and the head rail no drill fits: a nail from outside there
    const low = top(xe) - 65 - F / cos - 75 * tan, screw = G.screw;
    G.screw = (at, ...rest) => (at[0] < F && (at[2] < 75 || at[2] > low) ? b.hole({ pos: G.p(at[0], T, at[2]), dir: G.d(0, -1, 0), d: 1.6, L: T + 22, label: 'finishing nail, punched in, beside the rails of the cupboard' }) : screw(at, ...rest));
    panel(G, { name: 'End board', size: '21x118', s: [0, D], r: [LOW, top(xe + P) - 5], surface: 0, side: 1, gap: 0, distribution: 'equal', visible: 'front', filter: /post/i, extra: { groups: ['planed'] } });
  }
  const u0 = xe + LEDGE + GAP, u1 = xe + P + o, zs = top(xe);
  A.block('End strip', p.openEnd ? '21x69' : '21x43', [u0, -T, LOW], [u1, 0, zs - 5], { rip: u1 - u0, ripCuts: 1, visible: 'front', remark: p.openEnd ? 'covers the end grain of the end boards' : 'scribe to the wall' });
  for (const z of [135, zs * 0.35, zs * 0.65, zs - 160]) A.screw([xe + 34, F, z], [0, -1, 0], { through: F, receive: T, insertion: 14, type: 'structuralScrew5', label: 'front post–end strip (from behind, + glue)' });
  b.glue(1);
  b.end();
}

/** Shelves on cleats between the frames, or a coat rail in the tallest compartment. */
function inside({ p, b, A, D, doors, bw, x, top }, j, zc, ZF) {
  const a = x(j) + P, e = a + bw, low = top(a) - 150, coats = p.coats && p.height >= 1400 && j === doors - 1;
  b.begin(`Inside of compartment ${j + 1}`, coats ? 'coat rail between the frames' : 'shelves on cleats');
  if (coats) {
    const zr = zc - 92;
    A.block('Rod (round rod ø33)', '33x33', [a + T, D / 2 - 16.5, zr - 16.5], [e - T, D / 2 + 16.5, zr + 16.5], { groups: ['dowelRod'] });
    for (const [u, s] of [[a, 1], [e, -1]]) {
      A.block('Rod batten', '21x95', [u, 25, zr - 47.5], [u + s * T, D, zr + 47.5]);
      for (const d of [-8, 8]) A.screw([u, D / 2 + d, zr], [s, 0, 0], { through: T, receive: 200, insertion: 39, type: 'woodScrew', label: 'rod batten–rod (from behind, + glue)' });
      for (const [v, dz] of [[37, 25], [57, -25], [D - 33, 25], [D - 13, -25]]) A.screw([u + s * T, v, zr + dz], [-s, 0, 0], { through: T, receive: P, insertion: 30, type: 'woodScrew', label: 'rod batten–post' });
    }
    b.glue(1);
  } else for (let z = ZF + p.shelfGap; low - z > 60; z += p.shelfGap) {
    for (const [u, s] of [[a, 1], [e, -1]]) {
      A.block('Shelf cleat', '21x43', [u, 25, z - 43], [u + s * T, D, z]);
      for (const [v, dz] of [[37, -12], [57, -31], [D - 33, -12], [D - 13, -31]]) A.screw([u + s * T, v, z + dz], [-s, 0, 0], { through: T, receive: P, insertion: 30, type: 'woodScrew', label: 'shelf cleat–frame (+ glue)' });
    }
    b.glue(2);
    layer(A, { name: 'Shelf board', size: p.board, s: [a, e], r: [25, D], surface: z, gap: 2, filter: /shelf cleat/i, visible: 'upper', label: 'shelf cleat–shelf board', extra: p.board === '21x118' ? {} : ROUGH });
  }
  b.end();
  if (!coats) b.bending({ name: 'Shelf in the cupboard (20 kg)', L: bw, t: 21, w: 118, n: 2, P: 200, duration: 'long' });
}

/** Overlay door of upright boards with rails and a brace behind them, hinged at its tall side. */
function door(c, j) {
  const { b, A, bw, x, top } = c, a = x(j) + P, e = a + bw, f0 = a - (P - LEDGE - GAP), f1 = e + LEDGE, r0 = a + 3, r1 = e - 3;
  const asm = b.begin(`Door ${j + 1}`, 'boards on rails with a brace; hinged at the tall side');
  b.newUnit();
  const mid = (75 + top(a)) / 2, levels = top(a) > 800 ? [[100, 100 + RW], [mid, mid + RW]] : [[100, 100 + RW]];
  const f = front(c, { name: 'Door', u0: f0, u1: f1, r0, r1, levels }), feet = [];
  for (const [z0, z1] of levels.length > 1 ? [[100 + RW, mid], [mid + RW, f.slope(r0)[0]]] : [[100 + RW, f.slope(r0)[0]]]) {
    if (z1 - z0 < 150) continue;
    const B = brace(A, { name: 'Door brace', size: '22x95', u0: r1, v0: z0, u1: r0, v1: z1, surface: 0, extra: ROUGH });
    feet.push({ z0, centre: B.centre, half: 47.5 * Math.hypot(1, (z1 - z0) / (r1 - r0)) });
    const ok = (u) => u > r0 + 20 && u < r1 - 20 && B.centre(u) > z0 + 12 && B.centre(u) < z1 - 12;
    for (const q of distribution(f0, f1, 118, 0, 'equal')) {
      // two per board, moved towards the middle of the door where the brace ends
      const m = (q.a0 + q.a1) / 2, to = Math.sign((f0 + f1) / 2 - m) || 1, at = [0, 5, 10, 15, 20, 25, 30].map((d) => m + to * d).find((u) => ok(u - 11) && ok(u + 11) && Math.abs(u - m) < (q.a1 - q.a0) / 2 - 18);
      if (at) for (const u of [at - 11, at + 11]) A.screw([u, R, B.centre(u)], [0, -1, 0], { through: R, receive: T, insertion: 13, type: 'woodScrew', label: 'brace–door board (from behind)' });
    }
  }
  // the cup Ø35 needs the bare door board: 30 mm clear above the foot of the brace beside it
  const above = (z) => { const q = feet.find((x) => x.z0 === z); return q ? q.centre(r1 - 35) + q.half + 30 : z + 60; };
  const zs = [above(100 + RW), ...(top(e) > 1500 ? [above(mid + RW)] : []), f.slope(e)[0] - 60];
  for (const z of zs) b.hardware({ id: 'cupHinge', leafId: asm, group: `door ${j + 1}`, pos: A.p(e, 37, z), n: A.d(-1, 0, 0), as: A.d(0, 1, 0), hingeAxis: [0, 0, 1], pin: A.p(f1, -T, 0), size: [50, 40, 12], label: 'hinge CLIP top BLUMOTION', explanation: 'mounting plate on the post, 37 mm from the front; cup Ø35 in the door board' });
  pull(b, { pos: A.p(f0 + 50, -T, Math.min(1050, top(f0) - 200)), n: A.d(0, -1, 0), as: [0, 0, 1] });
  b.end();
}

function info(c) {
  const { p, b, A, L, D, tan, carts, doors, bw } = c, H = p.height, far = L + 120;
  b.cladding({ name: 'Stairs (for orientation)', poly: [[-60, -60 * tan], [far, far * tan], [far, far * tan + 60], [-60, -60 * tan + 60]].map(([u, z]) => A.p(u, -T, z)), n: A.d(0, 1, 0), as: A.d(1, 0, tan), t: p.depth + T, colour: '#cfcfcf', kg: 0, seeThrough: 0.35 });
  b.size('front', A.p(0, 0, 0), A.p(L, 0, 0), 'h', 'lower', 0);
  b.size('front', A.p(L, 0, 0), A.p(L, 0, H), 'v', 'right', 0);
  b.size('side', A.p(0, -T, 0), A.p(0, p.depth, 0), 'h', 'lower', 0);
  b.text('front', A.p(300, 0, 60), `${p.pitch}°`);
  b.infoLine('Outside dimension (W × D × H)', `${Math.round(L)} × ${p.depth + T} × ${H} mm`);
  b.infoLine('Length along the floor', `${Math.round(L)} mm from the foot of the stairs to the high end`);
  b.infoLine('Pull-out units', `${carts.length} × ${Math.round(carts[0].f1 - carts[0].f0)} mm wide, ${D} mm deep`);
  if (doors) b.infoLine('Cupboard', `${doors} ${doors === 1 ? 'door' : 'doors'}, compartment ${Math.round(bw)} mm wide`);
  b.message('info', 'Measure at both ends and in the middle: old stairs and floors are seldom straight. Make a cardboard template of the slope and saw every top from it.');
  b.message('info', 'Fix nothing to the treads or into the side of the stairs. Open stairs let dust through: close the underside with boards first. Keep the electrical cabinet, water meter and stopcock reachable, and do not store anything flammable under your escape route.');
  b.message('info', 'Load the heavy things on the bottom of a pull-out unit and pull out one at a time. The units need a level, hard floor; keep as much free space in front of the stairs as a unit is deep.');
  b.step('Measure the pitch and the height under the stairs, make the cardboard template and try it over the whole length.');
  b.step('Lay all front boards side by side on the floor in the order of the drawing, draw the slope across them and number them: the grain then runs on from unit to door. Saw the tops.');
  b.step('Screw the boards of each front on their rails from behind, lying flat. Leave 4 mm between two fronts.');
  if (doors) b.step('Glue and screw the front posts on their cross rails, stand them in place, pack them level, join them with the front rails and head rails and screw the cross rails to the floor. Lay the floorboards, stand the rear posts on them above the cross rails, screw them down through pocket holes from the inside and to the wall, and fit the upper cross rails. Put in the partition and the shelves.');
  if (doors) b.step('Drill the hinge cups Ø35, 13 mm deep, hang the doors and set them with the hinge screws.');
  b.step('Build the pull-out units: posts on the castor beams from below, side rails, rear rails, then the shelves. Screw the front on last, through the posts from inside, so you can still shift it.');
  b.step('Screw the batten of the low corner to the floor, roll the units in and check that all gaps are equal. Then paint.');
}
