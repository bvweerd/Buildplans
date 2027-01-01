// Cornhole: two sloping boards with a hole, on a frame with legs that fold in. Sizes of the American Cornhole Association: board 610 × 1220 mm,
// hole Ø152 mm with its centre 229 mm below the top edge, top edge 305 mm above the ground.
import { axes } from '../../blocks/basis.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { sheetPart } from '../../blocks/sheetPart.js';

const W = 610, L = 1220, TP = 18, RT = 28, RW = 70, HOLE = 152, HIGH = 305;

export default {
  id: 'cornhole', name: 'Cornhole set', sv: 'Cornhole-spel', category: 'Play', outside: true,
  description: 'Two sloping boards with a hole for the bean bag game cornhole, in the official size, with folding legs so they store flat.',
  parameters: [
    { id: 'boards', label: 'Boards', group: 'Layout', type: 'choice', defaultValue: '2', options: [{ value: '2', label: 'two (a game for two teams)' }, { value: '1', label: 'one (to practise)' }] },
    number('distance', 'Distance between the front edges', 5000, 8230, 8230, { step: 10, hint: 'official: 8.23 m (27 feet); children: 5 to 6 m' }),
    finishParameter('lacquer'),
  ],
  groups: () => ['batten', 'structural'],
  fixMat: () => 'stainless_a2',
  build(p, b) {
    const n = Number(p.boards), xs = n === 2 ? [-W / 2 - 200, W / 2 + 200] : [0];
    for (const x of xs) { if (x > 0) b.newUnit(); board(b, x); }
    const [x] = xs;
    b.bending({ name: 'Plywood (someone kneels on the board, 80 kg)', L: W - 2 * RT, t: TP, w: 400, P: 800 });
    b.infoLine('Board', `${W} × ${L} mm, hole Ø${HOLE}, top edge ${HIGH} mm above the ground`);
    b.infoLine('In the field', n === 2 ? `the boards face each other, ${(p.distance / 1000).toFixed(2)} m between the front edges; drawn side by side here` : `stand ${(p.distance / 1000).toFixed(2)} m in front of it`);
    b.message('info', 'Two teams throw four bags each: 1 point on the board, 3 points through the hole, and the points of the teams cancel each other out. First to 21 wins.');
    b.message('info', 'Bags: 15 × 15 cm of strong cotton with 400 to 450 g of maize or plastic granules. Maize attracts mice: hang the bags up.');
    b.size('front', [x - W / 2, 0, 0], [x + W / 2, 0, 0], 'h', 'lower', 0);
    b.size('side', [0, -L / 2, 0], [0, L / 2, 0], 'h', 'lower', 0);
    b.size('side', [0, L / 2, 0], [0, L / 2, HIGH], 'v', 'right', 0);
    b.step('Have the plywood sawn to size. Mark the centre of the hole 229 mm below the top edge, in the middle, and saw Ø152 with a jigsaw or hole saw; sand the edge round so a bag slides in.');
    b.step('Screw the frame together and check the diagonals. Glue the plywood on and screw it from above with sunk screws; fill the holes.');
    b.step('Saw the legs at 10.5° at the foot and round their tops, so they turn under the plywood. Bolt them inside the frame with a washer between and a wing nut inside, and screw the cross bar between them.');
    b.step('Open the legs against the top rail, tighten the wing nuts and check that the top edge is 305 mm high.');
    b.step('Sand with grit 180 and lacquer three times, as smooth as you can: the bags have to slide. Paint your own pattern before the last coat.');
  },
};

