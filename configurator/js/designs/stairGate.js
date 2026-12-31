// Stair gate for children and dogs: a post on each wall, a leaf with round bars let into two rails, a stop strip on the stair
// side so it only opens onto the landing, and two spring bolts that have to be drawn back together.
// Sizes: height at least 650 and bars at most 65 mm apart (EN 1930 as quoted by sanier.de), 25–50 mm under the gate
// (KidsHealth), read 2026-12-31; this design stays inside them. The norm itself was not available.
import { axes } from '../blocks/basis.js';
import { dowelJoint } from '../blocks/dowel.js';
import { finishParameter, number } from '../blocks/parameters.js';

const S = 45, LATCH = 70, BAR = 27, LET_IN = 22, UNDER = 40;  // posts and rails; latch stile; bars; gap above the floor
const PLAY = { hinge: 3, latch: 5 }, FREE = 650;             // finger gaps stay under 7 mm; height above the highest foothold
const GAP = { child: 60, small: 40 };

export default {
  id: 'stairGate', name: 'Stair gate for children and dogs', sv: 'Trappgrind för barn och hund', category: 'Stairs, walls & floors', outside: false,
  description: 'Solid pine safety gate with round bars, screwed to the wall or newel post. It opens onto the landing only and has two spring bolts that have to be drawn back together.',
  parameters: [
    number('opening', 'Width between the walls', 600, 1100, 800, { step: 5, hint: 'measure at the floor, halfway up and at the top; fill in the smallest' }),
    number('height', 'Height', 750, 1100, 800, { hint: '800 for a child up to 2 years, 1000 or more for a big dog that jumps' }),
    { id: 'bars', label: 'Bars for', group: 'Layout', type: 'choice', defaultValue: 'child', options: [{ value: 'child', label: 'children and dogs (gaps up to 60 mm)' }, { value: 'small', label: 'puppies, small dogs and cats too (gaps up to 40 mm)' }] },
    { id: 'hinge', label: 'Hinges on the', group: 'Layout', type: 'choice', defaultValue: 'left', options: [{ value: 'left', label: 'left' }, { value: 'right', label: 'right' }], hint: 'seen from the landing; best on the side of a solid wall' },
    { id: 'fixing', label: 'Screwed to', group: 'Layout', type: 'choice', defaultValue: 'walls', options: [{ value: 'walls', label: 'a wall on both sides' }, { value: 'newel', label: 'a wall at the hinges, a newel post at the bolts' }] },
    { id: 'selfClosing', label: 'Self-closing hinges', group: 'Options', type: 'tick', defaultValue: false, hint: 'the gate swings shut, but you still have to let the bolts snap in' },
    finishParameter('lacquer'),
  ],
  groups: () => ['structural', 'planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const A = axes(b, { u: [p.hinge === 'left' ? 1 : -1, 0, 0] }), X = p.opening / 2, H = p.height;
    // u runs from the hinges to the bolts, v = 0 is the middle of posts and leaf, the stairs are at +v
    const c = { p, b, A, X, H, a: -X + S + PLAY.hinge, e: X - S - PLAY.latch };
    surroundings(c); posts(c); leaf(c); finish(c);
  },
};

/** Strips of wall or the newel post, for orientation only; narrow, so they do not hide the gate. */
function surroundings({ p, b, A, X, H }) {
  const box = (name, u0, u1, v, h, colour) => b.cladding({ name, poly: [A.p(u0, -v, 0), A.p(u1, -v, 0), A.p(u1, v, 0), A.p(u0, v, 0)], n: [0, 0, 1], as: [0, 1, 0], t: h, colour, kg: 0 });
  box('Wall (yours)', -X - 30, -X, 35, H + 60, '#e4e1da');
  if (p.fixing === 'newel') box('Newel post (yours)', X, X + 90, 45, H + 250, '#b98d5b');
  else box('Wall (yours)', X, X + 30, 35, H + 60, '#e4e1da');
}

