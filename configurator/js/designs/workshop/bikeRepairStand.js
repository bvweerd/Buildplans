// Repair stand for a bicycle: a post between two feet, a fixed arm, and a second arm that turns on a block at its rear end and
// clamps the seat post against the first one (the principle of a wooden hand screw).
import { axes } from '../../blocks/basis.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { roundShape } from '../../blocks/roundShape.js';
import { knee } from '../../blocks/brace.js';

const P = 35, S = 45, XC = 300;                           // half the post, thickness of arms, block and feet, centre of the jaws

export default {
  id: 'bikeRepairStand', name: 'Bicycle repair stand', sv: 'Cykelställ för reparation', category: 'Workshop', outside: false,
  description: 'Stand that lifts a bicycle by its seat post, so both wheels and the pedals turn freely. A star knob presses a loose arm with a lined groove against the fixed one.',
  parameters: [
    number('height', 'Height of the arm', 1050, 1450, 1250, { hint: 'the seat post hangs at this height; the wheels come about 30–40 cm off the floor' }),
    number('foot', 'Width of the feet', 800, 1100, 950),
    finishParameter('furnitureOil'),
  ],
  groups: () => ['structural'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const A = axes(b), H = p.height, Y = p.foot / 2, x0 = -300, x1 = 620, zf = S + 95;
    b.begin('Base', 'two long feet on both sides of the post, on two cross feet');
    for (const x of [x0, x1 - 95]) A.block('Cross foot', '45x95', [x, -Y, 0], [x + 95, Y, S], { chamfer: [{ direction: [0, -1, 0], size: 25 }, { direction: [0, 1, 0], size: 25 }] });
    for (const s of [-1, 1]) {
      A.block('Long foot', '45x95', [x0, s * P, S], [x1, s * (P + S), zf]);
      for (const x of [x0 + 47.5, x1 - 47.5]) for (const e of [-1, 1]) A.screw([x + e * 24, s * (P + 22.5) + e * 8, 0], [0, 0, 1], { through: S, receive: 95, insertion: 55, type: 'structuralScrew5', label: 'cross foot–long foot (from below)' });
    }
    b.end();
    b.begin('Post', 'between the feet and the arms, with a brace on the side of the bicycle');
    A.block('Post', '70x70', [-P, -P, S], [P, P, H]);
    for (const [x, z] of [[-14, S + 27], [14, S + 68]]) b.bolt({ pos: [x, -P - S, z], dir: [0, 1, 0], clamp: 160, d: 10, label: 'feet–post' });
    const r = 430;
    knee(b, { name: 'Brace', size: '70x70', corner: [P, -P, S], post: [0, 0, 1], beam: [1, 0, 0], r, n: [0, 1, 0] });
    for (const dy of [-15, 15]) A.screw([P + 50, dy, S + r - 50], [-1, 0, 0], { through: 50, receive: 70, insertion: 50, type: 'structuralScrew6', label: 'brace–post' });
    b.bolt({ pos: [P + r - 90, -P - S, S + 47], dir: [0, 1, 0], clamp: 160, d: 10, label: 'feet–brace' });
    b.end();
    arms(b, A, H);
    b.bending({ name: 'Fixed arm (bicycle of 25 kg that is worked on)', L: XC - P, t: 120, w: S, n: 1, P: 500, kind: 'cantilever' });
    b.tilt({ name: 'pulling sideways at a pedal (80 N)', P: 80, armLoad: H - 300, armWeight: Y, extraKg: 12, advice: 'Make the feet wider.' });
    b.message('info', 'For a seat post of 27–35 mm of steel or aluminium. Never clamp carbon, a dropper post or a tube of the frame: they crush or scratch. Hold the bicycle until the knob is tight.');
    b.message('info', 'Meant for a bicycle up to 25 kg. Take the battery off an electric bicycle first and lift a heavy one with two people.');
    b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
    b.size('front', [x0, 0, 0], [x1, 0, 0], 'h', 'lower', 0);
    b.size('front', [x0, 0, 0], [x0, 0, H], 'v', 'left', 0);
    b.infoLine('Outside dimension (L × W × H)', `${x1 - x0} × ${p.foot} × ${H} mm`);
    b.step('Cut the parts. Clamp the two long feet with the post between them and drill the holes ø11 through all three at the same time.');
    b.step('Bolt the feet to the post and the brace, and screw the brace to the post. Screw the cross feet on from below.');
    b.step('Saw the V-groove across the inside of both arms and glue the rubber in. Bolt the fixed arm to the post, level, and glue and screw the block on it.');
    b.step('Put the loose arm on with the bolt through the block. Leave 5 mm slack and lock the nut with the second one: the arm has to turn a little.');
    b.step('Put the long bolt with the star knob through both arms. Pull the loose arm open, hang the bicycle with its seat post in the grooves and turn the knob until it no longer slips.');
  },
};

