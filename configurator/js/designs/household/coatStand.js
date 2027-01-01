// Free-standing coat stand: a post on a cross of two half-lapped feet with four knee braces, and round pegs at 45° glued into the post.
// A cross, not a tripod: with the same foot length the tipping line of a tripod lies a third closer to the post.
import { axes } from '../../blocks/basis.js';
import { knee } from '../../blocks/brace.js';
import { dowelJoint } from '../../blocks/dowel.js';
import { halfLap } from '../../blocks/halfLap.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { roundShape } from '../../blocks/roundShape.js';
import { ownWeight } from '../../blocks/wallHanging.js';

const POST = 70, H2 = POST / 2, FW = 45, FH = 70;           // post 70 × 70, feet 45 × 70 on edge
const KNEE = 170, PEG = 27, SUNK = 40, C45 = Math.SQRT1_2;  // leg of the brace; peg and how deep it goes into the post
const COAT = 3, GLIDE = 20;                                 // kg per coat; felt glide this far from the end of a foot
const SIDES = /** @type {[number, number][]} */ ([[1, 0], [-1, 0], [0, 1], [0, -1]]);

export default {
  id: 'coatStand', name: 'Coat stand (free-standing)', sv: 'Klädhängare, fristående', category: 'Living room', outside: false,
  description: 'Free-standing coat stand of solid wood on a cross-shaped foot, with thick round pegs at 45°, an umbrella holder and, if you like, low pegs for children.',
  parameters: [
    number('height', 'Height', 1500, 1900, 1750),
    number('foot', 'Length of the feet', 560, 800, 640, { hint: 'longer stands firmer; shops sell them from 350 mm, which tips easily' }),
    { id: 'pegs', label: 'Pegs at the top', group: 'Layout', type: 'number', min: 4, max: 10, step: 2, defaultValue: 8 },
    number('reach', 'Length of the pegs', 100, 160, 120, { group: 'Layout' }),
    { id: 'low', label: 'Four low pegs for children', group: 'Layout', type: 'tick', defaultValue: false },
    { id: 'umbrellas', label: 'Umbrella holder', group: 'Layout', type: 'tick', defaultValue: true },
    finishParameter('furnitureOil'),
  ],
  groups: () => ['structural', 'planed', 'dowelRod'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const R = p.foot / 2, k = { b, p, A: axes(b), R, H: p.height };
    foot(k);
    pegs(k);
    if (p.umbrellas) umbrellas(k);
    finish(k);
  },
};

/** Cross of two beams, the post on it and a brace on every side. */
function foot({ b, R, H }) {
  b.begin('Cross', 'two feet with a half lap, glued');
  const end = { chamfer: { direction: [0, 0, 1], size: 30 }, visible: 'upper' };
  const u = b.block({ name: 'Foot', section: '45x70', min: [-R, -FW / 2, 0], max: [R, FW / 2, FH], ...end });
  const v = b.block({ name: 'Foot', section: '45x70', min: [-FW / 2, -R, 0], max: [FW / 2, R, FH], ...end });
  halfLap(b, u, v, [0, 0, 0]);
  b.end();
  // the braces onto the post first: then all dowels into the feet point straight down
  b.begin('Post', 'the post with four braces, dowelled and glued; then set on the cross', { together: true });
  b.block({ name: 'Post', section: '70x70', min: [-H2, -H2, FH], max: [H2, H2, H], chamfer: { direction: [0, 0, 1], size: 12 }, remark: 'round the edges with sandpaper' });
  b.screw({ pos: [0, 0, 0], dir: [0, 0, 1], through: FH, receive: 300, insertion: 70, type: 'structuralScrew6', label: 'foot–post (from below, + glue)' });
  dowelJoint(b, { at: [[14, 0, FH], [-14, 0, FH]], dir: [0, 0, -1], d: 10, L: 60, into: 28, seam: [[-20, 0, FH], [20, 0, FH]], label: 'post–foot' });
  const h45 = 69 * Math.SQRT2, m = KNEE - h45 / 2;
  for (const [x, y] of SIDES) {
    const n = [Math.abs(y), Math.abs(x), 0], at = (d, z) => [x * d, y * d, z];
    knee(b, { name: 'Foot brace', size: '21x69', corner: at(H2, FH).map((c, i) => c - 10.5 * n[i]), post: [0, 0, 1], beam: [x, y, 0], r: KNEE, n });
    dowelJoint(b, { at: [m - 24, m + 24].map((z) => at(H2, FH + z)), dir: [-x, -y, 0], L: 40, into: 20, seam: [at(H2, FH + KNEE - h45 + 4), at(H2, FH + KNEE - 4)], label: 'brace–post' });
    dowelJoint(b, { at: [m - 24, m + 24].map((d) => at(H2 + d, FH)), dir: [0, 0, -1], L: 40, into: 20, seam: [at(H2 + KNEE - h45 + 4, FH), at(H2 + KNEE - 4, FH)], label: 'brace–foot' });
    b.hardware({ id: 'feltGlide', pos: at(R - GLIDE, 0), n: [0, 0, -1], as: [x, y, 0], size: [34, 34, 4], label: 'felt glide 34 × 34', colour: '#8a8378' });
  }
  b.end();
}

