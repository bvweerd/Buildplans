// Geometrie zonder afhankelijkheden: vectoren, punt-in-onderdeel, omhullende, oppervlakken en knippen.
// Onderste laag van de architectuur (docs/architectuur.md): dit bestand importeert niets.
//
// Wereldassen: X = lengte meubel, Y = diepte, Z = omhoog. Eenheid mm.

/** @typedef {import('../typen').Vec3} Vec3 */
/** @typedef {import('../typen').Vec2} Vec2 */
/** @typedef {import('../typen').Deel} Deel */

// ---------- vectoren ----------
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
/** Zwaartepunt van een puntenwolk. @param {Vec3[]} pts @returns {Vec3} */
export const gem = (pts) => mul(pts.reduce(add, [0, 0, 0]), 1 / pts.length);
/** Graden → radialen. @param {number} g */
export const rad = (g) => (g * Math.PI) / 180;
/** Radialen → graden. @param {number} r */
export const deg = (r) => (r * 180) / Math.PI;

// ---------- punt en onderdeel ----------
/**
 * Ligt p in onderdeel d? Per zijvlak de afstand van p tot dat vlak (positief = buiten) ≤ tol.
 * tol > 0 telt ook punten net buiten het oppervlak mee, tol < 0 eist dat p echt in het hout ligt.
 * @param {Deel} d @param {Vec3} p @param {number} [tol]
 */
/** Omhullende per onderdeel (cache voor binnen; onderdelen veranderen na het maken niet van vorm). */
const BB = new WeakMap();
export function binnen(d, p, tol = 0.6) {
  // snelle afwijzing buiten de omhullende (ruime marge bij tol > 0: bij een scherpe hoek ligt het vergrote lichaam
  // verder buiten de omhullende dan tol)
  let bb = BB.get(d);
  if (!bb) { bb = omhullende(d); BB.set(d, bb); }
  const m = tol > 0 ? tol * 50 + 1 : tol;
  for (let i = 0; i < 3; i++) if (p[i] < bb[i][0] - m || p[i] > bb[i][1] + m) return false;
  return d.vlakken.every((v) => dot(sub(p, v.c), v.n) <= tol);
}

/**
 * Ruimtelijke index over onderdelen (raster van `cel` mm): `kandidaten(p, tol)` geeft de onderdelen die p met
 * `binnen(d, p, tol)` kunnen bevatten, in de volgorde van `delen` – dus `find`/`some` erop geeft dezelfde uitkomst als
 * over alle delen, alleen sneller. Bij een tol waarvoor de marge van `binnen` groter is dan MARGE: alle delen.
 * @param {Deel[]} delen @param {number} [cel]
 */
export function ruimteIndex(delen, cel = 300) {
  const MARGE = 60;                                   // dekt binnen() tot tol 1 (marge tol·50 + 1)
  /** @type {Map<string, number[]>} */
  const cellen = new Map();
  delen.forEach((d, i) => {
    let bb = BB.get(d);
    if (!bb) { bb = omhullende(d); BB.set(d, bb); }
    const lo = bb.map(([a]) => Math.floor((a - MARGE) / cel)), hi = bb.map(([, c]) => Math.floor((c + MARGE) / cel));
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) {
      const k = `${x},${y},${z}`;
      const l = cellen.get(k);
      if (l) l.push(i); else cellen.set(k, [i]);
    }
  });
  const leeg = /** @type {Deel[]} */ ([]);
  /** @param {Vec3} p @param {number} [tol] @returns {Deel[]} */
  const kandidaten = (p, tol = 0.6) => {
    if (tol > 0 && tol * 50 + 1 > MARGE) return delen;
    const l = cellen.get(`${Math.floor(p[0] / cel)},${Math.floor(p[1] / cel)},${Math.floor(p[2] / cel)}`);
    return l ? l.map((i) => delen[i]) : leeg;
  };
  return {
    kandidaten,
    /** Eerste onderdeel (in volgorde van delen) dat p bevat, behalve `niet`. @param {Vec3} p @param {number} [tol] @param {Deel | null} [niet] */
    op: (p, tol = 0.6, niet = null) => kandidaten(p, tol).find((d) => d !== niet && binnen(d, p, tol)),
    /** Ligt p in een van de onderdelen? @param {Vec3} p @param {number} [tol] */
    ergens: (p, tol = 0.6) => kandidaten(p, tol).some((d) => binnen(d, p, tol)),
  };
}

