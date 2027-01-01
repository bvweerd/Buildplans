// Broom cabinet: tall and narrow, one bay to the floor plinth for broom, mop, vacuum cleaner and ironing board with hooks on
// rails, and a column of shelves beside it for bottles and cloths; doors of glued pine boards, screwed to the wall.
import { anchorToWall, backBoards, fixedBoard, glued, pineDoor, pineFrame, pinShelf, PLINTH, plinthBoard, screwIntoRails, sidePanels, T, TB, wallRail } from '../blocks/pineCabinet.js';
import { dowelJoint } from '../blocks/dowel.js';
import { finishParameter, number } from '../blocks/parameters.js';
import { ownWeight, wallParameter } from '../blocks/wallHanging.js';
import { handleParameter } from '../blocks/pull.js';

const BAY = 280;                                            // clear width of the tool bay at least
const GAP = 3;

export default {
  id: 'broomCabinet', name: 'Broom cabinet', sv: 'Städskåp', category: 'Storage', outside: false,
  description: 'Tall narrow cabinet of solid pine for broom, mop, vacuum cleaner and ironing board, with hooks and a column of shelves, screwed to the wall.',
  parameters: [
    number('width', 'Width', 550, 900, 600, { hint: 'above 600 mm it gets two doors' }),
    number('height', 'Height', 1700, 2200, 2000, { hint: 'broom and ironing board stand 1500–1600 mm high' }),
    number('depth', 'Depth', 350, 600, 450, { hint: 'a folded ironing board is 300–400 mm wide' }),
    { id: 'column', label: 'Shelf column', group: 'Layout', type: 'choice', defaultValue: 'right', options: [{ value: 'left', label: 'Left' }, { value: 'right', label: 'Right' }, { value: 'none', label: 'None' }] },
    number('columnWidth', 'Width of the shelf column', 150, 350, 200, { group: 'Layout', isVisible: (p) => p.column !== 'none' }),
    { id: 'shelves', label: 'Shelves in the column', group: 'Layout', type: 'number', min: 2, max: 6, step: 1, defaultValue: 4, isVisible: (p) => p.column !== 'none' },
    wallParameter,
    finishParameter('lacquer'),
    handleParameter(),
  ],
  groups: () => ['planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const c = pineFrame(b, p.width, p.height, p.depth);
    Object.assign(c, { p, bay: [-c.xi, c.xi], col: null });
    if (p.column !== 'none') {
      const room = Math.floor(2 * c.xi - T - BAY), w = Math.min(p.columnWidth, room);
      if (w < p.columnWidth) b.adjusted(`Shelf column ${p.columnWidth} → ${w} mm: the bay for broom and vacuum cleaner stays ${BAY} mm wide.`);
      const s = p.column === 'left' ? -1 : 1, xp = s * (c.xi - w - T / 2);
      c.partition = xp;
      c.col = s > 0 ? [xp + T / 2, c.xi] : [-c.xi, xp - T / 2];
      c.bay = s > 0 ? [-c.xi, xp - T / 2] : [xp + T / 2, c.xi];
    }
    carcass(c);
    // the order of building (and of the manual): the back goes on before what it holds or what would fall out
    const back = backBoards(c);
    hookRails(c);
    screwIntoRails(c, back);
    shelves(c);
    const kg = ownWeight(b);
    const door = doors(c);
    finish(c, kg, door);
  },
};

/** Sides, bottom, top, partition, wall rail and plinth. */
function carcass(c) {
  const { b, H, yF, yB } = c;
  b.begin('Carcass', 'glued side panels, bottom and top with dowels, a partition for the shelf column, a wall rail and a plinth', { together: true });
  sidePanels(c);
  fixedBoard(c, { name: 'Bottom', z: PLINTH, extra: { visible: 'upper' } });
  fixedBoard(c, { name: 'Top', z: H - T });
  plinthBoard(c);
  if (c.col) {
    const x = c.partition;
    glued(b, { name: 'Partition', min: [x - T / 2, yF + 25, PLINTH + T], max: [x + T / 2, yB, H - T], along: 'z', extra: { remark: '25 mm behind the front: room for the door ledges' } });
    const ys = [0.12, 0.5, 0.88].map((f) => yF + 25 + f * (yB - yF - 25));
    for (const [z, dz] of [[PLINTH + T, -1], [H - T, 1]]) dowelJoint(b, { at: ys.map((y) => [x, y, z]), dir: [0, 0, dz], L: 40, into: 13, seam: [[x, yF + 30, z], [x, yB - 5, z]], label: 'partition–bottom/top' });
  }
  c.zRail = H - T - 69;
  if (c.col) for (const [x0, x1] of [c.bay, c.col]) wallRail(c, { x0, x1, z: c.zRail });
  else wallRail(c, { z: c.zRail });
  b.end();
}

