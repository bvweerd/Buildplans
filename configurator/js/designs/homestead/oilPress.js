// Bench for pressing oil from rapeseed and sunflower seed at home. The press itself (screw, barrel, heated nozzle) is bought; the
// bench gives it what it lacks: a heavy table, a block that lifts it above the jar, a seed hopper, and a place to let oil settle and filter.
import { axes, distribution } from '../../blocks/basis.js';
import { boardBox, liftLid } from '../../blocks/boardBox.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { boxShape, roundShape } from '../../blocks/roundShape.js';
import { SLOTS, workTable } from '../../blocks/workTable.js';

const Y = 300, UP = 95, ARM = 70, VP = 40, VU = 140;                 // half the depth; upright 45 × 95; shelf arm; centre lines of press and upright
const SHELF = [-90, Y], BLOCK = 145, LAYERS = 4, HOP = 125, OIL = '#d9a520', STEEL = '#b9bec3';
const PRESS = {
  hand: { label: 'hand-cranked, ± 1.7 kg of seed per hour', shelf: 480, left: 425, output: '± 0.5 l of rapeseed oil per hour' },
  electric: { label: 'electric, ± 3 kg of seed per hour', shelf: 620, left: 470, output: '± 1 l of rapeseed oil per hour' },
};

export default {
  id: 'oilPress', name: 'Oil pressing bench with hopper and filter rack', sv: 'Oljepressbänk med frötratt och filterställ', category: 'Kitchen & dining', outside: false,
  description: 'For cold-pressing your own rapeseed and sunflower seed: a heavy bench round a bought oil press, with a seed hopper above it, a tray for the press cake, a shelf where the oil settles and a rack for filter funnels.',
  parameters: [
    { id: 'press', label: 'Oil press (bought)', group: 'Layout', type: 'choice', defaultValue: 'hand', options: Object.entries(PRESS).map(([value, k]) => ({ value, label: k.label })), hint: 'the screw, barrel and nozzle cannot be made at home' },
    number('width', 'Width', 900, 1500, 1000),
    number('height', 'Height of the worktop', 750, 950, 850, { hint: 'turning a crank is easiest with the shaft at elbow height, ± 250 mm above the top' }),
    { id: 'funnels', label: 'Filter funnels', group: 'Layout', type: 'number', min: 1, max: 4, step: 1, defaultValue: 3 },
    { id: 'hopper', label: 'Seed hopper', group: 'Layout', type: 'tick', defaultValue: true, isVisible: (/** @type {any} */ p) => p.press === 'hand', hint: 'feeds the press by itself; without it you refill a small funnel' },
    finishParameter('none'),
  ],
  groups: () => ['structural', 'planed', 'batten'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const k = PRESS[p.press] ?? PRESS.hand, hand = k === PRESS.hand, X = p.width / 2, H = p.height, A = axes(b), zs = H + k.shelf;
    workTable(b, { X, Y, H, over: 0, name: 'Worktop', topGroups: ['structural'] });
    rack(b, A, { X, zs, H });
    const up = X - 140;
    if (hand) handPress(b, A, { X, H, up, hose: p.hopper ? zs : 0 }); else electricPress(b, { X, H });
    if (hand && p.hopper) seedHopper(b, A, { up, z: zs + 45 });
    const most = Math.max(1, Math.floor((2 * X - k.left - 42) / 130)), n = Math.min(p.funnels, most);
    if (n < p.funnels) b.adjusted(`${n} filter funnels: more do not fit beside the press on this width.`);
    filterRack(b, A, { X, H, n });
    for (let i = 0; i < 3; i++) jar(b, [-X + 130 + i * 160, 130, zs + 45], 60, 190);
    b.bending({ name: 'Shelf (30 kg of seed, jars and bottles)', L: 2 * X - 90, t: 45, w: 290, P: 300 });
    b.tilt({ name: 'pushing on the crank (20 kg on the low shelf)', P: 80, armLoad: H + 270, armWeight: Y, extraKg: 20 });
    b.infoLine('Outside dimension (W × D × H)', `${2 * X + 90} × ${2 * Y} × ${zs + 70 + (hand && p.hopper ? 262 : 0)} mm`);
    b.infoLine('Output', k.output);
    b.infoLine('Seed for one litre', '± 3 kg of rapeseed or 3.5 kg of black sunflower seed');
    texts(b, hand, p.hopper);
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
    b.size('front', [-X, 0, 0], [-X, 0, zs + 45], 'v', 'left', 1);
    b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
  },
};

