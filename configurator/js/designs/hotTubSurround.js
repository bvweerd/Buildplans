// Surround for a bought square or rectangular hot tub: four framed walls round it with a wooden rim, a hatch for the pump and
// loose steps with a handrail. The tub stands on its own slab; the surround carries people on its rim, never the tub.
import { axes } from '../blocks/basis.js';
import { finishParameter, fixMatParameter, number } from '../blocks/parameters.js';
import { TUB, tubCorners, tubSteps, tubWall } from '../blocks/tubSurround.js';

const { S, R, BT, ST, OVER, GOING } = TUB, ROOM = 40, CLEAR = 20;

export default {
  id: 'hotTubSurround', name: 'Hot tub surround with steps', sv: 'Inbyggnad för spabad med trappa', category: 'Yard & outdoor living', outside: true,
  description: 'Wooden surround for your own square or rectangular hot tub: framed walls with upright boards and a mitred rim, a hatch at the side of the pump and loose steps with a handrail.',
  parameters: [
    number('tubLength', 'Length of the tub', 1400, 2500, 2000, { hint: 'measure the outside, at its widest' }), number('tubWidth', 'Width of the tub', 1400, 2500, 2000),
    number('tubHeight', 'Height of the tub', 700, 1000, 900),
    { id: 'hatch', label: 'Hatch for pump and heater', group: 'Layout', type: 'choice', defaultValue: 'right', options: [{ value: 'left', label: 'left' }, { value: 'right', label: 'right' }, { value: 'rear', label: 'at the back' }], hint: 'where the technical compartment of your tub is' },
    number('hatchWidth', 'Width of the hatch', 600, 1100, 900),
    { id: 'handrail', label: 'Handrail beside the steps', group: 'Steps', type: 'tick', defaultValue: true },
    number('stepWidth', 'Width of the steps', 600, 1000, 800, { group: 'Steps' }),
    fixMatParameter('stainless_a2'), finishParameter('woodOil'),
  ],
  groups: () => ['pressureTreated', 'deckingBoards'],
  build(p, b) {
    const Xi = p.tubLength / 2 + ROOM, Yi = p.tubWidth / 2 + ROOM, H = p.tubHeight - CLEAR, hf = H - ST, Xo = Xi + S, Yo = Yi + S;
    let hw = p.hatchWidth;
    const wall = p.hatch === 'rear' ? 2 * Xi : 2 * Yi, most = Math.floor((wall - 2 * R - 200) / 10) * 10;
    if (hw > most) { b.adjusted(`Width of the hatch ${hw} → ${most} mm: the wall is not longer.`); hw = most; }
    const k = { p, b, Xi, Yi, Xo, Yo, H, hf, hw };
    walls(k); tub(k);
    const n = tubSteps(k);
    b.bending({ name: 'Rim (someone of 120 kg sitting on it)', L: 600 - R, t: R, w: S, P: 1200 });
    b.bending({ name: 'Header and rail above the hatch (120 kg)', L: hw, t: R, w: S, n: 2, P: 1200 });
    b.bending({ name: 'Step (150 kg, two boards)', L: (p.stepWidth - 2 * BT - S) / (p.stepWidth > 700 ? 2 : 1), t: ST, w: 145, n: 1, P: 1000 });
    b.infoLine('Outside dimension (L × W × H)', `${2 * (Xo + BT + OVER)} × ${2 * (Yo + BT + OVER)} × ${H} mm, steps ${n * GOING} mm in front of it`);
    b.infoLine('Clear inside', `${2 * Xi} × ${2 * Yi} mm: ${ROOM} mm of room round the tub`);
    b.infoLine('Hatch', `${hw} × ${hf - 3 * R} mm clear`);
    texts(k, n);
  },
};

function walls(k) {
  const { b, p, Yi, Xo, Yo } = k;
  tubWall(k, axes(b, { o: [0, -Yo, 0], u: [1, 0, 0], v: [0, -1, 0] }), { u0: -Xo, u1: Xo, b0: -Xo - BT, b1: Xo + BT, hatch: false, ends: true, name: 'Long wall' });
  tubWall(k, axes(b, { o: [0, Yo, 0], u: [1, 0, 0], v: [0, 1, 0] }), { u0: -Xo, u1: Xo, b0: -Xo - BT, b1: Xo + BT, hatch: p.hatch === 'rear', ends: true, name: p.hatch === 'rear' ? 'Long wall with hatch' : 'Long wall' });
  for (const s of [-1, 1]) {
    const on = p.hatch === (s < 0 ? 'left' : 'right');
    tubWall(k, axes(b, { o: [s * Xo, 0, 0], u: [0, 1, 0], v: [s, 0, 0] }), { u0: -Yi, u1: Yi, b0: -Yo, b1: Yo, hatch: on, name: on ? 'Side wall with hatch' : 'Side wall' });
  }
  tubCorners(k);
}

