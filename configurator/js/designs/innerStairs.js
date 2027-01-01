// Stairs indoors: a straight staircase with closed stringers 45 × 220, and steep stairs to a loft (secondary access only).
// Swedish rules read at the source on 2026-12-26 (BFS 2024:9 chapter 2, with Boverket's guidance): openings between treads at
// most 100 mm, clear height at least 2.00 m, handrails on both sides (one may do), railing openings at most 100 mm and at
// most 50 mm above the nosings. Going, rise, width and railing height have no fixed figure; the older BBR advised a going of
// at least 250 mm, and 2 × rise + going 600–650 mm walks comfortably.
import { deg } from '../core/geo.js';
import { orderHouseFixings } from './houseParts/fixings.js';
import { axes, cornerCleat } from '../blocks/basis.js';
import { stairRailing } from '../blocks/railing.js';
import { finishParameter, number } from '../blocks/parameters.js';

const T = 45, HOUSED = 15;
const CATEGORY = 'Stairs, walls & floors';
const GROUPS = () => ['structural', 'planed', 'joinery'];
const WALL_SCREW = 'wall screw 10 × 120 with washer (in studs or masonry)';
/** Treads from two glued boards: going → sections (40 mm under the next tread). */
const TREADS = { 250: ['45x145', '45x145'], 275: ['45x145', '45x170'] };

const treadJoint = { id: 'connection', label: 'Treads in the stringers', group: 'Construction', type: 'choice', defaultValue: 'housed', options: [
  { value: 'housed', label: 'housed 15 mm (routed)' }, { value: 'cleats', label: 'on cleats' }] };

/**
 * Fixes one tread between the stringers. u0: front of the tread, z: top, boards: widths, inner: [va, vc] inside faces,
 * cl: [from, to] of a cleat measured from u0. Housed: pocket-hole screws from below hold it until the glue has set.
 */
function fixTread(A, { mode, u0, z, boards, inner: [va, vc], cl }) {
  const b = A.b;
  let u = u0;
  const centres = boards.map((w) => { const c = u + w / 2; u += w; return c; });
  for (const [v, s] of [[va, -1], [vc, 1]]) {
    if (mode === 'housed') {
      for (const c of centres) b.screw({ pos: A.p(c, v - s * 25, z - T / 2), dir: A.d(0, s, 0), through: 25, receive: T, insertion: 38, type: 'skewScrew', label: 'tread–stringer (pocket hole from below, + glue)' });
      b.glueSeamLine(A.p(u0 + 3, v, z - T / 2), A.p(u - 3, v, z - T / 2));
      b.glue(1);
      continue;
    }
    const c0 = u0 + cl[0], c1 = u0 + cl[1];
    A.block('Tread cleat', '45x45', [c0, v, z - 2 * T], [c1, v - s * T, z - T], { chamfer: { direction: A.d(-1, 0, -1), size: 15 }, remark: 'level on the inside of the stringer; glue and screw' });
    for (const [j, x] of [c0 + 22, (c0 + c1) / 2 - 14, c1 - 16].entries()) b.screw({ pos: A.p(x, v - s * T, z - 1.5 * T + (j % 2 ? 9 : -9)), dir: A.d(0, s, 0), through: T, receive: T, insertion: 35, type: 'structuralScrew5', label: 'cleat–stringer (+ glue)' });
    let a = u0;
    for (const w of boards) {
      const lo = Math.max(a, c0) + 14, hi = Math.min(a + w, c1) - 14;
      for (const x of hi - lo > 36 ? [lo + 6, hi - 6] : [lo, hi]) b.screw({ pos: A.p(x, v - s * T / 2, z - 2 * T), dir: [0, 0, 1], through: T, receive: T, insertion: 35, type: 'structuralScrew5', label: 'cleat–tread (from below)' });
      a += w;
    }
    b.glue(1);
  }
}

// ---------- staircase ----------