/** A post against each wall, four countersunk screws each; the stop strip on the latch post. */
function posts(c) {
  const { p, b, A, X, H } = c, h = S / 2, zs = [90, 0.36 * H, 0.64 * H, H - 70];
  for (const s of [-1, 1]) {
    if (s > 0) { b.newUnit(); b.begin('Latch post', 'post with the stop strip dowelled and glued on; the gate closes against it'); }
    const u = s < 0 ? -X : X - S, newel = s > 0 && p.fixing === 'newel';
    A.block(s < 0 ? 'Hinge post' : 'Latch post', '45x45', [u, -h, 0], [u + S, h, H], { remark: 'round over the free edges (r 5) and the top' });
    for (const z of zs) A.hole([s * (X - S), 0, z], [s, 0, 0], { d: 6, L: S, label: newel ? 'screw 6 × 80 into the newel post, countersunk and plugged' : 'wall: screw 6 × 120 into a stud (masonry: frame plug 8 × 120), countersunk and plugged' });
    b.article('houseScrew6', 4, 'posts to the wall or newel post');
    if (s < 0) continue;
    const u0 = X - S - PLAY.latch - 14, z1 = H - 190;
    A.block('Stop strip', '21x43', [u0, h, 60], [u0 + 43, h + 21, z1], { visible: 'front', remark: 'on the stair side; round over the edges (r 5)' });
    const ug = u0 + 19 + 12, n = Math.ceil((z1 - 60) / 180);
    dowelJoint(b, { at: Array.from({ length: n }, (_, i) => A.p(ug, h, 60 + 40 + (i * (z1 - 60 - 80)) / (n - 1))), dir: A.d(0, 1, 0), d: 8, L: 30, into: 14, seam: [A.p(ug, h, 65), A.p(ug, h, z1 - 5)], label: 'stop strip–post' });
    b.end();
  }
}

/** The leaf: stiles, two rails, round bars; hinges at the landing side, two spring bolts on the stair side. */
function leaf(c) {
  const { p, b, A, H, a, e } = c, h = S / 2, u0 = a + S, u1 = e - LATCH, w = u1 - u0, max = GAP[p.bars];
  const n = Math.ceil((w - max) / (BAR + max) - 1e-6), g = (w - n * BAR) / (n + 1), rails = [[UNDER, UNDER + S], [H - S, H]];
  Object.assign(c, { n, g, w, top: rails[0][1] });
  b.newUnit();
  b.begin('Gate leaf', 'round bars glued into two rails, stiles with dowels; no nail or screw to come loose');
  A.block('Hinge stile', '45x45', [a, -h, UNDER], [u0, h, H], { remark: 'round over all edges (r 5)' });
  A.block('Latch stile', '45x70', [u1, -h, UNDER], [e, h, H], { remark: 'round over all edges (r 5)' });
  for (const [i, [z0, z1]] of rails.entries()) {
    A.block(i ? 'Top rail' : 'Bottom rail', '45x45', [u0, -h, z0], [u1, h, z1], { remark: `${n} holes Ø${BAR}, ${LET_IN} mm deep; drill both rails clamped together` });
    for (const [u, s] of [[u0, -1], [u1, 1]]) dowelJoint(b, { at: [z0 + 12, z0 + 33].map((z) => A.p(u, 0, z)), dir: A.d(s, 0, 0), d: 10, L: 60, into: 30, seam: [A.p(u, 0, z0 + 3), A.p(u, 0, z1 - 3)], label: 'rail–stile' });
  }
  const zb = rails[0][1], zt = rails[1][0], r = BAR / 2;
  for (let i = 0; i < n; i++) {
    const m = u0 + g + r + i * (BAR + g);
    A.part('Bar (round rod Ø27)', '27x27', [[m - r, -r, zb], [m + r, -r, zb], [m + r, -r, zt], [m - r, -r, zt]], [0, 1, 0], [0, 0, 1], { groups: ['dowelRod'], length: zt - zb + 2 * LET_IN, remark: `goes ${LET_IN} mm into both rails, glued` });
    for (const [z, d] of [[zb, -1], [zt, 1]]) {
      A.hole([m, 0, z - d * 5], [0, 0, d], { d: 6, L: LET_IN + 5, label: `centre line of the hole Ø${BAR}, ${LET_IN} deep (+ glue)` });
      b.glueSeamLine(A.p(m - r, 0, z), A.p(m + r, 0, z));
    }
  }
  b.glue(Math.ceil(n / 2));
  const hinge = p.selfClosing ? { id: 'springHinge100', size: [100, 36, 3], label: 'spring hinge 100' } : { id: 'hinge75', size: [75, 36, 3], label: 'hinge 75' };
  for (const z of [UNDER + 85, H - 85]) b.hardware({ ...hinge, pos: A.p(a, -h + 18, z), n: A.d(-1, 0, 0), as: [0, 0, 1], hingeAxis: [0, 0, 1], pin: A.p(a - 1.5, -h - 3, z), explanation: 'let into the stile, knuckle on the landing side; screws 4 × 30' });
  for (const z of [H - 50, H - 135]) {
    b.hardware({ id: 'springBolt80', pos: A.p(e - 34, h, z), n: A.d(0, 1, 0), as: A.d(1, 0, 0), size: [62, 34, 9], label: 'spring bolt', explanation: 'on the stair side, away from the child; the knobs 85 mm apart, so one adult hand draws both; the keepers on the latch post' });
    b.cladding({ name: 'Keeper of the bolt', poly: [A.p(c.X - S + 3, h, z - 17), A.p(c.X - S + 25, h, z - 17), A.p(c.X - S + 25, h, z + 17), A.p(c.X - S + 3, h, z + 17)], n: A.d(0, 1, 0), as: [0, 0, 1], t: 14, colour: '#3a3f44', kg: 0 });
  }
  b.end();
}

