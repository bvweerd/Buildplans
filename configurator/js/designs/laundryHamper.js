// Laundry sorter: a slatted box with two or three compartments, each with a bought cotton bag on four hooks, under one light
// lid. Posts in the corners and at the partitions, rails dowelled between them, slats screwed on from inside.
//  - nobody can be shut in: open slats all round (air), no catch, and a lid a child can push up (≤ 50 N, as for toy chests).
import { axes, distribution } from '../blocks/basis.js';
import { dowelJoint } from '../blocks/dowel.js';
import { gripHole, hinge, lid } from '../blocks/lid.js';
import { finishParameter, number } from '../blocks/parameters.js';
import { volume } from '../core/geo.js';

const P = 45, T = 21, RH = 69, GAP = 18, FLOOR = 60;        // post, boards, rail height, gap between slats, lowest rail
const LIFT = 50;                                            // N at the front edge: the most a lid may need (rule of thumb)

export default {
  id: 'laundryHamper', name: 'Laundry sorter with bags and lid', sv: 'Tvättsorterare med påsar och lock', category: 'Bathroom & sauna', outside: false,
  description: 'Airy slatted box of solid pine with two or three bought laundry bags, each in its own compartment, under one light lid.',
  parameters: [
    { id: 'bags', label: 'Number of bags', group: 'Layout', type: 'number', min: 2, max: 3, step: 1, defaultValue: 3, hint: 'for example white, coloured and dark' },
    number('bay', 'Width per bag', 300, 450, 350),
    number('depth', 'Depth', 350, 500, 400),
    number('height', 'Height', 600, 850, 750),
    finishParameter('lacquer'),
  ],
  groups: () => ['planed', 'structural'],
  fixMat: () => 'stainless_a2',
  build(p, b) {
    const A = axes(b), n = p.bags, L = n * p.bay + (n + 1) * P, X = L / 2, D = p.depth, Y = D / 2;
    const zTop = p.height - T;                              // underside of the lid
    const c = { p, b, A, n, L, X, D, Y, zTop, posts: Array.from({ length: n + 1 }, (_, i) => -X + i * (p.bay + P)) };
    ends(c);
    longSides(c);
    bags(c);
    const id = lidOf(c);
    finish(c, id);
  },
};

/** End frames (and partitions): two posts and the rails between them; the outer ones with slats. */
function ends(c) {
  const { b, A, Y, zTop, posts, n } = c, ya = -Y + P, ye = Y - P;
  posts.forEach((x, i) => {
    const side = i === 0 ? -1 : i === n ? 1 : 0;
    b.begin(side ? 'End frame' : 'Partition frame', side ? 'two posts, a top and a bottom rail with dowels, slats screwed on from inside' : 'two posts with a top rail and a bottom rail');
    for (const y of [-Y, ye]) A.block('Post', '45x45', [x, y, 0], [x + P, y + P, zTop]);
    const xr = side > 0 ? x + P - 2 * T : side < 0 ? x + T : x + 12;
    for (const z of [FLOOR, zTop - RH]) {
      A.block('End rail', '21x69', [xr, ya, z], [xr + T, ye, z + RH]);
      for (const [y, s] of [[ya, -1], [ye, 1]]) dowelJoint(b, { at: [18, 50].map((dz) => [xr + T / 2, y, z + dz]), dir: [0, s, 0], L: 40, into: 20, seam: [[xr + T / 2, y, z + 4], [xr + T / 2, y, z + RH - 4]], label: 'rail–post' });
    }
    if (side) slats(c, { along: 'y', from: ya, to: ye, face: side > 0 ? xr + T : xr, rail: side > 0 ? xr : xr + T, dir: side });
    b.end();
  });
}

/**
 * Vertical slats between the posts, on the outside of the rails, screwed from inside. along: the axis they are spread over;
 * face: the inner face of the slats on the other axis; rail: the inner face of the rails; dir: outward direction.
 */
