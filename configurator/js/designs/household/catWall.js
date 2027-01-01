// Climbing wall for cats: uprights screwed to the studs every 600 mm, stand on the floor, and carry shelves, a bridge, a
// sleeping box and a scratching post on hidden arms with a knee brace. The route is laid out to the size of the wall.
// Distances: 300–460 mm up (older and young cats), up to 600 across, shelves ± 280 deep (therefinedfeline.com and catster.com, read
// 2027-01-01). A cat that lands gives about three times its weight for a moment.
// Axes: x along the wall, y = 0 the wall (front at −y), z up from the floor.
import { parseSize } from '../../core/catalogue.js';
import { axes, cornerCleat, distribution } from '../../blocks/basis.js';
import { boardBox, boxBoards } from '../../blocks/boardBox.js';
import { knee } from '../../blocks/brace.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { ROPE, ropeWrap } from '../../blocks/ropeWrap.js';
import { wallCheck, wallParameter } from '../../blocks/wallHanging.js';

const STUD = 600, R = 45, RW = 95, ARM = 240, AT = 45, KN = 170;   // upright 45 × 95; arm length and thickness; leg of the knee brace
const W = 400, D = 285, BOX = { w: 420, d: 300, h: 285 };           // shelf; sleeping box
const POST = 70, LOW = 60, HEAD = 480;                              // scratching post; its underside; room from the highest level to the ceiling
const STEPS = { young: 400, calm: 330 };

export default {
  id: 'catWall', name: 'Climbing wall for cats', sv: 'Klättervägg för katt', category: 'Animals', outside: false,
  description: 'A route along the wall for your cat: shelves at jumping distance, a bridge, a scratching post and a sleeping box at the top. Uprights on the studs carry it all, with braces under the shelves and no screws in sight. The layout follows from the size of your wall.',
  parameters: [
    number('width', 'Width on the wall', 1600, 3400, 2200, { step: 100, hint: 'an upright on every stud: one every 600 mm' }),
    number('height', 'Height of the room', 2000, 2700, 2400, { step: 50 }),
    { id: 'cat', label: 'Cat', group: 'Layout', type: 'choice', defaultValue: 'young', options: [{ value: 'young', label: 'young and agile: steps up to 400 mm' }, { value: 'calm', label: 'older, heavy or careful: steps up to 330 mm' }] },
    { id: 'kg', label: 'Weight of the heaviest cat', group: 'Load', type: 'number', unit: 'kg', min: 4, max: 12, step: 1, defaultValue: 6 },
    { id: 'bridge', label: 'Bridge', group: 'Layout', type: 'tick', defaultValue: true },
    { id: 'box', label: 'Sleeping box at the top', group: 'Layout', type: 'tick', defaultValue: true },
    { id: 'post', label: 'Scratching post', group: 'Layout', type: 'tick', defaultValue: true },
    { id: 'mirror', label: 'Route starts at the', group: 'Layout', type: 'choice', defaultValue: 'left', options: [{ value: 'left', label: 'left' }, { value: 'right', label: 'right' }] },
    { id: 'mat', label: 'Carpet on the shelves', group: 'Material', type: 'tick', defaultValue: true, hint: 'smooth wood is slippery to land on' },
    wallParameter, { ...boxBoards('turn the planed side up and sand it', 95) }, finishParameter('furnitureOil'),
  ],
  groups: () => ['structural', 'planed', 'panel', 'batten'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const n = Math.floor((p.width - W) / STUD) + 1, top = p.height - HEAD, m = Math.ceil(top / STEPS[p.cat] - 1e-6), pitch = Math.floor(top / m / 5) * 5;
    const route = findRoute(n, m, pitch, p), s = p.mirror === 'right' ? -1 : 1;
    if (p.bridge && !route.some((q) => q.length > 1)) b.adjusted('No room for a bridge on this wall: shelves only.');
    const k = { b, p, pitch, route, t: parseSize(p.board).t, xOf: (/** @type {number} */ r) => s * (r - (n - 1) / 2) * STUD, rope: 0, mat: 0, xs: /** @type {number[]} */ ([]) };
    const used = [...new Set(route.flat())].sort((x, y) => x - y);
    const levels = (/** @type {number} */ r) => route.flatMap((q, i) => (q.includes(r) ? [i] : []));
    const post = p.post ? postRail(route, n, pitch) : -1;
    for (const r of [...new Set([...used, ...(post >= 0 ? [post] : [])])]) upright(k, r, levels(r), r === post);
    for (const [i, q] of route.entries()) q.length > 1 ? bridge(k, q, i) : p.box && i === m - 1 ? sleepingBox(k, q[0], i) : shelf(k, q[0], i);
    report(k, used);
  },
};

