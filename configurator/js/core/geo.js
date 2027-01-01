// Geometry without dependencies: vectors, point in part, bounds, areas and clipping.
// Lowest layer of the architecture (docs/architecture.md): this file imports nothing.
// World axes: X = length of the design, Y = depth, Z = up. Unit mm.

/** @typedef {import('../types').Vec3} Vec3 */
/** @typedef {import('../types').Vec2} Vec2 */
/** @typedef {import('../types').Part} Part */

// ---------- vectors ----------
/** @param {Vec3} a @param {Vec3} b @returns {Vec3} */
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** @param {Vec3} a @param {Vec3} b @returns {Vec3} */
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
/** @param {Vec3} a @param {number} s @returns {Vec3} */
export const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
/** @param {Vec3} a @param {Vec3} b */
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** @param {Vec3} a @param {Vec3} b @returns {Vec3} */
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** @param {Vec3} a */
export const len = (a) => Math.hypot(a[0], a[1], a[2]);
/** @param {Vec3} a @returns {Vec3} */
export const norm = (a) => mul(a, 1 / len(a));
/** Centre of gravity of a set of points. @param {Vec3[]} pts @returns {Vec3} */
export const mean = (pts) => mul(pts.reduce(add, [0, 0, 0]), 1 / pts.length);
/** Degrees → radians. @param {number} g */
export const rad = (g) => (g * Math.PI) / 180;
/** Radians → degrees. @param {number} r */
export const deg = (r) => (r * 180) / Math.PI;

// ---------- point and part ----------
/** Bounds per part (cache for inside; parts do not change shape after they are made). */
const BB = new WeakMap();
/** Bounds of a part, calculated once. @param {Part} d @returns {[number, number][]} */
export function boundsOf(d) {
  let bb = BB.get(d);
  if (!bb) { bb = bounds(d); BB.set(d, bb); }
  return bb;
}
/**
 * Is p inside part d? Per face the distance from p to that face (positive = outside) ≤ tol.
 * tol > 0 also counts points just outside the surface, tol < 0 demands that p is really in the timber.
 * @param {Part} d @param {Vec3} p @param {number} [tol]
 */
export function inside(d, p, tol = 0.6) {
  // quick rejection outside the bounds (wide margin for tol > 0: at a sharp corner the enlarged body reaches further
  // outside the bounds than tol)
  const bb = boundsOf(d);
  const m = tol > 0 ? tol * 50 + 1 : tol;
  for (let i = 0; i < 3; i++) if (p[i] < bb[i][0] - m || p[i] > bb[i][1] + m) return false;
  // written out: this runs millions of times per check
  const { surfaces } = d, [x, y, z] = p;
  for (let i = 0; i < surfaces.length; i++) {
    const { c, n } = surfaces[i];
    if (!((x - c[0]) * n[0] + (y - c[1]) * n[1] + (z - c[2]) * n[2] <= tol)) return false;
  }
  return true;
}

/**
 * Spatial index of parts (grid of `cell` mm): `candidates(p, tol)` gives the parts that can contain p according to
 * `inside(d, p, tol)`, in the order of `parts` (read only); `at` and `somewhere` give the same result as over all parts, only faster.
 * A tol that needs a larger margin than `margin` gets an index of its own, made at the first question.
 * @param {Part[]} parts @param {number} [cell] @param {number} [margin] covers inside() up to tol 1 (margin tol·50 + 1)
 */
