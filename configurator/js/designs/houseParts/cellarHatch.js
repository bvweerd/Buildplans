// Hatch in a timber floor over a cellar or crawl-space stair: a ring in an opening that is already framed, and a leaf of the same
// floorboards on ledges that lies flush and can be walked on. Load: 2.0 kN/m² or 2.0 kN on one spot (EN 1991-1-1, category A).
// Not for a well or a pit with water.
import { orderHouseFixings } from './fixings.js';
import { axes } from '../../blocks/basis.js';
import { distributeBoards } from '../../blocks/distribute.js';
import { hinge } from '../../blocks/lid.js';
import { finishParameter, number } from '../../blocks/parameters.js';

const S = 45, T = 25, LH = 95, GAP = 3, BEAR = 45, RING = 170, BW = 137;

export default {
  id: 'cellarHatch', name: 'Floor hatch over a cellar stair', sv: 'Källarlucka i trägolv', category: 'Stairs, walls & floors', outside: false,
  description: 'Hatch that lies flush in a timber floor and carries people: floorboards on ledges in a sturdy ring, with a flush lifting ring, strong hinges and two locking stays that hold it open.',
  parameters: [
    number('width', 'Width of the opening (hinge side)', 600, 1200, 900, { hint: 'clear, inside the ring; a ladder needs 600, a steep stair 700–900' }),
    number('depth', 'Length of the opening', 600, 1000, 800, { hint: 'clear, from the hinges to the front' }),
    { id: 'insulation', label: 'Below the hatch', group: 'Version', type: 'choice', defaultValue: 'cold', options: [{ value: 'cold', label: 'cold cellar or crawl space: insulated, with a draught strip' }, { value: 'heated', label: 'heated cellar: not insulated' }] },
    finishParameter('lacquer'),
  ],
  groups: () => ['structural', 'planed', 'tongueGroove', 'batten'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const X = p.width / 2, Y = p.depth / 2, A = axes(b), cold = p.insulation === 'cold', zl = -T - LH, c = { p, b, A, X, Y, cold, zl };
    ring(c); leaf(c); fittings(c); orderHouseFixings(b); summary(c);
  },
};

/** Ring of 45 × 170 on edge, flush with the floor, with a bearer on the front and rear and a closing lath on the sides. */
function ring({ b, A, X, Y, zl }) {
  b.begin('Ring', 'frame in the opening of the floor, with bearers for the leaf');
  for (const s of [-1, 1]) A.block('Ring side', '45x170', [s * X, -Y - S, -RING], [s * (X + S), Y + S, 0], { visible: 'upper', remark: 'round over the upper edges (r 3)' });
  for (const s of [-1, 1]) {
    A.block('Ring end', '45x170', [-X, s * Y, -RING], [X, s * (Y + S), 0], { visible: 'upper', remark: 'round over the upper edges (r 3)' });
    for (const e of [-1, 1]) for (const z of [-35, -85, -135]) b.screw({ pos: A.p(e * (X + S), s * (Y + S / 2), z), dir: [-e, 0, 0], through: S, receive: 500, insertion: 75, type: 'structuralScrew6', label: 'ring side–ring end' });
    // bearer under the ends of the ledges
    A.block('Bearer', '45x45', [-X, s * (Y - BEAR), zl - S], [X, s * Y, zl], { remark: 'carries the leaf: glue and screw' });
    const n = Math.ceil((2 * X - 80) / 150) + 1;
    for (let i = 0; i < n; i++) b.screw({ pos: A.p(-X + 40 + (i * (2 * X - 80)) / (n - 1), s * (Y - BEAR), zl - 22), dir: [0, s, 0], through: BEAR, receive: S, insertion: 40, type: 'structuralScrew5', label: 'bearer–ring (+ glue)' });
    b.glue(2);
  }
  for (const s of [-1, 1]) {
    A.block('Side lath', '28x45', [s * (X - 28), -Y + BEAR, -T - 45], [s * X, Y - BEAR, -T], { groups: ['batten'], remark: 'closes the gap and carries the ends of the boards' });
    for (let i = 0, n = Math.max(2, Math.ceil((2 * Y - 160) / 250) + 1); i < n; i++) b.screw({ pos: A.p(s * (X - 28), -Y + 80 + (i * (2 * Y - 160)) / (n - 1), -T - 23), dir: [s, 0, 0], through: 28, receive: S, insertion: 35, type: 'structuralScrew5', label: 'side lath–ring' });
  }
  // into the trimmers and joists that are there already
  const m = Math.max(2, Math.ceil((2 * Y - 100) / 300) + 1), w = Math.max(2, Math.ceil((2 * X - 100) / 300) + 1);
  for (const s of [-1, 1]) {
    for (let i = 0; i < m; i++) for (const z of [-60, -110]) b.hole({ pos: A.p(s * X, -Y + 62 + (i * (2 * Y - 124)) / (m - 1), z === -60 ? -T - 55 : -140), dir: [s, 0, 0], d: 6, L: S, label: 'structural screw 6 × 120 into the joist or trimmer of the floor' });
    for (let i = 0; i < w; i++) b.hole({ pos: A.p(-X + 60 + (i * (2 * X - 120)) / (w - 1), s * Y, -T - 40), dir: [0, s, 0], d: 6, L: S, label: 'structural screw 6 × 120 into the joist or trimmer of the floor' });
  }
  b.end();
}