const HIGH = 220;
/** Sizes of the staircase: n equal rises, the upper floor is the last step. */
function staircaseSizes(H, g) {
  const n = Math.ceil(H / Math.min(190, (650 - g) / 2) - 1e-9), r = H / n, k = r / g, D = g + 40, vert = HIGH * Math.hypot(1, k);
  const m = Math.min(15, vert - D * k - T - 3), run = (n - 1) * g;   // m: top of the stringer above the nosings
  return { n, r, g, k, D, vert, m, run, end: run + T, H, height: H, nose: (u) => r + u * k, lower: (u) => r + u * k + m - vert };
}
/** Length of the board a stringer is cut from. */
const stringerLength = (S) => Math.hypot(1, S.k) * S.end + S.r * 0.5;

export const staircase = {
  id: 'staircase', name: 'Staircase (straight)', sv: 'Rak trappa inomhus', category: CATEGORY, outside: false,
  description: 'Straight staircase between two floors with closed stringers, solid glued treads and closed or open risers, handrail and railing. Sized for the Swedish rules.',
  parameters: [
    number('height', 'Floor to floor', 2300, 3000, 2700, { hint: 'finished floor to finished floor' }),
    number('width', 'Width', 700, 1100, 900, { hint: '900 is comfortable and leaves room for furniture and a stretcher' }),
    { id: 'going', label: 'Tread depth (going)', group: 'Dimensions', type: 'choice', defaultValue: '250', options: Object.entries(TREADS).map(([g, m]) => ({ value: g, label: `${g} mm (${m.map((x) => x.replace('x', ' × ')).join(' + ')})` })), hint: 'the rise follows: 2 × rise + going ≈ 600–650 mm walks comfortably' },
    number('floorThickness', 'Thickness of the upper floor', 200, 450, 300, { hint: 'ceiling to finished floor: decides the opening for 2.00 m headroom' }),
    { id: 'risers', label: 'Risers', group: 'Version', type: 'choice', defaultValue: 'closed', options: [{ value: 'closed', label: 'closed' }, { value: 'open', label: 'open, with a safety lath' }] },
    { id: 'railing', label: 'Open side with railing', group: 'Version', type: 'choice', defaultValue: 'right', options: [{ value: 'right', label: 'right (going up)' }, { value: 'left', label: 'left (going up)' }, { value: 'both', label: 'both sides' }, { value: 'none', label: 'none: between two walls' }] },
    number('railingHeight', 'Handrail height', 900, 1100, 900, { hint: 'above the nosings' }),
    treadJoint,
    finishParameter('lacquer'),
  ],
  groups: GROUPS,
  fixMat: () => 'galvanised',
  build(p, b) {
    let g = +p.going, S = staircaseSizes(p.height, g);
    if (stringerLength(S) > 5380) { b.adjusted(`With a going of ${g} mm the stringers are longer than the longest timber (5400 mm): going 250 mm used.`); g = 250; S = staircaseSizes(p.height, g); }
    const W = p.width, A = axes(b, { o: [-S.end / 2, -W / 2, 0] }), c = { p, b, A, S, W, inner: W - 2 * T, closed: p.risers === 'closed' };
    const open = { right: ['right', 'both'].includes(p.railing), left: ['left', 'both'].includes(p.railing) };
    b.begin('Stairs', 'two stringers with the treads, risers and top bearer');
    staircaseStringers(c, open);
    staircaseTreads(c);
    staircaseTop(c);
    b.end();
    staircaseRails(c, open);
    orderHouseFixings(b);
    staircaseStrength(c, open);
    staircaseInfo(c, open);
  },
};

