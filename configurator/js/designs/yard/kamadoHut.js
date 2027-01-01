// Outdoor kitchen for a kamado in a hut of its own: the kitchen of blocks/kamadoUnit.js between three boarded walls under a
// lean-to roof (kamadoHutShell.js), with a hatch that swings up into an awning (kamadoHatch.js).
import { faceStiles, kamadoDoors, kamadoFrame, kamadoOf, kamadoParameters, kamadoStrength, kamadoTexts, lowestTop, openDome, showKamado, unitSizes } from '../../blocks/kamadoUnit.js';
import { translated } from '../../blocks/moveTo.js';
import { finishParameter, fixMatParameter, number, snowParameter, WIND_QP, windParameter } from '../../blocks/parameters.js';
import { reportPermit } from '../../blocks/permit.js';
import { ballast, CP, GAMMA, uplift } from '../../core/loads.js';
import { volume } from '../../core/geo.js';
import { GUST, hatch } from './kamadoHatch.js';
import { FREE, frontRail, hutSizes, LOW, rearWorktop, S, shell, shellStrength } from './kamadoHutShell.js';

export default {
  id: 'kamadoHut', name: 'Kamado hut with a hatch', sv: 'Grillskjul för kamado med lucka', category: 'Yard & outdoor living', outside: true,
  description: 'Closed outdoor kitchen as a small hut: a kamado sunk in the worktop, a cabinet beside it, dark boarded walls and a lean-to roof. The hatch in front swings up on two gas springs and becomes an awning; shut, the worktop and the kamado stand dry and out of sight.',
  parameters: [
    ...kamadoParameters(),
    { id: 'side', label: 'Worktop and cabinet', group: 'Layout', type: 'choice', defaultValue: 'left', options: [{ value: 'left', label: 'Left of the kamado' }, { value: 'right', label: 'Right of the kamado' }] },
    number('cabinetWidth', 'Clear width of the cabinet', 400, 850, 750, { hint: 'sets the length of the hut' }),
    number('workHeight', 'Height of the worktop', 850, 1000, 900),
    number('headroom', 'Height under the edge of the open hatch', 2000, 2200, 2000),
    { id: 'hatch', label: 'Show the hatch', group: 'Layout', type: 'choice', defaultValue: 'open', options: [{ value: 'open', label: 'Open' }, { value: 'closed', label: 'Closed' }], hint: 'only for the model and the drawings; the hut stays the same' },
    { id: 'colour', label: 'Colour of the boards', group: 'Layout', type: 'choice', defaultValue: 'dark', options: [{ value: 'dark', label: 'Black stain' }, { value: 'natural', label: 'Natural, like the frame' }] },
    { id: 'shelves', label: 'Shelves above the bottom, per cabinet', group: 'Layout', type: 'number', unit: '', min: 0, max: 2, step: 1, defaultValue: 1 },
    { id: 'doors', label: 'Doors in the cabinet', group: 'Layout', type: 'tick', defaultValue: true },
    snowParameter(), windParameter({ sheltered: true }), fixMatParameter('hotDipGalvanised'), finishParameter('woodOil'),
  ],
  groups: () => ['pressureTreated', 'deckingBoards', 'panel'],
  build(p, b) {
    const low = lowestTop(p, 40);
    if (p.workHeight < low) { b.adjusted(`Height of the worktop ${p.workHeight} → ${low} mm: this kamado reaches ${kamadoOf(p).low} mm below the worktop, and its shelf has to stay clear of the ground.`); p = { ...p, workHeight: low }; }
    const s = p.side === 'left' ? -1 : 1, W = p.cabinetWidth;
    const k = Object.assign(unitSizes(p, { sides: [{ s, W }], zb: LOW }), { hut: true, zFace: LOW + 70, zLine: LOW });
    const h = hutSizes(p, k), U = translated(b, { o: [-h.xc, 0, 0] });
    kamadoFrame(U, k, { shelves: p.shelves });
    b.begin('Front bottom rail', 'under the face stiles, from post to post');
    frontRail(b, h);
    b.end();
    faceStiles(U, k);
    shell(b, h);
    rearWorktop(b, h);
    const door = p.doors ? kamadoDoors(U, k, s > 0 ? k.e + S : -k.e - S - W, s > 0 ? k.e + S + W : -k.e - S, 'Cabinet door') : null;
    const kg = b.parts.reduce((t, d) => t + volume(d) * 1e-9 * b.cat.density(d.group), 0) + 60;   // roofing felt, boards, tile, screws
    const g = hatch(b, h, p.hatch === 'open');
    showKamado(U, k);
    kamadoStrength(b, k);
    b.bending({ name: 'Shelf board in the cabinet (10 kg on each board)', L: W - S, t: 22, w: 95, P: 100, duration: 'long' });
    shellStrength(b, h);
    texts(b, p, h, g, { door, kg: kg + g.kg, ...anchoring(p, h, kg + g.kg) });
  },
};