function leaf({ b, A, X, Y, cold, zl }) {
  b.begin('Hatch leaf', 'floorboards on ledges, all screws from below');
  const x0 = -X + GAP, x1 = X - GAP, y0 = -Y + GAP, y1 = Y - GAP, rows = distributeBoards(y0, y1, BW, 0, 60);
  // ledges clear of the side laths, close enough for a heavy foot on one board
  const a = -X + 28 + 6, e = X - 28 - 6 - S, n = Math.max(1, Math.ceil((e - a) / 300)), xs = Array.from({ length: n + 1 }, (_, i) => a + (i * (e - a)) / n);
  for (const x of xs) A.block('Ledge', '45x95', [x, y0 + 15, zl], [x + S, y1 - 1, -T], { remark: 'on edge; both ends rest on the bearers, the front end 18 mm clear of the ring so the leaf can turn' });
  for (const [i, r] of rows.entries()) {
    A.block('Hatch board', '25x137', [x0, r.a0, -T], [x1, r.a1, 0], { groups: ['tongueGroove'], rip: r.rip, ripCuts: r.rip ? 1 : 0, visible: 'upper', remark: i === 0 || i === rows.length - 1 ? 'plane the tongue or groove off the outer edge; bevel that edge 3° inwards' : 'same boards as the floor, in the same direction' });
    // slotted cleats would be hidden too; here short screws at a slant through the side of the ledge
    for (const [j, x] of xs.entries()) for (const d of [-1, 1]) {
      const q = Math.min(Math.max((r.a0 + r.a1) / 2 + d * ((r.a1 - r.a0) / 2 - 28), y0 + 20), y1 - 20), s = j === n ? -1 : 1;
      b.screw({ pos: A.p(x + (s > 0 ? 0 : S) + s * 14, q, -T - 24), dir: [0, 0, 1], through: 24, receive: T, insertion: 18, type: 'woodScrew', label: 'ledge–hatch board (from below, in a hole Ø12, + glue on the middle of the board)' });
    }
  }
  const sum = (2 * X * 2 * Y * T + xs.length * S * LH * 2 * Y) / 1e9 * 480;
  if (cold) {
    let m2 = 0;
    for (let i = 0; i < n; i++) {
      const u0 = xs[i] + S, u1 = xs[i + 1];
      b.cladding({ name: 'Insulation PIR 45', poly: [[u0, y0 + 50], [u1, y0 + 50], [u1, y1 - 50], [u0, y1 - 50]].map(([x, y]) => A.p(x, y, -T - 45)), n: [0, 0, 1], as: [1, 0, 0], t: 45, colour: '#e9e3b8', kg: ((u1 - u0) * (2 * Y - 100) * 45 * 3e-8) });
      m2 += ((u1 - u0) * (2 * Y - 100)) / 1e6;
    }
    b.article('pir45', Math.ceil(m2 * 10) / 10, 'between the ledges, against the boards');
    b.article('sealStrip', Math.ceil((4 * (X + Y)) / 6000), 'draught strip on the bearers and side laths');
  }
  b.end();
  const L = 2 * Y - BEAR, sp = xs[1] - xs[0];
  b.bending({ name: 'Hatch board (200 kg on one spot, shared by two boards)', L: sp, t: T, w: BW, n: 2, P: 2000 });
  b.bending({ name: 'Ledge (200 kg on one spot)', L, t: LH, w: S, P: 2000, consequence: 'high' });
  b.infoLine('Weight of the leaf', `± ${Math.round(sum)} kg, ± ${Math.round(sum / 2)} kg in the hand when you lift it`);
  b.infoLine('Load', '200 kg/m² and 200 kg on one spot, as a floor in a house; no wardrobe or piano on it');
}

