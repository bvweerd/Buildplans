// Cabinet with a small roof that stands outside on its posts: a post frame closed with upright boards, a floor, one or two Z-doors
// and a roof that drips off at the front. Garden tool cabinet, smoker, solar dryer, battery cabinet.
// k holds the sizes (cabinetGeometry) and the builder b; the front is at −y.
import { axes, bevelledSurface } from './basis.js';
import { framedDoor } from './door.js';
import { equalBoards } from './distribute.js';
import { lathWall, postFrame, smallRoof } from './postBox.js';

const P = 45, T = 22, LAP = 20, PITCH = (8 * Math.PI) / 180;

/** Sizes from the outside width and depth and the clear height of the door opening; floor: underside of the floor rails. */
export function cabinetGeometry({ width, depth, height, floor }) {
  const X = (width - 2 * T) / 2, D = depth, yv = -D / 2 + 2 * T, ya = D / 2 - T, tan = Math.tan(PITCH), DECK = floor + P + T;
  const Hf = DECK + height + 65, zT = (y) => Hf + (y - yv) * tan;                    // roof plane: top of posts and walls
  return { X, D, yv, ya, tan, ca: Math.cos(PITCH), sa: Math.sin(PITCH), Hf, zT, FLOOR: floor, DECK };
}

/**
 * Posts, rails and walls. sides / rear: undersides of the extra rails between the floor and the roof; rearFrom: the rear
 * boards start here (the wall below stays open for a duct). legs: height of a ring of rails between long legs. vents: heights of
 * ventilation holes in the side walls (cabinetVents), made together with the walls.
 */
export function cabinetBase({ b, X, yv, ya, zT, FLOOR }, { sides = [], rear = [], rearFrom = undefined, legs = undefined, vents = [] } = {}) {
  const low = FLOOR - 40, low1 = legs === undefined ? [] : [legs];
  b.begin('Frame', 'four posts with rails at the sides, front and rear');
  postFrame(b, { X, yv, ya, zT, rail: '45x45', sides: [...low1, FLOOR, ...sides], front: { top: true, z: [...low1, FLOOR] }, rear: { top: true, z: [...low1, FLOOR, ...rear] } });
  b.end();
  b.begin('Walls', 'upright boards, screwed from inside through the rails');
  for (const s of [-1, 1]) lathWall(axes(b, { o: [s * X, 0, 0], u: [0, 1, 0], v: [s, 0, 0] }), { name: 'Side board', size: '22x95', u0: yv, u1: ya + T, z0: low, top: zT, rows: (y) => [FLOOR + 22, ...sides.map((z) => z + 22), zT(Math.min(Math.max(y, yv), ya)) - 23], gap: 1, closed: true });
  lathWall(axes(b, { o: [0, ya, 0], u: [1, 0, 0], v: [0, 1, 0] }), { name: 'Rear board', size: '22x95', u0: -X, u1: X, z0: rearFrom ?? low, top: () => zT(ya), rows: () => [...(rearFrom ? [] : [FLOOR + 22]), ...rear.map((z) => z + 22), zT(ya) - 23], gap: 1, closed: true, within: [-X, X] });
  cabinetVents({ b, X, yv, ya }, vents);
  b.end();
}

/** Fixing heights from za to zb, at most 650 apart. */
const heights = (za, zb) => { const n = Math.max(1, Math.ceil((zb - za) / 650 - 0.05)); return Array.from({ length: n + 1 }, (_, i) => Math.round(za + (i * (zb - za)) / n)); };

/**
 * Floor, fixed stiles on the front posts, the board over the door and the doors. Returns the opening. The front layer of stiles
 * and head stays LAP back from the opening: the door frame lies in that rebate and closes against the inner layer.
 * lock: true for a hasp with a padlock, 'latch' for a night latch that opens from inside without a key, false for a sliding bolt.
 */
