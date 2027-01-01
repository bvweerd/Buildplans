// Bar stool: the stool of the table family (table.js) with a footrest between the legs, joined with dowels and glue.
import { makeTable } from './table.js';
import { axes } from '../blocks/basis.js';
import { dowelJoint } from '../blocks/dowel.js';
import { number } from '../blocks/parameters.js';

const FOOT = 45, SIDE = 43;                                 // height of the front footrest and of the other rails
const COUNTER = 270;                                        // from the seat to the top of the counter: room for the thighs

const stool = makeTable({
  id: 'barStool', name: 'Bar stool', sv: 'Barstol', category: 'Kitchen & dining', sitting: true, noneDowels: true, maxOverhang: 30,
  description: 'Bar stool in solid pine with a footrest all round, a glued seat and a hand hole for lifting it. For a kitchen counter of 90 cm or a bar of 105–110 cm.',
  std: { length: 420, width: 420, height: 750, overhang: 10, leg: '45x45', apron: '21x69', topType: 'glued', topSection: '21x118', topDirection: 'length' },
  range: { length: [340, 500], width: [340, 500], height: [580, 830] },
  heightHint: 'counter 90 cm: 630–650; bar 105–110 cm: 750–830', load: { P: 1000, name: 'person 100 kg' }, handHole: true,
  extraParameters: [number('footrest', 'Seat to footrest', 380, 500, 450, { hint: 'shorter for children, longer for tall people' })],
  rails: {
    side: sideRail, long: footRails,
    steps: ['Foot rails: drill 2 dowel holes Ø8 per rail end with a dowel jig, 27 mm deep in the end grain and in the leg. The rails at the sides sit 75 mm higher than the footrest, so the holes do not meet in the leg. Glue each side rail between its two legs first: with the apron in, it no longer goes in between.',
      'Glue the footrest and the rear foot rail with their dowels between the two side frames, both at the same time, clamp and check the diagonals. Go straight on with the aprons.'],
  },
  na: footInfo,
});

// no lower shelf (the footrest is there), no loose boards or thin apron: the stool stands on narrow, high legs
export default {
  ...stool,
  parameters: stool.parameters.filter((x) => !['lowerBoard', 'topGap'].includes(x.id)).map((x) => (x.id === 'topType' ? { ...x, options: x.options.filter((o) => o.value !== 'boards') }
    : x.id === 'leg' ? { ...x, options: x.options.filter((o) => ['45x45', '70x70'].includes(o.value)) } : x.id === 'apron' ? { ...x, options: x.options.filter((o) => ['21x69', '21x95', '45x70'].includes(o.value)) } : x)),
  build(p, b) {
    stool.build({ ...p, lowerBoard: false }, b);
  },
};

/** Heights of the foot rails: the sides higher, so the dowels do not meet in the leg. */
function heights(p, H) {
  const zf = Math.max(100, H - p.footrest - FOOT);
  return { zf, zs: zf + 75 };
}

/** Rail of a side frame between its two legs, each end with 2 dowels and glue. */
function sideRail(p, b, { xo, yo, px, py, H }, s) {
  const x = s * (xo - px / 2), yi = yo - py, { zs } = heights(p, H);
  axes(b).block('Side foot rail', '21x43', [x - 10.5, -yi, zs], [x + 10.5, yi, zs + SIDE], { visible: 'upper', remark: 'round over the top edges' });
  for (const e of [-1, 1]) dowelJoint(b, { at: [12, SIDE - 12].map((dz) => [x, e * yi, zs + dz]), dir: [0, e, 0], L: 50, seam: [[x, e * yi, zs + 3], [x, e * yi, zs + SIDE - 3]], label: 'side foot rail–leg' });
}

/** Footrest 45 × 45 in front and a rail at the rear, which join the two side frames; one name, so that they go in together. */
function footRails(p, b, { xo, yo, px, py, H }) {
  const A = axes(b), xi = xo - px, { zf } = heights(p, H);
  if (H - p.footrest - FOOT < 100) b.adjusted(`Footrest at ${100 + FOOT} mm above the floor: with this seat height it cannot hang ${p.footrest} mm lower.`);
  b.begin('Foot rails', 'footrest 45 × 45 in front and a rail 21 × 43 at the rear, each end with 2 dowels and glue');
  for (const [name, size, t, h, y] of /** @type {[string, string, number, number, number][]} */ ([['Foot rail (front)', '45x45', 45, FOOT, -yo], ['Foot rail (rear)', '21x43', 21, SIDE, yo - py / 2 - 10.5]])) {
    A.block(name, size, [-xi, y, zf], [xi, y + t, zf + h], { visible: 'upper', remark: 'round over the top edges' });
    for (const s of [-1, 1]) dowelJoint(b, { at: [12, h - 12].map((dz) => [s * xi, y + t / 2, zf + dz]), dir: [s, 0, 0], L: 50, seam: [[s * xi, y + t / 2, zf + 3], [s * xi, y + t / 2, zf + h - 3]], label: 'footrest–leg' });
  }
  b.end();
}

/** Strength, sizes and notes. */
function footInfo(p, b, { xo, px, H }) {
  const xi = xo - px, { zf } = heights(p, H);
  b.bending({ name: 'Footrest (someone of 100 kg stands on it)', L: 2 * xi, t: FOOT, w: 45, P: 1000 });
  b.size('front', [xo, 0, zf + FOOT], [xo, 0, H], 'v', 'right', 0);
  b.infoLine('Counter', `suits a counter or bar of about ${Math.round((H + COUNTER) / 10)} cm high (${COUNTER} mm above the seat)`);
  b.infoLine('Footrest', `top at ${zf + FOOT} mm, ${H - zf - FOOT} mm below the seat`);
  b.message('info', 'Do not stand on the footrest to climb up while the stool leans: step on it close to a leg. With small children, put bar stools away from the counter, so they cannot climb up and pull them over.');
}
