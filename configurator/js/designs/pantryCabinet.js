// Pantry cabinet: deep shelves below for boxes and preserves, shallower shelves above behind spice racks on the doors, so
// nothing hides at the back. Shelf heights follow what is stored; the shelf load is that of full 1-litre jars.
import { anchorToWall, backBoards, fixedBoard, glued, pineDoor, pineFrame, pinShelf, PLINTH, plinthBoard, sidePanels, T, TB, wallRail } from '../blocks/pineCabinet.js';
import { cornerCleat } from '../blocks/basis.js';
import { dowelJoint } from '../blocks/dowel.js';
import { finishParameter, number } from '../blocks/parameters.js';
import { ownWeight, wallParameter } from '../blocks/wallHanging.js';
import { handleParameter } from '../blocks/pull.js';

const GAP = 3, RACK = 95;                                   // between two doors; depth of a door rack
const JAR = 110, JAR_KG = 1.7;                              // a full 1-litre preserve jar takes 110 × 110 mm
/** Clear heights from the bottom up; the last one repeats. */
const STORE = {
  mix: { label: 'Mixed: boxes below, jars and tins above', heights: [330, 330, 240, 240, 200, 180] },
  jars: { label: 'Mostly jars and tins', heights: [240, 240, 220, 200, 180] },
  boxes: { label: 'Mostly boxes and packets', heights: [340, 340, 320, 300] },
};

export default {
  id: 'pantryCabinet', name: 'Pantry cabinet', sv: 'Skafferiskåp', category: 'Kitchen & dining', outside: false,
  description: 'Tall pantry of solid pine: deep shelves below, shallower ones above behind spice racks on the doors, shelf heights by jar and box size.',
  parameters: [
    number('width', 'Width', 400, 1000, 600, { hint: 'above 700 mm: two doors and a partition' }),
    number('height', 'Height', 1400, 2200, 2000),
    number('depth', 'Depth', 300, 500, 400),
    { id: 'store', label: 'What goes in it', group: 'Layout', type: 'choice', defaultValue: 'mix', options: Object.entries(STORE).map(([value, s]) => ({ value, label: s.label })) },
    { id: 'racks', label: 'Spice racks on the doors', group: 'Layout', type: 'tick', defaultValue: true, hint: 'the shelves behind them are 100 mm shallower' },
    wallParameter,
    finishParameter('lacquer'),
    handleParameter(),
  ],
  groups: () => ['planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const c = pineFrame(b, p.width, p.height, p.depth), two = p.width > 700;
    Object.assign(c, { p, two, bays: two ? [[-c.xi, -T / 2], [T / 2, c.xi]] : [[-c.xi, c.xi]] });
    c.levels = shelfLevels(p);
    carcass(c);
    // the order of building (and of the manual): the loose shelves go in when the back is on
    backBoards(c);
    shelves(c);
    const kg = ownWeight(b);
    const door = doors(c);
    finish(c, kg, door);
  },
};

/** Undersides of the shelves; the one nearest the middle is fixed. */
function shelfLevels(p) {
  const h = STORE[p.store].heights, z0 = PLINTH + T, z1 = p.height - T;
  const clear = [];
  let used = 0;
  for (let i = 0; ; i++) {
    const c = h[Math.min(i, h.length - 1)];
    if (used + c + (clear.length ? T : 0) > z1 - z0) break;
    used += c + (clear.length ? T : 0);
    clear.push(c);
  }
  // what is left is shared by all compartments
  const extra = (z1 - z0 - used) / clear.length;
  const zs = [];
  let z = z0;
  for (let i = 0; i < clear.length - 1; i++) { z += clear[i] + extra; zs.push(Math.round(z)); z += T; }
  const mid = p.height * 0.48;
  const fixed = zs.reduce((best, q, i) => (Math.abs(q - mid) < Math.abs(zs[best] - mid) ? i : best), 0);
  return { zs, fixed };
}

