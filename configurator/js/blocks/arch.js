// Block: ladder arch (polytunnel). Two bent laths – an outer and an inner one – with cleats between them. The laths bend
// cold over a form; the cleats keep them apart, so the arch is as stiff as a beam with two flanges. That makes an arch
// much longer than a board from the shop.
//  - shape 'round': half a circle (radius R, centre at height zc); shape 'gothic': two arcs (radius R + e, centre e past
//    the middle) that meet in the ridge, cut plumb in the ridge plane; ridge height ± 1.2·R. Both have straight feet from
//    z = 0 to zc with a full cleat between the laths in the foot (bolts through the sole plate);
//  - laths t × 45 (t ≈ r/120: bend without breaking), ripped from 45 × 95 (`size`); butt joints per lath in the middle of a
//    cleat, staggered between the inner and outer lath; a gothic arch is one piece per half;
//  - cleats 45 × hk (hk = distance between the laths) with their own length per segment (`cleatL[s]`, 0 = no cleat): short
//    where the shear force is small, nearly continuous where it is large (at the feet and the support posts);
//  - a bent lath is one piece in the parts list (the first shape has the developed length, the rest `continuationFrom`).
// The arch lies in the plane x0 … x0 + 45 (n = [1, 0, 0]). Depth d is measured from the outside (0 = outer face, h = inner
// face). Segments of ± 5°; the faces of laths and cleats lie on the chords of those segments.
import { norm } from '../core/geo.js';
import { parseSize } from '../core/catalogue.js';
import { MAXL, kskr } from './beam.js';

/** Lath thickness for an inner radius (≈ r/120, whole mm, 12 … 22) and the number of strips from the board width. */
export function lathThickness(r, size = '45x95', saw = 3) {
  const t = Math.max(12, Math.min(22, Math.floor(r / 120)));
  const { w } = parseSize(size);
  return { t, strips: Math.floor((w + saw) / (t + saw)) };
}

/** Ridge height of a gothic arch as a multiple of half the width (outside). */
export const GOTHIC_RIDGE = 1.2;

/**
 * Geometry of an arch (without parts). R = half the outside width (foot at ym ± R), h = total thickness. Gives per
 * segment the edges (chords) at every depth, the inner and outer face as a function of y, the centre line for the
 * force calculation and a few sizes.
 */
