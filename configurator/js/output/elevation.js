// Views and visibility, shared by the working drawings and the manual:
//  - VIEWS (front, side, upper, iso) and the projection on paper;
//  - drawOrder: painter's algorithm with separating planes;
//  - hidden: is there timber between a point (screw head, glue line) and the viewer (ray marching along the view).
// What is fixed per part and view is calculated once: projection and hull per part, order per pair, and per point and part
// whether the part blocks the line of sight. Drawing and manual ask this for different sets of parts (whole model,
// assembly, step) and share it. The caches are WeakMaps on the (immutable) parts and points: they vanish with the model
// and do not change the output. Nearly all pairs are apart on paper: that is seen from their bounding rectangles and not
// remembered (a polytunnel has millions of such pairs; keeping them took gigabytes).
import { dot, sub, add, mul, norm, insideStrict } from '../core/geo.js';

export const VIEWS = {
  front: { d: [0, 1, 0], r: [1, 0, 0], u: [0, 0, 1], title: 'FRONT VIEW' },
  side: { d: [1, 0, 0], r: [0, -1, 0], u: [0, 0, 1], title: 'SIDE VIEW (LEFT)' },
  upper: { d: [0, 0, -1], r: [1, 0, 0], u: [0, 1, 0], title: 'TOP VIEW' },
  iso: { d: norm([-1, 1, -1]), r: norm([1, 1, 0]), u: norm([-1, 1, 2]), title: 'ISOMETRIC' },
};

/** Projection on the paper plane of view V: [right, up]. */
export const proj = (p, V) => [dot(p, V.r), dot(p, V.u)];

/** Cache per key object, per view: WeakMap(obj) → Map(V) → value. */
function perElevation() {
  const wm = new WeakMap();
  return {
    get: (obj, V) => wm.get(obj)?.get(V),
    set: (obj, V, w) => { let m = wm.get(obj); if (!m) wm.set(obj, (m = new Map())); m.set(V, w); return w; },
  };
}

