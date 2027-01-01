// Railing for terrace, platform and stairs: posts 95 × 95 outside the edge with two carriage bolts M12, two rails on the inside,
// upright balusters on the outside of the rails (screwed from the inside) and a wide capping board.
// Swedish rules (BFS 2024:9 with Boverket's guidance, read 2026-12-26): no fixed height, 1.1 m is the usual advice; openings
// ≤ 100 mm; at most 50 mm under the bottom rail, also above the nosings; the lowest 0.8 m gives no foothold to climb.
// Load: 0.5 kN/m on the top rail (EN 1991-1-1 category A).
import { POST_AT } from './stairs.js';

const PW = 95, RT = 45, RH = 70, BT = 28, BW = 45, CAP = 145, CAP_IN = 47.5, CAP_OUT = CAP - CAP_IN, MAX_GAP = 98;
/** Largest distance between the centres of two posts: the two bolts and their washers carry the moment. */
const FIELD = 1000;

/** n + 1 positions from a to c, at most `max` apart. */
const spread = (a, c, max) => { const n = Math.max(1, Math.ceil((c - a) / max - 1e-6)); return Array.from({ length: n + 1 }, (_, i) => a + (i * (c - a)) / n); };
/** Moves x sideways in small steps until it is at least `clear` from every value in `taken`. */
export function moveClear(x, taken, clear) {
  for (let d = 0; d <= 200; d += 5) for (const s of [1, -1]) if (taken.every((t) => Math.abs(x + s * d - t) >= clear)) return x + s * d;
  return x;
}
/** Left sides of the balusters between two post faces, equal gaps of at most 98 mm. */
function balusters(a, c, bw = BW) {
  const n = Math.max(0, Math.ceil((c - a - MAX_GAP) / (bw + MAX_GAP) - 1e-6)), gap = (c - a - n * bw) / (n + 1);
  return Array.from({ length: n }, (_, i) => a + gap + i * (bw + gap));
}

/**
 * Straight railing in axes A: u along the edge, v outwards (0 = outside of the rim), z up. z: top of the deck; h: height.
 * u: extent of the rails; posts: centres; capping: { u: [a, c] on the line v = 0, mitre: [at a, at c] }
 * bolts: heights of the two bolts through post and rim; foot: underside of the posts.
 */
export function straightRailing(A, o) { railingPosts(A, o); railingFilling(A, o); }

/** Only the posts: on a deck they go on before the boards, while the nuts inside the rim can still be reached. */
function railingPosts(A, { z, h, posts, bolts, foot }) {
  const b = A.b, zT = z + h - 45;
  for (const c of posts) {
    A.block('Railing post', '95x95', [c - PW / 2, 0, foot], [c + PW / 2, PW, zT], { remark: 'underside bevelled outwards (drip edge)' });
    for (const zb of bolts) b.bolt({ pos: A.p(c, PW, zb), dir: A.d(0, -1, 0), clamp: PW + RT, d: 12, label: 'railing post–rim (large washer inside)' });
  }
}

/** Rails, balusters and capping board on posts that stand. */
function railingFilling(A, { z, h, u: [ua, uc], posts, capping }) {
  const b = A.b, zT = z + h - 45, rails = [[z + 45, 'Bottom railing rail'], [zT - RH, 'Top railing rail']];
  const upright = [];
  for (const [z0, name] of rails) {
    A.block(name, '45x70', [ua, -RT, z0], [uc, 0, z0 + RH]);
    for (const c of posts) for (const d of [-1, 1]) {
      const u = Math.min(Math.max(c + d * 25, ua + 12), uc - 12);
      b.screw({ pos: A.p(u, -RT, z0 + RH / 2 + d * 15), dir: A.d(0, 1, 0), through: RT, receive: PW, insertion: 45, type: 'structuralScrew5', label: 'railing rail–post (from inside)' });
    }
  }
  const faces = [ua, ...posts.flatMap((c) => [c - PW / 2, c + PW / 2]), uc];
  for (let i = 0; i < faces.length; i += 2) for (const x of balusters(faces[i], faces[i + 1])) {
    A.block('Baluster', '28x45', [x, 0, z + 30], [x + BW, BT, zT]);
    upright.push(x + BW / 2);
    for (const [z0] of rails) for (const d of [-1, 1]) b.screw({ pos: A.p(x + BW / 2 + d * 7, -RT + 5, z0 + RH / 2 + d * 14), dir: A.d(0, 1, 0), through: RT - 5, receive: BT, insertion: 20, type: 'structuralScrew5', label: 'railing rail–baluster (from inside, head 5 mm deep)' });
  }
  // capping board, mitred at a corner; screwed from below through the top rail
  const { u: [ca, cc], mitre: [ma, mc] } = capping;
  const pts = [[ca + (ma ? CAP_IN : 0), -CAP_IN], [cc - (mc ? CAP_IN : 0), -CAP_IN], [cc + (mc ? CAP_OUT : 0), CAP_OUT], [ca - (ma ? CAP_OUT : 0), CAP_OUT]];
  A.part('Railing cap', '45x145', pts.map(([u, v]) => [u, v, zT]), [0, 0, 1], [1, 0, 0], { visible: 'upper', angleA: ma ? 45 : 0, angleB: mc ? 45 : 0, remark: 'round over the edges; mitre at the corner' });
  const taken = [...upright.flatMap((c) => [c - 4, c + 4]), ...posts.flatMap((c) => [c - 25, c + 25])];
  const lo = Math.max(ua, ca) + 60, hi = Math.min(uc, cc) - 60;
  for (const u of hi - lo > 80 ? spread(lo, hi, 450) : [(lo + hi) / 2 - 20, (lo + hi) / 2 + 20]) b.screw({ pair: false, pos: A.p(moveClear(u, taken, 12), -RT / 2, zT - RH), dir: [0, 0, 1], through: RH, receive: 45, insertion: 30, type: 'structuralScrew5', label: 'top railing rail–cap (from below)' });
}