export function archShape({ ym, zc, R, h, shape = 'round' }) {
  const gothic = shape === 'gothic';
  const e = gothic ? ((GOTHIC_RIDGE * R) ** 2 - R * R) / (2 * R) : 0, Ro = R + e;   // radius of one arc (outside)
  const phiN = gothic ? Math.acos(e / Ro) : Math.PI / 2;                          // angle of the ridge (outside)
  const nH = gothic ? Math.max(8, Math.round(phiN / ((5 * Math.PI) / 180))) : null;
  const nS = gothic ? 2 * nH : 37, dphi = gothic ? phiN / nH : Math.PI / nS;
  const ridgeS = gothic ? nH : null;                       // first segment of the right half
  // segment s: centre cy and the angles a(r), c(r) (at radius r; in the ridge up to the ridge plane y = ym)
  const seg = (s) => {
    if (!gothic) return { cy: ym, a: () => s * dphi, c: () => (s + 1) * dphi };
    if (s < nH) return { cy: ym + e, a: () => s * dphi, c: (r) => (s === nH - 1 ? Math.acos(e / r) : (s + 1) * dphi) };
    const m = nS - 1 - s;
    return { cy: ym - e, a: (r) => (s === nH ? Math.PI - Math.acos(e / r) : Math.PI - (m + 1) * dphi), c: () => Math.PI - m * dphi };
  };
  const yz = (cy, r, phi) => [cy - r * Math.cos(phi), zc + r * Math.sin(phi)];
  /** The two corners [A, C] of segment s at depth d (as [x, y, z]). */
  const edge = (x, s, d) => { const g = seg(s), r = Ro - d; return [g.a(r), g.c(r)].map((phi) => [x, ...yz(g.cy, r, phi)]); };
  /** Point on the chord of segment s at depth d: middle + u along the chord. */
  const atChord = (x, s, d, u = 0) => {
    const [A, C] = edge(x, s, d), L = Math.hypot(C[1] - A[1], C[2] - A[2]);
    return [x, (A[1] + C[1]) / 2 + (u * (C[1] - A[1])) / L, (A[2] + C[2]) / 2 + (u * (C[2] - A[2])) / L];
  };
  /** Chord length of segment s at depth d. */
  const chord = (s, d) => { const [A, C] = edge(0, s, d); return Math.hypot(C[1] - A[1], C[2] - A[2]); };
  /** Face of segment s at depth d: middle p, tangent tan (left to right), normals to the inside and outside. */
  const facet = (s, x, d) => {
    const [A, C] = edge(x, s, d), L = Math.hypot(C[1] - A[1], C[2] - A[2]);
    const tan = [0, (C[1] - A[1]) / L, (C[2] - A[2]) / L], nIn = [0, tan[2], -tan[1]];
    return { p: [x, (A[1] + C[1]) / 2, (A[2] + C[2]) / 2], tan, nIn, nOut: nIn.map((v) => -v), L };
  };
  const insideFacet = (s, x) => facet(s, x, h);
  const outsideFacet = (s, x) => facet(s, x, 0);
  /** Angle of the outward normal of segment s (0 = left, π/2 = up, π = right). */
  const normalVecCorner = (s) => { const f = facet(s, 0, h / 2); return Math.atan2(f.nOut[2], -f.nOut[1]); };
  // inner face as a polygon (corners from left to right)
  const insidePoints = [];
  for (let s = 0; s < nS; s++) { const [A, C] = edge(0, s, h); if (s === 0) insidePoints.push([A[1], A[2]]); insidePoints.push([C[1], C[2]]); }
  const between = (pts, y) => {
    if (y <= pts[0][0] || y >= pts[pts.length - 1][0]) return zc;
    for (let i = 1; i < pts.length; i++) if (y <= pts[i][0]) { const [y0, z0] = pts[i - 1], [y1, z1] = pts[i]; return z0 + ((y - y0) * (z1 - z0)) / (y1 - y0 || 1); }
    return zc;
  };
  /** z of the inner face at y (faceted; outside the arch: the foot). */
  const zInside = (y) => between(insidePoints, y);
  /** z of the outer face at y (the true circle). */
  const zOutside = (y) => {
    if (Math.abs(y - ym) >= R) return zc;
    const cy = !gothic ? ym : y < ym ? ym + e : ym - e;
    return zc + Math.sqrt(Math.max(0, Ro * Ro - (y - cy) ** 2));
  };
  /** Point on the inner face at segment position f (0 … nS; 2.5 = middle of segment 2). */
  const atInside = (x, f) => {
    const s = Math.min(nS - 1, Math.max(0, Math.floor(f))), [A, C] = edge(x, s, h), q = Math.min(1, Math.max(0, f - s));
    return A.map((v, i) => v + q * (C[i] - v));
  };
  /** Developed length of the arch (without the feet) at depth d. */
  const length = (d) => Array.from({ length: nS }, (_, s) => chord(s, d)).reduce((a, c) => a + c, 0);
  const top = gothic ? zc + Math.sqrt(Ro * Ro - e * e) : zc + R;          // highest point outside
  /**
   * Centre line for the force calculation: N elements from foot to foot (hinges at height zc). Per element x (horizontal
   * from the middle), y (above the hinges), ds, psi (angle of the outward normal), s (segment).
   */
  const centreLine = (N = 180) => {
    /** @type {any} */
    const els = [];
    const rm = Ro - h / 2;
    const parts = gothic ? [[0, Math.acos(e / rm), ym + e, 0], [Math.PI - Math.acos(e / rm), Math.PI, ym - e, nH]] : [[0, Math.PI, ym, 0]];
    for (const [a0, a1, cy, s0] of parts) {
      const n = Math.round((N * (a1 - a0)) / (gothic ? 2 * (a1 - a0) : Math.PI)), d = (a1 - a0) / n;
      for (let i = 0; i < n; i++) {
        const phi = a0 + (i + 0.5) * d, [y, z] = yz(cy, rm, phi);
        const s = !gothic ? Math.min(nS - 1, Math.floor(phi / dphi)) : s0 === 0 ? Math.min(nH - 1, Math.floor(phi / dphi)) : Math.max(nH, nS - 1 - Math.floor((Math.PI - phi) / dphi));
        els.push({ x: y - ym, y: z - zc, ds: rm * d, psi: phi, t: [Math.sin(phi), Math.cos(phi)], s });
      }
    }
    els.xA = -(R - h / 2); els.xB = R - h / 2;
    els.ridge = gothic ? { x: 0, y: Math.sqrt(rm * rm - e * e) } : null;
    return els;
  };
  return { shape, gothic, e, Ro, nS, nH, ridgeS, dphi, R, h, rIn: Ro - h, ym, zc, top, seg, edge, atChord, chord, facet, insideFacet, outsideFacet, normalVecCorner, insidePoints, zInside, zOutside, atInside, length, centreLine };
}

