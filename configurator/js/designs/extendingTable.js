// Extending dining table: the frame stays where it is, the top is cut in two halves that slide apart on steel extension runners
// along the long aprons. One or two loose leaves fill the opening.
//  - legs and aprons with dowels; two cross rails low between the long aprons keep them straight and parallel;
//  - battens under halves and leaves keep these flat; they pass over the cross rails;
//  - everything loose rests on the long aprons: the runners hold the halves down, they do not carry the leaves.
import { axes, distribution } from '../blocks/basis.js';
import { dowelJoint } from '../blocks/dowel.js';
import { finishParameter, KNEE, number, sizeChoice } from '../blocks/parameters.js';
import { parseSize } from '../core/catalogue.js';
import { template } from '../language.js';

const LEG = 70, T = 21, APRON = 95, END = 50, SIDE = 25;   // END/SIDE: top beyond the legs
const BT = 21, BH = 43, RUN = 28;                          // battens on edge; thickness of a closed runner
const HOLD = 250;                                          // a half that is pulled out keeps lying this far on the frame

export default {
  id: 'extendingTable', name: 'Extending dining table', sv: 'Utdragbart matbord', category: 'Kitchen & dining', outside: false,
  description: 'Solid dining table that grows from six to ten places: the two halves of the top slide apart on steel runners and one or two loose leaves lie between them.',
  parameters: [
    number('length', 'Length, closed', 1200, 2000, 1600),
    number('width', 'Width', 770, 1050, 910, { hint: 'a multiple of 70 mm: no ripping with boards of 70' }),
    number('height', 'Height', 720, 780, 750),
    { id: 'leaves', label: 'Loose leaves', group: 'Layout', type: 'number', min: 1, max: 2, step: 1, defaultValue: 2 },
    number('leaf', 'Width of a leaf', 350, 500, 450, { hint: 'one person at each side needs about 600 mm, so two leaves of 450 give three places' }),
    { id: 'position', label: 'Show as', group: 'Options', type: 'choice', defaultValue: 'open', options: [{ value: 'open', label: 'Pulled out, with the leaves' }, { value: 'closed', label: 'Closed' }] },
    sizeChoice('topSection', 'Boards of the top', '34x70', ['34x70', '45x95']),
    finishParameter('furnitureOil'),
  ],
  groups: () => ['structural', 'planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const t = parseSize(p.topSection).t, xo = p.length / 2 - END, yo = p.width / 2 - SIDE, hp = p.height - t;
    let n = p.leaves;
    if (n === 2 && xo - p.leaf < HOLD) { n = 1; b.adjusted('One leaf instead of two: pulled out that far, the halves would lie on too little of the frame.'); }
    const travel = (n * p.leaf) / 2, tl = p.length > 1700 ? 45 : T;       // thickness of the long aprons
    const c = { p, b, A: axes(b), t, xo, yo, hp, n, travel, tl, off: p.position === 'open' ? travel : 0, xa: xo - 5 - T, ya: yo - 5 - tl, rows: distribution(-p.width / 2, p.width / 2, parseSize(p.topSection).w, 0, 'equal') };
    frame(c);
    for (const s of [-1, 1]) half(c, s);
    runners(c);
    leaves(c);
    joints(c);
    finish(c);
  },
};

/** Two end frames, and the long aprons with the cross rails between them: three parts that are glued one after the other. */
function frame(c) {
  const { b, A, xo, yo, xa, ya, hp, tl } = c, za = hp - APRON, zs = [za + 20, za + 48, hp - 19], rx = Math.round(xo * 0.42);
  const joint = (x, y, dir) => dowelJoint(b, { at: zs.map((z) => [x, y, z]), dir, d: 10, L: 60, seam: [[x, y, za + 3], [x, y, hp - 3]], label: 'apron–leg' });
  const apron = { visible: 'front', remark: '5 mm back from the outside of the legs; wax the top edge' };
  for (const s of [-1, 1]) {
    b.begin('End frame', 'two legs and an end apron with 3 dowels Ø10 and glue per end');
    for (const e of [-1, 1]) A.block('Leg', '70x70', [s > 0 ? xo - LEG : -xo, e > 0 ? yo - LEG : -yo, 0], [s > 0 ? xo : -xo + LEG, e > 0 ? yo : -yo + LEG, hp], { chamfer: { direction: [0, 0, -1], size: 4 } });
    A.block('End apron', '21x95', [s > 0 ? xa : -xa - T, -yo + LEG, za], [s > 0 ? xa + T : -xa, yo - LEG, hp], apron);
    for (const e of [-1, 1]) joint(s * (xa + T / 2), e * (yo - LEG), [0, e, 0]);
    b.end();
  }
  b.begin('Long aprons', 'two cross rails dowelled between the long aprons, then glued between the end frames in one go');
  for (const x of [-rx, rx]) A.block('Cross rail', '45x45', [x - 22.5, -ya, za], [x + 22.5, ya, za + 45], { remark: 'low between the long aprons; the battens pass over it' });
  for (const s of [-1, 1]) {
    A.block('Long apron', `${tl}x95`, [-xo + LEG, s > 0 ? ya : -ya - tl, za], [xo - LEG, s > 0 ? ya + tl : -ya, hp], apron);
    for (const x of [-rx, rx]) dowelJoint(b, { at: [-11, 11].map((d) => [x + d, s * ya, za + 22.5 + d / 2]), dir: [0, s, 0], L: 40, into: 13, seam: [[x - 18, s * ya, za + 22.5], [x + 18, s * ya, za + 22.5]], label: 'cross rail–long apron' });
    for (const e of [-1, 1]) joint(e * (xo - LEG), s * (ya + tl / 2), [e, 0, 0]);
  }
  b.end();
}

