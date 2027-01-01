// Strawberry planter in tiers: square frames that get smaller upwards, filled as one heap of soil. The corner posts of every
// frame stand on the ground, so an upper frame does not sink into the soil.
import { axes } from '../blocks/basis.js';
import { finishParameter, fixMatParameter, number } from '../blocks/parameters.js';

const T = 28, H = 120, P = 45;                               // boards 28 × 120; posts 45 × 45 inside the corners

export default {
  id: 'strawberryPlanter', name: 'Strawberry planter in tiers', sv: 'Jordgubbstrappa', category: 'Kitchen garden', outside: true,
  description: 'Square planter with two to four steps for strawberries or herbs: many plants on one square metre, and the fruit hangs clear of the soil.',
  parameters: [
    number('size', 'Side of the lowest frame', 900, 1500, 1200, { step: 50 }),
    { id: 'tiers', label: 'Tiers', group: 'Layout', type: 'number', min: 2, max: 4, step: 1, defaultValue: 3 },
    number('ledge', 'Width of a planting ledge', 150, 250, 180, { hint: 'strawberries need ± 180 mm, herbs 150 mm' }),
    fixMatParameter('hotDipGalvanised'), finishParameter('none'),
  ],
  groups: () => ['deckingBoards', 'pressureTreated'],
  fixMat: (p) => p.fixMat,
  build(p, b) {
    // the top frame stays at least 300 wide
    const most = Math.floor((p.size - 300) / (2 * (p.ledge + T))) + 1, n = Math.min(p.tiers, most);
    if (n < p.tiers) b.adjusted(`Tiers ${p.tiers} → ${n}: the top frame would be narrower than 300 mm.`);
    let litres = 0, plants = 0;
    const side = Array.from({ length: n }, (_, i) => p.size - 2 * i * (p.ledge + T));
    for (const [i, s] of side.entries()) {
      tier(b, i, s, n);
      litres += ((s - 2 * T) ** 2 * H) / 1e6;
      const row = s - 2 * T - p.ledge;                            // centre line of the ledge
      plants += i < n - 1 ? Math.max(4, Math.floor((4 * row) / 250)) : Math.max(1, Math.floor((s - 2 * T) / 250)) ** 2;
    }
    const top = n * H;
    b.infoLine('Outside dimension (W × D × H)', `${p.size} × ${p.size} × ${top} mm`);
    b.infoLine('Soil', `± ${Math.round(litres / 10) * 10} litres`);
    b.infoLine('Plants', `± ${plants}, 250 mm apart`);
    b.message('info', 'Stand it where it gets at least six hours of sun. The top tier dries out first: water from the top and mix compost through the soil.');
    b.message('info', 'Strawberries give most in their second and third year: replace a third of the plants every year with runners from your own plants.');
    b.size('front', [-p.size / 2, 0, 0], [p.size / 2, 0, 0], 'h', 'lower', 0);
    if (n > 1) b.size('front', [-side[1] / 2, 0, top], [side[1] / 2, 0, top], 'h', 'upper', 1);
    b.size('front', [-side[n - 1] / 2, 0, top], [side[n - 1] / 2, 0, top], 'h', 'upper', 0);
    b.size('front', [-p.size / 2, 0, 0], [-p.size / 2, 0, top], 'v', 'left', 1);
    b.size('front', [-p.size / 2, 0, 0], [-p.size / 2, 0, H], 'v', 'left', 0);
    b.step('Cut the boards and the posts. Every tier has two boards over the full width and two between them.');
    b.step('Screw every frame together on a flat floor: posts in the corners, boards against them, screws from inside through the posts. Measure the diagonals.');
    b.step('Take the turf away, loosen the soil and set the lowest frame level on it. Lay cardboard on the grass that is left: no weeds, and worms can come through.');
    b.step('Set the next frame in the middle with its posts on the ground and the same ledge all round. Fill with soil up to its underside, tread it down lightly, and go on with the next frame.');
    b.step('Fill up with soil and compost, water it well and top it up after a week, when it has settled. Plant with the crown level with the soil.');
  },
};

/** One frame; its posts reach the ground. */
function tier(b, i, s, n) {
  const A = axes(b), X = s / 2, xi = X - T, z0 = i * H, z1 = z0 + H;
  b.newUnit();
  b.begin(`Tier ${i + 1} (${Math.round(s)} × ${Math.round(s)})`, 'four boards round four corner posts, screwed from inside');
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    A.block('Corner post', '45x45', [sx * xi, sy * xi, 0], [sx * (xi - P), sy * (xi - P), z1 - 15], { groups: ['pressureTreated'], remark: i ? 'stands on the ground, in the soil of the tiers below' : undefined });
    for (const dz of [25, 85]) {
      A.screw([sx * (xi - P / 2 - 8), sy * (xi - P), z0 + dz], [0, sy, 0], { through: P, receive: T, insertion: 18, type: 'structuralScrew5', label: 'post–board (from inside)' });
      A.screw([sx * (xi - P), sy * (xi - P / 2 - 8), z0 + dz + 10], [sx, 0, 0], { through: P, receive: T, insertion: 18, type: 'structuralScrew5', label: 'post–board (from inside)' });
    }
  }
  for (const d of [-1, 1]) {
    A.block('Long board', '28x120', [-X, d * X, z0], [X, d * xi, z1], { visible: 'front', remark: 'round the top edges' });
    A.block('Board between', '28x120', [d * X, -xi, z0], [d * xi, xi, z1], { visible: 'front', remark: 'round the top edges' });
  }
  b.end();
  b.cladding({ name: 'Soil', poly: [[-xi + 1, -xi + 1, z0 + (i ? 0 : 1)], [xi - 1, -xi + 1, z0 + (i ? 0 : 1)], [xi - 1, xi - 1, z0 + (i ? 0 : 1)], [-xi + 1, xi - 1, z0 + (i ? 0 : 1)]], n: [0, 0, 1], as: [1, 0, 0], t: i === n - 1 ? H - 25 : H - 2, colour: '#5a4636', kg: 0 });
}
