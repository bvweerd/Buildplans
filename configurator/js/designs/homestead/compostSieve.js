// Rotating compost sieve: a square drum of mesh on a frame that a wheelbarrow fits under. Fill, turn, and the fine compost falls
// through; the hatch lets the stones and twigs out.
import { axes } from '../../blocks/basis.js';
import { LEG, legFrame, RAIL } from '../../blocks/legFrame.js';
import { meshFrame } from '../../blocks/meshFrame.js';
import { WOOD_OUTSIDE, finishParameter, fixMatParameter, number, speciesParameter } from '../../blocks/parameters.js';
import { roundShape } from '../../blocks/roundShape.js';

const S = 45, STEEL = '#9a9ea3';
const MESH = { chickenWire: 'medium, 13 × 13 mm (compost and potting soil)', weldMesh6: 'fine, 6 × 6 mm (seed and top dressing)' };

export default {
  id: 'compostSieve', name: 'Rotating compost sieve', sv: 'Roterande kompostsåll', category: 'Kitchen garden', outside: true,
  description: 'Mesh drum with a crank above your wheelbarrow: a few shovels of compost in, ten turns, and the fine soil is in the barrow while twigs and stones stay behind.',
  parameters: [
    number('drum', 'Drum size', 400, 600, 500), number('length', 'Drum length', 600, 900, 750),
    number('clear', 'Clear height for the wheelbarrow', 550, 750, 650, { hint: 'measure to the top of the rim' }),
    { id: 'mesh', label: 'Mesh', group: 'Layout', type: 'choice', defaultValue: 'chickenWire', options: Object.entries(MESH).map(([value, label]) => ({ value, label })) },
    speciesParameter(WOOD_OUTSIDE), fixMatParameter('hotDipGalvanised'), finishParameter('none'),
  ],
  groups: (p) => WOOD_OUTSIDE[p.material].groups,
  build(p, b) {
    const R = p.drum / 2, reach = R * Math.SQRT2 + 12, za = p.clear + reach + 15, A = axes(b);
    const X = p.length / 2 + 50 + RAIL, Y = reach + 15 + RAIL + LEG, top = za + 47;
    b.begin('Stand', 'four legs with bolted rails, open at the front for the barrow');
    legFrame(A, { X, Y, top, rails: [{ name: 'Top', z: top - 95, h: 95 }, { name: 'Low', z: 100, h: 70, open: true }], remark: 'treat the foot with end-grain preservative' });
    for (const s of [-1, 1]) {
      A.hole([s * X, 0, za], [-s, 0, 0], { d: 28, L: RAIL, label: 'shaft hole Ø28' });
      b.hardware({ id: 'flangeBearing25iron', pos: [s * X, 0, za], n: [s, 0, 0], as: [0, 1, 0], size: [130, 60, 25], label: 'flange bearing', explanation: 'on the outside of the end rail, with its two coach screws' });
    }
    b.end();
    drum(b, p, { R, za });
    roundShape(b, 'Shaft Ø25', [-X - 30, 0, za], 0, 12.5, 2 * X + 80, STEEL);
    b.cladding({ name: 'Crank', poly: [[X + 32, -15, za], [X + 32, 15, za], [X + 32, 12, za + 250], [X + 32, -12, za + 250]], n: [1, 0, 0], as: [0, 0, 1], t: 8, colour: STEEL, kg: 0.8 });
    roundShape(b, 'Crank', [X + 40, 0, za + 235], 0, 15, 110, '#8a5a35');
    b.article('shaft25Extra', 1, `${2 * X + 80} mm, through the drum and both bearings`);
    b.article('crankHandle', 1, 'on the end of the shaft');
    const kg = Math.round((p.drum * p.drum * p.length * 0.3 * 0.7) / 1e6);
    b.bending({ name: 'End top rail (drum with wet compost)', L: 2 * Y, t: 95, w: 45, P: (kg + 25) * 9.81 * 0.7 });
    b.tilt({ name: 'turning the crank', P: 100, armLoad: za, armWeight: Y - RAIL, extraKg: kg / 2 });
    b.infoLine('Outside dimension (W × D × H)', `${Math.round(2 * X + 30)} × ${Math.round(2 * Y)} × ${Math.round(top)} mm`);
    b.infoLine('One filling', `± ${kg} kg of compost, a third of the drum`);
    b.message('info', 'Fill the drum for a third at most: fuller it slides instead of tumbling. Sieve compost when it is crumbly and nearly dry; wet compost clogs the mesh.');
    b.message('info', 'Drive the wheelbarrow in from the front, under the drum. The coarse rest goes back on the compost heap: it is full of the life that starts the next one.');
    b.message('info', 'Turn the hatch to the top to fill the drum and bolt it before you turn on, and keep fingers and loose clothing away from the drum. Leave the hatch open and pointing down when you are done, so children do not play with it.');
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, top], 'v', 'left', 0);
    b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
    b.size('side', [0, Y, 0], [0, Y, za], 'v', 'right', 0);
    b.step('Bolt the long rails to the legs and screw the end rails on; the front stays open below. Drill the shaft holes in both end rails at once.');
    b.step('Make the two drum ends, screw the corner rails between them and check that the drum is square.');
    b.step('Cut the mesh 20 mm larger all round and fold those edges under, so no wire end sticks out. Staple it on three sides and on the ends, every 50 mm.');
    b.step('Make the hatch, hang it on its hinges and fit the sliding bolt.');
    b.step('Slide the shaft through the bearings and the drum and fix the hubs. The drum has to stop in every position by itself: move a hub when one side is heavier.');
  },
};

