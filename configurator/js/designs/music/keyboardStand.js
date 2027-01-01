// Stand for a keyboard or digital piano: two C-shaped end frames and two boards at the back, so the knees have room in front.
import { axes } from '../../blocks/basis.js';
import { knee } from '../../blocks/brace.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { boxShape } from '../../blocks/roundShape.js';

const TB = 21, FW = 70, LIP = 25;                          // back boards; height of foot and top beam; the back board stands this far above the beam

export default {
  id: 'keyboardStand', name: 'Stand for a keyboard or digital piano', sv: 'Keyboardstativ', category: 'Living room', outside: false,
  description: 'Steady wooden stand for a keyboard or digital piano of 61 to 88 keys, in place of a wobbly folding stand. Free room for the knees, and it unscrews for a move.',
  parameters: [
    number('width', 'Width of the keyboard', 900, 1450, 1320, { hint: '61 keys ± 950, 88 keys ± 1320' }), number('depth', 'Depth of the keyboard', 240, 420, 300),
    number('height', 'Height of the stand', 560, 720, 630, { hint: 'the top of the white keys comes at 710 to 750 mm: take off the height of the keyboard' }),
    { id: 'kg', label: 'Weight of the keyboard', group: 'Use', type: 'number', min: 4, max: 35, step: 1, defaultValue: 12, unit: 'kg' },
    { id: 'keyboard', label: 'Show the keyboard', group: 'Options', type: 'tick', defaultValue: true },
    finishParameter('furnitureOil'),
  ],
  groups: () => ['structural', 'planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const A = axes(b), H = p.height, X = p.width / 2 - 70, Y = p.depth / 2 + 10, yb = Y - TB;      // yb: back of the uprights
    const front = -Y - 90, back = Y + 90;
    for (const s of [-1, 1]) endFrame({ b, A, H, x: s > 0 ? X - 45 : -X, Y, yb, front, back }, s);
    for (const [name, z] of /** @type {[string, number][]} */ ([['Upper back board', H + LIP - 118], ['Lower back board', 180]])) {
      A.block(name, '21x118', [-X, yb, z], [X, Y, z + 118], { remark: 'round over the edges, the best side to the front' });
      for (const s of [-1, 1]) for (const du of [12, 33]) for (const dz of [12, 60]) A.screw([s * (X - du), Y, z + dz], [0, -1, 0], { through: TB, receive: 120, insertion: 35, type: 'woodScrew', label: 'back board–upright (from behind, no glue)' });
    }
    b.article('rubberFoot', 4, 'on the top beams, under the keyboard');
    b.article('feltPads', 1, 'under the feet');
    if (p.keyboard) keyboard(p, b, yb);
    const arm = Y - 60 - 131;
    b.bending({ name: 'Top beam (two hands leaning on the keys)', L: Math.max(arm + 40, 100), t: FW, w: 45, n: 2, P: 300, kind: 'cantilever' });
    b.tilt({ name: 'push of 4 kg against the front of the keyboard', P: 40, armLoad: H + 60, armWeight: back - 20, extraKg: p.kg, advice: 'A lower stand, or the stand against a wall.' });
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
    b.size('side', [0, front, 0], [0, back, 0], 'h', 'lower', 0);
    b.infoLine('Outside dimension (W × D × H)', `${2 * X} × ${Math.round(back - front)} × ${H + LIP} mm`);
    b.infoLine('Room for the knees', `${H} mm high under the keyboard, ${2 * X - 90} mm wide between the end frames`);
    if (H < 600) b.message('warning', `Room for the knees: ${H} mm under the keyboard, 600 mm is comfortable. Make the stand higher.`);
    b.message('info', 'The keyboard lies loose on rubber against the back board. Hang the sustain pedal cable and the adapter over the lower board, so nobody trips and pulls the keyboard down.');
    b.step('Cut the feet, uprights and top beams. Saw the knee braces at 45° on both ends. Round over every edge and sand.');
    b.step('Make two end frames: glue and screw the foot from below and the top beam from above on the upright, both flush at the side. Check with a square and set the knee brace in the corner.');
    b.step('Oil or paint the parts.');
    b.step('Stand the end frames up and screw both back boards to the uprights from behind, without glue. Check the diagonals first.');
    b.step('Stick the rubber on the top beams and lay the keyboard on, against the upper back board.');
  },
};

/** Foot, upright and top beam in one plane; a brace under the top beam. */
function endFrame({ b, A, H, x, yb, front, back, Y }, s) {
  const y0 = yb - 120;
  b.begin('End frame', 'foot, upright and top beam in one plane, screwed and glued, with a knee brace');
  A.block('Foot', '45x70', [x, front, 0], [x + 45, back, FW], { visible: 'upper', chamfer: { direction: [0, 0, 1], size: 25 }, remark: 'bevel or round both ends' });
  A.block('Upright', '45x120', [x, y0, FW], [x + 45, yb, H - FW], {});
  A.block('Top beam', '45x70', [x, -Y + 15, H - FW], [x + 45, yb, H], { remark: 'bevel the front end a little' });
  for (const v of [y0 + 30, yb - 30]) {
    A.screw([x + 22.5, v, 0], [0, 0, 1], { through: FW, receive: 300, insertion: 70, type: 'structuralScrew6', label: 'foot–upright (from below, + glue)' });
    A.screw([x + 22.5, v, H], [0, 0, -1], { through: FW, receive: 300, insertion: 70, type: 'structuralScrew6', label: 'top beam–upright (from above, under the keyboard, + glue)' });
  }
  for (const z of [FW, H - FW]) b.glueSeamLine(A.p(x + 22.5, y0 + 4, z), A.p(x + 22.5, yb - 4, z));
  b.glue(2);
  const end = { insertion: 30, type: 'structuralScrew5' };
  knee(b, { size: '45x45', corner: A.p(x, y0, H - FW), post: [0, 0, -1], beam: [0, -1, 0], r: 130, n: [1, 0, 0], fastening: { a: 32, k: 32, post: { ...end, receive: 120, label: 'knee brace–upright (from below, sunk)' }, beam: { ...end, receive: FW, label: 'knee brace–top beam (from below, sunk)' } } });
  b.end();
}

function keyboard(p, b, yb) {
  const w = p.width / 2, y1 = yb - 2, y0 = y1 - p.depth, z = p.height + 4, key = 23.5, n = Math.floor((p.width - 90) / key), x0 = (-n * key) / 2;
  boxShape(b, 'Keyboard (yours)', [-w, y0, z], [w, y1, z + 70], '#2b2d31');
  boxShape(b, 'White keys', [x0, y0 + 12, z + 70], [-x0, y0 + 160, z + 85], '#f3f1ea');
  for (let i = 0; i < n; i++) if (![2, 6].includes(i % 7)) boxShape(b, 'Black key', [x0 + (i + 1) * key - 6, y0 + 65, z + 85], [x0 + (i + 1) * key + 6, y0 + 160, z + 95], '#16171a');
}
