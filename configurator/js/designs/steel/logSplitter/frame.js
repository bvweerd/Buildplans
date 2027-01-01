// What carries the splitting beam: legs, tray for the power unit, cradle and trays for the log, console, wheels and handles.
import { cartAxle, cartWheels, WHEEL_R } from '../../../blocks/cartWheels.js';
import { windUp } from '../../../blocks/moving.js';
import { boxShape, roundShape } from '../../../blocks/roundShape.js';
import { bar, evenly } from '../../../blocks/steelFrame.js';
import { FT, SLED, T, TRAY, YL } from './sizes.js';

const LEG = '50x50x3', ARM = '40x40x3', GAP = 5, LOW = 130, D = 20, REACH = 380;
/** Along the beam: how far a foot plate reaches behind the rear legs; the jockey wheel: how far it winds down once it stands on the ground. */
const HEEL = 25, WIND = 200, UP = 10;

function legs(b, s) {
  const y = YL - T / 2, top = s.zb - T;
  for (const [x, name] of /** @type {[number, string][]} */ ([[s.rear, 'Rear'], [s.front, 'Front']])) {
    b.begin(`${name} legs`, 'two legs under a cross tube, with a low cross tube between them');
    bar(b, { name: 'Cross tube', section: LEG, p: [x, -YL, top + T / 2], q: [x, YL, top + T / 2], n: [0, 0, 1] });
    for (const e of [-1, 1]) {
      bar(b, { name: 'Leg', section: LEG, p: [x, e * y, FT], q: [x, e * y, top], n: [1, 0, 0], weld: 'pq', label: 'leg–cross tube and foot plate' });
      bar(b, { name: 'Foot plate', section: '10x100', p: [x - HEEL, e * y, FT - 5], q: [x - HEEL + 100, e * y, FT - 5], n: [0, 0, 1], remark: 'round the corners' });
    }
    bar(b, { name: 'Low cross tube', section: LEG, p: [x, -(y - T / 2), LOW], q: [x, y - T / 2, LOW], n: [0, 0, 1], weld: 'pq', label: 'low tube–leg' });
    b.end();
    for (const e of [-1, 1]) b.weld({ points: [[x + e * T / 2, -s.bf / 2, s.zb], [x + e * T / 2, s.bf / 2, s.zb]], a: 3, label: 'beam–cross tube' });
  }
  for (const e of [-1, 1]) bar(b, { name: 'Long low tube', section: LEG, p: [s.rear + T / 2, e * y, LOW], q: [s.front - T / 2, e * y, LOW], n: [0, 0, 1], weld: 'pq', label: 'low tube–leg' });
}

/** Power unit low between the legs, at the cylinder end: that keeps the weight down and near the wheels. */
function unit(b, s, electric) {
  const y = YL - T, x0 = s.rear + 90, z = LOW + T / 2;
  for (const x of [x0 + 60, x0 + 560]) {
    bar(b, { name: 'Bearer of the power unit', section: '10x100', p: [x, -y - 20, z + 5], q: [x, y + 20, z + 5], n: [0, 0, 1], remark: 'drill for the feet of the power unit first' });
    for (const e of [-1, 1]) for (const d of [-50, 50]) b.weld({ points: [[x + d, e * y, z], [x + d, e * (y + 20), z]], a: 3, label: 'bearer–low tube' });
  }
  const zu = z + 10;
  boxShape(b, 'Tank (bought)', [x0, -150, zu], [x0 + 330, 150, zu + 190], '#3f5a73', { kg: 22 });
  roundShape(b, 'Pump', [x0 + 330, 0, zu + 95], 0, 45, 70, '#b9bcc0');
  roundShape(b, 'Motor', [x0 + 400, 0, zu + 95], 0, 88, 250, '#3f5a73', { kg: electric === '400' ? 24 : 27 });
  b.hardware({ id: electric === '400' ? 'powerPack400' : 'powerPack230', pos: [x0 + 60, 0, zu + 190], n: [0, 0, 1], as: [1, 0, 0], size: [60, 60, 30], label: 'power unit', explanation: 'bolted on its bearers; the relief valve is set and sealed at the pressure below' });
  return x0;
}

