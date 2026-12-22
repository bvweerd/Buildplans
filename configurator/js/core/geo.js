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
  return d.surfaces.every((v) => dot(sub(p, v.c), v.n) <= tol);
}

/**
 * Spatial index of parts (grid of `cell` mm): `candidates(p, tol)` gives the parts that can contain p according to
 * `inside(d, p, tol)`, in the order of `parts`; `find`/`some` on it gives the same result as over all parts, only faster.
 * With a tol that needs a larger margin than MARGIN: all parts.
 * @param {Part[]} parts @param {number} [cell]
 */
export function spaceIndex(parts, cell = 300) {
  const MARGIN = 60;                                   // covers inside() up to tol 1 (margin tol·50 + 1)
  /** @type {Map<string, number[]>} */
  const cells = new Map();
  parts.forEach((d, i) => {
    let bb = BB.get(d);
    if (!bb) { bb = bounds(d); BB.set(d, bb); }
    const lo = bb.map(([a]) => Math.floor((a - MARGIN) / cell)), hi = bb.map(([, c]) => Math.floor((c + MARGIN) / cell));
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) {
      const k = `${x},${y},${z}`;
      const l = cells.get(k);
      if (l) l.push(i); else cells.set(k, [i]);
    }
  });
  const empty = /** @type {Part[]} */ ([]);
  /** @param {Vec3} p @param {number} [tol] @returns {Part[]} */
  const candidates = (p, tol = 0.6) => {
    if (tol > 0 && tol * 50 + 1 > MARGIN) return parts;
    const l = cells.get(`${Math.floor(p[0] / cell)},${Math.floor(p[1] / cell)},${Math.floor(p[2] / cell)}`);
    return l ? l.map((i) => parts[i]) : empty;
  };
  return {
    candidates,
    /** First part (in order) that contains p, except `not`. @param {Vec3} p @param {number} [tol] @param {Part | null} [not] */
    at: (p, tol = 0.6, not = null) => candidates(p, tol).find((d) => d !== not && inside(d, p, tol)),
    /** Is p in one of the parts? @param {Vec3} p @param {number} [tol] */
    somewhere: (p, tol = 0.6) => candidates(p, tol).some((d) => inside(d, p, tol)),
  };
}

/** Like `inside`, but strictly smaller (used by the drawings to find what is visible). */
export function insideStrict(d, p, tol) {
  return d.surfaces.every((v) => dot(sub(p, v.c), v.n) < tol);
}

/** Bounds of one part parallel to the axes: [[xmin, xmax], [ymin, ymax], [zmin, zmax]]. @param {Part} d */
export function bounds(d) {
  const pts = [...d.lower, ...d.upper];
  return [0, 1, 2].map((i) => [Math.min(...pts.map((p) => p[i])), Math.max(...pts.map((p) => p[i]))]);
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

/** Volume of timber in a part in mm³ (profile × thickness). @param {Part} d */
export const volume = (d) => polygonArea(d.profile) * d.t;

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

/** Deepest overlap of two convex parts along the separating axes (0 = touching or apart; ≤ tol counts as touching). */
export function protrusion(a, b, tol = 0.6) {
  const pa = [...a.lower, ...a.upper], pb = [...b.lower, ...b.upper];
  const candidate = [...a.surfaces.map((v) => v.n), ...b.surfaces.map((v) => v.n)];
  const ea = edgeAxes(a), eb = edgeAxes(b);
  for (const x of ea) for (const y of eb) { const c = cross(x, y); if (len(c) > 1e-3) candidate.push(norm(c)); }
  let min = Infinity;
  for (const ax of candidate) {
    const A = pa.map((p) => dot(p, ax)), B = pb.map((p) => dot(p, ax));
    const o = Math.min(Math.max(...A), Math.max(...B)) - Math.max(Math.min(...A), Math.min(...B));
    if (o < min) min = o;
    if (min <= tol) return Math.max(0, min);
  }
  return min;
}
