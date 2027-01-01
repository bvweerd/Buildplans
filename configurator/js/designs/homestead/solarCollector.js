// Solar air collector for a south wall: room air enters low, warms up along a black sheet behind polycarbonate and goes back high up,
// moved by a small fan with its own solar panel.
import { finishParameter, number } from '../../blocks/parameters.js';
import { boxShape } from '../../blocks/roundShape.js';
import { ownWeight, wallCheck, wallParameter, wallPositions } from '../../blocks/wallHanging.js';

const S = 45, D = 120, BK = 12, Z0 = 400, SHEET = 10, BEAD = 21;   // frame 45 × 120; back plywood; underside above the ground; clear sheet and the bead before it

export default {
  id: 'solarCollector', name: 'Solar air heater for a wall', sv: 'Solfångare för varmluft', category: 'Yard & outdoor living', outside: true,
  description: 'Flat box on a south wall that blows free warm, dry air into a cabin, workshop or cellar on every sunny day, with a fan on its own small solar panel.',
  parameters: [
    number('width', 'Width', 800, 1200, 1050, { hint: 'the clear sheet is 96 mm narrower' }), number('height', 'Height', 1200, 2200, 2000), wallParameter, finishParameter('linseedPaint'),
  ],
  groups: () => ['structural', 'planed'],
  fixMat: () => 'stainless_a2',
  build(p, b) {
    const X = p.width / 2, z1 = Z0 + p.height, yb = -BK, yf = yb - D;
    b.begin('Collector box', 'frame on edge with a plywood back, screwed on from behind');
    for (const s of [-1, 1]) b.block({ name: 'Collector stile', section: '45x120', min: [Math.min(s * X, s * (X - S)), yf, Z0], max: [Math.max(s * X, s * (X - S)), yb, z1] });
    const zs = [Z0, z1 - S, (Z0 + z1) / 2 - S / 2];
    for (const [i, z] of zs.entries()) {
      // the middle rail is lower than the frame: the air passes in front of it
      const mid = i === 2;
      b.block({ name: mid ? 'Middle rail' : 'Collector rail', section: mid ? '45x45' : '45x120', min: [-X + S, mid ? yb - S : yf, z], max: [X - S, yb, z + S] });
      for (const s of [-1, 1]) for (const y of mid ? [yb - 14, yb - 32] : [yb - 30, yb - 90]) b.screw({ pos: [s * X, y, z + S / 2 + (mid ? (y > yb - 20 ? 8 : -8) : 0)], dir: [-s, 0, 0], through: S, receive: 400, insertion: 55, type: 'structuralScrew5', label: 'collector stile–rail' });
    }
    b.sheet({ name: 'Back of the collector', kind: 'plywood', thickness: BK, min: [-X, yb, Z0], max: [X, 0, z1], remark: 'exterior plywood; paint both sides and the edges' });
    const row = (n, f) => { for (let i = 0; i < n; i++) f((i + 0.5) / n); };
    for (const s of [-1, 1]) row(Math.ceil(p.height / 250), (f) => b.screw({ pos: [s * (X - S / 2), 0, Z0 + f * p.height], dir: [0, -1, 0], through: BK, receive: D, insertion: 33, type: 'deckScrew', label: 'back–frame (from behind)' }));
    for (const z of zs) row(Math.ceil(p.width / 300), (f) => b.screw({ pos: [-X + S + f * (p.width - 2 * S), 0, z + S / 2], dir: [0, -1, 0], through: BK, receive: D, insertion: 33, type: 'deckScrew', label: 'back–frame (from behind)' }));
    layers(b, { X, z1, yb });
    b.end();
    front(b, { X, z1, yf });
    // holes to the room: low in, high out
    for (const [z, what] of /** @type {[number, string][]} */ ([[Z0 + 140, 'air in from the room'], [z1 - 140, 'warm air to the room (fan)']])) b.hole({ pos: [0, 0, z], dir: [0, -1, 0], d: 100, L: BK, label: `Ø100: ${what}` });
    const { xs, short } = wallPositions(p.width, p.wall, { margin: 60 });
    for (const z of [Z0 + S / 2 + 6, z1 - S / 2 - 6]) for (const x of xs) b.hole({ pos: [x, yf, z], dir: [0, 1, 0], d: 7, L: D + BK, label: 'wall screw through the rail' });
    b.article('wallScrew200', 2 * xs.length, 'through the top and the bottom rail into the studs (at least 50 mm), or in a long plug in masonry; longer where the cladding is thicker');
    const kg = ownWeight(b) + (p.width * p.height * 6) / 1e6;
    wallCheck(b, { kg, e: 55, h: p.height - S, top: xs.length, all: 2 * xs.length, wall: p.wall, short, bought: false });
    report(p, b, { X, z1, yf });
  },
};

/** Insulation and the black absorber sheet (display, ordered per m²). */
function layers(b, { X, z1, yb }) {
  const xi = X - S - 1, za = Z0 + S + 1, zc = z1 - S - 1, zm = (Z0 + z1) / 2;
  for (const [a, c] of [[za, zm - S / 2 - 1], [zm + S / 2 + 1, zc]]) boxShape(b, 'PIR insulation', [-xi, yb - 30.5, a], [xi, yb - 0.5, c], '#e8d9a0');
  boxShape(b, 'Absorber sheet, matt black', [-xi, yb - S - 3, za + 200], [xi, yb - S - 1, zc - 200], '#1f2022', { kg: ((2 * xi) * (zc - za) * 4.5) / 1e6 });
  const m2 = Math.ceil(((2 * X * (z1 - Z0)) / 1e6) * 10) / 10;
  b.article('pir30', m2, 'against the back, foil side out; tape the joints');
  b.article('roofSheet', m2, 'absorber: painted matt black, 200 mm short at both ends so the air passes round it');
  b.article('pirTape', 1, 'joints of the insulation and the two holes');
}

