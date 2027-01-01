// Walls of an open shelter on the frame of shelterFrame.js: sizes that carry the snow, sills and studs between the posts, and
// horizontal tongue-and-groove boards whose tops follow the roof. Used by the field shelter and the bee shelter.
import { axes, distribution, fasten } from './basis.js';
import { fits, maxField } from './beam.js';
import { BEAM, FRONT, PW, snowOn, spread, T } from './shelterFrame.js';
import { studs } from './smallWall.js';
import { clip, inside, rad } from '../core/geo.js';
import { snowShape } from '../core/loads.js';

/** Boards; height of the sills above the ground; height of the rear beam; distance between the studs. */
export const CLAD = 22, LOW = 60, HB2 = 145, STUD = 540;
const FRAME = { groups: ['structural'] };

/** All sizes; ok is false when the timber cannot carry the snow or the rear becomes too low. */
export function shelterSizes(p) {
  const X = p.length / 2, D = p.depth, a = rad(p.pitch), tan = Math.tan(a), cos = Math.cos(a), hF = p.height, q = (snowShape(p.pitch) * Number(p.snow) + 0.35 / cos) * 1e-3;
  let s = 0, hR = 0;
  for (const c of [600, 500, 400]) { if (hR) break; s = (2 * X - T) / Math.ceil((2 * X - T) / c); hR = [120, 145, 170, 195].find((h) => fits(h, T, D - BEAM, q * s, 1.5, snowOn(h))) ?? 0; }
  const load = q * (D / 2 + FRONT + 50);
  let fields = 0, hB = 0;
  while (!hB && fields < 3) { fields++; hB = [145, 170, 195].find((h) => fits(h, BEAM, (2 * X - PW) / fields, load, 1.5, snowOn(h))) ?? 0; }
  const zF = hF + hB, zU = (/** @type {number} */ y) => zF + (BEAM - y) * tan, zR = zU(D), rearMax = Math.min(1700, maxField(HB2, BEAM, q * (D / 2 + 100)));
  return { X, D, tan, cos, sin: Math.sin(a), hF, hR, hv: hR / cos, hB, hB2: HB2, zF, zU, zR, q, s, load, fields, xf: spread(-X + PW / 2, X - PW / 2, (2 * X - PW) / fields + 1), xr: spread(-X + PW / 2, X - PW / 2, rearMax), strong: hR > 0 && hB > 0, rear: zR - HB2 };
}

/**
 * Sills between the posts and studs on them, as deep as the posts. Sets c.side (studs of a side wall).
 * @param {any} c
 * @param {{ kick?: number, sides?: number[] }} [o] kick: thickness of the boards inside the side walls; sides: which ends are closed
 */
export function wallFrame(c, { kick = 0, sides = [-1, 1] } = {}) {
  const { b, p, X, D, zU, zR, xr } = c, zs = LOW + T;
  const put = (A, u, top, slope) => {
    A.block('Wall stud', '45x95', [u, 0, zs], [u + T, PW, Math.min(top(u), top(u + T))], { ...FRAME, remark: slope ? `top sawn to the roof pitch (${p.pitch}°), against the rafter` : undefined });
    for (const v of [28, 67]) A.screw([u + T / 2, v, LOW], [0, 0, 1], { through: T, receive: 400, insertion: 70, type: 'structuralScrew5', label: 'sill–stud (from below)' });
    const zt = Math.min(top(u), top(u + T));
    // one on each side; beside a post or a beam both on the free side
    const free = (/** @type {number} */ d) => ![3, 25, 70].some((k) => b.parts.some((x) => inside(x, A.p(u + T / 2 + (d * T) / 2 + d * 0.39 * k, T / 2, zt - 42 - 0.92 * k), -0.5)));
    const ds = free(-1) === free(1) ? [-1, 1] : free(1) ? [1, 1] : [-1, -1];
    for (const [i, d] of ds.entries()) A.screw([u + T / 2 + (d * T) / 2, T * (i ? 0.7 : 0.3), zt - 42], [-d * 0.42, 0, 1], { through: 46, receive: 90, insertion: 44, type: 'structuralScrew5', label: 'stud–timber above (at an angle)' });
  };
  for (const s of sides) {
    const A = axes(b, { o: [s * X, 0, 0], u: [0, 1, 0], v: [-s, 0, 0] });
    b.begin('Side wall frame', 'sill between the posts, studs up to the rafter');
    A.block('Sill', '45x95', [PW, 0, LOW], [D - PW, PW, zs], FRAME);
    for (const [u, d] of [[0, 1], [D, -1]]) for (const v of [30, 65]) A.screw([u, v, LOW + 14], [d, 0, 0], { through: PW, receive: 400, insertion: 65, type: 'structuralScrew6', label: 'post–sill' });
    c.side = studs(PW, D - PW, STUD).slice(1);
    for (const u of c.side) put(A, u, zU, true);
    b.end();
  }
  const R = axes(b, { o: [0, D, 0], u: [1, 0, 0], v: [0, -1, 0] });
  b.begin('Rear wall frame', 'sills between the posts, studs up to the beam');
  xr.slice(1).forEach((x1, i) => {
    const a = xr[i] + PW / 2, e = x1 - PW / 2, first = i === 0, last = i === xr.length - 2, at = studs(a + (first ? kick : 0), e - (last ? kick : 0), STUD);
    R.block('Sill', '45x95', [a, 0, LOW], [e, PW, zs], FRAME);
    for (const [u, d, outer] of /** @type {[number, number, boolean][]} */ ([[a, 1, first], [e, -1, last]])) for (const v of [30, 65]) {
      if (outer) R.screw([u - d * PW, v, LOW + 31], [d, 0, 0], { through: PW, receive: 400, insertion: 65, type: 'structuralScrew6', label: 'post–sill' });
      else R.screw([u + d * 40, v, zs], [-d, 0, -0.55], { through: 46, receive: PW, insertion: 34, type: 'structuralScrew5', label: 'sill–middle post (at an angle)' });
    }
    for (const u of at.slice(first ? 0 : 1, last ? undefined : -1)) put(R, u, () => zR - HB2, false);
  });
  b.end();
}

