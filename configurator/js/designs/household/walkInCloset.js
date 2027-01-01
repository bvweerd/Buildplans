// Walk-in closet: an open wardrobe system along one, two or three walls of a small room. Ladder frames of 45 × 45 (two posts and a top
// rail) carry the top boards; every bay gets rods, shelves, drawers or shoe shelves on laths. Where two walls meet, the runs stop 300 mm
// clear of each other and a corner unit with a diagonal front fills the corner, so nothing disappears behind a rod.
// Local axes of a run: u along the wall (to the right when you face it), v = 0 at the wall (−: into the room), z up.
import { axes, distribution } from '../../blocks/basis.js';
import { drawer, runnerLength } from '../../blocks/drawer.js';
import { finishParameter, number, screwType, sizeChoice } from '../../blocks/parameters.js';
import { roundShape } from '../../blocks/roundShape.js';
import { WALLS, wallParameter } from '../../blocks/wallHanging.js';
import { parseSize } from '../../core/catalogue.js';
import { template } from '../../language.js';

const P = 45, LATH = 22, LAP = '22x95', GAP = 2;                           // posts; support laths, 45 high: two from one board; gap between the boards
const FLOOR = 100, DIAGONAL = 300;                          // top of the lowest shelf; how far the runs stay out of the corner
const HANG = 270, ROD = 25;                                 // rod in front of the wall (a hanger is 450 wide); its diameter
const MIN_BAY = 450, SHOES = 190, SHOES_TO = 1100;          // narrowest bay; distance of the shoe shelves, up to this height
const CLOTHES = 0.35, FOLDED = 0.2;                         // N/mm: 35 kg of hanging and 20 kg of folded clothes per metre
const TUBE = { I: 6370, W: 510 };                           // steel tube Ø25 × 1.2
const METAL = '#b9bec2';

const count = (id, label, max, defaultValue, hint = undefined, extra = {}) => ({ id, label, group: 'Layout', type: 'number', min: 0, max, step: 1, defaultValue, hint, ...extra });

export default {
  id: 'walkInCloset', name: 'Walk-in closet', sv: 'Klädkammare med öppen inredning', category: 'Bedroom & kids\' room', outside: false,
  description: 'Open wardrobe system along one, two or three walls: rods, shelves, drawers and shoe shelves between slender posts, with corner shelves where the walls meet.',
  parameters: [
    { id: 'layout', label: 'Walls', group: 'Dimensions', type: 'choice', defaultValue: 'corner', options: [{ value: 'one', label: 'One wall' }, { value: 'corner', label: 'L: two walls' }, { value: 'u', label: 'U: three walls' }] },
    number('width', 'Width of the back wall', 1500, 4200, 2600, { hint: 'from wall to wall' }),
    number('left', 'Along the left wall', 1400, 4000, 2000, { hint: 'measured from the back wall', isVisible: (p) => p.layout !== 'one' }),
    number('right', 'Along the right wall', 1400, 4000, 2000, { hint: 'measured from the back wall', isVisible: (p) => p.layout === 'u' }),
    number('height', 'Height', 1900, 2400, 2100, { hint: 'top of the upper shelf; keep 250 mm free above it for boxes' }),
    { id: 'deep', label: 'Depth', group: 'Dimensions', type: 'choice', defaultValue: '4', options: [{ value: '3', label: '3 boards (± 360 mm): clothes stick out' }, { value: '4', label: '4 boards (± 480 mm)' }, { value: '5', label: '5 boards (± 600 mm)' }] },
    number('bay', 'Widest bay', 500, 1000, 900, { group: 'Layout', step: 50, hint: 'the design makes the bays of one wall equally wide' }),
    count('double', 'Bays with two rods', 6, 1, 'shirts, jackets and trousers; the bays are filled from the left end of the back wall'),
    count('long', 'Bays with one rod', 6, 1, 'dresses and coats'),
    count('drawerBays', 'Bays with drawers', 4, 1),
    { id: 'drawers', label: 'Drawers per bay', group: 'Layout', type: 'number', min: 2, max: 5, step: 1, defaultValue: 4, isVisible: (p) => p.drawerBays > 0 },
    count('shoeBays', 'Bays with shoe shelves', 4, 0, 'the other bays get shelves'),
    { id: 'shelves', label: 'Shelves per shelf bay', group: 'Layout', type: 'number', min: 2, max: 8, step: 1, defaultValue: 5 },
    { id: 'inCorner', label: 'Corner', group: 'Layout', type: 'choice', defaultValue: 'shelves', options: [{ value: 'shelves', label: 'Shelves with a diagonal front' }, { value: 'free', label: 'Left free (laundry basket, suitcase)' }], isVisible: (p) => p.layout !== 'one' },
    { id: 'cornerShelves', label: 'Shelves in a corner', group: 'Layout', type: 'number', min: 2, max: 8, step: 1, defaultValue: 4, isVisible: (p) => p.layout !== 'one' && p.inCorner === 'shelves' },
    sizeChoice('board', 'Shelf boards', '22x120', ['22x120', '21x118']),
    wallParameter,
    finishParameter('none'),
  ],
  groups: () => ['structural', 'planed', 'panel'],
  fixMat: () => 'galvanised',
  build(p0, b) {
    const p = { ...p0 }, { t: tb, w: bw } = parseSize(p.board), n = Number(p.deep), D = n * bw + (n - 1) * GAP, E = D + DIAGONAL;
    const sides = p.layout === 'one' ? [] : p.layout === 'corner' ? [-1] : [-1, 1], least = E * sides.length + 2 * P + MIN_BAY;
    if (p.width < least) { p.width = Math.ceil(least / 10) * 10; b.adjusted(`Back wall ${p0.width} → ${p.width} mm: between the corners there has to be room for one bay.`); }
    const W = p.width, c = { b, p, D, E, tb, H: p.height, zt: p.height - tb - P, rods: [], spans: { shelf: 0, rod: 0, corner: 0 } };
    const runs = wallRuns(c, W, sides);
    fill(c, runs, p0);
    runs.forEach((r, i) => { if (i && (p.inCorner === 'free')) b.newUnit(); buildRun(c, r); });
    if (p.inCorner === 'shelves') for (const s of sides) cornerUnit(c, s, W);
    finish(c, runs, W, sides);
  },
};