/** Pegs in pairs on opposite faces; every next pair is on the other two faces and 60 mm lower, so the holes never meet. */
function pegs(k) {
  const { p, H } = k, n = p.pegs / 2;
  for (let i = 0; i < n; i++) pair(k, H - 90 - i * 60 - Math.floor(i / 2) * 60, i % 2);
  if (p.low) for (const i of [0, 1]) pair(k, 980 - i * 60, i);
}

function pair({ b, p }, z, turned) {
  const h = PEG / 2, end = p.reach, c = h * Math.SQRT2;
  for (const s of [-1, 1]) {
    const at = (d, dz) => (turned ? [0, s * d, z + dz] : [s * d, 0, z + dz]), side = turned ? [-h, 0, 0] : [0, -h, 0];
    const poly = [[0, -c], [(end + h) * C45, (end + h) * C45 - c], [(end - h) * C45, (end - h) * C45 + c], [0, c]].map(([d, dz]) => at(H2 + d, dz).map((q, i) => q + side[i]));
    const n = turned ? [1, 0, 0] : [0, 1, 0], as = turned ? [0, s * C45, C45] : [s * C45, 0, C45];
    b.part({ name: 'Peg (round rod ø27)', section: '27x27', groups: ['dowelRod'], poly, n, as, length: p.reach + SUNK, remark: `saw both ends square; glued ${SUNK} mm deep in the post, round over the free end` });
    b.hole({ pos: at(H2, 0), dir: as.map((q) => -q), d: PEG, L: SUNK, label: `peg hole Ø${PEG} at 45°, ${SUNK} deep (glue)` });
    b.glueSeamLine(at(H2, -h), at(H2, h));
    b.glue(1);
  }
}

/** Frame of laths beside the post, above the corner between two feet, and a saucer for the drips on the floor. */
function umbrellas({ b, A }) {
  const T = 21, z0 = 520, z1 = z0 + 43, x0 = -H2, x1 = 205, y1 = -H2, y0 = -220;
  // the back first: behind the front lath there is no room for a drill
  A.block('Holder back', '21x43', [x0, y1 - T, z0], [x1, y1, z1]);
  for (const [x, z] of [[-6, z0 + 13], [22, z0 + 30]]) b.screw({ pos: [x, y1 - T, z], dir: [0, 1, 0], through: T, receive: POST, insertion: 35, type: 'woodScrew', label: 'umbrella holder–post (from inside the holder, + glue)' });
  b.glue(1);
  b.begin('Umbrella holder', 'two sides and a front, dowelled and glued, pushed onto the dowels of the back', { together: true });
  A.block('Holder front', '21x43', [x0, y0, z0], [x1, y0 + T, z1], { visible: 'front' });
  for (const x of [x0, x1 - T]) {
    A.block('Holder side', '21x43', [x, y0 + T, z0], [x + T, y1 - T, z1]);
    for (const [y, d] of [[y0 + T, -1], [y1 - T, 1]]) dowelJoint(b, { at: [12, 31].map((z) => [x + T / 2, y, z0 + z]), dir: [0, d, 0], d: 6, L: 30, into: 12, seam: [[x + T / 2, y, z0 + 3], [x + T / 2, y, z1 - 3]], label: 'holder side–front/back' });
  }
  b.end();
  roundShape(b, 'Saucer for the drips', [118, -118, 0], 2, 85, 25, '#8d9499');
  b.article('dripSaucer', 1, 'between two feet, under the umbrella holder');
}

