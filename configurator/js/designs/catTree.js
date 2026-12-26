// Cat scratching post: a heavy base of 45 mm boards, two posts with sisal rope and three platforms at jumping distance.
//  - posts screwed to the base from below, into the end grain, with glue; the top is fixed to the wall: that takes the sideways push of a
//    jumping cat, which would tip a high narrow post;
//  - platforms on two bearers on both sides of the post, with two carriage bolts M10 right through.
import { axes, distribution } from '../blocks/basis.js';
import { finishParameter, number } from '../blocks/parameters.js';

const P = 95, B = 45, T = 21, ROPE = 8, CAT = 8;               // post, bearers and base boards, platforms, rope, heavy cat (kg)

export default {
  id: 'catTree', name: 'Cat scratching post', sv: 'Klösträd', category: 'Living room', outside: false,
  description: 'Scratching post for one or two cats in solid pine: heavy base, two thick posts with sisal rope to stretch out on and three platforms, the highest with a raised edge. Fixed to the wall at the top.',
  parameters: [
    number('height', 'Height of the top platform', 1100, 1800, 1400),
    number('width', 'Width of the base', 700, 900, 760),
    number('depth', 'Depth of the base', 450, 600, 500),
    { id: 'rope', label: 'Sisal rope', group: 'Material', type: 'choice', defaultValue: 'both', options: [{ value: 'both', label: 'On both posts' }, { value: 'high', label: 'Only on the high post' }] },
    { id: 'edge', label: 'Raised edge on the top platform', group: 'Material', type: 'tick', defaultValue: true, hint: 'cats like to lie against something' },
    finishParameter('furnitureOil'),
  ],
  groups: () => ['structural', 'planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const A = axes(b), X = p.width / 2, Y = p.depth / 2, z0 = 2 * B, H = p.height;
    const xa = 45, ya = Y - 200, xb = -X + 175, yb = -Y + 185;   // centres of the high and of the short post
    const h1 = Math.round((H * 0.34) / 10) * 10, h2 = Math.round((H * 0.67) / 10) * 10;   // tops of the lower platforms
    const c = { p, b, A, X, Y, z0, H, xa, ya, xb, yb, h1, h2 };
    base(c);
    posts(c);
    platforms(c);
    ropes(c);
    finish(c);
  },
};

/** Base: boards 45 mm across on three battens, screwed from below. */
function base(c) {
  const { b, A, X, Y, z0 } = c;
  b.begin('Base', 'boards 45 × 145 on two battens, screwed on from below');
  for (const x of [-X + 40, X - 40 - 95]) A.block('Base batten', '45x95', [x, -Y + 10, 0], [x + 95, Y - 10, B], { remark: 'felt under it' });
  const boards = distribution(-Y, Y, 145, 3, 'equal').map((q) => ({ q, d: A.block('Base board', '45x145', [-X, q.a0, B], [X, q.a1, z0], { visible: 'upper', rip: q.rip, ripCuts: q.rip ? 1 : 0, remark: 'round over the edges' }) }));
  for (const { q } of boards) for (const x of [-X + 87.5, X - 87.5]) for (const f of [-1, 1]) A.screw([x + f * 22, (q.a0 + q.a1) / 2 + f * 28, 0], [0, 0, 1], { through: B, receive: B, insertion: 35, type: 'structuralScrew5', label: 'base batten–base board (from below, + glue)' });
  b.glue(4);
  b.end();
  c.boards = boards.map((v) => v.q);
}

/** Both posts on the base: four long screws from below, spread over the boards under the post. */
function posts(c) {
  const { b, A, z0, H, xa, ya, xb, yb, h1, boards } = c;
  for (const [name, x, y, top] of /** @type {[string, number, number, number][]} */ ([['High post', xa, ya, H - T], ['Short post', xb, yb, h1 - T]])) {
    A.block(name, '95x95', [x - P / 2, y - P / 2, z0], [x + P / 2, y + P / 2, top], { remark: 'saw the lower end exactly square' });
    // every screw at least 12 mm from the edge of a base board
    const at = (v) => { const q = boards.find((r) => v >= r.a0 - 3 && v <= r.a1 + 3) ?? boards[0]; return Math.min(Math.max(v, q.a0 + 12), q.a1 - 12); };
    for (const dx of [-26, 26]) for (const dy of [-28, 28]) A.screw([x + dx, at(y + dy), B], [0, 0, 1], { through: B, receive: 400, insertion: 95, type: 'structuralScrew6', label: 'base–post (from below, + glue)' });
    b.glue(1);
  }
}