function fittings({ b, X, Y }) {
  const at = X > 450 ? [-X + 130, 0, X - 130] : [-X + 130, X - 130];
  for (const x of at) hinge(b, { pos: [x, Y - 18 - GAP, 0], n: [0, 0, 1], as: [1, 0, 0], hingeAxis: [1, 0, 0], pin: [x, Y - GAP / 2, 0], explanation: 'let in flush, over the rear joint: one leaf in the hatch, the other in the ring; screws 4.5 × 40' });
  b.hardware({ id: 'liftRing', pos: [0, -Y + 75, 0], n: [0, 0, 1], as: [1, 0, 0], size: [90, 65, 3], colour: '#8f8f8f', label: 'flush lifting ring (handle)', explanation: 'let in flush near the front, bolted through the board' });
  for (const s of [-1, 1]) b.hardware({ id: 'hatchStay', pos: [s * (X - 28), 0, -T - 24], n: [-s, 0, 0], as: [0, 1, 0], size: [260, 18, 5], label: 'locking stay', explanation: 'one on each side, between the ring and the outer ledge: locks by itself when the hatch stands open at 95–100°' });
}

function summary({ b, X, Y, cold }) {
  // the floor around it, only to show how the hatch lies
  const g = 260, z = -T, plate = (q) => b.cladding({ name: 'Floor that is already there (for orientation)', poly: q.map(([x, y]) => [x, y, z]), n: [0, 0, 1], as: [1, 0, 0], t: T, colour: '#cfcfcf', kg: 0 });
  const x = X + S, y = Y + S;
  plate([[-x - g, -y - g], [x + g, -y - g], [x + g, -y], [-x - g, -y]]); plate([[-x - g, y], [x + g, y], [x + g, y + g], [-x - g, y + g]]);
  plate([[-x - g, -y], [-x, -y], [-x, y], [-x - g, y]]); plate([[x, -y], [x + g, -y], [x + g, y], [x, y]]);
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'upper', 0);
  b.size('front', [-x, 0, -RING], [x, 0, -RING], 'h', 'lower', 0);
  b.size('front', [x, 0, -RING], [x, 0, 0], 'v', 'right', 0);
  b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'upper', 0);
  b.infoLine('Hole in the floor', `${2 * x} × ${2 * y} mm between the joists and trimmers`);
  b.infoLine('Clear opening', `${2 * X} × ${2 * (Y - BEAR)} mm between the bearers`);
  b.message('info', 'Danger: an open hatch is a hole people fall into. Put a barrier on the open sides or have somebody stand by, never leave it open, and keep children and guests away from it. Do not put it in a passage or behind a door.');
  b.message('info', 'The opening has to be framed already: a trimmer on each side, carried by whole joists. Never saw through a joist for this hatch without a structural engineer: that changes the bearing structure of the house.');
  b.message('info', 'Fingers: the gap round the leaf is 3 mm, and both stays lock before you let go. Unlock them with one hand while the other holds the ring, and lower the leaf; never let it fall. No gas springs: they grow weak and then drop the leaf.');
  b.message('info', cold ? 'Cold below: warm, damp air that leaks past the hatch condenses in the cellar. Press the draught strip closed all round and keep the cellar ventilated. The insulation stops the floor from feeling cold.' : 'A cellar with a boiler, garage or fuel needs a fire-rated hatch or door: do not use this one there.');
  b.message('info', 'Not for a well, a cistern or a pit with water: those need a locked, child-proof cover. See the well house.');
  b.step(`Check the hole in the floor: ${2 * x} × ${2 * y} mm, square and with a trimmer or joist on all four sides.`);
  b.step('Screw the ring together, check the diagonals, glue and screw the bearers and side laths in it. Set it in the hole flush with the floor and screw it to the joists and trimmers.');
  b.step(`Lay the boards for the leaf upside down on a flat floor, tight together. Put a dab of glue under the middle of every board and screw the ledges on from below: drill a hole Ø12 to 24 mm under the boards for every screw, so short screws reach.${cold ? ' Fit the insulation between the ledges and stick the draught strip on the bearers.' : ''}`);
  b.step('Lay the leaf in the ring with 3 mm all round. Let the hinges and the lifting ring in until nothing sticks out, then screw them on.');
  b.step('Open the leaf to just past upright, fit both stays and try them ten times with weight on the leaf before you use the stair.');
  b.step('Sand the leaf together with the floor and finish both in the same way.');
}