export function cabinetFront({ b, X, yv, ya, zT, FLOOR, DECK }, { floorGap = 3, lock = /** @type {boolean | 'latch'} */ (true), fixAt = undefined } = {}) {
  const low = FLOOR - 40;
  const xs = X - P;
  b.begin('Floor', 'boards from front to rear on the rails');
  for (const [a, c] of equalBoards(-xs, xs, 95, floorGap)) {
    b.block({ name: 'Floor board', section: '22x95', min: [a, yv, FLOOR + P], max: [c, ya, DECK], rip: c - a < 94.99 ? c - a : undefined, ripCuts: 1 });
    for (const y of [yv + 22, ya - 22]) for (const x of c - a >= 70 ? [a + 18, c - 18] : [(a + c) / 2]) b.screw({ pos: [x, y, DECK], dir: [0, 0, -1], through: T, receive: P, insertion: 26, type: 'deckScrew', label: 'floor board–rail' });
  }
  b.end();
  const zHead = Math.floor(zT(yv - 2 * T)) - 1, zd1 = zHead - 60, zd0 = FLOOR + 10;
  b.begin('Front', 'a double stile on each front post and a double board over the door');
  for (const s of [-1, 1]) {
    for (const [y0, name] of /** @type {[number, string][]} */ ([[yv - T, 'Door stop stile'], [yv - 2 * T, 'Front door stop stile']])) {
      const w = y0 < yv - T ? 95 - LAP : 95, [a, c] = s < 0 ? [-X - T, w - X - T] : [X + T - w, X + T];
      b.block({ name, section: '22x95', rip: w < 95 ? w : undefined, ripCuts: w < 95 ? 1 : 0, min: [a, y0, low], max: [c, y0 + T, zHead], remark: 'glued in two layers: carries the T-hinges and the hasp' });
    }
    b.glueSeamLine([s * X, yv - T, low], [s * X, yv - T, zHead]); b.glue(1);
    for (const z of fixAt ? [...fixAt, zHead - 120] : heights(low + 90, zHead - 120)) b.screw({ pos: [s * (X - P / 2), yv + P, z], dir: [0, -1, 0], through: P, receive: 2 * T, insertion: 38, type: 'structuralScrew5', label: 'door stop stile–front post (from inside)' });
  }
  const xi = X - 73;
  for (const [y0, name] of /** @type {[number, string][]} */ ([[yv - T, 'Head board'], [yv - 2 * T, 'Front head board']])) {
    const lap = y0 < yv - T ? LAP : 0, za = zd1 + 3 + lap;
    b.block({ name, section: '22x95', rip: zHead - za, ripCuts: 1, min: [-xi - lap, y0, za], max: [xi + lap, y0 + T, zHead] });
  }
  b.glueSeamLine([-xi, yv - T, zHead], [xi, yv - T, zHead]); b.glue(1);
  // the front top rail lies 45 high under the roof plane: screw from inside through it into the head boards
  const zs = Math.max(zd1 + 25, zT(yv) - 30);
  for (const x of [-xi + 40, 0, xi - 40]) b.screw({ pos: [x, yv + P, zs], dir: [0, -1, 0], through: P, receive: 2 * T, insertion: 38, type: 'structuralScrew5', label: 'head board–front top rail (from inside)' });
  b.end();
  doors(b, { u0: -xi + 3, u1: xi - 3, yv, zd0, zd1, two: 2 * xi - 6 > 800, lock });
  return { xi, zd0, zd1, zHead };
}

function doors(b, { u0, u1, yv, zd0, zd1, two, lock }) {
  const A = axes(b), leaves = two ? [[u0, -1.5, true], [1.5, u1, false]] : [[u0, u1, true]], zm = Math.min(1050, zd0 + 0.6 * (zd1 - zd0));
  for (const [i, [a, c, left]] of leaves.entries()) {
    // the frame reaches LAP past the boards at the hinges, the lock and the top; at a double door the right one closes over the left
    const fa = a - LAP, fc = two && left ? c - LAP : c + LAP;
    b.begin(two ? (left ? 'Left door' : 'Right door') : 'Door', 'boards with a frame and braces, T-hinges on the rails');
    const { yF } = framedDoor(A, { u0: a, u1: c, z0: zd0, z1: zd1, v: yv, size: '22x95', boards: equalBoards(a, c, 95, 2), boardName: 'Door board', casingU: [fa, fc], casingZ: [zd0, zd1 + LAP], hingeLeft: left, hingeExplanation: 'on the door rails and the fixed stile' });
    if (!two || i === 1) {
      const xl = two ? fa : fc, dir = two ? -1 : 1;                 // lock side: the hasp reaches over the joint
      if (lock === 'latch') {
        b.hardware({ id: 'nightLatch', pos: [(two ? a : c) - dir * 36, yv, zm], n: [0, 1, 0], as: [1, 0, 0], size: [70, 60, 28], label: 'night latch', explanation: 'snaps shut by itself; key outside, knob inside; its keeper on the back of the fixed stile' });
        b.hole({ pos: [(two ? a : c) - dir * 36, yF, zm], dir: [0, 1, 0], d: 32, L: yv - yF, label: 'hole Ø32 for the cylinder of the night latch' });
      } else if (lock) b.hardware({ id: 'hasp', pos: [xl + dir * 1.5, yF, zm], n: [0, -1, 0], as: [1, 0, 0], size: [120, 35, 4], label: 'hasp', explanation: 'with a padlock' });
      else b.hardware({ id: 'towerBolt', pos: [xl + dir * 1.5, yF, zm], n: [0, -1, 0], as: [1, 0, 0], size: [100, 30, 12], label: 'sliding bolt', explanation: 'from the door over the fixed stile' });
      b.hardware({ id: 'pullHandle', pos: [xl - dir * 45, yF, zm + 90], n: [0, -1, 0], as: [0, 0, 1], size: [140, 25, 4], label: 'door handle' });
      if (lock === true) b.article('padlock', 1, 'for the hasp');
    } else {
      // left leaf of a double door: bolts at top and bottom, on the inside
      for (const z of [zd1 - 90, zd0 + 150]) b.hardware({ id: 'towerBolt', pos: [c - 45, yv, z], n: [0, 1, 0], as: [0, 0, 1], size: [100, 30, 12], label: 'sliding bolt (inside)', explanation: 'into the head board and the floor' });
      b.hardware({ id: 'pullHandle', pos: [c - 45, yF, zm + 90], n: [0, -1, 0], as: [0, 0, 1], size: [140, 25, 4], label: 'door handle' });
    }
    b.end();
  }
}