/** Stringers with brackets on the floor and wall screws under the treads. */
function staircaseStringers({ p, b, A, S, W, closed }, open) {
  const { r, k, m, vert, end, lower, g, n, H } = S, phi = +deg(Math.atan(k)).toFixed(1), ua = -12, foot = (vert - m - r) / k;
  const poly = [[ua, 0], [foot, 0], [end, lower(end)], [end, H], [(H - m - r) / k, H], [ua, r + m + ua * k]];
  for (const [v0, vi, s, isOpen] of [[0, T, 1, open.right], [W - T, W - T, -1, open.left]]) {
    A.part('Stringer', `45x${HIGH}`, poly.map(([u, z]) => [u, v0, z]), [0, 1, 0], [1, 0, k], { angleA: phi, angleB: phi, remark: `slope ${phi}°; foot sawn level and plumb, upper end plumb${p.connection === 'housed' ? '; rout the housings for the treads 15 mm deep, left and right mirrored' : ''}` });
    b.angleBracket({ c: A.p(110, vi, 0), nA: A.d(0, s, 0), nB: [0, 0, 1], explanation: 'stringers on the floor, inside under the first tread' });
    b.angleBracket({ c: A.p(end, vi, H - r - 21), nA: A.d(0, s, 0), nB: A.d(-1, 0, 0), explanation: 'stringers on the trimmer of the upper floor, under the top bearer' });
    if (isOpen) continue;
    for (let i = 1; i < n; i += Math.max(1, Math.floor(600 / g))) b.hole({ pos: A.p((i - 1) * g + 150, vi, i * r - T - 60), dir: A.d(0, -s, 0), d: 10, L: T, label: WALL_SCREW });
  }
}

/** Treads of two glued boards, with risers (closed) or a safety lath under the tread (open). */
function staircaseTreads({ p, b, A, S, W, inner, closed }) {
  const { n, r, g, k, m, vert } = S, housed = p.connection === 'housed', boards = TREADS[g].map((x) => Number(x.split('x')[1]));
  const across = Array.from({ length: Math.max(3, Math.ceil(inner / 300)) }, (_, j, l = Math.max(3, Math.ceil(inner / 300))) => T + 70 + (j * (inner - 140)) / (l - 1));
  const B = A.sub({ u: [0, 1, 0], v: [1, 0, 0] });
  for (let i = 1; i < n; i++) {
    const u0 = (i - 1) * g, z = i * r;
    let u = u0;
    for (const [j, w] of boards.entries()) {
      const d = A.block('Tread', TREADS[g][j], [u, T, z - T], [u + w, W - T, z], { visible: 'upper', glued: true, remark: `${j ? '' : 'round over the front edge (r 5); '}two boards glued edge to edge${housed ? `; ${2 * HOUSED} mm longer: ${HOUSED} mm in each stringer` : ''}` });
      if (housed) d.length += 2 * HOUSED;
      u += w;
    }
    b.glue(1);
    const cl = [closed ? 63 : 20, Math.min(S.D - 45, (vert - m - 2 * T - 4) / k)];
    fixTread(A, { mode: p.connection, u0, z, boards, inner: [T, W - T], cl });
    if (!closed) {
      A.block('Safety lath', '21x69', [u0 + 105, T + 46, z - T - 69], [u0 + 126, W - T - 46, z - T], { remark: 'upright under the tread: opening ≤ 100 mm' });
      for (const v of [T + 80, W / 2, W - T - 80]) b.screw({ pos: A.p(u0 + 115.5, v, z - T - 69), dir: [0, 0, 1], through: 69, receive: T, insertion: 31, type: 'structuralScrew5', label: 'safety lath–tread (from below)' });
      continue;
    }
    // riser: on the tread below (the first one on the floor), under the front of this tread
    A.block('Riser', '22x145', [u0 + 18, T, z - r], [u0 + 40, W - T, z - T], { rip: r - T < 144.99 ? r - T : undefined, ripCuts: 1, visible: 'front', remark: 'between the treads, ends glued to the stringers' });
    const cleat = cornerCleat(B, { u0: T + 2, u1: W - T - 2, v: u0 + 40, side: 1, z: z - T, outside: false, receive: 22, label: 'corner cleat–riser (+ glue)', remark: 'behind the riser, under the tread' });
    for (const v of across) cleat.lower(v, { receive: T, label: 'corner cleat–tread (from below)' });
    if (i > 1) for (const v of across) b.screw({ pos: A.p(u0 + 29, v, z - r - T), dir: [0, 0, 1], through: T, receive: r - T, insertion: 35, type: 'structuralScrew5', label: 'tread–riser (from below, pre-drill, + glue)' });
    b.glueSeamLine(A.p(u0 + 29, T, z - r + 3), A.p(u0 + 29, T, z - T - 3)); b.glueSeamLine(A.p(u0 + 29, W - T, z - r + 3), A.p(u0 + 29, W - T, z - T - 3));
    b.glue(2);
  }
}

