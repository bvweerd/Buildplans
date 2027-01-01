// Repair stand for a bicycle: a post between two feet, and two arms that clamp the seat post between lined jaws.
import { axes } from '../../blocks/basis.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { roundShape } from '../../blocks/roundShape.js';
import { knee } from '../../blocks/brace.js';

const P = 35, S = 45, XC = 290;                           // half the post, thickness of arms and feet, centre of the jaws

export default {
  id: 'bikeRepairStand', name: 'Bicycle repair stand', sv: 'Cykelställ för reparation', category: 'Workshop', outside: false,
  description: 'Stand that lifts a bicycle by its seat post, so both wheels and the pedals turn freely. Two arms squeeze lined jaws together with a star knob.',
  parameters: [
    number('height', 'Height of the arm', 1050, 1450, 1250, { hint: 'the seat post hangs at this height; the wheels come about 30–40 cm off the floor' }),
    number('foot', 'Width of the feet', 800, 1100, 950),
    finishParameter('furnitureOil'),
  ],
  groups: () => ['structural', 'planed'],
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
    for (const dy of [-15, 15]) A.screw([P + 50, dy, S + r - 60], [-1, 0, 0], { through: 50, receive: 70, insertion: 50, type: 'structuralScrew6', label: 'brace–post' });
    b.bolt({ pos: [P + r - 90, -P - S, S + 47], dir: [0, 1, 0], clamp: 160, d: 10, label: 'feet–brace' });
    b.end();
    arms(b, A, H);
    b.bending({ name: 'Arms (bicycle of 25 kg that is worked on)', L: XC - P, t: 120, w: S, n: 2, P: 500, kind: 'cantilever' });
    b.tilt({ name: 'pulling sideways at a pedal (80 N)', P: 80, armLoad: H - 300, armWeight: Y, extraKg: 12, advice: 'Make the feet wider.' });
    b.message('info', 'Clamp only a seat post of steel or aluminium. Never clamp carbon, a dropper post or a tube of the frame: they crush or scratch. Hold the bicycle until the knob is tight.');
    b.message('info', 'Meant for a bicycle up to 25 kg. Take the battery off an electric bicycle first and lift a heavy one with two people.');
    b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
    b.size('front', [x0, 0, 0], [x1, 0, 0], 'h', 'lower', 0);
    b.size('front', [x0, 0, 0], [x0, 0, H], 'v', 'left', 0);
    b.infoLine('Outside dimension (L × W × H)', `${x1 - x0} × ${p.foot} × ${H} mm`);
    b.step('Cut the parts. Clamp the two long feet with the post between them and drill the holes ø11 through all three at the same time.');
    b.step('Bolt the feet to the post and the brace, and screw the brace to the post. Screw the cross feet on from below.');
    b.step('Screw the jaws to the inside of the arms and glue the rubber in. Bolt the arms to the post, level.');
    b.step('Put the long bolt with the star knob through both arms. Hang the bicycle with its seat post between the jaws and turn the knob until it no longer slips.');
  },
};

function arms(b, A, H) {
  b.begin('Arms and jaws', 'the ends bend a few millimetres towards each other when you turn the knob');
  for (const s of [-1, 1]) {
    A.block('Arm', '45x120', [-P - 25, s * P, H - 120], [XC + 50, s * (P + S), H], { remark: 'round over the edges near the bicycle' });
    A.block('Jaw', '21x95', [XC - 47.5, s * (P - 21), H - 120], [XC + 47.5, s * P, H], { remark: 'V-groove 24 mm wide and 8 mm deep from top to bottom, lined with rubber' });
    for (const [x, z] of [[-32, 30], [32, 30], [-32, 90], [32, 90]]) A.screw([XC + x, s * (P - 21), H - z], [0, s, 0], { through: 21, receive: S, insertion: 28, type: 'woodScrew', label: 'jaw–arm (from inside, + glue)' });
    for (const [z, n] of [[H, 1], [H - 120, -1]]) b.cladding({ name: 'Opening', poly: [[XC - 12, s * (P - 21), z + n * 0.2], [XC + 12, s * (P - 21), z + n * 0.2], [XC, s * (P - 13), z + n * 0.2]], n: [0, 0, n], as: [1, 0, 0], t: 0.5, colour: '#1d1a17', hole: true });
  }
  for (const [x, z] of [[-14, 42], [14, 84]]) b.bolt({ pos: [x, -P - S, H - z], dir: [0, 1, 0], clamp: 160, d: 10, label: 'arms–post' });
  for (const s of [-1, 1]) A.hole([XC - 75, s * (P + S), H - 60], [0, -s, 0], { d: 9, L: S, label: 'hole Ø9 for the clamping bolt' });
  roundShape(b, 'Clamping bolt M8', [XC - 75, -P - S, H - 60], 1, 4, 2 * (P + S) + 4, '#9aa0a4');
  b.article('longBolt8', 1, 'through both arms, with the head on one side and the star knob on the other');
  b.hardware({ id: 'starKnob', pos: [XC - 75, -P - S, H - 60], n: [0, -1, 0], as: [1, 0, 0], size: [45, 45, 25], label: 'star knob M8', explanation: 'on the clamping bolt, with a large washer' });
  b.article('rubberLining', 1, 'in the V-grooves of the jaws, glued');
  b.glue(1);
  b.end();
}
