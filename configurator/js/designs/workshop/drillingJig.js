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
    if (p.what !== 'pins') b.step('Dowels, board beside board: hold the fence against the good face of both boards and push the stop against the same end of the panel. For the second board move the stop to the other end of the jig, because that edge is the mirror image.');
    if (p.what !== 'pins') b.step('Dowels, corner joint: drill the end of one part, put the dowel centres in the holes and press it against the other part. Drill at the marks with a depth stop.');
    if (p.what !== 'dowel') b.step('Shelf pins: push the stop against the bottom edge of the cabinet side, lay the strip flush with the front or the rear edge, clamp it and drill with a depth stop on the drill.');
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
  const t = p.thickness, want = Number(p.dowel), d = Math.min(want, [10, 8, 6].find((v) => v <= 0.45 * t) ?? 6), A = axes(b, { o: [0, y, 0] }), X = 100, xs = X - 34, H = 95, zb = H - S;
  if (d < want) b.adjusted(`Dowels Ø${want} → Ø${d}: in a board of ${t} mm a thicker dowel leaves too little wood beside the hole.`);
  b.newUnit();
  b.begin('Dowel jig', 'block with bushes against a fence, and a stop that fits at both ends');
  // the fence lies against the face of the board at v = 0, the block lies on its edge
  A.block('Fence', '21x95', [-X, 0, 0], [X, T, H], { remark: 'flat and straight: lies against the good face of the board' });
  A.block('Drilling block', '45x45', [-X, -S, zb], [X, 0, H], { groups: ['structural'], remark: `holes for the bushes ${t / 2} mm from the fence; hardwood lasts longer` });
  A.block('End stop', '21x43', [-xs - T / 2, -43, zb - 40], [-xs + T / 2, 0, zb], { remark: 'against the end of the board; moves to the other end for the second part' });
  for (const x of [-75, 75]) for (const z of [13, 32]) A.screw([x, T, zb + z], [0, -1, 0], { through: T, receive: S, insertion: 29, type: 'woodScrew', label: 'fence–block (+ glue)' });
  // the holes lie the same distance from both ends: the second part is the mirror image of the first
  b.bolt({ pos: A.p(-xs, T, zb - 20), dir: [0, -1, 0], clamp: T + 43, d: 8, nut: 'nutWing', label: 'fence–stop (wing nut, at either end)' });
  A.hole([xs, T, zb - 20], [0, -1, 0], { d: 9, L: T, label: 'hole Ø9 for the stop at the other end' });
  b.article('dowelCentre', 3, `for dowels Ø${d}: for a corner joint, to mark the holes in the face of the other part`);
  for (const i of [-1, 0, 1]) {
    const x = i * PITCH;
    A.hole([x, -t / 2, H], [0, 0, -1], { d: d + 5, L: S, label: `hole Ø${d + 5} for a bush Ø${d}` });
    bush(b, A, [x, -t / 2, H], d);
  }
  b.glue(1);
  b.article('drillBush', 3, `bore Ø${d}, outside Ø${d + 5}, for the dowel jig`);
  b.end();
  b.size('front', [-X, 0, H], [X, 0, H], 'h', 'upper', 0);
  b.size('side', [0, y - S, 0], [0, y + T, 0], 'h', 'lower', 0);
  b.infoLine('Dowel jig', `3 holes Ø${d}, ${PITCH} mm apart, ${t / 2} mm from the fence`);
}

function pinStrip(b, p, y) {
  const w = 74, v0 = w / 2, L = (p.pins - 1) * PITCH + 110, A = axes(b, { o: [0, y, 0] }), X = L / 2;
  b.newUnit();
  b.begin('Strip for shelf pins', 'strip with a row of holes, and a stop under one end');
  A.block('Strip', '21x95', [-X, -v0, T], [X, v0, 2 * T], { rip: w, visible: 'upper', remark: `holes ${PITCH} mm apart, exactly in the middle: 37 mm from both edges, so it fits left and right` });
  A.block('End stop', '21x43', [-X, -v0, 0], [-X + 43, v0, T], { remark: 'against the bottom edge of the cabinet side' });
  for (const [u, v] of [[11, -18], [32, 18]]) A.screw([-X + u, v, 0], [0, 0, 1], { through: T, receive: T, insertion: 14, type: 'woodScrew', label: 'stop–strip (from below, + glue)' });
  for (let i = 0; i < p.pins; i++) {
    const x = -X + 75 + i * PITCH;
    A.hole([x, 0, 2 * T], [0, 0, -1], { d: 10, L: T, label: 'hole Ø10 for a bush Ø5' });
    bush(b, A, [x, 0, 2 * T], 5);
  }
  b.glue(1);
  b.article('drillBush', p.pins, 'bore Ø5, outside Ø10, for the strip');
  b.end();
  b.size('upper', [-X, y - v0, 2 * T], [X, y - v0, 2 * T], 'h', 'lower', 0);
  b.infoLine('Strip for shelf pins', `${p.pins} holes Ø5, ${PITCH} mm apart, strip ${L} × ${w} mm`);
}