/** Arms under the top flange: they carry the cradle rails, the slats and the side guards. */
function trays(b, s) {
  const z = s.arm - 20, xa = s.xf - 40, xe = s.x1 - 40, stiff = s.xw + 60;
  const at = evenly(xa, xe, 480).map((x) => (Math.abs(x - stiff) < 40 ? stiff + 45 : x));
  const arm = (x, e, name = 'Arm') => bar(b, { name, section: ARM, p: [x, (e * s.tw) / 2, z], q: [x, e * TRAY, z], n: [0, 0, 1], weld: 'p', label: 'arm–web of the beam' });
  for (const e of [-1, 1]) {
    for (const x of at) arm(x, e);
    const x0 = xa - 20, x1 = xe + 20, on = (y, w, t) => { for (const x of at) for (const d of [-1, 1]) b.weld({ points: [[x - 12, e * y + (d * w) / 2, z + 20], [x + 12, e * y + (d * w) / 2, z + 20]], a: 3, label: t }); };
    bar(b, { name: 'Cradle rail', section: LEG, p: [x0, e * (s.rail + T / 2), z + 20 + T / 2], q: [x1, e * (s.rail + T / 2), z + 20 + T / 2], n: [0, 0, 1] });
    on(s.rail + T / 2, T, 'cradle rail–arm');
    for (const y of [s.rail + T + 30, TRAY - 30]) { bar(b, { name: 'Tray slat', section: '5x40', p: [x0, e * y, z + 22.5], q: [x1, e * y, z + 22.5], n: [0, 0, 1] }); on(y, 40, 'tray slat–arm'); }
    bar(b, { name: 'Side guard', section: '5x100', p: [x0, e * (TRAY + 2.5), z + 40], q: [x1, e * (TRAY + 2.5), z + 40], n: [0, 1, 0], remark: 'round the corners and edges' });
    for (const x of at) for (const d of [-20, 20]) b.weld({ points: [[x + d, e * TRAY, z - 10], [x + d, e * TRAY, z + 20]], a: 3, label: 'side guard–arm' });
  }
  return { arm, z };
}

/** Console with the two levers, beside the cylinder on the side where you stand: both hands are away from pusher and wedge. */
function console2(b, s, { arm, z }) {
  const xc = s.xf - 300, y = -TRAY + 20, top = s.zt + 320;
  for (const x of [xc - 180, xc + 180]) {
    arm(x, -1, 'Console arm');
    bar(b, { name: 'Console post', section: ARM, p: [x, y, z + 20], q: [x, y, top], n: [1, 0, 0], weld: 'pq', label: 'console post' });
  }
  bar(b, { name: 'Console plate', section: '10x100', p: [xc - 230, y, top + 5], q: [xc + 230, y, top + 5], n: [0, 0, 1], remark: 'drill for the valve and both lever brackets first' });
  b.hardware({ id: 'splitValve', pos: [xc, y, top + 10], n: [0, 0, 1], as: [1, 0, 0], size: [140, 80, 90], colour: '#565d64', label: 'two-hand valve', explanation: 'bolted on the console plate, its levers 360 mm apart so one hand cannot reach both' });
  for (const e of [-1, 1]) {
    roundShape(b, 'Lever', [xc + e * 180, y, top + 10], 2, 7, 150, '#8d9095');
    roundShape(b, 'Lever knob', [xc + e * 180, y, top + 150], 2, 18, 36, '#b3261e');
    boxShape(b, 'Link of the levers', [e > 0 ? xc + 70 : xc - 180, y - 5, top + 40], [e > 0 ? xc + 180 : xc - 70, y + 5, top + 50], '#8d9095');
    // guard round the lever: two cheeks of the bought bracket
    for (const d of [-1, 1]) boxShape(b, 'Lever guard', [xc + e * 180 - 35, y + d * 45 - 2, top + 10], [xc + e * 180 + 35, y + d * 45 + 2, top + 120], '#565d64');
  }
  b.hardware({ id: 'splitStarter', pos: [xc - 180, y - 20, top - 90], n: [0, -1, 0], as: [1, 0, 0], size: [90, 140, 70], colour: '#d9b21f', label: 'switch with emergency stop', explanation: 'on the console post at the operator’s side' });
  return { xc, top: top + 186 };
}

