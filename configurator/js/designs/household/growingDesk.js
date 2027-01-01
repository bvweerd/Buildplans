// Desk that grows with the child: the top hangs in a frame with four legs that slide along four fixed posts. Two carriage bolts
// per post through a row of holes set the height, in steps of 40 mm.
import { axes, cornerCleat, distribution } from '../../blocks/basis.js';
import { dowelRail } from '../../blocks/dowelRail.js';
import { finishParameter, number } from '../../blocks/parameters.js';

const S = 45, W = 70, TOP = 21, OV = 20;                    // posts and legs 45 × 70; overhang of the top
const LOW = 520, STEP = 40, ROWS = 10, APART = 3;           // lowest top, pitch of the holes, holes per post, holes between the two bolts
const Z0 = 70, POST = 480, FREE = 30, APRON = 69;           // lowest hole, height of the posts, leg above the floor when lowest
const UPPER = 325;                                          // upper rails: under the aprons of the lowest top
const END = 10;                                             // cleats this much shorter: their screws clear of the dowels in the aprons
// table heights of EN 1729-1 and the body length they are for
const SIZES = [[530, 108, 121], [590, 119, 142], [640, 133, 159], [710, 146, 176], [760, 159, 188]];

export default {
  id: 'growingDesk', name: 'Desk that grows with the child', sv: 'Växande skrivbord', category: 'Bedroom & kids\' room', outside: false,
  description: 'Solid pine desk from the first drawings to secondary school: eight bolts in a row of holes set the top between 520 and 760 mm, in steps of 40 mm.',
  parameters: [
    number('width', 'Width', 800, 1300, 1000),
    number('depth', 'Depth', 500, 700, 600),
    number('height', 'Height', LOW, LOW + 6 * STEP, 640, { step: STEP, hint: 'set it again when the child has grown: the elbows level with the top' }),
    finishParameter('furnitureOil'),
  ],
  groups: () => ['structural', 'planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const k = { p, b, A: axes(b), X: p.width / 2 - OV, Y: p.depth / 2 - OV, H: p.height, zt: p.height - TOP, i: Math.round((p.height - LOW) / STEP) };
    fixedFrame(k); slidingFrame(k); top(k); bolts(k); finish(k);
  },
};

/** Two sides of posts and rails, and two stretchers between them at the rear. */
function fixedFrame(k) {
  const { b, A, X, Y } = k, xi = X - S;
  for (const s of [-1, 1]) {
    const x = s < 0 ? -X : xi;
    b.begin('Side', 'two posts with a rail above and below, dowels and glue', { perKind: true });
    for (const [name, z] of /** @type {[string, number][]} */ ([['Bottom side rail', FREE + 30], ['Top side rail', UPPER]])) dowelRail(A, { name, size: '45x95', from: [x, -Y + W, z], to: [x + S, Y - W, z + 95], along: 'v', L: 60, label: 'side rail–post', extra: { visible: 'front' } });
    for (const y of [-Y, Y - W]) A.block('Post', '45x70', [x, y, 0], [x + S, y + W, POST], { remark: `${ROWS} holes Ø9 every ${STEP} mm, the lowest at ${Z0} mm; round the edges` });
    b.end();
  }
  const y = Y - W - 60;   // clear of the dowels of the side rails
  b.begin('Stretchers', 'between the sides, in front of the rear legs', { perKind: true });
  for (const z of [FREE + 30, UPPER]) dowelRail(A, { name: 'Stretcher', size: '21x95', from: [-xi, y, z], to: [xi, y + 21, z + 95], label: 'stretcher–side rail' });
  b.end();
}

/** Four legs inside the posts with aprons between them; the top lies on it. */
function slidingFrame(k) {
  const { A, b, X, Y, zt, i } = k, xa = X - S, xi = xa - S, z0 = FREE + i * STEP, za = zt - APRON;
  b.begin('Sliding frame with top', 'four legs with aprons between them, dowels and glue, and the top; slides between the posts', { apart: true });
  for (const s of [-1, 1]) {
    const x = s < 0 ? -xa : xi;
    dowelRail(A, { name: 'Side apron', size: '21x69', from: [x + 12, -Y + W, za], to: [x + 33, Y - W, zt], along: 'v', label: 'apron–sliding leg' });
    for (const y of [-Y, Y - W]) A.block('Sliding leg', '45x70', [x, y, z0], [x + S, y + W, zt], { remark: `holes Ø9 at ${Z0 - FREE} and ${Z0 - FREE + APART * STEP} mm from the lower end` });
  }
  k.cleats = [];
  for (const s of [-1, 1]) {
    const y = s < 0 ? -Y + 25 : Y - 46, side = -s;
    dowelRail(A, { name: 'Long apron', size: '21x69', from: [-xi, y, za], to: [xi, y + 21, zt], label: 'apron–sliding leg', extra: { visible: 'front' } });
    k.cleats.push(cornerCleat(A, { u0: -xi + END, u1: xi - END, v: s < 0 ? y + 21 : y, side, z: zt, outside: false, receive: 21, label: 'corner cleat–apron (+ glue)' }));
  }
  const E = A.sub({ u: [0, 1, 0], v: [1, 0, 0] });
  k.ends = [-1, 1].map((s) => cornerCleat(E, { u0: -Y + W + END, u1: Y - W - END, v: s * (xi + 12), side: -s, z: zt, outside: false, receive: 21, label: 'corner cleat–apron (+ glue)' }));
}

