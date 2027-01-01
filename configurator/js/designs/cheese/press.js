// Lever press for cheese: a pair of lever boards turns on a bolt in the rear post and pushes the stem down on the mould. The
// force follows from the weight and the two lengths of the lever, so it stays the same while the cheese sinks.
import { distribution } from '../../blocks/basis.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { boxShape, roundShape } from '../../blocks/roundShape.js';
import { template } from '../../language.js';
import { cheeseKg, FOOD_WOOD, STEEL } from './shared.js';

const C = 22.5, W = 95, TL = 21;                            // half of the 45 mm core (posts, stem); width of posts and beams; lever and guide boards
const ZB = 45, ZT = ZB + W, FOOT = 420;                    // beams on the feet; their top; length of a foot
const STROKE = 70;                                         // free height above the mould, so it slides out

export default {
  id: 'cheesePress', name: 'Cheese press with lever', sv: 'Ostpress med hävarm', category: 'Kitchen & dining', outside: false,
  description: 'Traditional Dutch lever press: a weight on a long arm presses the mould with a steady force that you calculate, not guess. The press board lifts out to be washed.',
  parameters: [
    number('mould', 'Mould diameter (outside)', 100, 240, 180), number('mouldHeight', 'Mould height', 80, 200, 140),
    number('lever', 'Lever length', 600, 1100, 800, { step: 50, hint: 'from the pivot to the weight' }),
    { id: 'weight', label: 'Weight on the lever', group: 'Load', type: 'number', unit: 'kg', min: 1, max: 20, step: 0.5, defaultValue: 8, hint: 'a can with water: 1 litre = 1 kg' },
    finishParameter('none'),
  ],
  groups: () => ['structural', 'planed'],
  fixMat: () => 'stainless_a2',
  build(p, b) {
    const a = Math.ceil((p.mould / 2 + 25 + W / 2 + 5) / 10) * 10;
    let L = p.lever;
    if (L < 2 * a + 200) { L = 2 * a + 200; b.adjusted(template('Lever set to {d} mm: the weight has to hang clear of the front post.', { d: L })); }
    const Zm = ZT + TL + 5, top = Zm + p.mouldHeight, Zg = top + STROKE, zl = Zg + 118 + STROKE + 25, zp = zl + W / 2;
    const k = { p, b, a, L, Zm, top, Zg, zl, zp };
    base(k);
    posts(k);
    pressBoard(k);
    stem(k);
    lever(k);
    mould(k);
    report(k);
  },
};

function base({ b, L }) {
  const x0 = -W / 2 - 12 - 70;
  b.begin('Base', 'two beams beside the posts on two feet, screwed from below');
  for (const x of [x0, L - 80]) {
    b.block({ name: 'Foot', section: '45x70', min: [x, -FOOT / 2, 0], max: [x + 70, FOOT / 2, ZB], remark: 'round over the top edges' });
    for (const s of [-1, 1]) for (const dx of [20, 50]) b.screw({ pos: [x + dx, s * (C + 22.5), 0], dir: [0, 0, 1], through: ZB, receive: W, insertion: 55, type: 'structuralScrew5', label: 'foot–beam (from below)' });
  }
  for (const s of [-1, 1]) b.block({ name: 'Base beam', section: '45x95', min: [x0, Math.min(s * C, s * (C + 45)), ZB], max: [L - 10, Math.max(s * C, s * (C + 45)), ZT] });
  b.end();
}

function posts({ b, a, Zg, zp }) {
  const post = (name, x, z1) => {
    b.block({ name, section: '45x95', min: [x - W / 2, -C, 0], max: [x + W / 2, C, z1], chamfer: { direction: [0, 0, 1], size: 12 } });
    for (const [dx, z] of [[-22, ZB + 26], [22, ZB + 69]]) b.bolt({ pos: [x + dx, -C - 45, z], dir: [0, 1, 0], clamp: 135, d: 10, label: 'base beams–post' });
  };
  post('Rear post', 0, zp + 130);
  post('Front post', 2 * a, Zg + 118 + 30);
  // guide boards on both sides of the posts, with a block before and behind the stem
  for (const s of [-1, 1]) b.block({ name: 'Guide board', section: '21x118', min: [-W / 2 - 20, Math.min(s * C, s * (C + TL)), Zg], max: [2 * a + W / 2 + 20, Math.max(s * C, s * (C + TL)), Zg + 118] });
  for (const x of [0, 2 * a]) for (const [dx, z] of [[-20, Zg + 32], [20, Zg + 78]]) b.bolt({ pos: [x + dx, -C - TL, z], dir: [0, 1, 0], clamp: 45 + 2 * TL, d: 8, label: 'guide boards–post' });
  for (const s of [-1, 1]) {
    const x0 = a + s * (C + 1);
    b.block({ name: 'Guide block', section: '45x45', min: [Math.min(x0, x0 + s * 45), -C, Zg], max: [Math.max(x0, x0 + s * 45), C, Zg + 118], remark: 'the stem slides between the two blocks: wax them' });
    for (const y of [-1, 1]) for (const dz of [30, 88]) b.screw({ pos: [x0 + s * (y > 0 ? 17 : 28), y * (C + TL), Zg + dz], dir: [0, -y, 0], through: TL, receive: 45, insertion: 24, type: 'woodScrew', label: 'guide board–guide block' });
  }
}

