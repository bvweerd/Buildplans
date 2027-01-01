// Bee shelter (bipaviljong): an open roof over a row of hives. The bees fly out through the open front; the beekeeper stands dry behind
// the hives, with the rear and one end closed. The hives stand on one long rail stand that is bolted to the front posts.
import { footings } from '../blocks/footings.js';
import { axes, cornerBlock } from '../blocks/basis.js';
import { finishParameter, number, snowParameter, WIND_QP, windParameter } from '../blocks/parameters.js';
import { reportPermit } from '../blocks/permit.js';
import { BT, FRONT, PW, shelterFrame, shelterRafters, shelterRoof, SIDE, spread, T } from '../blocks/shelterFrame.js';
import { CLAD, HB2, shelterSizes, wallBoards, wallFrame } from '../blocks/shelterWalls.js';
import { ballast, CP, uplift } from '../core/loads.js';

const FRAME = { groups: ['structural'] }, HIVE = 500, FULL = 1000, RAIL = 95;   // room for one hive front to back; a full hive in N
const HF = PW + 10, R1 = PW, R2 = HF + 436 - 30 - 45;                         // front of the hives; front and rear rail (a low normal hive is 436 deep)

export default {
  id: 'beeShelter', name: 'Bee shelter for a row of hives', sv: 'Bipaviljong / tak över bikupor', category: 'Animals', outside: true,
  description: 'Open shelter for two to six beehives: a roof, a closed rear and one closed end, a rail stand at working height for the hives and a dry aisle behind them for the beekeeper.',
  parameters: [
    { id: 'hives', label: 'Hives', group: 'Dimensions', type: 'number', min: 2, max: 6, step: 1, defaultValue: 4 },
    number('place', 'Width per hive', 550, 800, 650, { hint: 'a hive is 440 to 500 mm wide; with 150 to 200 mm between them you can grip and lift the boxes' }),
    number('aisle', 'Aisle behind the hives', 800, 1300, 1000, { hint: 'room to stand, turn and put a box down' }),
    number('stand', 'Height of the hive stand', 300, 600, 450, { hint: '400 to 500 keeps damp and mice away; lower makes a full box on top easier to lift' }),
    number('height', 'Clear height at the front', 2000, 2400, 2200),
    { id: 'closed', label: 'Closed end', group: 'Layout', type: 'choice', defaultValue: 'left', options: [{ value: 'left', label: 'left, seen from the front' }, { value: 'right', label: 'right, seen from the front' }], hint: 'the end the wind comes from; you walk in at the other end' },
    { id: 'pitch', label: 'Roof pitch', group: 'Dimensions', type: 'number', unit: '°', min: 5, max: 11, step: 1, defaultValue: 8 },
    snowParameter(), windParameter(), finishParameter('lasyr'),
  ],
  groups: () => ['structural', 'panel'],
  fixMat: () => 'hotDipGalvanised',
  build(p0, b) {
    let p = { ...p0, length: Math.max(2000, p0.hives * p0.place + 2 * PW + 60), depth: HF + HIVE + p0.aisle + PW };
    let m = shelterSizes(p);
    while (m.rear < 1800 && p.pitch > 5) m = shelterSizes(p = { ...p, pitch: p.pitch - 1 });
    if (p.pitch < p0.pitch) b.adjusted(`Roof pitch ${p0.pitch}° → ${p.pitch}°: steeper leaves less than 1800 mm to stand at the rear.`);
    if (!m.strong || m.rear < 1700) { b.message('error', 'This does not fit: choose a higher front, a narrower aisle or fewer hives.'); b.abort(); return; }
    const c = { ...m, b, p }, side = p.closed === 'left' ? -1 : 1;
    shelterFrame(c, { rearName: 'Rear frame', extra: FRAME, post: { remark: 'untreated: seal the lower end with end-grain oil' } });
    wallFrame(c, { sides: [side] }); shelterRafters(c, CLAD + 60, FRAME); shelterRoof(c);
    walls(c, side); hiveStand(c); report(c);
  },
};

