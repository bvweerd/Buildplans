// A kamado (ceramic egg grill, bought) sunk in a worktop: posts, rails, a strong shelf with a stone tile under the kamado, a
// non-combustible plate with a round hole round the bowl, a cabinet beside it and the worktop. Used by the fixed kitchen and
// the cart. The kamado stands at x = 0, y = 0; the cook at −y.
import { axes, clearOfBolts, distribution, panel } from './basis.js';
import { cementBoard } from './cementBoard.js';
import { framedDoor } from './door.js';
import { hinge } from './lid.js';
import { number } from './parameters.js';
import { roundShape } from './roundShape.js';

const S = 45, ST = 22, T = 34, CB = 8, TILE = 20, OVER = 75;
/** Free space between the ceramic and the nearest timber. */
export const AIR = 40;

/**
 * Sizes from makers' built-in guides: D = outside of the bowl at the band, low = from under the feet to the worktop, up = above
 * the worktop with the cap, base = where it stands, kg = [lightest, heaviest] of the common ones.
 */
export const KAMADOS = {
  compact: { label: 'Compact, grid ± 33 cm', D: 440, low: 230, up: 290, base: 300, kg: [30, 45] },
  medium: { label: 'Medium, grid ± 40 cm', D: 500, low: 330, up: 380, base: 360, kg: [50, 70] },
  large: { label: 'Large, grid ± 46 cm', D: 570, low: 370, up: 430, base: 430, kg: [70, 110] },
  xl: { label: 'Extra large, grid ± 55 to 61 cm', D: 710, low: 450, up: 460, base: 550, kg: [100, 150] },
};

const own = { group: 'Kamado', isVisible: (p) => p.kamado === 'own' };
export const kamadoParameters = () => [
  { id: 'kamado', label: 'Size of the kamado', group: 'Kamado', type: 'choice', defaultValue: 'large', options: [...Object.entries(KAMADOS).map(([value, k]) => ({ value, label: k.label })), { value: 'own', label: 'Enter my own sizes' }], hint: 'measure yours before you saw: makers differ by several centimetres' },
  number('ownDiameter', 'Largest outside diameter of the bowl', 380, 760, 570, { ...own, hint: 'at the steel band, without the hinge and the handle' }),
  number('ownLow', 'From under its feet to the worktop', 180, 540, 370, { ...own, hint: 'up to just below the steel band' }),
  number('ownUp', 'From the worktop to the top of the cap', 220, 560, 430, own),
  number('ownWeight', 'Weight of the kamado', 25, 170, 100, { ...own, unit: 'kg', step: 5 }),
];

export function kamadoOf(p) {
  if (p.kamado !== 'own') return KAMADOS[p.kamado];
  return { D: p.ownDiameter, low: p.ownLow, up: p.ownUp, base: Math.min(560, p.ownDiameter * 0.76), kg: [p.ownWeight * 0.9, p.ownWeight * 1.1] };
}

/** How far the open dome sticks out behind the middle of the kamado (hinge and cap), and how high above the worktop. */
export const openDome = ({ D }) => ({ back: 0.77 * D, high: D + 130 });

/**
 * Levels and lines. sides: [{ s: ±1, W }] a cabinet with clear width W on that side; where there is none the bay ends.
 * z0: where the posts start · zb: top of what carries the base rails · back: width of the rear worktop board.
 */
export function unitSizes(p, { sides, z0 = 0, zb = 80, back = 95, zDoor = 60 }) {
  const m = kamadoOf(p), R = m.D / 2, a = R + AIR, e = a + S, yi = a + 28, H = p.workHeight;
  const ends = [-1, 1].map((s) => { const c = sides.find((q) => q.s === s); return { s, W: c?.W ?? 0, post: c ? e + 2 * S + c.W : e + S }; });
  return { m, R, a, e, yi, H, ends, sides, z0, zb, zDoor, back, front: 95, zRail: H - T - 70, zShelf: H - m.low - TILE - CB, xe: ends.map((q) => q.s * (q.post + OVER)), yF: -yi - 95, yR: yi + back };
}

/** Lowest worktop at which the shelf for the kamado still has its rail above level z. */
export const lowestTop = (p, z) => Math.ceil((kamadoOf(p).low + TILE + CB + S + 70 + z) / 10) * 10;