function texts(b, hand, hopper) {
  b.message('info', 'Buy the press first and check its holes, its height and the place of the nozzle against the drawing.');
  if (hand) b.message('info', 'Only burn the lamp under the nozzle with the steel tray under it, keep cloths and paper away and never leave it alone. The nozzle and the barrel get hot enough to burn your skin.');
  else b.message('info', 'Plug the press into an outlet with a residual-current device. Push seed down with the pusher that comes with it, never with a finger or a spoon, and pull the plug before you open the barrel.');
  b.message('info', 'Cloths with seed oil can catch fire by themselves: spread them out to dry outdoors or keep them in a closed tin with water.');
  b.message('info', 'Press only clean, dry food-grade seed: rapeseed of a low-erucic (double zero) variety, never seed treated for sowing. Remove stones and metal, they ruin the screw.');
  b.message('info', 'Let the oil settle for 3 to 7 days, pour off the clear part and filter it. Keep it dark and cool and use it within 3 months. Feed the press cake fresh or dry it: it goes rancid.');
  b.step('Build the table: legs, rails and bearers first, then the glued top.');
    b.step(SLOTS);
  b.step('Bolt the two uprights outside the end rails, bolt the arms to them and screw the shelf on from below.');
  if (hand) b.step('Glue and screw the press block layer by layer, screw it to the top from below and bolt the press on it with the barrel over the jar.');
  if (hand) b.step('Slide the shaft extension on the press, lock its set screws and put the crank on the end: it turns outside the rack upright.');
  if (hand && hopper) b.step('Seed hopper: screw two sides on their posts from the inside, the last two from outside with sunk screws under wood plugs, and the bottom from below. Drill the hole Ø34 through the bottom and, right above the filling hole of the press, through the shelf. Push the hose through both holes into the press.');
  if (!hand) b.step('Set the press on the right half of the top and lead the cable away from the hot barrel.');
  b.step('Make the filter rack; it stays loose, so you can wash it.');
  b.step('Press a handful of seed as a trial and throw that oil away: it takes the grease of the factory with it.');
}

/** Two uprights bolted outside the ends of the table, arms beside them and a shelf on top. */
function rack(b, A, { X, zs, H }) {
  b.begin('Shelf rack', 'uprights bolted to the end rails, arms bolted beside them, shelf screwed on from below');
  for (const s of [-1, 1]) {
    A.block('Rack upright', '45x95', [s * X, VU - UP / 2, 150], [s * (X + 45), VU + UP / 2, zs + 70], { chamfer: { direction: [0, 0, 1], size: 20 } });
    for (const z of [235, H - 45 - 48]) b.bolt({ pos: A.p(s * (X + 45), VU, z), dir: [-s, 0, 0], clamp: 90, d: 10, label: 'rack upright–end rail' });
    A.block('Shelf arm', '45x70', [s * X, SHELF[0] + 10, zs - ARM], [s * (X - 45), Y, zs], { chamfer: { direction: [0, -1, 0], size: 30 } });
    for (const e of [-15, 15]) b.bolt({ pos: A.p(s * (X + 45), VU + e, zs - ARM / 2), dir: [-s, 0, 0], clamp: 90, d: 8, label: 'rack upright–shelf arm' });
  }
  for (const q of distribution(SHELF[0], SHELF[1], 145, 0, 'equal')) {
    A.block('Shelf board', '45x145', [-X, q.a0, zs], [X, q.a1, zs + 45], { rip: q.rip, ripCuts: q.rip ? 1 : 0, glued: true, visible: 'upper' });
    for (const s of [-1, 1]) for (const f of [0.3, 0.75]) A.screw([s * (X - 22), q.a0 + f * (q.a1 - q.a0), zs - ARM], [0, 0, 1], { through: ARM, receive: 45, insertion: 30, type: 'structuralScrew5', label: 'shelf arm–shelf (from below)' });
  }
  b.glue(2);
  A.block('Shelf lip', '21x69', [-X, SHELF[0], zs], [X, SHELF[0] - 21, zs + 69], { remark: 'keeps the jars on the shelf; round over the top edge' });
  const n = Math.ceil((2 * X) / 300);
  for (let i = 0; i <= n; i++) A.screw([-X + 60 + (i * (2 * X - 100)) / n, SHELF[0] - 21, zs + (i % 2 ? 15 : 30)], [0, 1, 0], { through: 21, receive: 100, insertion: 34, type: 'woodScrew', label: 'lip–shelf (+ glue)' });
  b.glue(1);
  b.end();
}

