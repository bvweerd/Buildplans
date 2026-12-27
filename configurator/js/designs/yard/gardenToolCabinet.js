// Narrow lockable cabinet against a wall for long garden tools: posts and rails with upright boards, a roof that drips off at
// the front, one or two Z-doors with a hasp, a rail with hooks and a lath that keeps the handle ends in place. It stands
// on its posts and is fixed to the wall: full of tools and with a door open it tips over without that.
import { axes, bevelledSurface } from '../../blocks/basis.js';
import { framedDoor } from '../../blocks/door.js';
import { equalBoards } from '../../blocks/distribute.js';
import { WOOD_OUTSIDE_PANEL, finishParameter, fixMatParameter, number, speciesParameter } from '../../blocks/parameters.js';
import { lathWall, postFrame, smallRoof } from '../../blocks/postBox.js';

const P = 45, T = 22, FLOOR = 100, DECK = FLOOR + 45 + T, PITCH = (8 * Math.PI) / 180;

export default {
  id: 'gardenToolCabinet', name: 'Garden tool cabinet', sv: 'Redskapsskåp för trädgården', category: 'Storage', outside: true,
  description: 'Narrow cabinet against the wall for rakes, spades and brooms: not a shed but 400–500 mm deep, on its posts clear of the ground, with hooks inside, one or two lockable doors and a small roof.',
  parameters: [
    number('width', 'Width', 700, 1200, 900), number('depth', 'Depth', 400, 500, 450), number('height', 'Clear height of the door opening', 1700, 2100, 1900, { hint: 'your longest rake or pole plus 50 mm' }),
    speciesParameter(WOOD_OUTSIDE_PANEL), fixMatParameter('hotDipGalvanised'), finishParameter('linseedPaint'),
  ],
  groups: (p) => WOOD_OUTSIDE_PANEL[p.material].groups,
  build(p, b) {
    const X = (p.width - 2 * T) / 2, D = p.depth, yv = -D / 2 + 2 * T, ya = D / 2 - T, tan = Math.tan(PITCH), ca = Math.cos(PITCH), sa = Math.sin(PITCH);
    const Hf = DECK + p.height + 65, zT = (y) => Hf + (y - yv) * tan;                    // roof plane: top of posts and walls
    const k = { b, p, X, D, yv, ya, tan, ca, sa, Hf, zT };
    carcass(k);
    front(k);
    inside(k);
    roof(k);
    fixing(k);
    texts(k);
  },
};

function carcass({ b, X, yv, ya, zT }) {
  b.begin('Frame', 'four posts with rails at the sides, front and rear');
  postFrame(b, { X, yv, ya, zT, rail: '45x45', sides: [FLOOR, 950], front: { top: true, z: [FLOOR] }, rear: { top: true, z: [FLOOR, 950, 1560] } });
  b.end();
  b.begin('Walls', 'upright boards, screwed from inside through the rails');
  for (const s of [-1, 1]) lathWall(axes(b, { o: [s * X, 0, 0], u: [0, 1, 0], v: [s, 0, 0] }), { name: 'Side board', size: '22x95', u0: yv, u1: ya + T, z0: 60, top: zT, rows: (y) => [FLOOR + 22, 972, zT(Math.min(Math.max(y, yv), ya)) - 23], gap: 1, closed: true });
  lathWall(axes(b, { o: [0, ya, 0], u: [1, 0, 0], v: [0, 1, 0] }), { name: 'Rear board', size: '22x95', u0: -X, u1: X, z0: 60, top: () => zT(ya), rows: () => [FLOOR + 22, 972, 1582, zT(ya) - 23], gap: 1, closed: true, within: [-X, X] });
  b.end();
}