/** Boards side by side with battens under them. F: axes with u along the table, v across and z = 0 under the boards. */
function slab(c, F, { name, u0, u1, battens, remark }) {
  const { b, p, t, ya, rows } = c, yb = ya - RUN - 20;   // clear of runners and legs
  for (const q of rows) F.block(`${name} board`, p.topSection, [u0, q.a0, 0], [u1, q.a1, t], { visible: 'upper', glued: true, rip: q.rip, ripCuts: q.rip ? 1 : 0, remark });
  b.glue(rows.length - 1);
  for (const u of battens) {
    F.block('Batten', '21x43', [u, -yb, -BH], [u + BT, yb, 0], { remark: 'slotted holes, except in the middle; no glue', chamfer: { direction: [0, 1, -1], size: 12 } });
    for (const q of rows) {
      const y = (q.a0 + q.a1) / 2;
      if (Math.abs(y) < yb - 20) F.screw([u + BT / 2, y, -BH], [0, 0, 1], { through: BH, receive: t, insertion: 24, type: 'structuralScrew5', label: 'batten–top (from below, slotted, no glue)' });
    }
  }
}

/** One half of the top. */
function half(c, s) {
  const { p, b, A, hp, off, xa, travel } = c, F = A.sub({ o: [0, 0, hp], u: [s, 0, 0], v: [0, s, 0] });
  const last = Math.floor(xa - travel - BT - 15), battens = last > 200 ? [25, last] : [25];
  b.begin('Half of the top', 'boards glued into one panel, battens screwed on from below');
  slab(c, F, { name: 'Top', u0: off, u1: p.length / 2 + off, battens: battens.map((u) => u + off), remark: 'saw the pieces of one row one after the other from the same board: the grain then runs on' });
  b.end();
}

/** The leaves: between the halves, or standing behind the closed table. */
function leaves(c) {
  const { p, b, A, n, hp, t, off } = c, w = p.leaf;
  for (let i = 0; i < n; i++) {
    const F = off ? A.sub({ o: [-off + i * w, 0, hp] }) : axes(b, { o: [-w * (n / 2 - i) - 15 + i * 30, p.width / 2 + 150, p.width / 2], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] });
    b.newUnit();
    b.begin('Leaf', 'boards glued into one panel, two battens from below; loose');
    slab(c, F, { name: 'Leaf', u0: 0, u1: w, battens: [w * 0.22 - BT / 2, w * 0.78 - BT / 2], remark: 'rests on the long aprons' });
    b.end();
  }
  b.newUnit();
}

/** Extension runners: fixed member on the apron, moving members under the halves. */
function runners(c) {
  const { b, xo, ya, hp, off, n, p, xa } = c, L = Math.min(900, 2 * (xo - LEG) - 40), m = Math.min(L / 2 - 10, xa - c.travel - 30);
  c.runner = L;
  for (const s of [-1, 1]) {
    b.hardware({ id: 'tableRunner', pos: [0, s * ya, hp - 26], n: [0, -s, 0], as: [1, 0, 0], size: [L, 40, 13], colour: '#8d9195', label: 'table runner (fixed member)', explanation: `steel extension runner for a table with a fixed frame, opening at least ${n * p.leaf} mm, 45–50 kg per pair; with its screws: at most 16 mm long in the aprons` });
    for (const e of [-1, 1]) b.hardware({ id: 'tableRunner', count: 0, pos: [e * (off + 10 + m / 2), s * (ya - 13), hp - 20], n: [0, -s, 0], as: [1, 0, 0], size: [m, 38, 13], colour: '#a9adb0', label: 'table runner (moving member)' });
  }
}