export function spaceIndex(parts, cell = 300, margin = 60) {
  /** @type {Map<number, Part[]>} */
  const cells = new Map();
  const key = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => ((x + 65536) * 131072 + (y + 65536)) * 131072 + z + 65536;   // exact below 2^53
  const low = (/** @type {number} */ v) => Math.floor((v - margin) / cell), high = (/** @type {number} */ v) => Math.floor((v + margin) / cell);
  for (const d of parts) {
    const [X, Y, Z] = boundsOf(d), x1 = high(X[1]), y1 = high(Y[1]), z0 = low(Z[0]), z1 = high(Z[1]);
    for (let x = low(X[0]); x <= x1; x++) for (let y = low(Y[0]); y <= y1; y++) for (let z = z0; z <= z1; z++) {
      const k = key(x, y, z), l = cells.get(k);
      if (l) l.push(d); else cells.set(k, [d]);
    }
  }
  const empty = /** @type {Part[]} */ ([]);
  /** @type {ReturnType<typeof spaceIndex> | null} */ let wide = null;
  let wideMargin = 0, lastKey = NaN, last = empty;   // questions follow a line, so mostly the same cell as before
  /** @param {Vec3} p @param {number} [tol] @returns {Part[]} */
  const candidates = (p, tol = 0.6) => {
    if (tol > 0 && tol * 50 + 1 > margin) {
      if (!wide || tol * 50 + 1 > wideMargin) { wideMargin = tol * 50 + 1; wide = spaceIndex(parts, cell, wideMargin); }
      return wide.candidates(p, tol);
    }
    const k = key(Math.floor(p[0] / cell), Math.floor(p[1] / cell), Math.floor(p[2] / cell));
    if (k !== lastKey) { lastKey = k; last = cells.get(k) ?? empty; }
    return last;
  };
  return {
    candidates,
    /** First part (in order) that contains p, except `not`. @param {Vec3} p @param {number} [tol] @param {Part | null} [not] */
    at: (p, tol = 0.6, not = null) => { for (const d of candidates(p, tol)) if (d !== not && inside(d, p, tol)) return d; return undefined; },
    /** Is p in one of the parts? @param {Vec3} p @param {number} [tol] */
    somewhere: (p, tol = 0.6) => { for (const d of candidates(p, tol)) if (inside(d, p, tol)) return true; return false; },
  };
}

/** Like `inside`, but strictly smaller (used by the drawings to find what is visible). */
export function insideStrict(d, p, tol) {
  return d.surfaces.every((v) => dot(sub(p, v.c), v.n) < tol);
}

/**
 * Shortest distance between two line pieces, each given as start, direction (length 1) and length.
 * @param {Vec3} p @param {Vec3} u @param {number} L @param {Vec3} q @param {Vec3} v @param {number} M
 */
export function lineDistance(p, u, L, q, v, M) {
  const clamp = (/** @type {number} */ x, /** @type {number} */ hi) => Math.min(hi, Math.max(0, x));
  const w = sub(p, q), b = dot(u, v), d = dot(u, w), e = dot(v, w), D = 1 - b * b;
  let s = D < 1e-6 ? 0 : clamp((b * e - d) / D, L);
  const t = clamp(e + s * b, M);
  s = clamp(t * b - d, L);
  const r = clamp(e + s * b, M);
  return Math.hypot(w[0] + s * u[0] - r * v[0], w[1] + s * u[1] - r * v[1], w[2] + s * u[2] - r * v[2]);
}

/** Bounds of one part parallel to the axes: [[xmin, xmax], [ymin, ymax], [zmin, zmax]]. @param {Part} d */
export function bounds(d) {
  /** @type {[number, number][]} */
  const bb = [[Infinity, -Infinity], [Infinity, -Infinity], [Infinity, -Infinity]];
  for (const pts of [d.lower, d.upper]) for (const p of pts) for (let i = 0; i < 3; i++) {
    if (p[i] < bb[i][0]) bb[i][0] = p[i];
    if (p[i] > bb[i][1]) bb[i][1] = p[i];
  }
  return bb;
}

/** Bounds of a list of parts parallel to the axes. @param {Part[]} parts */
export function limits(parts) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const d of parts) for (const p of [...d.lower, ...d.upper]) for (let i = 0; i < 3; i++) {
    min[i] = Math.min(min[i], p[i]); max[i] = Math.max(max[i], p[i]);
  }
  return { min, max, size: sub(max, min) };
}

// ---------- areas ----------
/** Total outer area of a part in mm² (for the finish). @param {Part} part */
export function area(part) {
  let s = 0;
  for (const v of part.surfaces) {
    let a = [0, 0, 0];
    for (let i = 1; i < v.pts.length - 1; i++) a = add(a, cross(sub(v.pts[i], v.pts[0]), sub(v.pts[i + 1], v.pts[0])));
    s += len(a) / 2;
  }
  return s;
}

