// Frames: rails between legs (seat frame, underframe, bottom rails) and a slatted base with gaps.
//  - rail:        horizontal rail as a block, per end screws through the leg/rail in front of it into the end grain;
//  - slattedBase: slats side by side on two or more rails, screwed from above to every rail;
//  - splayFrame:  two splayed legs with an end rail under the beam and a cross rail (sawhorse, shaving horse).
import { parseSize } from '../core/catalogue.js';
import { norm, rad } from '../core/geo.js';
import { distributeBoards } from './distribute.js';

/**
 * Rail along u or v (axes A from basis.js) from `from` = [u, v, z] to `to` = [u, v, z]. Per end a row of screws at heights
 * zs, in the middle of the rail: `ends` = [[a, direction], …] with a the outside of the piece the screw goes through (along
 * the rail) and direction ±1 towards the rail; through = thickness of that piece.
 * rail(A, { name: 'Long rail', size: '45x95', from: [70, 0, 305], to: [1130, 45, 400], along: 'u',
 * ends: [[0, 1], [1200, -1]], through: 70, zs: [328, 376], label: 'leg–long rail' })
 */
export function rail(A, { name, size, from, to, along = 'u', ends = [], through, zs, receive = 300, insertion = 60, type = 'structuralScrew6', label, extra = {} }) {
  const d = A.block(name, size, from, to, extra);
  const i = along === 'u' ? 1 : 0, mid = (from[i] + to[i]) / 2;
  for (const [a, r] of ends) for (const z of zs) {
    A.screw(along === 'u' ? [a, mid, z] : [mid, a, z], along === 'u' ? [r, 0, 0] : [0, r, 0], { through, receive, insertion, type, label });
  }
  return d;
}

/**
 * Slatted base (storage bay, box): slats side by side along u over [a0, a1] (whole slats, the last one ripped; gap for
 * drainage), each over v = [v0, v1], underside at z. Every slat is screwed from above to every rail (rails = v of the middle
 * of each rail): 2 screws side by side when the slat is ≥ 70 wide (perRail 2), otherwise 1. Returns the slats.
 */
export function slattedBase(A, { name = 'Bottom slat', size, u: [a0, a1], v: [v0, v1], z, gap = 15, rails, perRail = 2, receive = 45, insertion = 25, type = 'structuralScrew5', label }) {
  const { t, w } = parseSize(size);
  return distributeBoards(a0, a1, w, gap).map((q) => {
    const d = A.block(name, size, [q.a0, v0, z], [q.a1, v1, z + t], { rip: q.rip, ripCuts: 1 });
    const um = (q.a0 + q.a1) / 2, b = q.a1 - q.a0, so = perRail > 1 && b >= 70 ? [-b / 4, b / 4] : [0];
    for (const vv of rails) for (const du of so) A.screw([um + du, vv, z + t], [0, 0, -1], { through: t, receive, insertion, type, label });
    return d;
  });
}

/**
 * A-frame across the beam it carries: two legs splayed `splay` degrees in the yz plane, with rails on their inner side. s:
 * side of the frame (+1/−1, the way the outside faces); xf: distance of the outer face of the legs from x = 0; H: top of
 * legs and end rail; yT: middle of each leg at the top (by default the legs meet); rails: [name, underside, section].
 * Every rail runs from outside to outside of the legs, with 2 screws per crossing.
 * Returns { d (half width of a leg, horizontal), yc(z) (middle of a leg at height z), xr (left side of the rails) }.
 */
export function splayFrame(b, { s, xf, H, splay, leg, yT = undefined, rails }) {
  const { w: wp } = parseSize(leg), a = rad(splay), ta = Math.tan(a), ca = Math.cos(a), d = wp / (2 * ca), y1 = yT ?? d, yF = y1 + H * ta;
  const yc = (z) => yF + (y1 - yF) * (z / H);
  const x0 = s > 0 ? xf - 45 : -xf;                        // legs (outer layer)
  const xr = s > 0 ? xf - 90 : -xf + 45;                   // inner rails
  for (const sy of [1, -1]) {
    const poly = [[x0, sy * (yF + d), 0], [x0, sy * (yF - d), 0], [x0, sy * (y1 - d), H], [x0, sy * (y1 + d), H]];
    b.part({ name: 'Leg', section: leg, poly, n: [1, 0, 0], as: norm([0, sy * (y1 - yF), H]), length: H / ca + wp * ta, angleA: splay, angleB: splay, remark: 'ends parallel' });
  }
  for (const [name, z0, section] of rails) {
    const h = parseSize(section).w, ext = yc(z0) + d;
    b.block({ name, section, min: [xr, -ext, z0], max: [xr + 45, ext, z0 + h] });
    for (const sy of [1, -1]) for (const dz of [-22, 22].map((x) => (h < 90 ? x * 0.7 : x))) b.screw({ pos: [s * xf, sy * yc(z0 + h / 2 + dz), z0 + h / 2 + dz], dir: [-s, 0, 0], through: 45, receive: 45, insertion: 40, type: 'structuralScrew5', label: 'leg–rail' });
  }
  return { d, yc, xr };
}