/** Solid block on the table with the hand press on it; the barrel reaches over the oil jar, the cake drops in a tray. */
function handPress(b, A, { X, H, up, hose }) {
  const u0 = up - BLOCK / 2, v0 = VP - 100, top = H + LAYERS * 45, za = top + 90;
  b.begin('Press block', 'glued from four layers, screwed on the worktop from below; lifts the press above the jar');
  for (let i = 0; i < LAYERS; i++) {
    A.block('Press block layer', '45x145', [u0, v0, H + i * 45], [u0 + BLOCK, v0 + 200, H + i * 45 + 45], { glued: true });
    const d = i % 2 ? 12 : 0;
    // the first layer from under the worktop: clear of the top bearer, which ends 45 mm beside the middle of the block
    for (const e of [-1, 1]) for (const g of [-1, 1]) A.screw([up + (i || e > 0 ? e * (45 - d) : -52), VP + g * (70 - d), i ? H + i * 45 + 45 : H - 45], [0, 0, i ? -1 : 1], { through: 45, receive: 45, insertion: i ? 40 : 35, type: 'structuralScrew5', label: i ? 'press block layers (+ glue)' : 'worktop–press block (from below)' });
  }
  b.glue(LAYERS);
  b.hardware({ id: 'handOilPress', pos: [up, VP, top], n: [0, 0, 1], as: [0, 1, 0], size: [130, 60, 12], colour: STEEL, label: 'hand oil press', explanation: 'with its two bolts on the press block, the nozzle to the left' });
  b.end();
  roundShape(b, 'Oil press', [up, VP, top + 12], 2, 24, 188, STEEL, { kg: 2.3 });
  roundShape(b, 'Press barrel', [up - 170, VP, za], 0, 20, 260, STEEL);
  roundShape(b, 'Crank shaft', [up + 90, VP, za], 0, 8, X + 60 - up - 90, STEEL);
  b.article('pressShaftExtension', 1, 'between the press and its crank, so the crank turns outside the rack upright');
  b.cladding({ name: 'Press crank', poly: [[X + 60, VP - 12, za], [X + 60, VP + 12, za], [X + 60, VP + 10, za - 160], [X + 60, VP - 10, za - 160]], n: [1, 0, 0], as: [0, 0, 1], t: 8, colour: STEEL });
  roundShape(b, 'Crank grip', [X + 68, VP, za - 148], 0, 14, 100, '#7a4a2a');
  jar(b, [up - 125, VP, H], 42, 150);
  b.article('cakeTray', 1, 'under the nozzle: catches the press cake, and the lamp stands on it');
  boxShape(b, 'Tray for the press cake', [up - 400, VP - 130, H], [up - 180, VP + 130, H + 40], '#c9ced2');
  if (hose) {
    roundShape(b, 'Seed hose', [up, VP, top + 200], 2, 16, hose - top - 200 + 60, '#dfe9ee', { seeThrough: 0.5 });
    b.article('seedTube', 1, 'from the hopper into the filling hole of the press');
  }
}

function electricPress(b, { X, H }) {
  const u1 = X - 25, u0 = u1 - 430, v0 = -60;
  b.article('electricOilPress', 1, 'on the right half of the worktop; oil pan and pusher come with it');
  boxShape(b, 'Electric oil press', [u0 + 130, v0, H + 15], [u1, v0 + 170, H + 230], STEEL, { kg: 12 });
  boxShape(b, 'Seed tray of the press', [u0 + 130, v0 - 10, H + 270], [u0 + 320, v0 + 180, H + 330], '#d7dbde');
  roundShape(b, 'Filling neck', [u0 + 165, v0 + 85, H + 230], 2, 22, 40, STEEL);
  roundShape(b, 'Press barrel', [u0, v0 + 85, H + 150], 0, 25, 130, STEEL);
  boxShape(b, 'Oil pan', [u0 + 20, v0 + 10, H], [u0 + 125, v0 + 160, H + 60], '#c9ced2');
  b.article('cakeTray', 1, 'for the press cake that comes out of the nozzle');
}