function carcass(c) {
  const { b, H, yF, yB, two } = c, zf = c.levels.zs[c.levels.fixed];
  b.begin('Carcass', 'glued side panels; bottom, fixed shelf and top with dowels, wall rail and plinth');
  sidePanels(c);
  fixedBoard(c, { name: 'Bottom', z: PLINTH, extra: { visible: 'upper' } });
  fixedBoard(c, { name: 'Top', z: H - T });
  fixedBoard(c, { name: 'Fixed shelf', z: zf, y0: yF + 25, extra: { visible: 'upper' } });
  plinthBoard(c);
  if (two) for (const [z0, z1] of [[PLINTH + T, zf], [zf + T, H - T]]) {
    glued(b, { name: 'Partition', min: [-T / 2, yF + 25, z0], max: [T / 2, yB, z1], along: 'z' });
    const ys = [0.12, 0.5, 0.88].map((f) => yF + 25 + f * (yB - yF - 25));
    for (const [z, dz] of [[z0, -1], [z1, 1]]) dowelJoint(b, { at: ys.map((y) => [0, y, z]), dir: [0, 0, dz], L: 40, into: z === zf || z === zf + T ? 10 : 13, seam: [[0, yF + 30, z], [0, yB - 5, z]], label: 'partition–shelf' });
  }
  c.zRail = H - T - 69;
  for (const [x0, x1] of c.bays) wallRail(c, { x0, x1, z: c.zRail });
  b.end();
}

/** Loose shelves on pins; above the fixed shelf they stay behind the door racks. */
function shelves(c) {
  const { p, b, yF, yB } = c, { zs, fixed } = c.levels;
  c.deep = yB - 1 - (yF + 25);
  c.shallow = p.racks ? yB - 1 - (yF + RACK + 10) : c.deep;
  for (const [i, z] of zs.entries()) {
    if (i === fixed) continue;
    // the highest shelf stays in front of the wall rail
    const y1 = z + T > c.zRail ? yB - T - 1 : yB - 1;
    for (const [x0, x1] of c.bays) pinShelf(c, { x0, x1, z, y0: i > fixed && p.racks ? yF + RACK + 10 : yF + 25, y1 });
  }
  const span = c.bays[0][1] - c.bays[0][0];
  c.jars = Math.max(1, Math.floor(c.deep / JAR) * Math.floor(span / JAR));
  c.kg = Math.round(c.jars * JAR_KG);
  b.bending({ name: 'Shelf full of preserve jars', L: span, t: T, w: c.deep, P: 0.625 * c.kg * 9.81, duration: 'long' });
}

/** Spice racks on a door, between the middle and the top ledge. */
function doorRacks(c, x0, x1, from, to) {
  const { b, A, yF } = c, n = Math.max(1, Math.floor((to - from) / 230));
  c.racks = n;
  for (let i = 0; i < n; i++) {
    const z = Math.round(from + 40 + (i * (to - from)) / n);
    b.begin('Spice rack', 'bottom board and lip, on a corner cleat screwed to the door');
    const k = cornerCleat(A, { name: 'Rack cleat', u0: x0, u1: x1, v: yF, side: 1, z, outside: false, receive: T, label: 'rack cleat–door (+ glue)' });
    A.block('Rack bottom', '15x95', [x0, yF, z], [x1, yF + RACK, z + TB], { visible: 'upper' });
    A.block('Rack lip', '15x69', [x0, yF + RACK - TB, z + TB], [x1, yF + RACK, z + TB + 69]);
    for (const x of [x0 + 25, x1 - 25]) {
      k.lower(x, { receive: TB, label: 'rack bottom–cleat (from below, + glue)' });
      b.screw({ pos: [x, yF + RACK - TB / 2, z], dir: [0, 0, 1], through: TB, receive: 69, insertion: 25, type: 'woodScrew', label: 'rack lip–bottom (from below)' });
    }
    b.glueSeamLine([x0 + 10, yF + 10, z], [x1 - 10, yF + 10, z]); b.glue(1);
    b.end();
  }
}

