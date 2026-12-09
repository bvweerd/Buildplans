// Schuine verbindingen (schuine-verbinding-les in CLAUDE.md): elk schuin stuk ligt met beide eindvlakken volledig aan.
//  - schoor:  diagonaal tussen twee klampen/regels in een vlak (Z-deur, staldeur, hek);
//  - korbeel: 45° in de hoek tussen paal en balk (A-frame, pergola, stelling, console), haaks op beide afgezaagd.
import { add, mul, sub, norm, knip } from '../kern/geo.js';
import { parseMaat } from '../kern/catalogus.js';

/**
 * Schoor tussen twee klampen/regels in een vlak (Z-deur, staldeur, hek): de hartlijn loopt van de binnenhoek
 * onder (u0, v0) naar de binnenhoek boven (u1, v1); de uiteinden zijn zó afgezaagd dat de schoor met een vlakke
 * snede óp de klamp drukt (geen puntcontact) en met een korte haakse neus gelijk ligt met het eind van de klamp.
 *   A: assen (u = langs de klamp, v = dikte-richting, z = omhoog); (u0, v0)/(u1, v1) = (u, z) van de binnenhoeken
 *   vlak: v van de achterkant van de schoor (hij wordt in +v geëxtrudeerd); maat: doorsnede (bv. '22x95')
 * Geeft { deel, hart(u) → v } terug (hart: hartlijn, voor de schroefposities).
 */
export function schoor(A, { naam = 'Schoor', maat, u0, v0, u1, v1, vlak = 0, opmerking = undefined, extra = {} }) {
  const { t, w } = parseMaat(maat);
  const L = Math.hypot(u1 - u0, v1 - v0), d = [(u1 - u0) / L, (v1 - v0) / L], m = [-d[1], d[0]], e = 2 * w;
  const P = (p, s, r) => [p[0] + d[0] * s + m[0] * r, p[1] + d[1] * s + m[1] * r];
  let poly = [P([u0, v0], -e, -w / 2), P([u1, v1], e, -w / 2), P([u1, v1], e, w / 2), P([u0, v0], -e, w / 2)];
  const ua = Math.min(u0, u1), ub = Math.max(u0, u1);
  poly = knip(poly, [0, -1], -v0); poly = knip(poly, [0, 1], v1); poly = knip(poly, [-1, 0], -ua); poly = knip(poly, [1, 0], ub);
  const s = poly.map((p) => (p[0] - u0) * d[0] + (p[1] - v0) * d[1]);
  const hoek = Math.atan2(Math.abs(v1 - v0), Math.abs(u1 - u0));
  const deel = A.b.deel({
    naam, doorsnede: maat, poly: poly.map(([u, z]) => A.p(u, vlak, z)), n: norm(A.d(0, 1, 0)), as: norm(A.d(d[0], 0, d[1])),
    lengte: Math.max(...s) - Math.min(...s), hoekA: +(90 - (hoek * 180) / Math.PI).toFixed(1), hoekB: +(90 - (hoek * 180) / Math.PI).toFixed(1),
    opmerking: opmerking ?? 'uiteinden: vlakke snede die op de klamp drukt + korte haakse neus gelijk met het eind van de klamp', ...extra,
  });
  return { deel, t, w, hart: (u) => v0 + ((u - u0) / (u1 - u0)) * (v1 - v0) };
}

/**
 * Korbeel onder 45° in de binnenhoek tussen paal en balk. Beide benen zijn r lang (gemeten vanaf de hoek); de
 * uiteinden zijn haaks op paal en balk afgezaagd, dus de korbeel ligt met een vlakke snede van w·√2 tegen elk.
 *   hoek: de binnenhoek (punt op het vlak van de paal én het vlak van de balk, aan de achterkant van de korbeel)
 *   paal / balk: eenheidsvectoren vanuit de hoek langs de paal (van de balk af) en langs de balk (van de paal af)
 *   n: extrusierichting (dikte van de korbeel), r: beenlengte, maat: doorsnede (breedte = de kant in het vlak)
 *   breedte: werkelijke breedte als die afwijkt (gerept: geef dan ook extra.rip)
 *   bevestiging (optioneel, de gangbare regel): schroeven dóór de korbeel, haaks op de snede, k mm van de paal of
 *     balk en a mm van het uiteinde, in het hart van de dikte (± spreid); per eind { ontvang, inslag, type, label }:
 *       bevestiging: { a: 55, paal: { ontvang: 70, inslag: 35, type, label }, balk: { … } }
 *     Zonder bevestiging doet het ontwerp het zelf (bv. door de paal in de korbeel + een hoekijzer aan de balk).
 * Geeft { deel, h45, punt(dir, k) } terug.
 */
export function korbeel(b, { naam = 'Korbeel', maat, hoek, paal, balk, r, n, breedte = undefined, opmerking = 'beide uiteinden 45°', extra = {}, bevestiging = null }) {
  const h45 = (breedte ?? parseMaat(maat).w) * Math.SQRT2;
  const punt = (dir, k) => add(hoek, mul(dir, k));
  const poly = [punt(paal, r), punt(paal, r - h45), punt(balk, r - h45), punt(balk, r)];
  const deel = b.deel({ naam, doorsnede: maat, poly, n, as: norm(sub(balk, paal)), lengte: r * Math.SQRT2, hoekA: 45, hoekB: 45, opmerking, ...extra });
  if (bevestiging) {
    const { a = 45, k = 45, spreid = [0], paal: sp, balk: sb } = bevestiging, t = parseMaat(maat).t;
    const op = (langs, l1, dwars, l2, dy) => add(add(punt(langs, l1), mul(dwars, l2)), mul(n, t / 2 + dy));
    for (const dy of spreid) {
      b.schroef({ ...sp, pos: op(paal, r - a, balk, k, dy), dir: mul(balk, -1), door: k });
      b.schroef({ ...sb, pos: op(balk, r - a, paal, k, dy), dir: mul(paal, -1), door: k });
    }
  }
  return { deel, h45, punt };
}