function finish(k) {
  const { b, p, R, H } = k, line = (R - GLIDE) * C45, kg = ownWeight(b), n = p.pegs + (p.low ? 4 : 0);
  const hang = H2 + p.reach * C45, coats = 4 * COAT;                 // all coats on one side hang this far from the middle
  b.bending({ name: 'Peg (heavy bag, 10 kg)', L: p.reach, t: PEG, w: PEG, round: true, P: 100, kind: 'cantilever', duration: 'long' });
  b.bending({ name: 'Post (pulling a coat off, 10 kg sideways)', L: H - FH - KNEE, t: POST, w: POST, P: 100, kind: 'cantilever' });
  if (hang >= line) b.message('error', 'The pegs reach past the feet: coats on one side pull it over. Choose longer feet or shorter pegs.');
  // four coats on one side, and somebody brushes past: 1 kg sideways at the top peg; the coats hang inside the tipping line and help a little
  b.tilt({ name: 'four coats on one side and a push at the top', P: 10, armLoad: H - 90, armWeight: line, extraKg: Math.max(0, (coats * (line - hang)) / line), advice: 'Longer feet or a lower stand.' });
  const push = (weight, arm) => (weight * arm) / (H - 90);
  b.infoLine('Outside dimension (W × D × H)', `${p.foot} × ${p.foot} × ${H} mm`);
  b.infoLine('Pegs', `${n}, each for one or two coats of ± ${COAT} kg`);
  b.infoLine('Weight of the stand', `± ${Math.round(kg)} kg`);
  b.infoLine('Tips over at a push at the top of', `± ${push(kg, line).toFixed(1)} kg empty, ± ${push(kg + p.pegs * COAT, line).toFixed(1)} kg with a coat on every top peg`);
  b.message('info', 'Hang the coats evenly round the post and put heavy bags on the floor. No free-standing coat stand survives a child that climbs or hangs on it: with toddlers, choose hooks on the wall, or stand it in a corner and screw the post to the wall with one bracket.');
  b.size('front', [-R, 0, 0], [R, 0, 0], 'h', 'lower', 0);
  b.size('front', [-R, 0, 0], [-R, 0, H], 'v', 'left', 0);
  b.size('front', [R, 0, 0], [R, 0, H - 90], 'v', 'right', 0);
  b.size('side', [0, -R, 0], [0, R, 0], 'h', 'lower', 0);
  b.step('Saw the half laps in the middle of both feet: a notch of 45 × 35 mm, one from above and one from below. Saw to the line, chisel out the rest and glue the cross flat on the table.');
  b.step(`Mark the pegs on the post: two opposite faces per height. Drill Ø${PEG} at 45°, ${SUNK} mm deep, with a Forstner bit along a block sawn at 45°.`);
  b.step('Drill the dowel holes for the braces with a jig or dowel points. Glue the four braces to the post, flush with its lower end, and let them dry.');
  b.step('Lower the post with its braces onto the cross: all dowels point straight down. Drive the long screw from below and check that it stands plumb from two sides.');
  b.step('Round over the free ends of the pegs, sand them and glue them in. Wipe off the glue at once.');
  if (p.umbrellas) b.step('Glue and screw the back of the umbrella holder to the post, then glue its sides and front onto it. Put the saucer between two feet.');
  b.step('Stick the felt glides under the ends of the feet; when it wobbles, put a second one under the short foot.');
}