/** Top bearer between the stringers: the last nosing, level with the upper floor and screwed to its trimmer. */
function staircaseTop({ b, A, S, W, inner, closed }) {
  const { run, end, H, r } = S, h = closed ? r : 120, z0 = H - h;
  A.block('Top bearer', closed ? '45x195' : '45x120', [run, T, z0], [end, W - T, H], { rip: closed ? h : undefined, ripCuts: closed ? 1 : 0, visible: 'upper', remark: `level with the upper floor: the last nosing${closed ? ', stands on the last tread' : ''}; round over the front edge (r 5)` });
  for (const [v, s] of [[T, -1], [W - T, 1]]) for (const z of [22, h * 0.4, h * 0.65, h - 22]) b.screw({ pos: A.p(end - 15, v - s * 25, z0 + z), dir: A.d(0, s, 0), through: 25, receive: T, insertion: 38, type: 'skewScrew', label: 'top bearer–stringer (pocket hole at the back, + glue)' });
  b.glue(2);
  const nW = Math.max(3, Math.ceil((inner - 160) / 250) + 1);
  for (let j = 0; j < nW; j++) b.hole({ pos: A.p(run, T + 80 + (j * (inner - 160)) / (nW - 1), z0 + h * (j % 2 ? 0.35 : 0.65)), dir: A.d(1, 0, 0), d: 8, L: T, label: 'structural screw 8 × 120 into the trimmer of the upper floor, countersunk and plugged' });
}

/** Railing on the open sides, a handrail on blocks along the walls. */
function staircaseRails({ p, b, A, S, W }, open) {
  const h = p.railingHeight, c1 = Math.hypot(1, S.k), phi = +deg(Math.atan(S.k)).toFixed(1);
  for (const [isOpen, v, side] of [[open.right, 0, -1], [open.left, W, 1]]) {
    if (isOpen) {
      b.begin('Railing', 'posts bolted to the stringer, balusters screwed from the inside');
      stairRailing(A, S, { v, side, h, top: { u: S.end }, baluster: '21x43', cleat: p.connection === 'housed' ? 0 : T, indoors: true });
      b.end();
      continue;
    }
    b.begin('Wall handrail', 'rail on blocks, screwed from behind; then the blocks to the studs');
    b.newUnit();
    const ua = -60, uc = S.end, high = 70 * c1, z0 = (u) => S.nose(u) + h - high, V = (x) => v - side * x;
    const nB = Math.ceil((uc - ua - 260) / 900) + 1;
    for (let i = 0; i < nB; i++) {
      const u = ua + 130 + (i * (uc - ua - 260)) / (nB - 1), zc = z0(u) + high / 2;
      A.block('Handrail block', '45x45', [u - 22.5, V(0), zc - 110], [u + 22.5, V(T), zc + 15], { chamfer: { direction: A.d(0, -side, -1), size: 20 }, remark: 'behind the lower part of the rail; the free part takes the wall screw' });
      for (const z of [zc - 12, zc + 5]) b.screw({ pos: A.p(u + (z > zc ? 9 : -9), V(0), z), dir: A.d(0, -side, 0), through: T, receive: T, insertion: 33, type: 'structuralScrew5', label: 'block–handrail (from behind, + glue)' });
      b.hole({ pos: A.p(u, V(T), zc - 65), dir: A.d(0, side, 0), d: 6, L: T, label: 'structural screw 6 × 100 into a stud' });
      b.glue(1);
    }
    A.part('Wall handrail', '45x70', [[ua, z0(ua)], [uc, z0(uc)], [uc, z0(uc) + high], [ua, z0(ua) + high]].map(([u, z]) => [u, Math.min(V(T), V(2 * T)), z]), [0, 1, 0], [1, 0, S.k], { visible: 'front', angleA: phi, angleB: phi, remark: 'round over the top (r 15): easy to grip; round both ends' });
    b.end();
  }
}

