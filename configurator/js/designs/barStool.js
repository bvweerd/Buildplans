// Bar stool: the stool of the table family (table.js) with a footrest between the legs, joined with dowels and glue.
import { makeTable } from './table.js';
import { axes } from '../blocks/basis.js';
import { dowelJoint } from '../blocks/dowel.js';
import { number } from '../blocks/parameters.js';

const FOOT = 45, SIDE = 43;                                 // height of the front footrest and of the other rails
const PUSH = 147, PERSON = 80;                              // leaning over the edge: 15 kg sideways (N), weight of the person (kg)
const COUNTER = 270;                                        // from the seat to the top of the counter: room for the thighs

const stool = makeTable({
  id: 'barStool', name: 'Bar stool', sv: 'Barstol', category: 'Kitchen & dining', sitting: true, noneDowels: true, maxOverhang: 30,
  description: 'Bar stool in solid pine with a footrest all round, a glued seat and a hand hole for lifting it. For a kitchen counter of 90 cm or a bar of 105–110 cm.',
  std: { length: 420, width: 420, height: 750, overhang: 10, leg: '45x45', apron: '21x69', topType: 'glued', topSection: '21x118', topDirection: 'length' },
  range: { length: [340, 500], width: [340, 500], height: [580, 830] },
  heightHint: 'counter 90 cm: 630–650; bar 105–110 cm: 750–830', load: { P: 1000, name: 'person 100 kg' }, handHole: true,
  extraParameters: [number('footrest', 'Seat to footrest', 380, 500, 450, { hint: 'shorter for children, longer for tall people' })],
  na: footrest,
});

// no lower shelf (the footrest is there), no loose boards or thin apron: the stool stands on narrow, high legs
export default {
  ...stool,
  parameters: stool.parameters.filter((x) => !['lowerBoard', 'topGap'].includes(x.id)).map((x) => (x.id === 'topType' ? { ...x, options: x.options.filter((o) => o.value !== 'boards') }
    : x.id === 'leg' ? { ...x, options: x.options.filter((o) => ['45x45', '70x70'].includes(o.value)) } : x.id === 'apron' ? { ...x, options: x.options.filter((o) => ['21x69', '21x95', '45x70'].includes(o.value)) } : x)),
  build(p, b) {
    const min = smallest(p), length = Math.max(p.length, min), width = Math.max(p.width, min);
    if (length > p.length || width > p.width) b.adjusted(`Seat ${p.length} × ${p.width} → ${length} × ${width} mm: at a height of ${p.height} mm a narrower stool tips over too easily. Choose a lower stool for a smaller seat.`);
    stool.build({ ...p, length, width, lowerBoard: false }, b);
  },
};

/** Smallest seat that stays upright with safety 1.5 when a person leans sideways; the stool itself counted as 5 kg. */
function smallest(p) {
  const arm = (1.5 * PUSH * p.height) / ((PERSON + 5) * 9.81);
  return Math.ceil((2 * (arm + p.overhang)) / 10) * 10;
}

/** Four rails between the legs: the front one 45 × 45 at the height of the feet, the sides higher, so the dowels do not meet in the leg. */
function footrest(p, b, { xo, yo, px, py, H }) {
  const A = axes(b), xi = xo - px, yi = yo - py, zf = Math.max(100, H - p.footrest - FOOT), zs = zf + 75;
  if (H - p.footrest - FOOT < 100) b.adjusted(`Footrest at ${100 + FOOT} mm above the floor: with this seat height it cannot hang ${p.footrest} mm lower.`);
  b.begin('Footrest', 'front rail 45 × 45 and three rails 21 × 43 between the legs, each end with 2 dowels and glue');
  for (const [name, size, t, h, y] of /** @type {[string, string, number, number, number][]} */ ([['Footrest', '45x45', 45, FOOT, -yo], ['Rear stretcher', '21x43', 21, SIDE, yo - py / 2 - 10.5]])) {
    A.block(name, size, [-xi, y, zf], [xi, y + t, zf + h], { visible: 'upper', remark: 'round over the top edges' });
    for (const s of [-1, 1]) dowelJoint(b, { at: [12, h - 12].map((dz) => [s * xi, y + t / 2, zf + dz]), dir: [s, 0, 0], L: 50, seam: [[s * xi, y + t / 2, zf + 3], [s * xi, y + t / 2, zf + h - 3]], label: 'footrest–leg' });
  }
  for (const s of [-1, 1]) {
    const x = s * (xo - px / 2);
    A.block('Side stretcher', '21x43', [x - 10.5, -yi, zs], [x + 10.5, yi, zs + SIDE], { visible: 'upper', remark: 'round over the top edges' });
    for (const e of [-1, 1]) dowelJoint(b, { at: [12, SIDE - 12].map((dz) => [x, e * yi, zs + dz]), dir: [0, e, 0], L: 50, seam: [[x, e * yi, zs + 3], [x, e * yi, zs + SIDE - 3]], label: 'side stretcher–leg' });
  }
  b.end();
  b.bending({ name: 'Footrest (someone of 100 kg stands on it)', L: 2 * xi, t: FOOT, w: 45, P: 1000 });
  b.tilt({ name: 'leaning over the edge (15 kg sideways at seat height, with a person of 80 kg)', P: PUSH, armLoad: H, armWeight: Math.min(xo, yo), extraKg: PERSON, advice: 'Larger seat or a lower stool.' });
  b.size('front', [xo, 0, zf + FOOT], [xo, 0, H], 'v', 'right', 0);
  b.infoLine('Counter', `suits a counter or bar of about ${Math.round((H + COUNTER) / 10)} cm high (${COUNTER} mm above the seat)`);
  b.infoLine('Footrest', `top at ${zf + FOOT} mm, ${H - zf - FOOT} mm below the seat`);
  b.message('info', 'Do not stand on the footrest to climb up while the stool leans: step on it close to a leg. With small children, put bar stools away from the counter, so they cannot climb up and pull them over.');
  b.step('Footrest: drill 2 dowel holes Ø8 per rail end with a dowel jig, 27 mm deep in the end grain and in the leg. The side stretchers sit 75 mm higher than the footrest, so the holes do not meet in the leg.');
  b.step('Glue the footrest and rear stretcher together with the aprons between the side frames; the side stretchers belong in the side frames. Clamp and check the diagonals.');
}