// ---------- drawing order (painter's algorithm with separating planes) ----------
// For two convex parts that do not overlap there is a plane (a face of one of them) that separates them. The part on the
// viewer's side is drawn later. Then a topological sort; with a cycle it falls back on depth.
function enclosure(pts) { // convex hull 2D (monotone chain)
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const kr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], hi = [];
  for (const q of p) { while (lo.length >= 2 && kr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (const q of p.slice().reverse()) { while (hi.length >= 2 && kr(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop(); hi.push(q); }
  return lo.slice(0, -1).concat(hi.slice(0, -1));
}

/** Smallest and largest value of a·n / l over the points of A. */
function extent(A, nx, ny, l) {
  let lo = Infinity, hi = -Infinity;
  for (const q of A) { const v = (q[0] * nx + q[1] * ny) / l; if (v < lo) lo = v; if (v > hi) hi = v; }
  return [lo, hi];
}

function overlap2D(A, B, eps = 0.5) { // separating axis test; returns the overlap depth (0 = apart)
  let min = Infinity;
  for (const P of [A, B]) for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length];
    const nx = a[1] - b[1], ny = b[0] - a[0], l = Math.hypot(nx, ny) || 1;
    const [a0, a1] = extent(A, nx, ny, l), [b0, b1] = extent(B, nx, ny, l);
    const o = Math.min(a1, b1) - Math.max(a0, b0);
    if (o <= eps) return 0;
    min = Math.min(min, o);
  }
  return min;
}

const infoCache = perElevation();
/** Projection, hull and depth of one part in view V. */
function info(d, V) {
  const c = infoCache.get(d, V);
  if (c) return c;
  const pts = [...d.lower, ...d.upper];
  const pr = pts.map((p) => proj(p, V));
  return infoCache.set(d, V, {
    pts, depth: dot(d.middle, V.d), hull: enclosure(pr),
    a0: Math.min(...pr.map((q) => q[0])), a1: Math.max(...pr.map((q) => q[0])),
    b0: Math.min(...pr.map((q) => q[1])), b1: Math.max(...pr.map((q) => q[1])),
  });
}

const rectCache = new WeakMap();
/** Bounding rectangles on paper of all parts of a list, four numbers each: a0, a1, b0, b1. @param {any[]} parts */
function rects(parts, V) {
  let m = rectCache.get(parts);
  if (!m) rectCache.set(parts, (m = new Map()));
  let R = m.get(V);
  if (R?.length !== 4 * parts.length) {
    m.set(V, (R = new Float64Array(4 * parts.length)));
    parts.forEach((d, i) => { const q = info(d, V); R[4 * i] = q.a0; R[4 * i + 1] = q.a1; R[4 * i + 2] = q.b0; R[4 * i + 3] = q.b1; });
  }
  return R;
}

/** 1: B lies in front of A (draw B later), -1: the reverse, 0: unknown. */
function front(A, B, V) {
  for (const [P, Q, sg] of [[A, B, 1], [B, A, -1]]) {
    const qPts = info(Q, V).pts;
    for (const fv of P.surfaces) {
      const { c, n } = fv;
      let beyond = true;
      for (const p of qPts) if (!((p[0] - c[0]) * n[0] + (p[1] - c[1]) * n[1] + (p[2] - c[2]) * n[2] >= -0.5)) { beyond = false; break; }
      if (beyond) {
        const viewerRefOutside = dot(fv.n, V.d) < 0;
        return (viewerRefOutside ? 1 : -1) * sg;
      }
    }
  }
  return 0;
}

const pairCache = perElevation();
/** Overlap on paper and order of the pair (A, B), whose bounding rectangles overlap; null when they are apart after all. */
function pair(A, B, V) {
  let m = pairCache.get(A, V);
  if (!m) m = pairCache.set(A, V, new Map());
  let out = m.get(B);
  if (out === undefined) {
    const w = overlap2D(info(A, V).hull, info(B, V).hull);
    m.set(B, (out = w ? { w, r: front(A, B, V) } : null));
  }
  return out;
}

/** Smallest number first (binary heap). */
function heap() {
  /** @type {number[]} */ const h = [];
  return {
    get size() { return h.length; },
    /** @param {number} v */
    push(v) {
      let i = h.length;
      for (h.push(v); i > 0; ) { const p = (i - 1) >> 1; if (h[p] <= v) break; h[i] = h[p]; i = p; }
      h[i] = v;
    },
    pop() {
      const top = h[0], v = /** @type {number} */ (h.pop()), n = h.length;
      if (!n) return top;
      let i = 0;
      for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && h[c + 1] < h[c]) c++; if (h[c] >= v) break; h[i] = h[c]; i = c; }
      h[i] = v;
      return top;
    },
  };
}

/** How often the order had a cycle that was broken on overlap (information only). */
export const statistics = { cycles: 0 };

