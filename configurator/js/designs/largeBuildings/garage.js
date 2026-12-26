// Garage: timber frame on a concrete plinth, wide door in the gable (its header then carries no roof) or in the front wall.
import { buildHouse, choice, common, describe, GROUPS, steps } from './build.js';
import { layout } from './layout.js';

const q = common({ length: [5000, 8000, 6000], depth: [3600, 5400, 4200], wallHeight: [2350, 2450], pitch: 22, windowB: '10', windowH: '6' });

export default {
  id: 'garage', name: 'Garage (preliminary design)', sv: 'Garage (preliminär)', category: 'Garden & patio', outside: true, stepKinds: 4,
  description: 'Preliminary design of a timber-framed garage for one car on a concrete slab: wide door in the gable, side door and windows. Not a drawing to submit or build from unchecked: a structural engineer checks foundation and structure, the municipality the permit.',
  parameters: [
    ...q.size,
    choice('gateType', 'Garage door', 'Door and windows', 'sectional', [['sectional', 'sectional door (bought)'], ['leaves', 'two hinged leaves (built)']]),
    choice('gateWidth', 'Width of the garage door', 'Door and windows', '2500', [['2500', '2500 mm'], ['3000', '3000 mm']]),
    choice('gateWall', 'Garage door in', 'Door and windows', 'gable', [['gable', 'the gable'], ['front', 'the front wall, under the eaves']], { hint: 'under the eaves the header carries the snow on the roof' }),
    choice('sideDoor', 'Side door in the front wall', 'Door and windows', 'left', [['left', 'left'], ['none', 'none']]),
    ...q.door.map((r) => ({ ...r, isVisible: (p) => p.sideDoor !== 'none' })),
    choice('windowsRear', 'Windows in the rear wall', 'Door and windows', '2', [['0', 'none'], ['1', '1'], ['2', '2'], ['3', '3']]),
    ...q.window.map((r) => ({ ...r, isVisible: (p) => p.windowsRear !== '0' })),
    ...q.load,
  ],
  groups: () => GROUPS, fixMat: () => 'hotDipGalvanised',
  build(p, b) {
    const sectional = p.gateType === 'sectional';
    const o = {
      slab: true, ws: 95, doorType: 'panel', windowType: 'fixed',
      gate: { wall: p.gateWall === 'front' ? 'front' : 'right', width: +p.gateWidth, height: sectional ? 2125 : 2100, kind: p.gateType },
      door: p.sideDoor === 'none' ? null : { wall: 'front', place: 'left' }, windows: { rear: +p.windowsRear },
    };
    const c = buildHouse(layout(p, b, o), o), g = c.openings[o.gate.wall].find((r) => r.kind === 'gate');
    describe(c, { use: 'garage', insulated: false });
    if (sectional) b.message('info', 'Sectional door: most need at least 200 mm of headroom above the opening, 100 mm of wall on both sides and a free ceiling as deep as the door is high. Order it first and frame the opening to its data sheet; its electrics are work for an electrician.');
    b.infoLine('Room for the car', `inside ${Math.round(c.L - 2 * (c.tF + c.ws))} × ${Math.round(c.D - 2 * (c.tF + c.ws))} mm, door ${g ? g.u1 - g.u0 : 0} mm clear`);
    b.infoLine('Header', o.gate.wall === 'front' ? 'the door is under the eaves: the header carries roof and snow' : 'the door is in the gable: the trusses rest on the long walls, the header carries only the gable');
    b.message('info', 'Ventilate the garage high and low (two grilles of at least 200 × 200 mm) and let the slab fall to the door. A charging point and all other electrics are work for a registered electrical installer.');
    b.article('sillGasket', Math.ceil((2 * (c.L + c.D)) / 10000), 'between the plinth and the bottom rails');
    steps(b, c, { insulated: false });
  },
};
