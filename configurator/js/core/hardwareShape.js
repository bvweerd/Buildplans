// Herkenbare vormen voor ijzerwaren (alleen weergave): de positie/maat op de tekening komt van het
// hoofdplaatje in b.beslag; hier komen er knoppen, pennen, beugels en ringen bij.
import { add, sub, mul, norm, cross, dot } from './geo.js';

const METAL = '#4a4a4a', DARK = '#2b2b2b';

/** Prisma: veelhoek (punten) geëxtrudeerd langs n over t mm. */
function prism(b, name, poly, n, t, colour = METAL) {
  const as = norm(sub(poly[1], poly[0]));
  return b.cladding({ name, poly, n, as, t, colour, kg: 0, hardware: { id: 'shape', label: name, shape: true } });
}
/** Cilinder (12-hoek) met as a vanaf punt p, straal r, lengte L. */
function cylinder(b, name, p, a, r, L, colour = METAL) {
  const A = norm(a), u = norm(Math.abs(A[2]) < 0.9 ? cross(A, [0, 0, 1]) : cross(A, [1, 0, 0])), v = cross(A, u);
  const poly = Array.from({ length: 12 }, (_, i) => add(p, add(mul(u, r * Math.cos((i * Math.PI) / 6)), mul(v, r * Math.sin((i * Math.PI) / 6)))));
  return prism(b, name, poly, A, L, colour);
}
/** Rechthoekig blok: middelpunt c (op het grondvlak), lengte-as a, breedte-as w, normaal n, maten l × br × t. */
function smallBlock(b, name, c, a, n, l, br, t, colour = METAL) {
  const A = norm(a), N = norm(n), W = cross(N, A);
  const P = (s1, s2) => add(c, add(mul(A, (s1 * l) / 2), mul(W, (s2 * br) / 2)));
  return prism(b, name, [P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)], N, t, colour);
}