/** Screws from the face of a rail into the 45 × 70 post beside it. */
function railToPost(b, x, s, y, z, label) {
  for (const d of [20, 50]) b.screw({ pos: [x, y - Math.sign(y) * d, z + clearOfBolts(b, (k) => [x, y - Math.sign(y) * d, z + k], [s, 0, 0], 80, { steps: [0, 10, -10, 13, -13] })], dir: [s, 0, 0], through: S, receive: S, insertion: 35, type: 'structuralScrew5', label });
}

/** walls: with end walls, whose boards go on the posts first; rearBeam: a beam against the rear rail, before the ledge covers the screws. */
export function kamadoFrame(b, k, { shelves, walls = false, rearBeam = () => {} }) {
  k.walls = walls;
  posts(b, k);
  rearBeam();
  b.end();
  plateLedges(b, k);
  kamadoShelf(b, k);
  for (const c of k.sides) cabinetShelves(b, k, c, shelves);
  worktop(b, k);
  if (!k.hut) faceStiles(b, k);
}

function posts(b, k) {
  const { e, a, yi, H, z0, zRail, zShelf } = k, zS = zShelf - S - 70;
  const xs = [];                                                       // [x of the low face, side]
  for (const s of [-1, 1]) {
    xs.push([s > 0 ? e : -e - S, s]);
    const c = k.sides.find((q) => q.s === s);
    if (c) xs.push([s > 0 ? e + S + c.W : -e - 2 * S - c.W, s]);
  }
  k.posts = xs.map(([x]) => x).sort((p, q) => p - q);
  const pair = (/** @type {number} */ x) => { for (const f of [-1, 1]) b.block({ name: 'Post', section: '45x70', min: [x, f > 0 ? yi - 70 : -yi, z0], max: [x + S, f > 0 ? yi : -yi + 70, H - T] }); };
  const isEnd = (/** @type {number} */ x) => k.walls && (x === k.posts[0] || x === k.posts.at(-1));
  if (k.walls) for (const c of k.ends) {
    b.begin('End wall', 'two posts flat on the floor, boards screwed on from inside, before the rails cover the posts');
    pair(c.s > 0 ? c.post - S : -c.post);
    endBoards(b, k, c);
    b.end();
  }
  b.begin('Frame', 'pairs of posts with their cross rails first, then the long rails');
  for (const x of k.posts) if (!isEnd(x)) pair(x);
  const cross = (name, size, x, z, h, s, zs, label) => {              // s: side of the rail on which the post stands
    b.block({ name, section: size, min: [x, -yi, z], max: [x + S, yi, z + h] });
    for (const y of [-yi, yi]) railToPost(b, s > 0 ? x : x + S, s, y, zs, label);
  };
  for (const s of [-1, 1]) {
    const x = s > 0 ? a : -a - S;
    cross('Ledge rail', '45x95', x, H - CB - 95, 95, s, H - 79, 'ledge rail–post');
    b.block({ name: 'Shelf rail', section: '45x70', min: [x, -yi, zS], max: [x + S, yi, zS + 70], remark: 'carries the kamado: bolted to the posts' });
    // in an end wall the boards cover the place of a nut: coach screws from inside
    if (isEnd(s > 0 ? e : -e - S)) { for (const f of [-1, 1]) for (const [d, dz] of [[20, 20], [50, 50]]) b.hardware({ id: 'coachScrew80', pos: [s * a, f * (yi - d), zS + dz], n: [-s, 0, 0], as: [0, 1, 0], size: [24, 24, 8], label: 'coach screw 8 × 80 (shelf rail–post)', explanation: 'from inside through the shelf rail into the post; drill 8 mm in the rail, 5.5 mm in the post' }); }
    else for (const f of [-1, 1]) for (const [d, dz] of [[33, 20], [50, 50]]) b.bolt({ pos: [s * a, f * (yi - d), zS + dz], dir: [s, 0, 0], clamp: 2 * S, d: 8, label: 'shelf rail–post (nut countersunk)' });
    const c = k.sides.find((q) => q.s === s);
    if (!c) continue;
    for (const [z, zs] of [[zRail, H - 59], [k.zb, k.zb + 47]]) {
      cross('Cabinet rail', '45x70', s > 0 ? e + S : -e - 2 * S, z, 70, -s, zs, 'cabinet rail–post');
      cross('Cabinet rail', '45x70', s > 0 ? e + c.W : -e - c.W - S, z, 70, s, zs, 'cabinet rail–post');
    }
  }
  const [x0, x1] = [-k.ends[0].post, k.ends[1].post];
  for (const f of [-1, 1]) {
    b.block({ name: 'Long rail', section: '45x70', min: [x0, f > 0 ? yi : -yi - S, zRail], max: [x1, f > 0 ? yi + S : -yi, zRail + 70] });
    for (const x of k.posts) for (const z of [H - 94, H - 44]) b.screw({ pos: [x + S / 2, f * (yi - 70), z], dir: [0, f, 0], through: 70, receive: S, insertion: 30, type: 'structuralScrew5', label: 'post–long rail (from inside)' });
  }
}

