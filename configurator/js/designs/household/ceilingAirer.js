// Ceiling airer: round bars on two bearers that hang on a rope. Lowered to fill it, hoisted to the ceiling where it is warm and nobody
// walks into it.
import { axes } from '../../blocks/basis.js';
import { finishParameter, number } from '../../blocks/parameters.js';

const BAR = 27, T = 21, W = 69, BRIDLE = 270;               // the two ropes of a bearer meet this far above the bars

export default {
  id: 'ceilingAirer', name: 'Ceiling airer on a pulley', sv: 'Torkställning i taket', category: 'Bathroom & sauna', outside: false,
  description: 'Drying rack that goes up to the ceiling on a rope: no floor space, and the washing dries in the warm air under the ceiling.',
  parameters: [
    number('length', 'Length of the bars', 1200, 2100, 1800, { step: 50 }), { id: 'bars', label: 'Bars', group: 'Layout', type: 'number', min: 4, max: 8, step: 2, defaultValue: 6 },
    number('ceiling', 'Height of the ceiling', 2200, 3200, 2400), { id: 'load', label: 'Wet laundry', group: 'Load', type: 'number', unit: 'kg', min: 8, max: 20, step: 1, defaultValue: 14, hint: 'a spun 7 kg wash weighs ± 11 kg' },
    finishParameter('lacquer'),
  ],
  groups: () => ['planed', 'dowelRod'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const A = axes(b), X = p.length / 2, n = p.bars, pitch = 110, Y = ((n - 1) * pitch) / 2 + 35, u = Math.round(0.58 * X), C = p.ceiling, z = C - 900;
    // two eyes per bearer, between the bars, with a bridle that meets well above the washing: on one eye it tips at the first wet towel
    const ye = pitch * Math.min(2, n / 2 - 1), zb = z + W + BAR + BRIDLE;
    b.begin('Airer', 'round bars screwed on two bearers from above');
    for (const s of [-1, 1]) A.block('Bearer', '21x69', [s * u - T / 2, -Y, z], [s * u + T / 2, Y, z + W], { remark: 'round off the ends' });
    for (let i = 0; i < n; i++) {
      const y = -Y + 35 + i * pitch;
      A.block('Bar (round rod Ø27)', '27x27', [-X, y - BAR / 2, z + W], [X, y + BAR / 2, z + W + BAR], { groups: ['dowelRod'] });
      for (const s of [-1, 1]) A.screw([s * u, y, z + W + BAR], [0, 0, -1], { through: BAR, receive: W, insertion: 33, type: 'woodScrew', label: 'bar–bearer (sunk)' });
    }
    for (const s of [-1, 1]) for (const e of [-1, 1]) b.hardware({ id: 'eyeScrew', pos: [s * u, e * ye, z + W], n: [0, 0, 1], as: [1, 0, 0], size: [12, 12, 30], label: 'screw eye', explanation: 'two per bearer, equally far from the middle, pre-drilled, 40 mm deep' });
    b.end();
    b.newUnit();
    const xe = X + 150;
    b.block({ name: 'Ceiling board', section: '21x95', min: [-u - 120, -47.5, C - T], max: [xe, 47.5, C], visible: 'front', remark: 'screwed to the ceiling joists; round over the edges' });
    for (const x of [-u - 60, 0, xe - 60]) for (const d of [-25, 25]) b.hole({ pos: [x, d, C - T], dir: [0, 0, 1], d: 6, L: T, label: 'screw 6 × 90 into a ceiling joist' });
    b.article('houseScrew6', 6, 'ceiling board to the joists');
    for (const x of [-u, u]) b.hardware({ id: 'ceilingPulley', pos: [x, 0, C - T], n: [0, 0, -1], as: [1, 0, 0], size: [45, 20, 50], label: 'pulley' });
    b.hardware({ id: 'ceilingPulleyTwo', pos: [xe - 40, 0, C - T], n: [0, 0, -1], as: [1, 0, 0], size: [45, 35, 50], label: 'double pulley', explanation: 'above the wall cleat: both ropes come together here' });
    const zp = C - T - 40;
    for (const s of [-1, 1]) b.chain([[s * u, -ye, z + W + 28], [s * u, 0, zb], [s * u, ye, z + W + 28]]);
    b.chain([[-u, 0, zb], [-u, 0, zp], [xe - 40, 0, zp]]);
    b.chain([[u, 0, zb], [u, 0, zp], [xe - 40, 0, zp], [xe - 40, 0, 1300]]);
    b.article('rollCord', 1, `two ropes, one of ${Math.ceil((2 * u + X + C + 1500) / 1000)} m and one of ${Math.ceil((X + C + 1500) / 1000)} m, and two of 1 m for the bridles`);
    b.article('quickLink', 2, 'one in the loop of each bridle; the hoisting rope is tied to it');
    b.article('ropeCleat', 1, 'on the wall, 1.3 m above the floor, in a stud');
    b.bending({ name: 'Bar with its share of the washing', L: 2 * u, t: BAR, w: BAR, round: true, P: Math.round((0.625 * 1.5 * p.load * 9.81) / n), duration: 'medium' });
    b.infoLine('Drying length', `${((n * p.length) / 1000).toFixed(1)} m on ${n} bars`);
    b.infoLine('Outside dimension (L × W)', `${p.length} × ${Math.round(2 * Y)} mm; hoisted it takes ${T + 50 + 40 + BRIDLE + BAR + W} mm under the ceiling`);
    b.message('warning', `Hang it from the joists, never from plasterboard: with ${p.load} kg of wet washing and someone pulling the rope, the board carries more than ${Math.round((2 * (p.load + 6)) / 5) * 5} kg.`);
    b.message('info', 'Always wind the rope in a figure of eight round the cleat, and check the rope every year. Do not hang it over a bed or a cot, nor over a stove.');
    b.message('info', 'Spread the washing evenly, heavy things in the middle: the bridles keep the airer upright, but it slants when one side is much heavier.');
    b.size('front', [-X, 0, z], [X, 0, z], 'h', 'lower', 0);
    b.size('front', [-u, 0, z + W + BAR], [u, 0, z + W + BAR], 'h', 'upper', 0);
    b.size('side', [0, -Y, z], [0, Y, z], 'h', 'lower', 0);
    b.size('side', [0, Y, z], [0, Y, C], 'v', 'right', 0);
    b.step('Cut the bars and sand them. Saw the two bearers, round off their ends and mark the bars, 110 mm centre to centre.');
    b.step('Pre-drill and countersink the bars, and screw them on the bearers from above. Screw two eyes in each bearer, equally far from the middle.');
    b.step('Find the joists. Screw the ceiling board across at least three of them, with two screws in each, and screw the pulleys on it.');
    b.step('Bridles: tie a rope of 1 m to the two eyes of each bearer, with a loop knot exactly in the middle, 270 mm above the bars, and hang a quick link in it. The high point keeps the airer from tipping over when you hang up the first towel.');
    b.step('Lead both ropes through the double pulley and tie each to the quick link of its bridle with a bowline. Let the airer hang level and knot the two ropes together just below the double pulley.');
    b.step('Screw the cleat to the wall below the double pulley. Test it with 20 kg before you walk under it.');
  },
};
