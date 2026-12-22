// Aanzichten en zichtbaarheid, gedeeld door de werktekeningen en de handleiding:
//  - VIEWS (voor, zij, boven, iso) en de projectie op het papier;
//  - tekenVolgorde: schildersalgoritme met scheidingsvlakken;
//  - verborgen: ligt er hout tussen een punt (schroefkop, lijmnaad) en de kijker (ray-marching langs de kijkrichting).
//
// Wat per onderdeel en per aanzicht vastligt, wordt één keer berekend en onthouden: de projectie en omhulling per
// deel, de onderlinge volgorde per paar delen, en per punt en deel of het deel de zichtlijn blokkeert. Tekening en
// handleiding vragen dat voor verschillende deelverzamelingen (hele model, samenstelling, stap) en delen het zo.
// De caches zijn WeakMaps op de (onveranderlijke) onderdelen en punten: ze verdwijnen met het model en veranderen
// de uitvoer niet – het resultaat is bit voor bit hetzelfde als zonder cache.
import { dot, sub, add, mul, norm, insideStrict } from '../core/geo.js';

export const VIEWS = {
  front: { d: [0, 1, 0], r: [1, 0, 0], u: [0, 0, 1], title: 'FRONT VIEW' },
  side: { d: [1, 0, 0], r: [0, -1, 0], u: [0, 0, 1], title: 'SIDE VIEW (LEFT)' },
  upper: { d: [0, 0, -1], r: [1, 0, 0], u: [0, 1, 0], title: 'TOP VIEW' },
  iso: { d: norm([-1, 1, -1]), r: norm([1, 1, 0]), u: norm([-1, 1, 2]), title: 'ISOMETRIC' },
};

/** Projectie op het papiervlak van aanzicht V: [rechts, omhoog]. */
export const proj = (p, V) => [dot(p, V.r), dot(p, V.u)];

/** Cache per sleutelobject, per aanzicht: WeakMap(obj) → Map(V) → waarde. */
function perElevation() {
  const wm = new WeakMap();
  return {
    get: (obj, V) => wm.get(obj)?.get(V),
    set: (obj, V, w) => { let m = wm.get(obj); if (!m) wm.set(obj, (m = new Map())); m.set(V, w); return w; },
  };
}