/** Strength, warnings, sizes and steps. */
function finish(c) {
  const { p, b, A, X, H, n, g, w, top, a, e } = c, r = Math.round;
  b.bending({ name: 'Top rail (40 kg pushing against the middle)', L: w, t: S, w: S, P: 400 });
  // glued in at both ends: half the moment of a loose bar, so half the span; 140 N is the force of the shaking test (which.co.uk)
  b.bending({ name: 'Bar (child shaking it with 140 N)', L: (H - S - top) / 2, t: BAR, w: BAR, P: 140, round: true });
  b.message('warning', 'Not a certified product: the sizes follow what is published about EN 1930, but nobody has tested this gate. Stay with a small child near the stairs, and take the gate away when the child starts to climb it, at ± 2 years.');
  b.message('warning', 'At the top of the stairs a gate has to be screwed to the wall, never clamped: a clamped gate can come loose, and its threshold is something to trip over. Stand it on the landing, not on the first step, and let it open onto the landing only.');
  b.message('info', p.fixing === 'newel' ? 'Newel post: use it only when it is solid wood of at least 70 mm and does not move when you pull it hard. A baluster or a hollow post does not hold a gate.' : 'Screw into studs or masonry. Plasterboard alone does not hold a gate: no stud there, then first screw a board 45 × 95 to the studs on either side.');
  b.message('info', 'Keep chests, plants and toys a metre away from the gate: with something to stand on, the height is worth nothing. Pull at the gate every month and tighten the screws.');
  b.message('info', 'Use a lacquer or oil that is safe for toys (EN 71-3), and let it harden before the child can get at it: children chew the top rail.');
  if (p.selfClosing) b.message('info', 'Self-closing hinges swing the gate shut, but the bolts only snap in when you draw them back and push the gate against the strip. A gate that stands against its bolts is not closed.');
  if (H < 1000) b.message('info', 'A big dog jumps over 800 mm: choose at least 1000 mm for it.');
  b.size('front', A.p(-X, 0, H), A.p(X, 0, H), 'h', 'upper', 0);
  b.size('front', A.p(a, 0, 0), A.p(e, 0, 0), 'h', 'lower', 0);
  const [near, far] = p.hinge === 'left' ? [/** @type {'left'} */ ('left'), /** @type {'right'} */ ('right')] : [/** @type {'right'} */ ('right'), /** @type {'left'} */ ('left')];
  b.size('front', A.p(-X, 0, 0), A.p(-X, 0, H), 'v', near, 0);
  b.size('front', A.p(X, 0, 0), A.p(X, 0, UNDER), 'v', far, 0);
  b.size('front', A.p(X, 0, top), A.p(X, 0, H), 'v', far, 0);
  b.infoLine('Outside dimension', `${2 * X} × ${H} × ${S + 21} mm`);
  b.infoLine('Gate leaf', `${r(e - a)} × ${H - UNDER} × ${S} mm, ${r(e - a - 6)} mm clear to walk through`);
  b.infoLine('Openings', `${r(g)} mm between ${n} bars (at most 65), ${UNDER} mm under the gate`);
  b.infoLine('Height above the bottom rail', `${H - top} mm (at least ${FREE}): the bottom rail is the only foothold`);
  b.step('Measure the opening at three heights. When the walls are not parallel, put a tapered packer behind a post. Saw a notch in the posts for the skirting board, or cut the skirting board away there.');
  b.step(`Clamp both rails together and mark ${n} holes, ${r(g + BAR)} mm centre to centre. Drill them ${LET_IN} mm deep with a Forstner bit Ø${BAR}, with a depth stop; try the bit on a scrap piece first.`);
  b.step('Round over all edges (r 5) and sand everything before you glue. Glue the bars into the bottom rail, set the top rail on them, then dowel and glue the stiles on. Check the diagonals and clamp until dry.');
  b.step('Dowel and glue the stop strip to the latch post. Lacquer all parts and let them harden.');
  b.step('Screw the hinge post plumb to the wall. Hang the leaf with 40 mm underneath: lay two scraps on the floor. Hold the latch post against the leaf with 5 mm play, check that the leaf lies against the strip over its whole height and screw the post on.');
  b.step('Screw the two bolts on the stair side and the keepers on the post. Glue wooden plugs over the screws in the posts.');
  b.step('Test it: push and pull hard at the top, at the bottom and at the bolts. Nothing may give way, and one bolt alone has to hold the gate shut.');
}
