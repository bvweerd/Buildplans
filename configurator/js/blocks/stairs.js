// Outdoor stairs: two closed stringers 45 × 195, treads of two boards on edge-to-edge cleats, screwed from below. Swedish rules
// for the shape (BFS 2024:9, Boverket's guidance on stairs): openings between treads ≤ 100 mm; 2 × rise + going 600–650 mm.
import { deg } from '../core/geo.js';
import { bendingStrength } from '../core/strength.js';
import { template } from '../language.js';
import { fits } from './beam.js';
import { footings } from './footings.js';

/** Treads: boards from front to back (gap 10) and the going they give (5 mm free behind the last board). */
export const TREADS = {
  305: ['45x145', '45x145'],
  330: ['45x145', '45x170'],
  355: ['45x170', '45x170'],
};
const SECTION = '45x195', WIDE = 195, T = 45, GAP = 10;
/** Distance of a railing post behind the front of its tread: there a bolt passes the tread, the cleat and their screws. */
export const POST_AT = 130;

/** Choice of the tread (going). */
export const treadParameter = (extra = {}) => ({ id: 'going', label: 'Tread depth (going)', group: 'Steps', type: 'choice', defaultValue: '330', hint: 'the rise follows: 2 × rise + going ≈ 600–650 mm walks comfortably', options: Object.entries(TREADS).map(([g, [a, c]]) => ({ value: g, label: `${g} mm (${a.replace('x', ' × ')} + ${c.replace('x', ' × ')})` })), ...extra });

/**
 * Sizes of a stair up to `height`: n equal rises (n − 1 treads, the upper level is the last step), rise r, going g, run.
 * nose(u): height of the line over the nosings (= top of the stringers) at u from the first nosing; lower(u): underside.
 * run: to the nosing of the upper level (front of the bearer); end: behind the bearer (the rim or the wall).
 */
export function stairSizes(height, going) {
  const g = Number(going), n = Math.max(2, Math.ceil(height / Math.min(170, (650 - g) / 2) - 1e-9)), r = height / n;
  const k = r / g, high = WIDE * Math.hypot(1, k);
  return { n, r, g, k, high, height, run: (n - 1) * g, end: (n - 1) * g + T, nose: (u) => r + u * k, lower: (u) => r + u * k - high };
}

/**
 * The stair in axes A: u from the first nosing up the stair, v across (0 … width, outside of the stringers), z up.
 * Between the upper ends stands a bearer, level with the deck: it is the last nosing, closes the riser and carries the
 * stair. support 'rim': screwed from behind through the rim of a deck; 'wall': with wall screws into the house.
 */
