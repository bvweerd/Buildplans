// Herkenbare vormen voor ijzerwaren (alleen weergave): de positie/maat op de tekening komt van het
// hoofdplaatje in b.beslag; hier komen er knoppen, pennen, beugels en ringen bij.
import { add, sub, mul, norm, cross, dot } from './geo.js';

const METAAL = '#4a4a4a', DONKER = '#2b2b2b';

/** Prisma: veelhoek (punten) geëxtrudeerd langs n over t mm. */
function prisma(b, naam, poly, n, t, kleur = METAAL) {
  const as = norm(sub(poly[1], poly[0]));
  return b.bekleding({ naam, poly, n, as, t, kleur, kg: 0, beslag: { id: 'vorm', label: naam, vorm: true } });
}
/** Cilinder (12-hoek) met as a vanaf punt p, straal r, lengte L. */
function cilinder(b, naam, p, a, r, L, kleur = METAAL) {
  const A = norm(a), u = norm(Math.abs(A[2]) < 0.9 ? cross(A, [0, 0, 1]) : cross(A, [1, 0, 0])), v = cross(A, u);
  const poly = Array.from({ length: 12 }, (_, i) => add(p, add(mul(u, r * Math.cos((i * Math.PI) / 6)), mul(v, r * Math.sin((i * Math.PI) / 6)))));
  return prisma(b, naam, poly, A, L, kleur);
}
/** Rechthoekig blok: middelpunt c (op het grondvlak), lengte-as a, breedte-as w, normaal n, maten l × br × t. */
function blokje(b, naam, c, a, n, l, br, t, kleur = METAAL) {
  const A = norm(a), N = norm(n), W = cross(N, A);
  const P = (s1, s2) => add(c, add(mul(A, (s1 * l) / 2), mul(W, (s2 * br) / 2)));
  return prisma(b, naam, [P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)], N, t, kleur);
}

