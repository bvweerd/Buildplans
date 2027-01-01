// Narrow lockable cabinet against a wall for long garden tools: posts and rails with upright boards, a roof that drips off at
// the front, one or two Z-doors with a hasp, a rail with hooks and a lath that keeps the handle ends in place. It stands
// on its posts and is fixed to the wall: full of tools and with a door open it tips over without that.
import { equalBoards, screwsAcross } from '../../blocks/distribute.js';
import { WOOD_OUTSIDE_PANEL, finishParameter, fixMatParameter, number, speciesParameter } from '../../blocks/parameters.js';
import { cabinetBase, cabinetFront, cabinetGeometry, cabinetRoof } from '../../blocks/yardCabinet.js';

const P = 45, T = 22, FLOOR = 100, DECK = FLOOR + 45 + T;

export default {
  id: 'gardenToolCabinet', name: 'Garden tool cabinet', sv: 'Redskapsskåp för trädgården', category: 'Storage', outside: true,
  description: 'Narrow cabinet against the wall for rakes, spades and brooms: not a shed but 400–500 mm deep, on its posts clear of the ground, with hooks inside, one or two lockable doors and a small roof.',
  parameters: [
    number('width', 'Width', 700, 1200, 900), number('depth', 'Depth', 400, 500, 450), number('height', 'Clear height of the door opening', 1700, 2100, 1900, { hint: 'your longest rake or pole plus 50 mm' }),
    speciesParameter(WOOD_OUTSIDE_PANEL), fixMatParameter('hotDipGalvanised'), finishParameter('linseedPaint'),
  ],
  groups: (p) => WOOD_OUTSIDE_PANEL[p.material].groups,
  build(p, b) {
    const k = { b, p, ...cabinetGeometry({ width: p.width, depth: p.depth, height: p.height, floor: FLOOR }) };
    cabinetBase(k, { sides: [950], rear: [950, 1560] });
    cabinetFront(k, { fixAt: [150, 700, 1350] });
    inside(k);
    cabinetRoof(k);
    fixing(k);
    texts(k);
  },
};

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
  for (const [a, c] of equalBoards(-X + P, X - P, 95, 3)) for (const x of screwsAcross(a, c)) b.screw({ pos: [x, yl + 22, DECK + 28], dir: [0, 0, -1], through: 28, receive: T, insertion: 17, type: 'deckScrew', label: 'tool stop lath–floor board' });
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
  b.step('Make two side frames and join them with the front and rear rails. Set the frame on its slabs where it will stand, 42 mm from the wall, level it and check the diagonals: finished the cabinet is too heavy to move.');
  b.step('Screw the boards on the sides and the rear from inside; slide the rear boards in from the side, they leave 20 mm of air to the wall. Fix both brackets to the wall and lay the floor boards.');
  b.step('Glue up the two door stiles and the head board in two layers, the front layer 20 mm back from the opening: the door frame closes against the back one. Screw them on from inside.');
  b.step('Make the door on a flat floor, frame and braces on the boards; each brace runs from low on the hinge side to high on the lock side. Hang it with 3 mm play all round.');
  b.step('Screw on the tool rail with its hooks, the lath on the floor and the roof boards; cover with EPDM and the drip edge.');
}