export function stairs(A, S, { width, support = 'rim' }) {
  const b = A.b, { n, r, g, k, high, height, run, end, lower } = S, phi = +deg(Math.atan(k)).toFixed(1), inner = width - 2 * T;
  const boards = TREADS[g].map((m) => ({ m, w: Number(m.split('x')[1]) }));
  // the cleat stays inside the stringer: shorter than the tread on a steep stair
  const cl = Math.min(g - 55, Math.floor((high - 2 * T) / k) - 4), w0 = boards[0].w;
  b.begin('Stairs', 'two stringers, treads on cleats, screwed from below');
  const foot = (high - r) / k;                             // where the underside of the stringer meets the ground
  const poly = [...(foot < end - 1 ? [[0, 0], [foot, 0], [end, lower(end)]] : [[0, 0], [end, 0]]), [end, height], [run, height], [0, r]];
  for (const [v0, s] of [[0, 1], [width - T, -1]]) {
    A.part('Stringer', SECTION, poly.map(([u, z]) => [u, v0, z]), [0, 1, 0], [1, 0, k], { angleA: phi, angleB: phi, remark: `slope ${phi}°; foot sawn level and plumb, upper end plumb; brush the cut ends with preservative` });
    for (let i = 1; i < n; i++) {
      const u0 = (i - 1) * g, zt = i * r - T;
      const vi = s > 0 ? T : width - T, va = s > 0 ? vi : vi - 45;
      A.block('Tread cleat', '45x45', [u0 + 10, va, zt - 45], [u0 + cl, va + 45, zt], { remark: 'level on the inside of the stringer' });
      for (const [j, u] of [52, 85, w0, (w0 + 30 + cl - 15) / 2].entries()) b.screw({ pos: A.p(u0 + u, vi + s * 45, zt - 22.5 + (j % 2 ? 7 : -7)), dir: A.d(0, -s, 0), through: 45, receive: 45, insertion: 35, type: 'structuralScrew5', label: 'cleat–stringer' });
      for (const u of [30, 115, w0 + 30, cl - 15]) b.screw({ pos: A.p(u0 + u, vi + s * 22.5, zt - 45), dir: [0, 0, 1], through: 45, receive: 45, insertion: 35, type: 'structuralScrew5', label: 'cleat–tread (from below)' });
    }
  }
  const hb = r >= 150 ? 145 : r >= 125 ? 120 : 95, zB = height - hb, zs = hb > 100 ? [25, hb / 2, hb - 25] : [25, hb - 25];
  A.block('Stair bearer', `45x${hb}`, [run, T, zB], [end, width - T, height], { visible: 'upper', remark: 'level with the deck: the last nosing; round over the front edge (r 5)' });
  for (const [v, d] of [[0, 1], [width, -1]]) for (const z of zs) b.screw({ pos: A.p(end - 22.5, v, zB + z), dir: A.d(0, d, 0), through: T, receive: inner, insertion: 75, type: 'structuralScrew6', label: 'stringer–stair bearer' });
  for (let i = 1; i < n; i++) {
    let u = (i - 1) * g;
    for (const { m, w } of boards) { A.block('Tread', m, [u, T, i * r - T], [u + w, width - T, i * r], { visible: 'upper', remark: 'round over the front edge (r 5)' }); u += w + GAP; }
    if (r - T <= 100) continue;
    // child safety: a lath under the tread makes the opening smaller than 100 mm
    const ul = (i - 1) * g + 60, zl = i * r - 2 * T, nS = Math.max(2, Math.ceil((inner - 190) / 350) + 1);
    A.block('Safety lath', '28x45', [ul, T + 46, zl], [ul + 28, width - T - 46, zl + 45], { remark: 'upright under the tread: opening ≤ 100 mm' });
    for (let j = 0; j < nS; j++) b.screw({ pos: A.p(ul + 14, T + 95 + (j * (inner - 190)) / (nS - 1), zl), dir: [0, 0, 1], through: 45, receive: 45, insertion: 35, type: 'structuralScrew5', label: 'safety lath–tread (from below)' });
  }
  if (support === 'wall') {
    const nW = Math.max(2, Math.ceil((inner - 200) / 600) + 1);
    for (let j = 0; j < nW; j++) b.hole({ pos: A.p(run, T + 100 + (j * (inner - 200)) / (nW - 1), zB + hb / 2), dir: A.d(1, 0, 0), d: 10, L: 45, label: 'wall screw 10 × 120 with washer (in studs or masonry)' });
  }
  // foot: angle anchor on the inside of each stringer, low enough to stay under the first cleat
  for (const [v, s] of [[T, 1], [width - T, -1]]) b.hardware({ id: 'footingAnchor40', pos: A.p(Math.min(foot, run) / 2, v, 20), n: A.d(0, s, 0), as: A.d(1, 0, 0), size: [90, 40, 2.5], label: 'anchor stringer on slab', explanation: 'angle anchor on the inside of the stringer: 4 anchor screws 5 × 35, 1 concrete screw 10 × 80 in the slab or footing' });
  b.article('concreteScrew', 2, 'angle anchors of the stringers');
  b.end();
  const wide = boards[0].w;
  b.bending({ name: 'Tread (200 kg, two boards)', L: inner, t: T, w: wide, n: 2, P: 2000, consequence: 'high' });
  // long stair: a leg halfway under each stringer
  const long = Math.hypot(end, height - r), qs = 2e-3 * (width / 2), legs = !fits(WIDE, T, long, qs, 1.5, { fmd: bendingStrength({ t: WIDE, w: T, duration: 'short', serviceClass: 3, outdoor: true }) }), Ls = legs ? long / 2 : long;
  if (legs) stairLegs(A, S, width);
  b.bending({ name: 'Stringer (200 kg/m² on the stairs)', L: Ls, t: WIDE, w: T, n: 1, P: Math.max(1000, 0.625 * qs * Ls), consequence: 'high' });
  b.infoLine('Steps', `${n} × ${r.toFixed(0)} mm rise, ${g} mm going (2 × rise + going = ${Math.round(2 * r + g)} mm)`);
  return { zB, hb };
}

/** Legs 95 × 95 halfway under the stringers, top sawn along the slope, on a post base. */
function stairLegs(A, { lower, k, end }, width) {
  const b = A.b, u0 = end / 2 - 47.5, u1 = u0 + 95, phi = +deg(Math.atan(k)).toFixed(1);
  for (const [v0, s] of [[0, 1], [width - 95, -1]]) {
    A.part('Stair leg', '95x95', [[u0, v0, 0], [u1, v0, 0], [u1, v0, lower(u1)], [u0, v0, lower(u0)]], [0, 1, 0], [0, 0, 1], { angleB: phi, remark: 'top sawn along the slope, under the stringer' });
    const v = s > 0 ? 0 : width;
    for (const u of [u0 + 25, u1 - 25]) b.screw({ pos: A.p(u, v, lower(u) - 45), dir: A.d(0, s * 0.35, 0.94), through: 48, receive: 150, insertion: 60, type: 'structuralScrew6', label: 'stair leg–stringer (at a slant)' });
    b.hardware({ id: 'postShoe96', pos: A.p(end / 2, v0 + 47.5, 0), n: [0, 0, -1], as: [1, 0, 0], size: [95, 95, 6], colour: '#555', label: 'post base', explanation: 'cast in the concrete footing, 50 mm above ground' });
  }
  footings(b, 2, { N: 2 });
}

/** Notes that go with every stair. */
export function stairMessages(b) {
  b.message('info', 'Stairs in Sweden (BFS 2024:9): openings between the treads at most 100 mm, and a handrail that is easy to grip on both sides (one side is enough on a few steps). Set the foot on level paving slabs or footings on 200 mm of compacted crushed stone, so frost does not lift it.');
}

/** What to put in front of a door whose floor lies `h` mm above the ground: it is not part of the design. */
export function doorstepMessage(b, h) {
  const n = Math.ceil(h / 190), r = Math.round(h / n);
  b.message('info', n > 2
    ? template('Floor {h} mm above the ground: put a stair of {n} treads in front of the door (rises of {r} mm), at least 300 mm deep and wider than the door. Not drawn and not in the lists.', { h: Math.round(h), n: n - 1, r })
    : template('Floor {h} mm above the ground: put one step in front of the door ({r} mm high), at least 300 mm deep and wider than the door, for example of concrete slabs or a treated box on gravel. Not drawn and not in the lists.', { h: Math.round(h), r }));
}
