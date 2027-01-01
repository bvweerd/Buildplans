// Outdoor kitchen built round a kamado that is sunk in the worktop, with a cabinet on one or both sides. No roof: a kamado
// throws sparks and smoke straight up; a kitchen under a roof with a bay for a loose grill is outdoorKitchen.
import { kamadoDoors, kamadoFrame, kamadoOf, kamadoParameters, kamadoStrength, kamadoTexts, kamadoWalls, lowestTop, openDome, showKamado, unitSizes } from '../../blocks/kamadoUnit.js';
import { finishParameter, fixMatParameter, number } from '../../blocks/parameters.js';

export default {
  id: 'kamadoKitchen', name: 'Outdoor kitchen for a kamado', sv: 'Utekök för kamado', category: 'Yard & outdoor living', outside: true,
  description: 'Kitchen for the terrace built round a kamado: the ceramic grill sits sunk in the worktop on a stone tile, with a non-combustible plate round the bowl, and beside it worktop and cabinets for charcoal and tools.',
  parameters: [
    ...kamadoParameters(),
    { id: 'sides', label: 'Worktop and cabinet', group: 'Layout', type: 'choice', defaultValue: 'both', options: [{ value: 'both', label: 'On both sides of the kamado' }, { value: 'left', label: 'Left of the kamado' }, { value: 'right', label: 'Right of the kamado' }] },
    number('cabinetWidth', 'Clear width of each cabinet', 350, 700, 550),
    number('workHeight', 'Height of the worktop', 850, 1000, 900),
    { id: 'shelves', label: 'Shelves above the bottom, per cabinet', group: 'Layout', type: 'number', unit: '', min: 0, max: 2, step: 1, defaultValue: 1 },
    { id: 'doors', label: 'Doors in the cabinets', group: 'Layout', type: 'tick', defaultValue: true },
    fixMatParameter('hotDipGalvanised'), finishParameter('woodOil'),
  ],
  groups: () => ['pressureTreated', 'deckingBoards', 'panel'],
  build(p, b) {
    const low = lowestTop(p, 60);
    if (p.workHeight < low) { b.adjusted(`Height of the worktop ${p.workHeight} → ${low} mm: this kamado reaches ${kamadoOf(p).low} mm below the worktop, and its shelf has to stay clear of the ground.`); p = { ...p, workHeight: low }; }
    const sides = [-1, 1].filter((s) => p.sides === 'both' || (p.sides === 'left') === (s < 0)).map((s) => ({ s, W: p.cabinetWidth }));
    const k = unitSizes(p, { sides });
    kamadoFrame(b, k, { shelves: p.shelves, walls: true });
    kamadoWalls(b, k, {});
    let door;
    if (p.doors) for (const { s, W } of sides) door = kamadoDoors(b, k, s > 0 ? k.e + 45 : -k.e - 45 - W, s > 0 ? k.e + 45 + W : -k.e - 45, 'Cabinet door');
    showKamado(b, k);
    kamadoStrength(b, k);
    texts(b, p, k, door);
  },
};

function texts(b, p, k, door) {
  const { xe, yF, yR, H, yi, m } = k, L = xe[1] - xe[0], dome = openDome(m), behind = Math.max(0, dome.back - yR);
  kamadoTexts(b, p, k);
  b.infoLine('Outside dimension (L × D × H)', `${Math.round(L)} × ${Math.round(yR - yF)} × ${H} mm`);
  b.infoLine('Height with the kamado', `${H + m.up} mm closed, ± ${Math.round((H + dome.high) / 10) * 10} mm with its dome open`);
  b.infoLine('Worktop', `${k.sides.length} × ${Math.round(p.cabinetWidth + 165)} mm beside the kamado${k.sides.length > 1 ? '' : ', on one side'}`);
  if (door) b.infoLine('Doors', `${k.sides.length * door.n} × ${Math.round(door.w)} mm`);
  b.message('info', `Place it at least 600 mm away from a wooden wall, fence or hedge${behind ? '' : ', also behind the kamado'}. Against a brick or concrete wall the open dome needs ${Math.round(behind + 100)} mm behind the worktop.`);
  b.message('info', 'Set every post on a paving slab or on the terrace, never on soil. On a wooden terrace: check that a joist runs under the posts beside the kamado, and protect the boards in front of it against sparks.');
  b.message('info', 'Do not close the bay of the kamado with doors or curtains: it needs the air. In the rain: a loose cover over the kamado when it is cold. For a kitchen that shuts completely, see the design with the big lid.');
  b.article('pavingSlab', k.posts.length * 2, 'under the posts');
  b.size('front', [xe[0], 0, 0], [xe[1], 0, 0], 'h', 'lower', 1); b.size('front', [-k.e, 0, 0], [k.e, 0, 0], 'h', 'lower', 0);
  b.size('front', [xe[0], 0, 0], [xe[0], 0, H], 'v', 'left', 1); b.size('front', [xe[0], 0, 0], [xe[0], 0, H - m.low], 'v', 'left', 0);
  b.size('side', [0, yF, 0], [0, yR, 0], 'h', 'lower', 1); b.size('side', [0, -yi, 0], [0, yi, 0], 'h', 'lower', 0);
  b.size('upper', [-k.e, yF, H], [k.e, yF, H], 'h', 'lower', 0);
  b.step('Measure your own kamado: the largest diameter, the height from under its feet to just below the steel band, and the hinge. Change the settings when they differ.');
  b.step('Make the two end walls flat: two posts with the boards on, screwed from inside, before a rail covers the posts.');
  b.step('Screw the cross rails to the pairs of posts, fix the two shelf rails for the kamado with bolts (coach screws in an end wall), and join the pairs with the long rails. Check both diagonals.');
  b.step('Screw the ledges for the plate to the long rails, then the shelf boards from below.');
  b.step('Screw the worktop boards from below, before the face stiles go under the front rail. Then the face stiles and the backs.');
  b.step('Cut the round hole in the two halves of the fibre cement plate with a jigsaw and a hard-metal blade, outdoors, with a P3 dust mask. Lay the board on the shelf, fix the lining, and lay the stone tile level.');
  b.step('Lift in the kamado with two or three people, without its inner parts. Lay the halves of the plate round the bowl and check 10 mm of air all round.');
  if (door) b.step('Hang the doors between the face stiles with 4 mm all round, and fit the handles and hooks.');
}