/** Drawing order (rear → front) of `parts` in view V. */
export function drawOrder(parts, V) {
  const n = parts.length;
  const inf = parts.map((d) => info(d, V));
  const na = Array.from({ length: n }, () => []);
  const inDegrees = new Array(n).fill(0);
  const weight = Array.from({ length: n }, () => []); // incoming demands with overlap depth
  const R = rects(parts, V);
  for (let i = 0; i < n; i++) for (let j = i + 1, a = 4 * i, b = 4 * j; j < n; j++, b += 4) {
    if (R[a + 1] <= R[b] + 1e-6 || R[b + 1] <= R[a] + 1e-6 || R[a + 3] <= R[b + 2] + 1e-6 || R[b + 3] <= R[a + 2] + 1e-6) continue;
    const p = pair(parts[i], parts[j], V);
    if (!p) continue;
    const { w, r } = p;
    if (r > 0) { na[i].push(j); inDegrees[j]++; weight[j].push([i, w]); } else if (r < 0) { na[j].push(i); inDegrees[i]++; weight[i].push([j, w]); }
  }
  const done = new Array(n).fill(false), follow = [];
  // free to draw: the deepest first, then the first in the list
  const rank = new Array(n), ready = heap();
  inf.map((_, i) => i).sort((i, j) => inf[j].depth - inf[i].depth || i - j).forEach((i, k) => { rank[i] = k; });
  const byRank = new Array(n); rank.forEach((k, i) => { byRank[k] = i; });
  for (let i = 0; i < n; i++) if (inDegrees[i] === 0) ready.push(rank[i]);
  for (let k = 0; k < n; k++) {
    let choose = ready.size ? byRank[ready.pop()] : -1;
    if (choose < 0) { // cycle: break the weakest demands (smallest visible overlap)
      statistics.cycles++;
      let best = Infinity;
      for (let i = 0; i < n; i++) if (!done[i]) {
        const g = weight[i].filter(([k]) => !done[k]).reduce((t, [, w]) => t + w, 0);
        if (g < best - 1e-9 || (Math.abs(g - best) < 1e-9 && inf[i].depth > inf[choose].depth)) { best = g; choose = i; }
      }
    }
    done[choose] = true; follow.push(parts[choose]);
    for (const j of na[choose]) if (--inDegrees[j] === 0 && !done[j]) ready.push(rank[j]);
  }
  return follow;
}

// ---------- visibility (ray marching) ----------
// A point is hidden when a sample on the line of sight to the viewer (p − k·V.d, k = start, start + step, … < 1500 mm) lies
// strictly inside a part; determined once per (point, view, sampling) and part. Fast yet exact: per face "sample inside" is
// linear in k, which gives an interval of k outside which no sample can lie (with a wide margin for rounding). Only the
// samples within it are really tested.
const TOL = -0.5, MARGIN = 1e-3, RANGE = 1500;

const blockCache = perElevation();
/** Does part d block the line of sight from `pos` (key: object `item`) in view V? */
function blocks(item, pos, V, start, step, d) {
  const key = `${start}/${step}`;
  let per = blockCache.get(item, V);
  if (!per) per = blockCache.set(item, V, new Map());
  let m = per.get(key);
  if (!m) per.set(key, (m = new Map()));
  if (m.has(d)) return m.get(d);
  // interval of k in which the point can lie inside all faces: a + b·k < TOL (+ margin)
  let lo = -Infinity, hi = Infinity;
  for (const v of d.surfaces) {
    const a = dot(sub(pos, v.c), v.n), b = -dot(V.d, v.n), limit = TOL + MARGIN - a;
    if (Math.abs(b) < 1e-12) { if (limit <= 0) { lo = Infinity; break; } continue; }
    if (b > 0) hi = Math.min(hi, limit / b); else lo = Math.max(lo, limit / b);
  }
  let out = false;
  if (lo < hi) {
    const k0 = Math.max(start, start + Math.ceil((lo - MARGIN - start) / step) * step);
    for (let k = k0; k < RANGE && k <= hi + MARGIN && !out; k += step) out = insideStrict(d, add(pos, mul(V.d, -k)), TOL);
  }
  m.set(d, out);
  return out;
}

/**
 * Is there a part of `parts` (that passes `filter`) between `pos` and the viewer? `item` is the object the point belongs to
 * (fastening, glue line) and is the cache key.
 * @param {object} item @param {number[]} pos @param {any} V @param {any[]} parts
 * @param {{ start: number, step: number, filter?: (d: any) => boolean }} sampling
 */
export function hidden(item, pos, V, parts, { start, step, filter }) {
  // the line of sight is one point on paper: only a part whose rectangle holds it can be in the way (1 mm margin for rounding)
  const [x, y] = proj(pos, V), R = rects(parts, V);
  for (let i = 0, k = 0; i < parts.length; i++, k += 4) {
    if (x < R[k] - 1 || x > R[k + 1] + 1 || y < R[k + 2] - 1 || y > R[k + 3] + 1) continue;
    if ((!filter || filter(parts[i])) && blocks(item, pos, V, start, step, parts[i])) return true;
  }
  return false;
}
