// Rack-and-cloth fruit press: a frame of double beams bolted to two posts, and a hydraulic bottle jack that presses a stack of
// fruit wrapped in cloth between slatted racks. The frame takes the whole force, so it is calculated for it.
import { axes, distribution } from '../../blocks/basis.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { boxShape, roundShape } from '../../blocks/roundShape.js';

const P = 95, B = 45, BH = 195, ZB = 230, JACK = 230;      // post; beams 45 × 195; underside of the lower beams; jack closed with play
const RACK = 43, LAYER = 45;                                // two crossed laths; a layer of fruit

export default {
  id: 'fruitPress', name: 'Fruit press with racks and a jack', sv: 'Fruktpress med lådor och domkraft', category: 'Kitchen & dining', outside: false,
  description: 'Press for apples, pears and grapes: pulp in cloths between slatted racks, pressed by a bottle jack in a heavy bolted frame. ± 60 % of the weight of the fruit comes out as juice.',
  parameters: [
    number('rack', 'Size of the racks', 300, 450, 380), { id: 'layers', label: 'Layers of pulp', group: 'Dimensions', type: 'number', min: 3, max: 7, step: 1, defaultValue: 5 },
    { id: 'force', label: 'Pressing force', group: 'Load', type: 'number', unit: 'kg', min: 1000, max: 2500, step: 250, defaultValue: 2000, hint: 'the jack must not be able to give more: choose one of 2 tonnes' },
    finishParameter('none'),
  ],
  groups: () => ['structural', 'planed'],
  fixMat: () => 'hotDipGalvanised',
  build(p, b) {
    const W = p.rack + 60, xp = W / 2, X = xp + P + 110, zt = ZB + BH, stack = p.layers * (LAYER + RACK) + RACK, A = axes(b);
    const zs = zt + B + 25, zj = zs + stack + B, z0 = zj + JACK + B, top = z0 + BH, F = p.force * 9.81;
    b.begin('Press frame', 'two posts with a double beam below and above, two bolts M12 per joint');
    for (const s of [-1, 1]) {
      A.block('Press post', '95x95', [s * xp, -P / 2, 0], [s * (xp + P), P / 2, top + 40]);
      for (const [name, z] of /** @type {[string, number][]} */ ([['Lower press beam', ZB], ['Upper press beam', z0]])) A.block(name, '45x195', [-X, s * (P / 2), z], [X, s * (P / 2 + B), z + BH], { chamfer: { direction: [0, 0, name[0] === 'L' ? -1 : 1], size: 40 } });
      for (const [z, d] of [[ZB, 1], [z0, -1]]) for (const [dx, dz] of [[-20, 45], [20, 95]]) b.bolt({ pos: [s * (xp + P / 2) + dx, -P / 2 - B, d > 0 ? z + dz : z + BH - dz], dir: [0, 1, 0], clamp: P + 2 * B, d: 12, label: 'press beams–post' });
      // feet on the outside of the posts
      const x0 = s * (xp + P);
      A.block('Foot', '45x95', [x0, -390, 0], [x0 + s * B, 390, 95], { chamfer: { direction: [0, 0, 1], size: 35 }, remark: 'treat the underside with end-grain preservative' });
      for (const [dy, dz] of [[-20, 45], [20, 70]]) b.bolt({ pos: [x0 + s * B, dy, dz], dir: [-s, 0, 0], clamp: P + B, d: 10, label: 'foot–post' });
    }
    b.end();
    table(b, A, { W, zt });
    stackOf(b, A, { p, zs, zj });
    // bearing board under the upper beams, held by two screws per beam
    A.block('Jack bearing board', '45x145', [-72.5, -P / 2 - B, z0 - B], [72.5, P / 2 + B, z0], { remark: 'spreads the force of the jack over both beams' });
    for (const s of [-1, 1]) for (const du of [-45, 45]) A.screw([du, s * (P / 2 + B / 2), z0 - B], [0, 0, 1], { through: B, receive: BH, insertion: 55, type: 'structuralScrew6', label: 'bearing board–upper beam (from below)' });
    packing(b, A, zj);
    roundShape(b, 'Bottle jack', [0, 0, zj], 2, 55, 120, '#a33b2e'); roundShape(b, 'Bottle jack', [0, 0, zj + 120], 2, 16, z0 - B - zj - 120, '#c3c8cc');
    b.article('bottleJack', 1, 'between the press board and the bearing board');
    b.article('pressCloth', p.layers, 'one per layer, ± 2.5 × the size of the rack');
    b.article('wheyTray', 1, 'under the lowest rack; the juice runs into a pail');
    report(p, b, { F, W, X, top });
  },
};

/** Loose blocks that fill the space above the press board when the stack has sunk further than the jack reaches. */
function packing(b, A, z) {
  b.newUnit();
  for (const s of [-1, 1]) for (const k of [0, 1]) A.block('Packing block', '45x95', [s * 75, -100, z + k * 45], [s * 170, 100, z + (k + 1) * 45], { loose: 'loose on the press board', remark: 'goes under the jack when the stack has sunk' });
}

/** Press table across the lower beams: glued boards with a rim at the back. */
function table(b, A, { W, zt }) {
  const x = W / 2 - 4, y = 230;
  b.begin('Press table', 'boards across the lower beams');
  for (const q of distribution(-x, x, 95, 0, 'equal')) {
    A.block('Press table board', '45x95', [q.a0, -y, zt], [q.a1, y, zt + B], { rip: q.rip, ripCuts: q.rip ? 1 : 0 });
    for (const s of [-1, 1]) for (const f of [0.25, 0.75]) A.screw([q.a0 + f * (q.a1 - q.a0), s * (P / 2 + B / 2 + (f < 0.5 ? -8 : 8)), zt + B], [0, 0, -1], { through: B, receive: BH, insertion: 50, type: 'structuralScrew5', label: 'press table board–lower beam (heads under the tray)' });
  }
  b.end();
  boxShape(b, 'Juice tray', [-x + 3, -y - 25, zt + B], [x - 3, y - 10, zt + B + 22], '#c3c8cc');
}

