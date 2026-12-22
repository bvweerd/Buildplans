// Inklapbare zaagbokken (set): per bok twee gelijke helften – bovenregel, twee poten aan de buitenkant en een
// onderregel – die bovenop met twee scharnieren op de nok draaien. Open staan de helften onder 2 × 15°; een lijn
// door de onderregels begrenst de spreiding. Dicht liggen de binnenvlakken plat tegen elkaar (± 180 mm dik).
// Bovenkant van regels en poten afgeschuind, zodat de bok open een vlakke bovenkant heeft.
import { add, mul } from '../core/geo.js';
import { finishParameter } from '../blocks/parameters.js';
import { hinge } from '../blocks/lid.js';

export default {
  id: 'foldingSawhorse',
  category: 'Workshop',
  name: 'Folding sawhorses (set)',
  sv: 'Fällbara sågbockar',
  outside: false,
  description: 'Set of folding sawhorses of 45 × 95: two halves per trestle, hinged together at the top, legs on the outside and a cord to limit the spread. Stores flat against the wall.',
  parameters: [
    { id: 'length', label: 'Length', group: 'Dimensions', type: 'number', unit: 'mm', min: 600, max: 1500, step: 50, defaultValue: 900 },
    { id: 'height', label: 'Height', group: 'Dimensions', type: 'number', unit: 'mm', min: 600, max: 900, step: 10, defaultValue: 750, hint: 'sawing height ± palm of the hand just below the hip' },
    { id: 'count', label: 'Number of trestles', group: 'Dimensions', type: 'number', min: 1, max: 2, step: 1, defaultValue: 2 },
    finishParameter('none'),
  ],
  groups: () => ['structural'],
  fixMat: () => 'galvanised',

  build(p, b) {
    const L = p.length, H = p.height, phi = (15 * Math.PI) / 180, sf = Math.sin(phi), cf = Math.cos(phi), tf = Math.tan(phi);
    const T = 45, W = 95;                                // alles 45 × 95
    const head = 80;                                      // bovenregel steekt 80 mm voorbij de poten (afgeschuinde koppen)
    if (L - 2 * head - 2 * W < 250) { b.message('error', 'Too short for two legs with a bottom rail between them.'); b.abort(); return; }
    const xLeg = [-L / 2 + head, L / 2 - head - W];      // linkerkant van elke poot
    const vLower = (H - 220) / cf;                       // onderregel: onderkant ± 220 mm boven de vloer (langs de poot)
    const yTrestle = (k) => (k - (p.count - 1) / 2) * 900;

    for (let k = 0; k < p.count; k++) {
      if (k > 0) b.newOnesUnit();                      // tweede bok: eigen samenhang
      const y0 = yTrestle(k);
      const nPoints = [];
      b.begin('Trestle', 'two halves on top with 2 hinges on the ridge, spreader cord through the lower rails');
      for (const s of [-1, 1]) {
        // lokaal: u langs x, v langs de helft omlaag vanaf de nok, w naar buiten (loodrecht op de helft)
        const d = [0, s * sf, -cf], n = [0, s * cf, s * sf];
        const P = (u, v, w) => add(add([u, y0, H], mul(d, v)), mul(n, w));
        const lowerThan = (v) => mul(d, v);                  // verschuiving van de buitenste hoekpunten (horizontale snede)
        b.begin('Half', 'top rail + 2 legs on the outside + bottom rail, screwed from inside (2 per crossing)');
        // bovenregel: binnenvlak door de nok, bovenkant horizontaal afgeschuind, koppen onder 45° afgeschuind
        const kr = 25;
        const rPoly = [P(-L / 2, 0, 0), P(L / 2, 0, 0), P(L / 2, W - kr, 0), P(L / 2 - kr, W, 0), P(-L / 2 + kr, W, 0), P(-L / 2, W - kr, 0)];
        b.part({ name: 'Top rail', visible: 'upper', section: '45x95', poly: rPoly, n, as: [1, 0, 0], length: L, translate: [lowerThan(T * tf), lowerThan(T * tf), [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], remark: 'chamfer the top 15° (circular saw angled); bottom corners of the ends chamfered 45°' });
        // poten aan de buitenkant van de bovenregel, boven en onder horizontaal afgezaagd (15°)
        const vt = T * tf, vb = (H + T * sf) / cf;
        for (const x0 of xLeg) {
          const poly = [P(x0, vt, T), P(x0 + W, vt, T), P(x0 + W, vb, T), P(x0, vb, T)];
          b.part({ name: 'Leg', section: '45x95', poly, n, as: d, length: vb - vt + T * tf, angleA: 15, angleB: 15, translate: [lowerThan(T * tf), lowerThan(T * tf), lowerThan(T * tf), lowerThan(T * tf)], remark: 'both ends parallel at 15° (horizontal when installed)' });
          for (const v of [30, 70]) b.screw({ pos: P(x0 + W / 2, v, 0), dir: n, through: T, receive: T, insertion: 35, type: 'structuralScrew6', label: 'top rail–leg (from inside)' });
        }
        // onderregel tegen de binnenkant van de poten, in het vlak van de bovenregel
        const xa = xLeg[0], xb = xLeg[1] + W;
        b.part({ name: 'Bottom rail', section: '45x95', poly: [P(xa, vLower - W, 0), P(xb, vLower - W, 0), P(xb, vLower, 0), P(xa, vLower, 0)], n, as: [1, 0, 0], length: xb - xa });
        for (const x0 of xLeg) for (const v of [vLower - 70, vLower - 25]) b.screw({ pos: P(x0 + W / 2, v, 0), dir: n, through: T, receive: T, insertion: 35, type: 'structuralScrew6', label: 'bottom rail–leg (from inside)' });
        b.end();
        // gat voor de spreidlijn midden in de onderregel
        const g = P(0, vLower - W / 2, 0);
        b.hole({ pos: g, dir: n, d: 10, L: T, label: 'hole Ø10 for the spreader cord (knot on the outside)' });
        nPoints.push(add(g, mul(n, T)));
      }
      // scharnieren op de vlakke bovenkant, pen op de nok
      for (const x of [xLeg[0] + W / 2, xLeg[1] + W / 2]) hinge(b, { pos: [x, y0, H], n: [0, 0, 1], as: [0, 1, 0], hingeAxis: [1, 0, 0], group: `trestle ${k + 1}`, explanation: 'pin exactly on the ridge; boards on the chamfered top' });
      b.chain(nPoints);                                // spreidlijn tussen de onderregels
      b.end();
    }
    const spread = 2 * ((H - 220) * tf + T / cf);
    b.article('cord6', 1, `spreader cord per trestle ± ${Math.round((spread + 300) / 10)} cm (with knots); remainder as spare`);

    // ---- sterkte ----
    const span = xLeg[1] - xLeg[0] - W;
    b.bending({ name: 'Top rails (2 × 45 × 95, 150 kg in the middle)', L: span + W, t: W, w: T, n: 2, P: 1500 });

    // ---- maten en info ----
    const y0 = yTrestle(0), yb = (H + T * sf) * tf + 2 * T / cf;
    b.size('front', [-L / 2, y0, H], [L / 2, y0, H], 'h', 'upper', 0);
    b.size('front', [xLeg[0], y0, 0], [xLeg[1] + W, y0, 0], 'h', 'lower', 0);
    b.size('front', [-L / 2, y0, 0], [-L / 2, y0, H], 'v', 'left', 0);
    b.size('side', [0, y0 - yb, 0], [0, y0 + yb, 0], 'h', 'lower', 0);
    b.infoLine('Open', `${L} × ${Math.round(2 * yb)} × ${H} mm (halves at 2 × 15°)`);
    b.infoLine('Folded', `${L} × ± ${2 * 2 * T} × ${H + 20} mm`);
    b.message('info', 'Do not load the trestle with more than ± 150 kg and set it on a level floor. Knot the cord so that the legs at the bottom are exactly as far apart as in the drawing.');

    b.step('For each half cut the top rail, 2 legs and the lower rail (cut-list). Cut the legs at both ends parallel at 15°, chamfer the top of the top rail 15° and the bottom corners of the ends 45°.');
    b.step('Lay the top rail and the lower rail with the inner face down, lay the legs on them and screw from inside through the rails into the legs (2 screws per crossing, pre-drill). Check for square with the diagonals.');
    b.step('Set two halves with the inner faces against each other and the tops flush; screw the hinges on top, with the pin exactly on the ridge.');
    b.step('Open the trestle until the legs have the right spread at the bottom, pass the cord through the holes in the lower rails and knot it on the outside.');
  },
};
