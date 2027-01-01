// Tall narrow bathroom cabinet: a cupboard below, an open compartment for towels in the middle and a cupboard above, out of reach of
// children. Lacquered pine, off the floor on its plinth.
import { anchorToWall, backBoards, fixedBoard, pineDoor, pineFrame, pinShelf, PLINTH, plinthBoard, sidePanels, T, wallRail } from '../../blocks/pineCabinet.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { ownWeight, wallParameter } from '../../blocks/wallHanging.js';
import { handleParameter } from '../../blocks/pull.js';

const GAP = 2;

export default {
  id: 'bathroomCabinet', name: 'Tall bathroom cabinet', sv: 'Högskåp till badrum', category: 'Bathroom & sauna', outside: false,
  description: 'Narrow tall cabinet for towels, toilet rolls and bottles: a door below, an open compartment at hand height and a door above, where children cannot reach.',
  parameters: [
    number('width', 'Width', 300, 500, 400), number('height', 'Height', 1500, 2000, 1800), number('depth', 'Depth', 220, 400, 300),
    number('open', 'Open compartment', 250, 450, 350, { hint: 'a pile of four folded towels: 300 mm' }),
    { id: 'hinge', label: 'Hinges on the', group: 'Layout', type: 'choice', defaultValue: 'left', options: [{ value: 'left', label: 'left' }, { value: 'right', label: 'right' }] },
    wallParameter, finishParameter('lacquer'),
    handleParameter(),
  ],
  groups: () => ['planed'],
  fixMat: () => 'stainless_a2',
  build(p, b) {
    const c = pineFrame(b, p.width, p.height, p.depth), { X, xi, H, yF, D } = c, z0 = PLINTH + T;
    const za = Math.round(0.42 * H), zb = za + T + p.open;       // fixed shelves below and above the open compartment
    b.begin('Carcass', 'glued side panels; bottom, two fixed shelves and top with dowels, wall rail and plinth');
    sidePanels(c);
    fixedBoard(c, { name: 'Bottom', z: PLINTH, extra: { visible: 'upper' } });
    fixedBoard(c, { name: 'Fixed shelf', z: za, extra: { visible: 'upper' } });
    fixedBoard(c, { name: 'Fixed shelf', z: zb });
    fixedBoard(c, { name: 'Top', z: H - T });
    plinthBoard(c);
    wallRail(c, { z: H - T - 69 });
    b.end();
    backBoards(c);
    const shelves = [[z0, za], [zb + T, H - T]].flatMap(([a, e]) => { const n = Math.max(1, Math.round((e - a) / 300) - 1); return Array.from({ length: n }, (_, i) => Math.round(a + ((i + 1) * (e - a)) / (n + 1))); });
    for (const z of shelves) pinShelf(c, { x0: -xi, x1: xi, z, y0: yF + 25, y1: z + T > H - T - 69 ? c.yB - T - 1 : c.yB - 1 });
    const kg = ownWeight(b), side = p.hinge, xIn = [-xi + 4, xi - 4];
    for (const [a, e] of [[PLINTH + 2, za + T - GAP], [zb + GAP, H]]) pineDoor(c, { xa: -X, xb: X, za: a, zb: e, side, zLedges: [a + 70, e - 113], xIn, zHandle: a > za ? a + 150 : e - 150, group: a > za ? 'upper door' : 'lower door' });
    anchorToWall(c, { wall: p.wall, z: H - T - 34.5, xs: [-(xi - 60), xi - 60], kg, arm: p.width });
    b.bending({ name: 'Shelf with bottles (10 kg)', L: 2 * xi, t: T, w: D - 40, P: 0.625 * 100, duration: 'long' });
    b.message('info', 'Medicine and drain cleaner go in the upper cupboard, and even there behind a child lock when small children are about.');
    b.message('info', 'Stand it outside the splash zone of the shower and bath. Lacquer every edge and the end grain at the foot twice: that is where water gets in. Put screws in the wall only outside the wet zone, or seal the holes.');
    b.size('front', [-X, 0, H], [X, 0, H], 'h', 'upper', 0);
    b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
    b.size('front', [X, 0, za + T], [X, 0, zb], 'v', 'right', 0);
    b.size('side', [0, yF - T, H], [0, 0, H], 'h', 'upper', 0);
    b.infoLine('Outside dimension (W × D × H)', `${p.width} × ${D + T} × ${H} mm`);
    b.infoLine('Open compartment', `${2 * xi} × ${p.open} mm, ${za + T} mm above the floor`);
    b.infoLine('Loose shelves', `${shelves.length}, on pins`);
    b.step('Glue the sides, bottom, shelves, top and doors from boards; let them dry overnight, sand them flat and cut them to size.');
    b.step('Drill the holes Ø5 for the shelf pins and the dowel holes. Glue bottom, fixed shelves, top, wall rail and plinth between the sides; clamp and check the diagonals.');
    b.step('Screw the back boards on from behind (2 mm gap).');
    b.step('Screw the ledges inside the doors through slotted holes, drill the cup holes Ø35, 13 mm deep, and fit the hinges. Lacquer all sides three times.');
    b.step('Stand the cabinet in place, screw it to the wall through the wall rail, put in the shelves and hang the doors.');
  },
};