function doors(c) {
  const { p, H, X, xi, two } = c, za = PLINTH + 2, zb = H, zMid = c.levels.zs[c.levels.fixed];
  const zLedges = [za + 150, zMid - 70, zb - 180];
  const list = two ? [[-X, -GAP / 2, 'left', [-xi + 4, -T / 2 - 4]], [GAP / 2, X, 'right', [T / 2 + 4, xi - 4]]] : [[-X, X, 'left', [-xi + 4, xi - 4]]];
  let widest = 0;
  c.racks = 0;
  for (const [xa, xb, side, xIn] of /** @type {[number, number, string, number[]][]} */ (list)) {
    // the racks stay 40 mm clear of the side at the hinges, so they pass it when the door swings
    const rx = side === 'left' ? [xIn[0] + 40, xIn[1] - 10] : [xIn[0] + 10, xIn[1] - 40];
    pineDoor(c, { xa, xb, za, zb, side, zLedges, xIn, zHandle: 1050, extra: p.racks ? () => doorRacks(c, rx[0], rx[1], zMid + T + 30, zb - 180 - 100) : null });
    widest = Math.max(widest, xb - xa);
  }
  return widest;
}

function finish(c, kg, door) {
  const { p, b, W, H, D, yF, xi, two } = c, { zs } = c.levels;
  anchorToWall(c, { wall: p.wall, z: c.zRail + 34.5, xs: two ? c.bays.map(([a, e]) => (a + e) / 2) : [-(xi - 70), xi - 70], kg, arm: door });
  const z0 = PLINTH + T, all = [z0 - T, ...zs, H - T], clear = all.slice(1).map((z, i) => Math.round(z - all[i] - T));
  b.size('front', [-W / 2, 0, H], [W / 2, 0, H], 'h', 'upper', 0);
  b.size('front', [-W / 2, 0, 0], [-W / 2, 0, H], 'v', 'left', 0);
  b.size('front', [W / 2, 0, z0], [W / 2, 0, zs[0] ?? H - T], 'v', 'right', 0);
  b.size('side', [0, yF - T, H], [0, 0, H], 'h', 'upper', 0);
  b.infoLine('Outside dimension (W × D × H)', `${W} × ${D + T} × ${H} mm`);
  b.infoLine('Clear height per shelf, from the bottom', `${clear.join(' · ')} mm`);
  b.infoLine('Shelf depth', p.racks ? `${Math.round(c.deep)} mm below the fixed shelf, ${Math.round(c.shallow)} mm above it` : `${Math.round(c.deep)} mm`);
  b.infoLine('Shelf load', `checked for ${c.jars} full 1-litre jars (${c.kg} kg) on a shelf`);
  if (p.racks) b.infoLine('Door racks', `${c.racks * c.bays.length} racks, ${RACK - TB} mm deep inside: spices and small jars up to Ø75, at most 3 kg each`);
  if (c.shallow < 150) b.message('warning', `Only ${Math.round(c.shallow)} mm shelf depth behind the racks: choose a deeper cabinet or leave the racks out.`);
  b.message('info', 'Stand the cabinet on an inside wall away from the stove and the dishwasher: a pantry should stay cool and dry. Put the heaviest jars low.');
  b.step('Glue the side panels, bottom, fixed shelf, top, loose shelves and doors from boards; let them dry overnight, sand flat and cut to size.');
  b.step('Drill the rows of Ø5 holes for the shelf supports in the sides with a strip of hardboard as a template, then the dowel holes.');
  b.step('Glue bottom, fixed shelf, top, wall rail and plinth between the sides' + (two ? ' with the partitions between them' : '') + '; clamp and check the diagonals.');
  b.step('Screw the back boards on from behind (2 mm gap).');
  b.step('Screw the ledges inside the doors through slotted holes' + (p.racks ? ', then the rack cleats on the door boards; screw bottom and lip on the cleats from below' : '') + '. Drill the cup holes Ø35, 13 mm deep, fit the hinges and varnish all sides.');
  b.step('Stand the cabinet in place, screw it to the wall through the wall rail, put the shelves on their supports and hang the doors.');
}
