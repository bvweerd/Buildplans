// Play shop that is a puppet theatre as well: a counter between four posts, boarded at the front and sides, a shelf inside and a board across
// the top for the name of the shop. A curtain on a cord turns the opening into a stage.
import { axes, cornerCleat, distribution, slantedScrew } from '../../blocks/basis.js';
import { finishParameter, number } from '../../blocks/parameters.js';

const P = 45, T = 21;

export default {
  id: 'playShop', name: 'Play shop and puppet theatre', sv: 'Lekaffär och dockteater', category: 'Play', outside: false,
  description: 'Shop counter at child height with a shelf and a sign; draw the curtain and it is a puppet theatre.',
  parameters: [
    number('width', 'Width', 800, 1200, 1000), number('depth', 'Depth', 400, 550, 450), number('counter', 'Height of the counter', 450, 650, 550, { hint: '500 at three years, 600 from five' }),
    number('height', 'Height', 1200, 1500, 1350), { id: 'curtain', label: 'Curtain for the theatre', group: 'Options', type: 'tick', defaultValue: true }, finishParameter('lacquer'),
  ],
  groups: () => ['planed', 'structural'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const A = axes(b), X = p.width / 2, Y = p.depth / 2, H = p.height, C = p.counter, xi = X - P, yi = Y - P, k = { p, b, A, X, Y, H, C, xi, yi };
    for (const s of [-1, 1]) side(k, s);
    rails(k); front(k); shelf(k, C - T, 'Counter', 70); shelf(k, 180, 'Inner shelf', 0);
    if (p.curtain) {
      for (const s of [-1, 1]) b.hardware({ id: 'eyeScrew', pos: [s * xi, -Y + P / 2, H - 150], n: [-s, 0, 0], as: [0, 0, 1], size: [12, 12, 20], label: 'screw eye for the curtain cord' });
      b.article('cord6', 1, 'tight between the two screw eyes, for the curtain');
    }
    b.bending({ name: 'Counter (child of 30 kg sitting on it)', L: 2 * xi, t: T, w: 118, n: 2, P: 300 });
    b.tilt({ name: 'child of 25 kg hanging on the edge of the counter', P: 250, armLoad: 70, armWeight: Y, advice: 'Make it deeper, or fix it to the wall.' });
    b.message('info', 'Keep the curtain cord out of reach of children under three, and short: no loop that a head fits through.');
    b.message('info', 'Use paint or lacquer that is safe for toys (EN 71-3). Blackboard paint on the sign lets the children write the prices of the day.');
    b.size('front', [-X - T, 0, 0], [X + T, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
    b.size('front', [X, 0, 0], [X, 0, C], 'v', 'right', 0);
    b.size('front', [X, 0, C], [X, 0, H - 190], 'v', 'right', 0);
    b.size('side', [0, -Y - 70, 0], [0, Y, 0], 'h', 'lower', 0);
    b.infoLine('Outside dimension (W × D × H)', `${p.width + 2 * T} × ${p.depth + 70} × ${H} mm`);
    b.infoLine('Opening', `${2 * xi} × ${H - 190 - C} mm`);
    b.step('Cut all parts to length, round over the edges and sand them.');
    b.step('Make the two sides: a front and a rear post with three rails between them, and the boards screwed on from inside.');
    b.step('Join the sides with the rear rails, then screw the front boards and the sign on from inside the posts. Check the diagonals.');
    b.step('Glue and screw the cleat behind the front boards. Screw the inner shelf and the counter on from below, through the rails and the cleat.');
    b.step(p.curtain ? 'Sand and lacquer. Screw in the two eyes, pull the cord tight and hang the curtain on it with clips.' : 'Sand and lacquer.');
  },
};

/** Undersides of the rails between the posts of a side. */
const SIDE_RAILS = (H, C) => [180 - P, C - T - P, H - P - 20];

/** Two posts, three rails between them and lying boards on the outside up to the counter. */
function side({ b, A, X, Y, H, C, xi, yi }, s) {
  b.begin(s < 0 ? 'Left side' : 'Right side', 'two posts with rails between them, boards screwed on from inside');
  for (const d of [-1, 1]) A.block('Post', '45x45', [s * xi, d * Y, 0], [s * X, d * yi, H], { remark: 'round over the edges' });
  for (const z of SIDE_RAILS(H, C)) {
    A.block('Side rail', '45x45', [s * xi, -yi, z], [s * X, yi, z + P]);
    for (const d of [-1, 1]) for (const dx of [-9, 9]) A.screw([s * (X - P / 2) + dx, d * Y, z + P / 2 + dx / 3], [0, -d, 0], { through: P, receive: 300, insertion: 55, type: 'structuralScrew5', label: 'post–side rail (sunk, filled)' });
  }
  for (const q of distribution(60, C - T, 95, 3, 'equal')) {
    A.block('Side board', '21x95', [s * X, -Y, q.a0], [s * (X + T), Y, q.a1], { rip: q.rip, ripCuts: q.rip ? 1 : 0, visible: 'front' });
    for (const d of [-1, 1]) for (const f of [0.25, 0.75]) A.screw([s * xi, d * (Y - 30), q.a0 + f * (q.a1 - q.a0)], [s, 0, 0], { through: P, receive: T, insertion: 15, type: 'woodScrew', label: 'post–side board (from inside)' });
  }
  b.end();
}

function rails({ b, A, Y, H, C, xi, X, yi }) {
  b.begin('Rear rails', 'keep the sides apart; the child stands between them');
  for (const z of [180 - P, H - P - 20]) {
    A.block('Rear rail', '45x45', [-xi, yi, z], [xi, Y, z + P]);
    // the side boards cover the lower joint on the outside
    if (z < C) for (const s of [-1, 1]) for (const dz of [12, 33]) slantedScrew(A, [s * xi, yi, z + dz], s, 1, 'rear rail–post');
    else for (const s of [-1, 1]) for (const dz of [-9, 9]) A.screw([s * X, Y - P / 2 + dz / 3, z + P / 2 + dz], [-s, 0, 0], { through: P, receive: 300, insertion: 55, type: 'structuralScrew5', label: 'post–rear rail (sunk, filled)' });
  }
  b.end();
}

/** Boards up to the counter and the sign at the top, over the ends of the side boards. */
function front({ b, A, X, Y, H, C, yi }) {
  b.begin('Front', 'lying boards and a sign, screwed on from inside the posts');
  const put = (name, size, q, extra = {}) => {
    A.block(name, size, [-X - T, -Y - T, q.a0], [X + T, -Y, q.a1], { rip: q.rip, ripCuts: q.rip ? 1 : 0, visible: 'front', ...extra });
    // clear of the side rails, which end behind the posts
    const at = [0.25, 0.75].map((f) => { const z = q.a0 + f * (q.a1 - q.a0) + (f < 0.5 ? 6 : -6), r = SIDE_RAILS(H, C).find((a) => z > a - 8 && z < a + P + 8); return r === undefined ? z : [r - 10, r + P + 10].filter((v) => v > q.a0 + 9 && v < q.a1 - 9).sort((v, w) => Math.abs(v - z) - Math.abs(w - z))[0] ?? z; });
    for (const s of [-1, 1]) for (const z of at) A.screw([s * (X - 14), -yi, z], [0, -1, 0], { through: P, receive: T, insertion: 15, type: 'woodScrew', label: 'post–front board (from inside)' });
  };
  for (const q of distribution(60, C - T, 95, 3, 'equal')) put('Front board', '21x95', q);
  for (const q of distribution(H - 190, H, 95, 0, 'equal')) put('Sign board', '21x95', q, { remark: 'paint the name of the shop on it' });
  b.end();
}

/** Boards from side to side, the outer ones between the posts; over: how far the front one reaches past the front boards. */
function shelf({ b, A, X, Y, xi, yi }, z, name, over) {
  const rows = [...(over ? [{ a0: -Y - over, a1: -yi }] : [{ a0: -Y, a1: -yi }]), ...distribution(-yi, yi, 118, 2, 'equal'), ...(over ? [] : [{ a0: yi, a1: Y }])];
  b.begin(name, 'boards on the side rails, screwed from below');
  for (const q of rows) {
    const w = q.a1 - q.a0, mid = q.a0 >= -yi - 0.1 && q.a1 <= yi + 0.1;
    if (!mid && !over) continue;                           // the inner shelf ends at the posts
    const x = mid ? X - 1 : xi - 1, size = '21x118';
    // the front board of the counter rests on a cleat behind the front boards, so that comes first
    const cl = mid ? null : cornerCleat(A, { name: 'Counter cleat', u0: -xi, u1: xi, v: -Y, side: 1, z, outside: false, receive: T, label: 'counter cleat–front board (+ glue)' });
    A.block(`${name} board`, size, [-x, q.a0, z], [x, q.a1, z + T], { rip: w, ripCuts: 1, visible: 'upper', remark: 'round over the edges' });
    if (mid) for (const s of [-1, 1]) for (const f of [0.25, 0.75]) A.screw([s * (X - P / 2), q.a0 + f * w, z - P], [0, 0, 1], { through: P, receive: T, insertion: 15, type: 'woodScrew', label: 'side rail–board (from below)' });
    else for (const dx of [-xi + 60, -xi / 3, xi / 3, xi - 60]) cl.lower(dx, { receive: T, label: 'counter–cleat (from below)' });
  }
  b.end();
}
