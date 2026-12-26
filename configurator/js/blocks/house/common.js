// Timber-framed building with a gable roof (garden house, garage, workshop, guest house). The parts are built one after the
// other and share their values through one object `c` that the layout of the design fills in:
//   p, b, L, D, X, Y        parameters, builder, outside sizes over the cladding and half of them (ridge along x, front at −Y)
//   ta, ca, sa, ov          tangent, cosine and sine of the roof pitch; overhang of the rafters
//   tP, gap, tF, ts, ws     cladding 22, batten layer behind it (0 or 28), both together, stud thickness 45 and depth
//   yw                      outside of the framing at the front and rear (Y − tF)
//   zV, zTop, nTop          top of the floor (or plinth) under the bottom rails, top of the top rail, number of top rails (1 or 2)
//   hS, zU(y), zR(y), zRidge  rafter height, underside and top of the rafters, highest point
//   zC0                     lower edge of the cladding
//   openings                { front, rear, left, right }: [{ kind: 'door' | 'window' | 'gate', u0, u1, z0, z1, hO?, plies?, jacks? }]
//   extraStuds, extraJoists, edgeScrews   more studs per wall { name: [u] }, more joists [x], four screws in the edge floor boards
//   eaves                   the fascia covers the whole rafter end (tail cut to its height) and boarding and drip edge lap over it
//   hOv(width)              height of the header over an opening without its own hO
import { MAXL } from '../beam.js';

/** Positions (lower side) of rails/joists of width w between a0 and a1, at most c centres, the first and last at the edge. */
export const spacing = (a0, a1, w, c = 600) => { const n = Math.max(1, Math.ceil((a1 - a0 - w) / c - 1e-9)), s = (a1 - a0 - w) / n; return Array.from({ length: n + 1 }, (_, i) => a0 + i * s); };

/** Distance from the ridge to the first screw of a bargeboard over battens. */
export const RIDGE = 60;

/** Own weight of the roof: shingles, råspont, rafters (kN/m²). */
export const G_ROOF = 0.35;

/**
 * Divides a0 … a1 into lengths that are for sale, with the joints on `supports` (middles of studs, joists or rafters). `row`
 * shifts the joint, so the joints of neighbouring boards do not lie above each other. Returns [[start, end], …].
 * @param {number} a0 @param {number} a1 @param {number[]} supports @param {number} [row]
 * @returns {[number, number][]}
 */
export function lengths(a0, a1, supports, row = 0) {
  if (a1 - a0 <= MAXL) return [[a0, a1]];
  const at = supports.filter((s) => s - a0 <= MAXL && a1 - s <= MAXL && s - a0 > 300 && a1 - s > 300);
  if (!at.length) return [[a0, a1]];                        // longer than two boards: the length check reports it
  const s = at[(row * 2 + (row % 2) * Math.floor(at.length / 2)) % at.length];
  return [[a0, s], [s, a1]];
}

/**
 * Position of a fastener on support x in the piece [a, e]: beside the joint when the piece ends there.
 * @param {number} x @param {[number, number]} piece @param {number} [d]
 */
export const besideJoint = (x, [a, e], d = 13) => (Math.abs(x - a) < 1 ? x + d : Math.abs(x - e) < 1 ? x - d : x);
