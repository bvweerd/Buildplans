// Roadside stall for eggs, potatoes and flowers: an open cabinet on legs with a roof, two or three shelves that slope to the front and a box
// for the money.
import { axes, distribution } from '../../blocks/basis.js';
import { finishParameter, fixMatParameter, number, speciesParameter, WOOD_OUTSIDE_PANEL } from '../../blocks/parameters.js';
import { cabinetBase, cabinetGeometry, cabinetRoof } from '../../blocks/yardCabinet.js';
import { boxShape } from '../../blocks/roundShape.js';

const P = 45, T = 22, SLOPE = (10 * Math.PI) / 180;

export default {
  id: 'farmStand', name: 'Roadside stall', sv: 'Gårdsbod vid vägen', category: 'Kitchen garden', outside: true,
  description: 'Unmanned stall for eggs, vegetables, flowers or jam: sloping shelves under a roof, closed at the back and sides, with a box for the money.',
  parameters: [
    number('width', 'Width', 900, 1500, 1200, { step: 50 }), number('depth', 'Depth', 500, 700, 600),
    { id: 'shelves', label: 'Shelves', group: 'Layout', type: 'number', min: 2, max: 3, step: 1, defaultValue: 2 },
    speciesParameter(WOOD_OUTSIDE_PANEL), fixMatParameter('hotDipGalvanised'), finishParameter('linseedPaint'),
  ],
  groups: (p) => [...WOOD_OUTSIDE_PANEL[p.material].groups, 'batten'],
  fixMat: (p) => p.fixMat,
  build(p, b) {
    const k = { b, p, ...cabinetGeometry({ width: p.width, depth: p.depth, height: 1250, floor: 330 }) }, { X, yv, ya, zT, DECK } = k, A = axes(b);
    // without a door front the walls stop at the front posts
    cabinetBase(k, { sides: [980], rear: [p.shelves === 2 ? 1080 : 980], legs: 80 });
    b.begin('Floor shelf', 'boards from side to side on the floor rails');
    for (const q of distribution(yv, ya, 95, 6, 'equal')) {
      A.block('Floor board', '22x95', [-X + (q.a0 < yv + P + 1 || q.a1 > ya - P - 1 ? P + 1 : 1), q.a0, DECK - T], [X - (q.a0 < yv + P + 1 || q.a1 > ya - P - 1 ? P + 1 : 1), q.a1, DECK], { rip: q.rip, ripCuts: q.rip ? 1 : 0 });
      floorScrews(A, k, q);
    }
    b.end();
    const n = p.shelves, zs = Array.from({ length: n }, (_, i) => DECK + (n === 2 ? [520, 900][i] : [380, 690, 1000][i]));
    for (const z of zs) shelf(k, A, z);
    cashBox(k, A, zs[0]);
    cabinetRoof(k);
    // the wind blows into the open front and tips the stall backwards: the front pegs have the long lever
    b.begin('On the spot', 'four pegs driven in beside the posts');
    for (const s of [-1, 1]) for (const y of [yv + 22, ya - 22]) b.hardware({ id: 'groundPeg', pos: [s * X, y, 40], n: [s, 0, 0], as: [0, 0, 1], size: [70, 30, 5], label: 'ground peg', explanation: 'beside every post, against the wind' });
    b.end();
    b.bending({ name: 'Shelf boards (40 kg of potatoes)', L: 2 * (X - P - 28), t: T, w: 95, n: 4, P: 0.625 * 400, duration: 'medium' });
    b.tilt({ name: 'someone leaning on the front of a shelf, 30 kg', P: 300, armLoad: 40, armWeight: (ya - yv) / 2, advice: 'Make it deeper, or fix it to two pegs in the ground.' });
    b.article('pavingSlab300', 4, 'under the posts, level; shifted inwards, so the pegs go into the ground beside them');
    b.infoLine('Outside dimension (W × D × H)', `${p.width} × ${p.depth} × ${Math.round(zT(ya + T) + 25)} mm`);
    b.infoLine('Shelves', `${n} sloping ones at ${zs.map((z) => Math.round(z)).join(' and ')} mm, and the floor shelf at ${Math.round(DECK)} mm`);
    b.message('info', 'Selling your own eggs, vegetables and flowers at the gate is usually allowed without a permit; jam, bread and honey fall under food rules. Ask the municipality once, and write your name, the date and the price on everything.');
    b.message('info', 'Keep the stall off the road verge: it belongs to the road authority, and a car has to be able to stop safely. Open it to the north or east, so the goods stay out of the sun.');
    b.message('info', 'Empty the money box every day and hang up a code for paying by phone: an empty box is not worth breaking open.');
    b.size('front', [-X - T, 0, 0], [X + T, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X - T, 0, 0], [-X - T, 0, Math.round(zT(yv))], 'v', 'left', 0);
    b.size('front', [X, 0, 0], [X, 0, DECK], 'v', 'right', 0);
    for (const [i, z] of zs.entries()) b.size('front', [X, 0, i ? zs[i - 1] : DECK], [X, 0, z], 'v', 'right', 0);
    b.size('side', [0, yv, 0], [0, ya + T, 0], 'h', 'lower', 0);
    b.step('Cut the posts and the rails; saw the tops of the posts and the sloping side rails at 8°. Make two side frames and join them with the front and rear rails.');
    b.step('Screw the boards on the sides and the back from inside, and lay the floor shelf.');
    b.step('Screw the shelf bearers to the posts, 10° down to the front. Make the shelves with their front lath on a flat floor and screw them on the bearers from below.');
    b.step('Screw the money box to the right-hand front post, from inside the box.');
    b.step('Screw on the roof boards, glue the EPDM and fit the drip edge. Paint the stall in a colour you see from the road.');
    b.step('Stand it on paving slabs, level it and drive the four pegs beside the posts.');
  },
};