function slats(c, { along, from, to, face, rail, dir }) {
  const { b, A, zTop } = c, n = Math.max(1, Math.round((to - from - GAP) / (43 + GAP))), gap = (to - from - n * 43) / (n + 1);
  for (let i = 0; i < n; i++) {
    const s = from + gap + i * (43 + gap), o0 = Math.min(face, face + dir * T), mid = s + 21.5;
    const at = (u, v, z) => (along === 'x' ? [u, v, z] : [v, u, z]);
    A.block('Slat', '21x43', at(s, o0, FLOOR - 20), at(s + 43, o0 + T, zTop), { visible: 'front', remark: 'round the edges' });
    for (const z of [FLOOR + RH / 2, zTop - RH / 2]) b.screw({ pos: at(mid, rail, z), dir: at(0, dir, 0), through: T, receive: T, insertion: 14, type: 'woodScrew', label: 'rail–slat (from inside)' });
  }
}

/** Front and back: rails between the posts per compartment, all glued in together, then the slats. */
function longSides(c) {
  const { b, A, Y, zTop, posts, n } = c, bays = [];
  b.begin('Front and back', 'rails of front and back dowelled between the frames in one go, slats screwed on from inside');
  for (const dir of [-1, 1]) {
    const face = dir * (Y - T), rail = face - dir * T;
    for (let i = 0; i < n; i++) {
      const x0 = posts[i] + P, x1 = posts[i + 1];
      for (const z of [FLOOR, zTop - RH]) {
        A.block('Long rail', '21x69', [x0, Math.min(face, rail), z], [x1, Math.max(face, rail), z + RH]);
        for (const [x, s] of [[x0, -1], [x1, 1]]) dowelJoint(b, { at: [18, 50].map((dz) => [x, (face + rail) / 2, z + dz]), dir: [s, 0, 0], L: 40, into: 20, seam: [[x, (face + rail) / 2, z + 4], [x, (face + rail) / 2, z + RH - 4]], label: 'rail–post' });
      }
      bays.push({ along: 'x', from: x0, to: x1, face, rail, dir });
    }
  }
  for (const bay of bays) slats(c, bay);
  hingePacking(c);
  b.end();
}

/** Fills the gap between two slats at the back where a hinge comes, so that all its screws hit wood. */
function hingePacking(c) {
  const { b, A, Y, zTop, posts, n, p } = c, m = Math.max(1, Math.round((p.bay - GAP) / (43 + GAP))), gap = (p.bay - m * 43) / (m + 1);
  const left = posts[0] + P + gap + 43, right = posts[n] - gap - 43 - gap;
  for (const x of [left, right]) {
    A.block('Hinge packing', '21x43', [x, Y - T, zTop - RH], [x + gap, Y, zTop], { rip: gap, ripCuts: 1, remark: 'between two slats, flush with them: the hinge comes over it' });
    for (const dz of [18, 51]) b.screw({ pos: [x + gap / 2, Y - 2 * T, zTop - dz], dir: [0, 1, 0], through: T, receive: T, insertion: 14, type: 'woodScrew', label: 'rail–hinge packing (from inside, + glue)' });
  }
  c.hingeX = [left + gap / 2, right + gap / 2];
}

/** The bought bags with their hooks in the top rails. */
function bags(c) {
  const { b, p, zTop, posts, n, Y } = c, depth = 2 * (Y - 2 * T) - 10, high = Math.min(600, zTop - FLOOR - 60);
  c.bagH = high;
  for (let i = 0; i < n; i++) {
    const x0 = posts[i] + P + 12, x1 = posts[i + 1] - 12, z1 = zTop - 45;
    for (const y of [-(Y - 2 * T), Y - 2 * T]) for (const x of [x0 + 30, x1 - 30]) b.hardware({ id: 'hookSmall', pos: [x, y, zTop - 30], n: [0, -Math.sign(y), 0], as: [0, 0, 1], size: [40, 20, 20], label: 'hook for the bag', explanation: 'on the inside of the front and back rail, four per bag', shape: false });
    b.cladding({ name: 'Laundry bag', poly: [[x0, -depth / 2, z1 - high], [x1, -depth / 2, z1 - high], [x1, depth / 2, z1 - high], [x0, depth / 2, z1 - high]], n: [0, 0, 1], as: [1, 0, 0], t: high, colour: ['#e9e4d8', '#9fb4c7', '#5d6470'][i % 3], kg: 0 });
  }
  b.article('laundryBag', n, `cotton bag with loops, at least ${Math.round(p.bay - 24)} × ${Math.round(depth)} mm at the top, ± ${high} mm high`);
}