function staircaseStrength({ p, b, S, inner }, open) {
  const boards = TREADS[S.g].map((x) => Number(x.split('x')[1])), Ls = Math.hypot(S.end, S.H - S.r), q = 2.5e-3 * (inner / 2 + T);
  b.bending({ name: 'Tread (200 kg in the middle)', L: inner, t: T, w: boards[0] + boards[1], n: 1, P: 2000, consequence: 'high' });
  b.bending({ name: 'Stringer (200 kg/m² on the stairs + own weight)', L: Ls, t: HIGH, w: p.connection === 'housed' ? T - HOUSED : T, grade: 'C24', n: 1, P: Math.max(1000, 0.625 * q * S.end) * (S.end / Ls), consequence: 'high' });
  if (open.left || open.right) {
    b.bending({ name: 'Railing post (50 kg per metre on the handrail)', L: p.railingHeight + 40, t: 95, w: 95, P: 500, kind: 'cantilever', consequence: 'high' });
    b.bending({ name: 'Handrail (50 kg per metre sideways)', L: 1000 * Math.hypot(1, S.k), t: 45, w: 70, n: 1, P: 0.625 * 0.5 * 1000 * Math.hypot(1, S.k) });
  }
}

function staircaseInfo({ p, b, A, S, W }, open) {
  const { n, r, g, k, run, end, H } = S, T0 = p.floorThickness;
  // headroom: the line over the nosings + 2000 reaches the ceiling at uH: there the opening has to begin
  const uH = Math.max(-300, Math.min(run - 600, (H - T0 - 2000 - r) / k)), hole = end - uH;
  // the railing stands outside the stringer, and its last post goes up through the opening
  const side = [open.right, open.left].map((x) => 10 + (x ? 95 : 0)), wide = W + side[0] + side[1];
  const slab = (u0, u1, v0 = -250, v1 = W + 250) => b.cladding({ name: 'Upper floor (for orientation)', poly: [[u0, v0, H - T0], [u1, v0, H - T0], [u1, v1, H - T0], [u0, v1, H - T0]].map((q) => A.p(...q)), n: [0, 0, 1], as: [1, 0, 0], t: T0, colour: '#cfcfcf', kg: 0, seeThrough: 0.55 });
  slab(end, end + 500); slab(uH - 400, uH); slab(uH, end, -250, -side[0]); slab(uH, end, W + side[1], W + 250);
  b.size('front', A.p(0, 0, 0), A.p(end, 0, 0), 'h', 'lower', 0);
  b.size('front', A.p(uH, 0, H), A.p(end, 0, H), 'h', 'upper', 0);
  b.size('front', A.p(end, 0, 0), A.p(end, 0, H), 'v', 'right', 0);
  b.size('front', A.p(0, 0, 0), A.p(0, 0, r), 'v', 'left', 0);
  b.size('side', A.p(0, 0, 0), A.p(0, W, 0), 'h', 'lower', 0);
  b.size('upper', A.p(g, 0, 0), A.p(2 * g, 0, 0), 'h', 'lower', 0);
  b.infoLine('Steps', `${n} × ${r.toFixed(0)} mm rise, ${g} mm going (2 × rise + going = ${Math.round(2 * r + g)} mm)`);
  b.infoLine('Slope', `${deg(Math.atan(k)).toFixed(0)}°`);
  b.infoLine('Length on the floor', `${Math.round(end)} mm`);
  b.infoLine('Opening in the upper floor', `at least ${Math.ceil(hole / 10) * 10} × ${wide} mm for 2.00 m headroom${open.left || open.right ? ' and for the railing beside the stairs' : ''}`);
  if (W < 800) b.message('warning', 'Narrower than 800 mm: fine as an extra stair, but tight for the only stair to bedrooms (furniture, a stretcher).');
  b.message('warning', 'The opening in the upper floor cuts through its joists: that is the bearing structure of the house. Have a structural engineer design the trimmers, and ask the municipality whether you have to notify the change.');
  b.message('info', 'Stairs in Sweden (BFS 2024:9): openings between treads at most 100 mm and at least 2.00 m clear height above the nosings; there are no fixed figures for rise and going. Handrails on both sides; one is enough where two are not needed.');
  if (open.left || open.right) b.message('info', 'The edge of the opening upstairs needs a railing too, joined to this one: openings at most 100 mm, at most 100 mm above the floor, the lowest 0.8 m without a foothold.');
  b.step(`Measure floor to floor at the place of the stairs and check the number of steps. Saw the stringers as a mirrored pair${p.connection === 'housed' ? ' and rout the housings 15 mm deep with a template and a guide bush' : ' and glue and screw the cleats on'}.`);
  b.step('Glue the treads from two boards, plane or sand them flat and round over the front edge.');
  b.step(p.connection === 'housed' ? 'Dry-fit everything. Glue the treads into the first stringer, set the second one on, clamp with straps and drive the pocket-hole screws from below.' : 'Lay the stringers on edge, glue the treads on the cleats and screw them from below.');
  b.step(p.risers === 'closed' ? 'Turn the stairs over: glue the risers in, screw them through the tread below, and fix the corner cleats under the front of every tread.' : 'Screw the safety laths under the treads and fit the top bearer.');
  b.step('Glue the stairs together in the room where they will stand: finished they weigh ± 130 kg. Set them up with four people and a strap or hoist from the upper floor, level the treads and screw the top bearer to the trimmer. Fix the brackets at the foot and top, and the stringer along the wall in the studs.');
  b.step(`Fit the ${open.left || open.right ? 'railing: posts first, then the rails, then the balusters' : 'handrails'}. Lacquer the treads with a hard-wearing, non-slip floor lacquer.`);
}