/** Horizontal boards on the outside of a wall in axes A (v = 0 the outside of the posts), up to top(u). */
export function wallBoards(c, A, name, u0, u1, top) {
  const { b } = c;
  b.begin(name, 'horizontal tongue-and-groove boards on posts and studs, tongue up');
  const zTop = Math.max(top(u0), top(u1)), slope = (top(u1) - top(u0)) / (u1 - u0);
  for (const q of distribution(LOW - 20, zTop, 95, 0, 'full')) {
    let poly = [[u0, q.a0], [u1, q.a0], [u1, q.a1], [u0, q.a1]];
    if (slope) poly = clip(poly, [-slope, 1], top(u0) - slope * u0);
    const us = poly.map((v) => v[0]), a = Math.min(...us), e = Math.max(...us);
    // a sliver along the slope: the rafter behind it closes the wall
    if (poly.length < 3 || e - a < 150 || Math.max(...poly.map((v) => v[1])) - q.a0 < 45) continue;
    const part = A.part('Wall board', '22x95', poly.map(([u, z]) => [u, -CLAD, z]), [0, 1, 0], [1, 0, 0], { groups: ['panel'], rip: q.rip, ripCuts: q.rip ? 1 : 0, works: true, length: e - a, remark: 'horizontal, tongue up' });
    const seen = new Set();
    fasten(b, { r0: q.a0, r1: q.a1, s0: a, s1: e, rear: (s, z) => A.p(s, 5, z), rOf: A.zOf, except: [part],
      place: (s, z, d) => {
        if (inside(d, A.p(s, 12, z + 11), -8)) z += 11;            // ± 25 mm above the lower edge
        const key = `${b.parts.indexOf(d)} ${Math.round(s / 60)}`;
        if (seen.has(key) || !clipInside(poly, s, z)) return;
        seen.add(key);
        A.screw([s, -CLAD, z], [0, 1, 0], { through: CLAD, receive: T, insertion: 33, type: 'deckScrew', label: 'wall board–post, stud or rafter' });
      } });
    // a pointed end piece that no stud reaches: into the rafter along its upper edge
    for (let s = a + 30, n = 0; !seen.size && n < 2 && s < e - 20; s += 10) {
      const at = Math.min(top(s) - 24, q.a1 - 14);
      if (!clipInside(poly, s, at) || !b.parts.some((d) => d !== part && inside(d, A.p(s, 12, at), -8))) continue;
      n++; A.screw([s, -CLAD, at], [0, 1, 0], { through: CLAD, receive: T, insertion: 33, type: 'deckScrew', label: 'wall board–post, stud or rafter' }); s += 80;
    }
  }
  b.end();
}

/** Is (u, z) at least 8 mm inside the convex outline? */
const clipInside = (poly, u, z) => poly.every(([a, c], i) => { const [e, f] = poly[(i + 1) % poly.length], L = Math.hypot(e - a, f - c); return L < 0.1 || ((e - a) * (z - c) - (f - c) * (u - a)) / L > 8; });
