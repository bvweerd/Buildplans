// Deksels: planken op klampen, greepgat en scharnieren (kist, kussenopslag, opslagkubus, zandbak).
//  - deksel:     planken naast elkaar op dwarse klampen; elke plank zit met 2 schroeven per klamp vast
//                (van onderaf door de klamp, dus geen schroefkoppen in het zitvlak);
//  - greepgat:   Ø30 in de voorste plank (1 gat, of 2 met ertussen uitzagen) – optillen zonder beslag;
//  - scharnieren: gangjärn / T-gångjärn met vaste maat en label.
// De samenstelling (b.begin/b.eind) en de plaats van greepgat en scharnieren kiest het ontwerp.
import { parseMaat } from '../kern/catalogus.js';
import { schroefType } from './parameters.js';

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
export function deksel(A, {
  naam = 'Dekselplank', maat, s: [s0, s1], planken, vlak,
  klampen, kv: [k0, k1, ...rest], klampNaam = 'Dekselklamp', klampMaat = '45x70', plat = false, klampExtra = {},
  label = 'klamp–dekselplank (van onderaf)', buiten = false, extra = /** @type {Record<string, any>} */ ({ opmerking: 'randen afronden' }), zicht = 'boven',
}) {
  const { t } = parseMaat(maat), km = parseMaat(klampMaat);
  const [kb, kh] = plat ? [km.w, km.t] : [km.t, km.w];
  const kvs = /** @type {[number, number][]} */ (Array.isArray(k0) ? [k0, k1, ...rest] : klampen.map(() => [k0, k1]));
  const kl = klampen.map((u, i) => A.blok(klampNaam, klampMaat, [u, kvs[i][0], vlak - kh], [u + kb, kvs[i][1], vlak], klampExtra));
  const pl = [];
  for (const q of planken) {
    pl.push(A.blok(naam, maat, [s0, q.a0, vlak], [s1, q.a1, vlak + t], { rip: q.rip, ripSneden: 1, zicht, ...extra }));
    const inslag = Math.max(9, t - 6);
    for (const [i, u] of klampen.entries()) {
      const lo = Math.max(q.a0, kvs[i][0]) + 12, hi = Math.min(q.a1, kvs[i][1]) - 12;
      if (hi < lo) continue;
      // twee rijen over de breedte van de plank; past er maar één, dan twee schroeven naast elkaar als de klamp breed genoeg is
      const rijen = hi - lo >= 16 ? [lo, hi] : [(lo + hi) / 2], naast = rijen.length === 1 && kb >= 40 ? [-12, 12] : [0];
      for (const v of rijen) for (const du of naast) A.schroef([u + kb / 2 + du, v, vlak - kh], [0, 0, 1], { door: kh, ontvang: t, inslag, type: schroefType(kh + inslag, buiten), label });
    }
  }
  return { planken: pl, klampen: kl, t };
}

/**
 * Greepgat Ø30 van boven in een dekselplank (lokaal: pos = bovenkant, L = dikte). dubbel: 2 gaten 70 mm uit elkaar
 * langs u, ertussen uitzagen (een sleuf voor de vingers).
 */
export function greepgat(A, { pos: [u, v, z], L, dubbel = true }) {
  if (!dubbel) return A.gat([u, v, z], [0, 0, -1], { d: 30, L, label: 'greepgat Ø30' });
  A.gat([u - 35, v, z], [0, 0, -1], { d: 30, L, tot: A.p(u + 35, v, z), label: 'greepgat 30 × 100 (2× Ø30 hart op hart 70, ertussen uitzagen)' });
}

/** Scharnieren die de deksels gebruiken: maat [lengte, breedte, dikte] en label. */
export const SCHARNIEREN = {
  gangjarn75: { maat: [75, 35, 2], label: 'scharnier 75' },
  tgangjarn: { maat: [110, 40, 3], label: 'T-scharnier' },
};

/**
 * Scharnier (beslag) in wereldcoördinaten: pos op het vlak, n = normaal van dat vlak, as = lengterichting van het
 * scharnier, draaias = de as waar het deksel om draait.
 */
export function scharnier(b, { soort = 'gangjarn75', pos, n, as, draaias, groep = undefined, toelichting }) {
  const { maat, label } = SCHARNIEREN[soort];
  return b.beslag({ id: soort, pos, n, as, draaias, ...(groep ? { groep } : {}), maat, label, toelichting });
}