// ---------- steep stairs to a loft ----------

export const loftStairs = {
  id: 'loftStairs', name: 'Steep loft stairs', sv: 'Loftstege / brant lofttrappa', category: CATEGORY, outside: false,
  description: 'Space-saving steep stairs to a loft, with real treads and two handrails that run on above the loft floor. Only as secondary access.',
  parameters: [
    number('height', 'Floor to loft', 1800, 3000, 2400, { hint: 'finished floor to loft floor' }),
    number('width', 'Width', 500, 700, 600),
    { id: 'slope', label: 'Slope', group: 'Dimensions', type: 'number', unit: '°', min: 60, max: 70, step: 1, defaultValue: 65, hint: 'flatter is safer but takes more floor' },
    treadJoint,
    finishParameter('lacquer'),
  ],
  groups: GROUPS,
  fixMat: () => 'galvanised',
  build(p, b) {
    const H = p.height, W = p.width, a = (p.slope * Math.PI) / 180, k = Math.tan(a), n = Math.ceil(H / 210 - 1e-9), r = H / n, g = r / k;
    const end = (n - 2) * g + 150, hw = 170 / Math.sin(a), mh = 10;      // hw: stringer across, measured level; mh: in front of the nosings
    const A = axes(b, { o: [-end / 2, -W / 2, 0] });
    const c = { p, b, A, H, W, a, k, n, r, g, end, hw, mh, uf: (z) => (z - r) / k - mh };
    b.begin('Stairs', 'two stringers with the treads and top rail');
    loftStringers(c); loftTreads(c);
    b.end();
    loftHandrails(c);
    orderHouseFixings(b);
    loftInfo(c);
  },
};

