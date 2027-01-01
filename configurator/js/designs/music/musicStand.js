// Music stand: a heavy plywood foot, a column of two stiles with a slide between them, and a desk that tilts. Two star knobs set the
// height and the angle, so it serves as a stand for sheet music and as a lectern.
import { axes } from '../../blocks/basis.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { sheetPart } from '../../blocks/sheetPart.js';

const T = 21, HALF = 34.5, BASE = 36, DESK = 15, TOP = 840, KNOB = 800, SLIDE = 650, GAP = T / 2;   // TOP: top of the stiles; KNOB: the clamping bolt

export default {
  id: 'musicStand', name: 'Music stand or lectern', sv: 'Notställ / talarpulpet', category: 'Living room', outside: false,
  description: 'Wooden stand for sheet music, a cookbook or a speech: the height and the tilt of the desk set with two star knobs, on a wide, heavy foot.',
  parameters: [
    number('height', 'Height of the middle of the desk', 950, 1350, 1100, { hint: '1000 when you sit, 1250 when you stand; you can slide it later' }),
    { id: 'angle', label: 'Tilt of the desk', group: 'Dimensions', type: 'number', min: 35, max: 75, step: 5, defaultValue: 65, unit: '°', hint: '65° for music, 35° for a lectern' },
    number('width', 'Width of the desk', 400, 650, 520, { hint: 'three A4 pages side by side: 650' }), finishParameter('furnitureOil'),
  ],
  groups: () => ['planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const A = axes(b), pz = p.height, R = 290;
    foot(b, A, R);
    column(b, A);
    const z0 = pz + 35 - SLIDE;
    A.block('Slide', '21x69', [-GAP, -HALF, z0], [GAP, HALF, pz + 35], { remark: 'round over the top; wax it' });
    b.hole({ pos: [-GAP, 0, z0 + 50], dir: [1, 0, 0], d: 9, L: T, to: [-GAP, 0, z0 + 470], label: 'slot 9 mm in the slide' });
    b.bolt({ pos: A.p(-GAP - T, 0, KNOB), dir: [1, 0, 0], clamp: 3 * T, d: 8, nut: false, label: 'stiles–slide' });
    knob(b, [GAP + T, 0, KNOB], 'clamps the slide: sets the height');
    desk(p, b, pz);
    b.tilt({ name: 'bump of 1.2 kg against the top of the desk', P: 12, armLoad: pz + 130, armWeight: R * 0.92, extraKg: 1, advice: 'Set the desk lower.' });
    b.message('info', 'Tighten both star knobs before you let go of the desk: an open knob lets the desk drop on your fingers.');
    b.message('info', 'The desk carries sheet music and a book of 3 kg, not a laptop on the edge. Outdoors on a windy day, clip the sheets on.');
    b.size('front', [-R, 0, 0], [R, 0, 0], 'h', 'lower', 0);
    b.size('front', [-R, 0, 0], [-R, 0, TOP], 'v', 'left', 0);
    b.size('side', [0, R, 0], [0, R, pz], 'v', 'right', 0);
    b.infoLine('Foot', `${2 * R} × ${2 * R} mm, corners cut off`);
    b.infoLine('Desk', `${p.width} × 340 mm, height of the middle from 950 to 1350 mm`);
    b.step('Saw the two foot plates as one, cut the corners off at 45° and glue and screw them together from below.');
    b.step('Glue the spacer between the two stiles, flush at the bottom, with two dowels right through. Lay the slide between them while the glue dries: it has to run with a little play.');
    b.step('Drill the two ends of the slot in the slide, saw the slot out and sand it. Drill the bolt hole through both stiles.');
    b.step('Glue the column in the middle of the foot and screw it from below.');
    b.step('Screw the two cheeks to the carrier board from the front, then the carrier board to the back of the desk from behind, and the ledge from behind too.');
    b.step('Oil everything and wax the slide. Fit the two bolts with washers and star knobs.');
  },
};

const knob = (b, pos, explanation) => b.hardware({ id: 'starKnob', pos, n: [1, 0, 0], as: [0, 0, 1], size: [40, 40, 25], label: 'star knob M8', explanation });

/** Foot of two octagonal plates, screwed together from below. */
function foot(b, A, R) {
  const c = R * 0.586, pts = [[-R + c, -R], [R - c, -R], [R, -R + c], [R, R - c], [R - c, R], [-R + c, R], [-R, R - c], [-R, -R + c]];
  for (const [i, name] of ['Lower foot plate', 'Upper foot plate'].entries()) sheetPart(b, { name, kind: 'birchPlywood', thickness: 18, poly: pts.map(([u, v]) => A.p(u, v, 18 * i)), n: [0, 0, 1], as: [1, 0, 0], visible: i ? 'upper' : undefined, remark: `corners cut off at 45°, ${Math.round(c)} mm` });
  for (const u of [-1, 1]) for (const v of [-1, 1]) for (const r of [0.28, 0.62]) A.screw([u * r * R, v * r * R, 0], [0, 0, 1], { through: 18, receive: 18, insertion: 12, type: 'woodScrew', label: 'foot plate–foot plate (from below, + glue)' });
  b.glue(1);
  b.article('rubberFoot', 4, 'under the foot');
}