/** Ledges for the plate against the long rails. */
function plateLedges(b, k) {
  const { a, yi, H } = k;
  b.begin('Plate ledges', 'against the long rails, screwed from inside');
  for (const f of [-1, 1]) {
    b.block({ name: 'Plate ledge', section: '28x70', min: [-a, f > 0 ? a : -yi, H - CB - 70], max: [a, f > 0 ? yi : -a, H - CB] });
    const n = Math.max(1, Math.ceil((2 * a - 100) / 350));
    for (let i = 0; i <= n; i++) for (const z of [H - 66, H - 46]) b.screw({ pos: [-a + 50 + (i * (2 * a - 100)) / n, f * a, z], dir: [0, f, 0], through: 28, receive: S, insertion: 27, type: 'deckScrew', label: 'plate ledge–long rail' });
  }
  b.end();
}

/** Face frame: the doors hang between these stiles, flush with the rail above. After the worktop: they cover its screws from below. */
export function faceStiles(b, k) {
  const { yi, zRail } = k, zl = k.zFace ?? 0;
  b.begin('Face stiles', 'in front of the posts under the long rail, screwed from inside');
  for (const x of k.posts) {
    b.block({ name: 'Face stile', section: '45x45', min: [x, -yi - S, zl], max: [x + S, -yi, zRail] });
    for (const z of [zl + 60, zl + 100, (zl + zRail) / 2, zRail - 60, zRail - 30]) b.screw({ pos: [x + S / 2 + (z === zRail - 30 ? 8 : 0), -yi + 70, z + clearOfBolts(b, (k) => [x + S / 2, -yi + 70, z + k], [0, -1, 0], 100)], dir: [0, -1, 0], through: 70, receive: S, insertion: 30, type: 'structuralScrew5', label: 'post–face stile (from inside)' });
  }
  b.end();
}