/** One platform: bearers on both sides of the post with bolts, boards across them, screwed on from below. */
function platform(c, { name, x0, x1, y0, y1, x, y, top, cut = null }) {
  const { b, A } = c, z = top - T, ends = [x0 + 15, x1 - 15];
  b.begin(name, 'two bearers with carriage bolts through the post; boards across, screwed on from below');
  // bearer from the far side of the post to the free end of the platform
  const u0 = cut ? x - P / 2 : ends[0], u1 = ends[1];
  for (const s of [-1, 1]) A.block('Platform bearer', '45x45', [u0, y + s * (P / 2 + B / 2) - B / 2, z - B], [u1, y + s * (P / 2 + B / 2) + B / 2, z], { chamfer: [...(cut ? [] : [{ direction: [-1, 0, -1], size: 20 }]), { direction: [1, 0, -1], size: 20 }], remark: 'free ends chamfered at 45°' });
  for (const dx of cut ? [-6, 28] : [-22, 22]) b.bolt({ pos: [x + dx, y - P / 2 - B, z - B / 2], dir: [0, 1, 0], clamp: P + 2 * B, label: 'platform bearers–post' });
  for (const q of distribution(cut ?? x0, x1, 95, 3, 'equal')) {
    A.block('Platform board', '21x95', [q.a0, y0, z], [q.a1, y1, top], { visible: 'upper', rip: q.rip, ripCuts: q.rip ? 1 : 0, remark: 'round over the edges well' });
    // two screws per bearer, clear of its chamfered ends
    const lo = Math.max(q.a0 + 14, u0 + (cut ? 10 : 30)), hi = Math.min(q.a1 - 14, u1 - 30);
    for (const s of [-1, 1]) for (const [u, d] of [[lo, -9], [hi, 9]]) A.screw([u, y + s * (P / 2 + B / 2) + d, z - B], [0, 0, 1], { through: B, receive: T, insertion: 15, type: 'structuralScrew5', label: 'platform–bearer (from below)' });
  }
  return z;
}

/** Low platform on the short post, middle one beside the high post, the highest on top of it with a raised edge. */
function platforms(c) {
  const { p, b, A, X, Y, H, xa, ya, xb, yb, h1, h2 } = c, r = P / 2 + ROPE;
  platform(c, { name: 'Low platform', x0: xb - 165, x1: Math.min(xb + 165, xa - r - 4), y0: yb - 170, y1: yb + 170, x: xb, y: yb, top: h1 });
  b.end();
  platform(c, { name: 'Middle platform', x0: xa - P / 2, x1: X, y0: ya - 165, y1: Y - 20, x: xa, y: ya, top: h2, cut: xa + P / 2 + 3 });
  b.end();
  const x0 = xa - 285, x1 = xa + 145, y0 = Y - 400;
  platform(c, { name: 'Top platform', x0, x1, y0, y1: Y, x: xa, y: ya, top: H });
  if (p.edge) {
    for (const [a, e] of [[x0, x0 + T], [x1 - T, x1]]) {
      A.block('Raised edge', '21x43', [a, y0, H], [e, Y, H + 43], { visible: 'upper', chamfer: { direction: [0, -1, 1], size: 20 }, remark: 'round over the edges well' });
      for (const y of [y0 + 50, (y0 + Y) / 2, Y - 50]) A.screw([(a + e) / 2, y, H - T], [0, 0, 1], { through: T, receive: 43, insertion: 30, type: 'woodScrew', label: 'platform–raised edge (from below, + glue)' });
    }
    A.block('Raised edge', '21x43', [x0 + T, Y - T, H], [x1 - T, Y, H + 43], { visible: 'upper', remark: 'round over the edges well' });
    for (const q of distribution(x0, x1, 95, 3, 'equal')) for (const x of [Math.max(q.a0, x0 + T) + 14, Math.min(q.a1, x1 - T) - 14]) A.screw([x, Y - T / 2, H - T], [0, 0, 1], { through: T, receive: 43, insertion: 30, type: 'woodScrew', label: 'platform–raised edge (from below, + glue)' });
    b.glue(2);
  }
  b.end();
  c.top = { x0, x1, y0 };
}

