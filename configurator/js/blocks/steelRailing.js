// Panel of a steel railing: posts, top and bottom rail and upright rods, level or parallel to a flight of stairs, with a timber
// handrail on top. BBR (Sweden): 1.1 m high beside a drop, openings of at most 100 mm so no child gets through.
import { add, cross, mul, norm, sub } from '../core/geo.js';
import { bar, beamOf, evenly, tubeSize } from './steelFrame.js';

export const LOW = 50, RAIL = [45, 70];

/**
 * a, c: points on the floor (or the line over the stair nosings) at the centre of the first and last post; both have the same y.
 * h: height of the timber handrail above that line. foot(x): height where the post starts. bays: number of bays.
 */
export function steelRailing(b, { a, c, h, tube, foot, bays, name = 'Railing', nose = 60 }) {
  const { t: T, s: wall } = tubeSize(tube), U = norm(sub(c, a)), N = norm(cross(U, [0, 1, 0])), up = N[2] < 0 ? mul(N, -1) : N, k = 1 / up[2], y = a[1];
  const at = (f) => add(a, mul(sub(c, a), f)), lift = (q, z) => [q[0], y, q[2] + z];
  const top = h - RAIL[0] * k - (T / 2) * k, low = LOW + (T / 2) * k, posts = evenly(0, 1, 1 / bays + 1e-9, bays), stretch = T / 2 / U[0];
  b.begin(name, 'posts, two rails and upright rods welded flat on the floor; check both diagonals');
  for (const f of posts) { const q = at(f); bar(b, { name: 'Railing post', section: tube, p: [q[0], y, foot(q[0])], q: lift(q, top - (T / 2) * k), n: [0, 1, 0], cutQ: up, weld: 'q', label: 'post–top rail' }); }
  posts.slice(1).forEach((f, i) => {
    const p = at(posts[i]), q = at(f), last = i === bays - 1, out = (s) => mul(U, s * stretch);
    bar(b, { name: 'Top rail', section: tube, p: add(lift(p, top), i ? [0, 0, 0] : out(-1)), q: add(lift(q, top), last ? out(1) : [0, 0, 0]), n: [0, 1, 0], cutP: [1, 0, 0], cutQ: [1, 0, 0], ...(last ? {} : { weld: 'q', label: 'top rail over the post', flush: [2] }) });
    bar(b, { name: 'Bottom rail', section: tube, p: add(lift(p, low), out(1)), q: add(lift(q, low), out(-1)), n: [0, 1, 0], cutP: [1, 0, 0], cutQ: [1, 0, 0], weld: 'pq', label: 'bottom rail–post' });
    const x0 = p[0] + T / 2, x1 = q[0] - T / 2, rods = evenly(x0 - 6, x1 + 6, 108).slice(1, -1);
    for (const x of rods) { const g = lift(at((x - a[0]) / (c[0] - a[0])), 0); bar(b, { name: 'Upright rod', section: '12x12', p: lift(g, low + (T / 2) * k), q: lift(g, top - (T / 2) * k), n: [0, 1, 0], cutP: up, cutQ: up, weld: 'pq', a: 2, label: 'rod–rail' }); }
  });
  b.end();
  // timber handrail, screwed from below through the top rail: call it last, after welding and painting
  const handrail = () => {
    const e = mul(U, nose), s0 = add(lift(a, top + (T / 2) * k), mul(e, -1)), s1 = add(lift(c, top + (T / 2) * k), e), L = Math.hypot(s1[0] - s0[0], s1[2] - s0[2]), v = [0, RAIL[1] / 2, 0];
    b.part({ name: 'Handrail', section: '45x70', poly: [sub(s0, v), sub(s1, v), add(s1, v), add(s0, v)], n: up, as: U, length: L, visible: 'upper', remark: 'round all four edges: your hand goes round it' });
    for (const u of evenly(nose + 60, L - nose - 60, 400)) b.screw({ pos: add(add(s0, mul(U, u)), mul(up, -wall)), dir: up, through: wall, receive: RAIL[0], insertion: 28, type: 'facadeScrew', label: 'top rail–handrail (from below, hole Ø12 in the lower wall)' });
  };
  return { posts: posts.map((f) => at(f)), span: (c[0] - a[0]) / bays, top, handrail };
}

/** Somebody leaning on it: 0.5 kN per metre at the handrail (EN 1991-1-1, dwellings) and 1 kN in one place. free: post above its fixing. */
export function railingStrength(b, { tube, span, free }) {
  const st = beamOf(b, tube);
  b.bending({ name: 'Railing post (people leaning on it, 0.5 kN/m)', L: free, P: Math.max(1000, 0.5 * span), kind: 'cantilever', consequence: 'high', ...st });
  b.bending({ name: 'Top rail (100 kg against the middle)', L: span, P: 1000, consequence: 'high', ...st });
}