/** Voegt de vorm toe bij een beslag-item e = {id, pos, n, as, maat, draaias, pen}. */
export function beslagVorm(b, e) {
  const { id, pos, n, as, maat } = e, [l, w, t] = maat, top = add(pos, mul(n, t));
  const W = cross(n, as);
  // schroefkoppen (verzonken, Ø8) op het blad: u langs de lengte-as, v dwars
  const koppen = (lijst) => { for (const [u, v] of lijst) cilinder(b, 'schroefkop', add(top, add(mul(as, u), mul(W, v))), n, 4, 0.8, '#777'); };
  if (id === 'poeranker40' || id === 'poeranker65') koppen([[-l * 0.25, -w * 0.25], [-l * 0.25, w * 0.25], [l * 0.25, -w * 0.25], [l * 0.25, w * 0.25]]);
  if (id === 'vinkel70' || id === 'vinkel40') koppen([[-l * 0.1, 0], [l * 0.25, 0]]);                       // been: hoek bij u = −l/2
  if (['gangjarn75', 'dorrgangjarn', 'fonstergangjarn'].includes(id)) koppen([[-l * 0.3, 0], [0, 0], [l * 0.3, 0]]);
  if (id === 'tgangjarn') koppen([[-l * 0.35, 0], [0, 0], [l * 0.35, 0]]);
  if (['overfallshake', 'skjutregel', 'kantregel', 'stormhake', 'klapkonsol', 'fotplatta', 'hjul', 'innerlas', 'ytterlas'].includes(id)) koppen([[-l * 0.4, 0], [l * 0.4, 0]]);
  switch (id) {
    case 'gangjarn75': case 'dorrgangjarn': case 'fonstergangjarn': case 'tgangjarn': {
      // scharnierknop (pen) langs de draaias, op de pen-positie (meestal de rand van deur/deksel)
      const a = e.draaias ?? as, p = e.pen ?? pos, L = id === 'tgangjarn' ? Math.min(80, w * 2) : Math.min(l, 100);
      cilinder(b, 'scharnierpen', add(add(p, mul(n, t)), mul(a, -L / 2)), a, id === 'dorrgangjarn' ? 7 : 5, L, DONKER);
      if (id === 'tgangjarn') {
        // kort blad van de T op het andere deel (aan de andere kant van de pen)
        const r = norm(sub(pos, p)), achter = dot(r, r) > 0.5 ? mul(r, -1) : mul(as, -1);
        blokje(b, 'T-scharnier (kort blad)', add(p, mul(achter, 35)), a, n, 90, 70, t);
      }
      break;
    }
    case 'dorrgrepp': {
      // beugelgreep: staaf op twee voetjes, 30 mm van het vlak
      for (const s of [-1, 1]) cilinder(b, 'greep voet', add(top, mul(as, (s * l) / 2.6)), n, 5, 28, DONKER);
      cilinder(b, 'greep', add(add(top, mul(n, 28)), mul(as, -l / 2.2)), as, 6, l / 1.1, DONKER);
      break;
    }
    case 'innerlas': case 'ytterlas': {
      // langschild + kruk (horizontaal, naar de scharnierkant toe weg) + cilinder bij buitendeur
      const z = add(top, mul(as, l * 0.12));
      cilinder(b, 'kruk hals', z, n, 8, 45, DONKER);
      const richting = norm(cross(as, n));
      cilinder(b, 'kruk', add(add(z, mul(n, 45)), mul(richting, -10)), richting, 8, 120, DONKER);
      if (id === 'ytterlas') cilinder(b, 'cilinderslot', add(top, mul(as, -l * 0.24)), n, 11, 6, '#b08d3c');
      break;
    }
    case 'spanjolett': {
      const richting = norm(cross(as, n));
      cilinder(b, 'raamkruk hals', top, n, 7, 30, DONKER);
      cilinder(b, 'raamkruk', add(top, mul(n, 30)), as, 7, 90, DONKER);
      void richting;
      break;
    }
    case 'stormhake': {
      cilinder(b, 'stormhaak staaf', add(top, mul(as, -l / 2)), as, 3, l, DONKER);
      cilinder(b, 'oogje', add(top, mul(as, l / 2)), n, 6, 15, DONKER);
      break;
    }
    case 'skjutregel': case 'kantregel': {
      cilinder(b, 'grendel', add(top, mul(as, -l / 2)), as, 5, l + 25, DONKER);
      cilinder(b, 'grendelknop', top, n, 5, 18, DONKER);
      break;
    }
    case 'overfallshake': {
      cilinder(b, 'hangslotoog', add(top, mul(as, l * 0.35)), n, 9, 20, DONKER);
      break;
    }
    case 'lyftogla': {
      // oogbout: ring van 8 segmentjes in het vlak (n, as)
      const R = 20, c = add(pos, mul(n, 8 + R));
      for (let i = 0; i < 8; i++) {
        const h0 = (i * Math.PI) / 4, h1 = ((i + 1) * Math.PI) / 4;
        const p0 = add(c, add(mul(n, R * Math.cos(h0)), mul(as, R * Math.sin(h0)))), p1 = add(c, add(mul(n, R * Math.cos(h1)), mul(as, R * Math.sin(h1))));
        cilinder(b, 'oog', p0, sub(p1, p0), 4, Math.hypot(...sub(p1, p0)), DONKER);
      }
      cilinder(b, 'oogbout hals', pos, n, 6, 8, DONKER);
      break;
    }
    case 'hjul': {
      // plaat + vork + wiel (Ø50)
      const r = 25, wiel = add(pos, mul(n, 75 - r));        // zwenkwiel Ø50, totale hoogte ± 75
      for (const s of [-1, 1]) blokje(b, 'wielvork', add(add(pos, mul(n, 6)), mul(W, (s * 14))), as, W, 40, 1, 3, DONKER) && prisma(b, 'wielvork', [add(pos, add(mul(W, s * 14), mul(as, -15))), add(pos, add(mul(W, s * 14), mul(as, 15))), add(add(pos, mul(n, 75 - r)), add(mul(W, s * 14), mul(as, 8))), add(add(pos, mul(n, 75 - r)), add(mul(W, s * 14), mul(as, -8)))], W, 3, DONKER);
      cilinder(b, 'wiel', add(wiel, mul(W, -10)), W, r, 20, '#1d1d1d');
      break;
    }
    case 'krok': {
      // kapstokhaak: arm schuin omhoog + knop
      cilinder(b, 'haak arm', add(top, mul(as, -10)), norm(add(n, mul(as, 0.6))), 4, 55, DONKER);
      cilinder(b, 'haak knop', add(add(top, mul(n, 47)), mul(as, 18)), as, 7, 6, DONKER);
      break;
    }
    case 'klapkonsol': {
      // L-console: tweede been onder het blad
      blokje(b, 'console arm', add(pos, mul(as, l / 2)), mul(n, 1), as, 250, w, 4);
      break;
    }
    case 'poeranker40': case 'poeranker65': {
      // staand been op het hout (maat), liggend been van 90 op de poer aan de onderrand (as of dwars daarop omhoog)
      const opAs = Math.abs(as[2]) >= Math.abs(W[2]), op = opAs ? mul(as, Math.sign(as[2])) : mul(W, Math.sign(W[2]));
      blokje(b, 'ankerbeen op de poer', add(add(pos, mul(op, -(opAs ? l : w) / 2)), mul(n, 45)), n, op, 90, opAs ? w : l, t);
      break;
    }
    case 'fotplatta': {
      for (const s of [-1, 1]) blokje(b, 'voetplaat wang', add(pos, mul(W, (s * l) / 2 - s * 3)), mul(n, -1), W, w, 150, 4);
      break;
    }
    default: break;
  }
}