/** Shelf of thick boards on the bolted rails, fibre cement board, stone tile and the lining of the bay. */
function kamadoShelf(b, k) {
  const { m, a, e, yi, H, zShelf } = k, grey = { colour: '#c9c8c2' };
  b.begin('Shelf under the kamado', 'boards 45 mm on the bolted rails, screwed from below');
  for (const q of distribution(-yi, yi, 95, 8, 'full')) {
    b.block({ name: 'Shelf board (kamado)', section: '45x95', min: [-e, q.a0, zShelf - S], max: [e, q.a1, zShelf], rip: q.rip, ripCuts: q.rip ? 1 : 0 });
    const lo = q.a0 + 16, hi = q.a1 - 16;
    for (const s of [-1, 1]) for (const [j, y] of [lo, hi].entries()) b.screw({ pos: [s * (a + S / 2) + (j ? 6 : -6), y, zShelf - S - 70], dir: [0, 0, 1], through: 70, receive: S, insertion: 30, type: 'structuralScrew5', label: 'shelf rail–shelf board (from below)' });
  }
  b.end();
  const sheet = (poly, n, as, m2) => b.cladding({ name: 'Fibre cement board', poly, n, as, t: CB, kg: m2 * CB * 1.6, ...grey });
  let m2 = (4 * e * yi) / 1e6;
  sheet([[-e, -yi, zShelf], [e, -yi, zShelf], [e, yi, zShelf], [-e, yi, zShelf]], [0, 0, 1], [1, 0, 0], m2);
  // lining against the posts, above and below the shelf; the space behind it stays open
  for (const s of [-1, 1]) for (const [z0, z1] of [[zShelf + CB, H - CB - 95], [k.zLine ?? 60, zShelf - S - 70]]) if (z1 - z0 > 40) {
    const x = s > 0 ? e - CB : -e;
    sheet([[x, -yi, z0], [x, yi, z0], [x, yi, z1], [x, -yi, z1]], [1, 0, 0], [0, 1, 0], (2 * yi * (z1 - z0)) / 1e6); m2 += (2 * yi * (z1 - z0)) / 1e6;
  }
  // plate round the bowl in two halves, on the ledges; dark: the gap of 10 mm round the ceramic
  for (const s of [-1, 1]) sheet([[s < 0 ? -e : 0, -yi, H - CB], [s < 0 ? 0 : e, -yi, H - CB], [s < 0 ? 0 : e, yi, H - CB], [s < 0 ? -e : 0, yi, H - CB]], [0, 0, 1], [1, 0, 0], (2 * e * yi) / 1e6);
  roundShape(b, 'Round hole', [0, 0, H], 2, k.R + 10, 0.5, '#1f2021');
  m2 += (4 * e * yi) / 1e6;
  cementBoard(b, Math.ceil(m2 * 11) / 10, 'plate round the bowl, on the shelf and against the posts; stainless screws in holes 3 mm larger');
  const h = Math.max(200, Math.min(300, m.base / 2 + 25)), zt = zShelf + CB;
  b.cladding({ name: 'Stone tile', poly: [[-h, -h, zt], [h, -h, zt], [h, h, zt], [-h, h, zt]], n: [0, 0, 1], as: [1, 0, 0], t: TILE, colour: '#8f8e89', kg: (4 * h * h * TILE * 2.3) / 1e6 });
  b.article('porcelainPaver', 1, h < 300 ? `under the kamado, cut to ${Math.round(2 * h)} × ${Math.round(2 * h)} mm` : 'under the kamado');
}

/** Egg shape on the stone tile, only to show the sizes. */
export function showKamado(b, k) {
  const { m, R, H, zShelf } = k, z0 = zShelf + CB + TILE, C = '#3b4742', name = 'Kamado (bought)';
  const slices = (zA, zB, r, n) => { for (let i = 0; i < n; i++) { const dz = (zB - zA) / n; roundShape(b, name, [0, 0, zA + i * dz], 2, r((i + 0.5) / n), dz, C); } };
  roundShape(b, name, [0, 0, z0], 2, m.base / 2 - 15, 25, '#55595a');
  slices(z0 + 25, H + 10, (f) => m.base / 2 + (R - m.base / 2) * Math.sin((f * Math.PI) / 2) ** 0.8, 7);
  roundShape(b, 'Steel band (kamado)', [0, 0, H + 10], 2, R + 4, 45, '#a9adaf');
  const top = H + m.up - 70;
  slices(H + 55, top, (f) => 60 + (R - 60) * Math.sqrt(Math.max(0, 1 - f ** 2.1)), 9);
  roundShape(b, 'Cap (kamado)', [0, 0, top], 2, 60, 70, '#26282a');
}

function cabinetShelves(b, k, { s, W }, shelves) {
  const { e, yi, zb, zRail } = k, [x0, x1] = s > 0 ? [e + S, e + S + W] : [-e - S - W, -e - S], step = (zRail - zb - 70 - ST) / (shelves + 1);
  k.shelfGap = step - ST;
  for (let i = 0; i <= shelves; i++) {
    const z = zb + 70 + i * step;
    if (i) for (const x of [x0, x1 - S]) {
      b.block({ name: 'Shelf bearer', section: '45x45', min: [x, -yi, z - S], max: [x + S, yi, z] });
      for (const y of [-yi, yi]) railToPost(b, x === x0 ? x + S : x, x === x0 ? -1 : 1, y, z - 22, 'shelf bearer–post');
    }
    const h = i ? S : 70;
    for (const q of distribution(-yi, yi, 95, 8, 'full')) {
      b.block({ name: 'Shelf board', section: '22x95', min: [x0, q.a0, z], max: [x1, q.a1, z + ST], rip: q.rip, ripCuts: q.rip ? 1 : 0 });
      for (const x of [x0 + S / 2, x1 - S / 2]) for (const [j, y] of [q.a0 + 14, q.a1 - 14].entries()) b.screw(k.onBolster && !i ? { pos: [x + (j ? 5 : -5), y, z + ST], dir: [0, 0, -1], through: ST, receive: h, insertion: 33, type: 'deckScrew', label: 'shelf board–cabinet rail (from above, inside the cabinet)' } : { pos: [x + (j ? 5 : -5), y, z - h], dir: [0, 0, 1], through: h, receive: ST, insertion: ST - 7, type: 'structuralScrew5', label: 'cabinet rail–shelf board (from below)' });
    }
  }
}