/** Storm on the shut hut without the kamado: pull on each windward post in kN, and the footing that goes with it. */
function anchoring(p, h, kg) {
  const qp = WIND_QP[p.wind], wide = 2 * h.X / 1000, high = h.R.zMax / 1000, deep = (h.Yo - h.yf) / 1000, G = (kg * 9.81) / 1000;
  const roof = uplift({ qp, cp: CP.roof, area: h.R.m2, g: 0 }), over = (GAMMA.q * qp * (CP.wall + 0.2) * wide * high * high) / 2;
  const U = Math.max(0, over / deep / 2 + roof / 4 - (GAMMA.gFav * G) / 4);
  return { U, mass: ballast(U) };
}

function texts(b, p, h, g, w) {
  const { k, X, Yo, yf, zR, R } = h, { H, m } = k, dome = openDome(m), n = (x) => Math.round(x / 5) * 5, shutFree = n(zR(0) - 8 - H - m.up), openFree = n(zR(Math.min(dome.back, h.Yi)) - 8 - H - dome.high);
  kamadoTexts(b, p, k);
  b.infoLine('Outside dimension (L × D × H)', `${Math.round(R.width)} × ${Math.round(R.depth)} × ${Math.round(R.zMax)} mm`);
  b.infoLine('Between the outsides of the posts', `${Math.round(2 * X)} × ${Math.round(Yo - yf)} mm`);
  b.infoLine('Hatch', `${Math.round(2 * X)} × ${Math.round(h.L)} mm, ± ${Math.round(g.kg)} kg; open it reaches ${Math.round(g.out)} mm forward, its edge ${Math.round(g.edge)} mm above the ground`);
  b.infoLine('Gas springs', `2 × ${g.F} N at 20 °C, 785 mm long, stroke 350 mm; the hatch uses ${Math.round(g.short)} to ${Math.round(g.long)} mm`);
  b.infoLine('Force on the edge of the hatch', `lift ${n(Math.max(0, g.lift))} N (${n(Math.max(0, g.liftCold))} N at −10 °C, ${n(g.without)} N without springs); past ${Math.round(g.rises)}° it rises by itself; ${n(g.pull)} N to pull it down`);
  b.infoLine('Room round the kamado', `${shutFree} mm from the cap to the lining of the roof, ± ${openFree} mm above the open dome, ± ${n(h.Yi - 8 - dome.back)} mm behind it`);
  b.infoLine('Anchoring', `the storm pulls with up to ${w.U.toFixed(1)} kN on each post: ${w.mass} kg of concrete under every post, or one slab`);
  b.infoLine('Weight', `hut ± ${Math.round(w.kg)} kg without the kamado`);
  if (h.raised) b.message('info', `The roof is higher than the headroom asks: ${FREE} mm stays free above the open dome of this kamado.`);
  b.message('warning', 'Read the manual of your kamado first: some makers forbid any roof, others ask 600 to 1000 mm to everything that burns, beside, behind and above the dome. If yours does, roll the kamado out on its own stand to cook and use the hut as storage and worktop.', 'kamado.roof');
  b.message('warning', 'Cook only with the hatch fully open and both stays locked, outdoors, never in a gusty wind: burning charcoal gives carbon monoxide, and smoke has to leave freely at the front. Stay beside the fire, and keep a bucket of water or an extinguisher and a fire blanket at hand.', 'kamado.hatchOpen');
  b.message('warning', 'Shut the hatch only when the kamado is completely cold: 8 to 12 hours after the last fire, vents closed. Never let it smoulder or keep hot ash behind the shut hatch: fire and carbon monoxide.', 'kamado.hatchCold');
  b.message('warning', `The stays hold the hatch, not the gas springs: springs lose pressure over the years and in the cold. Shut it when gusts pass ${GUST} m/s and before it snows; nobody hangs on it, and children do not work it.`, 'kamado.hatchLock');
  if (!g.fits || !g.reaches) b.message('error', 'The hatch is too heavy for shop gas springs. Choose a narrower cabinet or less headroom.', 'kamado.springs');
  if (g.stay > 800) b.message('error', 'The hatch is too large for the locking stays. Choose a narrower cabinet or less headroom.', 'kamado.springs');
  if (Math.max(g.liftCold, g.pullWarm) > 200) b.message('warning', `Work the hatch with two people: the largest force on its edge is ${n(Math.max(g.liftCold, g.pullWarm))} N.`, 'kamado.hatchHeavy');
  if (w.U > 4) b.message('warning', 'At this windy place one bracket per post is not enough: put a second one on every post, or choose a sheltered spot against a building.', 'kamado.anchor');
  b.message('info', `Other springs: weigh the finished hatch at its edge with a luggage scale while two people hold it level. The scale should read about ${Math.round(g.without / 9.81)} kg. For every kilo more or less choose ${Math.round((g.ideal / g.without) * 9.81)} N more or less per spring, with the same length and stroke.`, 'kamado.hatchSprings');
  b.message('info', 'Place the back at least 600 mm from a wooden wall, fence or hedge, with the open side away from the wind and at least 2 m clear in front. Not on a wooden terrace: sparks fall in front of the kamado.');
  b.message('info', 'Lay concrete slabs or paving on a compacted bed under the whole hut and in front of the kamado. The footings under the four posts are not in the price: they follow from your ground and the anchoring above, below the frost line where the ground heaves.');
  b.message('info', 'The grey boards keep an air gap behind them: do not fill it. Leave the slits with insect mesh under the roof open; warm, moist air leaves there.');
  reportPermit(b, { m2: (R.width * R.depth) / 1e6, ridge: R.zMax });
  b.article('pavingSlab', k.posts.length * 2, 'under the posts of the kitchen');
  if (p.colour === 'dark') b.article('blackStain', Math.ceil((b.parts.filter((d) => d.colour).reduce((t, d) => t + ((volume(d) / d.t) * 2.2) / 1e6, 0) * 2) / 8 / 2.5), 'wall boards and hatch boards all round, before they go on; two coats');
  sizes(b, h, g, p.hatch === 'open');
  steps(b, w.door);
}