/**
 * Screw through a lath and a thin cleat (hk < 30) into the other lath: the shortest outdoor screw that goes ≥ 8 mm into
 * that lath and stays ≥ 5 mm below the surface. null when none fits (then this cleat is not possible).
 */
export function lathScrew(t, hk) {
  const through = t + hk;
  return [...[42, 55, 75].map((L) => ({ type: 'deckScrew', L })), ...[50, 60, 70, 80].map((L) => ({ type: 'structuralScrew5', L }))]
    .filter(({ L }) => L >= through + 8 && L <= 2 * t + hk - 5).sort((a, c) => a.L - c.L)[0] ?? null;
}

/** Largest gap (mm) between a straight cleat and the bent lath that still closes (the screws pull the lath tight). */
export const CLEAT_ARROW = 1;
/**
 * Longest cleat in segment s: within the chord (minus 10) and so short that the straight cleat follows the bend: the gap
 * l²/8r at the inner lath (smallest radius) ≤ CLEAT_ARROW; any longer and the lath is hollow or gets pulled flat.
 */
export const cleatMax = (V, s, t, hk) => Math.floor(Math.min(V.chord(s, t) - 10, V.chord(s, t + hk) - 10, Math.floor(Math.sqrt(8 * (V.rIn + t) * CLEAT_ARROW) / 10) * 10));

/**
 * Place of a cleat (length l) in segment s along the chord: in the middle; in a ridge segment (gothic) against the ridge
 * plane, so the ridge plate can be bolted to it.
 */
export function cleatU(V, s, t, hk, l) {
  if (!V.gothic || (s !== V.ridgeS - 1 && s !== V.ridgeS)) return 0;
  const k = Math.min(V.chord(s, t), V.chord(s, t + hk)), slide = (k - l) / 2 - 3;
  return s === V.ridgeS - 1 ? slide : -slide;
}

/**
 * Ladder arch as parts. o: { x0, ym, zc, R, shape, t (lath thickness), hk (distance between the laths), size ('45x95'),
 * strips, cleatSize ('45x95' …: 45 along x, hk radial; hk = t: a piece of lath), cleatL (length per segment, 0 = none),
 * layers (1, or 2: every lath from two glued layers of t/2 – stronger, the bending radius still counts per layer) }.
 * Returns the shape with h, the joints per lath, the pieces and the developed length of the outer lath (Lt).
 */