/** The runs along the walls with their frames: back wall first, then left and right. */
function wallRuns(c, W, sides) {
  const { b, p, E } = c, a = -W / 2 + (sides.includes(-1) ? E : 0), e = W / 2 - (sides.includes(1) ? E : 0);
  const list = [{ name: 'back wall', A: axes(b, { o: [a, 0, 0] }), L: e - a }];
  if (sides.includes(-1)) list.push({ name: 'left wall', A: axes(b, { o: [-W / 2, -p.left, 0], u: [0, 1, 0], v: [-1, 0, 0] }), L: p.left - E });
  if (sides.includes(1)) list.push({ name: 'right wall', A: axes(b, { o: [W / 2, -E, 0], u: [0, -1, 0], v: [1, 0, 0] }), L: p.right - E });
  return list.map((r) => {
    let n = Math.max(1, Math.ceil((r.L - P) / (p.bay + P) - 1e-9));
    while (n > 1 && (r.L - P) / n - P < MIN_BAY) n--;
    const cw = (r.L - P) / n - P;
    return { ...r, n, cw, bays: Array.from({ length: n }, (_, i) => ({ u0: P + i * (cw + P), u1: (i + 1) * (cw + P), kind: 'shelves' })) };
  });
}

/** Gives every bay its use, in the order of the settings; what does not fit is left out with a message. */
function fill(c, runs, p0) {
  const { b, p } = c, bays = runs.flatMap((r) => r.bays), want = [['double', p.double], ['long', p.long], ['drawers', p.drawerBays], ['shoes', p.shoeBays]];
  let i = 0, left = 0;
  for (const [kind, n] of want) for (let k = 0; k < n; k++) { if (i < bays.length) bays[i++].kind = kind; else left++; }
  if (left) b.adjusted(`There are ${bays.length} bays in all: ${left} of the chosen bays ${left === 1 ? 'does' : 'do'} not fit. Choose fewer, or narrower bays.`);
  return p0;
}