/** Underside of what lies on the arms at level i, seen from its surface: shelf boards, or slats on bearers for a bridge. */
const surface = (/** @type {any} */ k, /** @type {number} */ i) => (i + 1) * k.pitch;
const armTop = (/** @type {any} */ k, /** @type {number} */ i) => surface(k, i) - (k.route[i].length > 1 ? 28 + 45 : k.t);

/**
 * Lays a route of m levels over n uprights: each level on the next upright, never above the level before it, one bridge over two
 * uprights. Chosen: the most variety, and an upright that stays free below for the scratching post.
 */
function findRoute(n, m, pitch, p) {
  let best = /** @type {any} */ (null), score = -1;
  const near = (a, c) => Math.min(...a.flatMap((x) => c.map((y) => Math.abs(x - y))));
  const walk = (path) => {
    if (path.length === m) {
      const s = 20 * (p.post && postRail(path, n, pitch) >= 0 ? 1 : 0) + 12 * (path.some((q) => q.length > 1) ? 1 : 0) + 3 * new Set(path.flat()).size;
      if (s > score) { score = s; best = path; }
      return;
    }
    const i = path.length, last = path[i - 1], bridged = path.some((q) => q.length > 1), end = i === m - 1;
    const options = Array.from({ length: n }, (_, r) => [r]);
    if (p.bridge && !bridged && i > 0 && !end) for (let r = 0; r + 1 < n; r++) options.push([r, r + 1]);
    for (const q of options) if (!last || near(q, last) === 1) walk([...path, q]);
  };
  walk([]);
  return best;
}

/** Upright with at least 700 mm free above the floor for the scratching post: the one free highest up. */
function postRail(route, n, pitch) {
  let best = -1, free = 699 + LOW;
  for (let r = 0; r < n; r++) {
    const i = route.findIndex((q) => q.includes(r)), z = i < 0 ? 1e4 + r : (i + 1) * pitch - 73 - AT - KN - 20;
    if (z > free) { free = z; best = r; }
  }
  return best;
}

/** One upright with its arms and braces, screwed together from the rear before it goes on the wall. */
function upright(k, r, levels, post) {
  const { b, p } = k, x = k.xOf(r), arms = levels.map((i) => armTop(k, i)), zPost = post ? Math.min(LOW + 850, (arms[0] ?? 1e4) - AT - KN - 20) : 0;
  const H = arms.length ? arms.at(-1) + 110 : zPost + 60;
  k.xs.push(x);
  b.newUnit();
  if (post) { b.begin('Scratching post on its blocks', 'made before it goes on the upright'); scratchingPost(k, x, zPost); b.end(); }
  b.begin('Upright with arms', 'arms and knee braces screwed on from the rear; then the whole goes on the wall');
  b.block({ name: 'Upright', section: '45x95', min: [x - RW / 2, -R, 0], max: [x + RW / 2, 0, H], remark: 'stands on the floor, that carries the weight; notch it over the skirting board', chamfer: { direction: [0, -1, 1], size: 20 } });
  for (const z of arms) {
    b.block({ name: 'Arm', section: '45x95', min: [x - RW / 2, -R - ARM, z - AT], max: [x + RW / 2, -R, z], chamfer: { direction: [0, -1, -1], size: 20 }, remark: 'flat under the shelf; end exactly square' });
    for (const d of [-30, 30]) b.screw({ pos: [x + d, 0, z - AT / 2], dir: [0, -1, 0], through: R, receive: ARM, insertion: 75, type: 'structuralScrew6', label: 'upright–arm (from behind, + glue)' });
    knee(b, { name: 'Knee brace', size: '45x45', corner: [x - 22.5, -R, z - AT], post: [0, 0, -1], beam: [0, -1, 0], r: KN, n: [1, 0, 0], remark: 'both ends 45°, tight against upright and arm' });
    for (const [d, c] of [[-10, KN - 42], [10, KN - 57]]) {
      b.screw({ pos: [x + d, 0, z - AT - c], dir: [0, -1, 0], through: R, receive: 42, insertion: 35, type: 'structuralScrew5', label: 'upright–knee brace (from behind, + glue)' });
      b.screw({ pos: [x + d, -R - c, z], dir: [0, 0, -1], through: AT, receive: 42, insertion: 35, type: 'structuralScrew5', label: 'arm–knee brace (from above, + glue)' });
    }
    b.glue(2);
  }
  b.end();
  // wall screws: clear of arms, braces and the blocks of the post, at most 600 apart
  const busy = [...arms.map((z) => [z - AT - KN - 12, z + 12]), ...(post ? [[LOW - 15, zPost + 15]] : [])], free = (z) => busy.every(([a, c]) => z < a || z > c);
  const zs = []; let z = 35;
  while (z < H - 35) { let q = z; while (q > (zs.at(-1) ?? 0) + 40 && !free(q)) q -= 5; if (!free(q) || (zs.length && q <= zs.at(-1) + 40)) { q = z; while (!free(q) && q < H - 35) q += 5; } zs.push(q); z = q + 560; }
  if (H - 35 - zs.at(-1) > 60) zs.push(H - 35);
  for (const q of zs) b.hole({ pos: [x, -R, q], dir: [0, 1, 0], d: 10, L: R, label: 'wall: screw 6 × 100 into a stud or a plug, countersunk and filled with a wood plug' });
  b.article('houseScrew6', zs.length, 'uprights to the studs');
  b.article('woodDowel', zs.length, 'wood plug Ø10 over the countersunk wall screw');
  k.screws = Math.min(k.screws ?? 99, zs.length); k.gap = Math.max(k.gap ?? 0, ...zs.slice(1).map((v, i) => v - zs[i]));
}