export function arch(b, { x0, ym, zc, R, shape = 'round', t, hk, size = '45x95', strips = 1, cleatSize, cleatL, layers = 1 }) {
  const h = 2 * t + hk, bx = parseSize(size).t, tl = t / layers;
  const V = archShape({ ym, zc, R, h, shape });
  const { nS: n, edge } = V;
  const xm = x0 + bx / 2;
  const cleats = cleatL.map((l, s) => (l > 0 ? s : null)).filter((s) => s !== null);
  const cleatWood = hk === t ? { section: size, rip: t, ripCuts: 1 } : { section: cleatSize };
  // ---- joints: in the middle of a cleat, the outer lath just before and the inner lath just after the target; the ridge is always an end ----
  const runs = V.gothic ? [[0, V.ridgeS], [V.ridgeS, n]] : [[0, n]];
  const seamChoice = (d, translate) => {
    const choose = [];
    for (const [s0, s1] of runs) {
      const cum = []; let acc = s0 === 0 ? zc : 0;
      for (let s = s0; s < s1; s++) { cum[s] = acc + V.chord(s, d) / 2; acc += V.chord(s, d); }
      const Lr = acc + (s1 === n ? zc : 0), candidate = cleats.filter((s) => s > s0 && s < s1 - 1);
      let ok = false;
      for (let m = Math.max(1, Math.ceil(Lr / MAXL)); m <= 5 && !ok; m++) {
        if (m === 1) { ok = true; break; }
        const thisOne = [];
        for (let j = 1; j < m; j++) {
          const target = (j * Lr) / m, sorted = [...candidate].sort((a, c) => Math.abs(cum[a] - target) - Math.abs(cum[c] - target));
          const idx = candidate.indexOf(sorted[0]) + translate;
          thisOne.push(candidate[Math.max(0, Math.min(candidate.length - 1, idx))]);
        }
        const limit = [0, ...thisOne.map((s) => cum[s]), Lr];
        if (limit.every((g, i) => i === 0 || (g - limit[i - 1] <= MAXL && g - limit[i - 1] >= 600))) { choose.push(...thisOne); ok = true; }
      }
      if (!ok) throw new Error('Arch: no division of the laths into buyable lengths found');
    }
    return choose;
  };
  // per lath one layer, or two glued layers with staggered joints (each on a different cleat)
  const laths = [0, 1].flatMap((k) => Array.from({ length: layers }, (_, j) => ({
    name: k === 0 ? 'Arch outer lath' : 'Arch inner lath', lath: k, layer: j,
    d0: (k === 0 ? 0 : t + hk) + j * tl, d1: (k === 0 ? 0 : t + hk) + (j + 1) * tl, translate: (k === 0 ? -1 : 1) * (1 + 2 * j), pieces: 0,
  })));
  const seams = [[], []];
  for (const lath of laths) {
    const dm = (lath.d0 + lath.d1) / 2, seam = seamChoice(dm, lath.translate);
    seams[lath.lath].push(...seam);
    // shapes: left foot, segments (a joint segment in two halves), right foot; a shape with `break` starts a new piece
    const shapes = [{ poly: [[x0, ym - R + lath.d0, 0], [x0, ym - R + lath.d1, 0], [x0, ym - R + lath.d1, zc], [x0, ym - R + lath.d0, zc]], as: [0, 0, 1], L: zc }];
    for (let s = 0; s < n; s++) {
      const [A1, C1] = edge(x0, s, lath.d0), [A2, C2] = edge(x0, s, lath.d1), L = V.chord(s, dm), as = norm([0, C1[1] - A1[1], C1[2] - A1[2]]);
      if (seam.includes(s)) {
        const M1 = A1.map((v, i) => (v + C1[i]) / 2), M2 = A2.map((v, i) => (v + C2[i]) / 2);
        shapes.push({ poly: [A1, A2, M2, M1], as, L: L / 2 });
        shapes.push({ poly: [M1, M2, C2, C1], as, L: L / 2, breakUp: true });
      } else shapes.push({ poly: [A1, A2, C2, C1], as, L, breakUp: s === V.ridgeS });
    }
    shapes.push({ poly: [[x0, ym + R - lath.d0, zc], [x0, ym + R - lath.d1, zc], [x0, ym + R - lath.d1, 0], [x0, ym + R - lath.d0, 0]], as: [0, 0, -1], L: zc });
    const pieces = [[]];
    for (const v of shapes) { if (v.breakUp) pieces.push([]); pieces[pieces.length - 1].push(v); }
    for (const part of pieces) {
      const L = Math.round(part.reduce((s2, v) => s2 + v.L, 0));
      let head = null;
      for (const v of part) {
        const d = b.part({ name: lath.name, role: 'arch', section: size, poly: v.poly, n: [1, 0, 0], as: v.as, length: head ? v.L : L, rip: tl, ripCuts: 1, ...(layers > 1 ? { glued: true } : {}), remark: head ? undefined : `lath ${tl} × ${bx} (${strips} per ${size.replace('x', ' × ')} ripped), bent cold over the jig${layers > 1 ? `; layer ${lath.layer + 1} of ${layers}, glued on the jig (joints staggered)` : ''}${V.gothic ? '; cut square at the ridge' : ''}` });
        if (head) d.continuationFrom = head; else { head = d; d.bent = true; d.strips = strips; }
      }
    }
    lath.pieces = pieces.length;
  }
  // ---- cleats between the laths (chords of the segment), and a full cleat in each foot ----
  // under a joint a long cleat (both lath ends ± 75 mm on it)
  const lkS = (s) => (seams.some((nd) => nd.includes(s)) ? Math.max(cleatL[s], Math.min(150, cleatMax(V, s, t, hk))) : cleatL[s]);
  for (const s of cleats) {
    const l = lkS(s), u = cleatU(V, s, t, hk, l), f = V.facet(s, x0, t);
    b.part({ name: 'Arch block', role: 'arch', ...cleatWood, poly: [V.atChord(x0, s, t + hk, u - l / 2), V.atChord(x0, s, t + hk, u + l / 2), V.atChord(x0, s, t, u + l / 2), V.atChord(x0, s, t, u - l / 2)], n: [1, 0, 0], as: f.tan, length: l, remark: hk === t ? 'piece of lath between outer and inner lath, grain along the arch' : 'between outer and inner lath, grain along the arch' });
  }
  for (const side of [-1, 1]) {
    const ya = ym + side * (R - t), yb = ym + side * (R - t - hk);
    b.part({ name: 'Arch foot block', ...cleatWood, poly: [[x0, ya, 0], [x0, yb, 0], [x0, yb, zc], [x0, ya, zc]], n: [1, 0, 0], as: [0, 0, 1], length: zc, remark: 'solid block between the laths in the foot (bolts through the sill)' });
  }
  // ---- screws: both laths into every cleat (2 per lath, 4 where a joint falls on the cleat) ----
  // thin cleat (< 30): the screw goes through lath and cleat into the other lath (point 5 mm below the surface)
  const thin = hk < 30, through = thin ? t + hk : t, receive = thin ? t : hk;
  let insertion = thin ? t - 5 : Math.min(45, hk - 10), type = kskr(through + insertion);
  if (thin) { const k = lathScrew(t, hk); if (k) { type = k.type; insertion = k.L - through; } }
  for (const s of cleats) {
    const l = lkS(s), u0 = cleatU(V, s, t, hk, l);
    for (const [lath, d, outside] of [[0, 0, true], [1, h, false]]) {   // outer lath from outside, inner lath from inside
      const us = seams[lath].includes(s) ? [-l / 2 + 20, -l / 2 + 50, l / 2 - 50, l / 2 - 20] : [-l / 4, l / 4];
      const f = V.facet(s, xm, d), dir = outside ? f.nIn : f.nOut;
      for (const u of us) b.screw({ pos: V.atChord(xm, s, d, u0 + u), dir, through, receive, insertion, type, label: lath === 0 ? 'outer lath–small block' : 'inner lath–small block' });
    }
  }
  for (const side of [-1, 1]) for (const [d, direction] of [[0, -side], [h, side]]) for (const z of [zc * 0.5, zc * 0.86]) {          // between and above the bolts of the sill
    b.screw({ pos: [xm, ym + side * (R - d), z], dir: [0, direction, 0], through, receive, insertion, type, label: 'slat–foot block' });
  }
  const Lt = 2 * zc + V.length(t / 2);
  return { ...V, t, hk, layers, seams, cleats, cleatL: cleats.map(lkS), pieces: laths.map((l) => l.pieces), Lt, xm };
}

