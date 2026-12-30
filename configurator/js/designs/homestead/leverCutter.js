// The simple version of the root cutter: a knife of flat steel that turns on a bolt, along the end of a trough. You push the root
// with a block on a stick; its cross lath meets the trough before the block meets the knife, so no hand gets near it.
import { axes, distribution } from '../../blocks/basis.js';

const T = 21, W = 100, L = 420, BLADE = 4, HIGH = 50, STEEL = '#c3c8cc';   // half the width inside and the length of the trough; knife
const LEG = 70, XO = W + T + LEG, PIVOT = -(W + T + LEG / 2), GRIP = [430, 570];   // outside of the legs; bolt of the knife; grip, from that bolt
const OPEN = 50, FOOT = 470;                               // knife as drawn (degrees); the feet reach under the grip

export function leverCutter(p, b) {
  const A = axes(b), z = p.clear + 230, strip = Number(p.strip);
  stand(b, A, z, strip);
  trough(b, A, z);
  knife(b, z);
  pusher(b, A, z);
  // 400 N to press the knife through a root in the middle of the trough
  const P = (400 * -PIVOT) / ((GRIP[0] + GRIP[1]) / 2);
  b.tilt({ name: 'pressing the knife down', P: 200, armLoad: Math.max(1, PIVOT + (GRIP[0] + GRIP[1]) / 2 - FOOT), armWeight: FOOT });
  b.infoLine('Outside dimension (W × D × H)', `${XO + FOOT} × ${L + 60} × ${Math.round(z + 19 + GRIP[1] * Math.sin((OPEN * Math.PI) / 180))} mm (with the knife up)`);
  b.infoLine('Work', '± 50 kg of beets per hour by hand (estimate)');
  b.infoLine('Force on the grip', `± ${Math.round(P / 9.81)} kg for a hard beet`);
  b.message('info', 'The knife cuts fingers as easily as beets. One hand on the grip, the other on the pusher, never in the trough. Push the locking pin through knife and leg before you walk away, and keep children away.');
  b.message('info', 'Tighten the lock nut of the knife until it stays up by itself, and check that every day you use it.');
  b.message('info', 'This gives slices. For strips, lay the slices flat on each other in the trough and cut once more: always do that for lambs, kids and pigs. Cut carrots lengthwise first.');
  b.message('info', 'Whole or badly cut beets can choke sheep and cattle. Check what comes out: strips, no lumps.');
  b.message('info', 'Wash the roots first: sand blunts the knives and wears teeth. Halve anything larger than a fist and a half.');
  b.message('info', 'Cut only what is eaten the same day and get the animals used to beets slowly, over two weeks.');
  b.size('front', [-XO, 0, 0], [FOOT, 0, 0], 'h', 'lower', 0);
  b.size('front', [-XO, 0, 0], [-XO, 0, z], 'v', 'left', 0);
  b.size('side', [0, 0, 0], [0, L, 0], 'h', 'lower', 0);
  b.step('Bolt the rails between the legs, screw the cross boards and side boards on and bolt the feet beside the legs, long ends on the side of the grip.');
  b.step('Screw the floor boards on the rails and the sides against them. Everything has to end flush with the rear legs: the knife runs along that face.');
  b.step('Grind the knife sharp on one side only, the side away from the trough. Drill Ø9 at 25 mm from one end for the knife bolt, and Ø7 at 490 and 560 mm for the grip. Screw the grip on.');
  b.step('Bolt the knife on with a washer on both sides and a lock nut. Close it and drill the hole for the locking pin through the leg.');
  b.step('Screw the stop lath on the rails at the thickness you want behind the knife. Glue and screw the pusher together.');
}