/** Ladder frames, bays and the top boards of one wall. */
function buildRun(c, r) {
  const { b, p, D, H, tb, zt } = c, { A, L, bays } = r;
  for (let i = 0; i <= r.n; i++) {
    const u = i * (r.cw + P);
    b.begin('Ladder frame', 'two posts with a rail on top; screw it together flat on the floor');
    for (const [name, v] of /** @type {[string, number][]} */ ([['Front post', -D], ['Rear post', -P]])) {
      A.block(name, '45x45', [u, v, 0], [u + P, v + P, zt]);
      A.screw([u + P / 2, v + P / 2, zt + P], [0, 0, -1], { pair: true, through: P, receive: 200, insertion: 60, type: 'structuralScrew5', label: 'top rail–post (from above, under the boards)' });
    }
    A.block('Top rail', '45x45', [u, -D, zt], [u + P, 0, zt + P]);
    b.end();
  }
  let before;
  for (const y of bays) { fillBay(c, A, y); before = wallRail(c, A, y, before); }
  // top boards over all frames, screwed on from below through the top rails
  for (const q of distribution(-D, 0, parseSize(p.board).w, GAP, 'equal')) {
    A.block('Top shelf', p.board, [0, q.a0, H - tb], [L, q.a1, H], { visible: 'upper', remark: 'sand the smooth side and the edges' });
    for (let i = 0; i <= r.n; i++) for (const v of onRail(q, D)) A.screw([i * (r.cw + P) + P / 2, v, zt], [0, 0, 1], { through: P, receive: tb, insertion: tb - 7, type: 'woodScrew', label: 'top rail–top shelf (from below)' });
  }
}

/** Two screws across a board, clear of the posts at both ends of a rail or lath. */
function onRail(q, D) {
  const lo = Math.max(q.a0 + 15, -D + P + 10), hi = Math.min(q.a1 - 15, -P - 10);
  return [lo + (hi - lo) * 0.12, hi - (hi - lo) * 0.12];
}

/** Lath on the faces of both posts of a frame, top at z; s = −1: on the left side of the bay. */
function lath(c, A, { name, size, u, s, z, label, remark = 'front end 8 mm back and bevelled' }) {
  const { D } = c, lap = name === 'Shelf lath', h = lap ? 45 : parseSize(size).w, x = s < 0 ? u : u - LATH;
  A.block(name, size, [x, -D + 8, z - h], [x + LATH, 0, z], { chamfer: { direction: A.d(0, -1, -1), size: 20 }, remark, ...(lap ? { rip: 45 } : {}) });
  const o = { through: LATH, receive: P, insertion: 20, type: 'woodScrew', label }, at = s < 0 ? u + LATH : u - LATH, upper = z > c.zt + P - 1 && h > 60;
  for (const v of [-D + P / 2 + 3, -P / 2]) {
    if (upper) A.screw([at, v, z - P / 2], [s, 0, 0], o);    // this one into the top rail, the pair below it into the post
    for (const k of [-1, 1]) A.screw([at, v + k * 9, (upper ? z - 70 : z - h / 2) + s * k * (h > 60 && !upper ? 20 : 9)], [s, 0, 0], o);
  }
}

/** Shelf of loose-laid boards on two laths, screwed on from below; z = top. */
function shelf(c, A, y, z) {
  const { b, p, D, tb } = c, { u0, u1 } = y;
  (y.levels ??= []).push(z);
  b.begin('Shelf with its laths', 'screw the laths to the posts first, then the boards from below');
  for (const [u, s] of [[u0, -1], [u1, 1]]) lath(c, A, { name: 'Shelf lath', size: LAP, u, s, z: z - tb, label: 'shelf lath–post (+ glue)' });
  b.glue(1);
  for (const q of distribution(-D, 0, parseSize(p.board).w, GAP, 'equal')) {
    A.block('Shelf board', p.board, [u0, q.a0, z - tb], [u1, q.a1, z], { visible: 'upper' });
    for (const u of [u0 + LATH / 2, u1 - LATH / 2]) for (const v of onRail(q, D)) A.screw([u, v, z - tb - 45], [0, 0, 1], { through: 45, receive: tb, insertion: tb - 7, type: 'woodScrew', label: 'shelf lath–shelf board (from below)' });
  }
  b.end();
  c.spans.shelf = Math.max(c.spans.shelf, u1 - u0);
}

