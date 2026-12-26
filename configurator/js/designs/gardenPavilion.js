// Garden pavilion (lusthus), hexagonal or square: a floor on footings, posts under a mitred double ring beam, hip rafters that meet at
// a king block and jack rafters against them. All mitres are one cut with a tilted saw blade (blocks/bar.js).
import { axes, distribution } from '../blocks/basis.js';
import { bar, toPlane } from '../blocks/bar.js';
import { fits, kskr } from '../blocks/beam.js';
import { distributeBoards } from '../blocks/distribute.js';
import { finishParameter, number, screwType, snowParameter, WIND_QP, windParameter } from '../blocks/parameters.js';
import { reportPermit } from '../blocks/permit.js';
import { roofArticles } from '../blocks/roof.js';
import { stairs, stairSizes } from '../blocks/stairs.js';
import { add, clip, inside, mul, norm, rad } from '../core/geo.js';
import { ballast, CP, footingSide, GAMMA, rafterLoad, snowShape, uplift } from '../core/loads.js';
import { template } from '../language.js';

const PW = 95, S = 45, TB = 20, TF = 28, Z0 = 40, OV = 250, G_ROOF = 0.4, WALL = 850, UP = [0, 0, 1];
const KV = { groups: ['structural'] }, TREATED = { groups: ['pressureTreated'] }, PANEL = { groups: ['panel'] };
/** Floor: 3.5 kN/m² (a party in a small space) + own weight, N/mm². */
const Q_FLOOR = 3.85e-3;
const sum = (/** @type {number[][]} */ ...v) => v.reduce((a, c) => add(a, c));
const at = (/** @type {number[]} */ v, /** @type {number} */ z) => [v[0], v[1], z];

export default {
  id: 'gardenPavilion', name: 'Garden pavilion (gazebo)', sv: 'Lusthus / paviljong', category: 'Garden & patio', outside: true,
  description: 'Hexagonal or square pavilion with a wooden floor, low walls and a pointed roof with shingles. The rafters meet at a king block that sticks out of the roof as a spire. Every angled joint is one cut on a mitre saw.',
  parameters: [
    { id: 'shape', label: 'Shape', group: 'Dimensions', type: 'choice', defaultValue: 'hexagon', options: [{ value: 'hexagon', label: 'hexagonal' }, { value: 'square', label: 'square' }] },
    number('size', 'Width between opposite sides', 2400, 3400, 2800, { step: 50 }),
    number('clearHeight', 'Clear height under the ring beam', 1950, 2300, 2000),
    { id: 'pitch', label: 'Roof pitch', group: 'Dimensions', type: 'number', unit: '°', min: 16, max: 35, step: 1, defaultValue: 18, hint: 'steeper looks grander, but the ridge gets higher than 3 m' },
    { id: 'walls', label: 'Sides', group: 'Layout', type: 'choice', defaultValue: 'low', options: [{ value: 'low', label: 'low walls, one side open' }, { value: 'open', label: 'open all round' }] },
    snowParameter(), windParameter(), finishParameter('linseedPaint'),
  ],
  groups: () => ['structural', 'pressureTreated', 'deckingBoards', 'panel'],
  fixMat: () => 'hotDipGalvanised',
  build(p, b) {
    const k = layout(p, b);
    platform(k); floorBoards(k); posts(k); ringBeam(k); braces(k); rafters(k); boarding(k);
    if (p.walls === 'low') lowWalls(k);
    step(k); strength(k); report(k);
  },
};

