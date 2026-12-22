// Frames: regels tussen poten (zitframe, onderstel, bodemregels) en een lattenbodem met spleten.
//  - regel:       horizontale regel als blok, per eind schroeven door de poot/regel ervoor in de kopse kant;
//  - lattenbodem: latten naast elkaar op twee (of meer) regels, van boven op elke regel geschroefd.
import { parseSize } from '../core/catalogue.js';
import { distributeBoards } from './distribute.js';

/**
 * Regel langs u of v (lokaal assenstelsel A uit basis.js) van van = [u, v, z] tot tot = [u, v, z]. Per eind een rij
 * schroeven op de hoogtes zs, midden op de regel: `eindes` = [[a, richting], …] met a de buitenkant van het stuk
 * waar de schroef doorheen gaat (langs de regel) en richting ±1 naar de regel toe; door = dikte van dat stuk.
 *   regel(A, { naam: 'Langsregel', maat: '45x95', van: [70, 0, 305], tot: [1130, 45, 400], langs: 'u',
 *              eindes: [[0, 1], [1200, -1]], door: 70, zs: [328, 376], label: 'poot–langsregel' })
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
 * Lattenbodem (opslagvak, kist): latten naast elkaar langs u over [a0, a1] (volle latten, de laatste gerept; spleet
 * voor afwatering), elk over v = [v0, v1], onderkant in z. Elke lat wordt van boven op elke regel geschroefd
 * (regels = v van het midden van elke regel): 2 schroeven naast elkaar als de lat ≥ 70 breed is (perRegel 2), anders 1.
 * Geeft de latten terug.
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
