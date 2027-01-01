// Sloping joints: every sloping piece bears fully with both end faces.
//  - brace: diagonal between two ledges or rails in one plane (Z door, stable door, gate);
//  - knee:  45° in the corner between post and beam (A-frame, pergola, rack, bracket), cut square to both.
import { add, mul, sub, norm, clip } from '../core/geo.js';
import { parseSize } from '../core/catalogue.js';

/**
 * Brace between two ledges or rails in one plane: the centre line runs from the inside corner below (u0, v0) to the inside
 * corner above (u1, v1); the ends are cut so that the brace presses on the ledge with a flat face (no point contact) and
 * ends flush with the ledge with a short square nose.
 * A: axes (u = along the ledge, v = thickness, z = up); (u0, v0)/(u1, v1) = (u, z) of the inside corners
 * surface: v of the back of the brace (extruded in +v); size: section (e.g. '22x95')
 * Returns { part, centre(u) → v } (centre line, for the screw positions).
 */
export function brace(A, { name = 'Brace', size, u0, v0, u1, v1, surface = 0, remark = undefined, extra = {} }) {
  const { t, w } = parseSize(size);
  const L = Math.hypot(u1 - u0, v1 - v0), d = [(u1 - u0) / L, (v1 - v0) / L], m = [-d[1], d[0]], e = 2 * w;
  const P = (p, s, r) => [p[0] + d[0] * s + m[0] * r, p[1] + d[1] * s + m[1] * r];
  let poly = [P([u0, v0], -e, -w / 2), P([u1, v1], e, -w / 2), P([u1, v1], e, w / 2), P([u0, v0], -e, w / 2)];
  const ua = Math.min(u0, u1), ub = Math.max(u0, u1);
  poly = clip(poly, [0, -1], -v0); poly = clip(poly, [0, 1], v1); poly = clip(poly, [-1, 0], -ua); poly = clip(poly, [1, 0], ub);
  const s = poly.map((p) => (p[0] - u0) * d[0] + (p[1] - v0) * d[1]);
  const corner = Math.atan2(Math.abs(v1 - v0), Math.abs(u1 - u0));
  const part = A.b.part({
    name, section: size, poly: poly.map(([u, z]) => A.p(u, surface, z)), n: norm(A.d(0, 1, 0)), as: norm(A.d(d[0], 0, d[1])),
    length: Math.max(...s) - Math.min(...s), angleA: +(90 - (corner * 180) / Math.PI).toFixed(1), angleB: +(90 - (corner * 180) / Math.PI).toFixed(1),
    remark: remark ?? 'ends: flat cut pressing on the ledge + short square nose flush with the end of the ledge', ...extra,
  });
  return { part, t, w, centre: (u) => v0 + ((u - u0) / (u1 - u0)) * (v1 - v0) };
}

/**
 * Brace over the whole back of a rack, between the lower and the upper rear rail, 22 × 95, screwed from behind into every post.
 * A: axes (v = away from the rack); u0…u1: width, v0…v1: from the top of the lower to the underside of the upper rail (z);
 * surface: back of the posts (v); posts: centre of the posts (u) from left to right, each `depth` deep
 */
export function rearBrace(A, { u0, u1, v0, v1, surface, posts, depth }) {
  const size = '22x95', { t, centre } = brace(A, { name: 'Rear brace', size, u0, v0, u1, v1, surface });
  for (const [i, u] of posts.entries()) {
    const zs = i === 0 ? [v0 + 14, v0 + 40] : i === posts.length - 1 ? [v1 - 14, v1 - 40] : [centre(u) - 22, centre(u) + 22];
    // the lowest one beside the middle of the post, where a dowel in its foot stands
    for (const z of zs) A.screw([z === v0 + 14 ? u + 12 : u, surface + t, z], [0, -1, 0], { through: t, receive: depth, insertion: 28, type: 'woodScrew', label: 'rear brace–post (from behind)' });
  }
}

/**
 * Knee brace at 45° in the inside corner between post and beam. Both legs are r long (from the corner); the ends are square
 * to post and beam, so the brace bears with a flat face of w·√2 on each.
 * corner: the inside corner (on the face of the post and of the beam, at the back of the brace)
 * post / beam: unit vectors from the corner along the post (away from the beam) and along the beam (away from the post)
 * n: extrusion direction (thickness), r: leg length, size: section (width = the side in the plane)
 * width: real width when it differs (ripped: then also pass extra.rip)
 * fastening (optional, the usual rule): screws through the brace, square to the cut, k mm from the post or beam and a mm
 * from the end, in the middle of the thickness (± spread); per end { receive, insertion, type, label }:
 * fastening: { a: 55, post: { receive: 70, insertion: 35, type, label }, beam: { … } }
 * Without fastening the design does it itself (e.g. through the post into the brace + a bracket on the beam).
 * Returns { part, h45, point(dir, k) }.
 */
export function knee(b, { name = 'Knee brace', size, corner, post, beam, r, n, width = undefined, remark = 'both ends 45°', extra = {}, fastening = null }) {
  const h45 = (width ?? parseSize(size).w) * Math.SQRT2;
  const point = (dir, k) => add(corner, mul(dir, k));
  const poly = [point(post, r), point(post, r - h45), point(beam, r - h45), point(beam, r)];
  const part = b.part({ name, section: size, poly, n, as: norm(sub(beam, post)), length: r * Math.SQRT2, angleA: 45, angleB: 45, remark, ...extra });
  if (fastening) {
    const { a = 45, k = 45, spread = [0], post: sp, beam: sb } = fastening, t = parseSize(size).t;
    const at = (along, l1, cross, l2, dy) => add(add(point(along, l1), mul(cross, l2)), mul(n, t / 2 + dy));
    for (const dy of spread) {
      b.screw({ ...sp, pos: at(post, r - a, beam, k, dy), dir: mul(beam, -1), through: k });
      b.screw({ ...sb, pos: at(beam, r - a, post, k, dy), dir: mul(post, -1), through: k });
    }
  }
  return { part, h45, point };
}

/**
 * Knee brace of post timber 95 × 95 between the two halves of a beam that is bolted to both sides of a post (pergola): screwed
 * to the post from the underside at the bottom, a carriage bolt through beam–knee–beam at the top.
 * A: axes with u along the beam away from the post (0 = its face), v along the bolts (0 = the face of the post there), z up;
 * zT: top of the beam (and of the brace); r: leg length.
 */
export function twinBeamKnee(A, { zT, r, pw = 95, beam = 45, name = 'Knee brace (brace)', remark = 'post timber; one end vertical, one horizontal (flush with the top of the beam)' }) {
  const h45 = pw * Math.SQRT2;
  knee(A.b, { name, size: `${pw}x${pw}`, corner: A.p(0, 0, zT), post: [0, 0, -1], beam: A.d(1, 0, 0), r, n: A.d(0, 1, 0), remark });
  for (const v of [-24, 24]) A.screw([50, pw / 2 + v, zT - r + 50], [-1, 0, 0], { through: 50, receive: pw, insertion: 50, type: 'structuralScrew6', label: 'knee brace–post (from below, countersunk)' });
  A.b.bolt({ pos: A.p(r - h45 / 2 - 80, -beam, zT - 80), dir: A.d(0, 1, 0), clamp: 2 * beam + pw, d: 10, label: 'beam–knee brace–beam' });
}
