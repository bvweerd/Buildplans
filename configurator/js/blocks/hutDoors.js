// Doors of a small animal house (hut.js): the front door that folds down as the ramp, and a cleaning door over most of the rear wall.
// k holds b, X, Y, zF as in hut.js, and the openings `open` (front) and `rear`.
import { axes } from './basis.js';
import { distributeBoards } from './distribute.js';
import { framedDoor } from './door.js';
import { doorTrim } from './doorTrim.js';
import { FLOOR_BOARD as TB } from './raisedFloor.js';

/** The front door folds down on two hinges and is the ramp: upright boards with rungs on the side that faces up. */
export function rampDoor(k) {
  const { b, Y, zF, open } = k;
  const u0 = open.u0 - 25, u1 = open.u1 + 25, z1 = open.z1 + 30, y0 = -Y - TB - 22, y1 = -Y - TB;
  const boards = distributeBoards(u0, u1, 120, 2, 60);
  // trim round it: the hinges lie on the board below the door, the hasps reach over to the ones beside it
  const A = axes(b, { o: [0, y1, 0] }), zb = Math.max(84, zF - 98);
  b.begin('Trim round the ramp opening', 'as thick as the door; the lower board from the front into the floor frame, the others from inside');
  const c = u1 + 98;
  b.block({ name: 'Threshold board', section: '22x95', groups: ['panel'], rip: zF - 3 - zb < 94.9 ? zF - 3 - zb : undefined, ripCuts: zF - 3 - zb < 94.9 ? 1 : 0, min: [-c, y0, zb], max: [c, y1, zF - 3], remark: 'as thick as the door: the short leaves of the hinges lie on it' });
  for (let i = 0; i < 4; i++) for (const e of [-1, 1]) b.screw({ pos: [(-1 + (2 * i) / 3) * (c - 45) + 12 * e, y0, (zb + Math.min(zF - 20, zF - 3)) / 2 + 12 * e], dir: [0, 1, 0], through: 22 + TB, receive: 45, insertion: 38, type: 'deckScrew', label: 'threshold board–rim joist (from outside)' });
  for (const s of [-1, 1]) doorTrim(A, { u0: s < 0 ? -c : u1 + 3, u1: s < 0 ? u0 - 3 : c, z0: zF, z1, wall: TB });
  b.end();
  b.begin('Ramp door', 'boards with rungs inside; hinged at the bottom, it folds down as the ramp');
  for (const r of boards) b.block({ name: 'Ramp door board', section: '22x120', groups: ['panel'], rip: r.rip, ripCuts: r.rip ? 1 : 0, min: [r.a0, y0, zF], max: [r.a1, y1, z1], remark: 'untreated inside' });
  const c0 = open.u0 + 5, c1 = open.u1 - 5;
  for (let z = zF + 50; z + 45 < open.z1 - 10; z += 110) {
    b.block({ name: 'Ramp rung', section: '28x45', groups: ['batten'], min: [c0, y1, z], max: [c1, y1 + 28, z + 45], remark: 'on the inside face' });
    for (const r of boards) {
      const a = Math.max(r.a0, c0) + 9, c = Math.min(r.a1, c1) - 9;
      for (const x of c - a >= 25 ? [a, c] : c >= a ? [(a + c) / 2] : []) b.screw({ pos: [x, y1 + 28, z + 22.5], dir: [0, -1, 0], through: 28, receive: 22, insertion: 14, type: 'deckScrew', label: 'rung–ramp door' });
    }
  }
  for (const s of [-1, 1]) {
    const x = s * (open.u1 - 50);
    b.hardware({ id: 'teeHinge', pos: [x, y0, zF + 150], n: [0, -1, 0], as: [0, 0, 1], hingeAxis: [1, 0, 0], group: 'ramp', pin: [x, y0, zF], size: [300, 40, 3], label: 'T-hinge', explanation: 'long leaf up the ramp door, short leaf on the threshold board below it' });
    b.hardware({ id: 'hasp', pos: [s * (u1 - 12), y0, open.z1 - 40], n: [0, -1, 0], as: [0, 0, 1], size: [100, 35, 4], label: 'hasp', explanation: 'two hasps hold the ramp door closed on the trim beside it, each with a carabiner (a fox opens a simple hook)' });
  }
  b.article('carabiner', 2, 'through the eyes of the two hasps of the ramp door');
  b.hardware({ id: 'pullHandle', pos: [0, y0, open.z1 - 40], n: [0, -1, 0], as: [1, 0, 0], size: [150, 25, 4], label: 'handle', explanation: 'to lift the ramp door' });
  b.end();
}

/** Door over most of the rear wall, to muck out straight from the floor. */
export function cleaningDoor(k) {
  const { b, Y, zF, rear } = k;
  const A = axes(b, { o: [0, Y + TB, 0], u: [-1, 0, 0], v: [0, -1, 0] });
  const u0 = rear.u0 - 30, u1 = rear.u1 + 30, z0 = zF - 20, z1 = rear.z1 + 30;
  b.begin('Trim beside the rear opening', 'as thick as the door, screwed from inside');
  for (const [a, c] of [[u0 - 98, u0 - 3], [u1 + 3, u1 + 98]]) doorTrim(A, { u0: a, u1: c, z0, z1, wall: TB });
  b.end();
  b.begin('Cleaning door', 'overlay door with the frame on the inside, T-hinges at one side, a hasp at the other');
  const boards = distributeBoards(u0, u1, 95, 2, 40).map((r) => /** @type {[number, number]} */ ([r.a0, r.a1]));
  framedDoor(A, { u0, u1, z0, z1, v: 0, size: '22x95', boards, casing: 'inside', casingU: [rear.u0 + 4, rear.u1 - 4], casingZ: [zF + 8, rear.z1 - 8], hingeLeft: true, hingeExplanation: 'on the rails; short leaf on the trim beside the door' });
  const zm = (z0 + z1) / 2;
  b.hardware({ id: 'hasp', pos: A.p(u1 - 12, -22, zm), n: A.d(0, -1, 0), as: A.d(1, 0, 0), size: [100, 35, 4], label: 'hasp', explanation: 'cleaning door closed with a carabiner' });
  b.hardware({ id: 'pullHandle', pos: A.p(u1 - 45, -22, zm + 90), n: A.d(0, -1, 0), as: A.d(0, 0, 1), size: [130, 25, 4], label: 'handle' });
  b.article('carabiner', 1, 'through the eye of the hasp of the cleaning door');
  b.end();
}
