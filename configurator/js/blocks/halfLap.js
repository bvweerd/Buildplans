// Half lap: two beams on edge that cross at the same height; each gets a notch of half its height, as wide as the other is
// thick. In the model both stay whole (the shapes show the same as the real joint); the notch is on the part drawing.
import { bounds, dot, sub } from '../core/geo.js';

/**
 * `lower` gets the notch in its top, `upper` in its underside; at = the centre of the crossing (height does not matter).
 * @param {any} b @param {any} lower @param {any} upper @param {import('../types').Vec3} at
 */
export function halfLap(b, lower, upper, at) {
  const [z0, z1] = bounds(lower)[2], h = (z1 - z0) / 2;
  for (const [d, other, za, zb] of [[lower, upper, z0 + h, z1], [upper, lower, z0, z0 + h]]) {
    const c = dot(sub(at, d.origin), d.U), up = d.V[2] > 0, z = (/** @type {number} */ q) => (up ? q - d.origin[2] : d.origin[2] - q);
    const v = [z(za), z(zb)].sort((p, q) => p - q);
    (d.laps ??= []).push({ u0: c - other.t / 2, u1: c + other.t / 2, v0: v[0], v1: v[1], other });
  }
  const s = dot(lower.n, [1, 1, 0]) > 0 ? 1 : -1, t = lower.t / 2 - 3;
  b.glueSeamLine([at[0] - t * lower.n[0] * s, at[1] - t * lower.n[1] * s, z0 + h], [at[0] + t * lower.n[0] * s, at[1] + t * lower.n[1] * s, z0 + h]);
  b.glue(1);
}