/**
 * Forces in an arch (force method, constant EI) along the centre line. loaded(e) gives [vertical down, horizontal in +x]
 * in N per mm of arch. Two-hinged arch (round) or three-hinged arch (gothic: hinge in the ridge). Redundants: thrust H,
 * with tensionY a cross lath between the two arch points at that height (T ≥ 0: it does not work in compression), with
 * supportX posts under the arch at that x (P ≥ 0: a post in tension comes loose). Gives per element M (Nmm) and shear
 * force V (N), H, T, P, reactions and the largest vertical displacement (mm) for bending stiffness EI.
 */
export function archAnalysis(strokeLine, loaded, { EI = Infinity, tensionY = null, supportX = [] } = {}) {
  const els = strokeLine.map((e) => { const [fv, fh] = loaded(e); return { ...e, Fv: fv * e.ds, Fh: fh * e.ds }; });
  const xA = strokeLine.xA, xB = strokeLine.xB, Lx = xB - xA, ridge = strokeLine.ridge;
  const SFv = els.reduce((s, e) => s + e.Fv, 0), SFh = els.reduce((s, e) => s + e.Fh, 0);
  let VB = els.reduce((s, e) => s + e.Fv * (e.x - xA) + e.Fh * e.y, 0) / Lx, VA = SFv - VB;
  const HA = -SFh;
  // moment in the simply supported base system at a point (x, y)
  const m0At = (x, y) => { let m = VA * (x - xA) - HA * y; for (const e of els) if (e.x < x - 1e-9) m += -e.Fv * (x - e.x) + e.Fh * (e.y - y); return m; };
  const m0 = els.map((e) => m0At(e.x, e.y));
  const unit = [{ f: (x, y) => -y, kind: 'H' }];
  if (tensionY) unit.push({ f: (x, y) => -Math.max(0, y - tensionY), kind: 'T' });
  for (const xp of supportX) unit.push({ f: (x) => -(x <= xp ? (x - xA) * (xB - xp) : (xB - x) * (xp - xA)) / Lx, kind: 'P', xp });
  for (const u of unit) u.m = els.map((e) => u.f(e.x, e.y));
  const dot = (a, c) => els.reduce((s, e, i) => s + a[i] * c[i] * e.ds, 0);
  let active = unit.map(() => true), X = unit.map(() => 0), theta = 0;
  for (let rounded = 0; rounded < unit.length + 1; rounded++) {
    const idx = unit.map((_, i) => i).filter((i) => active[i]), n = idx.length + (ridge ? 1 : 0);
    // equations: displacement in the direction of every redundant = 0 (with the rotation θ in the ridge hinge), and with a
    // ridge hinge: moment in the ridge = 0
    const A = idx.map((i) => [...idx.map((j) => dot(unit[i].m, unit[j].m)), ...(ridge ? [unit[i].f(ridge.x, ridge.y)] : []), -dot(m0, unit[i].m)]);
    if (ridge) A.push([...idx.map((j) => unit[j].f(ridge.x, ridge.y)), 0, -m0At(ridge.x, ridge.y)]);
    for (let c = 0; c < n; c++) {                          // Gauss with pivoting
      let pv = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[pv][c])) pv = r;
      [A[c], A[pv]] = [A[pv], A[c]];
      for (let r = 0; r < n; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let q = c; q <= n; q++) A[r][q] -= f * A[c][q]; }
    }
    X = unit.map(() => 0); idx.forEach((i, r) => { X[i] = A[r][n] / A[r][r]; });
    theta = ridge ? A[n - 1][n] / A[n - 1][n - 1] : 0;      // θ·EI
    const error = idx.filter((i) => unit[i].kind !== 'H' && X[i] < 0).sort((a, c) => X[a] - X[c])[0];
    if (error === undefined) break;
    active[error] = false;
  }
  const H = X[0], T = unit.reduce((s, u, i) => s + (u.kind === 'T' ? X[i] : 0), 0);
  const P = unit.map((u, i) => (u.kind === 'P' ? X[i] : null)).filter((v) => v !== null);
  unit.forEach((u, i) => { if (u.kind === 'P') { VA -= (X[i] * (xB - u.xp)) / Lx; VB -= (X[i] * (u.xp - xA)) / Lx; } });
  const M = els.map((e, i) => m0[i] + unit.reduce((s, u, k2) => s + X[k2] * u.m[i], 0));
  const V = M.map((m, i) => (i ? Math.abs(m - M[i - 1]) / els[i].ds : Math.abs(M[1] - m) / els[1].ds));
  // displacement: integrate rotation and displacement along the centre line (κ = M/EI), start angle such that the right
  // foot does not sink; with a ridge hinge the jump θ in the ridge
  let dMax = 0;
  if (Number.isFinite(EI)) {
    const loop = (th0) => {
      let th = th0, dy = 0, out = [];
      for (const [i, e] of els.entries()) {
        if (ridge && i > 0 && els[i - 1].x < 0 && e.x >= 0) th += theta / EI;
        th += (M[i] / EI) * e.ds;
        dy += th * e.t[0] * e.ds;                        // vertical displacement: θ × horizontal component of the tangent
        out.push(dy);
      }
      return out;
    };
    const a = loop(0), c = loop(1e-3), k = -a[a.length - 1] / ((c[c.length - 1] - a[a.length - 1]) / 1e-3);
    const d = loop(k);
    dMax = Math.max(...d.map(Math.abs));
  }
  return { M, V, Mmax: Math.max(...M.map(Math.abs)), Vmax: Math.max(...V), H, T, P, VA, VB, Rmax: Math.max(Math.abs(VA), Math.abs(VB)), deflection: dMax, ridgeM: ridge ? m0At(ridge.x, ridge.y) + unit.reduce((s, u, k2) => s + X[k2] * u.f(ridge.x, ridge.y), 0) : null };
}