function walls(c, side) {
  const { b, X, D, zU, hv } = c;
  wallBoards(c, axes(b, { o: [side * X, 0, 0], u: [0, 1, 0], v: [-side, 0, 0] }), 'End wall boards', 0, D + CLAD, (u) => zU(u) + hv - 4);
  wallBoards(c, axes(b, { o: [0, D, 0], u: [1, 0, 0], v: [0, -1, 0] }), 'Rear wall boards', -X, X, () => zU(D + CLAD) - 3);
}

/** Two long rails on trestles, the front one bolted to the front posts, and a strap over every hive. */
function hiveStand(c) {
  const { b, p, X, xf } = c, A = axes(b), zs = p.stand, zb = zs - RAIL, n = p.hives;
  b.begin('Hive stand', 'two rails on trestles; the front rail is bolted to the front posts');
  const xs = spread(-X + 200, X - 200, 1250);
  for (const x of xs) {
    b.begin('Trestle', 'cross beam bolted beside two legs');
    A.block('Trestle beam', '45x95', [x - T, R1, zb - 95], [x, R2 + T, zb], FRAME);
    for (const [y0, s] of [[R1, 1], [R2 + T, -1]]) {
      A.block('Trestle leg', '45x95', [x, y0, 0], [x + T, y0 + s * 95, zb], { ...FRAME, remark: 'on a paving slab' });
      for (const [dy, dz] of [[36, 34], [62, 66]]) b.bolt({ pos: [x - T, y0 + s * dy, zb - dz], dir: [1, 0, 0], clamp: 2 * T, d: 8, label: 'trestle beam–leg' });
    }
    b.end();
  }
  for (const [name, y] of /** @type {[string, number][]} */ ([['Front hive rail', R1], ['Rear hive rail', R2]])) A.block(name, '45x95', [y === R2 && p.closed === 'left' ? -X + PW + 5 : -X, y, zb], [y === R2 && p.closed !== 'left' ? X - PW - 5 : X, y + T, zs], { ...FRAME, remark: 'on edge, tops level', chamfer: y === R2 ? [{ direction: [-1, 0, -1], size: 30 }, { direction: [1, 0, -1], size: 30 }] : undefined });
  for (const x of xs) for (const [y, s] of [[R1 + T, 1], [R2, -1]]) cornerBlock(A, { from: [x - T, y, zb], to: [x + T, y + s * T, zb + T], size: '45x45', name: 'Rail block', targets: [{ dir: [0, -s, 0], thickness: T, label: 'rail block–hive rail' }, { dir: [0, 0, -1], thickness: 95, label: 'rail block–trestle' }], extra: FRAME });
  for (const x of xf) b.bolt({ pos: [x, 0, zs - 47], dir: [0, 1, 0], clamp: PW + T, d: 10, label: 'front post–hive rail' });
  b.end();
  const w = (2 * X - 2 * PW) / n;
  for (let i = 0; i < n; i++) {
    const x = -X + PW + (i + 0.5) * w, h = 760;
    b.cladding({ name: 'Hive (for orientation)', poly: [[x - 218, HF, zs], [x + 218, HF, zs], [x + 218, HF + 436, zs], [x - 218, HF + 436, zs]], n: [0, 0, 1], as: [1, 0, 0], t: h, colour: '#e3c878', kg: 0, seeThrough: 0.55 });
  }
  b.article('hiveStrap', n, 'one round every hive and the two rails');
  const L = xs[1] - xs[0], q = FULL / w;
  b.bending({ name: 'Hive rails (full hives of 100 kg)', L, t: RAIL, w: T, n: 2, P: Math.max(0.625 * q * L, FULL * Math.min(1, L / w / 2 + 0.5)), duration: 'long' });
}

