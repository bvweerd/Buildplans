// Low retaining wall of treated timber: posts in concrete in front, boards on edge behind them so the soil presses them against the
// posts, a drain behind it and a capping board you can sit on.
import { distribution } from '../../blocks/basis.js';
import { groundPost, postConcrete } from '../../blocks/groundPost.js';
import { finishParameter, fixMatParameter, number } from '../../blocks/parameters.js';
import { roundShape } from '../../blocks/roundShape.js';
import { bendingStrength } from '../../core/strength.js';

const P = 95, T = 45, Q = 5, GAMMA = 18, KA = 0.33;            // post; boards; people or a mower behind the wall (kN/m²); soil (kN/m³)

/** Moment of the soil on one post at ground level (kNm), posts a apart, wall h high (m). */
const moment = (h, a) => a * KA * (GAMMA * h ** 3 / 6 + Q * h ** 2 / 2);

export default {
  id: 'retainingWall', name: 'Retaining wall of timber', sv: 'Stödmur av trä', category: 'Decks, fences & paths', outside: true,
  description: 'Low wall that holds back a terrace or a border: heavy boards behind posts in concrete, drained behind, with a broad capping board to sit on.',
  parameters: [
    number('length', 'Length', 1500, 9000, 4000, { step: 100 }),
    number('height', 'Height of the soil behind it', 300, 800, 500, { step: 50, hint: 'higher walls need an engineer and often a permit' }),
    { id: 'cap', label: 'Capping board to sit on', group: 'Options', type: 'tick', defaultValue: true },
    fixMatParameter('hotDipGalvanised'), finishParameter('none'),
  ],
  groups: () => ['pressureTreated'],
  fixMat: (p) => p.fixMat,
  build(p, b) {
    const H = p.height, h = H / 1000, X = p.length / 2, yb = P / 2;              // soil at +y; the boards lie behind the posts
    const fm = bendingStrength({ t: P, w: P, duration: 'permanent', serviceClass: 3, outdoor: true }), W = P ** 3 / 6;
    // as few posts as the soil allows, at most 1.2 m apart
    let n = 2;
    while ((p.length - P) / (n - 1) > 1200 || 1.35 * moment(h, (p.length - P) / (n - 1) / 1000) * 1e6 > 0.95 * fm * W) n++;
    const pitch = (p.length - P) / (n - 1), a = pitch / 1000, dg = Math.ceil((1.3 * H + 250) / 50) * 50, xs = Array.from({ length: n }, (_, i) => -X + P / 2 + i * pitch);
    for (const x of xs) groundPost(b, { x, y0: -yb, top: H, dg, r: 150, name: 'Post', remark: `${dg} mm in the ground; leave the sawn end up` });
    postConcrete(b, n, { dg, r: 150 });
    // the boards: whole lengths of 4.8 m at most, joints on a post, staggered from row to row
    const rows = distribution(-60, H, 145, 0, 'full');
    b.begin('Wall', 'boards on edge behind the posts, the joints on a post and staggered');
    const per = Math.max(1, Math.floor(4700 / pitch));
    for (const [i, q] of rows.entries()) {
      const cuts = [0]; for (let k = i % 2 && n - 1 > per ? Math.ceil(per / 2) : per; k < n - 1; k += per) cuts.push(k); cuts.push(n - 1);
      for (let j = 0; j + 1 < cuts.length; j++) {
        const u0 = j === 0 ? -X : xs[cuts[j]], u1 = j + 2 === cuts.length ? X : xs[cuts[j + 1]];
        b.block({ name: 'Wall board', section: '45x145', min: [u0, yb, q.a0], max: [u1, yb + T, q.a1], rip: q.rip, ripCuts: q.rip ? 1 : 0, remark: i ? undefined : 'the lowest board goes 60 mm into the ground' });
        for (let k = cuts[j]; k <= cuts[j + 1]; k++) {
          const end = k === cuts[j] && j > 0 ? 1 : k === cuts[j + 1] && j + 2 < cuts.length ? -1 : 0, z = (f) => q.a0 + f * (q.a1 - q.a0);
          for (const [dx, f] of [[-14, 0.25], [14, 0.75]]) b.screw({ pos: [xs[k] + (end ? end * 24 : dx), yb + T, z(f)], dir: [0, -1, 0], through: T, receive: P, insertion: 55, type: 'structuralScrew6', label: 'wall board–post (from the soil side)' });
        }
      }
    }
    b.end();
    if (p.cap) {
      const y0 = yb + T + 20 - 195;
      let k = 0;
      while (k < n - 1) {
        const e = Math.min(n - 1, k + per), u0 = k === 0 ? -X - 20 : xs[k], u1 = e === n - 1 ? X + 20 : xs[e];
        b.block({ name: 'Capping board', section: '45x195', min: [u0, y0, H], max: [u1, y0 + 195, H + T], remark: 'round over the edges; heart side up; plane a slight fall to the front' });
        for (let i = k; i <= e; i++) { const end = i === k && k > 0 ? 1 : i === e && e < n - 1 ? -1 : 0; for (const dy of [-25, 25]) b.screw({ pos: [xs[i] + end * 24, dy, H + T], dir: [0, 0, -1], through: T, receive: 400, insertion: 75, type: 'structuralScrew6', label: 'capping board–post' }); }
        k = e;
      }
    }
    roundShape(b, 'Drain pipe', [-X, yb + T + 130, -60], 0, 50, 2 * X, '#8b8478', { seeThrough: 0.5 });
    b.article('drainPipe', Math.ceil(p.length / 1000), 'behind the foot of the wall, in gravel, with an outlet at the low end');
    b.article('crushedRock', Math.ceil((p.length / 1000) * 0.3 * (h + 0.15) * 1.8 * 10) / 10, 'a strip of 300 mm of drainage gravel behind the wall, wrapped in geotextile');
    b.article('geotextile', Math.ceil((p.length / 1000) * (2 * 0.3 + 2 * (h + 0.15) + 0.2)), 'round the drainage gravel');
    const m = moment(h, a), low = KA * (GAMMA * (h - 0.07) + Q);                     // kNm; kN/m² on the lowest board
    b.bending({ name: 'Post (soil and 500 kg/m² behind the wall)', L: H / 3, t: P, w: P, P: Math.round((m * 1e6) / (H / 3)), kind: 'cantilever', duration: 'permanent', consequence: 'high' });
    b.bending({ name: 'Lowest wall board between the posts', L: pitch - P, t: T, w: 145, P: Math.round(0.5 * low * 145 * (pitch - P) / 1000), duration: 'permanent', consequence: 'high' });
    b.infoLine('Outside dimension (L × H)', `${p.length + (p.cap ? 40 : 0)} × ${H + (p.cap ? T : 0)} mm`);
    b.infoLine('Posts', `${n}, ${Math.round(pitch)} mm centre to centre, ${dg} mm in the ground`);
    b.infoLine('Assumed', 'drained gravel or sandy soil, level behind the wall, people or a mower on it; no car, no building');
    b.message('warning', 'For a wall up to 800 mm with level ground behind it. Slope, clay, a drive, a shed or a neighbour above it: the pressure is then much higher, so ask a structural engineer and the municipality first.');
    b.message('info', 'Water is what pushes retaining walls over. Lay the drain with a fall to an open end, fill 300 mm of gravel behind the boards, and keep the soil out of it with geotextile.');
    b.message('info', 'Use timber treated for contact with the ground (class NTR A) and coat every sawn end. Even then the lowest boards last 15 to 25 years: screws, not nails, so you can replace them.');
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 1);
    b.size('front', [xs[0], 0, 0], [xs[1], 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
    b.size('side', [0, 0, -dg], [0, 0, 0], 'v', 'left', 0);
    b.step('Ask for the cables and pipes in the ground first. Dig the bank back at least 500 mm behind the wall, and slope it: loose soil caves in.');
    b.step(`Stretch a string and dig the holes: Ø300 and ${dg + 100} mm deep, with 100 mm of gravel. Set the posts in line, leaning 1 cm per half metre towards the soil, and cast them in.`);
    b.step('After a week screw the boards on from the soil side, the lowest one first and level, 60 mm into the ground. Put every joint on a post.');
    b.step('Fix geotextile behind the boards. Lay the drain pipe in gravel at the foot, with a fall, and fill up with gravel in layers of 200 mm. Do not ram close to the wall.');
    if (p.cap) b.step('Screw the capping board on the posts, heart side up so it does not hold water, and round over its edges.');
  },
};
