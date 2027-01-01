// Indoor composting toilet: a box with a hinged seat on a urine-separating insert, a bucket and a can, and a vent pipe with a small fan.
import { axes, layer } from '../../blocks/basis.js';
import { boardBox } from '../../blocks/boardBox.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { roundShape } from '../../blocks/roundShape.js';

const HOLE = { w: 250, d: 330 }, T = 21, OVER = 25;       // opening for the insert (as in the outhouse); board; overhang at the front

export default {
  id: 'compostToilet', name: 'Composting toilet with urine separation', sv: 'Torrtoalett med urinseparering', category: 'Bathroom & sauna', outside: false,
  description: 'Dry toilet for a cabin, a workshop or a house without a drain: urine goes to a can, the rest falls in a bucket and stays dry, and a small fan draws the air outside.',
  parameters: [
    number('width', 'Width', 550, 800, 620), number('seatHeight', 'Seat height', 400, 500, 440, { hint: '420–450 mm suits most people; 480–500 mm is easier to rise from' }),
    { id: 'fan', label: 'Vent pipe with fan', group: 'Layout', type: 'tick', defaultValue: true },
    finishParameter('furnitureOil'),
  ],
  groups: () => ['planed', 'structural'],
  fixMat: () => 'stainless_a2',
  build(p, b) {
    const X = p.width / 2, Y = 280, A = axes(b), H = p.seatHeight - 2 * T;
    b.begin('Box', 'boards screwed from the inside through the corner posts, bottom from below');
    const B = boardBox(A, { X, Y, z0: 0, H, low: 48 });
    b.end();
    seat(b, A, { X, Y, B });
    // what stands inside
    roundShape(b, 'Bucket', [0, 60, B.zb + 2], 2, 140, 260, '#5d6b62');
    roundShape(b, 'Urine can', [-X + 21 + 50 + 45, -Y + 110, B.zb + 2], 2, 50, 200, '#e8ebee');
    b.article('separatingInsert', 1, 'in the opening of the seat; the hose to the can falls all the way');
    b.article('urineCan', 1, 'in the box beside the bucket; a second one saves a walk');
    b.article('latrineContainer', 2, 'one in use, one that rests with its lid on');
    if (p.fan) {
      b.hole({ pos: [X, Y - 130, H - 90], dir: [-1, 0, 0], d: 110, L: T, label: 'vent pipe Ø110' });
      roundShape(b, 'Vent pipe Ø110', [X, Y - 130, H - 90], 0, 55, 70, '#d9dcde');
      roundShape(b, 'Vent pipe Ø110', [X + 125, Y - 130, H - 145], 2, 55, 700, '#d9dcde');
      b.article('ventPipe110', 1, 'from the box through the wall or roof, outside with a cap and mesh');
      b.article('ventFan12', 1, 'in the pipe; runs all the time and uses ± 2 W');
      b.article('powerSupply12', 1, 'for the fan; in a dry place outside the box, or take 12 V from a battery with a solar panel');
    }
    b.bending({ name: 'Seat board (150 kg)', L: 2 * B.yi, t: T, w: 100, n: 2, P: 1100, limit: 100 });
    b.infoLine('Outside dimension (W × D × H)', `${p.width} × ${2 * Y + OVER} × ${p.seatHeight} mm`);
    b.message('info', 'Everyone sits down, also men: it only stays free of smell when the bucket stays dry. After use sprinkle a cup of dry peat, ash or sawdust. Empty the can every few days and rinse it with vinegar water.');
    b.message('info', 'Compost the bucket at least a year (in Sweden the general advice is to let latrine compost for two years after the last filling) and use it for shrubs and flowers, not for vegetables. Dilute urine 1 to 10 for the garden.');
    b.message('info', 'In Sweden you report or apply for a dry toilet and for composting its content at the municipality (miljökontoret); in the Netherlands ask your municipality. Wash your hands: put a basin beside it.');
    b.message('info', 'Oil the inside three times as well, also the edge of the opening, and seal the joints of the bottom: spilled urine smells for years in bare wood.');
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, p.seatHeight], 'v', 'left', 0);
    b.size('side', [0, -Y - OVER, 0], [0, Y, 0], 'h', 'lower', 0);
    b.size('upper', [-HOLE.w / 2, 0, p.seatHeight], [HOLE.w / 2, 0, p.seatHeight], 'h', 'upper', 0);
    b.step('Screw the long boards on two corner posts each, flat on the table, from the inside.');
    b.step('Screw the ends between them and the bottom boards on from below. Saw the hole for the vent pipe.');
    b.step('Lay the seat boards on the four ledges and screw them on from below. Saw the opening after the drawing of your own insert, round its edge and sand it well.');
    b.step('Oil everything three times, inside too. Hang the seat on its two hinges.');
    b.step('Fit the insert with sealant, lead the hose to the can and the pipe outside. Put the fan in the pipe and its adapter in a dry socket. Test the draught with a smoking match: the smoke must go down.');
  },
};

/** Hinged seat: boards on four ledges round the opening for the insert. */
function seat(b, A, { X, Y, B }) {
  const z = B.top, h = HOLE.w / 2, y0 = -Y - OVER, yh = y0 + 118, yh1 = yh + HOLE.d;
  b.begin('Seat', 'boards on four ledges round the opening; hinged at the rear, lift it by the front edge');
  for (const s of [-1, 1]) for (const u of [h + 8, B.xi - 55]) A.block('Seat ledge', '21x43', [s * u, -B.yi + 4, z - T], [s * (u + 43), B.yi - 4, z], { groups: ['planed'] });
  const top = (s, r) => layer(A, { name: 'Seat board', size: '21x118', s, r, surface: z, gap: 0, distribution: 'equal', filter: /Seat ledge/, visible: 'upper', label: 'ledge–seat board', extra: { groups: ['planed'], remark: 'round over the edges' } });
  top([-X, X], [y0, yh]); top([-X, X], [yh1, Y]);
  top([-X, -h], [yh, yh1]); top([h, X], [yh, yh1]);
  const oval = Array.from({ length: 28 }, (_, i) => [190 * Math.cos((i * Math.PI) / 14), yh + HOLE.d / 2 + 215 * Math.sin((i * Math.PI) / 14), z + T]);
  b.cladding({ name: 'Toilet seat with lid', poly: oval, n: [0, 0, 1], as: [1, 0, 0], t: 45, colour: '#e9e9e4', kg: 2 });
  for (const s of [-1, 1]) b.hardware({ id: 'hinge75', pos: [s * (X - 110), Y, z + T / 2 - 10], n: [0, 1, 0], as: [1, 0, 0], hingeAxis: [1, 0, 0], size: [75, 35, 2], label: 'hinge 75', explanation: 'behind, on the seat and the rear wall' });
  b.end();
}
