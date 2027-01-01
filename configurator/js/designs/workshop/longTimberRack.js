// Wall rack for long timber: uprights that stand on the floor and are held by the wall, each with sloping arms bolted beside them.
import { orderHouseFixings } from '../../blocks/houseFixings.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { WALLS, wallParameter } from '../../blocks/wallHanging.js';

const T = 45, W = 95, SLOPE = (4 * Math.PI) / 180, BOLT = 2600;   // timber; arms rise 4° to the front; N one M10 holds in 45 mm spruce

export default {
  id: 'longTimberRack', name: 'Wall rack for long timber', sv: 'Väggställ för långt virke', category: 'Workshop', outside: false,
  description: 'Rack with sloping arms on the wall for boards, beams and mouldings of up to 6 m: open at the front, so you lift a board off without pulling out the others.',
  parameters: [
    { id: 'uprights', label: 'Uprights', group: 'Dimensions', type: 'number', min: 2, max: 8, step: 1, defaultValue: 4 },
    { id: 'spacing', label: 'Between the uprights', group: 'Dimensions', type: 'choice', defaultValue: '600', options: [{ value: '600', label: '600 mm (every stud)' }, { value: '1200', label: '1200 mm (every second stud)' }] },
    number('height', 'Height', 1200, 2300, 2000, { step: 50 }),
    { id: 'levels', label: 'Arms above each other', group: 'Dimensions', type: 'number', min: 2, max: 7, step: 1, defaultValue: 5 },
    number('reach', 'Usable arm length', 200, 450, 300, { step: 10 }),
    { id: 'load', label: 'Load per arm', group: 'Load', type: 'number', unit: 'kg', min: 10, max: 60, step: 5, defaultValue: 30, hint: 'a stack of 300 × 200 mm of spruce weighs 27 kg per metre' },
    wallParameter, finishParameter('none'),
  ],
  groups: () => ['structural'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const pitch = Number(p.spacing), H = p.height, low = 250, levels = Math.min(p.levels, Math.floor((H - low - W) / 180) + 1);
    if (levels < p.levels) b.adjusted(`Arms above each other ${p.levels} → ${levels}: they need 180 mm each to lift a board off.`);
    const rise = (H - low - 130) / (levels - 1), zs = Array.from({ length: levels }, (_, i) => low + i * rise), xs = Array.from({ length: p.uprights }, (_, i) => (i - (p.uprights - 1) / 2) * pitch);
    const rows = [...new Set([130, H / 2, H - 45].map(Math.round))].map((z) => clear(z, zs));
    for (const x of xs) upright(b, { x, H, zs, rows, reach: p.reach });
    orderHouseFixings(b);
    strength(b, p, { levels, H });
    const X = xs[xs.length - 1], out = W + p.reach;
    b.infoLine('Outside dimension (W × D × H)', `${2 * X + 2 * T} × ${Math.round(out * Math.cos(SLOPE))} × ${H} mm`);
    b.infoLine('Room for', `boards from ${pitch + 300} mm, up to ${Math.round((2 * X + 2 * 500) / 100) / 10} m long without sagging`);
    b.infoLine('Load', `${levels * p.uprights} arms × ${p.load} kg = ${levels * p.uprights * p.load} kg`);
    b.message('info', 'The weight goes through the uprights into the floor; the wall only stops the rack from tipping. Put the heavy beams at the bottom and mouldings at the top.');
    b.message('info', 'Keep the ends out of the walkway, or hang a cloth on them. Let new timber lie here for a few weeks before you use it indoors, with laths between the layers.');
    b.size('front', [xs[0], 0, H], [xs[1], 0, H], 'h', 'upper', 0);
    b.size('front', [-X - T / 2, 0, 0], [-X - T / 2, 0, H], 'v', 'left', 0);
    b.size('front', [X + T, 0, zs[0]], [X + T, 0, zs[1]], 'v', 'right', 0);
    b.size('side', [0, -out, 0], [0, 0, 0], 'h', 'lower', 0);
    b.step('Clamp all uprights side by side and mark the arms on them at once.');
    b.step('Saw the arms, bevel the lower front corner and round over the top edges. Drill the two bolt holes with a template that gives the slope of 4°.');
    b.step('Bolt the arms beside the uprights with large washers.');
    b.step('Find the studs, stand the uprights on the floor against the wall, plumb, and screw them on from the front in the counterbored holes.');
    b.step('Check with a straight board that the arms of one level lie in line, load it from the bottom up and tighten the bolts again after a month.');
  },
};

/** Moves a wall screw clear of the arm bolts. */
const clear = (z, zs) => { const q = zs.find((a) => z > a - 25 && z < a + W + 20); return q === undefined ? z : z - q < W / 2 ? q - 30 : q + W + 25; };

function upright(b, { x, H, zs, rows, reach }) {
  const x0 = x - T / 2, c = Math.cos(SLOPE), s = Math.sin(SLOPE), L = W + reach - 8;
  b.newUnit();
  b.begin('Upright with arms', 'arms bolted beside the upright with two bolts each');
  b.block({ name: 'Upright', section: '45x95', min: [x0, -W, 0], max: [x0 + T, 0, H] });
  for (const z of zs) {
    const at = (l, h) => [x0 + T, -8 - l * c + h * s, z + l * s + h * c];     // l along the arm from the wall, h square to it
    b.part({ name: 'Arm', section: '45x95', poly: [at(0, 0), at(L - 40, 0), at(L, 40), at(L, W), at(0, W)], n: [1, 0, 0], as: [0, -c, s], length: L, remark: 'rises 4° to the front; lower corner bevelled 40 mm' });
    for (const [l, h] of [[41, 70], [67, 25]]) { const q = at(l, h); b.bolt({ pos: [x0 + 2 * T, q[1], q[2]], dir: [-1, 0, 0], clamp: 2 * T, d: 10, label: 'arm–upright' }); }
  }
  for (const z of rows) b.hole({ pos: [x, -W, z], dir: [0, 1, 0], d: 8, L: W, label: 'wall screw 8 × 100 (counterbored 45 mm deep)' });
  b.end();
}

/** Arm, its two bolts, and the wall screws that stop the rack from tipping. */
function strength(b, p, { levels, H }) {
  const N = p.load * 9.81, e = p.reach / 2 + W / 2, force = (1.35 * N * e) / Math.hypot(26, 45) + (1.35 * N) / 2, w = WALLS[p.wall];
  b.bending({ name: 'Arm (load spread over it)', L: p.reach / 2, t: W, w: T, n: 1, P: N, kind: 'cantilever', duration: 'long' });
  b.infoLine('Bolts of an arm', `${Math.round(force)} N per bolt, an M10 holds ± ${BOLT} N here = ${Math.round((100 * force) / BOLT)} %`);
  if (force > BOLT) b.message('error', `Arms: with ${p.load} kg at ${p.reach} mm each bolt gets ${Math.round(force)} N, more than the ± ${BOLT} N an M10 holds in this timber. Choose shorter arms, less load or more uprights.`, 'strength.bolt');
  const pull = (1.35 * levels * N * (p.reach / 2 + W)) / (H - 45), share = Math.round((100 * pull) / w.pull);
  b.infoLine('Wall screws', `${Math.round(pull)} N pull on the top screw of an upright = ${share} % of what it holds`);
  if (share > 100) b.message('error', `Wall screws: the top one gets ${Math.round(pull)} N, more than it holds. Choose shorter arms, fewer levels or less load.`, 'strength.wall');
}
