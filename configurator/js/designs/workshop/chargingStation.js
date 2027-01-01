// Charging station: a wall cabinet without doors. Drills hang by their body between boards under the lowest shelf; the chargers
// and batteries stand on the shelves above, with holes for the cables.
import { dowelJoint } from '../../blocks/dowel.js';
import { finishParameter, number, screwType } from '../../blocks/parameters.js';
import { backBoards, fixedBoard, pineFrame, sidePanels, T, TB, wallRail } from '../../blocks/pineCabinet.js';
import { ownWeight, wallCheck, wallParameter, wallPositions } from '../../blocks/wallHanging.js';

const HANG = 118, FOOT = 69, SLOT = 45, PITCH = FOOT + SLOT;  // height of the hanger boards; foot boards; slot for the handle

export default {
  id: 'chargingStation', name: 'Charging station for cordless tools', sv: 'Laddstation för batteriverktyg', category: 'Workshop', outside: false,
  description: 'Wall cabinet where cordless drills hang in slots and the chargers and batteries stand above them, with one power strip and cable holes: everything charged and in its place.',
  parameters: [
    { id: 'tools', label: 'Places for drills', group: 'Dimensions', type: 'number', min: 3, max: 9, step: 1, defaultValue: 5 },
    { id: 'shelves', label: 'Shelves for chargers', group: 'Dimensions', type: 'number', min: 1, max: 3, step: 1, defaultValue: 2 },
    number('shelfHeight', 'Clear height per shelf', 160, 300, 200, { step: 10, hint: 'charger with a battery on it ± 150 mm' }),
    number('bodyDepth', 'Depth', 230, 330, 280, { step: 10 }),
    { id: 'load', label: 'Load per shelf', group: 'Load', type: 'number', unit: 'kg', min: 5, max: 25, step: 1, defaultValue: 10 },
    wallParameter, finishParameter('furnitureOil'),
  ],
  groups: () => ['planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const inner = p.tools * PITCH + FOOT + 6, W = inner + 2 * T, zs = T + HANG, H = zs + T + p.shelves * (p.shelfHeight + T);
    const c = pineFrame(b, W, H, p.bodyDepth);
    b.begin('Carcass', 'glued sides, shelves and top with dowels');
    for (let i = 0; i <= p.shelves; i++) fixedBoard(c, { name: i === p.shelves ? 'Top' : 'Shelf', z: zs + i * (p.shelfHeight + T), extra: { visible: 'upper' } });
    wallRail(c, { z: H - T - 69 });
    sidePanels(c);                                           // after them: the boards between the sides have dowels at both ends
    b.end();
    hangers(c, p.tools, zs);
    backBoards(c, 0);
    for (let i = 0; i < p.shelves; i++) for (const s of p.tools > 5 ? [-1, 0, 1] : [-1, 1]) b.hole({ pos: [s * c.xi * 0.55, c.yB - 45, zs + i * (p.shelfHeight + T) + T], dir: [0, 0, -1], d: 40, L: T, label: 'cable hole Ø40' });
    const { xs, short } = wallPositions(2 * c.xi, p.wall, { margin: 50 });
    for (const x of xs) for (const dz of [-17, 17]) b.hole({ pos: [x, c.yB - T, H - T - 34 + dz], dir: [0, 1, 0], d: 7, L: T + TB, label: 'wall screw through the wall rail' });
    const own = ownWeight(b), kg = own + p.tools * 2.5 + (p.shelves + 1) * p.load;
    wallCheck(b, { kg, e: p.bodyDepth * 0.55, h: H - T - 51, top: 2 * xs.length, all: 2 * xs.length, wall: p.wall, short });
    b.bending({ name: 'Shelf with chargers', L: 2 * c.xi, t: T, w: c.yB - c.yF, n: 1, P: 0.625 * p.load * 9.81 + 0.625 * p.tools * 25, duration: 'long' });
    b.infoLine('Outside dimension (W × D × H)', `${Math.round(W)} × ${p.bodyDepth} × ${Math.round(H)} mm`);
    b.infoLine('Room for', `${p.tools} drills up to ${PITCH - T - 5} mm wide, handles through slots of ${SLOT} mm`);
    b.message('info', 'Lithium batteries can catch fire while charging: hang a smoke alarm above the cabinet, keep it out of the escape route, use the original chargers and never charge a battery that fell or got wet.');
    b.message('info', 'Use one power strip with a switch (better still a timer), and leave 50 mm free round every charger. Most batteries may not be charged below 5 °C.');
    b.size('front', [-W / 2, 0, H], [W / 2, 0, H], 'h', 'upper', 0);
    b.size('front', [-W / 2, 0, 0], [-W / 2, 0, H], 'v', 'left', 0);
    b.size('side', [0, -p.bodyDepth, H], [0, 0, H], 'h', 'upper', 0);
    b.step('Measure your widest drill first: its body has to fit between the hanger boards and its handle through the slot.');
    b.step('Glue the panels for the sides, shelves and top; drill the cable holes near the rear edge.');
    b.step('Screw a foot board under every hanger board, glue the hangers under the lowest shelf with dowels and check the slots with a drill.');
    b.step('Lay one side flat and glue the shelves, top and wall rail upright in it with dowels. Put the other side on all the dowels at once, clamp, check the diagonals and screw the back boards on.');
    b.step('Screw the cabinet to the wall through the wall rail, fix the power strip under a shelf and lead the cables through the holes.');
  },
};

/** Boards on edge under the lowest shelf, each with a foot board: the drill rests on two feet, its handle in the slot. */
function hangers(c, n, zs) {
  const { b, yF, yB } = c, y0 = yF + 10, y1 = yB - 1;
  b.begin('Drill hangers', 'boards on edge with a foot board, dowelled under the lowest shelf');
  for (let i = 0; i <= n; i++) {
    const x = -(n * PITCH) / 2 + i * PITCH;
    b.block({ name: 'Hanger board', section: '21x118', min: [x - T / 2, y0, T], max: [x + T / 2, y1, zs], remark: 'grain from front to rear' });
    b.block({ name: 'Foot board', section: '21x69', min: [x - FOOT / 2, y0, 0], max: [x + FOOT / 2, y1, T], remark: 'round over the front corners and top edges' });
    const at = [0.12, 0.5, 0.88].map((f) => y0 + f * (y1 - y0));
    dowelJoint(b, { at: at.map((y) => [x, y, zs]), dir: [0, 0, 1], L: 40, into: 13, seam: [[x, y0 + 10, zs], [x, y1 - 10, zs]], label: 'hanger board–shelf' });
    for (const y of at) b.screw({ pos: [x, y, 0], dir: [0, 0, 1], through: T, receive: HANG, insertion: 35, type: screwType(T + 35, false), label: 'foot board–hanger board (from below, + glue)' });
    b.glue(1);
  }
  b.end();
}
