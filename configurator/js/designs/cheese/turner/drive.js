// Drive, climate and control. Motor, chain and electronics sit outside the damp cabinet, behind a cover that needs a tool.
import { axes, distribution } from '../../../blocks/basis.js';
import { boxShape, roundShape } from '../../../blocks/roundShape.js';
import { RUBBER, STEEL } from '../shared.js';
import { HUB, MOTOR_DROP, R45 } from './sizes.js';

const YC = 135, TOP = 115, LOW = 75, DEEP = 120;           // cover: half width inside + board, above the axle, below the motor

export function drive(k) {
  const { b, s } = k, xw = s.Xo, zm = s.Za - MOTOR_DROP, sprocket = xw + 78;
  // stub shafts: the left one ends in its bearing, the right one runs on to the large sprocket
  const inner = s.Xi - HUB;
  roundShape(b, 'Stub shaft', [-s.Xi - 20, 0, s.Za], 0, 12.5, HUB + 20, STEEL);
  roundShape(b, 'Stub shaft', [inner, 0, s.Za], 0, 12.5, sprocket + 20 - inner, STEEL);
  b.article('shaft25', 2, 'stub shafts, pushed through the bearings into the hubs');
  roundShape(b, 'Sprocket 40 teeth', [sprocket, 0, s.Za], 0, 81, 8, STEEL);
  roundShape(b, 'Sprocket 10 teeth', [sprocket, 0, zm], 0, 21, 8, STEEL);
  for (const d of [-1, 1]) b.cladding({ name: 'Chain', poly: [[sprocket, d * 81, s.Za], [sprocket, d * 21, zm], [sprocket, d * 15, zm], [sprocket, d * 75, s.Za]], n: [1, 0, 0], as: [0, 0, 1], t: 8, colour: RUBBER, kg: 0 });
  b.article('chainDrive08B', 1, '10 teeth on the motor, 40 on the shaft');
  roundShape(b, 'Motor shaft', [xw + 64, 0, zm], 0, 6, 26, STEEL);
  cover(k, xw, zm);
  roundShape(b, 'Emergency stop', [xw + 90, YC + 77, s.Za - 45], 0, 20, 22, '#b3261e');
  climate(k);
}

/** Motor and control box hang on the drive side wall: call it inside that assembly, so the manual fits them there. */
export function driveHardware({ b, s }) {
  const xw = s.Xo, zm = s.Za - MOTOR_DROP;
  b.hardware({ id: 'wormMotor24', pos: [xw, 0, zm], n: [1, 0, 0], as: [0, 1, 0], size: [150, 90, 64], label: 'worm gear motor', explanation: 'screwed through the boards into the motor rail; slotted holes to tension the chain', colour: '#4d5a66' });
  b.hardware({ id: 'controlBox', pos: [xw, YC + 22 + 55, s.Za + 10], n: [1, 0, 0], as: [0, 0, 1], size: [220, 90, 90], label: 'control box with emergency stop', explanation: 'outside the cabinet, within reach', colour: '#9aa3aa' });
}

/** Sensor and cooler belong to the rear wall. */
export function climateHardware(k) {
  const { b, s } = k;
  b.hardware({ id: 'climateSensor', pos: [-s.Xi + 60, s.Yi, s.Zt - R45 - 60], n: [0, -1, 0], as: [0, 0, 1], size: [70, 30, 20], label: 'temperature and humidity sensor', explanation: 'high on the rear wall, out of the mist', colour: '#f0f0f0' });
  if (k.cooled) b.hardware({ id: 'wallCooler', pos: [k.coolerX, s.y1 + 22, s.Zt - R45 - 130], n: [0, 1, 0], as: [0, 0, 1], size: [200, 200, 110], label: 'cooler', explanation: 'through an opening in the rear wall, between two studs', colour: '#6d757c' });
}

/** Box of glued boards over chain and sprockets, on two cleats: a tool is needed to take it off. */
function cover({ b, s, sideBoards }, xw, zm) {
  const A = axes(b, { o: [xw, 0, 0], u: [0, 1, 0], v: [1, 0, 0] }), z0 = zm - LOW, z1 = s.Za + TOP, t = 22;
  b.begin('Chain cover', 'glued box over chain and sprockets, screwed to two cleats on the wall');
  // the cleats are screwed into a wall board, not into the gap between two
  const inBoard = (y0, y1) => { for (let y = y0; y <= y1; y += 1) if (sideBoards.some((q) => y > q.a0 + 4 && y < q.a1 - 4)) return y; return (y0 + y1) / 2; };
  for (const d of [-1, 1]) {
    const ys = d > 0 ? inBoard(YC - 26, YC - 7) : inBoard(-YC + 7, -YC + 26);
    const a = d * YC, c = d * (YC + t);
    A.block('Cover cleat', '21x33', [d * (YC - 33), 0, z0 + 40], [a, 21, z1 - 40], { groups: ['planed'] });
    for (const f of [0.08, 0.5, 0.92]) A.screw([ys, 21, z0 + 40 + f * (z1 - z0 - 80)], [0, -1, 0], { through: 21, receive: 22, insertion: 14, type: 'woodScrew', label: 'cover cleat–wall' });
    A.block('Cover side', '22x120', [a, 0, z0], [c, DEEP, z1]);
    for (const f of [0.1, 0.5, 0.9]) A.screw([c, 10.5, z0 + 40 + f * (z1 - z0 - 80)], [-d, 0, 0], { through: t, receive: 33, insertion: 23, type: 'woodScrew', label: 'cover side–cleat (takes the cover off)' });
    for (const z of [z0 + 11, z1 - 11]) for (const v of [35, 85]) A.screw([c, v, z], [-d, 0, 0], { through: t, receive: 200, insertion: 35, type: 'woodScrew', label: 'cover side–end (+ glue)' });
    b.glue(2);
  }
  for (const z of [z0, z1 - t]) A.block('Cover end', '22x120', [-YC, 0, z], [YC, DEEP, z + t]);
  for (const q of distribution(-YC - t, YC + t, 95, 0, 'equal')) A.block('Cover front board', '22x95', [q.a0, DEEP, z0], [q.a1, DEEP + t, z1], { rip: q.rip, ripCuts: q.rip ? 1 : 0, glued: true, visible: 'front' });
  for (const d of [-1, 1]) {
    b.glueSeamLine(A.p(d * (YC + 11), DEEP, z0 + 5), A.p(d * (YC + 11), DEEP, z1 - 5));
    b.glueSeamLine(A.p(-YC, DEEP, d < 0 ? z0 + 11 : z1 - 11), A.p(YC, DEEP, d < 0 ? z0 + 11 : z1 - 11));
  }
  b.glue(8);
  b.end();
}

function climate(k) {
  const { b, s } = k;
  // the tray lies under the lowest point of the swing
  const tx = Math.min(200, s.Xi - 60);
  boxShape(b, 'Water tray', [-tx, -150, s.Zd + 3], [tx, 150, s.Zd + 43], '#4b7ea8');
  b.article('plasticTray', 1, 'on the floor under the rotor');
  b.article('fogger24', 1, 'in the water tray; switched by the humidity sensor');
}
