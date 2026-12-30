// Feed chute (front) and straw chute (rear): closed wooden channels so long that an arm does not reach the drum.
// They come off without tools for storing and moving, so a safety switch on each keeps the drum from running without it.
import { distribution } from '../../../blocks/basis.js';
import { slope } from '../../../blocks/slope.js';
import { BOARD, OPENING, YI } from './sizes.js';

const T = 21, POST = 45;

/** Chute from the wall on side d: x inside width, angle (up or down from the wall), S length, cover length, post at t from the wall. */
function chute(k, { name, d, x: [x0, x1], angle, S, cover, post, fit = undefined }) {
  const { b, A, s } = k, G = slope(b, { o: [d * (YI + BOARD), s.za], angle, side: d }), cos = G.n[2], tan = G.lead, H = OPENING * cos - 0.5, y0 = YI + BOARD;
  const knob = (/** @type {number[]} */ pos, /** @type {number[]} */ n, explanation) => b.hardware({ id: 'starKnob', pos, n, as: [0, 0, 1], size: [26, 26, 8], label: 'star knob M8', explanation });
  b.begin(name, 'glued and screwed; star knobs hold it to the wall and its posts');
  const floor = distribution(x0, x1, 118, 0, 'equal'), rows = distribution(-T, H, 118, 0, 'equal'), GL = { glued: true };
  for (const q of floor) G.down(`${name} floor`, '21x118', [q.a0, q.a1], [0, S], -T, { plumb: true, ...GL, remark: 'smooth side up' });
  for (const [e, xs] of /** @type {[number, number][]} */ ([[-1, x0 - T], [1, x1]])) {
    for (const q of rows) G.edge(`${name} side`, '21x118', xs, [0, S], [q.a0, q.a1], GL);
    const xo = e < 0 ? xs : xs + T, n = Math.ceil(S / 220);
    for (let i = 0; i < n; i++) G.screw(xo, 40 + (i * (S - 80)) / (n - 1), -T / 2, [-e, 0, 0], { through: T, receive: 100, insertion: 29, type: 'woodScrew', label: 'chute side–floor (+ glue)' });
    // cleat outside against the wall
    const xc = e < 0 ? xs - POST : xs + T, y = d * (y0 + POST / 2);
    A.block('Chute cleat', '45x45', [xc, d * y0, s.za - 55], [xc + POST, d * (y0 + POST), s.za + OPENING]);
    const own = Math.sign(e) === (d < 0 ? -1 : 1), xw = own ? xc + POST / 2 : e < 0 ? xc + POST - 12 : xc + 12;
    for (const z of [35, 180]) {
      A.hole([xw, d * (y0 + POST), s.za + z], [0, -d, 0], { d: 9, L: POST, label: 'hanger bolt M8 (screwed 40 mm into the leg or trimmer)' });
      knob([xw, d * (y0 + POST), s.za + z], [0, d, 0], 'on a hanger bolt M8 × 120 through the cleat: takes the chute off without tools');
    }
    b.article('hangerBolt120', 2, 'in the leg or trimmer behind the wall boards, for the chutes');
    for (const z of [22, 72, 128, 160]) b.screw({ pos: [e < 0 ? xc : xc + POST, y + (z % 5 ? -6 : 6), s.za + z], dir: [-e, 0, 0], through: POST, receive: T, insertion: 14, type: 'woodScrew', label: 'chute cleat–chute side' });
    // post to the floor, bolted to the side
    const zAt = (/** @type {number} */ h) => s.za + post * tan + h / cos, zt = zAt(H) - 35 * Math.abs(tan) - 8;
    A.block('Chute post', '45x70', [xc, d * (y0 + post - 35), 0], [xc + POST, d * (y0 + post + 35), zt]);
    for (const z of [zAt(28), zt - 42]) {
      b.bolt({ pos: [e < 0 ? x0 : x1, d * (y0 + post), z], dir: [e, 0, 0], clamp: T + POST, d: 8, label: 'chute side–post (round head inside)' });
      knob([e < 0 ? xc : xc + POST, d * (y0 + post), z], [e, 0, 0], 'instead of a nut: the posts come off the chute and lie flat');
    }
  }
  const covers = distribution(x0 - T, x1 + T, 118, 0, 'equal'), m = Math.ceil(cover / 220);
  for (const q of covers) G.down(`${name} cover`, '21x118', [q.a0, q.a1], [0, cover], H, { plumb: true, ...GL });
  for (const xs of [x0 - T / 2, x1 + T / 2]) for (let i = 0; i < m; i++) G.screw(xs, H * tan + 45 + (i * (cover - 90)) / (m - 1), H + T, G.n.map((v) => -v), { through: T, receive: 100, insertion: 29, type: 'woodScrew', label: 'chute cover–side (+ glue)' });
  b.glue(floor.length + 2 * rows.length + covers.length + 2);
  // rails between the posts: one near the ground, one under the floor
  for (const z of [110, s.za + post * tan + Math.min(35 * tan, 80 * tan) - T / cos - 82]) {
    A.block('Chute post rail', '45x70', [x0 - T - POST, d * (y0 + post + 35), z], [x1 + T + POST, d * (y0 + post + 35 + POST), z + 70]);
    for (const xs of [x0 - T - POST / 2, x1 + T + POST / 2]) for (const [dx, dz] of [[-9, 18], [9, 52]]) b.screw({ pos: [xs + dx, d * (y0 + post + 35 + POST), z + dz], dir: [0, -d, 0], through: POST, receive: 70, insertion: 45, type: 'structuralScrew5', label: 'chute post–rail' });
  }
  fit?.(G);
  b.end();
  // on the wall beside the cleat that is away from the corner of the machine
  const xk = d < 0 ? x1 + T + POST + 40 : x0 - T - POST - 40;
  b.hardware({ id: 'doorSwitch', pos: [xk, d * y0, s.za + 125], n: [0, d, 0], as: [1, 0, 0], size: [70, 30, 25], label: 'chute safety switch', explanation: 'its key sits on the chute cleat: the drum cannot run with the chute off', colour: '#c9a227' });
  return { G, end: s.za + S * G.d[2], H };
}

export function chutes(k) {
  const { b, s, p } = k;
  const single = p.drive === 'single';
  const button = (/** @type {any} */ G) => b.hardware({ id: single ? 'safetySwitch' : 'stopStation', pos: G.point(s.feed[1] + T, 1020, 95), n: [1, 0, 0], as: G.d, size: [110, 66, 50], colour: '#d9b400', label: single ? 'no-volt switch with stop button' : 'start button and emergency stop', explanation: 'beside the feed table, to hit without looking' });
  const feed = chute(k, { name: 'Feed chute', d: -1, x: s.feed, angle: 10, S: 1100, cover: 760, post: 900, fit: button });
  const straw = chute(k, { name: 'Straw chute', d: 1, x: s.straw, angle: -30, S: 850, cover: 850, post: 600 });
  return { feed, straw };
}
