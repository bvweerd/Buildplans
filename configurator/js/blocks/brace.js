// Schuine verbindingen (schuine-verbinding-les in CLAUDE.md): elk schuin stuk ligt met beide eindvlakken volledig aan.
//  - schoor:  diagonaal tussen twee klampen/regels in een vlak (Z-deur, staldeur, hek);
//  - korbeel: 45° in de hoek tussen paal en balk (A-frame, pergola, stelling, console), haaks op beide afgezaagd.
import { add, mul, sub, norm, clip } from '../core/geo.js';
import { parseSize } from '../core/catalogue.js';

/**
 * Schoor tussen twee klampen/regels in een vlak (Z-deur, staldeur, hek): de hartlijn loopt van de binnenhoek
 * onder (u0, v0) naar de binnenhoek boven (u1, v1); de uiteinden zijn zó afgezaagd dat de schoor met een vlakke
 * snede óp de klamp drukt (geen puntcontact) en met een korte haakse neus gelijk ligt met het eind van de klamp.
 *   A: assen (u = langs de klamp, v = dikte-richting, z = omhoog); (u0, v0)/(u1, v1) = (u, z) van de binnenhoeken
 *   vlak: v van de achterkant van de schoor (hij wordt in +v geëxtrudeerd); maat: doorsnede (bv. '22x95')
 * Geeft { deel, hart(u) → v } terug (hart: hartlijn, voor de schroefposities).
 */
export function brace(A, { name = 'Brace', size, u0, v0, u1, v1, surface = 0, remark = undefined, extra = {} }) {
  const { t, w } = parseSize(size);
  const L = Math.hypot(u1 - u0, v1 - v0), d = [(u1 - u0) / L, (v1 - v0) / L], m = [-d[1], d[0]], e = 2 * w;
  const P = (p, s, r) => [p[0] + d[0] * s + m[0] * r, p[1] + d[1] * s + m[1] * r];
  let poly = [P([u0, v0], -e, -w / 2), P([u1, v1], e, -w / 2), P([u1, v1], e, w / 2), P([u0, v0], -e, w / 2)];
  const ua = Math.min(u0, u1), ub = Math.max(u0, u1);
  poly = clip(poly, [0, -1], -v0); poly = clip(poly, [0, 1], v1); poly = clip(poly, [-1, 0], -ua); poly = clip(poly, [1, 0], ub);
  const s = poly.map((p) => (p[0] - u0) * d[0] + (p[1] - v0) * d[1]);
  const corner = Math.atan2(Math.abs(v1 - v0), Math.abs(u1 - u0));
  const part = A.b.part({
    name, section: size, poly: poly.map(([u, z]) => A.p(u, surface, z)), n: norm(A.d(0, 1, 0)), as: norm(A.d(d[0], 0, d[1])),
    length: Math.max(...s) - Math.min(...s), angleA: +(90 - (corner * 180) / Math.PI).toFixed(1), angleB: +(90 - (corner * 180) / Math.PI).toFixed(1),
    remark: remark ?? 'ends: flat cut pressing on the ledge + short square nose flush with the end of the ledge', ...extra,
  });
  return { part, t, w, centre: (u) => v0 + ((u - u0) / (u1 - u0)) * (v1 - v0) };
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
export function knee(b, { name = 'Knee brace', size, corner, post, beam, r, n, width = undefined, remark = 'both ends 45°', extra = {}, fastening = null }) {
  const h45 = (width ?? parseSize(size).w) * Math.SQRT2;
  const point = (dir, k) => add(corner, mul(dir, k));
  const poly = [point(post, r), point(post, r - h45), point(beam, r - h45), point(beam, r)];
  const part = b.part({ name, section: size, poly, n, as: norm(sub(beam, post)), length: r * Math.SQRT2, angleA: 45, angleB: 45, remark, ...extra });
  if (fastening) {
    const { a = 45, k = 45, spread = [0], post: sp, beam: sb } = fastening, t = parseSize(size).t;
    const at = (along, l1, cross, l2, dy) => add(add(point(along, l1), mul(cross, l2)), mul(n, t / 2 + dy));
    for (const dy of spread) {
      b.screw({ ...sp, pos: at(post, r - a, beam, k, dy), dir: mul(beam, -1), through: k });
      b.screw({ ...sb, pos: at(beam, r - a, post, k, dy), dir: mul(post, -1), through: k });
    }
  }
  return { part, h45, point };
}
