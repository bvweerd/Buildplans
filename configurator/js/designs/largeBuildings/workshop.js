// Workshop building: wide leaves in the gable, slab or timber floor for a chosen load, walls with or without insulation.
import { number } from '../../blocks/parameters.js';
import { buildHouse, choice, common, describe, GROUPS, steps } from './build.js';
import { layout } from './layout.js';

const q = common({ length: [4000, 8000, 6200], depth: [3600, 5400, 4800], wallHeight: [2400, 2500], pitch: 18, windowB: '12', windowH: '8' });
/** Stud depth and batten layer per choice of insulation. */
const WALL = { none: { ws: 95, gap: 0 }, w95: { ws: 95, gap: 28 }, w145: { ws: 145, gap: 28 } };

export default {
  id: 'workshopBuilding', name: 'Workshop building (preliminary design)', sv: 'Verkstad (preliminär)', category: 'Outbuildings', outside: true, stepKinds: 4,
  description: 'Preliminary design of a timber-framed workshop: wide door leaves in the gable, side door, large windows, a slab or a timber floor for a chosen load, with or without insulation. Not a drawing to submit or build from unchecked: a structural engineer checks foundation and structure, the municipality the permit.',
  parameters: [
    ...q.size,
    choice('floor', 'Floor', 'Layout', 'slab', [['slab', 'concrete slab (heavy machines)'], ['timber', 'timber floor on footings']]),
    choice('floorLoad', 'Load on the timber floor', 'Load', '3', [['2', '2 kN/m² (hobby room)'], ['3', '3 kN/m² (workbenches, light machines)'], ['5', '5 kN/m² (storage, heavier machines)']], { isVisible: (p) => p.floor === 'timber' }),
    choice('wallType', 'Walls', 'Layout', 'w145', [['none', 'not insulated, studs 95 mm'], ['w95', 'insulated 95 mm (now and then heated)'], ['w145', 'insulated 145 mm (heated)']]),
    number('gateWidth', 'Width of the wide door', 1600, 3000, 2000, { step: 100, group: 'Door and windows' }),
    choice('gateWall', 'Wide door in', 'Door and windows', 'gable', [['gable', 'the gable'], ['front', 'the front wall, under the eaves']], { hint: 'under the eaves the header carries the snow on the roof' }),
    choice('sideDoor', 'Side door in the front wall', 'Door and windows', 'left', [['left', 'left'], ['none', 'none']]),
    ...q.door.map((r) => ({ ...r, isVisible: (p) => p.sideDoor !== 'none' })),
    choice('windowsFront', 'Windows in the front wall', 'Door and windows', '2', [['0', 'none'], ['1', '1'], ['2', '2'], ['3', '3']]),
    choice('windowsRear', 'Windows in the rear wall', 'Door and windows', '1', [['0', 'none'], ['1', '1'], ['2', '2'], ['3', '3']]),
    ...q.window.map((r) => ({ ...r, isVisible: (p) => p.windowsFront !== '0' || p.windowsRear !== '0' })),
    ...q.load,
  ],
  groups: () => GROUPS, fixMat: () => 'hotDipGalvanised',
  build(p, b) {
    const insulated = p.wallType !== 'none', onSlab = p.floor === 'slab';
    const o = {
      ...WALL[p.wallType], slab: onSlab, qFloor: +p.floorLoad, insulated, doorType: insulated ? 'insulated' : 'panel', windowType: 'swinging',
      gate: { wall: p.gateWall === 'front' ? 'front' : 'right', width: p.gateWidth, height: 2100, kind: 'leaves' },
      door: p.sideDoor === 'none' ? null : { wall: 'front', place: 'left' }, windows: { front: +p.windowsFront, rear: +p.windowsRear },
    };
    const c = buildHouse(layout(p, b, o), o);
    describe(c, { use: 'workshop', insulated });
    if (insulated) b.message('info', 'The leaves of the wide door are single boards: they leak heat. In a heated workshop hang an insulated curtain or a second pair of leaves inside, and keep the vapour barrier unbroken around the frame.');
    if (onSlab) b.message('info', 'Heavy machines: tell the structural engineer their weight, feet and vibration. A slab for a heated workshop needs insulation under it (200–300 mm) and along its edge.');
    else b.message('info', `The timber floor is sized for ${p.floorLoad} kN/m² spread evenly. A machine on small feet needs a sheet of plywood 2 × 12 mm under it and extra joists; a car or a lathe belongs on a slab.`);
    b.message('info', 'Dust extraction, ventilation, a stove and electrics (often three-phase) are not part of this design: a stove and new ventilation have to be notified to the municipality (anmälan), electrics are work for a registered electrical installer.');
    if (onSlab) b.article('sillGasket', Math.ceil((2 * (c.L + c.D)) / 10000), 'between the plinth and the bottom rails');
    b.infoLine('Room inside', `${Math.round(c.L - 2 * (c.tF + c.ws))} × ${Math.round(c.D - 2 * (c.tF + c.ws))} mm, ${p.wallHeight} mm to the ties`);
    steps(b, c, { insulated });
  },
};