/** Two pairs of legs; the rear faces of the rear legs are the plane of the knife (y = L). */
function stand(b, A, z, strip) {
  const low = z - T - 95, end = L + BLADE + strip + T + 40, SF = { through: 45, receive: 45, insertion: 40, type: 'structuralScrew5' };
  b.begin('Stand', 'four legs with rails under the trough; the feet reach under the grip');
  for (const e of [-1, 1]) {
    const xi = e * (W + T), xm = e * (W + T + LEG / 2);
    for (const y0 of [25, L - 45]) {
      A.block('Leg', '45x70', [xi, y0, 0], [e * XO, y0 + 45, y0 > 100 ? z + 62 : z]);
      for (const dz of [24, 71]) b.bolt({ pos: [e * XO, y0 + 22.5, low + dz], dir: [-e, 0, 0], clamp: LEG + 45, d: 8, label: 'leg–trough rail' });
    }
    A.block('Trough rail', '45x95', [xi, 0, low], [xi - e * 45, end, low + 95], { chamfer: [{ direction: [0, 1, 0], size: 25 }] });
    A.block('Side board', '21x95', [e * XO, 25, 110], [e * (XO + T), L, 205]);
    for (const y0 of [25, L - 45]) for (const [dy, dz] of [[13, 22], [32, 73]]) A.screw([e * (XO + T), y0 + dy, 110 + dz], [-e, 0, 0], { through: T, receive: LEG, insertion: 29, type: 'woodScrew', label: 'side board–leg' });
    A.screw([xi - e * 22.5, L + BLADE + strip + T / 2, z - T + 43], [0, 0, -1], { ...SF, through: 43, label: 'stop lath–rail' });
    // foot beside the leg, on the side away from the tub
    for (const y0 of [70, L - 45]) b.bolt({ pos: [xm, y0 > 100 ? L : 25, 35], dir: [0, y0 > 100 ? -1 : 1, 0], clamp: 90, d: 8, label: 'leg–foot' });
  }
  for (const y0 of [70, L - 90]) {
    A.block('Foot', '45x70', [-XO, y0, 0], [FOOT, y0 + 45, 70], { chamfer: [{ direction: [1, 0, 0], size: 20 }] });
    const face = y0 === 70 ? 70 : L - 45, d = y0 === 70 ? 1 : -1;
    A.block('Cross board', '21x118', [-XO, face, low - 123], [XO, face + d * T, low - 5]);
    for (const e of [-1, 1]) for (const [dx, dz] of [[-20, 25], [20, 25], [-20, 93], [20, 93]]) A.screw([e * (W + T + LEG / 2) + dx, face + d * T, low - 123 + dz], [0, -d, 0], { through: T, receive: 45, insertion: 29, type: 'woodScrew', label: 'cross board–leg' });
  }
  A.block('Stop lath', '21x43', [-W - T, L + BLADE + strip, z - T], [W + T, L + BLADE + strip + T, z + 22], { remark: `${strip} mm behind the knife; low, so the slice can lean over it` });
  b.end();
}

function trough(b, A, z) {
  b.begin('Trough', 'floor and two sides, ends flush with the rear legs');
  for (const q of distribution(-W, W, 95, 0, 'equal')) {
    A.block('Trough floor board', '21x95', [q.a0, 0, z - T], [q.a1, L, z], { rip: q.rip, ripCuts: q.rip ? 1 : 0, glued: true });
  }
  b.glue(3);
  for (const e of [-1, 1]) {
    for (const y of [40, L / 2, L - 40]) for (const k of [-10, 10]) A.screw([e * (W - 13), y + k, z], [0, 0, -1], { through: T, receive: 95, insertion: 29, type: 'woodScrew', label: 'trough floor–rail' });
    A.block('Trough side', '21x118', [e * W, 0, z - T], [e * (W + T), L, z + 118 - T]);
    for (const y of [95, L / 2, L - 70]) A.screw([e * (W + T), y, z - T / 2], [-e, 0, 0], { through: T, receive: W, insertion: 29, type: 'woodScrew', label: 'trough side–floor (+ glue)' });
    for (const y0 of [25, L - 45]) for (const [dy, dz] of [[14, 15], [31, 45]]) if (y0 > 100) A.screw([e * W, y0 + dy, z + dz], [e, 0, 0], { through: T, receive: LEG, insertion: 29, type: 'woodScrew', label: 'trough side–leg (from inside)' });
  }
  b.glue(2);
  b.end();
}

