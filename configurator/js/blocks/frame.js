// Frames: rails between legs (seat frame, underframe, bottom rails) and a slatted base with gaps.
//  - rail:        horizontal rail as a block, per end screws through the leg/rail in front of it into the end grain;
//  - slattedBase: slats side by side on two or more rails, screwed from above to every rail.
import { parseSize } from '../core/catalogue.js';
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