/**
 * Sloping railing beside a stair (axes and sizes S of stairs.js). v: outside of the stringer, side: ±1 (outwards).
 * top: { u } where the rails end; { post } the design has a post there (centre u of the screws), otherwise the last post stands
 * on the last tread. h: height above the nosings. baluster: section; cleat: thickness of the tread cleat behind the first
 * post (0: treads housed in the stringer); indoors: posts evenly spread.
 */
export function stairRailing(A, S, { v, side, h, top, baluster = '28x45', cleat = RT, indoors = false }) {
  const [BT, BW] = baluster.split('x').map(Number);
  const b = A.b, { g, k, nose, lower, n, r } = S, c1 = Math.hypot(1, k), high = RH * c1;
  const V = (x) => v + side * x;                                             // x outwards from the outside of the stringer
  const slab = (name, size, u0, u1, zLow, zTop, x0, x1, as, extra) => A.part(name, size, [[u0, zLow(u0)], [u1, zLow(u1)], [u1, zTop(u1)], [u0, zTop(u0)]].map(([u, z]) => [u, Math.min(V(x0), V(x1)), z]), [0, 1, 0], as, extra);
  const phi = +((Math.atan(k) * 180) / Math.PI).toFixed(1);
  // posts on the treads: first one, then at most FIELD apart
  const end = top.post ?? (n - 2) * g + POST_AT, treads = [];
  let i = 0;
  if (indoors) for (let j = 0, m = Math.ceil((n - 2) / Math.floor(FIELD / g)); j <= m; j++) treads.push(Math.round((j * (n - 2)) / m) * g + POST_AT);
  else while (true) {
    treads.push(i * g + POST_AT);
    let j = n - 2;
    if (treads.at(-1) >= end - 1 || (top.post != null && end - treads.at(-1) <= FIELD)) break;
    while (j > i + 1 && (j - i) * g > FIELD) j--;
    if (j <= i) break;
    i = j;
  }
  for (const c of treads) {
    const first = c === POST_AT, z0 = first ? 0 : lower(c) - 15, idx = Math.round((c - POST_AT) / g) + 1;
    slab('Stair railing post', '95x95', c - PW / 2, c + PW / 2, () => z0, (u) => nose(u) + h - 12, 0, PW, [0, 0, 1], { angleB: phi, remark: 'top sawn along the slope' });
    // below: through the cleat of the first tread, otherwise under the cleat
    const zb = first ? Math.max(idx * r - 67.5, 45) : lower(c) + 40, inCleat = first ? cleat : 0;
    b.bolt({ pos: A.p(c, V(-RT - inCleat), zb), dir: A.d(0, side, 0), clamp: PW + RT + inCleat, d: inCleat ? 10 : 12, label: 'stringer–stair railing post' });
    b.bolt({ pos: A.p(c, V(-RT), nose(c) - 40), dir: A.d(0, side, 0), clamp: PW + RT, d: 12, label: 'stringer–stair railing post' });
  }
  const posts = top.post != null ? [...treads, top.post] : treads;
  /** @type {[(u: number) => number, string, string | undefined][]} */
  const zs = [[(u) => nose(u) + 40, 'Bottom stair rail', undefined], [(u) => nose(u) + h - high, 'Handrail', 'round over the top (r 15): easy to grip; round the lower end']];
  for (const [zf, name, remark] of zs) {
    slab(name, '45x70', 0, top.u, zf, (u) => zf(u) + high, -RT, 0, [1, 0, k], { angleA: phi, angleB: phi, remark });
    for (const c of posts) for (const d of [-1, 1]) {
      const u = Math.min(c + d * 25, top.u - 12);
      b.screw({ pos: A.p(u, V(-RT), zf(u) + high / 2 + d * 15), dir: A.d(0, side, 0), through: RT, receive: PW, insertion: 45, type: 'structuralScrew5', label: 'stair rail–post (from inside)' });
    }
  }
  const faces = [...posts.flatMap((c) => [c - PW / 2, c + PW / 2]), top.u];
  for (let j = 1; j + 1 < faces.length; j += 2) for (const u of balusters(faces[j], faces[j + 1], BW)) {
    slab('Stair baluster', baluster, u, u + BW, (x) => nose(x) + 25, (x) => nose(x) + h - 35, 0, BT, [0, 0, 1], { angleA: phi, angleB: phi, remark: 'ends sawn along the slope; 35 mm below the top of the handrail, so a hand fits round it' });
    // thin balusters indoors: glue does the work, outdoors the head goes 5 mm deep for 20 mm of hold
    const deep = indoors ? 0 : 5;
    for (const [zf] of zs) for (const d of [-1, 1]) b.screw({ pos: A.p(u + BW / 2 + d * (indoors ? 8 : 7), V(-RT + deep), zf(u + BW / 2) + high / 2 - (zf === zs[1][0] ? 10 : 0) + d * 14), dir: A.d(0, side, 0), through: RT - deep, receive: BT, insertion: 15 + deep, type: 'structuralScrew5', label: indoors ? 'stair rail–baluster (from inside, + glue)' : 'stair rail–baluster (from inside, head 5 mm deep)' });
  }
}

