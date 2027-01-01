// Nest of side tables: two or three "waterfall" tables that slide into each other. Each one is a top and two side panels of
// glued boards with the grain running on over the corner, so all three move the same way, and a rail at the rear that keeps it
// square. The smaller tables stop against the rail of the larger one and then stand flush at the front.
import { axes } from '../blocks/basis.js';
import { dowelJoint } from '../blocks/dowel.js';
import { glued, T } from '../blocks/pineCabinet.js';
import { finishParameter, number } from '../blocks/parameters.js';

const SIDE = 8, UP = 8, BACK = 4, RAIL = 69;                // play beside, above and behind a smaller table; rear rail
const X = [1, 0, 0];

export default {
  id: 'nestOfTables', name: 'Nest of side tables', sv: 'Satsbord', category: 'Living room', outside: false,
  description: 'Two or three side tables of solid pine that slide into each other: one place on the floor, three tables when there are guests.',
  parameters: [
    number('width', 'Width of the largest table', 450, 700, 600),
    number('depth', 'Depth of the largest table', 300, 450, 380),
    number('height', 'Height of the largest table', 400, 600, 500, { hint: 'about as high as the seat of the sofa or a little higher' }),
    { id: 'count', label: 'Number of tables', group: 'Layout', type: 'number', min: 2, max: 3, step: 1, defaultValue: 3 },
    { id: 'position', label: 'Show as', group: 'Options', type: 'choice', defaultValue: 'out', options: [{ value: 'out', label: 'Partly pulled out' }, { value: 'nested', label: 'Pushed in' }] },
    finishParameter('furnitureOil'),
  ],
  groups: () => ['planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const list = [];
    for (let i = 0; i < p.count; i++) {
      const W = p.width - 2 * i * (T + SIDE), D = p.depth - i * (T + BACK), H = p.height - i * (T + UP);
      list.push({ W, D, H });
      table(b, { W, D, H, y0: -p.depth / 2 - (p.position === 'out' ? i * 150 : 0) });
    }
    finish(p, b, list);
  },
};

/** One table: top on two side panels with dowels, rail at the rear under the top. */
function table(b, { W, D, H, y0 }) {
  const A = axes(b), x = W / 2, xi = x - T, y1 = y0 + D, z = H - T, ys = [0, 1, 2, 3].map((i) => y0 + 25 + (i * (D - 50 - T)) / 3);
  b.newUnit();
  b.begin(`Table ${W} × ${D} × ${H}`, 'top and two side panels of glued boards, rail at the rear; dowels and glue');
  for (const s of [-1, 1]) {
    const xm = s * (x - T / 2);
    glued(b, { name: 'Side panel', min: [s > 0 ? xi : -x, y0, 0], max: [s > 0 ? x : -xi, y1, z], along: 'z', extra: { visible: 'front', remark: 'plane the lower edge 2 mm hollow in the middle, so the table stands on its corners' } });
    dowelJoint(b, { at: ys.map((y) => [xm, y, z]), dir: [0, 0, 1], L: 40, into: 13, seam: [[xm, y0 + 3, z], [xm, y1 - 3, z]], label: 'side–top' });
    dowelJoint(b, { at: [18, 50].map((d) => [s * xi, y1 - T / 2, z - d]), dir: [s, 0, 0], L: 40, into: 13, seam: [[s * xi, y1 - T / 2, z - RAIL + 3], [s * xi, y1 - T / 2, z - 3]], label: 'rear rail–side' });
  }
  A.block('Rear rail', '21x69', [-xi, y1 - T, z - RAIL], [xi, y1, z], { remark: 'flush with the rear; also glued to the top' });
  // the top last: the rail has to go between two sides that can still move apart
  glued(b, { name: 'Top', min: [-x, y0, z], max: [x, y1, H], along: 'x', extra: { visible: 'upper', remark: 'boards in line with those of the sides; round over the edges 2 mm' } });
  b.glueSeamLine([-xi + 20, y1 - T / 2, z], [xi - 20, y1 - T / 2, z]); b.glue(1);
  for (const s of [-1, 1]) for (const y of [y0 + 30, y1 - 30]) b.hardware({ id: 'feltPads', count: 0, pos: [s * (x - T / 2), y, 0], n: [0, 0, -1], as: [0, 1, 0], size: [30, 16, 2], colour: '#77726a', label: 'felt pad' });
  b.end();
}

function finish(p, b, list) {
  const [a] = list, last = list[list.length - 1];
  b.article('feltPads', 1, 'cut to 16 mm wide strips, under the corners');
  b.bending({ name: 'Top of the largest table (someone sits down on it, 100 kg)', L: a.W - T, t: T, w: a.D, P: 1000 });
  b.message('info', 'Light tables: a small child that pulls itself up on one can tip it over. Do not put hot drinks on the smallest one when there are toddlers about.');
  b.size('front', [-a.W / 2, 0, a.H], [a.W / 2, 0, a.H], 'h', 'upper', 0);
  b.size('front', [-a.W / 2, 0, 0], [-a.W / 2, 0, a.H], 'v', 'left', 0);
  b.size('front', [last.W / 2, 0, 0], [last.W / 2, 0, last.H], 'v', 'right', 0);
  b.size('side', [0, -p.depth / 2, a.H], [0, p.depth / 2, a.H], 'h', 'upper', 0);
  b.infoLine('Outside dimension (W × D × H)', `${a.W} × ${a.D} × ${a.H} mm`);
  b.infoLine('Tables', list.map((t) => `${t.W} × ${t.D} × ${t.H} mm`).join(' · '));
  b.infoLine('Play', `${SIDE} mm beside and ${UP} mm above each smaller table`);
  b.step('For every row of boards, saw a side piece, the top piece and the other side piece one after the other from the same board, 5 mm longer than the cut list, and number them: the grain then runs on over the corners.');
  b.step('Glue the pieces into a top and two sides per table, in the same order of rows. Let them dry overnight, sand them flat and saw them square to the length of the cut list.');
  b.step('Drill the dowel holes Ø8 with a dowel jig, always from the front edge: 27 mm deep in the end grain of the sides, 14 mm deep in the underside of the top. Drill the holes for the rear rail the same way.');
  b.step('Glue the rear rail between the two sides, then the top on the sides and on the rail. Clamp with a straight piece of wood over the joint and check the diagonals at the front.');
  b.step('Build the largest table first and measure the opening before you cut the next one: 8 mm play on each side and above it.');
  b.step('Round over all edges, sand and oil everything, the inside too: then the panels stay flat. Stick felt strips under the corners, so the small tables slide without scratching the floor.');
}