/** Steel rod in two holders on laths; z = its axis. */
function rod(c, A, { u0, u1 }, z, upper) {
  const { b, H, tb } = c, h = 95, top = upper ? H - tb : z + h / 2;
  b.begin('Rod with its laths', 'laths on the posts, a holder on each, the rod sawn to length between them');
  for (const [u, s] of [[u0, -1], [u1, 1]]) {
    lath(c, A, { name: 'Rod lath', size: '22x95', u, s, z: top, label: 'rod lath–frame (+ glue)' });
    const f = u - s * LATH;
    b.hardware({ id: 'rodHolder', count: 0.5, pos: A.p(f, -HANG, z), n: A.d(-s, 0, 0), as: [0, 0, 1], size: [50, 50, 12], colour: METAL, label: 'rod holder Ø25' });
  }
  b.glue(1);
  const q0 = A.p(u0 + LATH + 3, -HANG, z), q1 = A.p(u1 - LATH - 3, -HANG, z), ax = Math.abs(q1[0] - q0[0]) > 1 ? 0 : 1;
  roundShape(b, 'Rod', q0[ax] < q1[ax] ? q0 : q1, /** @type {0 | 1} */ (ax), ROD / 2, Math.abs(q1[ax] - q0[ax]), METAL);
  b.end();
  const L = u1 - u0 - 2 * LATH;
  c.rods.push(L);
  c.spans.rod = Math.max(c.spans.rod, L);
}

/** What goes in a bay: the lowest shelf always, the rest by its kind. */
function fillBay(c, A, y) {
  const { p, H, tb } = c, top = H - tb, zRod = top - 60;
  shelf(c, A, y, FLOOR);
  const even = (from, n) => { for (let i = 1; i <= n; i++) shelf(c, A, y, from + (i * (H - from)) / (n + 1)); };
  const pitch = (H - FLOOR) / (p.shelves + 1);
  if (y.kind === 'double' || y.kind === 'long') {
    rod(c, A, y, zRod, true);
    if (y.kind === 'double') rod(c, A, y, FLOOR + (zRod - FLOOR) / 2, false);
  } else if (y.kind === 'drawers') {
    const zc = drawers(c, A, y);
    even(zc, Math.max(1, Math.round((H - zc) / pitch) - 1));
  } else if (y.kind === 'shoes') {
    const n = Math.floor((SHOES_TO - FLOOR) / SHOES);
    for (let i = 1; i <= n; i++) shelf(c, A, y, FLOOR + i * SHOES);
    even(FLOOR + n * SHOES, Math.max(1, Math.round((H - FLOOR - n * SHOES) / pitch) - 1));
  } else even(FLOOR, p.shelves);
}

/** Drawers on runners between the lowest shelf and a shelf above them; the fronts overlay the posts half. Returns the top of that shelf. */
function drawers(c, A, y) {
  const { b, p, D, tb } = c, n = p.drawers, z0 = FLOOR - tb, zc = FLOOR + n * 190 + 25, NL = runnerLength(D - 10), f = (zc - z0) / n;
  shelf(c, A, y, zc);
  for (let i = 0; i < n; i++) {
    const zb = z0 + i * f + 1.5, k = drawer(A, { u0: y.u0 + LATH, u1: y.u1 - LATH, y0: -D, NL, front: { x0: y.u0 - P / 2 + 1.5, x1: y.u1 + P / 2 - 1.5, z0: zb, z1: z0 + (i + 1) * f - 1.5 }, low: i ? zb + 12 : FLOOR + 4, high: i === n - 1 ? zc - tb - 8 : zb + f });
    for (const [u, s] of [[y.u0, -1], [y.u1, 1]]) {
      const x = s < 0 ? u : u - LATH, z = k.zRunner;
      A.block('Runner bearer', LAP, [x, -D, z - 34.5], [x + LATH, 0, z + 34.5], { rip: 69, remark: 'front flush with the post' });
      for (const v of [-D + P / 2, -P / 2]) for (const dz of [-20, 20]) A.screw([s < 0 ? u + LATH : u - LATH, v, z + dz], [s, 0, 0], { through: LATH, receive: P, insertion: 20, type: 'woodScrew', label: 'runner bearer–post' });
    }
  }
  c.fronts = Math.max(c.fronts ?? 0, n * f);
  return zc;
}