/** Front and rear boards run through; between them boards beside the kamado, and a cross board where the bay is the end. */
function worktop(b, k) {
  const { e, yi, H, zRail, xe, yF, yR } = k, z = H - T, A = axes(b);
  const board = (min, max, w) => b.block({ name: 'Worktop board', section: '34x145', min: [...min, z], max: [...max, H], rip: w < 144.9 ? w : undefined, ripCuts: w < 144.9 ? 1 : 0, visible: 'upper', remark: 'planed smooth, edges rounded' });
  const up = (x, y) => A.screw([x, y, zRail], [0, 0, 1], { through: 70, receive: T, insertion: 20, type: 'structuralScrew5', label: 'rail–worktop board (from below)' });
  b.begin('Worktop', 'boards 34 mm, screwed from below through the rails');
  const x0 = k.ends[0].W ? xe[0] : -e, x1 = k.ends[1].W ? xe[1] : e;
  for (const f of [-1, 1]) {
    const w = f > 0 ? k.back : k.front;
    board([x0, f > 0 ? yi : yF], [x1, f > 0 ? yR : -yi], w);
    const n = Math.ceil((x1 - x0 - 200) / 350);
    for (let i = 0; i <= n; i++) for (const d of [12, 33]) up(x0 + 100 + (i * (x1 - x0 - 200)) / n + (d > 20 ? 8 : -8), f * (yi + d));
  }
  for (const { s, W } of k.ends) {
    if (!W) {
      board([s > 0 ? e : -e - S - OVER, yF], [s > 0 ? e + S + OVER : -e, yR], S + OVER);
      for (const f of [-1, 1]) for (const [d, y] of [[12, 12], [33, 33]]) up(s * (e + d), f * (yi + y));
      continue;
    }
    for (const q of distribution(-yi, yi, 145, 5, 'full')) {
      board([s > 0 ? e : xe[0], q.a0], [s > 0 ? xe[1] : -e, q.a1], q.a1 - q.a0);
      for (const x of [e + 1.5 * S, e + W + S / 2]) for (const [j, y] of [q.a0 + 18, q.a1 - 18].entries()) up(s * x + (j ? 6 : -6), y);
    }
  }
  b.end();
}

const WALL = { size: '22x120', extra: { groups: ['panel'] } };
/** Boards of an end wall (c of k.ends), from inside through its two posts. */
function endBoards(b, k, { s, post }) {
  panel(axes(b, { o: [s * post, 0, 0], u: [0, 1, 0], v: [s, 0, 0] }), { name: 'End board', size: WALL.size, s: [-k.yi - S, k.yi + S], r: [k.zWall ?? k.zFace ?? k.zDoor, k.H - T - 2], surface: 0, side: 1, gap: 4, distribution: 'equal', filter: /^Post$/, outside: true, visible: 'front', extra: WALL.extra, label: 'post–end board' });
}

/** Backs of horizontal boards on the outside of the posts. closedBack: also behind the kamado. */
export function kamadoWalls(b, k, { closedBack = false }) {
  const { yi, zRail, zDoor, ends, e } = k, zl = k.zFace ?? zDoor;
  const spans = closedBack ? [[-ends[0].post, ends[1].post]] : k.sides.map(({ s, W }) => (s > 0 ? [e, e + 2 * S + W] : [-e - 2 * S - W, -e]));
  for (const s of spans) panel(axes(b, { o: [0, yi, 0] }), { name: 'Back board', ...WALL, s, r: [zl, zRail - 2], surface: 0, side: 1, gap: 4, distribution: 'equal', fastening: 'rear', filter: /^Post$/, outside: true, label: 'back board–post' });
}