/** Post in front of the upright on two blocks, so the rope goes all the way round. */
function scratchingPost(k, x, zt) {
  const { b } = k, y1 = -2 * R, h = POST / 2, B = 95;
  b.block({ name: 'Scratching post', section: '70x70', min: [x - h, y1 - POST, LOW], max: [x + h, y1, zt], remark: 'round over the edges (r 5)' });
  for (const z of [LOW, zt - B]) {
    b.block({ name: 'Post block', section: '45x95', min: [x - RW / 2, y1, z], max: [x + RW / 2, -R, z + B], remark: 'no rope here' });
    for (const d of [-1, 1]) {
      b.screw({ pos: [x + d * 20, -R, z + B / 2 + d * 25], dir: [0, -1, 0], through: R, receive: POST, insertion: 50, type: 'structuralScrew5', label: 'post block–scratching post (from behind, + glue)' });
      b.screw({ pos: [x - d * 30, 0, z + B / 2 + d * 25], dir: [0, -1, 0], through: R, receive: R, insertion: 35, type: 'structuralScrew5', label: 'upright–post block (from behind, + glue)' });
    }
    b.glue(2);
  }
  k.rope = Math.ceil((ropeWrap(b, { x, y: y1 - h, q: h, za: LOW + B + 3, zb: zt - B - 3 }) * 1.05) / 5) * 5;
  k.scratch = Math.round(zt - LOW - 2 * B - 6);
  b.article('sisalRope', k.rope, 'real sisal without oil or colouring; glued and wound turn against turn, both ends screwed down');
}

/** Carpet on a shelf, 15 mm inside its edges. */
function mat({ b, p }, x0, x1, y0, y1, z, k) {
  if (!p.mat) return;
  k.mat += ((x1 - x0) * (y1 - y0)) / 1e6;
  b.cladding({ name: 'Carpet', poly: [[x0 + 15, y0 + 15, z], [x1 - 15, y0 + 15, z], [x1 - 15, y1 - 15, z], [x0 + 15, y1 - 15, z]], n: [0, 0, 1], as: [1, 0, 0], t: 5, colour: '#8d9488', kg: 0.3 });
}

/** Shelf of boards along the wall, screwed on from below through the arm. */
function shelf(k, r, i) {
  const { b, p, t } = k, x = k.xOf(r), z = armTop(k, i), rows = distribution(-R - D, -R, 95, 0, 'equal');
  b.begin('Shelf', 'boards glued edge to edge, screwed on from below through the arm');
  for (const q of rows) {
    b.block({ name: 'Cat shelf board', section: p.board, min: [x - W / 2, q.a0, z], max: [x + W / 2, q.a1, z + t], rip: q.rip, ripCuts: q.rip ? 1 : 0, glued: true, visible: 'upper', remark: 'round the corners (r 30) and all edges' });
    const lo = Math.max(q.a0 + 18, -R - ARM + 32), hi = q.a1 - 18;
    for (const y of [lo, hi]) for (const d of [-32, 32]) b.screw({ pos: [x + d, y, z - AT], dir: [0, 0, 1], through: AT, receive: t, insertion: 15, type: 'woodScrew', label: 'arm–shelf board (from below)' });
  }
  b.glue(rows.length - 1);
  b.end();
  mat(k, x - W / 2, x + W / 2, -R - D, -R, z + t, k);
}