/** Directions of the sides and corners, heights and sections. */
function layout(p, b) {
  const N = p.shape === 'square' ? 4 : 6, A = p.size / 2, half = Math.PI / N, a = rad(p.pitch), ta = Math.tan(a), ca = Math.cos(a), sa = Math.sin(a);
  const dir = (/** @type {number} */ f) => [Math.cos(f), Math.sin(f), 0], turn = (/** @type {number[]} */ [x, y]) => [-y, x, 0];
  const sides = Array.from({ length: N }, (_, i) => { const n = dir(-Math.PI / 2 + 2 * half * i); return { i, n, t: turn(n) }; });       // 0 = entrance
  const corners = sides.map((s) => { const r = dir(-Math.PI / 2 + 2 * half * s.i + half); return { r, m: turn(r) }; });                    // between side i and i + 1
  const ch = Math.cos(half), th = Math.tan(half), Rp = (A - PW / 2) / ch, side = 2 * A * th;
  // a post stands with one face to the middle (hexagon) or square to the sides; faces: towards side i and side i + 1
  const post = corners.map(({ r, m }, i) => {
    const s0 = sides[i], s1 = sides[(i + 1) % N];
    return { c: mul(r, Rp), x: N === 4 ? s0.n : r, y: N === 4 ? s0.t : m, faces: N === 4 ? [mul(s0.t, -1), s1.t] : [mul(m, -1), m], back: N === 4 ? [mul(s0.n, -1), mul(s1.n, -1)] : [mul(r, -1), mul(r, -1)] };
  });
  const joist = [145, 170, 195].find((h) => fits(h, S, 2 * (A - 90), Q_FLOOR * 430)) ?? 195, zf = Z0 + joist + TF, zp = zf + p.clearHeight, Ae = A + OV;
  // ring beam: 2 × 45, half the span between ring and top, and the overhang
  const sk = +p.snow, q = (snowShape(p.pitch) * sk + G_ROOF) * 1e-3, trib = A / 2 + OV;
  const HB = [120, 145, 170, 195].find((h) => fits(h, 90, side - PW, q * trib)) ?? 195, zb = zp + HB;
  const m = Ae * th * 2 > 3000 ? 4 : 2, lat = Array.from({ length: m }, (_, i) => (i + 0.5 - m / 2) * ((2 * Ae * th) / (m + (N === 6 ? 0.9 : 0.6))));
  const hh = Math.atan(ta * ch), chh = Math.cos(hh), qh = rafterLoad({ sk, pitch: p.pitch, g: G_ROOF, spacing: 1 });
  // hip: a triangle of roof on both sides, taken as an even load of 2/3 of the widest strip
  const Lh = (A / ch) / chh, tribH = (2 / 3) * (A / ch) * Math.sin(half), H = [95, 120, 145, 170].find((h) => fits(h, S, Lh, (qh * tribH) / 1000 / GAMMA.q)) ?? 170;
  const drop = ta * (S / 2) * Math.sin(half), zA = zb + A * ta + Math.max(H / ca, drop + H / chh);       // zA: underside of the boards in the middle
  // fascia of 120, or 145 on higher rafters; what still sticks out below it is cut off the tails
  const hF = H > 120 ? 145 : 120, zF = zA - (Ae + 22) * ta - 1;
  return { hF, zF, b, p, N, A, Ae, ta, ca, sa, ch, th, half, sides, corners, post, side, joist, zf, zp, zb, HB, H, hh, chh, sh: Math.sin(hh), drop, zA, lat, q, qh, trib, tribH, Lh, kf: N === 4 ? PW / 2 : 82.27 / 2 };
}

/** Vertical plane through the axis and the corner after side i: the mitre of everything that runs round. */
const mitre = (k, i) => ({ p: [0, 0, 0], n: k.corners[(i + k.N) % k.N].m });

/** Ring of two planks on edge, mitred at the corners, screwed together from the inside. */
function ring(k, { name, z, h, extra }) {
  const { b, A, sides, th } = k;
  for (const s of sides) {
    for (const j of [1, 0]) bar(b, { name, section: `45x${h}`, ...extra, o: at(mul(s.n, A - j * S), z), d: s.t, h: UP, n: mul(s.n, -1), ends: [mitre(k, s.i - 1), mitre(k, s.i)], remark: j ? 'inner plank, mitred' : 'outer plank, mitred' });
    const L = (A - 90) * th - 110, n = Math.ceil((2 * L) / 400);
    for (let i = 0; i <= n; i++) for (const dz of [28, h - 28]) b.screw({ pos: at(sum(mul(s.n, A - 90), mul(s.t, -L + (i * 2 * L) / n + (dz > 28 ? 14 : 0))), z + dz), dir: s.n, through: S, receive: S, insertion: 35, type: 'structuralScrew5', label: 'inner plank–outer plank (from the inside)' });
  }
}

/** Rim on a footing under every corner, joists between the rims. */
function platform(k) {
  const { b, N, A, joist, sides, corners, th, ch } = k, Ai = A - 90;
  b.begin('Floor frame', 'mitred double rim on footings, joists between them');
  ring(k, { name: 'Rim plank', z: Z0, h: joist, extra: TREATED });
  for (const { r } of corners) { const c = mul(r, (A - S) / ch); b.cladding({ name: 'Concrete footing', poly: Array.from({ length: 16 }, (_, i) => [c[0] + 125 * Math.cos((i * Math.PI) / 8), c[1] + 125 * Math.sin((i * Math.PI) / 8), 0]), n: UP, as: [1, 0, 0], t: Z0, colour: '#b9b6ae' }); }
  for (const s of sides) for (const e of [-1, 1]) b.hardware({ id: 'footingAnchor65', pos: at(sum(mul(s.n, Ai), mul(s.t, e * (Ai * th - 50))), Z0 + 45), n: mul(s.n, -1), as: UP, size: [90, 65, 2.5], label: 'anchor rim on footing', explanation: 'inside, both sides of every corner: anchor screws 5 × 35 in the rim, 1 concrete screw 10 × 80 in the footing' });
  b.article('concreteScrew', 2 * N, 'angle anchors of the rim');
  b.article('concreteFooting', N, 'one under every corner, below the frost line, on a base plate (size in the info)');
  // joists across, an odd number of bays: none runs into a corner of the hexagon
  let n = Math.ceil((2 * Ai + S) / 430); if (n % 2 === 0) n++;
  const ys = Array.from({ length: n - 1 }, (_, i) => -Ai - S / 2 + ((i + 1) * (2 * Ai + S)) / n);
  for (const y of ys) {
    // the side the joist meets at each end
    const hit = [-1, 1].map((e) => sides.filter((s) => s.n[0] * e > 0.1).sort((s0, s1) => (Ai - y * s0.n[1]) / (s0.n[0] * e) - (Ai - y * s1.n[1]) / (s1.n[0] * e))[0]);
    bar(b, { name: 'Joist', section: `45x${joist}`, ...TREATED, o: [0, y - S / 2, Z0], d: [1, 0, 0], h: UP, n: [0, 1, 0], ends: hit.map((s) => ({ p: mul(s.n, Ai), n: s.n })), remark: 'between the inner rim planks' });
    for (const [i, e] of [-1, 1].entries()) for (const [j, z] of [28, joist / 2, joist - 28].entries()) {
      const yy = y + (j % 2 ? 7 : -7), s = hit[i], x = (A - S - yy * s.n[1]) / s.n[0];
      b.screw({ pos: [x, yy, Z0 + z], dir: [-e, 0, 0], through: S / Math.abs(s.n[0]), receive: 400, insertion: 80, type: 'structuralScrew6', label: 'inner rim plank–joist (before the outer plank)' });
    }
  }
  b.end();
  k.ys = ys;
}

