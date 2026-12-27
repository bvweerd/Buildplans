// Drying frame (torkställning): two posts in concrete with double arms and a beam between their tops. The pull of the lines goes
// through the beam from post to post, so it does not bend the posts.
import { knee } from '../blocks/brace.js';
import { digIn, groundPost } from '../blocks/groundPost.js';
import { finishParameter, fixMatParameter, number } from '../blocks/parameters.js';
import { bendingStrength, GAMMA_D } from '../core/strength.js';

const PW = 95, AT = 45, BH = 145;
/** Wet washing on one line (N per metre) and the sag the lines are tightened to, as a share of their length. */
const WASH = 20, SAG = 0.04;
/** Wind that people still dry in: 12 m/s, with the drag of a sheet (kN/m²). */
const BREEZE = 0.6e-3 * 144 * 1.2;

export default {
  id: 'clothesLine', name: 'Clothes drying frame', sv: 'Torkställning / torkvinda', category: 'Yard & outdoor living', outside: true,
  description: 'Two T-posts in concrete with double arms, knee braces and a beam between the tops that takes the pull of the lines. Four to eight lines at a comfortable height, wide enough apart for sheets.',
  parameters: [
    number('length', 'Length of the lines', 2000, 5000, 4000, { step: 50, hint: 'a double sheet needs about 2.5 m' }),
    number('width', 'Width of the arms', 1200, 2000, 1600),
    { id: 'lines', label: 'Number of lines', group: 'Dimensions', type: 'number', min: 4, max: 8, step: 2, defaultValue: 4 },
    number('lineHeight', 'Height of the lines', 1500, 2000, 1850, { hint: 'about the height of your eyes plus 200 mm' }),
    fixMatParameter('hotDipGalvanised'), finishParameter('none'),
  ],
  groups: () => ['pressureTreated'],
  build(p, b) {
    const X = p.length / 2, W = p.width / 2, n = p.lines, pitch = (2 * W - 130) / (n - 1), ys = Array.from({ length: n }, (_, i) => -W + 65 + i * pitch);
    const pull = linePull(p, ys), AH = [95, 120, 145].find((h) => pull.stress(h) <= pull.fmd(h)) ?? 145;
    const za = p.lineHeight - AH / 2, zb = za + AH, top = zb + BH + 25, dg = digIn(top), xc = X + AT + PW / 2, r = Math.min(450, W - PW / 2 - 130);
    for (const s of [-1, 1]) post(b, { s, xc, za, zb, AH, top, dg, W, r });
    b.block({ name: 'Tie beam', section: '45x145', min: [-X - AT, -22.5, zb], max: [X + AT, 22.5, zb + BH], remark: 'butts tight between the posts and rests on the inner arms; crown upwards' });
    for (const s of [-1, 1]) for (const [dy, z] of [[-8, zb + 40], [8, zb + 105]]) b.screw({ pos: [s * (xc + PW / 2), dy, z], dir: [-s, 0, 0], through: PW, receive: 2000, insertion: 85, type: 'structuralScrew6', label: 'post–tie beam' });
    for (const y of ys) {
      for (const s of [-1, 1]) b.hardware({ id: 'eyeScrew', pos: [s * X, y, p.lineHeight], n: [-s, 0, 0], as: [0, 0, 1], size: [22, 22, 4], label: 'line eye', explanation: 'in the inner arms, pre-drill Ø4' });
      b.chain([[-X - 5, y, p.lineHeight], [-X / 2, y, p.lineHeight - 0.03 * X], [0, y, p.lineHeight - 0.04 * X], [X / 2, y, p.lineHeight - 0.03 * X], [X + 5, y, p.lineHeight]]);
    }
    b.article('washingLine', Math.ceil((n * (p.length + 600)) / 20000), `${n} lines of ${(p.length / 1000).toFixed(1)} m with 0.6 m for the knots`);
    b.article('lineTightener', n, 'one per line, at the same end');
    b.article('concreteFooting', 2, `one per post, ${dg} mm deep on 100 mm of gravel`);
    strength(b, { p, ys, W, r, AH, pull });
    b.infoLine('Arms', `2 × 45 × ${AH} mm on each post (chosen for the pull of the lines)`);
    b.infoLine('Outside dimension (L × W × H)', `${2 * xc + PW + 2 * AT} × ${p.width} × ${Math.round(top)} mm`);
    b.infoLine('Lines', `${n} × ${(p.length / 1000).toFixed(1)} m = ${((n * p.length) / 1000).toFixed(0)} m, ${Math.round(pitch)} mm apart`);
    texts(b, { p, xc, W, top, dg, za });
  },
};

/** Pull of one line T (N), the sideways moment on the arms of one post and its stress for arms h high. */
function linePull(p, ys) {
  const T = (WASH * p.length) / 1000 / (8 * SAG), M = ys.filter((y) => y > 0).reduce((m, y) => m + T * Math.max(0, y - PW / 2), 0);
  return { T, M, stress: (h) => (1.5 * GAMMA_D.low * M) / ((2 * h * AT * AT) / 6), fmd: (h) => bendingStrength({ t: AT, w: h, duration: 'medium', serviceClass: 3, outdoor: true }) };
}