/** Rope round the posts, turn against turn: four faces in the picture, metres in the shopping list. */
function ropes(c) {
  const { p, b, z0, H, xa, ya, xb, yb, h1, h2 } = c, parts = [[xa, ya, z0 + 15, h2 - T - B - 5], [xa, ya, h2 + 5, H - T - B - 5], ...(p.rope === 'both' ? [[xb, yb, z0 + 15, h1 - T - B - 5]] : [])];
  let m = 0;
  for (const [x, y, za, zb] of parts) {
    const h = zb - za, q = P / 2;
    m += ((h / ROPE) * (4 * P + Math.PI * ROPE)) / 1000;
    for (const [n, as, w] of /** @type {[number[], number[], number][]} */ ([[[1, 0, 0], [0, 1, 0], q], [[-1, 0, 0], [0, 1, 0], q], [[0, 1, 0], [1, 0, 0], q + ROPE], [[0, -1, 0], [1, 0, 0], q + ROPE]])) {
      const pt = (u, z) => [x + n[0] * q + as[0] * u, y + n[1] * q + as[1] * u, z];
      b.cladding({ name: 'Sisal rope', poly: [pt(-w, za), pt(w, za), pt(w, zb), pt(-w, zb)], n, as: [0, 0, 1], t: ROPE, colour: '#a98d5b', kg: h * 0.0004 });
    }
  }
  c.rope = Math.ceil((m * 1.05) / 5) * 5;
  b.article('sisalRope', c.rope, 'real sisal without oil or colouring; glued and wound turn against turn, both ends screwed down');
}

/** Strength, tipping, wall anchor, sizes, info and steps. */
function finish(c) {
  const { p, b, X, Y, z0, H, xa, h1, h2, top } = c;
  // a cat that lands gives about three times its weight for a moment
  b.bending({ name: `Platform bearers (cat of ${CAT} kg landing on the edge, 3 × its weight)`, L: X - xa - P / 2, t: B, w: B, n: 2, P: CAT * 30, kind: 'cantilever' });
  b.bending({ name: `Platform board (cat of ${CAT} kg landing on the end)`, L: 150, t: T, w: 80, P: CAT * 30, kind: 'cantilever' });
  b.tilt({ name: `cat of ${CAT} kg landing on the edge of the top platform`, P: CAT * 30, armLoad: 1, armWeight: X + top.x0 + 150, advice: 'Wider base.' });
  b.tilt({ name: `cat of ${CAT} kg jumping off sideways from the low platform (its own weight as a push)`, P: CAT * 9.81, armLoad: h1, armWeight: Y, advice: 'Deeper base.' });
  b.wallAnchor({ side: 1, explanation: 'anchor the top platform to the wall' });
  b.message('warning', 'Fix the top platform to the wall before the cat uses it: a cat that jumps off a high platform pushes it over. Without that, build it no higher than the low platform. Children must not climb on it.');
  b.message('info', 'Check the rope every few months and replace it when it hangs loose: a claw or a paw can get stuck in a loop. Use only oil or water-based varnish that is safe for toys (EN 71-3), and keep the cat away until it is dry.');
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 1);
  b.size('front', [-X, 0, 0], [-X, 0, h1], 'v', 'left', 0);
  b.size('front', [X, 0, 0], [X, 0, h2], 'v', 'right', 0);
  b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
  b.infoLine('Outside dimension (W × D × H)', `${p.width} × ${p.depth} × ${H + (p.edge ? 43 : 0)} mm`);
  b.infoLine('Platforms', `at ${h1}, ${h2} and ${H} mm: ${h2 - h1} mm to jump each time`);
  b.infoLine('Scratching height', `${h2 - T - B - z0 - 20} mm of rope in one piece on the high post: a cat stretches to 70–90 cm`);
  b.infoLine('Rope', `${c.rope} m of sisal Ø${ROPE} mm`);
  b.step('Cut everything to length (cut list); saw the ends of the posts exactly square, they decide whether the post stands upright. Round over all edges of the platforms and sand well: no splinters.');
  b.step('Base: glue and screw the boards onto the two battens from below. Mark both posts on the base, drill the holes Ø6.5 through it, put glue on the end grain and drive four long screws into each post from below, drilled first in the post (Ø4).');
  b.step('Clamp the bearers in pairs on both sides of the post, level, and drill the holes Ø11 through all three. Put the carriage bolts in with the head to the front. Then screw the platform boards on from below, and the raised edge.');
  b.step('Rope: screw the end down on the back of the post, spread wood glue over 20 cm at a time and wind the rope tightly, turn against turn. Knock the turns together with a hammer and a block. Screw the other end down on the back too, with a washer.');
  b.step('Put felt under the base, push the scratching post against the wall and screw the two angle brackets under the top platform to a stud or with plugs.');
}