/** Floor, fixed stiles on the front posts, the board over the door and the doors. */
function front({ b, X, yv, ya, zT }) {
  const xs = X - P;
  b.begin('Floor', 'boards from front to rear on the rails');
  for (const [a, c] of equalBoards(-xs, xs, 95, 3)) {
    b.block({ name: 'Floor board', section: '22x95', min: [a, yv, FLOOR + P], max: [c, ya, DECK], rip: c - a < 94.99 ? c - a : undefined, ripCuts: 1 });
    for (const y of [yv + 22, ya - 22]) for (const x of c - a >= 70 ? [a + 18, c - 18] : [(a + c) / 2]) b.screw({ pos: [x, y, DECK], dir: [0, 0, -1], through: T, receive: P, insertion: 26, type: 'deckScrew', label: 'floor board–rail' });
  }
  b.end();
  const zHead = Math.floor(zT(yv - 2 * T)) - 1, zd1 = zHead - 60, zd0 = 110;
  b.begin('Front', 'a double stile on each front post and a double board over the door');
  for (const s of [-1, 1]) {
    const [a, c] = s < 0 ? [-X - T, -X + 73] : [X - 73, X + T];
    for (const [y0, name] of /** @type {[number, string][]} */ ([[yv - T, 'Door stop stile'], [yv - 2 * T, 'Front door stop stile']])) b.block({ name, section: '22x95', min: [a, y0, 60], max: [c, y0 + T, zHead], remark: 'glued in two layers: carries the T-hinges and the hasp' });
    b.glueSeamLine([a, yv - T, 60], [a, yv - T, zHead]); b.glue(1);
    for (const z of [150, 700, 1350, zHead - 120]) b.screw({ pos: [s * (X - P / 2), yv + P, z], dir: [0, -1, 0], through: P, receive: 2 * T, insertion: 38, type: 'structuralScrew5', label: 'door stop stile–front post (from inside)' });
  }
  const xi = X - 73, hh = zHead - zd1 - 3;
  for (const [y0, name] of /** @type {[number, string][]} */ ([[yv - T, 'Head board'], [yv - 2 * T, 'Front head board']])) b.block({ name, section: '22x95', rip: hh, ripCuts: 1, min: [-xi, y0, zd1 + 3], max: [xi, y0 + T, zHead] });
  b.glueSeamLine([-xi, yv - T, zHead], [xi, yv - T, zHead]); b.glue(1);
  // the front top rail lies 45 high under the roof plane: screw from inside through it into the head boards
  const zs = Math.max(zd1 + 25, zT(yv) - 30);
  for (const x of [-xi + 40, 0, xi - 40]) b.screw({ pos: [x, yv + P, zs], dir: [0, -1, 0], through: P, receive: 2 * T, insertion: 38, type: 'structuralScrew5', label: 'head board–front top rail (from inside)' });
  b.end();
  doors(b, { u0: -xi + 3, u1: xi - 3, yv, zd0, zd1, two: 2 * xi - 6 > 800 });
}

function doors(b, { u0, u1, yv, zd0, zd1, two }) {
  const A = axes(b), leaves = two ? [[u0, -1.5, true], [1.5, u1, false]] : [[u0, u1, true]], zm = 1050;
  for (const [i, [a, c, left]] of leaves.entries()) {
    b.begin(two ? (left ? 'Left door' : 'Right door') : 'Door', 'boards with a frame and braces, T-hinges on the rails');
    const { yF } = framedDoor(A, { u0: a, u1: c, z0: zd0, z1: zd1, v: yv, size: '22x95', boards: equalBoards(a, c, 95, 2), boardName: 'Door board', hingeLeft: left, hingeExplanation: 'on the door rails and the fixed stile' });
    if (!two || i === 1) {
      const xl = two ? a : c, dir = two ? -1 : 1;                 // lock side: the hasp reaches over the joint
      b.hardware({ id: 'hasp', pos: [xl + dir * 1.5, yF, zm], n: [0, -1, 0], as: [1, 0, 0], size: [120, 35, 4], label: 'hasp', explanation: 'with a padlock' });
      b.hardware({ id: 'pullHandle', pos: [xl - dir * 45, yF, zm + 90], n: [0, -1, 0], as: [0, 0, 1], size: [140, 25, 4], label: 'door handle' });
      b.article('padlock', 1, 'for the hasp');
    } else {
      // left leaf of a double door: bolts at top and bottom, on the inside
      for (const z of [zd1 - 90, zd0 + 150]) b.hardware({ id: 'towerBolt', pos: [c - 45, yv, z], n: [0, 1, 0], as: [0, 0, 1], size: [100, 30, 12], label: 'sliding bolt (inside)', explanation: 'into the head board and the floor' });
      b.hardware({ id: 'pullHandle', pos: [c - 45, yF, zm + 90], n: [0, -1, 0], as: [0, 0, 1], size: [140, 25, 4], label: 'door handle' });
    }
    b.end();
  }
}