/** One board in sloping axes: v from the front edge up the slope, w square to the board, w = 0 at the underside of the frame. */
function board(b, x) {
  const frame = RW + TP, a = Math.asin((HIGH - frame) / L), c = Math.cos(a), s = Math.sin(a);
  const A = axes(b, { o: [x, -L / 2, 0], u: [1, 0, 0], v: [0, c, s], w: [0, -s, c] }), X = W / 2;
  b.begin('Board', 'frame on edge with plywood glued and screwed on top');
  for (const d of [-1, 1]) A.part('Side rail', '28x70', [[d * X, 0, 0], [d * X, L, 0], [d * X, L, RW], [d * X, 0, RW]], [-d, 0, 0], [0, 1, 0], { groups: ['batten'] });
  const sheetXi = X - RT;
  for (const [name, v] of /** @type {[string, number][]} */ ([['Front rail', 0], ['Top rail', L - RT]])) {
    A.part(name, '28x70', [[-sheetXi, v, 0], [sheetXi, v, 0], [sheetXi, v, RW], [-sheetXi, v, RW]], [0, 1, 0], [1, 0, 0], { groups: ['batten'], visible: 'front' });
    for (const d of [-1, 1]) for (const w of [18, 52]) A.screw([d * X, v + RT / 2, w], [-d, 0, 0], { through: RT, receive: 300, insertion: 42, type: 'structuralScrew5', label: 'side rail–cross rail' });
  }
  sheetPart(b, { name: 'Playing surface', kind: 'birchPlywood', thickness: TP, poly: [A.p(-X, 0, RW), A.p(X, 0, RW), A.p(X, L, RW), A.p(-X, L, RW)], n: A.d(0, 0, 1), as: A.d(0, 1, 0), visible: 'upper', remark: 'hole Ø152, centre 229 mm below the top edge' });
  for (const d of [-1, 1]) for (let i = 0; i < 6; i++) A.screw([d * (X - RT / 2), 60 + (i * (L - 120)) / 5, RW + TP], [0, 0, -1], { through: TP, receive: RW, insertion: 25, type: 'woodScrew', label: 'plywood–frame (sunk, + glue)' });
  for (const v of [RT / 2, L - RT / 2]) for (const u of [-150, 0, 150]) A.screw([u, v, RW + TP], [0, 0, -1], { through: TP, receive: RW, insertion: 25, type: 'woodScrew', label: 'plywood–frame (sunk, + glue)' });
  b.glue(3);
  A.hole([0, L - 229, RW + TP], [0, 0, -1], { d: HOLE, L: TP, label: 'hole Ø152' });
  b.end();
  legs(b, A, { X: sheetXi, a });
}

/** Two legs that turn on a bolt in the side rails, with a cross bar; open they lean against the top rail. */
function legs(b, A, { X, a }) {
  const t = 45, v1 = L - RT - 1, v0 = v1 - 70, g = (v) => -v * Math.tan(a), x1 = X - 2;
  b.begin('Legs', 'two legs with a cross bar; they fold in between the rails');
  for (const d of [-1, 1]) {
    A.part('Leg', '45x70', [[d * x1, v0, g(v0)], [d * x1, v1, g(v1)], [d * x1, v1, RW - 8], [d * x1, v0, RW - 8]], [-d, 0, 0], [0, 0, 1], { groups: ['structural'], angleA: +((a * 180) / Math.PI).toFixed(1), remark: 'foot sawn along the ground; round the top corner so it turns' });
    A.b.bolt({ pos: A.p(d * (X + RT), v0 + 35, 28), dir: A.d(-d, 0, 0), clamp: RT + 2 + t, d: 8, label: 'side rail–leg (pivot, with a washer between)', nut: false });
    b.hardware({ id: 'wingNut8', pos: A.p(d * (x1 - t), v0 + 35, 28), n: A.d(-d, 0, 0), as: A.d(0, 1, 0), size: [30, 12, 12], label: 'wing nut M8' });
  }
  const z = -75, xb = x1 - t;
  A.part('Cross bar', '28x70', [[-xb, v0 + 20, z - 70], [xb, v0 + 20, z - 70], [xb, v0 + 20, z], [-xb, v0 + 20, z]], [0, 1, 0], [1, 0, 0], { groups: ['batten'] });
  for (const d of [-1, 1]) for (const w of [-18, -52]) A.screw([d * x1, v0 + 34, z + w], [-d, 0, 0], { through: t, receive: 300, insertion: 45, type: 'structuralScrew5', label: 'leg–cross bar' });
  b.end();
}