/** Glued top, screwed on from below: the front edge fixed, at the ends and the rear through slots, so the wood can move. */
function top(k) {
  const { p, b, A, X, Y, zt, H } = k, x = p.width / 2, y = p.depth / 2, xi = X - 2 * S;
  const boards = distribution(-y, y, 118, 0, 'equal'); let slots = 0;
  for (const q of boards) {
    A.block('Top board', '21x118', [-x, q.a0, zt], [x, q.a1, H], { visible: 'upper', glued: true, rip: q.rip, ripCuts: q.rip ? 1 : 0, remark: 'glued; round the corners (r 20) and all edges' });
    const lo = Math.max(q.a0, -Y + W + END) + 14, hi = Math.min(q.a1, Y - W - END) - 14;
    if (hi >= lo) for (const c of k.ends) for (const v of hi - lo > 30 ? [lo, hi] : [(lo + hi) / 2]) { c.lower(v, { receive: TOP, label: 'corner cleat–top (from below, washer in a slot)' }); slots++; }
  }
  b.glue(2 * (boards.length - 1));
  const n = Math.max(3, Math.ceil((2 * xi) / 300));
  for (const [j, c] of k.cleats.entries()) for (let i = 0; i < n; i++) c.lower(-xi + 50 + (i * (2 * xi - 100)) / (n - 1), { receive: TOP, label: j ? 'corner cleat–top (from below, washer in a slot)' : 'corner cleat–top (from below)' });
  b.article('washer5', slots + n, 'under the screws in the slots of the corner cleats');
  b.end();
}

/** Two bolts per post; the other holes of the row stay open. */
function bolts(k) {
  const { b, X, Y, i } = k;
  for (const s of [-1, 1]) for (const y of [-Y + W / 2, Y - W / 2]) for (let n = 0; n < ROWS; n++) {
    const pos = [s * X, y, Z0 + n * STEP], dir = [-s, 0, 0];
    if (n === i || n === i + APART) b.bolt({ pos, dir, clamp: 2 * S, d: 8, label: 'post–sliding leg (sets the height)' });
    else b.hole({ pos, dir, d: 9, L: S, label: 'hole Ø9 for another height', shown: true });
  }
}

/** Strength, sizes, heights for the child, and the steps. */
function finish(k) {
  const { p, b, X, Y, H, zt } = k, xi = X - 2 * S, knee = zt - APRON, W0 = p.width, D = p.depth;
  const fits = SIZES.reduce((m, q) => (Math.abs(q[0] - H) < Math.abs(m[0] - H) ? q : m));
  b.bending({ name: 'Long apron (child of 50 kg sitting on the edge)', L: 2 * xi, t: APRON, w: 21, n: 1, P: 500 });
  b.tilt({ name: 'child of 50 kg sitting on the front edge', P: 500, armLoad: OV, armWeight: Y, advice: 'Make the desk deeper.' });
  b.size('front', [-W0 / 2, 0, H], [W0 / 2, 0, H], 'h', 'upper', 0);
  b.size('front', [-W0 / 2, 0, 0], [-W0 / 2, 0, H], 'v', 'left', 0);
  b.size('front', [X, 0, 0], [X, 0, POST], 'v', 'right', 0);
  b.size('side', [0, -D / 2, H], [0, D / 2, H], 'h', 'upper', 0);
  b.size('side', [0, -Y, Z0], [0, -Y, Z0 + STEP], 'v', 'left', 0);
  b.infoLine('Outside dimension (W × D × H)', `${W0} × ${D} × ${H} mm`);
  b.infoLine('Height of the top', `${LOW} to ${LOW + 6 * STEP} mm in steps of ${STEP} mm`);
  b.infoLine('This height suits', `a child of ${fits[1]}–${fits[2]} cm (EN 1729-1: table ${fits[0]} mm)`);
  b.infoLine('Knee room', `${2 * xi} mm wide, ${knee} mm high`);
  b.message('info', 'Heights and body lengths follow EN 1729-1 (school furniture). Check with the child on the chair: feet flat on the floor, shoulders low and the elbows level with the top.');
  b.message('info', 'Change the height with two people and an empty desk: one holds the top, the other moves the bolts. Always use all eight bolts and put the washers and nuts on the inside.');
  b.message('info', 'Finger tight is not enough: tighten the nuts with a spanner, and again after a month.');
  b.step('Cut posts, legs, rails, aprons and stretchers to length (cut-list) and round all edges the child touches.');
  b.step(`Make one drilling template: ${ROWS} holes every ${STEP} mm on the middle of the post, the lowest at ${Z0} mm. Drill all posts through it with Ø9, on a drill stand, so every height fits.`);
  b.step(`Drill the sliding legs with the same template: only the holes at ${Z0 - FREE} and ${Z0 - FREE + APART * STEP} mm from the lower end.`);
  b.step('Drill the dowel holes. Glue the two sides, then put the stretchers between them; check that the diagonals are equal.');
  b.step('Glue the sliding frame: legs with side aprons first, then the long aprons. Glue and screw the corner cleats to the aprons, flush with the top edge.');
  b.step('Glue the top from boards, sand it flat and round the corners. Do not glue it to the frame.');
  b.step(`The top grows and shrinks ± ${Math.round(k.p.depth * 0.005)} mm in depth with the seasons. Make slots of 6 × 12 mm, long side from front to rear, in the corner cleats at both ends and at the rear; round holes at the front. Screw the top on from below, with a washer in the middle of every slot, just so tight that it can slide.`);
  b.step('Oil or varnish everything. Lower the sliding frame between the posts, put the bolts in from the outside at the height you want and tighten them. Rub candle wax on the sliding faces.');
}