/** Racks of crossed laths with a layer of pulp in cloth between them, and the press board on top. */
function stackOf(b, A, { p, zs, zj }) {
  const r = p.rack / 2, n = Math.max(5, Math.round(p.rack / 68)), at = (i) => -r + (i * (p.rack - 43)) / (n - 1);
  for (let k = 0; k <= p.layers; k++) {
    const z = zs + k * (LAYER + RACK);
    b.newUnit();
    b.begin('Press rack', 'laths in two crossed layers, one screw and glue per crossing');
    for (let i = 0; i < n; i++) {
      A.block('Rack lath (lower)', '21x43', [at(i), -r, z], [at(i) + 43, r, z + 21], { loose: true, remark: 'round over all edges, so the cloth does not tear' });
      A.block('Rack lath (upper)', '21x43', [-r, at(i), z + 21], [r, at(i) + 43, z + 42], { loose: true, remark: 'round over all edges, so the cloth does not tear' });
      for (let j = 0; j < n; j++) A.screw([at(i) + 21.5, at(j) + 21.5, z], [0, 0, 1], { through: 21, receive: 21, insertion: 14, type: 'woodScrew', label: 'rack laths crossed (+ glue)' });
    }
    b.glue(4);
    b.end();
    if (k < p.layers) boxShape(b, 'Pulp in a press cloth', [-r + 20, -r + 20, z + 42.5], [r - 20, r - 20, z + RACK + LAYER - 0.5], '#c98a4b');
  }
  const z1 = zj - B;
  b.newUnit();
  b.begin('Press board', 'glued boards with two cross battens, loose on the stack');
  for (const q of distribution(-r, r, 95, 0, 'equal')) A.block('Press board', '45x95', [-r, q.a0, z1], [r, q.a1, zj], { rip: q.rip, ripCuts: q.rip ? 1 : 0, glued: true, loose: true, visible: 'upper' });
  b.glue(4);
  b.end();
}

function report(p, b, { F, W, X, top }) {
  b.bending({ name: 'Press beams (jack in the middle)', L: W + P, t: BH, w: B, n: 2, P: F });
  // bolts M12 in C24, double shear: 14 kN characteristic per bolt (EN 1995-1-1 8.2.2, middle member loaded along, sides across the grain)
  const Rd = (14 * 0.9) / 1.3, share = Math.round((100 * ((F / 1000) * 1.5)) / 2 / (2 * Rd));
  b.infoLine('Bolts between beam and post', `${share} % of what they hold`);
  if (share > 100) b.message('error', 'The bolts cannot take this force: press with less.', 'strength.bolt');
  b.bending({ name: 'Press board (jack in the middle)', L: p.rack * 0.6, t: B, w: p.rack, P: F * 0.6, limit: 100 });
  b.tilt({ name: 'pulling on the jack lever', P: 100, armLoad: top - 300, armWeight: 390 });
  const area = ((p.rack - 60) / 10) ** 2, litres = Math.round((area * (LAYER / 10) * p.layers) / 1000);
  b.infoLine('Outside dimension (W × D × H)', `${Math.round(2 * X)} × 780 × ${Math.round(top + 40)} mm`);
  b.infoLine('Pressure', `${(p.force / area).toFixed(1)} kg/cm²`);
  b.infoLine('One pressing', `± ${litres} litres of pulp, ± ${Math.round(litres * 0.6)} litres of juice`);
  b.message('info', 'Pressing force: use a bottle jack of at most 2 tonnes, never a stronger one, and stand to the side while you pump. Stop when the wood creaks or a bolt moves; let the pressure off before you reach between the racks.');
  b.message('info', 'Crush the fruit first (see the fruit mill): whole or sliced apples give hardly any juice. Pump, wait until the juice stops, pump again; slow pressing gives the clearest juice.');
  b.message('info', 'Racks and press board stay bare, or get food-safe oil. Rinse them straight after use and dry them in the wind. Hydraulic oil may drip: put a plate under the jack, or fill it with food-grade oil.');
  b.message('info', 'Fresh juice keeps a few days in the fridge. For the shelf heat it to 80 °C and bottle it hot. Do not use windfalls from a meadow with animals for unheated juice.');
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [-X, 0, 0], [-X, 0, top + 40], 'v', 'left', 0);
  b.size('front', [-W / 2, 0, ZB + BH], [W / 2, 0, ZB + BH], 'h', 'upper', 0);
  b.size('side', [0, -390, 0], [0, 390, 0], 'h', 'lower', 0);
  b.step('Lay the two posts on trestles, clamp the four beams on both sides, check the diagonals and drill the bolt holes in one go. Bolt with large washers.');
  b.step('Bolt a foot to the outside of each post and stand the frame up.');
  b.step('Screw the press table on the lower beams and the bearing board under the upper beams.');
  b.step('Make the racks: laths side by side in a jig, the second layer across, glue and one screw per crossing. Round all edges.');
  b.step('Saw the four packing blocks. The stack sinks about half its height, more than the jack reaches: let the jack down, lay two blocks side by side on the press board, two more across them if needed, and pump on.');
  b.step('Glue the press board and try the frame with a stack of offcuts at half the force first.');
}