/** Framed doors between the face stiles from x0 to x1: one leaf, or two when it is wide. */
export function kamadoDoors(b, k, x0, x1, what) {
  const { yi, zRail } = k, W = x1 - x0, n = W > 620 ? 2 : 1, w = (W - 4 * (n + 1)) / n, A = axes(b), z0 = k.zFace ? k.zFace + 4 : k.zDoor, z1 = zRail - 4;
  for (let i = 0; i < n; i++) {
    const u0 = x0 + 4 + i * (w + 4), u1 = u0 + w, left = n === 2 ? i === 0 : true, m = Math.max(2, Math.ceil(w / 95)), ub = left ? u0 : u1;
    b.newUnit();
    b.begin(what, 'boards on a frame with a brace, screwed from inside');
    const { zK } = framedDoor(A, { u0, u1, z0, z1, v: -yi - 1, size: '22x95', boards: Array.from({ length: m }, (_, j) => [u0 + (j * w) / m, u0 + ((j + 1) * w) / m]), ks: 95, hingeLeft: left, hinge: false });
    for (const z of zK) hinge(b, { pos: [ub - (left ? 2 : -2), -yi - S, z + 47], n: [0, -1, 0], as: [0, 0, 1], hingeAxis: [0, 0, 1], explanation: 'half on the stile of the door, half on the face stile' });
    const ul = left ? u1 - 47 : u0 + 47;
    b.hardware({ id: 'pullHandle', pos: [ul, -yi - S, z1 - 200], n: [0, -1, 0], as: [0, 0, 1], size: [150, 30, 3], label: 'handle (door)' });
    b.hardware({ id: 'cabinHook', pos: [ul, -yi - S, z1 + 2], n: [0, -1, 0], as: [0, 0, 1], size: [80, 12, 5], label: 'hook (door–rail above)' });
    b.end();
  }
  return { n, w };
}

/** Strength of what carries the kamado and of the worktop. */
export function kamadoStrength(b, k) {
  const { m, e, a, yi } = k, P = (m.kg[1] + 25) * 10, under = Math.max(3, Math.floor(m.base / 103));
  b.bending({ name: 'Shelf board under the kamado', L: 2 * a + S, t: S, w: 95, P: P / under, duration: 'permanent' });
  b.bending({ name: 'Rail under the kamado', L: 2 * yi - 70, t: 70, w: S, P: P / 2, duration: 'permanent' });
  for (const { W } of k.sides) b.bending({ name: 'Worktop board (100 kg leaning on it)', L: W - S, t: T, w: 145, P: 1000 });
  return e;
}

/** What every buyer of a kamado has to know. k.hut: it stands under a roof, and the design itself says what that asks. */
export function kamadoTexts(b, p, k) {
  const { m, R, H } = k;
  b.infoLine('Kamado', `bowl ± ${m.D} mm, ${m.low} mm from under its feet to the worktop, ${m.up} mm above it, up to ${Math.round(m.kg[1])} kg`);
  b.infoLine('Round hole', `Ø ${m.D + 20} mm in the plate (10 mm of air round the ceramic); the timber stays ${AIR} mm away from it`);
  b.infoLine('Shelf for the kamado', `top of the stone tile ${Math.round(H - m.low)} mm above the bottom`);
  b.message('warning', `Buy the kamado first and measure it: the hole (Ø ${m.D + 20} mm) and the height of the shelf follow from it. Your maker's manual comes before this drawing; some ask 600 mm or more to combustible material beside and above the dome.`, 'kamado.measure');
  if (!k.hut) b.message('warning', 'Only outdoors in the open air, never indoors, in a garage, or under a low roof, awning or parasol: burning charcoal gives carbon monoxide, and sparks fly from the cap.', 'kamado.outdoors');
  b.message('info', 'Keep the vent at the bottom and the space in front of it free: it lets the air in, and sparks can fall out of it. Nothing that burns on or under the shelf of the kamado; charcoal and firelighters go in the closed cabinet, ash in a metal bucket with a lid.', 'kamado.vent');
  b.message('info', 'Set the kamado on its own ceramic feet or stand, so air flows under it, and lift it in with two or three people: take out the grid, the fire ring and the fire box first. Never lift it by the hinge or the side shelves.', 'kamado.lift');
  b.message('info', 'Food never directly on pressure-treated timber: use a cutting board. Hot grids and the heat deflector go on the grey plate or on a stone, not on the boards.', 'kamado.food');
  return R;
}