/**
 * Jockey wheel of a trailer, clamped on the front cross tube beside the beam, on the side of the console where the weight is:
 * wound down it carries that end, so nobody lifts it.
 */
function jockey(b, s) {
  const x = s.front + T / 2 + 38, y = -135, z = s.zb - T / 2, wheel = 100 + UP;
  b.hardware({ id: 'jockeyWheel', pos: [s.front + T / 2, y, z], n: [1, 0, 0], as: [0, 1, 0], size: [100, 45, 10], label: 'clamp of the jockey wheel', explanation: 'bolted on the front cross tube; the tube slides in the clamp, the crank winds ± 200 mm' });
  const tube = (/** @type {string} */ name, /** @type {number} */ r, /** @type {number} */ z0, /** @type {number} */ z1) => roundShape(b, name, [x, y, z0], 2, r, z1 - z0, '#b9bcc0');
  tube('Jockey wheel tube', 24, wheel + 80, z + 35);
  roundShape(b, 'Jockey wheel', [x, y - 30, wheel], 1, 100, 60, '#26272a');
  for (const d of [-1, 1]) boxShape(b, 'Jockey wheel fork', [x - 15, y + d * 35 - 2, wheel - 15], [x + 15, y + d * 35 + 2, wheel + 80], '#b9bcc0');
  boxShape(b, 'Jockey wheel fork', [x - 24, y - 37, wheel + 78], [x + 24, y + 37, wheel + 84], '#b9bcc0');
  boxShape(b, 'Crank of the jockey wheel', [x - 5, y - 5, z + 35], [x + 5, y + 90, z + 43], '#8d9095');
}

/** Wheels hang free behind the rear legs, handles to steer with at the other. */
function moving(b, s) {
  const za = WHEEL_R + GAP, yo = YL + 5, yw = YL + 10 + 60, zh = s.zb - T - 60;
  for (const e of [-1, 1]) {
    const x0 = s.axle - 45, x1 = s.rear + T / 2;
    bar(b, { name: 'Axle plate', section: '10x100', p: [x0, e * yo, za], q: [x1, e * yo, za], n: [0, 1, 0], remark: `hole Ø${D + 1} at 45 mm from the end, both plates clamped together` });
    for (const x of [s.rear - T / 2, x1]) b.weld({ points: [[x, e * YL, za - 50], [x, e * YL, za + 50]], a: 3, label: 'axle plate–leg' });
    b.hole({ pos: [s.axle, e * (YL + 10), za], dir: [0, -e, 0], d: D + 1, L: 10, label: `hole Ø${D + 1} for the axle` });
    bar(b, { name: 'Handle', section: ARM, p: [s.front + T / 2, e * (YL - T / 2), zh], q: [s.x1 + REACH, e * (YL - T / 2), zh], n: [0, 0, 1], weld: 'p', label: 'handle–leg', remark: 'rubber grip over the last 130 mm' });
  }
  cartWheels(b, { xa: s.axle, yw, id: 'cartWheel400', z: za });
  cartAxle(b, { xa: s.axle, z: za, d: D, half: yw + 60 });
  b.article('cartAxle20', 1, `cut to ${2 * yw + 140} mm`);
  jockey(b, s);
  const up = windUp({ gap: GAP, back: s.rear - HEEL - s.axle, reach: s.front + T / 2 + 38 - s.rear + HEEL, wind: WIND });
  if (up.free < 25) b.message('error', 'The jockey wheel winds too little: the rear feet stay on the ground. Move the axle further behind the legs.', 'moving.wind');
  return { up, half: yw + 70, yw, zh, end: s.x1 + REACH, handle: s.x1 + REACH - 65 - s.front - T / 2, grip: s.x1 + REACH - 65 };
}

export function frame(k) {
  const { b, s, p } = k;
  legs(b, s);
  k.unitX = unit(b, s, p.motor);
  const t = trays(b, s);
  k.console = console2(b, s, t);
  k.moving = moving(b, s);
  b.article('splitHoses', 1, 'clear of the sled and the pins, with a sleeve where the operator stands');
  b.article('hydraulicOil', 1, `the cylinder takes ${s.litres.toFixed(1)} l, the tank 15 l`);
  return SLED;
}