function loftStringers({ p, b, A, H, W, k, end, hw, uf, r }) {
  const zr = r + (end - hw + 10) * k;                                    // where the back of the stringer meets the loft edge
  for (const [v0, vi, s] of [[0, T, 1], [W - T, W - T, -1]]) {
    A.part('Stringer', '45x170', [[uf(0), 0], [uf(0) + hw, 0], [end, zr], [end, H], [uf(H), H]].map(([u, z]) => [u, v0, z]), [0, 1, 0], [1, 0, k], { angleA: 90 - p.slope, angleB: 90 - p.slope, remark: `slope ${p.slope}°; foot level, back of the upper end plumb against the loft edge${p.connection === 'housed' ? '; rout the housings for the treads 15 mm deep, left and right mirrored' : ''}` });
    b.angleBracket({ c: A.p(uf(0) + hw / 2 - 20, vi, 0), nA: A.d(0, s, 0), nB: [0, 0, 1], explanation: 'stringers on the floor' });
  }
  A.block('Top rail', '45x145', [end - T, T, H - 145], [end, W - T, H], { visible: 'upper', remark: 'level with the loft floor: the last step; round over the front edge (r 5)' });
  for (const [v, s] of [[T, -1], [W - T, 1]]) for (const z of [25, 72, 120]) b.screw({ pos: A.p(end - 15, v - s * 25, H - 145 + z), dir: A.d(0, s, 0), through: 25, receive: T, insertion: 38, type: 'skewScrew', label: 'top rail–stringer (pocket hole at the back, + glue)' });
  b.glue(2);
  for (const v of [T + 60, W / 2, W - T - 60]) for (const z of v === W / 2 ? [72] : [45, 105]) b.hole({ pos: A.p(end - T, v, H - 145 + z), dir: A.d(1, 0, 0), d: 8, L: T, label: 'structural screw 8 × 120 into the edge beam of the loft, countersunk and plugged' });
}

function loftTreads({ p, b, A, W, k, n, r, g, hw, mh }) {
  const housed = p.connection === 'housed';
  for (let i = 1; i < n; i++) {
    const u0 = (i - 1) * g, z = i * r;
    const d = A.block('Tread', '45x145', [u0, T, z - T], [u0 + 145, W - T, z], { visible: 'upper', remark: `round over the front edge (r 5)${housed ? `; ${2 * HOUSED} mm longer: ${HOUSED} mm in each stringer` : ''}` });
    if (housed) d.length += 2 * HOUSED;
    fixTread(A, { mode: p.connection, u0, z, boards: housed ? [70, 75] : [145], inner: [T, W - T], cl: [12, Math.min(132, hw - mh - (2 * T) / k - 3)] });
    // a lath under the rear of the tread keeps the opening below 100 mm and leaves room for the foot
    A.block('Safety lath', '21x69', [u0 + 92, T + 46, z - T - 69], [u0 + 113, W - T - 46, z - T], { remark: 'upright under the tread: opening ≤ 100 mm' });
    for (const v of [T + 75, W - T - 75]) b.screw({ pos: A.p(u0 + 102.5, v, z - T - 69), dir: [0, 0, 1], through: 69, receive: T, insertion: 31, type: 'structuralScrew5', label: 'safety lath–tread (from below)' });
  }
}

/** Handrail on both sides on posts square to the stringer; it runs on 500 mm above the loft floor. */
function loftHandrails({ b, A, H, W, a, r, uf }) {
  const e = [Math.cos(a), Math.sin(a)], m = [-Math.sin(a), Math.cos(a)];   // along the stringer, and out of it to the front
  const P = (s, q) => [uf(0) + e[0] * s + m[0] * q, e[1] * s + m[1] * q];  // s from the foot, q = 0 on the front edge
  const Lt = H / Math.sin(a), sA = Math.max(350, 900 - r), sT = Lt - 200, sB = Lt + 500, posts = [sA + 100, (sA + 100 + sT) / 2, sT];
  for (const [v, side] of [[0, -1], [W, 1]]) {
    b.begin('Handrail', 'rail on three posts, bolted to the stringer');
    const V = (x) => v + side * x, slab = (name, s0, s1, q0, q1, x0, x1, as, extra) => A.part(name, '45x70', [P(s0, q0), P(s1, q0), P(s1, q1), P(s0, q1)].map(([u, z]) => [u, Math.min(V(x0), V(x1)), z]), [0, 1, 0], [as[0], 0, as[1]], extra);
    for (const s of posts) {
      slab('Handrail post', s - 35, s + 35, -165, 218, 0, T, m, { remark: 'square to the stringer, on its outside; bevel both ends' });
      for (const q of [-45, -110]) b.bolt({ pos: A.p(P(s, q)[0], V(T), P(s, q)[1]), dir: A.d(0, -side, 0), clamp: 2 * T, d: 10, label: 'handrail post–stringer' });
      for (const [ds, dq] of [[-16, 175], [16, 203]]) b.screw({ pos: A.p(P(s + ds, dq)[0], V(T), P(s + ds, dq)[1]), dir: A.d(0, -side, 0), through: T, receive: T, insertion: 33, type: 'structuralScrew5', label: 'handrail post–handrail (from outside)' });
    }
    slab('Handrail', sA, sB, 155, 225, -T, 0, e, { remark: 'round over all edges (r 15) and both ends: easy to grip' });
    b.end();
  }
  b.bending({ name: 'Handrail (30 kg pulling at the top end)', L: sB - sT, t: 70, w: 45, P: 300, kind: 'cantilever' });
}