/** Loose board under the mould: glued boards on two battens that drop over the beams. */
function pressBoard({ p, b, a }) {
  const x0 = W / 2 + 4, x1 = 2 * a - W / 2 - 4, y = Math.max(p.mould / 2 + 40, 120);
  b.begin('Press board', 'glued boards on two battens that drop over the base beams; lifts out to be washed', { turned: true });
  for (const q of distribution(x0, x1, 118, 0, 'equal')) b.block({ name: 'Press board', section: '21x118', rip: q.rip, ripCuts: q.rip ? 1 : 0, min: [q.a0, -y, ZT], max: [q.a1, y, ZT + TL], glued: true, loose: true, visible: 'upper' });
  b.glue(2);
  for (const s of [-1, 1]) {
    const v0 = s * (C + 45 + 2);
    b.block({ name: 'Press board batten', section: '21x43', min: [x0 + 5, Math.min(v0, v0 + s * 43), ZT - TL], max: [x1 - 5, Math.max(v0, v0 + s * 43), ZT], remark: 'keeps the board on the beams' });
    for (const q of distribution(x0, x1, 118, 0, 'equal')) for (const x of [Math.max(q.a0 + 18, x0 + 20), Math.min(q.a1 - 18, x1 - 20)]) b.screw({ pos: [x, v0 + s * 21.5, ZT - TL], dir: [0, 0, 1], through: TL, receive: TL, insertion: 14, type: 'woodScrew', label: 'batten–press board (from below)' });
  }
  b.end();
}

function stem({ b, a, top, zl }) {
  const z0 = top - 15, z1 = zl + 150;
  b.block({ name: 'Press stem', section: '45x45', min: [a - C, -C, z0], max: [a + C, C, z1], loose: true, remark: 'plane 1 mm off two sides so it slides; wax it' });
  for (let i = -1; i < 4; i++) b.hole({ pos: [a, -C, zl - 7 + i * 35], dir: [0, 1, 0], d: 13, L: 45, label: 'stem pin' });
  // the lever presses on the pin; it is moved up a hole when the cheese has sunk
  roundShape(b, 'Stem pin', [a, -60, zl - 7], 1, 6, 120, STEEL);
  b.article('stemPin', 1, 'through the stem, under the two lever boards');
}

function lever({ p, b, a, L, zl, zp }) {
  b.begin('Lever', 'two boards with a grip block at the end');
  for (const s of [-1, 1]) b.block({ name: 'Lever board', section: '21x95', min: [-65, Math.min(s * C, s * (C + TL)), zl], max: [L + 95, Math.max(s * C, s * (C + TL)), zl + W], chamfer: { direction: [1, 0, 0], size: 25 }, remark: 'round over the edges at the grip' });
  b.block({ name: 'Grip block', section: '45x95', min: [L - 45, -C, zl], max: [L + 95, C, zl + W], chamfer: { direction: [1, 0, 0], size: 25 } });
  for (const s of [-1, 1]) for (const [dx, dz] of [[-25, 25], [-25, 70], [45, 25], [45, 70]]) b.screw({ pos: [L + dx + s * 6, s * (C + TL), zl + dz], dir: [0, -s, 0], through: TL, receive: 45, insertion: 24, type: 'woodScrew', label: 'lever board–grip block (+ glue)' });
  b.glue(2);
  b.hardware({ id: 'eyeScrew', pos: [L, 0, zl], n: [0, 0, -1], as: [1, 0, 0], size: [20, 20, 3], label: 'eye for the weight', explanation: 'in the grip block; the can hangs on it with an S-hook' });
  b.end();
  b.bolt({ pos: [0, -C - TL, zp], dir: [0, 1, 0], clamp: 45 + 2 * TL, d: 12, nuts: 2, label: 'pivot of the lever (do not tighten; second nut)' });
  for (const dz of [-60, 60]) b.hole({ pos: [0, -C, zp + dz], dir: [0, 1, 0], d: 13, L: 45, label: 'other height of the pivot' });
  // the can with the weight
  const r = Math.min(115, 60 + 4 * p.weight), h = Math.min(zl - ZT - 90, Math.max(90, (p.weight * 1e6) / (Math.PI * r * r)));
  roundShape(b, 'Weight (can with water)', [L, 0, zl - 60 - h], 2, r, h, '#5b7f95');
  roundShape(b, 'S-hook', [L, 0, zl - 60], 2, 3, 57, STEEL);
  b.bending({ name: 'Lever with the weight', L: L - a, t: W, w: TL, n: 2, P: p.weight * 9.81, kind: 'cantilever', duration: 'long' });
}

