// Drive: motor on the base at the straw end, V-belt up to the drum, and a closed guard over both pulleys.
import { distribution } from '../../../blocks/basis.js';
import { YI, BOARD, MOTOR_BASE, rpmFor } from './sizes.js';

const DEEP = 95, YG = 100, T = 21, FACE = DEEP + T + 3, STEEL = '#9aa3a9', RUBBER = '#26292b', AXIS = 90;   // guard: inside depth and half width; motor shaft above its feet
const HZ = 50, MOTOR = 1400;

/** Any speed, with a new or a used motor. */
export const byInverter = (p) => p.drive === 'inverter' || p.drive === 'inverterUsed';

/** Pulleys (motor, drum), drum speed and inverter frequency for what is threshed. */
export function speeds(p, s) {
  // without an inverter: step pulleys, the second pair for beans or for a gentler speed for grain
  const fixed = !byInverter(p), slow = fixed && p.crop === 'beans', table = { grain: 18, beans: 9 };
  const out = Object.fromEntries(Object.entries(table).map(([crop, v]) => {
    const [m, d] = slow && crop === 'beans' ? [63, 160] : [90, 125], full = (MOTOR * m) / d;
    return [crop, { m, d, rpm: fixed ? full : rpmFor(v), hz: fixed ? HZ : (HZ * rpmFor(v)) / full }];
  }));
  return { fixed, step: slow, gentle: fixed && !slow ? (MOTOR * 80) / 132 : 0, ...out };
}

// Hardware goes with the part that holds it: these are called inside the assemblies of the frame, so the manual fits it there.
export function bearings({ b, s }) {
  for (const e of [-1, 1]) b.hardware({ id: 'flangeBearing25iron', pos: [e * s.XF, 0, s.za], n: [e, 0, 0], as: [0, 1, 0], size: [130, 60, 25], label: 'flange bearing', explanation: 'on the outside of the bearing rail, 2 bolts M10 with large washers' });
}
export function motor({ b, s, p }) {
  b.hardware({ id: { single: 'motor15single', power: 'motor15used', inverterUsed: 'motor15used' }[p.drive] ?? 'motor15three', pos: [s.XF + FACE + 130, 0, MOTOR_BASE], n: [0, 0, 1], as: [1, 0, 0], size: [160, 180, 12], label: 'motor 1.5 kW', explanation: 'bolted with 4 × M8 in slots of 40 mm to tension the belt', colour: '#3f5a73' });
  b.article('motorBolt80', 4, 'motor to the base board, in slots of 40 mm');
}
/** Inverter and fan controller on the front wall, away from chaff and straw. */
export function controls({ b, s, p }) {
  const y = -YI - BOARD, zw = (s.midRail + 95 + s.za) / 2;
  if (byInverter(p)) {
    b.hardware({ id: 'inverter15', pos: [s.XI - 110, y, zw], n: [0, -1, 0], as: [1, 0, 0], size: [230, 170, 180], label: 'frequency inverter', explanation: 'on the front wall, in a closed box; sets the speed of the drum', colour: '#c9ced2' });
    b.article('contactor20', 1, 'in the box, before the inverter: emergency stop, lid switch and chute switches in series with its coil');
    b.article('inverterBox', 1, 'keeps dust and straw out of the inverter');
  } else b.hardware({ id: 'motorStarter', pos: [s.XI - 110, y, zw], n: [0, -1, 0], as: [1, 0, 0], size: [130, 170, 100], label: 'magnetic starter', explanation: 'on the front wall; emergency stop, lid switch and chute switches in series with its coil', colour: '#c9ced2' });
  b.hardware({ id: 'fanSpeed', pos: [s.XI - 280, y, zw - 20], n: [0, -1, 0], as: [1, 0, 0], size: [80, 80, 60], label: 'speed controller of the fans', explanation: 'on the front wall: more or less wind', colour: '#e4e6e8' });
}