/** Rail between the rear posts under the top: through it the closet is screwed to the wall. It lies clear of the shelves and of the rail in the bay before it (`before`), whose screws come from this side. Returns its height. */
function wallRail(c, A, { u0, u1, levels }, before) {
  const { b, p, H, tb } = c, L = u1 - u0;
  let z = H - tb - 95 - 75;
  while ((before !== undefined && Math.abs(z - before) < 75) || levels.some((k) => z < k + 3 && z + 73 > k - tb - 45)) z -= 5;
  A.block('Wall rail', '45x70', [u0, -P, z], [u1, 0, z + 70], { remark: 'carries the wall screws' });
  for (const [u, s] of [[u0, 1], [u1, -1]]) for (const dz of [20, 50]) A.screw([u - s * P, -P / 2, z + dz], [s, 0, 0], { through: P, receive: 200, insertion: 55, type: 'structuralScrew5', label: 'rear post–wall rail' });
  const xs = L >= 690 ? [-300, 300] : [0];
  for (const x of xs) A.hole([(u0 + u1) / 2 + x, -P, z + 35], [0, 1, 0], { d: 8, L: P, label: p.wall === 'studs' ? 'wall: screw 8 × 100 in a stud' : 'wall: screw 8 × 100 in a plug' });
  c.wallScrews = (c.wallScrews ?? 0) + xs.length;
  return z;
}

/** Corner shelves with a diagonal front, on rails between a corner post and the first frames. Axes: a from the corner along the back wall, d along the side wall. */
function cornerUnit(c, s, W) {
  const { b, p, D, E, H, tb } = c, { w: bw } = parseSize(p.board), C = axes(b, { o: [(s * W) / 2, 0, 0], u: [-s, 0, 0], v: [0, -1, 0] });
  const n = p.cornerShelves, zs = [FLOOR, ...Array.from({ length: n }, (_, i) => FLOOR + ((i + 1) * (H - FLOOR)) / n)];
  b.begin('Corner post', 'stands in the corner of the room');
  C.block('Corner post', '45x45', [0, 0, 0], [P, P, H - tb]);
  b.end();
  const rows = distribution(P, E, bw, GAP, 'equal'), Q = E + D - 30 - 31.8, edge = E + D;   // centre line of the diagonal rail and the front edge: a + d
  for (const z of zs) {
    const zr = z - tb;
    b.begin('Corner shelf', 'rails on the posts first, then the boards from below');
    cornerRails(c, C, zr);
    C.block('Corner board', p.board, [P, 0, zr], [E, P, z], { rip: P, visible: 'upper', remark: 'strip beside the corner post' });
    for (const a of [P + 40, E / 2, E - LATH - 70]) C.screw([a, P / 2, zr - P], [0, 0, 1], { through: P, receive: tb, insertion: tb - 7, type: 'woodScrew', label: 'corner rail–board (from below)' });
    for (const q of rows) {
      const at = (d) => Math.min(E, edge - d), poly = [[0, q.a0, zr], [at(q.a0), q.a0, zr], ...(q.a0 < D - 1 && q.a1 > D + 1 ? [[E, D, zr]] : []), [at(q.a1), q.a1, zr], [0, q.a1, zr]];
      C.part('Corner board', p.board, poly, [0, 0, 1], [1, 0, 0], { rip: q.rip, ripCuts: q.rip ? 1 : 0, visible: 'upper', ...(q.a1 > D + 1 ? { remark: 'saw the front end along the diagonal' } : {}) });
      const put = (a, d, h) => C.screw([a, d, zr - h], [0, 0, 1], { through: h, receive: tb, insertion: tb - 7, type: 'woodScrew', label: 'corner rail–board (from below)' });
      for (const d of [q.a0 + 20, q.a1 - 20]) {
        if (d < E - LATH - 8) put(P / 2, d, P);
        if (d <= D - 82) put(E - LATH / 2, d, P);
        else if (d >= D - 20 && d < E - LATH - 14) put(Q - d, d, P);
        else if (d > E - LATH) { put(70, d, P); put(D - 110, d, P); }
        else if (d < D - 20) { const e = D - 84 > q.a0 + 12 ? D - 84 : Math.min(q.a1 - 12, D - 18); if (e < D - 80) put(E - LATH / 2, e, P); else put(Q - e, e, P); }
      }
    }
    b.end();
  }
  c.spans.corner = E;
}