/** Clear sheet in the frame: on ledge laths behind it, held by beads in front of it. */
function front(b, { X, z1, yf }) {
  const xi = X - S, za = Z0 + S, zc = z1 - S, ys = yf + BEAD, yl = ys + SHEET, w = 33;
  b.begin('Glazing laths', 'ledge laths behind the sheet and beads in front of it, screwed to the inside of the frame');
  // t: thickness in the direction of the screw; every lath against a stile (dir ± x) or a rail (dir ± z)
  const lath = (name, section, y0, y1, h, groups) => {
    const ym = (y0 + y1) / 2, fix = (pos, dir) => b.screw({ pos, dir, through: h, receive: S, insertion: 25, type: 'deckScrew', label: `${name.toLowerCase()}–frame` });
    for (const s of [-1, 1]) {
      b.block({ name, section, groups, min: [Math.min(s * xi, s * (xi - h)), y0, za], max: [Math.max(s * xi, s * (xi - h)), y1, zc] });
      const n = Math.ceil((zc - za) / 350);
      for (let i = 0; i < n; i++) fix([s * (xi - h), ym, za + 80 + (i * (zc - za - 160)) / (n - 1)], [s, 0, 0]);
    }
    for (const [z, d] of [[za, -1], [zc, 1]]) {
      b.block({ name, section, groups, min: [-xi + h, y0, Math.min(z, z - d * h)], max: [xi - h, y1, Math.max(z, z - d * h)] });
      for (const f of [-0.8, 0, 0.8]) fix([f * (xi - h), ym, z - d * h], [0, 0, d]);
    }
  };
  lath('Ledge lath', '21x43', yl, yl + 43, 21, ['planed']);
  lath('Glazing bead', '21x33', ys - BEAD, ys, w, ['planed']);
  b.end();
  const e = 3;
  b.cladding({ name: 'Polycarbonate sheet 10 mm', poly: [[-xi + e, yl, za + e], [xi - e, yl, za + e], [xi - e, yl, zc - e], [-xi + e, yl, zc - e]], n: [0, -1, 0], as: [0, 0, 1], t: SHEET, colour: '#cfe3ec', seeThrough: 0.35, kg: (2 * xi * (zc - za) * 1.7) / 1e6 });
  b.article('multiwall10', Math.ceil(((2 * X * (z1 - Z0)) / 1e6) * 10) / 10, 'front; UV side out, channels upright, ends taped');
  b.article('sealStrip', 1, 'on both sides of the sheet, and between the back and the wall round both holes');
  b.article('solarFan', 1, 'in the high hole, blows into the room');
  b.article('ductSet100', 2, 'through the wall behind each hole, with insect mesh and a flap that closes at night');
}

function report(p, b, { X, z1, yf }) {
  const m2 = (p.width * p.height) / 1e6;
  b.infoLine('Outside dimension (W × D × H)', `${p.width} × ${-yf} × ${p.height} mm`);
  b.infoLine('Yield', `± ${Math.round((m2 * 0.45 * 800) / 50) * 50} W in full sun, ± ${Math.round(m2 * 200 / 10) * 10} kWh in a heating season`);
  b.message('info', 'Hang it on a wall between south-east and south-west without shade in winter. The low sun from October to April shines straight into an upright collector; in summer the flaps stay closed.');
  b.message('info', 'Do not drill holes in the wall before you know what is in it (cables, pipes, load-bearing studs) and seal the vapour barrier round the ducts. In a flat or a listed house: ask first.');
  b.message('info', 'Without the fan running in the sun the box reaches 90 °C or more: use exterior plywood, heat-resistant paint and foil-faced PIR, no polystyrene. Hang a cloth over it when it is off for a long time.');
  b.message('info', 'It dries and warms on sunny days, it does not replace the heating. A cellar or cabin that is only aired this way stays free of mould for almost no money.');
  b.size('front', [-X, 0, Z0], [X, 0, Z0], 'h', 'lower', 0);
  b.size('front', [-X, 0, Z0], [-X, 0, z1], 'v', 'left', 0);
  b.size('side', [0, yf, Z0], [0, 0, Z0], 'h', 'lower', 0);
  b.step('Screw the frame together, check the diagonals and screw the plywood on from behind. Saw the two holes Ø100.');
  b.step('Glue the insulation between the rails and tape the joints. Paint everything inside matt black and let it dry in the sun.');
  b.step('Screw the black sheet on the middle rail with distance pieces, 200 mm short of both ends.');
  b.step('Drill the holes in the wall, fit the ducts and stick sealing tape round each hole. Screw a level lath on the wall where the underside of the box comes, lift the box on it with two people and screw it to the wall through the top and the bottom rail. Take the lath away.');
  b.step('Screw the ledge laths in, lay the polycarbonate on a sealing strip with 3 mm play all round and hold it with the beads.');
  b.step('Fit the fan inside and its small solar panel beside the collector: it runs when the sun shines.');
}