function loftInfo({ p, b, A, H, W, n, r, g, end, uf, a }) {
  b.cladding({ name: 'Loft floor (for orientation)', poly: [[end, -200, H - 220], [end + 500, -200, H - 220], [end + 500, W + 200, H - 220], [end, W + 200, H - 220]].map((q) => A.p(...q)), n: [0, 0, 1], as: [0, 1, 0], t: 220, colour: '#cfcfcf', kg: 0, seeThrough: 0.55 });
  b.bending({ name: 'Tread (200 kg in the middle)', L: W - 2 * T, t: T, w: 145, n: 1, P: 2000, consequence: 'high' });
  b.bending({ name: 'Stringer (150 kg halfway)', L: H / Math.sin(a), t: 170, w: p.connection === 'housed' ? T - HOUSED : T, grade: 'C24', n: 1, P: 750 * Math.cos(a) * 1.5, consequence: 'high' });
  b.size('front', A.p(uf(0), 0, 0), A.p(end, 0, 0), 'h', 'lower', 0);
  b.size('front', A.p(end, 0, 0), A.p(end, 0, H), 'v', 'right', 0);
  b.size('front', A.p(0, 0, 0), A.p(0, 0, r), 'v', 'left', 0);
  b.size('side', A.p(0, 0, 0), A.p(0, W, 0), 'h', 'lower', 0);
  b.text('front', A.p(uf(0) + 60, 0, 60), `${p.slope}°`);
  b.infoLine('Steps', `${n} × ${r.toFixed(0)} mm rise, ${Math.round(g)} mm going, treads 145 mm deep`);
  b.infoLine('Length on the floor', `${Math.round(end - uf(0))} mm`);
  b.message('warning', 'Steep stairs: only as secondary access to a loft or storage, never the only way to a bedroom or a living space. Go down facing the stairs, with both hands free for the rails; not for small children or the elderly.');
  b.message('info', 'Stairs in Sweden (BFS 2024:9): openings between treads at most 100 mm (hence the laths) and 2.00 m clear height. The open edge of the loft needs a railing, with a gate at the stairs when children sleep or play there.');
  b.step(`Saw the stringers as a mirrored pair${p.connection === 'housed' ? ' and rout the housings 15 mm deep with a template' : ' and glue and screw the cleats on'}. Drill the bolt holes for the handrail posts now.`);
  b.step(p.connection === 'housed' ? 'Glue the treads into one stringer, set the other one on, clamp with straps and drive the pocket-hole screws from below.' : 'Glue the treads on the cleats and screw them from below.');
  b.step('Screw the safety laths under the treads and fit the top rail between the stringers.');
  b.step('Set the stairs against the loft edge, check that the treads are level, screw the top rail to the edge beam and the brackets to the floor.');
  b.step('Bolt the handrail posts on, screw the handrails to them from outside and sand everything you hold smooth. Lacquer the treads with a non-slip floor lacquer.');
}

export const designs = [staircase, loftStairs];