function arms(b, A, H) {
  const z0 = H - 120, xh = [P + 7, P + 77], xk = 200, GAP = S, yi = P - GAP;   // block, knob, open distance, inside of the loose arm
  b.begin('Arms', 'the loose arm turns on the edge of the block when the knob pulls it in');
  const groove = 'V-groove 24 mm wide and 8 mm deep from top to bottom, lined with rubber';
  A.block('Fixed arm', '45x120', [-P - 25, P, z0], [XC + 50, P + S, H], { remark: `${groove}; round over the edges near the bicycle` });
  for (const [x, z] of [[-17, 42], [17, 94]]) b.bolt({ pos: [x, P + S, H - z], dir: [0, -1, 0], clamp: S + 2 * P, d: 10, label: 'fixed arm–post' });
  A.block('Block', '45x70', [xh[0], yi, z0], [xh[1], P, H], { remark: 'round over the front edge: the loose arm turns on it' });
  for (const [x, z] of [[-18, 20], [18, 20], [-18, 100], [18, 100]]) A.screw([(xh[0] + xh[1]) / 2 + x, yi, H - z], [0, 1, 0], { through: S, receive: S, insertion: 35, type: 'structuralScrew5', label: 'block–fixed arm (+ glue)' });
  A.block('Loose arm', '45x120', [P + 2, yi - S, z0], [XC + 50, yi, H], { remark: `${groove}; holes ø16, so it can turn` });
  b.bolt({ pos: [P + 47, P + S, H - 60], dir: [0, -1, 0], clamp: 3 * S, d: 10, nuts: 2, label: 'arms–block (5 mm slack)' });
  for (const [y, n] of [[P, 1], [yi, -1]]) for (const [z, m] of [[H, 1], [z0, -1]]) {
    b.cladding({ name: 'Opening', poly: [[XC - 12, y, z + m * 0.2], [XC + 12, y, z + m * 0.2], [XC, y + n * 8, z + m * 0.2]], n: [0, 0, m], as: [1, 0, 0], t: 0.5, colour: '#1d1a17', hole: true });
  }
  A.hole([xk, P + S, H - 60], [0, -1, 0], { d: 9, L: S, label: 'hole Ø9 for the clamping bolt' });
  A.hole([xk, yi, H - 60], [0, -1, 0], { d: 16, L: S, label: 'hole Ø16 for the clamping bolt' });
  roundShape(b, 'Clamping bolt M8', [xk, yi - S - 20, H - 60], 1, 4, 180, '#9aa0a4');
  b.article('longBolt8', 1, 'through both arms, with the head on one side and the star knob on the other');
  b.hardware({ id: 'starKnob', pos: [xk, yi - S, H - 60], n: [0, -1, 0], as: [1, 0, 0], size: [45, 45, 25], label: 'star knob M8', explanation: 'on the clamping bolt, with a large washer' });
  b.article('rubberLining', 1, 'in the V-grooves of both arms, glued');
  b.glue(1);
  b.end();
}