// ---------- tekenvolgorde (schildersalgoritme met scheidingsvlakken) ----------
// Voor twee convexe, niet-overlappende delen bestaat er een vlak (een zijvlak
// van een van beide) dat ze scheidt. Het deel aan de kant van de kijker wordt
// later getekend. Daarna topologisch sorteren; bij een cyclus valt het terug op diepte.
function enclosure(pts) { // convexe omhulling 2D (monotone chain)
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const kr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], hi = [];
  for (const q of p) { while (lo.length >= 2 && kr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (const q of p.slice().reverse()) { while (hi.length >= 2 && kr(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop(); hi.push(q); }
  return lo.slice(0, -1).concat(hi.slice(0, -1));
}

function overlap2D(A, B, eps = 0.5) { // scheidende-as-test; geeft overlapdiepte (0 = los)
  let min = Infinity;
  for (const P of [A, B]) for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length];
    const n = [a[1] - b[1], b[0] - a[0]]; const l = Math.hypot(...n) || 1;
    const pa = A.map((q) => (q[0] * n[0] + q[1] * n[1]) / l), pb = B.map((q) => (q[0] * n[0] + q[1] * n[1]) / l);
    const o = Math.min(Math.max(...pa), Math.max(...pb)) - Math.max(Math.min(...pa), Math.min(...pb));
    if (o <= eps) return 0;
    min = Math.min(min, o);
  }
  return min;
}

const infoCache = perElevation();
/** Projectie, omhulling en diepte van één deel in aanzicht V. */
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

/** 1: B ligt vóór A (B later tekenen), -1: andersom, 0: onbekend. */
function front(A, B, V) {
  for (const [P, Q, sg] of [[A, B, 1], [B, A, -1]]) {
    const qPts = info(Q, V).pts;
    for (const fv of P.surfaces) {
      if (qPts.every((p) => dot(sub(p, fv.c), fv.n) >= -0.5)) {
        const viewerRefOutside = dot(fv.n, V.d) < 0;
        return (viewerRefOutside ? 1 : -1) * sg;
      }
    }
  }
  return 0;
}

const pairCache = perElevation();
/** Overlap op het papier en volgorde van het geordende paar (A, B); null als de omhullende rechthoeken los liggen. */
function pair(A, B, V) {
  let m = pairCache.get(A, V);
  if (!m) m = pairCache.set(A, V, new WeakMap());
  if (m.has(B)) return m.get(B);
  const a = info(A, V), b = info(B, V);
  let out = null;
  if (!(a.a1 <= b.a0 + 1e-6 || b.a1 <= a.a0 + 1e-6 || a.b1 <= b.b0 + 1e-6 || b.b1 <= a.b0 + 1e-6)) {
    const w = overlap2D(a.hull, b.hull);
    out = w ? { w, r: front(A, B, V) } : null;
  }
  m.set(B, out);
  return out;
}

/** Statistiek: hoe vaak de volgorde een kring had die op overlap werd gebroken (alleen ter informatie). */
export const statistics = { cycles: 0 };

/** Tekenvolgorde (achter → voor) van `delen` in aanzicht V. */
export function drawOrder(parts, V) {
  const n = parts.length;
  const inf = parts.map((d) => info(d, V));
  const na = Array.from({ length: n }, () => []);
  const inDegrees = new Array(n).fill(0);
  const weight = Array.from({ length: n }, () => []); // inkomende eisen met overlapdiepte
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const p = pair(parts[i], parts[j], V);
    if (!p) continue;
    const { w, r } = p;
    if (r > 0) { na[i].push(j); inDegrees[j]++; weight[j].push([i, w]); } else if (r < 0) { na[j].push(i); inDegrees[i]++; weight[i].push([j, w]); }
  }
  const done = new Array(n).fill(false), follow = [];
  for (let k = 0; k < n; k++) {
    let choose = -1;
    for (let i = 0; i < n; i++) if (!done[i] && inDegrees[i] === 0 && (choose < 0 || inf[i].depth > inf[choose].depth)) choose = i;
    if (choose < 0) { // kring: breek de zwakste eisen (kleinste zichtbare overlap)
      statistics.cycles++;
      let best = Infinity;
      for (let i = 0; i < n; i++) if (!done[i]) {
        const g = weight[i].filter(([k]) => !done[k]).reduce((t, [, w]) => t + w, 0);
        if (g < best - 1e-9 || (Math.abs(g - best) < 1e-9 && inf[i].depth > inf[choose].depth)) { best = g; choose = i; }
      }
    }
    done[choose] = true; follow.push(parts[choose]);
    for (const j of na[choose]) inDegrees[j]--;
  }
  return follow;
}

// ---------- zichtbaarheid (ray-marching) ----------
// Een punt is verborgen als een monsterpunt op de zichtlijn naar de kijker (p − k·V.d, k = start, start + stap, …
// < 1500 mm) strikt in een deel ligt. Per (punt, aanzicht, monstering) en per deel wordt dat één keer bepaald.
// Snel en toch exact: per zijvlak is "monsterpunt binnen" lineair in k; dat geeft een k-interval waarbuiten geen
// monster kan liggen (met ruime marge voor afronding). Alleen de monsters binnen dat interval worden echt getoetst,
// met precies dezelfde berekening als voorheen.
const TOL = -0.5, MARGIN = 1e-3, RANGE = 1500;

const blockCache = perElevation();
/** Blokkeert deel d de zichtlijn vanaf `pos` (sleutel: het object `item`) in aanzicht V? */
function blocks(item, pos, V, start, step, d) {
  const key = `${start}/${step}`;
  let per = blockCache.get(item, V);
  if (!per) per = blockCache.set(item, V, new Map());
  let m = per.get(key);
  if (!m) per.set(key, (m = new WeakMap()));
  if (m.has(d)) return m.get(d);
  // k-interval waarin het punt binnen alle zijvlakken kan liggen: a + b·k < TOL (+ marge)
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
 * Ligt er een deel uit `delen` (dat door `filter` komt) tussen `pos` en de kijker? `item` is het object waar het
 * punt bij hoort (bevestiging, lijmnaad) en dient als cachesleutel.
 * @param {object} item @param {number[]} pos @param {any} V @param {any[]} parts
 * @param {{ start: number, step: number, filter?: (d: any) => boolean }} monstering
 */
export function hidden(item, pos, V, parts, { start, step, filter }) {
  return parts.some((d) => (!filter || filter(d)) && blocks(item, pos, V, start, step, d));
}