/** Square drum: two end frames with a hub board, corner rails, mesh on three sides and a mesh hatch on the fourth, here on top. */
function drum(b, p, { R, za }) {
  const X = p.length / 2, A = axes(b, { o: [0, 0, za] }), KV = { loose: true };
  b.newUnit();
  b.begin('Drum', 'two end frames with corner rails, mesh round it');
  for (const s of [-1, 1]) {
    const u0 = s * X, u1 = s * (X - S);
    for (const d of [-1, 1]) {
      A.block('Drum end rail', '45x45', [u0, -R, d * R], [u1, R, d * (R - S)], KV);
      A.block('Drum end stile', '45x45', [u0, d * R, -R + S], [u1, d * (R - S), R - S], KV);
      for (const e of [-1, 1]) for (const du of [-10, 10]) A.screw([s * (X - S / 2) + du, e * (R - S / 2), d * R], [0, 0, -d], { through: S, receive: 200, insertion: 55, type: 'structuralScrew5', label: 'drum end rail–stile' });
    }
    A.block('Hub board', '45x95', [u0, -R + S, -47.5], [u1, R - S, 47.5], { ...KV, remark: 'hole Ø25 in the middle' });
    for (const d of [-1, 1]) for (const dz of [-24, 24]) A.screw([s * (X - S / 2), d * R, dz], [0, -d, 0], { through: S, receive: 200, insertion: 55, type: 'structuralScrew5', label: 'drum end stile–hub board' });
    A.hole([u0, 0, 0], [-s, 0, 0], { d: 25, L: S, label: 'shaft Ø25' });
    b.hardware({ id: 'shaftHub25', pos: [s * (X - S), 0, za], n: [-s, 0, 0], as: [0, 1, 0], size: [60, 60, 3], label: 'hub', explanation: 'inside the drum, fixes it to the shaft' });
    b.cladding({ name: 'Drum mesh', poly: [[s * (X + 1), -R, za - R], [s * (X + 1), R, za - R], [s * (X + 1), R, za + R], [s * (X + 1), -R, za + R]], n: [s, 0, 0], as: [0, 1, 0], t: 1, colour: STEEL, mesh: true, seeThrough: 0.3, kg: 0.3 });
  }
  for (const d of [-1, 1]) for (const e of [-1, 1]) {
    A.block('Corner rail', '45x45', [-X + S, d * R, e * R], [X - S, d * (R - S), e * (R - S)], KV);
    for (const s of [-1, 1]) for (const k of [-10, 10]) A.screw([s * X, d * (R - S / 2) + k, e * (R - S / 2) + (k > 0 ? 9 : -9)], [-s, 0, 0], { through: S, receive: 400, insertion: 55, type: 'structuralScrew5', label: 'drum end–corner rail' });
  }
  // mesh on the front, bottom and rear
  const face = (o, v, n) => {
    const F = axes(b, { o, u: [1, 0, 0], v: n, w: v });
    b.cladding({ name: 'Drum mesh', poly: [F.p(-X, 0.5, -R), F.p(X, 0.5, -R), F.p(X, 0.5, R), F.p(-X, 0.5, R)], n, as: [1, 0, 0], t: 1, colour: STEEL, mesh: true, seeThrough: 0.3, kg: 0.5 });
  };
  face([0, -R, za], [0, 0, 1], [0, -1, 0]); face([0, 0, za - R - 2], [0, 1, 0], [0, 0, 1]); face([0, R, za], [0, 0, 1], [0, 1, 0]);
  b.article(p.mesh, Math.ceil((4 * p.drum * p.length + 2 * p.drum * p.drum) / 1e5) / 10, 'round the drum, on both ends and on the hatch');
  b.article('meshStaples', 1, 'mesh to the drum: every 50 mm');
  b.end();
  // hatch drawn on top, where it opens clear of the stand
  meshFrame(axes(b, { o: [0, 0, za], v: [0, 0, -1], w: [0, 1, 0] }), { u: [-X + 4, X - 4], z: [-R + 6, R], v: -R });
}