/** Floor boards from front to rear, cut along the rim; the posts stand on them, straight above the rim and the footings. */
function floorBoards(k) {
  const { b, A, sides, zf, ys, ch, N } = k, zb = zf - TF, xe = N === 4 ? A : A / ch;
  k.joints = [];
  b.begin('Floor', 'boards 5 mm apart, cut along the rim after laying');
  for (const q of distribution(-xe, xe, 120, 5, 'full')) {
    k.joints.push(q.a1 + 2.5);
    let poly = [[q.a0, -2 * A], [q.a1, -2 * A], [q.a1, 2 * A], [q.a0, 2 * A]];
    for (const s of sides) poly = clip(poly, [s.n[0], s.n[1]], A);
    const yy = poly.map((v) => v[1]), w = q.a1 - q.a0, e = Math.min(28, w / 4);
    const d = b.part({ name: 'Floor board', section: '28x120', groups: ['deckingBoards'], rip: q.rip, ripCuts: q.rip ? 1 : 0, poly: poly.map(([x, y]) => [x, y, zb]), n: UP, as: [0, 1, 0], length: Math.max(...yy) - Math.min(...yy), remark: 'ends sawn along the rim' });
    // two screws per crossing with a joist or an outer rim plank; where a slanting end leaves little room they stand diagonally
    const taken = [], out = (/** @type {number[]} */ v, /** @type {any} */ f) => v[0] * f.n[0] + v[1] * f.n[1];
    const ok = (/** @type {number[]} */ [x, y]) => [[8, 0], [-8, 0], [0, 8], [0, -8]].every(([dx, dy]) => inside(d, [x + dx, y + dy, zb + 5])) && taken.every((v) => Math.hypot(v[0] - x, v[1] - y) > 16);
    const cross = (/** @type {number[][]} */ spots, /** @type {number[]} */ u, /** @type {(v: number[]) => boolean} */ over) => {
      const near = Array.from({ length: 41 }, (_, i) => (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 5).flatMap((m) => [0, 7, -7, 14, -14].map((c) => [m, c]));
      let n = 0;
      for (const [m, c] of near) for (const v0 of spots) { const v = [v0[0] + u[0] * m - u[1] * c, v0[1] + u[1] * m + u[0] * c]; if (n < 2 && over(v) && ok(v)) { n++; taken.push(v); b.screw({ pos: [v[0], v[1], zf], dir: [0, 0, -1], through: TF, receive: k.joist, insertion: 27, type: 'deckScrew', label: 'floor board–joist or rim' }); } }
    };
    const xs = [q.a0 + e, q.a1 - e];
    for (const y of ys) {
      cross(xs.map((x) => [x, y]), [1, 0], (v) => Math.abs(v[1] - y) < 16 && sides.every((f) => out(v, f) < A - 95));
      for (const f of sides.filter((g) => Math.abs(g.n[1]) < 0.1)) cross([[f.n[0] * (A - S / 2), y]], [0, 1], (v) => Math.abs(out(v, f) - A + S / 2) < 15);        // board along the rim (square)
    }
    for (const f of sides.filter((g) => Math.abs(g.n[1]) > 0.1)) cross(xs.map((x) => [x, (A - S / 2 - x * f.n[0]) / f.n[1]]), f.t, (v) => Math.abs(out(v, f) - A + S / 2) < 16 && sides.every((g) => g === f || out(v, g) < out(v, f) - 4));
  }
  b.end();
}

/** Moves a point away from the joint between two floor boards. */
function clear(k, v, dir) {
  for (const m of [0, 10, -10, 18, -18]) for (const n of [0, 8, -8]) { const u = sum(v, mul(dir, m), mul([-dir[1], dir[0], 0], n)); if (k.joints.every((x) => Math.abs(x - u[0]) > 9)) return u; }
  return v;
}

function posts(k) {
  const { b, post, zf, zp } = k;
  b.begin('Posts', 'plumb above the corners of the floor');
  for (const { c, x, y, faces, back } of post) {
    const P = (/** @type {number} */ s, /** @type {number} */ z) => at(sum(c, mul(x, -PW / 2), mul(y, s * (PW / 2))), z);
    b.part({ name: 'Pavilion post', section: '95x95', ...KV, poly: [P(-1, zf), P(1, zf), P(1, zp), P(-1, zp)], n: x, as: UP, length: zp - zf, remark: 'seal the lower end grain, a piece of roofing felt under it; round the edges' });
    for (const [i, f] of faces.entries()) {
      const o = sum(c, mul(f, PW / 2), mul(back[i], 24));
      b.angleBracket({ c: at(o, zf), nA: UP, nB: f, wide: 40, explanation: 'post on the floor, against wind lifting the roof; two of its screws go through the board into the rim' });
      for (const d of [26, 54]) b.screw({ pos: at(clear(k, sum(o, mul(f, d)), back[i]), zf), dir: [0, 0, -1], through: TF, receive: k.joist, insertion: 72, type: 'structuralScrew5', label: 'post bracket through the floor board into the rim' });
    }
  }
  b.end();
}

function ringBeam(k) {
  const { b, A, HB, zp, zb, sides, N, th } = k;
  b.begin('Ring beam', 'two planks per side, mitred over the posts');
  ring(k, { name: 'Ring beam plank', z: zp, h: HB, extra: KV });
  for (const s of sides) for (const e of [-1, 1]) {
    for (const ap of [A - S / 2, A - 1.5 * S]) b.screw({ pos: at(sum(mul(s.n, ap), mul(s.t, e * (ap * th - 24))), zb), dir: [0, 0, -1], through: HB, receive: 2000, insertion: 95, type: kskr(HB + 95), label: 'ring beam–post (from above)' });
    // strap round the corner: the rafters push the ring outwards
    b.hardware({ id: 'bracing', count: 0, pos: at(sum(mul(s.n, A), mul(s.t, e * (A * th - 130))), zb - 35), n: s.n, as: s.t, size: [250, 40, 2], label: 'strap round the corner', explanation: 'steel strap 500 mm long, bent round the corner of the ring beam: 8 anchor nails on each side' });
  }
  b.article('bracing', 1, `${N} pieces of 500 mm round the corners of the ring beam`);
  b.article('anchorNail', 1, '16 ring-shank nails per strap');
  b.end();
}

/** Knee braces between post and ring beam, both cuts against flat faces. */
function braces(k) {
  const { b, A, sides, post, N, zp } = k, r = 380;
  b.begin('Knee braces', 'two per side, one end against the post, one under the ring beam');
  for (const s of sides) for (const e of [-1, 1]) {
    const c = post[(s.i + (e > 0 ? 0 : N - 1)) % N], f = c.faces[e > 0 ? 0 : 1], plane = { p: sum(c.c, mul(f, PW / 2)), n: f }, d = mul(s.t, -e);
    const mid = mul(s.n, A - S), corner = at(sum(mid, mul(d, toPlane(mid, d, plane))), zp);                 // where post and beam meet, in the middle of the brace
    bar(b, { name: 'Knee brace', section: '45x95', ...KV, o: sum(corner, [0, 0, -r], mul(s.n, S / 2)), d: norm([d[0], d[1], 1]), h: norm([-d[0], -d[1], 1]), n: mul(s.n, -1), ends: [plane, { p: [0, 0, zp], n: UP }], remark: 'both ends 45°' });
    for (const y of [-10, 10]) {
      b.screw({ pos: sum(corner, [0, 0, -(r - 55)], mul(d, 45), mul(s.n, y)), dir: mul(d, -1), through: 45, receive: PW, insertion: 60, type: 'structuralScrew5', label: 'knee brace–post' });
      b.screw({ pos: sum(corner, mul(d, r - 55), [0, 0, -45], mul(s.n, y)), dir: UP, through: 45, receive: k.HB, insertion: 60, type: 'structuralScrew5', label: 'knee brace–ring beam' });
    }
  }
  b.end();
}

/** Wedge under a rafter, so it bears on both planks of the ring. r: outwards, m: across, off: place across, zu(x): underside of the rafter. */
function wedge(k, { r, m, off, r0, r1, zu }) {
  const zb = k.zb, P = (/** @type {number} */ x, /** @type {number} */ z) => at(sum(mul(r, x), mul(m, off - S / 2)), z), low = zu(r1) - zb, high = zu(r0) - zb;
  k.b.part({ name: 'Rafter wedge', section: high > 45 ? '45x70' : '45x45', ...KV, poly: [P(r0, zb), P(r1, zb), ...(low > 0.5 ? [P(r1, zu(r1))] : []), P(r0, zu(r0))], n: m, as: r, length: r1 - r0, rip: +high.toFixed(1), ripCuts: 1, remark: 'under the rafter, so it bears on both planks; saw from an offcut' });
}

/** King block and hip rafters from the corners to it. */
function rafters(k) {
  const { b, N, A, Ae, H, ch, sh, chh, drop, zA, zb, sides, corners, kf } = k;
  b.begin('Roof frame', 'hip rafters against the king block, jack rafters against the hips');
  const zh = (/** @type {number} */ r) => zA - drop - r * Math.tan(k.hh), top = zA + 130, bot = zh(kf) - H / chh - 25;
  // king block: hexagon sawn from 95 × 95 (corners 95 apart), a face for every hip
  const R0 = N === 4 ? (PW / 2) * Math.SQRT2 : PW / 2, square = N === 4;
  b.part({ name: 'King block', section: '95x95', ...KV, poly: sides.map((s) => at(mul(s.n, R0), bot)), n: UP, as: norm(sides[0].t), translate: sides.map(() => [0, 0, top - bot - PW]), length: top - bot, remark: square ? 'square, faces towards the rafters; top sawn to a point (spire)' : 'sawn to a hexagon, 82 mm between the flats, blade at 30°; top sawn to a point (spire)' });
  const RE = (Ae - (S / 2) * Math.sin(k.half)) / ch, Rc = A / ch;
  for (const [i, { r, m }] of corners.entries()) {
    const h = [r[0] * sh, r[1] * sh, chh], o = sum(at(mul(m, -S / 2), zA - drop), mul(h, -H)), zu = (/** @type {number} */ x) => zh(x) - H / chh;
    bar(b, { name: 'Hip rafter', section: `45x${H}`, ...KV, o, d: [r[0] * chh, r[1] * chh, -sh], h, n: m, ends: [{ p: mul(r, kf), n: r }, { p: mul(r, RE), n: r }], tail: k.zF - k.hF, remark: 'upper end plumb against the king block, lower end plumb' });
    wedge(k, { r, m, off: 0, r0: (A - 90) / ch, r1: Rc, zu });
    for (const e of [-9, 9]) { const x = Rc - 52 / ch + 1.4 * e, z = zh(x); b.screw({ pos: at(sum(mul(r, x), mul(m, e)), z), dir: [0, 0, -1], through: z - zb, receive: k.HB, insertion: 65, type: kskr(z - zb + 65), label: 'hip rafter–ring beam (from above, through the wedge)' }); }
    for (const e of [-1, 1]) { const x = kf + 45, z = zh(x) - (H / chh) * (e > 0 ? 0.35 : 0.65) - (i % 2 ? 8 : 0); b.screw({ pos: at(sum(mul(r, x), mul(m, (e * S) / 2)), z), dir: norm(sum(mul(r, -1), mul(m, -0.4 * e))), through: 48.5, receive: PW, insertion: 34, type: 'structuralScrew5', label: 'hip rafter–king block (at an angle)' }); }
  }
  k.start = [];
  for (const s of sides) jacks(k, s);
  b.end();
}

/** Jack rafters of one roof face, with wedges, and the fascia on the rafter ends. */
function jacks(k, s) {
  const { b, N, A, Ae, H, ta, ca, sa, zA, zb, corners, lat } = k, zj = (/** @type {number} */ x) => zA - x * ta, h = [s.n[0] * sa, s.n[1] * sa, ca];
  for (const x of lat) {
    const e = Math.sign(x), c = corners[(s.i + (e > 0 ? 0 : N - 1)) % N], inner = mul(c.m, -e), plane = { p: mul(inner, S / 2), n: c.m };
    bar(b, { name: 'Jack rafter', section: `45x${H}`, ...KV, o: sum(at(mul(s.t, x - S / 2), zA), mul(h, -H)), d: [s.n[0] * ca, s.n[1] * ca, -sa], h, n: s.t, ends: [plane, { p: mul(s.n, Ae), n: s.n }], tail: k.zF - k.hF, remark: 'upper end plumb against the side of the hip' });
    wedge(k, { r: s.n, m: s.t, off: x, r0: A - 90, r1: A, zu: (y) => zj(y) - H / ca });
    for (const g of [-9, 9]) { const y = A - 48 + 1.6 * g; b.screw({ pos: at(sum(mul(s.n, y), mul(s.t, x + g)), zj(y)), dir: [0, 0, -1], through: zj(y) - zb, receive: k.HB, insertion: 65, type: kskr(zj(y) - zb + 65), label: 'jack rafter–ring beam (from above, through the wedge)' }); }
    // from the free side through the cheek into the hip
    const face = at(mul(s.t, x - (e * S) / 2), 0), tip = toPlane(face, s.n, plane);
    for (const [j, D] of [58, 74].entries()) { const y = tip + D; b.screw({ pos: at(sum(face, mul(s.n, y)), zj(y) - (H / ca) * (j ? 0.68 : 0.32)), dir: mul(inner, -1), through: D * Math.sin(k.half), receive: S, insertion: 34, type: 'structuralScrew5', label: 'jack rafter–hip rafter' }); }
    k.start.push({ s: s.i, x, from: toPlane(at(mul(s.t, x + (e * S) / 2), 0), s.n, plane) });
  }
  const zt = k.zF, hF = k.hF;
  bar(b, { name: 'Fascia', section: `22x${hF}`, ...PANEL, o: at(mul(s.n, Ae), zt - hF), d: s.t, h: UP, n: s.n, ends: [mitre(k, s.i - 1), mitre(k, s.i)], remark: 'on the rafter ends, mitred at the corners' });
  const low = Math.min(85, H / ca - 71 * ta - 9);                                  // the point stays above the sloping underside of the rafter
  for (const x of lat) for (const dz of [Math.min(35, low - 25), low]) b.screw({ pos: at(sum(mul(s.n, Ae + 22), mul(s.t, x)), zt - dz), dir: mul(s.n, -1), through: 22, receive: 400, insertion: 48, type: 'deckScrew', label: 'fascia–rafter' });
}

/** Råspont from the eaves up, cut along the hips; shingles with hip strips and a flashing collar round the king block. */
function boarding(k) {
  const { b, Ae, ca, sa, th, ch, sides, zA, lat, start, N } = k, Ls = (Ae + 32) / ca, s0 = (N === 4 ? 70 : 52) / ca, end = +((Math.atan(ca * th) * 180) / Math.PI).toFixed(1);
  b.begin('Roof', 'råspont cut along the hips, underlay and shingles');
  let m2 = 0;
  for (const f of sides) {
    const n = [f.n[0] * sa, f.n[1] * sa, ca], Q = (/** @type {number} */ s, /** @type {number} */ x, h = 0) => sum(at(mul(f.n, s * ca), zA - s * sa), mul(f.t, x), mul(n, h));
    const w = (/** @type {number} */ s) => s * ca * th, down = mul(n, -1);
    for (const r of distributeBoards(s0, Ls, 120, 0, 60)) {
      const a = s0 + Ls - r.a1, c = s0 + Ls - r.a0, wide = c - a;                       // whole boards from the eaves up
      b.part({ name: 'Roof board (råspont)', section: '20x120', ...PANEL, works: true, rip: r.rip, ripCuts: r.rip ? 1 : 0, poly: [Q(a, -w(a)), Q(c, -w(c)), Q(c, w(c)), Q(a, w(a))], n, as: f.t, length: 2 * w(c), angleA: end, angleB: end, remark: 'tongue upwards, ends sawn along the hip' });
      for (const s of wide >= 70 ? [Math.max(a + wide * 0.27, (k.kf + 17) * ch / ca), a + wide * 0.73] : [Math.max((a + c) / 2, (k.kf + 17) * ch / ca)]) {
        for (const e of [-1, 1]) if (s * ca < Ae - 14 && s * ca / ch > k.kf + 16) b.screw({ pos: Q(s, e * (w(s) - 13 / ch), TB), dir: down, through: TB, receive: k.H, insertion: 33, type: 'deckScrew', label: 'roof board–hip rafter' });
        for (const x of lat) { const { from } = start.find((v) => v.s === f.i && v.x === x); if (s * ca > from + 14 && s * ca < Ae - 14) b.screw({ pos: Q(s, x, TB), dir: down, through: TB, receive: k.H, insertion: 35, type: 'deckScrew', label: 'roof board–jack rafter' }); }
      }
    }
    m2 += (w(Ls) * Ls) / 1e6;
    const face = (/** @type {string} */ name, /** @type {number[][]} */ v, /** @type {number} */ t, /** @type {string} */ colour, /** @type {number} */ kg, dz = 0) => b.cladding({ name, poly: v.map(([s, x]) => Q(s, x, TB + dz)), n, as: f.t, t, colour, kg });
    const L8 = Ls + 8, w8 = w(L8), up = 130 + 110 / th / ca;
    face('Shingles on underlay', [[s0, -w(s0)], [L8, -w8], [L8, w8], [s0, w(s0)]], 5, '#2f3033', (w(Ls) * Ls * 11) / 1e6);
    for (const e of [-1, 1]) face('Hip strip', [[130, e * w(130)], [L8, e * w8], [L8, e * (w8 - 110)], [up, e * (w(up) - 110)]], 3, '#26272a', 0.3, 5);
    face('Collar round the king block', [[s0 - 4, -w(s0)], [190, -w(190)], [190, w(190)], [s0 - 4, w(s0)]], 1.5, '#5b5e60', 0.1, 8);
    b.cladding({ name: 'Drip edge (droppkantsplåt)', poly: [[-w8, 0], [w8, 0], [w8, -45], [-w8, -45]].map(([x, z]) => sum(Q(L8, 0, TB + 6), mul(f.t, x), [0, 0, z])), n: f.n, as: f.t, t: 1.5, colour: '#1f2022', kg: 0.5 });
  }
  roofArticles(b, 'shingles', m2 * 1.1);
  b.article('dripEdge', Math.ceil((N * 2 * Ls * ca * th) / 1900), 'along the eaves, cut and folded at the corners');
  b.article('dripFlashing', 0.5, 'collar round the king block, in pieces per roof face with sealant; upstand 60 mm against the block');
  b.article('sealant', 1, 'collar round the king block');
  b.end();
  Object.assign(k, { m2, zMax: zA - s0 * sa + 30 });
}

/** Low walls between the posts, all sides but the entrance: two rails, boards screwed from the inside, a capping board. */
function lowWalls(k) {
  const { b, A, sides, post, N, zf } = k, zr = [zf + 80, zf + WALL - S - 70];
  for (const s of sides.slice(1)) {
    const ends = [N - 1, 0].map((d, j) => { const c = post[(s.i + d) % N], f = c.faces[j ? 0 : 1]; return { p: sum(c.c, mul(f, PW / 2)), n: f }; });
    const free = (/** @type {number} */ ap) => toPlane(mul(s.n, ap), s.t, ends[1]);
    b.begin('Low wall', 'rails between the posts, boards screwed from the inside');
    for (const [i, z] of zr.entries()) {
      bar(b, { name: i ? 'Upper wall rail' : 'Lower wall rail', section: '45x70', ...KV, o: at(mul(s.n, A - 25), z), d: s.t, h: UP, n: mul(s.n, -1), ends, remark: 'between the posts' });
      const l = free(A - 70) - 42;
      for (const e of [-1, 1]) for (const dz of [20, 50]) b.screw({ pos: at(sum(mul(s.n, A - 70), mul(s.t, e * l)), z + dz), dir: norm(sum(mul(s.t, e * 0.86), mul(s.n, 0.5))), through: 52, receive: PW, insertion: 42, type: 'structuralScrew5', label: 'wall rail–post (at an angle, from the inside)' });
    }
    // boards with equal gaps of at most 35 mm
    const L = 2 * Math.min(free(A - 5), free(A - 25)) - 8, n = Math.ceil((L + 35) / (95 + 35)), gap = (L - n * 95) / (n - 1);
    for (let i = 0; i < n; i++) {
      const x = -L / 2 + i * (95 + gap), P = (/** @type {number} */ u, /** @type {number} */ z) => at(sum(mul(s.n, A - 25), mul(s.t, u)), z);
      b.part({ name: 'Low wall board', section: '20x95', ...PANEL, poly: [P(x, zf + 30), P(x + 95, zf + 30), P(x + 95, zf + WALL - S), P(x, zf + WALL - S)], n: s.n, as: UP, length: WALL - S - 30, remark: 'round the edges' });
      for (const z of zr) for (const d of [22, 73]) { const u = Math.max(-free(A - 70) + 14, Math.min(free(A - 70) - 14, x + d)); b.screw({ pos: at(sum(mul(s.n, A - 70), mul(s.t, u)), z + 35 + (d > 50 ? 10 : -10)), dir: s.n, through: S, receive: TB, insertion: 14, type: screwType(S + 14, true), label: 'low wall board (from the inside)' }); }
    }
    bar(b, { name: 'Wall capping', section: '45x95', ...KV, visible: 'upper', o: at(mul(s.n, A + 12), zf + WALL - S), d: s.t, h: mul(s.n, -1), n: UP, ends, remark: 'round the edges; between the posts' });
    const lc = free(A - 70) - 90, nc = Math.max(2, Math.ceil((2 * lc) / 400));
    for (let i = 0; i <= nc; i++) for (const d of [-11, 11]) b.screw({ pos: at(sum(mul(s.n, A - 47.5 + d), mul(s.t, -lc + (i * 2 * lc) / nc + d * 1.5)), zr[1]), dir: UP, through: 70, receive: S, insertion: 30, type: 'structuralScrew5', label: 'upper wall rail–capping (from below)' });
    b.end();
  }
}

/** Steps in front of the entrance, hung on the rim from the inside. */
function step(k) {
  const { b, A, zf, th, joist } = k, S1 = stairSizes(zf, 330), W = Math.min(1200, Math.floor((2 * A * th - 260) / 10) * 10);
  const { zB, hb } = stairs(axes(b, { o: [-W / 2, -A - S1.end, 0], u: [0, 1, 0], v: [1, 0, 0] }), S1, { width: W });
  const lo = Math.max(zB, Z0) + 24, hi = Math.min(zB + hb, Z0 + joist) - 24, n = Math.ceil((W - 220) / 300);
  for (let i = 0; i <= n; i++) for (const z of [lo, hi]) b.screw({ pos: [-W / 2 + 110 + (i * (W - 220)) / n + (z === hi ? 12 : 0), -A + 90, z], dir: [0, -1, 0], through: 90, receive: S, insertion: 32, type: 'structuralScrew6', label: 'rim–stair bearer (from the inside)' });
  k.st = { W, ...S1 };
}

function strength(k) {
  const { b, p, A, N, side, H, HB, q, qh, trib, tribH, Lh, joist, m2, zMax } = k, C = { grade: 'C24', duration: 'medium', serviceClass: 3, consequence: 'high' };
  b.bending({ name: 'Hip rafter (roof + snow)', L: Lh, t: H, w: S, P: (0.625 * qh * tribH * Lh) / 1000 / GAMMA.q, ...C });
  b.bending({ name: 'Ring beam (roof + snow)', L: side - PW, t: HB, w: 90, P: 0.625 * q * trib * (side - PW), ...C });
  b.bending({ name: 'Joist (350 kg/m² on the floor)', L: 2 * (A - 90), t: joist, w: S, P: 0.625 * Q_FLOOR * 430 * 2 * (A - 90), ...C });
  // thrust of the hips on the ring beam: every hip carries 1/N of the roof with its middle at 2/3 of the radius
  const plan = (N * A * A * Math.tan(Math.PI / N)) / 1e6, rise = (A * k.ta) / 1000, W = (qh * plan) / N, push = (W * (A / k.ch / 1000) / 3) / rise, tie = push / (2 * Math.sin(Math.PI / N));
  b.infoLine('Pull in the ring beam', `${tie.toFixed(1)} kN (design value); the strap with 8 nails on each side of a corner holds ± 8 kN`);
  if (tie > 8) b.message('warning', template('Thrust: the rafters push the ring beam outwards with {F} kN, a strap holds 8 kN. Use two straps above each other at every corner, or choose a steeper roof.', { F: tie.toFixed(1) }), 'strength.thrust');
  const roof = m2 / N, U = uplift({ qp: WIND_QP[p.wind] ?? 0.55, cp: CP.canopy, area: roof, g: G_ROOF }), F = q * 1e3 * roof + (Q_FLOOR * 1e3 * plan) / N + 1, kg = ballast(U);
  const foot = Math.max(300, footingSide(F), Math.ceil(Math.sqrt(kg / 1500) * 20) * 50);
  b.infoLine('Footing per corner', `${F.toFixed(1)} kN down, wind ${U.toFixed(1)} kN up: base plate at least ${foot} × ${foot} mm; concrete with the soil on it together at least ${kg} kg`);
  reportPermit(b, { m2: plan, ridge: zMax });
  k.plan = plan;
}

function report(k) {
  const { b, p, N, A, Ae, side, zf, zp, zb, zMax, st, H, HB, joist, ch } = k, hex = N === 6, X = A / (hex ? ch : 1);
  b.infoLine('Outside dimension', `${p.size} mm between the sides (${k.plan.toFixed(1)} m²)`);
  b.infoLine('Sides and corners', `sides of ${Math.round(side)} mm, ${Math.round((2 * A) / ch)} mm over the corners`);
  b.infoLine('Roof size', `${Math.round(2 * Ae + 80)} mm wide, ridge ${Math.round(zMax)} mm plus the spire`);
  b.infoLine('Room', hex ? 'round table Ø1.1–1.3 m with 6 chairs' : 'table of 1.4–1.6 m with 6 chairs');
  b.infoLine('Sections', `ring beam 2 × 45 × ${HB}, rafters 45 × ${H}, joists 45 × ${joist} mm`);
  b.message('info', hex ? 'Mitres: the corners of rims and beams are sawn with the blade tilted 30°. Test the angle first: six short offcuts put together must close to a full ring. Half a degree off gives a gap of 5 mm at the last corner.' : 'Mitres: the corners of rims and beams are sawn with the blade tilted 45°. Test the angle first: four short offcuts put together must close to a full ring.');
  b.message('info', 'Footings below the frost line (Värmland ± 1 m). Keep the ground under the floor dry and open: weed cloth and gravel, and leave the gap under the rim open for ventilation.');
  b.message('info', 'No grill or fire pit inside: the roof is too low and dry. Candles only in a lantern. Electricity only by an electrician, on a residual-current device.');
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [-side / 2, -A, zf], [side / 2, -A, zf], 'h', 'lower', 1);
  b.size('front', [-X, 0, 0], [-X, 0, zf], 'v', 'left', 0);
  b.size('front', [-X, 0, zf], [-X, 0, zp], 'v', 'left', 0);
  b.size('front', [X, 0, 0], [X, 0, zMax], 'v', 'right', 0);
  b.size('side', [0, -A, 0], [0, A, 0], 'h', 'lower', 0);
  b.size('side', [0, -A - st.end, 0], [0, -A, 0], 'h', 'lower', 0);
  b.size('side', [0, A, zp], [0, A, zb], 'v', 'right', 0);
  b.step(hex ? 'Mark out the hexagon with a cord: the sides are as long as the distance from the middle to a corner. Dig the footings to below the frost line, lay the base plates and cast them level.' : 'Mark out the square: equal diagonals. Dig the footings to below the frost line, lay the base plates and cast them level.');
  b.step('Screw the inner rim planks into a ring on the footings, fit the joists between them, then the outer planks. Check that all corners are equally far from the middle and fix the anchors.');
  b.step('Lay the floor boards from the middle outwards with 5 mm spacers and saw them off along the rim in one go.');
  b.step('Stand the posts on their marks, fix the brackets with the long screws into the rim and brace them plumb. Lay the ring beam on them, screw it down and nail the straps round the corners. Fit the knee braces.');
  b.step('Saw the king block. Put up two opposite hip rafters with the king block between them on a prop, then the other hips. Fit the wedges and the jack rafters in pairs, left and right of a hip at the same time.');
  b.step('Fascias round the rafter ends, then the råspont from the eaves up, face by face, sawn along the hip. Drip edge, underlay, shingles and hip strips; fit the collar round the king block with sealant.');
  if (p.walls === 'low') b.step('Screw the wall rails between the posts, the boards from the inside with equal gaps and the capping from below.');
  b.step('Fit the steps, sand and round everything that hands touch, and paint. Tighten the screws after the first year.');
}
