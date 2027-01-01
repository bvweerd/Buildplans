// Lids: boards on ledges, grip hole and hinges (chest, cushion storage, storage cube, sandpit).
//  - lid:      boards side by side on cross ledges; every board is fixed with 2 screws per ledge (from below through the
//              ledge, so no screw heads in the seat);
//  - gripHole: Ø30 in the front board (1 hole, or 2 with the wood between sawn out) – lifts without hardware;
//  - hinge:    gångjärn / T-gångjärn with a fixed size and label;
//  - jointHinge: the same hinge let into the joint between a fixed board and a lid that lies level with it.
// The design chooses the assembly (b.begin/b.end) and the place of grip hole and hinges.
import { parseSize } from '../core/catalogue.js';
import { screwType } from './parameters.js';

/**
 * Lid of boards on ledges, in axes A (axes from basis.js):
 * - the boards run along u over s = [s0, s1], side by side along v (`planks`: [{a0, a1, rip}], e.g. from `distribution`
 * or `distributeBoards`), with their underside at z = surface;
 * - the ledges run along v over kv = [k0, k1], with their top at z = surface; `cleats` = u of the left side of each ledge.
 * A range per ledge is possible: kv = [[k0, k1], …] (e.g. the front one over the full width). Upright by default (width
 * = thickness of the size, height = width); flat: the other way round.
 * Fastening: per board per ledge 2 screws from below through the ledge, 12 mm within the overlap (1 in the middle when the
 * overlap is narrower than 40 mm: then 2 side by side on a ledge ≥ 40 wide); the point stays 6 mm below the seat.
 * Returns { planks: Part[], cleats: Part[], t } (t = board thickness).
 */
export function lid(A, {
  name = 'Lid board', size, s: [s0, s1], boards, surface,
  ledges, kv: [k0, k1, ...rest], ledgeName = 'Lid ledge', ledgeSize = '45x70', flat = false, ledgeExtra = {},
  label = 'ledge–lid board (from below)', outside = false, extra = /** @type {Record<string, any>} */ ({ remark: 'round the edges' }), visible = 'upper',
}) {
  const { t } = parseSize(size), km = parseSize(ledgeSize);
  const [kb, kh] = flat ? [km.w, km.t] : [km.t, km.w];
  const kvs = /** @type {[number, number][]} */ (Array.isArray(k0) ? [k0, k1, ...rest] : ledges.map(() => [k0, k1]));
  const kl = ledges.map((u, i) => A.block(ledgeName, ledgeSize, [u, kvs[i][0], surface - kh], [u + kb, kvs[i][1], surface], ledgeExtra));
  const pl = [];
  for (const q of boards) {
    pl.push(A.block(name, size, [s0, q.a0, surface], [s1, q.a1, surface + t], { rip: q.rip, ripCuts: 1, visible, ...extra }));
    const insertion = Math.max(9, t - 6);
    for (const [i, u] of ledges.entries()) {
      const lo = Math.max(q.a0, kvs[i][0]) + 12, hi = Math.min(q.a1, kvs[i][1]) - 12;
      if (hi < lo) continue;
      // two rows over the width of the board; if only one fits, two screws side by side when the ledge is wide enough
      const rows = hi - lo >= 16 ? [lo, hi] : [(lo + hi) / 2], beside = rows.length === 1 && kb >= 40 ? [-12, 12] : [0];
      for (const v of rows) for (const du of beside) A.screw([u + kb / 2 + du, v, surface - kh], [0, 0, 1], { through: kh, receive: t, insertion, type: screwType(kh + insertion, outside), label });
    }
  }
  return { boards: pl, ledges: kl, t };
}

/**
 * Grip hole Ø30 from above in a lid board (local: pos = top, L = thickness). double: 2 holes 70 mm apart along u, saw out
 * between them (a slot for the fingers).
 */
export function gripHole(A, { pos: [u, v, z], L, double = true }) {
  if (!double) return A.hole([u, v, z], [0, 0, -1], { d: 30, L, label: 'hand hole Ø30' });
  A.hole([u - 35, v, z], [0, 0, -1], { d: 30, L, to: A.p(u + 35, v, z), label: 'hand hole 30 × 100 (2× Ø30 centre to centre 70, cut out in between)' });
}

/**
 * Longest ledge, measured from the hinge axis, that turns free of the front wall: its lower front corner swings out further than it
 * lies. wall: from the axis to the inside of the front wall, h: height of the ledge under the axis, room: in front of it when shut.
 */
export const ledgeReach = (/** @type {number} */ wall, /** @type {number} */ h, room = 8) => Math.min(wall - room, Math.floor(Math.sqrt((wall - 2) ** 2 - h ** 2)));

/** Axis of a hinge in the corner between a wall and the lid that lies over it: the knuckle is outside the wall, just under the lid. */
export const KNUCKLE = 5;

/** Hinges the lids use: size [length, width, thickness] and label. */
export const HINGES = {
  hinge75: { size: [75, 35, 2], label: 'hinge 75' },
  teeHinge: { size: [110, 40, 3], label: 'T-hinge' },
};

/**
 * Hinge in world coordinates: pos on the face, n = normal of that face, as = long direction of the hinge, hingeAxis = the
 * axis the lid turns on, pin = a point on that axis when it is not pos (the joint the lid turns in).
 */
export function hinge(b, { kind = 'hinge75', pos, n, as, hingeAxis, pin = undefined, group = undefined, leafId = undefined, leaf = undefined, explanation }) {
  const { size, label } = HINGES[kind];
  return b.hardware({ id: kind, pos, n, as, hingeAxis, ...(pin ? { pin } : {}), ...(group ? { group } : {}), ...(leafId != null ? { leafId } : {}), ...(leaf ? { leaf } : {}), size, label, explanation });
}

/**
 * Hinge in the joint between a fixed board and a lid level with it: a leaf let into both edges, the knuckle just above the joint.
 * Only there can the lid open upwards: with the knuckle under the boards its top edge runs into the fixed board after a few
 * degrees (tests/buildable.test.mjs). pos: middle of the joint at the top face, out: across the joint, as: along it.
 */
export function jointHinge(b, { pos, out, as, explanation, leafId = undefined }) {
  const { size: [l, , t], label } = HINGES.hinge75, leaf = 17;
  return b.hardware({ id: 'hinge75', leafId, pos: [pos[0], pos[1], pos[2] - leaf / 2 - 1], n: out, as, hingeAxis: as, pin: pos, size: [l, leaf, t], label, explanation });
}