/** Voegt de vorm toe bij een beslag-item e = {id, pos, n, as, maat, draaias, pen}. */
export function hardwareShape(b, e) {
  const { id, pos, n, as, size } = e, [l, w, t] = size, top = add(pos, mul(n, t));
  const W = cross(n, as);
  // schroefkoppen (verzonken, Ø8) op het blad: u langs de lengte-as, v dwars
  const heads = (list) => { for (const [u, v] of list) cylinder(b, 'screwHead', add(top, add(mul(as, u), mul(W, v))), n, 4, 0.8, '#777'); };
  if (id === 'footingAnchor40' || id === 'footingAnchor65') heads([[-l * 0.25, -w * 0.25], [-l * 0.25, w * 0.25], [l * 0.25, -w * 0.25], [l * 0.25, w * 0.25]]);
  if (id === 'bracket70' || id === 'bracket40') heads([[-l * 0.1, 0], [l * 0.25, 0]]);                       // been: hoek bij u = −l/2
  if (['hinge75', 'exteriorHinge', 'windowHinge'].includes(id)) heads([[-l * 0.3, 0], [0, 0], [l * 0.3, 0]]);
  if (id === 'teeHinge') heads([[-l * 0.35, 0], [0, 0], [l * 0.35, 0]]);
  if (['overfallshake', 'towerBolt', 'edgeRail', 'cabinHook', 'foldingConsole', 'footPad', 'castor', 'innerSplice', 'rimLock'].includes(id)) heads([[-l * 0.4, 0], [l * 0.4, 0]]);
  switch (id) {
    case 'hinge75': case 'exteriorHinge': case 'windowHinge': case 'teeHinge': {
      // scharnierknop (pen) langs de draaias, op de pen-positie (meestal de rand van deur/deksel)
      const a = e.hingeAxis ?? as, p = e.pin ?? pos, L = id === 'teeHinge' ? Math.min(80, w * 2) : Math.min(l, 100);
      cylinder(b, 'hingePin', add(add(p, mul(n, t)), mul(a, -L / 2)), a, id === 'exteriorHinge' ? 7 : 5, L, DARK);
      if (id === 'teeHinge') {
        // kort blad van de T op het andere deel (aan de andere kant van de pen)
        const r = norm(sub(pos, p)), rear = dot(r, r) > 0.5 ? mul(r, -1) : mul(as, -1);
        smallBlock(b, 'T-hinge (short leaf)', add(p, mul(rear, 35)), a, n, 90, 70, t);
      }
      break;
    }
    case 'pullHandle': {
      // beugelgreep: staaf op twee voetjes, 30 mm van het vlak
      for (const s of [-1, 1]) cylinder(b, 'handle foot', add(top, mul(as, (s * l) / 2.6)), n, 5, 28, DARK);
      cylinder(b, 'handle', add(add(top, mul(n, 28)), mul(as, -l / 2.2)), as, 6, l / 1.1, DARK);
      break;
    }
    case 'innerSplice': case 'rimLock': {
      // langschild + kruk (horizontaal, naar de scharnierkant toe weg) + cilinder bij buitendeur
      const z = add(top, mul(as, l * 0.12));
      cylinder(b, 'handle neck', z, n, 8, 45, DARK);
      const direction = norm(cross(as, n));
      cylinder(b, 'stool', add(add(z, mul(n, 45)), mul(direction, -10)), direction, 8, 120, DARK);
      if (id === 'rimLock') cylinder(b, 'cylinderLock', add(top, mul(as, -l * 0.24)), n, 11, 6, '#b08d3c');
      break;
    }
    case 'espagnolette': {
      const direction = norm(cross(as, n));
      cylinder(b, 'window handle neck', top, n, 7, 30, DARK);
      cylinder(b, 'windowHandle', add(top, mul(n, 30)), as, 7, 90, DARK);
      void direction;
      break;
    }
    case 'cabinHook': {
      cylinder(b, 'cabin hook rod', add(top, mul(as, -l / 2)), as, 3, l, DARK);
      cylinder(b, 'eyelet', add(top, mul(as, l / 2)), n, 6, 15, DARK);
      break;
    }
    case 'towerBolt': case 'edgeRail': {
      cylinder(b, 'boltLatch', add(top, mul(as, -l / 2)), as, 5, l + 25, DARK);
      cylinder(b, 'boltKnob', top, n, 5, 18, DARK);
      break;
    }
    case 'overfallshake': {
      cylinder(b, 'padlockEye', add(top, mul(as, l * 0.35)), n, 9, 20, DARK);
      break;
    }
    case 'liftingEye': {
      // oogbout: ring van 8 segmentjes in het vlak (n, as)
      const R = 20, c = add(pos, mul(n, 8 + R));
      for (let i = 0; i < 8; i++) {
        const h0 = (i * Math.PI) / 4, h1 = ((i + 1) * Math.PI) / 4;
        const p0 = add(c, add(mul(n, R * Math.cos(h0)), mul(as, R * Math.sin(h0)))), p1 = add(c, add(mul(n, R * Math.cos(h1)), mul(as, R * Math.sin(h1))));
        cylinder(b, 'eye', p0, sub(p1, p0), 4, Math.hypot(...sub(p1, p0)), DARK);
      }
      cylinder(b, 'eye bolt neck', pos, n, 6, 8, DARK);
      break;
    }
    case 'castor': {
      // plaat + vork + wiel (Ø50)
      const r = 25, wheel = add(pos, mul(n, 75 - r));        // zwenkwiel Ø50, totale hoogte ± 75
      for (const s of [-1, 1]) smallBlock(b, 'wheelFork', add(add(pos, mul(n, 6)), mul(W, (s * 14))), as, W, 40, 1, 3, DARK) && prism(b, 'wheelFork', [add(pos, add(mul(W, s * 14), mul(as, -15))), add(pos, add(mul(W, s * 14), mul(as, 15))), add(add(pos, mul(n, 75 - r)), add(mul(W, s * 14), mul(as, 8))), add(add(pos, mul(n, 75 - r)), add(mul(W, s * 14), mul(as, -8)))], W, 3, DARK);
      cylinder(b, 'wheel', add(wheel, mul(W, -10)), W, r, 20, '#1d1d1d');
      break;
    }
    case 'hookSmall': {
      // kapstokhaak: arm schuin omhoog + knop
      cylinder(b, 'hook arm', add(top, mul(as, -10)), norm(add(n, mul(as, 0.6))), 4, 55, DARK);
      cylinder(b, 'hook knob', add(add(top, mul(n, 47)), mul(as, 18)), as, 7, 6, DARK);
      break;
    }
    case 'foldingConsole': {
      // L-console: tweede been onder het blad
      smallBlock(b, 'bracket arm', add(pos, mul(as, l / 2)), mul(n, 1), as, 250, w, 4);
      break;
    }
    case 'footingAnchor40': case 'footingAnchor65': {
      // staand been op het hout (maat), liggend been van 90 op de poer aan de onderrand (as of dwars daarop omhoog)
      const atAs = Math.abs(as[2]) >= Math.abs(W[2]), at = atAs ? mul(as, Math.sign(as[2])) : mul(W, Math.sign(W[2]));
      smallBlock(b, 'anchor leg on the footing', add(add(pos, mul(at, -(atAs ? l : w) / 2)), mul(n, 45)), n, at, 90, atAs ? w : l, t);
      break;
    }
    case 'footPad': {
      for (const s of [-1, 1]) smallBlock(b, 'post base cheek', add(pos, mul(W, (s * l) / 2 - s * 3)), mul(n, -1), W, w, 150, 4);
      break;
    }
    default: break;
  }
}