/** Als `binnen`, maar strikt kleiner (de tekeningen gebruiken dit voor het zichtbaarheidsonderzoek). */
export function binnenStrikt(d, p, tol) {
  return d.vlakken.every((v) => dot(sub(p, v.c), v.n) < tol);
}

/** As-parallelle omhullende van één onderdeel: [[xmin, xmax], [ymin, ymax], [zmin, zmax]]. @param {Deel} d */
export function omhullende(d) {
  const pts = [...d.onder, ...d.boven];
  return [0, 1, 2].map((i) => [Math.min(...pts.map((p) => p[i])), Math.max(...pts.map((p) => p[i]))]);
}

/** As-parallelle omhullende van een lijst onderdelen. @param {Deel[]} delen */
export function grenzen(delen) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const d of delen) for (const p of [...d.onder, ...d.boven]) for (let i = 0; i < 3; i++) {
    min[i] = Math.min(min[i], p[i]); max[i] = Math.max(max[i], p[i]);
  }
  return { min, max, maat: sub(max, min) };
}

// ---------- oppervlakken ----------
/** Totale buitenoppervlakte van een onderdeel in mm² (voor de afwerking). @param {Deel} deel */
export function oppervlak(deel) {
  let s = 0;
  for (const v of deel.vlakken) {
    let a = [0, 0, 0];
    for (let i = 1; i < v.pts.length - 1; i++) a = add(a, cross(sub(v.pts[i], v.pts[0]), sub(v.pts[i + 1], v.pts[0])));
    s += len(a) / 2;
  }
  return s;
}

/** Oppervlakte van een vlakke veelhoek (2D-punten) in mm², schoenveterformule. @param {Vec2[]} q */
export function veelhoekOppervlak(q) {
  let a = 0;
  for (let i = 0; i < q.length; i++) { const [x1, y1] = q[i], [x2, y2] = q[(i + 1) % q.length]; a += x1 * y2 - x2 * y1; }
  return Math.abs(a) / 2;
}

/** Houtvolume van een onderdeel in mm³ (profiel × dikte). @param {Deel} d */
export const volume = (d) => veelhoekOppervlak(d.profiel) * d.t;

// ---------- knippen ----------
/** Convexe veelhoek (2D) knippen met het halfvlak n·p <= c (Sutherland–Hodgman). @param {Vec2[]} poly @param {Vec2} n @param {number} c */
export function knip(poly, n, c) {
  const uit = [], f = (p) => n[0] * p[0] + n[1] * p[1] - c;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], fa = f(a), fb = f(b);
    if (fa <= 1e-9) uit.push(a);
    if ((fa < -1e-9 && fb > 1e-9) || (fa > 1e-9 && fb < -1e-9)) { const t = fa / (fa - fb); uit.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]); }
  }
  return uit;
}

// ---------- doordringing van convexe delen ----------

/** Kandidaat-scheidingsassen van een deel: vlaknormalen, randen van het profiel en de extrusierichting. */
function randAssen(d) {
  const r = d.vlakken.map((v) => v.n);
  const k = d.onder.length;
  for (let i = 0; i < k; i++) r.push(norm(sub(d.onder[(i + 1) % k], d.onder[i])));
  r.push(d.n);
  return r;
}

/** Diepste doordringing van twee convexe delen langs de scheidende assen (0 = raken of los; ≤ tol telt als raken). */
export function doordringing(a, b, tol = 0.6) {
  const pa = [...a.onder, ...a.boven], pb = [...b.onder, ...b.boven];
  const kand = [...a.vlakken.map((v) => v.n), ...b.vlakken.map((v) => v.n)];
  const ea = randAssen(a), eb = randAssen(b);
  for (const x of ea) for (const y of eb) { const c = cross(x, y); if (len(c) > 1e-3) kand.push(norm(c)); }
  let min = Infinity;
  for (const ax of kand) {
    const A = pa.map((p) => dot(p, ax)), B = pb.map((p) => dot(p, ax));
    const o = Math.min(Math.max(...A), Math.max(...B)) - Math.max(Math.min(...A), Math.min(...B));
    if (o < min) min = o;
    if (min <= tol) return Math.max(0, min);
  }
  return min;
}