/** Area of a flat polygon (2D points) in mm², shoelace formula. @param {Vec2[]} q */
export function polygonArea(q) {
  let a = 0;
  for (let i = 0; i < q.length; i++) { const [x1, y1] = q[i], [x2, y2] = q[(i + 1) % q.length]; a += x1 * y2 - x2 * y1; }
  return Math.abs(a) / 2;
}

/** Volume of material in a part in mm³ (profile × thickness; a tube only its wall). @param {Part} d */
export const volume = (d) => polygonArea(d.profile) * d.t * (d.wall ? 1 - ((d.t - 2 * d.wall) * (d.w - 2 * d.wall)) / (d.t * d.w) : d.round && d.material === 'steel' ? Math.PI / 4 : 1);

// ---------- clipping ----------
/** Clips a convex polygon (2D) with the half-plane n·p <= c (Sutherland–Hodgman). @param {Vec2[]} poly @param {Vec2} n @param {number} c */
export function clip(poly, n, c) {
  const out = [], f = (p) => n[0] * p[0] + n[1] * p[1] - c;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], fa = f(a), fb = f(b);
    if (fa <= 1e-9) out.push(a);
    if ((fa < -1e-9 && fb > 1e-9) || (fa > 1e-9 && fb < -1e-9)) { const t = fa / (fa - fb); out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]); }
  }
  return out;
}

// ---------- overlap of convex parts ----------

/** Candidate separating axes of a part: face normals, edges of the profile and the extrusion direction. */
function edgeAxes(d) {
  const r = d.surfaces.map((v) => v.n);
  const k = d.lower.length;
  for (let i = 0; i < k; i++) r.push(norm(sub(d.lower[(i + 1) % k], d.lower[i])));
  r.push(d.n);
  return r;
}

/** @type {WeakMap<Part, { pts: Vec3[], normals: Vec3[], axes: Vec3[] }>} corners and axes per part (like BB: parts do not change shape) */
const HULL = new WeakMap();
/** @param {Part} d */
function hullOf(d) {
  let h = HULL.get(d);
  if (!h) HULL.set(d, (h = { pts: [...d.lower, ...d.upper], normals: d.surfaces.map((v) => v.n), axes: edgeAxes(d) }));
  return h;
}

/** Overlap of two sets of points along an axis. @param {Vec3[]} pa @param {Vec3[]} pb @param {number} x @param {number} y @param {number} z */
function overlapAlong(pa, pb, x, y, z) {
  let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
  for (let i = 0; i < pa.length; i++) { const p = pa[i], v = p[0] * x + p[1] * y + p[2] * z; if (v < a0) a0 = v; if (v > a1) a1 = v; }
  for (let i = 0; i < pb.length; i++) { const p = pb[i], v = p[0] * x + p[1] * y + p[2] * z; if (v < b0) b0 = v; if (v > b1) b1 = v; }
  return Math.min(a1, b1) - Math.max(a0, b0);
}

/** Deepest overlap of two convex parts along the separating axes (0 = touching or apart; ≤ tol counts as touching). */
export function protrusion(a, b, tol = 0.6) {
  const A = hullOf(a), B = hullOf(b);
  let min = Infinity;
  // the faces first: they separate nearly every pair, and then the crossings of the edges are not needed
  for (const normals of [A.normals, B.normals]) for (const n of normals) {
    const o = overlapAlong(A.pts, B.pts, n[0], n[1], n[2]);
    if (o < min) min = o;
    if (min <= tol) return Math.max(0, min);
  }
  for (const x of A.axes) for (const y of B.axes) {
    const c = cross(x, y), l = len(c);
    if (!(l > 1e-3)) continue;
    const f = 1 / l, o = overlapAlong(A.pts, B.pts, c[0] * f, c[1] * f, c[2] * f);
    if (o < min) min = o;
    if (min <= tol) return Math.max(0, min);
  }
  return min;
}