function knife(b, z) {
  const a = (OPEN * Math.PI) / 180, d = [Math.cos(a), 0, Math.sin(a)], n = [-d[2], 0, d[0]], O = [PIVOT, L, z + 19];
  const at = (/** @type {number} */ s, /** @type {number} */ h, /** @type {number} */ y) => [O[0] + d[0] * s + n[0] * h, y, O[2] + d[2] * s + n[2] * h];
  const bar = (/** @type {number} */ s0, /** @type {number} */ s1, /** @type {number} */ h0, /** @type {number} */ h1, /** @type {number} */ y) => [at(s0, h0, y), at(s1, h0, y), at(s1, h1, y), at(s0, h1, y)];
  b.newUnit();
  b.begin('Knife', 'flat steel, ground sharp on one side, with a timber grip');
  b.cladding({ name: 'Knife', poly: bar(-25, GRIP[1], -HIGH / 2, HIGH / 2, L), n: [0, 1, 0], as: d, t: BLADE, colour: STEEL, kg: 0.95 });
  b.cladding({ name: 'Cutting edge', poly: bar(45, 265, -HIGH / 2, -HIGH / 2 + 8, L + BLADE), n: [0, 1, 0], as: d, t: 0.4, colour: '#f2f5f7', kg: 0 });
  b.article('leverKnife', 1, 'flat side against the trough, edge ground on the other side');
  for (const y of [L - T, L + BLADE]) {
    b.newUnit();   // the steel lies between the two halves
    b.part({ name: 'Grip', section: '21x43', poly: bar(GRIP[0], GRIP[1], -21.5, 21.5, y), n: [0, 1, 0], as: d, loose: true, remark: 'round over all edges' });
  }
  for (const s of [GRIP[0] + 35, GRIP[1] - 35]) b.bolt({ pos: at(s, 0, L - T), dir: [0, 1, 0], clamp: 2 * T + BLADE, d: 6, label: 'grip–knife' });
  b.end();
  b.hole({ pos: [PIVOT, L - 45, z + 19], dir: [0, 1, 0], d: 9, L: 45, label: 'knife bolt' });
  b.hardware({ id: 'knifeBolt', pos: [PIVOT, L + BLADE, z + 19], n: [0, 1, 0], as: [1, 0, 0], size: [24, 24, 8], label: 'knife bolt', explanation: 'through leg and knife, a washer on both sides and a lock nut' });
  b.hole({ pos: [-PIVOT, L - 45, z + 19], dir: [0, 1, 0], d: 9, L: 45, label: 'locking pin' });
  b.hardware({ id: 'lockPin', pos: [-PIVOT, L - 45, z + 19], n: [0, -1, 0], as: [1, 0, 0], size: [24, 24, 6], label: 'locking pin', explanation: 'through leg and closed knife; on a string so it stays with the machine' });
}

/** Block on a stick; the cross lath stops against the trough 25 mm before the knife. */
function pusher(b, A, z) {
  const y1 = L - 25, KV = { loose: true }, zs = z + 50;
  b.newUnit();
  b.begin('Pusher', 'block on a stick; the cross lath meets the trough 25 mm before the block meets the knife');
  A.block('Pusher block', '45x95', [-W + 4, y1 - 45, z + 2], [W - 4, y1, z + 97], KV);
  A.block('Pusher stick', '45x45', [-22.5, -190, zs - 22.5], [22.5, y1 - 45, zs + 22.5], { ...KV, remark: 'round over all edges' });
  for (const k of [-10, 10]) A.screw([k, y1, zs + k], [0, -1, 0], { through: 45, receive: 300, insertion: 55, type: 'structuralScrew5', label: 'pusher block–stick (+ glue)' });
  A.block('Pusher stop', '21x43', [-W - T, -T, zs + 22.5], [W + T, 0, zs + 65.5], KV);
  for (const k of [-10, 10]) A.screw([k, -T / 2, zs + 65.5], [0, 0, -1], { through: 43, receive: 45, insertion: 40, type: 'structuralScrew5', label: 'pusher stop–stick (+ glue)' });
  b.glue(2);
  b.end();
}