/** Laths on both end frames, rails along both walls and the diagonal rail of one corner shelf; z = their top. */
function cornerRails(c, C, z) {
  const { b, D, E } = c, x = E - LATH, sk = { through: LATH, receive: P, insertion: 20, type: 'woodScrew', label: 'shelf lath–post (+ glue)' };
  C.block('Corner lath', LAP, [x, 0, z - 45], [E, D - 8, z], { rip: 45 });
  C.block('Corner lath', LAP, [0, x, z - 45], [D - 8, E, z], { rip: 45 });
  for (const d of [P / 2, D - P / 2 - 3]) for (const k of [-9, 9]) {
    C.screw([x, d + k, z - 22.5 + k], [1, 0, 0], sk);
    C.screw([d + k, x, z - 22.5 + k], [0, 1, 0], sk);
  }
  C.block('Corner rail', '45x45', [P, 0, z - P], [x, P, z]);
  C.block('Corner rail', '45x45', [0, P, z - P], [P, x, z]);
  const post = { through: P, receive: 200, insertion: 55, type: 'structuralScrew5', label: 'corner post–corner rail (from the wall side)' };
  const skew = { through: 40, receive: 67, insertion: 40, type: 'structuralScrew5', label: 'rail–lath and post (at an angle)' };
  for (const k of [-10, 10]) {
    C.screw([0, P / 2 + k, z - 30], [1, 0, 0], post);
    C.screw([P / 2 + k, 0, z - 14], [0, 1, 0], post);
    C.screw([x - 34, P / 2 + k, z - P], [0.9, 0, 0.42], skew);
    C.screw([P / 2 + k, x - 34, z - P], [0, 0.9, 0.42], skew);
  }
  // diagonal rail: its ends lie on the laths, its front 30 mm (along the wall) behind the edge of the boards
  const o = E + D - 30, i = o - P * Math.SQRT2;
  C.part('Diagonal rail', '45x45', [[x, o - x, z - P], [x, i - x, z - P], [i - x, x, z - P], [o - x, x, z - P]], [0, 0, 1], [1, -1, 0], { angleA: 45, angleB: 45, length: (o - 2 * (i - x) > 0 ? Math.SQRT2 * (x - (i - x)) : 0), remark: 'both ends at 45°' });
  for (const k of [-11, 11]) {
    const d = i - x + 40;
    C.screw([x - 40, d, z - P / 2 + k], [1, 0, 0], skew);
    C.screw([d, x - 40, z - P / 2 + k], [0, 1, 0], skew);
  }
  b.glue(2);
}