/** Loose alignment dowels and catches at every seam. */
function joints(c) {
  const { p, b, A, n, off, hp, t, ya } = c, seams = off ? Array.from({ length: n + 1 }, (_, i) => -off + i * p.leaf) : [0], ys = [-0.38, -0.13, 0.13, 0.38].map((f) => f * p.width);
  for (const x of seams) {
    for (const y of ys) A.hole([x - 20, y, hp + t / 2], [1, 0, 0], { d: 10, L: 40, label: 'dowel Ø10 × 40, glued on one side only' });
    for (const s of [-1, 1]) b.hardware({ id: 'leafCatch', pos: [x, s * (ya - 90), hp], n: [0, 0, -1], as: [1, 0, 0], size: [48, 30, 8], colour: '#8d9195', label: 'leaf catch' });
  }
  b.article('woodDowel', (n + 1) * ys.length, 'Ø10 × 40 for the seams: glued on one side, the other side rounded and waxed');
  const more = 2 * (n + 1 - seams.length);
  if (more) b.article('leafCatch', more, 'for the seams of the leaves');
}

function finish(c) {
  const { p, b, t, xo, yo, hp, n, travel, off, runner, tl } = c, open = p.length + n * p.leaf, out = END + travel, seats = (L) => 2 * Math.max(1, Math.floor((L - 100) / 600)) + 2;
  const knee = Math.round(hp - APRON);
  if (knee < KNEE) b.message('warning', template('Only {n} mm under the apron: most adults need {min} mm for their knees. Choose a higher table.', { n: knee, min: KNEE }));
  b.bending({ name: 'End of the pulled-out half (someone leaning on it with 50 kg)', L: out, t, w: 420, P: 500, kind: 'cantilever' });
  b.bending({ name: 'Leaf (75 kg in the middle, on two battens)', L: 2 * c.ya, t: BH, w: BT, n: 2, P: 750 * 0.6 });
  b.bending({ name: 'Long apron (half of 150 kg in the middle)', L: 2 * (xo - LEG), t: APRON, w: tl, P: 750 });
  b.tilt({ name: 'someone leaning with 50 kg on the end of the pulled-out table', P: 500, armLoad: out, armWeight: xo, advice: 'A longer table or narrower leaves.' });
  b.message('info', 'Pull the halves apart with two people, one at each end, and close the catches before you put anything on the table. Do not sit or stand on the pulled-out ends, and keep fingers out of the gap when you close it.');
  const X = p.length / 2 + off, Y = p.width / 2;
  b.size('front', [-X, 0, p.height], [X, 0, p.height], 'h', 'upper', 0);
  b.size('front', [-xo, 0, 0], [xo, 0, 0], 'h', 'lower', 0);
  b.size('front', [-X, 0, 0], [-X, 0, p.height], 'v', 'left', 0);
  b.size('front', [xo - LEG, 0, 0], [xo - LEG, 0, knee], 'v', 'right', 0);
  b.size('side', [0, -Y, p.height], [0, Y, p.height], 'h', 'upper', 0);
  b.size('side', [0, -yo, 0], [0, yo, 0], 'h', 'lower', 0);
  b.infoLine('Closed', `${p.length} × ${p.width} mm, ${seats(p.length)} people`);
  b.infoLine('Pulled out', `${open} × ${p.width} mm, ${seats(open)} people; with one leaf ${p.length + p.leaf} mm`);
  b.infoLine('Ends', `${Math.round(out)} mm beyond the legs when pulled out: room for the knees of whoever sits at the head`);
  b.infoLine('Runners', `one pair, closed length ${runner} mm, opening ${n * p.leaf} mm or more`);
  b.infoLine('Knee room', `${knee} mm under the apron`);
  b.step('Buy the runners first: closed length, opening and height differ per make. Adjust the height of the fixed member to the instructions that come with them.');
  b.step('For every row of the top, saw a half, the leaves and the other half one after the other from the same board and number them: the grain then runs on over the seams. Use boards that are at least 20 mm longer than the whole row.');
  b.step(`Glue two halves and ${n === 1 ? 'one leaf' : 'two leaves'} from these pieces with the rows in the same order. Let them dry overnight, plane or sand them flat and saw the seams straight and square.`);
  b.step('Screw the battens under halves and leaves from below. Make the holes oval across the grain, except the middle ones, so the panels can shrink and swell.');
  b.step('Drill the dowel holes Ø10 in legs and aprons. Glue the two end frames (two legs and an end apron) and let them dry. Then glue the two cross rails between the long aprons and, while that glue is still wet, this frame between the two end frames. Check the diagonals and that the long aprons are parallel.');
  b.step('Lay the halves upside down on a blanket, pushed together, and put the frame on them upside down in the middle. Screw the fixed members of the runners inside the long aprons and the moving members under the halves.');
  b.step('Turn the table over with two people, wax the top edges of the aprons and try the runners. Drill the dowel holes in the seams with a dowel jig from the top side, glue the dowels in on one side only and round over the other end.');
  b.step('Put the leaves in and fit two catches under every seam. Number leaves and seams underneath. Sand the whole top in one go with the leaves in, then oil both faces. Store the leaves flat or upright in a dry room, so they stay as wide as the table.');
}