/** Shelves in the column, evenly divided. */
function shelves(c) {
  const { p, b, H, yF } = c;
  if (!c.col) return;
  const [x0, x1] = c.col, z0 = PLINTH + T, room = H - T - 69 - z0, n = p.shelves;
  for (let i = 1; i <= n; i++) pinShelf(c, { x0, x1, z: Math.round(z0 + (i * room) / (n + 1)), y0: yF + 25 });
  b.bending({ name: 'Shelf with cleaning bottles (8 kg)', L: x1 - x0, t: T, w: p.depth - 40, P: 0.625 * 8 * 9.81, duration: 'long' });
}

/** Two rails across the back of the tool bay with hooks; the back boards are screwed into them from behind. */
function hookRails(c) {
  const { b, yB, H } = c, [x0, x1] = c.bay;
  c.zHooks = [Math.min(1600, H - 260), 900];
  for (const [i, z] of c.zHooks.entries()) {
    b.block({ name: 'Hook rail', section: '21x69', min: [x0, yB - T, z - 34.5], max: [x1, yB, z + 34.5], remark: 'the back boards are screwed into it from behind' });
    const n = Math.max(2, Math.floor((x1 - x0 - 40) / 110) + 1);
    for (let k = 0; k < n; k++) b.hardware({ id: i ? 'hookSmall' : 'toolHook', pos: [x0 + 45 + (k * (x1 - x0 - 90)) / (n - 1), yB - T, z], n: [0, -1, 0], as: [0, 0, 1], size: i ? [70, 30, 30] : [30, 8, 26], label: i ? 'double hook' : 'tool hook', explanation: i ? 'for dustpan, brush and the vacuum hose' : 'for broom, mop and ironing board' });
  }
}

/** One door, or two above 600 mm. */
function doors(c) {
  const { b, W, H, X, xi, p } = c, two = W > 600, za = PLINTH + 2, zb = H;
  const zLedges = [za + 150, (za + zb) / 2 - 21, zb - 200];
  const list = two ? [[-X, -GAP / 2, 'left', [-xi + 4, -25]], [GAP / 2, X, 'right', [25, xi - 4]]] : [[-X, X, p.column === 'left' ? 'right' : 'left', [-xi + 4, xi - 4]]];
  let widest = 0;
  for (const [xa, xb, side, xIn] of /** @type {[number, number, string, number[]][]} */ (list)) {
    pineDoor(c, { xa, xb, za, zb, side, zLedges, xIn, zHandle: 1050 });
    widest = Math.max(widest, xb - xa);
  }
  return widest;
}

/** Wall fixing, sizes, info and steps. */
function finish(c, kg, door) {
  const { p, b, W, H, D, yF, xi } = c, [x0, x1] = c.bay;
  const xs = c.col ? [(x0 + x1) / 2, (c.col[0] + c.col[1]) / 2] : [-(xi - 80), xi - 80];
  anchorToWall(c, { wall: p.wall, z: c.zRail + 34.5, xs, kg, arm: door });
  const clear = c.zHooks[0] - PLINTH - T;
  if (D - TB - 25 < 320) b.message('info', 'Shallow cabinet: check that your ironing board and vacuum cleaner fit before you build.');
  b.size('front', [-W / 2, 0, H], [W / 2, 0, H], 'h', 'upper', 0);
  b.size('front', [x0, 0, PLINTH + T], [x1, 0, PLINTH + T], 'h', 'lower', 0);
  b.size('front', [-W / 2, 0, 0], [-W / 2, 0, H], 'v', 'left', 0);
  b.size('side', [0, yF - T, H], [0, 0, H], 'h', 'upper', 0);
  b.infoLine('Outside dimension (W × D × H)', `${W} × ${D + T} × ${H} mm`);
  b.infoLine('Room for broom and vacuum cleaner', `${Math.round(x1 - x0)} wide, ${D - TB - 25} deep, hooks ${Math.round(clear)} mm above the bottom`);
  b.step('Glue the side panels, bottom, top, partition and doors from boards; let them dry overnight, sand flat and cut to size.');
  b.step('Drill the dowel holes with a jig. Glue bottom, top, wall rail and plinth between the sides' + (c.col ? ' with the partition between bottom and top' : '') + '; clamp and check the diagonals.');
  b.step('Lay the cabinet on its front and screw the back boards on from behind (2 mm gap). Turn it on its side: one holds the hook rails inside, the other screws them on through the back boards. Screw in the hooks.');
  b.step('Screw the ledges inside the doors through slotted holes, drill the cup holes Ø35, 13 mm deep, and fit the hinges. Varnish all sides.');
  b.step('Stand the cabinet in place, screw it to the wall through the wall rail, put in the shelves, then hang and adjust the doors.');
}
