// A-frame with a double top beam (swing bench, swing set): posts 95 × 95 with a cross rail, a head rail, a centre post and a knee
// brace to the beam, all with carriage bolts; the beam (2 × 45 × 195) lies on the frames.
import { rad, norm } from '../core/geo.js';
import { knee } from './brace.js';

const POST = 95;

/** Centre of the post at height z (y), and half its horizontal width. */
export function aFrameShape({ Hb, legAngle }) {
  const a = rad(legAngle), d = POST / (2 * Math.cos(a)), yT = d, yF = yT + Hb * Math.tan(a);
  return { d, yT, yF, yc: (/** @type {number} */ z) => yF + (yT - yF) * (z / Hb) };
}

/**
 * One A-frame on side s (±1). Xp: outside of the posts; Hb: underside of the top beam; braceR(x): leg of the knee brace, given
 * the distance x of the inside face of the centre post from the middle.
 */
export function aFrame(b, { s, Xp, Hb, legAngle, braceR }) {
  const post = '95x95', rail = '45x145', fr = '45x95', stile = '45x145', pw = POST;
  const a = rad(legAngle), ta = Math.tan(a), ca = Math.cos(a), { d, yT, yF, yc } = aFrameShape({ Hb, legAngle });
  b.begin('A-frame', 'posts with cross rail, head rail and centre post; knee brace to the beam');
  const x0 = s > 0 ? Xp - pw : -Xp;                    // post
  const xr = s > 0 ? Xp - pw - 45 : -Xp + pw;          // rails on the inside of the posts
  const xk = s > 0 ? Xp - pw - 90 : -Xp + pw + 45;     // middle stile inside the rails
  for (const sy of [1, -1]) {
    const poly = [[x0, sy * (yF + d), 0], [x0, sy * (yF - d), 0], [x0, sy * (yT - d), Hb], [x0, sy * (yT + d), Hb]];
    b.part({ name: 'A-frame post', section: post, poly, n: [1, 0, 0], as: norm([0, sy * (yT - yF), Hb]), length: Hb / ca + pw * ta, angleA: legAngle, angleB: legAngle, remark: 'both ends parallel, horizontal when installed' });
  }
  // cross rail and head rail: ends sloping, flush with the outside of the posts
  for (const [name, z0] of /** @type {[string, number][]} */ ([['A-frame cross rail', Math.round(0.4 * Hb)], ['A-frame head rail', Hb - 145]])) {
    const z1 = z0 + 145, e0 = yc(z0) + d, e1 = yc(z1) + d;
    b.part({ name, section: rail, poly: [[xr, -e0, z0], [xr, e0, z0], [xr, e1, z1], [xr, -e1, z1]], n: [1, 0, 0], as: [0, 1, 0], length: 2 * e0, angleA: legAngle, angleB: legAngle, remark: 'ends angled, parallel to the posts' });
    for (const sy of [1, -1]) {
      const bz = name.startsWith('A-frame head') ? [z0 + 72.5] : [z0 + 40, z0 + 105];
      for (const z of bz) b.bolt({ pos: [s * Xp, sy * yc(z), z], dir: [-s, 0, 0], clamp: pw + 45, d: 10, label: name.startsWith('A-frame head') ? 'post–end rail' : 'post–cross rail' });
    }
    for (const z of [z0 + 40, z0 + 105]) b.bolt({ pos: [s > 0 ? xk : xk + 45, 0, z], dir: [s, 0, 0], clamp: 90, d: 10, label: 'centre post–rail' });
  }
  const zd = Math.round(0.4 * Hb);
  b.block({ name: 'A-frame centre post', section: stile, min: [xk, -72.5, zd], max: [xk + 45, 72.5, Hb] });
  // brace (45°) from the middle stile to the top beam: stiffness lengthwise
  const side = -s, xFace = s > 0 ? xk : xk + 45;
  const R = braceR(Math.abs(xFace));
  const P = (dx, z) => [xFace + side * dx, -22.5, z];
  // brace: screwed through the brace into middle stile and beam (one per half of the beam), no brackets
  knee(b, { size: fr, corner: P(0, Hb), post: [0, 0, -1], beam: [side, 0, 0], r: R, n: [0, 1, 0], remark: 'one end vertical, one horizontal',
    fastening: { a: 45, k: 45, spread: [-11, 11], post: { type: 'structuralScrew6', receive: 45, insertion: 35, label: 'knee brace–centre post (through the knee brace)' }, beam: { type: 'structuralScrew6', receive: 195, insertion: 70, label: 'knee brace–top beam (through the knee brace)' } } });
  b.end();
}

/** Top beam (double, lower corners cut off) on the A-frames. */
export function topBeam(b, { Hb, Xbalk, Xp, ta }) {
  const beam = '45x195', pw = POST;
  for (const sy of [1, -1]) {
    const y0 = sy > 0 ? 0 : -45, c = 100;
    const poly = [[-Xbalk + c, y0, Hb], [Xbalk - c, y0, Hb], [Xbalk, y0, Hb + 95], [Xbalk, y0, Hb + 195], [-Xbalk, y0, Hb + 195], [-Xbalk, y0, Hb + 95]];
    b.part({ name: 'Top beam', section: beam, poly, n: [0, 1, 0], as: [1, 0, 0], length: 2 * Xbalk, remark: 'cut the bottom corners of the ends at an angle (100 × 95)' });
  }
  // top beam on every A-frame: washer-head screws 8 × 280 from above, per half of the beam one into the head rail and one into the post end
  for (const s of [1, -1]) {
    const xr = s > 0 ? Xp - pw - 45 : -Xp + pw, x0 = s > 0 ? Xp - pw : -Xp;
    // the post runs outwards at the bottom: that screw so far out that it stays in the post
    const yP = Math.min(37, Math.ceil(45 * ta) + 8);
    for (const sy of [1, -1]) for (const [x, y, insertion] of [[xr + 22.5, 18, 70], [x0 + pw / 2, yP, 45]]) b.screw({ pos: [x, sy * y, Hb + 195], dir: [0, 0, -1], through: 195, receive: 145, insertion, type: 'structuralScrew8', label: 'top beam–A-frame (countersunk head from above)' });
  }
  const nb = Math.max(4, Math.round((2 * Xbalk) / 400));
  for (let i = 0; i < nb; i++) {
    const x = -Xbalk + 150 + (i * (2 * Xbalk - 300)) / (nb - 1);
    for (const z of [Hb + 60, Hb + 145]) b.screw({ pos: [x, -45, z], dir: [0, 1, 0], through: 45, receive: 45, insertion: 35, type: 'structuralScrew6', label: 'beam parts together' });
  }
}
