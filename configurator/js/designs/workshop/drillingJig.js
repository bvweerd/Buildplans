// Drilling jigs: a block with steel bushes for dowels in the edge of a board, and a strip for rows of shelf pins.
import { axes } from '../../blocks/basis.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { roundShape } from '../../blocks/roundShape.js';

const T = 21, S = 45, PITCH = 32, STEEL = '#8d9499';

export default {
  id: 'drillingJig', name: 'Drilling jig for dowels and shelf pins', sv: 'Borrmall för träplugg och hyllstift', category: 'Workshop', outside: false,
  description: 'Two helpers with steel bushes: a jig that drills dowel holes square and exactly in the middle of an edge, and a strip for straight rows of holes for shelf pins.',
  parameters: [
    { id: 'what', label: 'What to make', group: 'Layout', type: 'choice', defaultValue: 'both', options: [{ value: 'both', label: 'Both' }, { value: 'dowel', label: 'Dowel jig only' }, { value: 'pins', label: 'Strip for shelf pins only' }] },
    number('thickness', 'Thickness of your boards', 15, 45, 21, { step: 1, isVisible: (p) => p.what !== 'pins', hint: 'the holes come in the middle of this thickness' }),
    { id: 'dowel', label: 'Dowels', group: 'Dimensions', type: 'choice', defaultValue: '8', options: ['6', '8', '10'].map((v) => ({ value: v, label: `Ø${v} mm` })), isVisible: (p) => p.what !== 'pins' },
    number('pins', 'Holes in the strip', 6, 20, 12, { unit: undefined, step: 1, isVisible: (p) => p.what !== 'dowel' }),
    finishParameter('furnitureOil'),
  ],
  groups: () => ['planed', 'structural'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const both = p.what === 'both';
    if (p.what !== 'pins') dowelJig(b, p, both ? -130 : 0);
    if (p.what !== 'dowel') pinStrip(b, p, both ? 90 : 0);
    b.message('info', 'The jig copies every fault. Drill its own holes on a drill press, or have them drilled: square in both directions. Test it on a piece of waste wood first.');
    b.step('Cut the parts exactly square. Glue the boards together with clamps first and put the screws in when nothing can slide any more.');
    b.step('Mark the holes with a sharp knife, drill them on a drill press at the outside diameter of the bushes and press the bushes in flush with a clamp.');
    if (p.what !== 'pins') b.step('Dowels: hold the fence against the good face of both parts and the stop against the same edge. Then it does not matter when the hole is a fraction off the middle.');
    if (p.what !== 'dowel') b.step('Shelf pins: push the stop against the bottom edge of the cabinet side, clamp the strip and drill with a depth stop on the drill.');
    b.step('Round over the edges that you hold and oil the wood.');
  },
};

/** Steel bush flush with the face at pos; visible as a ring with the hole in it. */
function bush(b, A, pos, d) {
  const q = A.p(...pos);
  roundShape(b, 'Steel bush', [q[0], q[1], q[2]], 2, d / 2 + 2.5, 0.5, STEEL);
  roundShape(b, 'Hole in the bush', [q[0], q[1], q[2] + 0.5], 2, d / 2, 0.3, '#1d1a17');
}

function dowelJig(b, p, y) {
  const d = Number(p.dowel), t = p.thickness, A = axes(b, { o: [0, y, 0] }), X = 75, H = 95, zb = H - S;
  b.newUnit();
  b.begin('Dowel jig', 'block with bushes against a fence, and a stop at the end');
  // the fence lies against the face of the board at v = 0, the block lies on its edge
  A.block('Fence', '21x95', [-X, 0, 0], [X, T, H], { remark: 'flat and straight: lies against the good face of the board' });
  A.block('Drilling block', '45x45', [-X, -S, zb], [X, 0, H], { groups: ['structural'], remark: `holes for the bushes ${t / 2} mm from the fence; hardwood lasts longer` });
  A.block('End stop', '21x43', [-X, -43, zb - 40], [-X + T, 0, zb], { remark: 'against the end or the edge of the board' });
  for (const x of [-55, 55]) for (const z of [13, 32]) A.screw([x, T, zb + z], [0, -1, 0], { through: T, receive: S, insertion: 29, type: 'woodScrew', label: 'fence–block (+ glue)' });
  for (const z of [10, 29]) A.screw([-X + T / 2, T, zb - 40 + z], [0, -1, 0], { through: T, receive: 43, insertion: 24, type: 'woodScrew', label: 'fence–stop (+ glue)' });
  for (const i of [-1, 0, 1]) {
    const x = T / 2 + i * PITCH;
    A.hole([x, -t / 2, H], [0, 0, -1], { d: d + 5, L: S, label: `hole Ø${d + 5} for a bush Ø${d}` });
    bush(b, A, [x, -t / 2, H], d);
  }
  b.glue(2);
  b.article('drillBush', 3, `bore Ø${d}, outside Ø${d + 5}, for the dowel jig`);
  b.end();
  b.size('front', [-X, 0, H], [X, 0, H], 'h', 'upper', 0);
  b.size('side', [0, y - S, 0], [0, y + T, 0], 'h', 'lower', 0);
  b.infoLine('Dowel jig', `3 holes Ø${d}, ${PITCH} mm apart, ${t / 2} mm from the fence`);
}

function pinStrip(b, p, y) {
  const L = (p.pins - 1) * PITCH + 110, A = axes(b, { o: [0, y, 0] }), X = L / 2;
  b.newUnit();
  b.begin('Strip for shelf pins', 'strip with a row of holes, and a stop under one end');
  A.block('Strip', '21x69', [-X, -34.5, T], [X, 34.5, 2 * T], { visible: 'upper', remark: `holes ${PITCH} mm apart, 37 mm from the front edge` });
  A.block('End stop', '21x43', [-X, -34.5, 0], [-X + 43, 34.5, T], { remark: 'against the bottom edge of the cabinet side' });
  for (const [u, v] of [[11, -18], [32, 18]]) A.screw([-X + u, v, 0], [0, 0, 1], { through: T, receive: T, insertion: 14, type: 'woodScrew', label: 'stop–strip (from below, + glue)' });
  for (let i = 0; i < p.pins; i++) {
    const x = -X + 75 + i * PITCH;
    A.hole([x, 2.5, 2 * T], [0, 0, -1], { d: 10, L: T, label: 'hole Ø10 for a bush Ø5' });
    bush(b, A, [x, 2.5, 2 * T], 5);
  }
  b.glue(1);
  b.article('drillBush', p.pins, 'bore Ø5, outside Ø10, for the strip');
  b.end();
  b.size('upper', [-X, y - 34.5, 2 * T], [X, y - 34.5, 2 * T], 'h', 'lower', 0);
  b.infoLine('Strip for shelf pins', `${p.pins} holes Ø5, ${PITCH} mm apart, strip ${L} × 69 mm`);
}