function steps(b, door) {
  b.step('Measure your own kamado: the largest diameter, the height from under its feet to just below the steel band, and the hinge. Change the settings when they differ. Stain the boards before you fit them.');
  b.step('Make the footings or the slab, dead level. Assemble the kitchen: pairs of posts with their cross rails, shelf rails bolted, long rails, shelf boards and worktop from below. Then the front bottom rail, and the face stiles that stand on it.');
  b.step('Make the front and rear frames flat: two planks per post, then the beam in its rebate, then the rafter cleat. Make the three wall frames and screw their boards on from inside.');
  b.step('Stand the rear frame up with the rear wall in it, prop it, then the side walls and the front frame. Check both diagonals, screw the end studs to the posts and fix the brackets to the footings.');
  b.step('Slide the kitchen in from the front, before the worktop bearers go on. Screw the ledge and bearers to the rear wall and to the kitchen, and lay the rear worktop board.');
  b.step('Lay the rafters and screw them from below, then the blocking with insect mesh, the roof boards, the fascias, the felt and the drip edges.');
  b.step('Cut the fibre cement boards outdoors with a hard-metal blade and a P3 dust mask: the round hole, the shelf, and the lining behind, beside and above the kamado.');
  b.step('Assemble the hatch flat: stiles, rails and hinge blocks, then the boards from inside and the spring blocks with bolts. Check both diagonals.');
  b.step('Hang the hatch shut on its three hinges with 3 mm to the posts. Open it with two people, prop it on two battens, fit the locking stays, and only then the gas springs. Tie a short strap to the handle, so everybody can reach it.');
  b.step(door ? 'Hang the doors, lift in the kamado with two or three people, and check the room above and behind the open dome before the first fire.' : 'Lift in the kamado with two or three people, and check the room above and behind the open dome before the first fire.');
}

function sizes(b, h, g, open) {
  const { X, yf, Yo, k, zR, xc, zh } = h, { H, m } = k;
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 1); b.size('front', [-k.e - xc, 0, 0], [k.e - xc, 0, 0], 'h', 'lower', 0);
  b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0); b.size('front', [-X, 0, 0], [-X, 0, zR(yf)], 'v', 'left', 1);
  b.size('side', [0, yf, 0], [0, Yo, 0], 'h', 'lower', 0);
  b.size('side', [0, Yo, H - m.low], [0, Yo, H], 'v', 'left', 0); b.size('side', [0, Yo, 0], [0, Yo, zR(Yo)], 'v', 'left', 1);
  if (open) { b.size('side', [0, yf - g.out, 0], [0, yf, 0], 'h', 'lower', 0); b.size('side', [0, yf - g.out, 0], [0, yf - g.out, zh - h.L * 0.087], 'v', 'right', 0); }
}