/** Hopper on the shelf: a box with a lid and a hole over the press; the hose holds it in place. */
function seedHopper(b, A, { up, z }) {
  const S = A.sub({ o: [up, VP, z] });
  b.newUnit();
  b.begin('Seed hopper', 'two sides screwed from the inside through the corner posts, two from outside under wood plugs; stands loose on the shelf');
  const B = boardBox(S, { X: HOP, Y: HOP, z0: 0, H: 220, low: 50, name: 'Hopper' });
  S.hole([0, 0, B.zb], [0, 0, -1], { d: 34, L: B.zb, label: 'seed hole Ø34' });
  b.end();
  liftLid(S, { X: HOP, Y: HOP, xi: B.xi, yi: B.yi, z: B.top, over: 10, name: 'Hopper lid', handle: false });
  b.hardware({ id: 'woodKnob', pos: S.p(0, 0, B.top + 21), n: [0, 0, 1], as: [1, 0, 0], size: [40, 40, 2], colour: '#c9a26b', label: 'knob' });
  A.hole([up, VP, z], [0, 0, -1], { d: 34, L: 45, label: 'seed hole Ø34' });
  const litres = ((4 * B.xi * B.yi - 4 * 45 * 45) * 210) / 1e6;
  b.infoLine('Hopper', `± ${(litres * 0.67).toFixed(1)} kg of rapeseed or ${(litres * 0.42).toFixed(1)} kg of sunflower seed`);
}

/** Loose rack: a board with round holes for funnels on two ends; the bottles stand under it. */
function filterRack(b, A, { X, H, n }) {
  const L = n * 130 + 42, u0 = -X + 25, v1 = Y - 21 - 95 - 10, v0 = v1 - 118, h = 300;
  b.newUnit();
  b.begin('Filter rack', 'board with holes for funnels on two ends, loose on the worktop');
  A.block('Funnel board', '21x118', [u0, v0, H + h], [u0 + L, v1, H + h + 21], { visible: 'upper', remark: `${n} holes Ø70, pitch 130 mm, for funnels Ø120–140` });
  for (let i = 0; i < n; i++) {
    const u = u0 + 21 + 65 + i * 130;
    A.hole([u, v0 + 59, H + h + 21], [0, 0, -1], { d: 70, L: 21, label: 'funnel hole Ø70' });
    roundShape(b, 'Filter funnel', [u, v0 + 59, H + h + 21], 2, 62, 70, '#e8ecef', { seeThrough: 0.6 });
    roundShape(b, 'Bottle', [u, v0 + 59, H], 2, 38, 200, '#5f7f5a', { seeThrough: 0.5 });
    roundShape(b, 'Bottle', [u, v0 + 59, H + 200], 2, 14, 70, '#5f7f5a', { seeThrough: 0.5 });
  }
  b.article('filterFunnel', n, 'in the filter rack, with a filter paper or cloth');
  for (const e of [0, 1]) {
    const a = e ? u0 + L - 21 : u0, i = e ? a : a + 21, s = e ? -1 : 1;
    A.block('Rack end', '21x118', [a, v0, H], [a + 21, v1, H + h], { visible: 'front' });
    A.block('Rack cleat', '21x33', [i, v0 + 8, H + h - 33], [i + s * 21, v1 - 8, H + h]);
    for (const v of [25, 93]) A.screw([i + s * 21, v0 + v, H + h - 20], [-s, 0, 0], { through: 21, receive: 21, insertion: 14, type: 'woodScrew', label: 'cleat–rack end (from inside, + glue)' });
    for (const v of [40, 78]) A.screw([i + s * 10, v0 + v, H + h - 33], [0, 0, 1], { through: 33, receive: 21, insertion: 14, type: 'woodScrew', label: 'cleat–funnel board (from below, + glue)' });
    for (const z of [25, 75]) A.screw([a + 10.5, v1 + 21, H + z], [0, -1, 0], { through: 21, receive: 118, insertion: 34, type: 'woodScrew', label: 'rear lath–rack end' });
  }
  A.block('Rear lath', '21x95', [u0, v1, H], [u0 + L, v1 + 21, H + 95], { remark: 'keeps the rack square and the bottles on it' });
  b.glue(2);
  b.end();
}

function jar(b, [x, y, z], r, h) {
  roundShape(b, 'Oil jar', [x, y, z + 4], 2, r - 4, h * 0.65, OIL, { seeThrough: 0.8 });
  roundShape(b, 'Oil jar', [x, y, z], 2, r, h, '#dfe9ee', { seeThrough: 0.3 });
  roundShape(b, 'Jar lid', [x, y, z + h], 2, r - 6, 14, '#b9bec3');
}