/** The bought tub, for the sizes: shell, water and cover folded open. */
function tub({ b, p }) {
  const X = p.tubLength / 2, Y = p.tubWidth / 2, H = p.tubHeight, box = (name, x, y, z0, t, colour, extra = {}) => b.cladding({ name, poly: [[-x, -y, z0], [x, -y, z0], [x, y, z0], [-x, y, z0]], n: [0, 0, 1], as: [1, 0, 0], t, colour, ...extra });
  box('Hot tub (bought)', X, Y, 0, H - 40, '#8b9196'); box('Hot tub (bought)', X, Y, H - 40, 40, '#e9ebec'); box('Water', X - 170, Y - 170, H, 2, '#5fb0c9');
  b.cladding({ name: 'Concrete base', poly: [[-X - 200, -Y - 200, -100], [X + 200, -Y - 200, -100], [X + 200, Y + 200, -100], [-X - 200, Y + 200, -100]], n: [0, 0, 1], as: [1, 0, 0], t: 99, colour: '#c4c1b9' });
}

function texts(k, n) {
  const { b, p, Xo, Yo, H, hw } = k, X = Xo + BT + OVER, Y = Yo + BT + OVER;
  b.message('warning', 'Children: a child drowns silently in a few decimetres of water. Keep the insulated cover on and locked with its straps whenever nobody bathes, move the steps away when small children visit, and never let a child bathe alone.');
  b.message('info', 'Sweden: the owner of a pool has to protect children against accidents (ordningslagen, plan- och bygglagen). A lockable cover that carries a child, or a fence of 0.9 m with a gate, is the usual way. Ask your municipality.');
  b.message('info', `The tub stands on its own level slab or reinforced concrete of at least 100 mm: full of water and people it weighs about ${Math.round((p.tubLength * p.tubWidth * p.tubHeight * 0.45) / 1e8) * 100} kg. The surround stands loose from it and carries only people who sit on the rim.`);
  b.message('info', `The hatch has to lie in front of the technical compartment: check its place and width (${hw} mm) in the manual. The other walls come off as a whole: take off the corner boards, undo the corner screws under them and slide the wall out. Keep the gaps between the boards open: pump and heater need air.`);
  b.message('info', 'Electricity: a fixed connection with an earth-leakage breaker (jordfelsbrytare), made by an electrician; sockets and switches at least 2 m from the water.');
  b.message('info', `The rim lies ${CLEAR} mm below the edge of the tub, so the cover closes and rain runs off. Measure your tub first: many lean outwards towards the top.`);
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 1); b.size('front', [-p.stepWidth / 2, 0, 0], [p.stepWidth / 2, 0, 0], 'h', 'lower', 0);
  b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
  b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0); b.size('side', [0, -Y - 6 - n * GOING, 0], [0, -Y - 6, 0], 'h', 'lower', 0);
  b.size('upper', [-p.tubLength / 2, 0, 0], [p.tubLength / 2, 0, 0], 'h', 'lower', 0);
  b.step('Pour or lay the slab, let the tub be placed and connected, and fill it once to test it before you build round it.');
  b.step('Assemble the four walls flat on the floor: studs on the bottom rail, 600 mm apart, the header on the two studs beside the hatch, then the top rail. Screw on the wall boards from inside, except the corner boards of the long walls.');
  b.step('Screw the mitred rim board on each wall from below through the top rail; over the hatch through holes Ø12 in the header. Behind the walls there is no room for a drill once they stand round the tub.');
  b.step('Stand the walls round the tub with two people: first the long ones, then slide the side walls between them until the mitres close. Screw the corners together from outside, and then the corner boards over these screws.');
  b.step('Assemble the hatch, set its lower ledge on the bottom rail and fix it with four screws with washers.');
  b.step('Assemble the steps: legs and bearers, risers and side boards from inside, then the treads from below. Bolt the handrail posts and screw the rail to them.');
}