export function drive(k) {
  const { b, s, p, round } = k, v = speeds(p, s), run = v[p.crop], zm = MOTOR_BASE + AXIS, face = s.XF + FACE;
  round('Shaft Ø25', [-s.XF - 32, 0, s.za], 0, 12.5, s.belt + 14 + s.XF + 32, STEEL);
  b.article('shaft25Drum', 1, `${Math.round(s.belt + 14 + s.XF + 32)} mm, through the drum and both bearings`);
  round('Pulley on the drum', [s.belt - 16, 0, s.za], 0, run.d / 2, 32, STEEL);
  round('Pulley on the motor', [s.belt - 16, 0, zm], 0, run.m / 2, 32, STEEL);
  for (const d of [-1, 1]) b.cladding({ name: 'V-belt', poly: [[s.belt - 6, d * run.d / 2, s.za], [s.belt - 6, d * run.m / 2, zm], [s.belt - 6, d * (run.m / 2 - 8), zm], [s.belt - 6, d * (run.d / 2 - 8), s.za]], n: [1, 0, 0], as: [0, 0, 1], t: 12, colour: RUBBER, kg: 0 });
  b.article(v.step ? 'beltDriveStep' : v.gentle ? 'beltDriveTwo' : 'beltDrive', 1, v.step ? 'large motor pulley for grain, small one for beans' : v.gentle ? 'small motor pulley to start with, large one for full speed' : 'from the motor to the drum');
  round('Motor', [face, 0, zm], 0, AXIS - 6, 270, '#3f5a73', { kg: 16 });
  round('Motor shaft', [face - 50, 0, zm], 0, 12, 50, STEEL);
  guard(k);
  return v;
}

/** Box over belt and pulleys, open below: it lifts off upwards once its screws are out. */
function guard({ b, A, s }) {
  const x0 = s.XF, x1 = x0 + DEEP, z0 = MOTOR_BASE, z1 = s.za + 110, cleats = [[s.endRail + 3, s.endRail + 92], [s.za - 70, s.za + 70]];
  b.begin('Belt guard', 'closed box over belt and pulleys; four cleats hold it to the rails, only a tool takes it off');
  for (const d of [-1, 1]) {
    for (const [a, c] of cleats) {
      A.block('Guard cleat', '21x33', [x0, d * (YG - 33), a], [x0 + T, d * YG, c], { groups: ['planed'] });
      for (const z of [a + 18, c - 18]) A.screw([x0 + T, d * (YG - 18), z], [-1, 0, 0], { through: T, receive: 45, insertion: 28, type: 'woodScrew', label: 'guard cleat–rail' });
      for (const z of [a + 32, c - 32]) A.screw([x0 + T / 2, d * (YG + T), z], [0, -d, 0], { through: T, receive: 33, insertion: 23, type: 'woodScrew', label: 'guard side–cleat (takes the guard off)' });
    }
    A.block('Guard side', '21x95', [x0, d * YG, z0], [x1, d * (YG + T), z1]);
    for (const x of [30, 70]) A.screw([x0 + x, d * (YG + T), z1 - T / 2], [0, -d, 0], { through: T, receive: 2 * YG, insertion: 29, type: 'woodScrew', label: 'guard side–top (+ glue)' });
  }
  A.block('Guard top', '21x95', [x0, -YG, z1 - T], [x1, YG, z1]);
  const boards = distribution(-YG - T, YG + T, 95, 0, 'equal');
  for (const [i, q] of boards.entries()) {
    const mid = i === 1, za = mid ? z0 + 2 * AXIS - 40 : z0;
    A.block('Guard front board', '21x95', [x1, q.a0, za], [x1 + T, q.a1, z1], { rip: q.rip, ripCuts: q.rip ? 1 : 0, glued: true, ...(mid ? { remark: 'shorter: the motor shaft passes below it, the motor closes the gap' } : {}) });
    if (mid) for (const y of [-24, 24]) A.screw([x1 + T, y, z1 - T / 2], [-1, 0, 0], { through: T, receive: DEEP, insertion: 29, type: 'woodScrew', label: 'guard front–top (+ glue)' });
    else { const n = 5, d = i ? 1 : -1; for (let j = 0; j < n; j++) A.screw([x1 + T, d * (YG + T / 2), za + 60 + (j * (z1 - za - 120)) / (n - 1)], [-1, 0, 0], { through: T, receive: DEEP, insertion: 29, type: 'woodScrew', label: 'guard front–side (+ glue)' }); }
  }
  b.glue(6);
  b.end();
}