/** Tray, mould and follower (display). */
function mould({ p, b, a, Zm, top }) {
  const r = p.mould / 2, t = Math.min(r + 25, a - W / 2 - 6);
  boxShape(b, 'Whey tray', [a - t, -r - 35, ZT + TL], [a + t, r + 35, ZT + TL + 3], STEEL);
  for (const s of [-1, 1]) boxShape(b, 'Whey tray', [a - t, Math.min(s * (r + 35), s * (r + 32)), ZT + TL + 3], [a + t, Math.max(s * (r + 35), s * (r + 32)), ZT + TL + 23], STEEL);
  roundShape(b, 'Cheese mould', [a, 0, Zm - 2], 2, r, p.mouldHeight - 33, '#f2efe6');
  roundShape(b, 'Follower', [a, 0, top - 35], 2, r - 8, 20, '#d8d4c8');
  b.article('wheyTray', 1, 'under the mould; the whey runs into a pail');
}

function report({ p, b, a, L, Zg, zl, zp }) {
  // own weight of the lever acts halfway, the stem straight down
  const own = 2 * 0.021 * 0.095 * (L + 160) * 0.48 + 0.3, F = (p.weight * L + own * (L / 2)) / a + 0.6;
  const area = (Math.PI / 4) * ((p.mould - 10) / 10) ** 2, cheese = cheeseKg(p.mould - 10, p.mouldHeight * 0.6);
  b.bending({ name: 'Base beams under the mould', L: 2 * a, t: W, w: 45, n: 2, P: F * 9.81, duration: 'long' });
  b.tilt({ name: 'a push sideways against the lever', P: 25, armLoad: zp, armWeight: FOOT / 2, extraKg: p.weight });
  const round = (x) => (x < 10 ? Math.round(x * 2) / 2 : Math.round(x));
  // weight on the lever for a force that is n times the weight of the cheese
  const need = (n) => Math.max(0, round((n * cheese - 0.6 - (own * (L / 2)) / a) * (a / L)));
  b.infoLine('Lever ratio', `1 : ${(L / a).toFixed(1)}`);
  b.infoLine('Force on the cheese', `± ${Math.round(F)} kg with ${p.weight} kg on the lever`);
  b.infoLine('Pressure', `${(F / area).toFixed(2)} kg/cm²`);
  b.infoLine('Weight to hang on the lever', `${need(4)} kg to begin, ${need(10)} kg after an hour, ${need(20)} kg at the end (4, 10 and 20 × the weight of the cheese)`);
  b.infoLine('Outside dimension (W × D × H)', `${Math.round(L + 95 + W / 2 + 82)} × ${FOOT} × ${Math.round(zp + 130)} mm`);
  if (F / area > 0.6) b.message('warning', 'This presses harder than most home recipes ask: the rind closes too soon and the whey stays inside. Hang less weight on the lever, or build it up slowly.');
  b.message('info', FOOD_WOOD);
  b.message('info', 'Keep the lever within a hand of level: when the cheese has sunk, lift the lever and move the pin up one hole. Keep children away and hang the weight low: a falling can hurts.');
  b.message('info', 'The recipe has the last word on pressure and time. Turn the cheese in its mould after the first half hour and after every step up.');
  b.size('front', [0, 0, zl + W], [L, 0, zl + W], 'h', 'upper', 0);
  b.size('front', [0, 0, 0], [a, 0, 0], 'h', 'lower', 0);
  b.size('front', [a, 0, 0], [2 * a, 0, 0], 'h', 'lower', 0);
  b.size('front', [-130, 0, 0], [-130, 0, zp + 130], 'v', 'left', 0);
  b.size('front', [2 * a, 0, ZT + TL], [2 * a, 0, Zg], 'v', 'right', 0);
  b.size('side', [0, -FOOT / 2, 0], [0, FOOT / 2, 0], 'h', 'lower', 0);
  b.step('Cut all parts. Drill the holes in the lever boards, guide boards and beams clamped together in pairs, so they line up.');
  b.step('Bolt the two posts between the base beams, square, and screw the feet on from below.');
  b.step('Glue the press board and screw the two battens on from below; it drops over the beams and lifts out.');
  b.step('Bolt the guide boards on the posts. Slide the stem in, set the two blocks against it with 1 mm play and screw them.');
  b.step('Glue and screw the grip block between the lever boards, turn the eye in and hang the lever on its bolt; it must turn freely.');
  b.step('Put tray, mould and follower under the stem, the pin through the stem under the lever, and hang the weight on the eye.');
}