/** Boards down the slope on the front and rear top rails, falling to the front, with EPDM and a drip edge. */
export function cabinetRoof({ b, X, yv, ya, zT, ca, sa }) {
  const yr = ya + T, yf = yv - 2 * T - 45, dir = [0, -ca, -sa], n = [0, -sa, ca];
  const Q = bevelledSurface([0, yr, zT(yr)], dir, n), sOf = (y) => (yr - y) / ca, Ls = sOf(yf), xR = X + T + 15;
  b.begin('Roof', 'boarding down the slope, EPDM in one piece and a drip edge');
  smallRoof(b, Q, { Ls, x0: -xR, x1: xR, n, dir, supports: [sOf(ya - 22.5), sOf(yv + 22.5)], from: -X, to: X, down: true, label: 'roof boarding–top rail' });
  b.end();
}

/** Heights of runners (tops) moved up where a runner of 45 high would run into one of the rear rails (undersides `rails`). */
export const clearOfRails = (zs, rails) => zs.map((z) => { const r = rails.find((a) => z > a && z - P < a + P); return r === undefined ? z : r + 2 * P; });

const PACK = 28;
/** Packing laths on the posts from under the lowest to over the highest runner, interrupted at the rear rails (undersides). */
function packing({ b, X, yv, ya }, zs, rails) {
  const low = Math.min(...zs) - P - 25, high = Math.max(...zs) + 35;
  for (const s of [-1, 1]) for (const [y, cuts] of /** @type {[number, number[]][]} */ ([[yv, []], [ya - P, rails]])) {
    let z0 = low;
    for (const c of [...cuts.filter((r) => r + P > low && r < high).sort((m, n) => m - n), high]) {
      const on = zs.filter((z) => z > z0 && z <= c), x = s * (X - P);
      if (on.length) {
        b.block({ name: 'Runner packing', section: '28x45', groups: ['batten'], min: [Math.min(x, x - s * PACK), y, z0], max: [Math.max(x, x - s * PACK), y + P, c] });
        // above every runner and one under the lowest, clear of the screws of the runners
        for (const z of [Math.max(z0 + 12, Math.min(...on) - P - 13), ...on.map((z) => Math.min(z + 22, c - 12))]) b.screw({ pos: [x - s * PACK, y + P / 2, z], dir: [s, 0, 0], through: PACK, receive: P, insertion: 32, type: 'deckScrew', label: 'runner packing–post' });
      }
      z0 = c + P;
    }
  }
}

/**
 * Runners 28 × 45 on the inside of the side posts for trays, racks or shelves; zs: their tops. Returns the room between them.
 * slide: something rigid slides in through the door, which is narrower than the room between the posts. The runners then stand
 * on packing laths level with the door opening: those guide a tray at its sides. rails: undersides of the rear rails.
 */
export function cabinetRunners({ b, X, yv, ya }, zs, { name = 'Runner', slide = false, rails = [] } = {}) {
  b.begin('Runners', 'laths on the inside of the posts', { perKind: true });
  if (slide) packing({ b, X, yv, ya }, zs, rails);
  const pack = slide ? PACK : 0;
  for (const s of [-1, 1]) for (const z of zs) {
    const x = s * (X - P - pack);
    b.block({ name, section: '28x45', groups: ['batten'], min: [Math.min(x, x - s * 28), yv, z - 45], max: [Math.max(x, x - s * 28), ya, z], remark: 'round over the top edges' });
    for (const y of [yv + P / 2, ya - P / 2]) for (const dz of [-33, -12]) b.screw({ pos: [x - s * 28, y, z + dz], dir: [s, 0, 0], through: 28 + pack, receive: P, insertion: slide ? 34 : 32, type: slide ? 'structuralScrew5' : 'deckScrew', label: 'runner–post' });
  }
  b.end();
  return { x: X - P - pack - 28, y0: yv, y1: ya };
}

/** Round ventilation holes Ø100 with a grille in both side walls at the heights zs. */
export function cabinetVents({ b, X, yv, ya }, zs) {
  const y = (yv + ya) / 2;
  for (const s of [-1, 1]) for (const z of zs) {
    b.hole({ pos: [s * (X + T), y, z], dir: [-s, 0, 0], d: 100, L: T, label: 'ventilation hole Ø100' });
    b.hardware({ id: 'wallGrille', pos: [s * (X + T), y, z], n: [s, 0, 0], as: [0, 1, 0], size: [130, 130, 6], label: 'ventilation grille Ø100', explanation: 'over the holes in the side walls, with insect mesh' });
  }
}