/** Strength, room, sizes, information and steps. */
function finish(c, runs, W, sides) {
  const { b, p, D, E, H, tb, rods, spans } = c, { w: bw } = parseSize(p.board), all = runs.flatMap((r) => r.bays), has = (k) => all.some((y) => y.kind === k);
  b.bending({ name: 'Shelf full of folded clothes (20 kg/m)', L: spans.shelf, t: tb, w: bw, P: (0.625 * FOLDED * spans.shelf * bw) / D * 1, duration: 'long' });
  if (spans.corner) b.bending({ name: 'Corner shelf (20 kg/m)', L: E, t: tb, w: bw, P: (0.625 * FOLDED * E * bw) / D, duration: 'long' });
  if (spans.rod) b.bending({ name: 'Rod full of clothes (35 kg/m)', L: spans.rod, t: ROD, w: ROD, tube: TUBE, E: 210000, fmd: 180, P: 0.625 * CLOTHES * spans.rod });
  // rods: pieces sawn from tubes of 2 m
  const tubes = [];
  for (const L of [...rods].sort((a, d) => d - a)) { const i = tubes.findIndex((t) => t + L + 3 <= 2000); if (i < 0) tubes.push(L); else tubes[i] += L + 3; }
  if (tubes.length) b.article('closetRod', tubes.length, 'sawn to length with a hacksaw or tube cutter');
  b.article('wallScrew8', c.wallScrews, p.wall === 'studs' ? 'into the studs, without the plug' : 'through the wall rails', { withPlace: true });
  const way = sides.length === 2 ? W - 2 * D - (c.fronts ? 2 * 21 : 0) : 0;
  if (way && way < 900) b.message(way < 650 ? 'error' : 'warning', `Only ${Math.round(way)} mm of floor between the left and the right wall: you need 900 mm to open a drawer and turn round. Choose a shallower depth or an L.`);
  if (p.deep === '3' && (has('double') || has('long'))) b.message('info', 'A clothes hanger is 450 mm wide: with 3 boards the clothes stick out about 130 mm in front of the shelves.');
  b.message('warning', 'Screw the wall rails to the wall before you hang anything in the closet: with full drawers open it can fall over.');
  b.message('info', p.wall === 'studs' ? 'Find the studs first and move the holes in the wall rails to them; plasterboard alone holds nothing.' : 'Test one plug first: crumbling plaster or hollow blocks need a longer plug or an injection anchor.');
  b.message('info', 'Skirting boards: saw them out behind the rear posts, or notch the posts, so that the frames stand flat against the wall.');

  const back = runs[0], x0 = back.A.p(0, 0, 0)[0];
  b.size('front', [-W / 2, 0, H], [W / 2, 0, H], 'h', 'upper', 0);
  b.size('front', [x0 + P, 0, 0], [x0 + P + back.cw, 0, 0], 'h', 'lower', 0);
  b.size('front', [-W / 2, 0, 0], [-W / 2, 0, H], 'v', 'left', 0);
  if (sides.length) b.size('upper', [-W / 2, -p.left, 0], [-W / 2, 0, 0], 'v', 'left', 0);
  b.size('upper', [W / 2, -D, 0], [W / 2, 0, 0], 'v', 'right', 0);
  b.infoLine('Outside dimension (W × D × H)', `${W} × ${Math.round(sides.length ? Math.max(p.left, sides.length > 1 ? p.right : 0) : D)} × ${H} mm`);
  for (const r of runs) b.infoLine(r.name === 'back wall' ? 'Bays on the back wall' : r.name === 'left wall' ? 'Bays on the left wall' : 'Bays on the right wall', `${r.n} × ${Math.round(r.cw)} mm`);
  if (rods.length) b.infoLine('Hanging space', `${(rods.reduce((a, L) => a + L, 0) / 1000).toFixed(1)} m of rod, ± ${Math.round(rods.reduce((a, L) => a + L, 0) / 40)} clothes hangers`);
  if (way) b.infoLine('Free floor between the sides', `${Math.round(way)} mm`);
  b.infoLine('Wall fixing', `${c.wallScrews} × ${WALLS[p.wall].text}`);

  b.step('Saw all posts, rails, laths and boards to length (cut list). Sand the smooth side and the edges of the boards (P120 → P180): clothes catch on splinters.');
  b.step('Lay the two posts of each ladder frame on the floor, glue and screw the top rail on them from above, and draw the heights of all laths on the posts at once.');
  b.step('Screw the laths (+ glue) to the posts while the frames still lie flat.' + (has('drawers') ? ' In the bays with drawers also the runner bearers: the runners have to be level and square to the front.' : ''));
  b.step(template('Stand the frames {n} mm apart, screw the lowest shelves and the wall rails between them and check with a level.', { n: Math.round(back.cw) }) + ' Then screw the wall rails to the wall.');
  if (spans.corner) b.step('Corner: screw the two rails of every shelf to the corner post first and stand it in the corner. Then screw the rails and the diagonal rail at an angle to the laths of the end frames, and lay the boards from the wall to the front; draw the diagonal over them and saw it in one go.');
  b.step('Lay the shelves and the top boards with 2 mm between the boards and screw them on from below.');
  if (rods.length) b.step('Saw the rods to length, screw the holders to the rod laths and lay the rods in them.');
  if (has('drawers')) b.step('Make the drawers, fix the runners to bearer and drawer and slide them in. Screw the fronts on last, from inside, with 3 mm between them.');
}
