// Bar in any direction whose ends are cut by two planes (mitred rim, hip rafter, jack rafter, rail between turned posts): one
// saw cut per end, so it can be made on a mitre saw with a tilting blade.
import { add, cross, dot, mul, norm, sub } from '../core/geo.js';
import { parseSize } from '../core/catalogue.js';

const DEG = 180 / Math.PI;

/** Distance along d from point q to the plane { p, n }. */
export const toPlane = (/** @type {number[]} */ q, /** @type {number[]} */ d, /** @type {any} */ { p, n }) => dot(sub(p, q), n) / dot(d, n);

/**
 * o: point on the lower edge line of the bar; d: direction of the length; h: direction of the width (from o); n: direction of the
 * thickness (from o); ends: [{ p, n }, { p, n }] the planes of the two cuts;
 * tail: height z to which the underside is cut level at the second end (rafter tail behind a fascia). Returns { part, length, mitre, bevel }.
 * @param {any} b @param {any} o0
 */
export function bar(b, { name, section, o, d, h, n, ends, tail, remark = '', ...extra }) {
  const { t, w } = parseSize(section), D = norm(d), H = norm(h), N = norm(n), wide = extra.rip ?? w;
  const at = (/** @type {number} */ a, /** @type {number} */ c, /** @type {any} */ e) => toPlane(add(add(o, mul(H, a)), mul(N, c)), D, e);
  const corners = /** @type {[number, any][]} */ ([[0, ends[0]], [0, ends[1]], [wide, ends[1]], [wide, ends[0]]]);
  const low = corners.map(([a, e]) => at(a, 0, e)), up = corners.map(([a, e]) => at(a, t, e));
  const poly = corners.map(([a], i) => add(add(o, mul(H, a)), mul(D, low[i])));
  // level cut of the tail: from the end plane at height `tail` to where the underside reaches that height
  const up2 = low.map((v, i) => mul(D, up[i] - v));
  if (tail !== undefined && poly[1][2] < tail - 8) {
    const f = (tail - poly[1][2]) / (poly[2][2] - poly[1][2]), g = (tail - poly[0][2]) / (poly[1][2] - poly[0][2]), on = (/** @type {number[]} */ p, /** @type {number[]} */ q, /** @type {number} */ e) => add(p, mul(sub(q, p), e));
    poly.splice(1, 1, on(poly[0], poly[1], g), on(poly[1], poly[2], f)); up2.splice(1, 1, [0, 0, 0], up2[1]);
  }
  const angle = (/** @type {number} */ x, /** @type {number} */ y) => +Math.abs(Math.atan2(x, y) * DEG).toFixed(1);
  const mitre = [angle(low[3] - low[0], wide), angle(low[2] - low[1], wide)], bevel = [angle(up[0] - low[0], t), angle(up[1] - low[1], t)];
  const tilt = Math.max(...bevel) > 0.2 ? (Math.abs(bevel[0] - bevel[1]) < 0.2 ? `saw blade tilted ${bevel[0]}° at both ends` : `saw blade tilted ${bevel[0]}° and ${bevel[1]}°`) : '';
  const s = [...low, ...up], length = Math.max(...s) - Math.min(...s);
  const order = dot(cross(D, H), N) > 0 ? poly.map((_, i) => i) : poly.map((_, i) => poly.length - 1 - i);          // the polygon turns the same way round as n points
  const part = b.part({ name, section, ...extra, poly: order.map((i) => poly[i]), translate: order.map((i) => up2[i]), n: N, as: D, w: wide, length, angleA: mitre[0], angleB: mitre[1], remark: [remark, tilt].filter(Boolean).join('; ') });
  return { part, length, mitre, bevel };
}
