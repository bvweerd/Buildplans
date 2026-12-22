// Deksels: planken op klampen, greepgat en scharnieren (kist, kussenopslag, opslagkubus, zandbak).
//  - deksel:     planken naast elkaar op dwarse klampen; elke plank zit met 2 schroeven per klamp vast
//                (van onderaf door de klamp, dus geen schroefkoppen in het zitvlak);
//  - greepgat:   Ø30 in de voorste plank (1 gat, of 2 met ertussen uitzagen) – optillen zonder beslag;
//  - scharnieren: gangjärn / T-gångjärn met vaste maat en label.
// De samenstelling (b.begin/b.eind) en de plaats van greepgat en scharnieren kiest het ontwerp.
import { parseSize } from '../core/catalogue.js';
import { screwType } from './parameters.js';

/**
 * Deksel van planken op klampen, in een lokaal assenstelsel A (assen uit basis.js):
 *   - de planken liggen lang langs u over s = [s0, s1], naast elkaar langs v (`planken`: [{a0, a1, rip}], bv. uit
 *     `verdeling` of `verdeelPlanken`), met hun onderkant in z = vlak;
 *   - de klampen lopen langs v over kv = [k0, k1], met hun bovenkant in z = vlak; `klampen` = u van de linkerkant
 *     van elke klamp. Per klamp een eigen omvang: kv = [[k0, k1], …] (bv. de voorste klamp over de volle breedte). Staand (standaard): breedte = dikte van klampMaat, hoogte = breedte; `plat`: andersom.
 * Bevestiging: per plank per klamp 2 schroeven van onderaf door de klamp, 12 mm binnen de overlap (1 in het midden
 * als de overlap smaller is dan 40 mm: dan 2 naast elkaar op een klamp van ≥ 40 breed); de punt blijft 6 mm onder het zitvlak, schroefsoort naar de lengte.
 *   deksel(A, { maat: '28x145', s: [0, 900], planken, vlak: 430, klampen: [60, 795], kv: [20, 480] })
 * Geeft { planken: Deel[], klampen: Deel[], t } terug (t = plankdikte).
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
      // twee rijen over de breedte van de plank; past er maar één, dan twee schroeven naast elkaar als de klamp breed genoeg is
      const rows = hi - lo >= 16 ? [lo, hi] : [(lo + hi) / 2], beside = rows.length === 1 && kb >= 40 ? [-12, 12] : [0];
      for (const v of rows) for (const du of beside) A.screw([u + kb / 2 + du, v, surface - kh], [0, 0, 1], { through: kh, receive: t, insertion, type: screwType(kh + insertion, outside), label });
    }
  }
  return { boards: pl, ledges: kl, t };
}

/**
 * Greepgat Ø30 van boven in een dekselplank (lokaal: pos = bovenkant, L = dikte). dubbel: 2 gaten 70 mm uit elkaar
 * langs u, ertussen uitzagen (een sleuf voor de vingers).
 */
export function gripHole(A, { pos: [u, v, z], L, double = true }) {
  if (!double) return A.hole([u, v, z], [0, 0, -1], { d: 30, L, label: 'hand hole Ø30' });
  A.hole([u - 35, v, z], [0, 0, -1], { d: 30, L, to: A.p(u + 35, v, z), label: 'hand hole 30 × 100 (2× Ø30 centre to centre 70, cut out in between)' });
}

/** Scharnieren die de deksels gebruiken: maat [lengte, breedte, dikte] en label. */
export const HINGES = {
  hinge75: { size: [75, 35, 2], label: 'hinge 75' },
  teeHinge: { size: [110, 40, 3], label: 'T-hinge' },
};

/**
 * Scharnier (beslag) in wereldcoördinaten: pos op het vlak, n = normaal van dat vlak, as = lengterichting van het
 * scharnier, draaias = de as waar het deksel om draait.
 */
export function hinge(b, { kind = 'hinge75', pos, n, as, hingeAxis, group = undefined, explanation }) {
  const { size, label } = HINGES[kind];
  return b.hardware({ id: kind, pos, n, as, hingeAxis, ...(group ? { group } : {}), size, label, explanation });
}