/** Screws of a floor board into the side rails of the floor. */
function floorScrews(A, { X, yv, ya, DECK }, q) {
  const corner = q.a0 < yv + P + 1 || q.a1 > ya - P - 1;
  for (const s of [-1, 1]) for (const f of [0.25, 0.75]) {
    const y = q.a0 + f * (q.a1 - q.a0);
    if (!corner) A.screw([s * (X - 22), y, DECK], [0, 0, -1], { through: T, receive: P, insertion: 26, type: 'deckScrew', label: 'floor board–side rail' });
  }
  if (corner) for (const s of [-1, 0, 1]) for (const dx of [-12, 12]) A.screw([s * (X - 110) + dx, q.a0 < yv + P ? yv + 22 : ya - 22, DECK], [0, 0, -1], { through: T, receive: P, insertion: 26, type: 'deckScrew', label: 'floor board–front or rear rail' });
}

/** Shelf on two sloping bearers between the posts, with a lath at the front that holds the boxes. */
function shelf({ b, X, yv, ya }, A, z) {
  const c = Math.cos(SLOPE), s0 = Math.sin(SLOPE), L = (ya - yv - 10) / c, xb = X - P - 28;
  // local axes along the slope: v up to the back, w square to it
  const S = axes(b, { o: [0, yv, z], u: [1, 0, 0], v: [0, c, s0], w: [0, -s0, c] });
  b.begin(`Shelf at ${Math.round(z)} mm`, 'boards on two sloping bearers, screwed on from below, with a lath in front');
  for (const d of [-1, 1]) {
    S.part('Shelf bearer', '28x45', [[d * (X - P), 0, -P], [d * (X - P), L, -P], [d * (X - P), L, 0], [d * (X - P), 0, 0]], [-d, 0, 0], [0, 1, 0], { groups: ['batten'], remark: 'screwed to the posts, 10° down to the front' });
    for (const v of [P / 2, L - P / 2]) for (const dw of [-33, -12]) S.screw([d * xb, v + (dw + 22) / 4, dw], [d, 0, 0], { through: 28, receive: P, insertion: 32, type: 'deckScrew', label: 'shelf bearer–post' });
  }
  for (const q of distribution(P + 6, L - P - 6, 95, 8, 'equal')) {
    S.part('Shelf board', '22x95', [[-X + P + 1, q.a0, 0], [X - P - 1, q.a0, 0], [X - P - 1, q.a1, 0], [-X + P + 1, q.a1, 0]], [0, 0, 1], [1, 0, 0], { rip: q.rip ?? 95, ripCuts: q.rip ? 1 : 0, visible: 'upper', remark: 'round the edges' });
    for (const d of [-1, 1]) for (const f of [0.25, 0.75]) S.screw([d * (X - P - 14), q.a0 + f * (q.a1 - q.a0), -P], [0, 0, 1], { through: P, receive: T, insertion: 15, type: 'deckScrew', label: 'shelf bearer–board (from below)' });
  }
  // front lath on the face of the first board
  const q0 = distribution(P + 6, L - P - 6, 95, 8, 'equal')[0].a0;
  S.part('Front lath', '22x95', [[-X + P + 1, q0, 0], [X - P - 1, q0, 0], [X - P - 1, q0, 70], [-X + P + 1, q0, 70]], [0, -1, 0], [1, 0, 0], { rip: 70, ripCuts: 1, remark: 'round the edges' });
  for (let i = 0; i < 5; i++) S.screw([-X + P + 60 + (i * 2 * (X - P - 60)) / 4, q0 - T, 11], [0, 1, 0], { through: T, receive: 90, insertion: 33, type: 'deckScrew', label: 'front lath–shelf board' });
  b.end();
}

/** Closed box with a slot on the right-hand wall, in front of the eyes. */
function cashBox({ b, X, yv }, A, z) {
  const x1 = X - P - 2, w = 130;
  boxShape(b, 'Money box (bought, steel)', [x1 - w, yv - 4, z + 130], [x1, yv + 90, z + 260], '#8a3b2e');
  b.article('moneyBox', 1, 'steel, with a lock and a slot, screwed to the front post from the inside');
}