/** Rail with tool hooks on the rear posts and a lath on the floor that holds the handle ends. */
function inside({ b, X, ya }) {
  const y = ya - P, z = 1590, xi = X - 2;
  b.begin('Tool rail', 'rail with hooks and a lath on the floor');
  b.block({ name: 'Tool rail', section: '22x95', min: [-xi, y - T, z], max: [xi, y, z + 95] });
  for (const s of [-1, 1]) for (const dz of [22, 72]) b.screw({ pos: [s * (X - P / 2 - 2), y - T, z + dz], dir: [0, 1, 0], through: T, receive: P, insertion: 28, type: 'deckScrew', label: 'tool rail–rear post' });
  const n = Math.max(3, Math.floor((2 * X - 100) / 150) + 1);
  for (let i = 0; i < n; i++) b.hardware({ id: 'toolHook', pos: [-X + 60 + (i * (2 * X - 120)) / (n - 1), y - T, z + 47], n: [0, -1, 0], as: [0, 0, 1], size: [80, 20, 25], label: 'tool hook' });
  const yl = ya - 190;
  b.block({ name: 'Tool stop lath', section: '28x45', min: [-X + P, yl, DECK], max: [X - P, yl + 45, DECK + 28], remark: 'the handle ends stand behind it' });
  for (const [a] of equalBoards(-X + P, X - P, 95, 3)) b.screw({ pos: [a + 30, yl + 22, DECK + 28], dir: [0, 0, -1], through: 28, receive: T, insertion: 17, type: 'deckScrew', label: 'tool stop lath–floor board' });
  b.end();
}

function roof({ b, X, yv, ya, zT, ca, sa }) {
  // boards down the slope on the front and rear top rails, falling to the front
  const yr = ya + T, yf = yv - 2 * T - 45, dir = [0, -ca, -sa], n = [0, -sa, ca];
  const Q = bevelledSurface([0, yr, zT(yr)], dir, n), sOf = (y) => (yr - y) / ca, Ls = sOf(yf), xR = X + T + 15;
  b.begin('Roof', 'boarding down the slope, EPDM in one piece and a drip edge');
  smallRoof(b, Q, { Ls, x0: -xR, x1: xR, n, dir, supports: [sOf(ya - 22.5), sOf(yv + 22.5)], from: -X, to: X, down: true, label: 'roof boarding–top rail' });
  b.end();
}

/** Wall brackets, and what they have to hold when a child hangs on an open door. */
function fixing({ b, X, D }) {
  b.wallAnchor({ side: 1, xs: [-X + 100, X - 100], explanation: 'fixes the cabinet to the wall' });
  const door = 2 * X - 140 > 800 ? X - 70 : 2 * X - 140;          // width of the widest leaf (m)
  // overturning about the front feet: 30 kg at the free edge of an open door; only the cabinet's own weight counts against it
  const m = 300 * (door / 1000), own = 600 * (D / 2000), pull = Math.max(0, (m - own) / 1.6);
  b.infoLine('Pull on the wall fixings with 30 kg on the open door', `${Math.round(pull / 10) * 10} N`);
  if (pull > 400) b.message('error', 'The wall fixings are not enough for a door this wide: choose a narrower cabinet.');
}

function texts({ b, p, X, yv, ya, zT }) {
  b.message('info', 'Fix it to the wall before you put anything in: full of long tools and with a door open a narrow cabinet tips over. Use screws and plugs that suit the wall (wood: into the studs).');
  b.message('info', 'Stand the posts on paving slabs, level, with a piece of roofing felt between wood and stone, so they never stand in water. Keep 20 mm free behind the cabinet so the wall dries.');
  b.message('info', 'Keep petrol, pesticides and sharp tools locked away from children, and no full petrol cans in the sun against a house wall.');
  b.size('front', [-X - T, 0, 0], [X + T, 0, 0], 'h', 'lower', 0);
  b.size('front', [-X - T, 0, 0], [-X - T, 0, Math.round(zT(yv))], 'v', 'left', 0);
  b.size('front', [X - 73, 0, 110], [X - 73, 0, DECK + p.height], 'v', 'right', 0);
  b.size('side', [0, yv - 2 * T, 0], [0, ya + T, 0], 'h', 'lower', 0);
  b.size('side', [0, ya + T, 0], [0, ya + T, Math.round(zT(ya))], 'v', 'right', 0);
  b.infoLine('Outside dimension', `${p.width} × ${p.depth} × ${Math.round(zT(ya + T) + 25)} mm`);
  b.infoLine('Door opening', `${Math.round(2 * X - 146)} × ${p.height} mm`);
  b.infoLine('Inside depth', `${Math.round(ya - yv)} mm`);
  b.step('Cut the posts and the rails; saw the tops of the posts and the sloping side rails at 8°.');
  b.step('Make two side frames and join them with the front and rear rails. Set the frame level and check the diagonals.');
  b.step('Screw the boards on the sides and the rear from inside, then lay the floor boards.');
  b.step('Glue up the two door stiles and the head board in two layers and screw them on from inside.');
  b.step('Make the door on a flat floor, frame and braces on the boards; each brace runs from low on the hinge side to high on the lock side. Hang it with 3 mm play all round.');
  b.step('Screw on the tool rail with its hooks, the lath on the floor and the roof boards; cover with EPDM and the drip edge.');
  b.step('Stand the cabinet on its slabs against the wall, level it and fix both brackets to the wall.');
}