/** Bridge over two uprights: slats with gaps on two bearers that lie on the arms. */
function bridge(k, q, i) {
  const { b } = k, xs = q.map(k.xOf), xa = Math.min(...xs) - W / 2, xb = Math.max(...xs) + W / 2, z = armTop(k, i), ys = [-R - 30 - 45, -R - 205];
  b.begin('Bridge', 'slats screwed on two bearers from below');
  for (const y of ys) {
    b.block({ name: 'Bridge bearer', section: '45x45', min: [xa, y, z], max: [xb, y + 45, z + 45], remark: 'ends bevelled', chamfer: [{ direction: [-1, 0, -1], size: 12 }, { direction: [1, 0, -1], size: 12 }] });
    for (const x of xs) for (const d of [-30, 30]) b.screw({ pos: [x + d, y + 22.5 + d / 5, z - AT], dir: [0, 0, 1], through: AT, receive: 45, insertion: 35, type: 'structuralScrew5', label: 'arm–bridge bearer (from below)' });
  }
  const n = Math.round((xb - xa + 15) / 60), g = (xb - xa - n * 45) / (n - 1);
  for (let j = 0; j < n; j++) {
    const x = xa + j * (45 + g);
    b.block({ name: 'Bridge slat', section: '28x45', groups: ['batten'], min: [x, -R - D + 20, z + 45], max: [x + 45, -R - 5, z + 73], visible: 'upper', remark: 'sand smooth, edges rounded' });
    for (const y of ys) for (const d of [-9, 9]) b.screw({ pos: [x + 22.5 + d, y + 22.5 + d, z], dir: [0, 0, 1], through: 45, receive: 28, insertion: 15, type: 'woodScrew', label: 'bridge bearer–slat (from below)' });
  }
  b.end();
  k.bridgeL = xb - xa; k.bridgeGap = g;
}

/** Sleeping box on the highest arm, open on the side where the cat comes from. */
function sleepingBox(k, r, i) {
  const { b, p, t } = k, x = k.xOf(r), z = armTop(k, i), from = Math.min(...k.route[i - 1].map((q) => k.xOf(q))) < x ? -1 : 1;
  const A = axes(b, { o: [x, -R - BOX.d / 2, 0] }), X = BOX.w / 2, Y = BOX.d / 2;
  b.begin('Sleeping box', 'boards screwed from the inside to four posts; one end stays open');
  const B = boardBox(A, { X, Y, z0: z, H: BOX.h, size: p.board, ends: [from > 0, from < 0], low: 34, name: 'Sleeping box' });
  for (const s of [-1, 1]) {
    const c = cornerCleat(A, { name: 'Roof cleat', u0: -B.xi + 1, u1: B.xi - 1, v: s * B.yi, side: -s, z: B.top, outside: false, receive: t, label: 'roof cleat–box side (from inside, + glue)' });
    for (const q of distribution(-X, X, 95, 0, 'equal')) {
      if (s < 0) A.block('Box roof board', p.board, [q.a0, -Y, B.top], [q.a1, Y, B.top + t], { rip: q.rip, ripCuts: q.rip ? 1 : 0, glued: true, visible: 'upper' });
      for (const u of new Set([q.a0 + 18, q.a1 - 18].map((v) => Math.min(B.xi - 14, Math.max(-B.xi + 14, v))))) c.lower(u, { receive: t, label: 'roof cleat–roof board (from below)' });
    }
  }
  b.glue(5);
  b.end();
  for (const q of distribution(-X, X, 95, 0, 'equal')) {
    const lo = Math.max(q.a0 + 10, -RW / 2 + 10), hi = Math.min(q.a1 - 10, RW / 2 - 10);
    for (const u of hi - lo > 20 ? [lo, hi] : hi >= lo ? [(lo + hi) / 2] : []) for (const v of [-R - 50, -R - 200]) b.screw({ pos: [x + u, v, z - AT], dir: [0, 0, 1], through: AT, receive: t, insertion: 15, type: 'woodScrew', label: 'arm–sleeping box (from below)' });
  }
  k.boxTop = B.top + t;
}