/** Lid of boards on two or three ledges, two hinges at the back. */
function lidOf(c) {
  const { b, A, X, Y, zTop, posts, n } = c;
  const id = b.begin('Lid', 'boards on ledges, screwed from below; grip hole in the front board');
  const boards = distribution(-Y - 12, Y, 95, 3, 'equal');
  const ledges = Array.from({ length: n }, (_, i) => posts[i] + P + (c.p.bay - 69) / 2);
  lid(A, { size: '21x95', s: [-X, X], boards, surface: zTop, ledges, kv: [-Y + P + 3, Y - P - 3], ledgeSize: '21x69', flat: true, ledgeName: 'Lid ledge' });
  gripHole(A, { pos: [0, boards[0].a0 + 30, zTop + T], L: T, double: true });
  b.end();
  for (const x of c.hingeX) hinge(b, { pos: [x, Y, zTop], n: [0, 1, 0], as: [1, 0, 0], hingeAxis: [1, 0, 0], group: 'lid', explanation: 'on the back: one leaf on the edge of the lid, one on two slats with the packing between them' });
  for (const s of [-1, 1]) b.hardware({ id: 'lidStay', count: s > 0 ? 1 : 0, pos: [s * (X - 2 * T), Y - P - 90, zTop - 35], n: [-s, 0, 0], as: [0, 1, 0], size: [140, 25, 4], label: 'lid stay (gas strut)', explanation: 'holds the lid open and lowers it slowly; choose a light one for a lid of this weight' });
  return id;
}

function finish(c, id) {
  const { p, b, L, D, X, Y, n, zTop } = c, H = p.height;
  const kgLid = b.parts.filter((d) => d.assembly?.includes(id)).reduce((t, d) => t + volume(d) * 1e-9 * b.cat.density(d.group), 0);
  const lift = Math.round((kgLid * 9.81) / 2);
  if (lift > LIFT) b.message('error', `The lid needs ${lift} N to lift at the front, more than a child can manage (${LIFT} N): choose fewer or narrower bags.`);
  b.infoLine('Lid', `${Math.round(kgLid * 10) / 10} kg, ${lift} N to lift at the front (at most ${LIFT} N, so a child can get out); no catch, open slats all round`);
  b.message('info', 'Do not add a lock or a catch, and do not close up the slats: a child who climbs in must be able to push the lid up and breathe. Keep damp laundry out: hang it to dry first.');
  b.bending({ name: 'Top rail with a full bag (10 kg)', L: p.bay, t: T, w: RH, P: 0.625 * 5 * 9.81, duration: 'long' });
  b.tilt({ name: 'leaning on the open lid', P: 100, armLoad: T + 40, armWeight: D / 2, advice: 'A deeper sorter.' });
  b.size('front', [-X, 0, H], [X, 0, H], 'h', 'upper', 0);
  b.size('front', [-X + P, 0, 0], [-X + P + p.bay, 0, 0], 'h', 'lower', 0);
  b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
  b.size('side', [0, -Y, zTop], [0, Y, zTop], 'h', 'upper', 0);
  b.infoLine('Outside dimension (W × D × H)', `${L} × ${D + 12} × ${H} mm`);
  b.infoLine('Bags', `${n}, ± ${Math.round(((p.bay - 24) * (D - 4 * T - 10) * c.bagH) / 1e6)} litres each`);
  b.step('Cut posts, rails and slats to length, round over the edges and sand everything before assembly.');
  b.step('Drill the dowel holes with a jig. Glue the end and partition frames first: two posts with their rails; then join them with all front and back rails at the same time. Check the diagonals.');
  b.step('Screw the slats on from inside, evenly spaced with a spacer block, flush at the top with the posts. At the back glue the two hinge packings in the gaps where the hinges come.');
  b.step('Lid: screw the ledges under the boards with 3 mm between them, drill and saw the grip hole, and hinge it at the back.');
  b.step('Varnish all sides, screw in the hooks and hang the bags.');
}