function report(c) {
  const { b, p, X, D, hF, hv, zU, zR, xf, xr, y0, y1, m2, fields } = c, top = zU(y0) + hv + BT;
  const share = (((2 * X + 2 * SIDE) / fields) * (D / 2 + FRONT)) / 1e6 / (fields === 1 ? 2 : 1), up = uplift({ qp: WIND_QP[p.wind], cp: CP.canopy, area: share, g: 0.25 });
  const N = (c.load * 2 * X) / 1000 / (fields === 1 ? 2 : fields);
  const rear = Math.max(2, xr.length - 1) / Math.max(2, fields), foot = footings(b, xf.length, { N, U: up }).text;
  footings(b, xr.length, { N: N / rear, U: up / rear });
  b.infoLine('Footing per post', `${foot} (bearing capacity of the ground 100 kN/m²)`);
  b.infoLine('Outside dimension (L × D × H)', `${2 * X + 2 * SIDE} × ${Math.round(y1 - y0)} × ${Math.round(top)} mm (floor plan ${2 * X} × ${D} mm)`);
  b.infoLine('Hives', `${p.hives} places of ${Math.round((2 * X - 2 * PW) / p.hives)} mm, stand ${p.stand} mm high; for hives up to 500 × 500 mm`);
  b.infoLine('Clear height', `${hF} mm at the front, ${Math.round(zR - HB2)} mm at the rear`);
  b.infoLine('Snow', `${p.snow} kN/m² on the ground: ${m2.toFixed(1)} m² of roof, up to ${N.toFixed(1)} kN on a front footing`);
  b.infoLine('Uplift', `wind blows in at the front and lifts the roof: ${up.toFixed(1)} kN on a front post, so its footing with the soil on it weighs at least ${ballast(up)} kg`);
  b.message('info', 'Turn the open front to the south or south-east, with 3 to 4 m of free flight in front and the closed end against the wind. Keep the front away from paths, neighbours and play areas.');
  b.message('info', 'Set the rails level lengthwise and shim each hive a few millimetres higher at the rear, so rain and condensation run out of the entrance. Paint the hives or landing boards in different colours: bees in a long row drift to the wrong hive.');
  b.message('info', 'Use untreated timber and let paint or oil dry out fully before the bees move in. Do not use insecticide or treated wood near the hives.');
  b.message('info', 'Every place where you keep bees has to be reported to the county administrative board (länsstyrelsen), also a new one in your garden.');
  b.message('info', 'Woodpeckers, badgers and mice still come under the roof in winter: put mesh round the hives and a mouse guard in the entrance.');
  reportPermit(b, { m2: (2 * X * D) / 1e6, ridge: top + 50 });
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [X, 0, 0], [X, 0, hF], 'v', 'right', 0);
  b.size('front', [-X, 0, 0], [-X, 0, p.stand], 'v', 'left', 0);
  b.size('side', [0, 0, 0], [0, D, 0], 'h', 'lower', 0);
  b.size('side', [0, y0, 0], [0, y0, zU(y0) + hv + BT], 'v', 'left', 0);
  b.size('side', [0, D, 0], [0, D, zR], 'v', 'right', 0);
  b.text('side', [0, D / 2, zU(D / 2) + hv + 120], `${p.pitch}°`);
  b.step('Mark out the footings (equal diagonals), dig them to below the frost line and pour them with the post bases in the wet concrete, all at one level.');
  b.step('Screw the beam planks together. Set the posts plumb with temporary braces, lay the beams on top and fix them with the angle brackets, then the knee braces at the front.');
  b.step('Wall frames: lay each sill on trestles and screw its studs on from below. Set the frame between the posts as one piece, screw the sill to the posts and the studs of the rear wall to the beam.');
  b.step('Saw the wedges to the roof pitch. Set every rafter on its wedges, fix it with a bracket on one side and two screws at an angle on the other; then the closing boards above the rear beam. Screw the tops of the studs in the sides to the rafter above them.');
  b.step('Screw the råspont on the rafters from the low side, nail the drip edges on and lay the roofing felt over them.');
  b.step('Screw the wall boards on from the bottom up, tongue up: first the rear, then the end over its ends. One screw per stud, 25 mm above the lower edge.');
  b.step('Bolt the trestles together, set them on level paving slabs on compacted gravel, screw the two rails on through the blocks and bolt the front rail to the front posts.');
  b.step('Lay gravel or bark in the aisle, so you stand dry and find a queen you drop. Move the hives in on a cold evening and strap each one to the rails.');
}