function report(k, used) {
  const { b, p, pitch, route, t, xs } = k, P = 30 * p.kg, x0 = Math.min(...xs), x1 = Math.max(...xs), xa = Math.min(...route.flat().map(k.xOf)) - W / 2, xb = Math.max(...route.flat().map(k.xOf)) + W / 2;
  b.bending({ name: 'Shelf board (cat landing on the end, 3 × its weight)', L: W / 2 - RW / 2, t, w: 95, P, kind: 'cantilever' });
  b.bending({ name: 'Arm in front of the knee brace (cat landing on the front edge)', L: D - KN + 60, t: AT, w: RW, P, kind: 'cantilever' });
  if (k.bridgeL) b.bending({ name: 'Bridge bearers (cat landing in the middle)', L: STUD, t: 45, w: 45, n: 2, P });
  // the arm with its brace tries to turn: the two screws in the end grain pull, the foot of the brace presses
  const pull = (P * D) / KN, hold = 2 * 300;
  b.infoLine('Arm on the upright', `a landing of ${Math.round(P / 9.81)} kg pulls with ${Math.round(pull)} N on two screws that hold ${hold} N`);
  if (pull > hold) b.message('error', 'The arm can come loose from the upright under this cat: choose a lower weight, or one cat at a time.', 'strength.wall');
  wallCheck(b, { kg: 3 * p.kg + 12, e: R + D, h: Math.min(600, k.gap || 600), top: 1, all: k.screws, wall: p.wall, short: false, bought: false });
  if (k.mat) b.article('catCarpet', Math.ceil(k.mat * 1.1 * 10) / 10, 'low pile, no loops; with double-sided tape, so you can replace it');
  b.message('warning', 'Screw every upright into a stud or into solid masonry, never into plasterboard alone: a cat that takes a run pulls much harder than its weight. Children must not climb on it; hang nothing else on it.');
  b.message('info', 'Keep the landing places clear, and do not build over a cooker, an aquarium or a cot. Is the cat careful, then start with the lowest two shelves and a treat on each. Check the screws and the rope every few months.');
  b.message('info', 'Use only oil or water-based varnish that is safe for toys (EN 71-3), and keep the cat away until it is dry.');
  if (used.length < xs.length) b.message('info', 'One upright carries only the scratching post.');
  const H = Math.max(k.boxTop ?? 0, surface(k, route.length - 1));
  b.infoLine('Outside dimension (W × D × H)', `${Math.round(Math.max(xb, x1 + RW / 2) - Math.min(xa, x0 - RW / 2))} × ${R + Math.max(D, BOX.d)} × ${Math.round(H)} mm`);
  b.infoLine('Route', `${route.length} levels, ${pitch} mm up and ${STUD} mm across from middle to middle each time`);
  b.infoLine('Uprights', `${xs.length}, on the studs at ${STUD} mm`);
  if (k.scratch) b.infoLine('Scratching height', `${k.scratch} mm of rope in one piece, ${k.rope} m of sisal Ø${ROPE} mm`);
  b.step('Find the studs and mark their middles from floor to top; move the whole layout sideways until every upright is on one. Masonry: any place will do, 600 mm apart.');
  if (k.scratch) b.step('Scratching post: screw the two blocks on the rear of the post, wind the rope between them with wood glue, turn against turn, and screw both ends down.');
  b.step('Saw the uprights, arms and knee braces. Mark the heights on all uprights side by side on the floor. Glue and screw the arms on from the rear, exactly square, then the braces tight in the corner.');
  if (k.scratch) b.step('Screw the scratching post with its blocks to its upright from the rear.');
  b.step('Notch the uprights over the skirting board and stand them on the floor. Check with a level that the arms of neighbours match, and screw them to the studs, top screw first. Glue plugs over the screws.');
  b.step('Glue the shelf boards, saw the corners round (r 30), round over the edges and oil them. Lay them on the arms and screw them on from below.');
  if (k.bridgeL) b.step(`Screw the slats of the bridge on its two bearers from below, ${Math.round(k.bridgeGap)} mm apart, then the bridge on the arms.`);
  if (k.boxTop) b.step('Screw the sleeping box together from the inside and put it on the highest arm with its open end towards the route.');
  b.step('Pull hard at every shelf, at the front and at both ends. Nothing may move. Only then does the cat go on it.');
  b.size('front', [xa, 0, 0], [xb, 0, 0], 'h', 'lower', 0);
  b.size('front', [Math.min(xa, x0), 0, 0], [Math.min(xa, x0), 0, H], 'v', 'left', 1);
  for (let i = 0; i < route.length; i++) b.size('front', [Math.max(xb, x1), 0, i * pitch], [Math.max(xb, x1), 0, (i + 1) * pitch], 'v', 'right', 0);
  b.size('side', [0, -R - Math.max(D, BOX.d), 0], [0, 0, 0], 'h', 'lower', 0);
}