/**
 * Railing round a deck x0 … x1, y0 (front) … y1 (rear, open: the house), top at H, with an opening in the front for a stair.
 * opening: [xa, xb] (outside of the stringers) or null; sides: { left, right, front }; joists: x of the joists, taken: more x the
 * bolts have to clear; axesOf(o, u, v) makes axes. Returns per side of the opening the end for stairRailing: { u beyond the
 * rim, post beyond the rim }, the noggings beside the posts, and posts() and filling(), to call before and after the boards.
 */
export function deckRailing(b, axesOf, { x0, x1, y0, y1, H, h, zj, jh, opening = null, sides, joists }) {
  const bolts = [zj + 40, zj + jh - 40], foot = zj - 35, z = H;
  const flush = opening ? [opening[0] < x0 + 1, opening[1] > x1 - 1] : [false, false];
  const front = sides.front ? (opening ? [[x0, opening[0], !flush[0], 0], [opening[1], x1, !flush[1], 1]].filter((s) => s[2]) : [[x0, x1, true, 2]]) : [];
  const F = axesOf([0, y0, 0], [1, 0, 0], [0, -1, 0]), runs = [], corners = [];
  for (const [a, c, , kind] of front) {
    const atLeft = kind !== 1 && sides.left, atRight = kind !== 0 && sides.right;            // ends in a corner of the deck
    const pa = kind === 1 ? a + PW / 2 : a + 75, pc = kind === 0 ? c - PW / 2 : c - 75;
    const posts = spread(pa, pc, FIELD - 60).map((x, i, l) => (i === 0 || i === l.length - 1 ? x : moveClear(x, joists, 38)));
    runs.push([F, { z, h, u: [a, c], posts, bolts, foot, capping: { u: [a, c], mitre: [atLeft, atRight] } }]);
  }
  const noggings = [];
  for (const s of [-1, 1]) {
    if (!(s < 0 ? sides.left : sides.right)) continue;
    const x = s < 0 ? x0 : x1, hasFront = front.some((f) => f[3] === 2 || f[3] === (s < 0 ? 0 : 1));
    const S = axesOf([x, 0, 0], [0, 1, 0], [s, 0, 0]);
    const posts = spread(y0 + 105, y1 - 105, FIELD);
    const ua = hasFront ? y0 + RT : y0 + 105;
    runs.push([S, { z, h, u: [ua, y1], posts, bolts, foot, capping: { u: [hasFront ? y0 : y0 + 105 - PW / 2, y1], mitre: [hasFront, false] } }]);
    if (hasFront) corners.push(() => { for (const [z0] of [[z + 45], [z + h - 45 - RH]]) for (const dz of [-18, 18]) b.screw({ pos: [x - s * RT / 2, y0, z0 + RH / 2 + dz], dir: [0, 1, 0], through: RT, receive: 300, insertion: 55, type: 'structuralScrew5', label: 'corner of the railing rails' }); });
    noggings.push(...posts.map((y, i) => ({ side: s, y: i === posts.length - 1 ? y - 30 - RT : y + 30 })));
  }
  b.bending({ name: 'Railing post (50 kg per metre on the top rail)', L: h + H - zj - jh + 40, t: PW, w: PW, P: 0.5 * FIELD, kind: 'cantilever', consequence: 'high' });
  b.bending({ name: 'Top railing rail (100 kg leaning on it)', L: FIELD, t: RH, w: RT, n: 1, P: 1000, consequence: 'low' });
  return { flush, noggings, posts: () => runs.forEach(([A, o]) => railingPosts(A, o)), filling: () => { runs.forEach(([A, o]) => railingFilling(A, o)); corners.forEach((f) => f()); } };
}

/** Rules for the railing, for the messages. */
export function railingMessages(b, { h, drop }) {
  if (h < 1100 && drop > 500) b.message('warning', 'Railing lower than 1.1 m: Boverket gives no fixed height, but 1.1 m is the usual advice for a deck at a height. Choose it when children or many people use the deck.');
  b.message('info', 'Railing in Sweden (BFS 2024:9): openings at most 100 mm, at most 50 mm under the bottom rail and the lowest 0.8 m without a foothold – this railing meets that. Keep benches and planters away from it, and tighten the bolts again after a season.');
}