function column(b, A) {
  const zs = [125, 200];                                  // above the tips of the screws through the foot
  b.begin('Column', 'two stiles with a spacer between them at the bottom');
  for (const s of [-1, 1]) A.block('Stile', '21x69', [s * GAP, -HALF, BASE], [s * (GAP + T), HALF, TOP], { visible: 'front' });
  A.block('Spacer', '21x69', [-GAP, -HALF, BASE], [GAP, HALF, BASE + 200]);
  for (const [i, z] of zs.entries()) b.hole({ pos: A.p(-GAP - T, i ? 15 : -15, z), dir: [1, 0, 0], d: 10, L: 3 * T, label: 'dowel Ø10 right through + glue (stile–spacer), sawn off flush' });
  for (const s of [-1, 1]) b.glueSeamLine(A.p(s * GAP, 0, BASE + 4), A.p(s * GAP, 0, BASE + 196));
  b.glue(1);
  b.article('woodDowel', 2, 'dowels Ø10 through the foot of the column');
  for (const u of [-GAP - T / 2, GAP + T / 2]) for (const v of [-20, 20]) A.screw([u, v, 0], [0, 0, 1], { through: BASE, receive: 300, insertion: 64, type: 'structuralScrew5', label: 'foot–column (from below, + glue)' });
  b.glueSeamLine(A.p(-GAP - T + 3, 0, BASE), A.p(GAP + T - 3, 0, BASE));
  b.glue(1);
  b.end();
}

/** Desk in its own axes: v up along the desk, w towards the reader, the origin on the tilting bolt. */
function desk(p, b, pz) {
  const a = (p.angle * Math.PI) / 180, A = axes(b, { o: [0, 0, pz], v: [0, Math.cos(a), Math.sin(a)], w: [0, -Math.sin(a), Math.cos(a)] });
  const w1 = 60, w2 = w1 + T, w3 = w2 + DESK, v0 = -170, v1 = 170, X = p.width / 2;
  b.begin('Desk', 'plywood with a ledge, on a carrier board with two cheeks');
  for (const s of [-1, 1]) {
    const u0 = s < 0 ? -GAP - T : GAP;
    A.part('Cheek', '21x95', [[u0, -60, -35], [u0, 60, -35], [u0, 60, w1], [u0, -60, w1]], [1, 0, 0], [0, 1, 0], { length: 120, remark: 'round over the rear corners' });
    for (const v of [-38, 38]) A.screw([s * (GAP + T / 2), v, w2], [0, 0, -1], { through: T, receive: 95, insertion: 35, type: 'woodScrew', label: 'carrier board–cheek (from the front, under the desk, + glue)' });
  }
  A.part('Carrier board', '21x118', [[-59, -120, w1], [59, -120, w1], [59, 120, w1], [-59, 120, w1]], [0, 0, 1], [0, 1, 0], {});
  sheetPart(b, { name: 'Desk', kind: 'birchPlywood', thickness: DESK, poly: [[-X, v0], [X, v0], [X, v1], [-X, v1]].map(([u, v]) => A.p(u, v, w2)), n: A.d(0, 0, 1), as: [1, 0, 0], visible: 'front', remark: 'round over the corners' });
  for (const s of [-1, 1]) for (const v of [-105, -72, 72, 105]) A.screw([s * 42, v, w1], [0, 0, 1], { through: T, receive: DESK, insertion: 9, type: 'woodScrew', label: 'carrier board–desk (from behind, + glue)' });
  A.part('Music ledge', '21x43', [[-X, v0, w3], [X, v0, w3], [X, v0, w3 + 43], [-X, v0, w3 + 43]], [0, 1, 0], [1, 0, 0], { visible: 'upper', remark: 'round over the front edge' });
  for (const f of [-0.85, -0.3, 0.3, 0.85]) A.screw([f * X, v0 + T / 2, w2], [0, 0, 1], { through: DESK, receive: 43, insertion: 25, type: 'woodScrew', label: 'desk–music ledge (from behind, + glue)' });
  b.glue(2);
  b.bolt({ pos: A.p(-GAP - T, 0, 0), dir: [1, 0, 0], clamp: 3 * T, d: 8, nut: false, label: 'cheeks–slide (tilts)' });
  knob(b, A.p(GAP + T, 0, 0), 'clamps the cheeks: sets the tilt');
  b.end();
  b.cladding({ name: 'Sheet music', poly: [[-212, v0 + T + 1], [212, v0 + T + 1], [212, v0 + T + 298], [-212, v0 + T + 298]].map(([u, v]) => A.p(u * Math.min(1, (X - 10) / 212), v, w3)), n: A.d(0, 0, 1), as: [1, 0, 0], t: 1, colour: '#f6f4ec', kg: 0 });
}
