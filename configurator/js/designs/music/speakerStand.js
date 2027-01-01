// Pair of speaker stands: a hollow column of four boards on a wide plywood foot. Dry sand in the column makes the stand heavy and
// keeps it from ringing along.
import { axes } from '../../blocks/basis.js';
import { dowelJoint } from '../../blocks/dowel.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { boxShape, roundShape } from '../../blocks/roundShape.js';
import { sheetPart } from '../../blocks/sheetPart.js';

const T = 21, PT = 18, X = 59, Y = 68.5;                  // boards; plates; half of the column (118 wide, 137 deep)

export default {
  id: 'speakerStand', name: 'Speaker stands (pair)', sv: 'Högtalarstativ (par)', category: 'Living room', outside: false,
  description: 'Two stands that bring bookshelf speakers to ear height: a hollow column filled with dry sand on a wide foot, so they stand firm and do not ring along.',
  parameters: [
    number('height', 'Height of the stand', 400, 800, 600, { hint: 'the tweeter at ear height: sitting on a sofa that is 950 to 1050 mm' }),
    number('plateW', 'Width of the top plate', 160, 300, 200, { hint: 'the width of the speaker' }), number('plateD', 'Depth of the top plate', 180, 350, 260),
    { id: 'kg', label: 'Weight of one speaker', group: 'Use', type: 'number', min: 3, max: 15, step: 1, defaultValue: 7, unit: 'kg' },
    finishParameter('furnitureOil'),
  ],
  groups: () => ['planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const H = p.height, foot = [Math.max(300, p.plateW + 100, 0.56 * H), Math.max(p.plateD + 60, 0.55 * H)].map((x) => Math.ceil(x / 10) * 10);
    const sand = ((2 * X - 2 * T) * (2 * Y - 2 * T) * (H - 2 * PT - 30) * 1.6) / 1e6;
    for (const [i, s] of [-1, 1].entries()) {
      if (i) b.newUnit();
      stand(p, b, axes(b, { o: [s * (foot[0] / 2 + 150), 0, 0] }), foot, s);
    }
    b.tilt({ name: 'bump of 2 kg against the top of a speaker (both stands together)', P: 40, armLoad: H + 300, armWeight: foot[0] / 2, extraKg: 2 * (sand + p.kg), advice: 'Lower stands, or a lighter speaker.' });
    b.article('filterSand', Math.ceil((2 * sand) / 20), 'dry, in the two columns');
    b.article('feltPads', 1, 'under the feet and under the speakers');
    b.message('info', `Fill each column with ± ${Math.round(sand)} kg of dry sand before the top plate goes on. Dry it in the oven first and run a bead of glue along the seams inside: fine sand finds every gap.`);
    b.message('info', 'Stick the speaker to the plate with four lumps of poster putty. With small children or a dog in the house, tie the speaker to the wall as well.');
    b.size('front', [-foot[0] / 2 - 150 - foot[0] / 2, 0, 0], [-150, 0, 0], 'h', 'lower', 0);
    b.size('front', [-foot[0] - 150, 0, 0], [-foot[0] - 150, 0, H], 'v', 'left', 0);
    b.size('side', [0, -foot[1] / 2, 0], [0, foot[1] / 2, 0], 'h', 'lower', 0);
    b.infoLine('Outside dimension of one stand (W × D × H)', `${foot[0]} × ${foot[1]} × ${H} mm`);
    b.infoLine('Top plate', `${p.plateW} × ${p.plateD} mm`);
    b.step('Cut the boards of the columns exactly to the same length, and the plates. Round over the edges of the plates and sand everything.');
    b.step('Glue each column: the two side boards between the front and the back board, with dowels so nothing slides in the clamps. Check that it is square.');
    b.step('Mark the column on the foot plate. Glue it on and screw it from below, with sunk heads.');
    b.step('Run glue along the seams inside and let it dry. Fill the column with dry sand up to 30 mm under the top and shake it down.');
    b.step('Glue the top plate on with dowels. Stick felt under the foot.');
  },
};

function stand(p, b, A, foot, s) {
  const H = p.height, z0 = PT, z1 = H - PT;
  const plate = (name, w, d, z, remark) => sheetPart(b, { name, kind: 'birchPlywood', thickness: PT, poly: [[-w, -d], [w, -d], [w, d], [-w, d]].map(([u, v]) => A.p(u / 2, v / 2, z)), n: [0, 0, 1], as: [0, 1, 0], remark, visible: 'upper' });
  b.begin('Speaker stand', 'four boards glued to a column, then the foot plate from below, and the top plate after the sand', { perKind: true });
  for (const d of [-1, 1]) {
    A.block(d < 0 ? 'Front board' : 'Back board', '21x118', [-X, d * Y, z0], [X, d * (Y - T), z1], { visible: 'front' });
    A.block('Side board', '21x95', [d * X, -Y + T, z0], [d * (X - T), Y - T, z1], { visible: 'front' });
  }
  plate('Foot plate', foot[0], foot[1], 0, 'round over the edges and corners');
  const n = Math.max(3, Math.round((z1 - z0) / 180)), zs = Array.from({ length: n }, (_, i) => z0 + 70 + (i * (z1 - z0 - 140)) / (n - 1));
  for (const d of [-1, 1]) for (const e of [-1, 1]) {
    const u = e * (X - T / 2), v = d * (Y - T);
    dowelJoint(b, { at: zs.map((z) => A.p(u, v, z)), dir: [0, d, 0], L: 40, into: 14, seam: [A.p(u, v, z0 + 3), A.p(u, v, z1 - 3)], label: 'side board–front and back board' });
  }
  for (const d of [-1, 1]) {
    for (const u of [-34, 34]) A.screw([u, d * (Y - T / 2), 0], [0, 0, 1], { through: PT, receive: 300, insertion: 42, type: 'woodScrew', label: 'foot plate–column (from below, + glue)' });
    dowelJoint(b, { at: [-34, 34].map((u) => A.p(u, d * (Y - T / 2), z1)), dir: [0, 0, 1], L: 40, into: 11, seam: [A.p(-X + 4, d * (Y - T / 2), z1), A.p(X - 4, d * (Y - T / 2), z1)], label: 'column–top plate' });
  }
  b.glueSeamLine(A.p(-X + 4, -Y + T / 2, z0), A.p(X - 4, -Y + T / 2, z0));
  b.glue(1);
  plate('Top plate', p.plateW, p.plateD, z1, 'round over the edges and corners');
  b.end();
  const w = Math.min(p.plateW, 200) / 2 - 2, d = p.plateD / 2 - 5, [x] = A.p(0, 0, 0);
  boxShape(b, 'Speaker (yours)', [x - w, -d, H + 2], [x + w, d, H + 322], '#3c3f43');
  roundShape(b, 'Woofer', [x, -d - 3, H + 105], 1, w * 0.72, 3, '#1d1f22');
  roundShape(b, 'Tweeter', [x, -d - 3, H + 245], 1, 24, 3, '#1d1f22');
}
