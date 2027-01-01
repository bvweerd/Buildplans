// Boards beside a door that lies on the wall: as thick as the door, so the short leaf of a T-hinge and the eye of a hasp lie flush with it.
import { inside } from '../core/geo.js';
import { parseSize } from '../core/catalogue.js';
import { kskr } from './beam.js';
import { screwType } from './parameters.js';

/**
 * Trim board u0 … u1, z0 … z1 on a wall of boards, screwed from the inside where no stud or rail is in the way. A as in framedDoor: v = 0 is
 * the face of the wall, v inwards. Where a post stands behind all of it the screws go in from the front. wall: thickness of its boards; heights: where the screws come (default every ± 300 mm).
 * @param {any} A
 * @param {{ u0: number, u1: number, z0: number, z1: number, wall: number, size?: string, heights?: number[], extra?: Record<string, any> }} o
 */
export function doorTrim(A, { u0, u1, z0, z1, wall, size = '22x95', heights, extra = {} }) {
  const b = A.b, { t, w } = parseSize(size), rip = u1 - u0 < w - 0.01 ? u1 - u0 : undefined, parts = [...b.parts];
  const at = (u, v, z) => parts.find((d) => inside(d, A.p(u, v, z), 0));
  // in one wall board, 8 mm from its edges, and nothing behind it where the drill comes
  const free = (u, z) => { const d = at(u, wall / 2, z); return d && at(u - 8, wall / 2, z) === d && at(u + 8, wall / 2, z) === d && at(u, wall / 2, z - 10) === d && at(u, wall / 2, z + 10) === d && [-9, 0, 9].every((k) => !at(u + k, wall + 12, z)); };
  A.block('Door trim', size, [u0, -t, z0], [u1, 0, z1], { groups: ['panel'], rip, ripCuts: rip ? 1 : 0, remark: 'as thick as the door: the hinges and the hasp need it', ...extra });
  const n = Math.max(2, Math.ceil((z1 - z0 - 80) / 300) + 1), zs = heights ?? Array.from({ length: n }, (_, i) => z0 + 40 + (i * (z1 - z0 - 80)) / (n - 1));
  const us = Array.from({ length: Math.floor((u1 - u0 - 24) / 4) + 1 }, (_, i) => u0 + 12 + i * 4), L = wall + t - 6;
  let reached = false;
  for (const z of zs) for (const dz of [0, 15, -15, 30, -30]) {
    const ok = us.filter((u) => free(u, z + dz));
    if (!ok.length || ok[ok.length - 1] - ok[0] < 24) continue;
    reached = true;
    for (const u of [ok[0], ok[ok.length - 1]]) A.screw([u, wall, z + dz], [0, -1, 0], { through: wall, receive: t, insertion: t - 6, type: L < 42 ? 'woodScrew' : L > 65 ? kskr(L) : screwType(L, true), label: 'wall–door trim (from inside)' });
    break;
  }
  if (!reached) for (const z of zs) for (const e of [-1, 1]) A.screw([(u0 + u1) / 2 + e * 30, -t, z + e * 12], [0, 1, 0], { through: t, receive: wall, insertion: 30, type: 'deckScrew', label: 'door trim–wall (from outside)' });
}