/** Post with an arm on both sides, two knee braces of post timber between the arms and a spacer at each tip. */
function post(b, { s, xc, za, zb, AH, top, dg, W, r }) {
  const x = s * xc, bolt = (y, z, label) => b.bolt({ pos: [x - PW / 2 - AT, y, z], dir: [1, 0, 0], clamp: PW + 2 * AT, d: 10, label });
  b.begin('T-post', 'post, two arms, knee braces and spacers with carriage bolts M10; assemble on the ground');
  groundPost(b, { x, y0: -PW / 2, top, dg, name: 'Washing line post', chamfer: [{ direction: [0, 1, 1], size: 30 }, { direction: [0, -1, 1], size: 30 }], remark: `${dg} mm in the ground; top bevelled, so water runs off` });
  for (const x0 of [x - PW / 2 - AT, x + PW / 2]) b.block({ name: 'Arm', section: `45x${AH}`, min: [x0, -W, za], max: [x0 + AT, W, zb], chamfer: { direction: [0, 0, -1], size: 45 }, remark: 'lower corners bevelled 45°' });
  bolt(-22, za + 26, 'arm–post–arm'); bolt(22, zb - 26, 'arm–post–arm');
  for (const d of [-1, 1]) {
    knee(b, { size: '95x95', corner: [x - PW / 2, (d * PW) / 2, zb], post: [0, 0, -1], beam: [0, d, 0], r, n: [1, 0, 0], remark: 'post timber, both ends 45°, between the arms' });
    bolt(d * (PW / 2 + r - 67 - 47.5), zb - 47.5, 'arm–knee brace–arm');
    for (const [e, k] of [[-22, 42], [22, 66]]) b.screw({ pos: [x + e, d * (PW / 2 + 45), zb - r + k + 6], dir: [0, -d, 0], through: 45, receive: PW, insertion: 50, type: 'structuralScrew5', label: 'knee brace–post' });
    const y = d * (W - 62);
    b.block({ name: 'Spacer', section: '45x95', min: [x - PW / 2, y - 22.5, za], max: [x + PW / 2, y + 22.5, zb], remark: 'between the tips of the arms, grain upright' });
    bolt(y, (za + zb) / 2, 'arm–spacer–arm');
  }
  b.end();
}

function strength(b, { p, ys, W, r, AH, pull: { T, M } }) {
  const arm = ys.at(-1) - PW / 2;
  b.bending({ name: 'Arms (pull of the lines, sideways)', L: arm, t: AT, w: AH, n: 2, P: M / arm, kind: 'cantilever', duration: 'medium' });
  b.bending({ name: 'Arms (someone of 100 kg hanging on the tip)', L: W - PW / 2 - r + 115, t: AH, w: AT, n: 2, P: 1000, kind: 'cantilever' });
  b.bending({ name: 'Tie beam (someone of 100 kg hanging on it)', L: p.length + AT, t: BH, w: 45, P: 1000 });
  // two rows of washing, 1.2 m high, catch the wind: half of it on each post
  const F = BREEZE * 2 * 1.2 * (p.length / 1000) * 1000 / 2;
  b.bending({ name: 'Washing line post (wind in the washing)', L: p.lineHeight - 500, t: PW, w: PW, P: F, kind: 'cantilever' });
  b.infoLine('Pull of a line', `approx. ${Math.round(T / 10)} kg when it sags ${Math.round(SAG * p.length)} mm under wet washing; ${Math.round((T * ys.length) / 10)} kg together, taken by the beam`);
}

function texts(b, { p, xc, W, top, dg, za }) {
  b.message('info', `Tighten the lines so that they still sag about ${Math.round(SAG * p.length)} mm under wet washing: a line pulled straight pulls many times harder on its eyes. Take the washing in before a storm.`);
  b.message('info', 'Frost can lift short footings in clay or silt: there, go below the frost line (Värmland ± 1 m). Place the frame along the prevailing wind if you can, clear of trees and with 1 m of free space all round.');
  b.message('info', 'Not a climbing frame: the lines are at neck height for people who run or cycle past. Tie a ribbon to them, or take them off when children play there.');
  b.size('front', [-xc, 0, 0], [xc, 0, 0], 'h', 'lower', 0);
  b.size('front', [-p.length / 2, 0, p.lineHeight], [p.length / 2, 0, p.lineHeight], 'h', 'lower', 1);
  b.size('front', [-xc - PW / 2 - AT, 0, 0], [-xc - PW / 2 - AT, 0, top], 'v', 'left', 1);
  b.size('front', [-xc - PW / 2 - AT, 0, 0], [-xc - PW / 2 - AT, 0, za], 'v', 'left', 0);
  b.size('front', [xc + PW / 2 + AT, 0, -dg], [xc + PW / 2 + AT, 0, 0], 'v', 'right', 0);
  b.size('side', [0, -W, 0], [0, W, 0], 'h', 'lower', 0);
  b.step('Lay each post on the ground, clamp an arm on both sides, square to the post, drill Ø11 through all three and fix them with carriage bolts. Set the knee braces and the spacers between the arms and bolt them.');
  b.step(`Dig two holes ${dg + 100} mm deep with 100 mm of gravel at the bottom. Set both T-posts, lay the tie beam on the inner arms between the posts and screw it: now the distance is right.`);
  b.step('Prop the frame plumb and level and fill the holes with concrete. Let it harden for a week before you tighten the lines.');
  b.step('Screw the eyes into the inner arms (pre-drill Ø4), tie the lines at one end and fit the tighteners at the other.');
}
