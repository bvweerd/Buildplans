// Pergola en spaljé (latwerk met afdeklijst).
import { inside as insidePart, clip, norm } from '../core/geo.js';
import { knee } from '../blocks/brace.js';
import { WOOD_OUTSIDE, WOOD_OUTSIDE_PANEL, finishParameter, fixMatParameter, number, speciesParameter } from '../blocks/parameters.js';

// ===================================================================== pergola
export const pergola = { // #35
  id: 'pergola', name: 'Pergola', sv: 'Pergola', category: 'Garden & patio', outside: true,
  description: 'Free-standing pergola: posts 95×95, double top beams 45×195 on either side of the posts (carriage bolts), joists 45×145 on top, knee braces of 45° against racking.',
  parameters: [
    { id: 'length', label: 'Length', group: 'Dimensions', type: 'number', unit: 'mm', min: 2000, max: 5000, step: 50, defaultValue: 3000 },
    { id: 'depth', label: 'Depth', group: 'Dimensions', type: 'number', unit: 'mm', min: 1800, max: 3600, step: 50, defaultValue: 2800 },
    { id: 'height', label: 'Clear height', group: 'Dimensions', type: 'number', unit: 'mm', min: 2100, max: 2700, step: 10, defaultValue: 2300 },
    { id: 'joistDistance', label: 'Joist spacing', group: 'Dimensions', type: 'number', unit: 'mm', min: 300, max: 800, step: 10, defaultValue: 500 },
    speciesParameter(WOOD_OUTSIDE), fixMatParameter('hotDipGalvanised'),
    finishParameter('none'),
  ],
  groups: (p) => WOOD_OUTSIDE[p.material].groups,
  build(p, b) {
    const L = p.length, D = p.depth, Hv = p.height;
    const post = '95x95', pw = 95, beam = '45x195', joist = '45x145', brace = '45x95';
    const zP = Hv;                                           // onderkant bovenbalken
    const hb = 195, zT = zP + hb;                            // palen lopen door tot de bovenkant van de balken
    const nField = Math.max(1, Math.ceil((L - 2 * pw) / 3200));
    const xs = Array.from({ length: nField + 1 }, (_, i) => -L / 2 + 300 + (i * (L - 600 - pw)) / nField);
    const ys = [-D / 2 + 300, D / 2 - 300 - pw];
    // dubbele bovenbalk: aan weerszijden van de palen, met 2 slotbouten M10 door balk–paal–balk (zoals een timmerman
    // een pergola bouwt; geen hoekijzers). Korbelen van paalhout tussen de twee balken, ook gebout.
    const bolt = (pos, dir, label) => b.bolt({ pos, dir, clamp: 45 + pw + 45, d: 10, label });
    for (const y0 of ys) {
      b.begin('Long frame', `posts + 2 beams ${beam.replace('x', ' × ')} on both sides, carriage bolts M10; knee braces between them (assemble on the ground, then raise)`);
      for (const x0 of xs) b.block({ name: 'Post', section: post, min: [x0, y0, 0], max: [x0 + pw, y0 + pw, zT], remark: 'top flush with the beams; chamfer the end grain slightly (water)' });
      for (const [yb, name] of /** @type {[number, string][]} */ ([[y0 - 45, 'Top beam'], [y0 + pw, 'Top beam']])) b.block({ name, section: beam, chamfer: { direction: [0, 0, -1], size: 60 }, min: [-L / 2, yb, zP], max: [L / 2, yb + 45, zT], remark: 'finish the ends angled or rounded' });
      for (const x0 of xs) for (const z of [zP + 45, zT - 70]) bolt([x0 + pw / 2, y0 - 45, z], [0, 1, 0], 'beam–post–beam');
      // korbelen in het XZ-vlak naar beide kanten van elke paal (waar de balk doorloopt), 95 × 95 tussen de balken
      for (const x0 of xs) for (const side of [-1, 1]) {
        const xFace = side > 0 ? x0 + pw : x0;
        // reikwijdte: tot 650, maar twee korbelen in één veld raken elkaar niet
        const reach = Math.min(650, ((L - 600 - pw) / nField - pw) / 2 - 40), h45 = pw * Math.SQRT2;
        if ((side < 0 && xFace - reach - 100 < -L / 2) || (side > 0 && xFace + reach + 100 > L / 2)) continue;
        const P = (dx, z) => [xFace + side * dx, y0, z];
        knee(b, { name: 'Knee brace (brace)', size: post, corner: P(0, zT), post: [0, 0, -1], beam: [side, 0, 0], r: reach, n: [0, 1, 0], remark: 'post timber; one end vertical, one horizontal (flush with the top of the beam)' });
        b.screw({ pair: true, pos: [side > 0 ? x0 : x0 + pw, y0 + pw / 2, zT - reach + h45 / 2], dir: [side, 0, 0], through: pw, receive: 80, insertion: 60, type: 'structuralScrew6', label: 'post–knee brace' });
        bolt([xFace + side * (reach - h45 / 2 - 80), y0 - 45, zT - 80], [0, 1, 0], 'beam–knee brace–beam');
      }
      b.end();
    }
    // dwarsregel per palenrij (portaal) + korbelen in het dwarsvlak: stijfheid in de diepte
    const yi0 = ys[0] + pw + 45, yi1 = ys[1] - 45;
    for (const x0 of xs) {
      const xr = x0 + (pw - 45) / 2, zd = zP - 145;
      b.block({ name: 'Cross rail', section: joist, min: [xr, ys[0] + pw, zd], max: [xr + 45, ys[1], zP] });
      for (const [yy, d] of [[ys[0], 1], [ys[1] + pw, -1]]) for (const dz of [-35, 35]) b.screw({ pos: [x0 + pw / 2, yy, zd + 72.5 + dz], dir: [0, d, 0], through: pw, receive: 80, insertion: 45, type: 'structuralScrew6', label: 'post–cross rail' });
      for (const side of [1, -1]) {
        const yFace = side > 0 ? ys[0] + pw : ys[1];
        const reach = 450, bs = 95, h45 = bs * Math.SQRT2;
        const Q = (dy, z) => [xr, yFace + side * dy, z];
        knee(b, { name: 'Transverse knee brace', size: brace, corner: Q(0, zd), post: [0, 0, -1], beam: [0, side, 0], r: reach, n: [1, 0, 0], remark: 'one end vertical, one horizontal' });
        b.screw({ pos: [xr + 22.5, side > 0 ? ys[0] : ys[1] + pw, zd - reach + h45 / 2], dir: [0, side, 0], through: pw, receive: 80, insertion: 45, type: 'structuralScrew6', label: 'post–knee brace' });
        // bovenaan van boven door de dwarsregel in het korbeel (vóór de liggers erop gaan)
        b.screw({ pos: [xr + 22.5, yFace + side * (reach - h45 / 2), zP], dir: [0, 0, -1], through: 145, receive: 80, insertion: 50, type: 'structuralScrew6', label: 'cross rail–knee brace (from above)' });
      }
    }
    void yi0; void yi1;
    // liggers dwars op de balken
    const nL = Math.max(2, Math.floor((L - 45) / p.joistDistance) + 1);
    for (let i = 0; i < nL; i++) {
      const x0 = -L / 2 + (i * (L - 45)) / (nL - 1);
      b.block({ name: 'Bearer', section: joist, chamfer: { direction: [0, 0, -1], size: 45 },  min: [x0, -D / 2, zT], max: [x0 + 45, D / 2, zT + 145], remark: 'finish the ends angled or rounded' });
      for (const y0 of ys) for (const yb of [y0 - 22.5, y0 + pw + 22.5]) b.screw({ pos: [x0 + 22.5, yb, zT + 145], dir: [0, 0, -1], through: 145, receive: 195, insertion: 50, type: 'structuralScrew6', label: 'bearer–beam' });
    }
    const field = (L - 600 - pw) / nField;
    b.bending({ name: 'Double top beam (bearers + 1 person doing maintenance)', L: field, t: 195, w: 45, n: 2, P: 1000, consequence: 'high' });
    b.bending({ name: 'Bearer (span + cantilever)', L: D - 600 - pw, t: 145, w: 45, n: 1, P: 1000, consequence: 'high' });
    b.message('info', 'Posts on concrete footings or ground screws with post base (post base). A pergola catches a lot of wind once climbing plants or fabric are on it – do not omit the knee braces.');
    b.size('front', [-L / 2, 0, 0], [L / 2, 0, 0], 'h', 'lower', 0);
    b.size('front', [-L / 2, 0, 0], [-L / 2, 0, zT + 145], 'v', 'left', 0);
    b.size('front', [-L / 2, 0, 0], [-L / 2, 0, zP], 'v', 'left', 1);
    b.size('side', [0, -D / 2, 0], [0, D / 2, 0], 'h', 'lower', 0);
    b.infoLine('Outside dimension (L × D × H)', `${L} × ${D} × ${zT + 145} mm`);
    b.step('For each row lay the posts on the ground and clamp the two top beams on either side (top flush with the posts); drill through beam–post–beam and fix with 2 carriage bolts M10 per post.');
    b.step('Set the knee braces (post timber, 45°) between the two beams: screwed to the post at the bottom, at the top with a carriage bolt through beam–knee brace–beam. Raise the frame, on footings or ground screws, level and in line.');
    b.step('Screw the cross rails between the posts and the transverse knee braces under them (from above through the cross rail).');
    b.step('Lay the joists at equal spacing and screw them from above onto the beams.');
  },
};
// ===================================================================== spaljé
export const trellis = { // #36
  id: 'trellis', name: 'Trellis / plant screen', sv: 'Spaljé', category: 'Garden & patio', outside: true,
  description: 'Screen with diamond trellis between two posts, with capping rail. For climbing plants or as a privacy screen.',
  parameters: [
    { id: 'width', label: 'Width (posts outside)', group: 'Dimensions', type: 'number', unit: 'mm', min: 600, max: 1800, step: 10, defaultValue: 1200 },
    { id: 'height', label: 'Height', group: 'Dimensions', type: 'number', unit: 'mm', min: 1000, max: 2000, step: 10, defaultValue: 1800 },
    { id: 'pane', label: 'Slat spacing', group: 'Dimensions', type: 'number', unit: 'mm', min: 100, max: 250, step: 10, defaultValue: 150, hint: 'centre-to-centre, square to the slats' },
    speciesParameter(WOOD_OUTSIDE_PANEL), fixMatParameter('hotDipGalvanised'),
    finishParameter('none'),
  ],
  groups: (p) => WOOD_OUTSIDE_PANEL[p.material].groups,
  build(p, b) {
    const X = p.width / 2, H = p.height, post = '95x95', pw = 95, rail = '45x70', lat = '28x45';
    const pf = -pw / 2;                                    // voorkant palen; regels en latwerk daar gelijk mee
    const hb = 100;                                        // onderregel vrij van de grond
    const zLower = hb, zUpper = H - 45;                    // onderregel z [hb, hb+45], bovenregel z [H-45, H]
    for (const s of [1, -1]) {
      const x0 = s > 0 ? X - pw : -X;
      b.block({ name: 'Post', section: post, min: [x0, -pw / 2, 0], max: [x0 + pw, pw / 2, H] });
    }
    // regels (70 in de diepte, 45 hoog) tussen de palen, voorkant gelijk met de palen
    for (const [name, z0] of /** @type {[string, number][]} */ ([['Bottom rail', zLower], ['Top rail', zUpper]])) {
      b.block({ name, section: rail, min: [-X + pw, pf, z0], max: [X - pw, pf + 70, z0 + 45] });
      for (const s of [1, -1]) for (const dy of [15, 55]) b.screw({ pos: [s * X, pf + dy, z0 + 22.5], dir: [-s, 0, 0], through: pw, receive: 300, insertion: 80, type: 'structuralScrew6', label: 'post–rail' });
    }
    // afdekregel op de palen (dekt ook het latwerk af)
    const yOff0 = pf - 84 - 10, yOff1 = yOff0 + 145;                // steekt 10 mm voor de afdeklijst uit
    b.block({ name: 'Capping rail', section: '45x145', min: [-X - 30, yOff0, H], max: [X + 30, yOff1, H + 45], remark: 'cut the end grain at an angle, round over the top' });
    for (const s of [1, -1]) for (const dy of [-35, -8]) b.screw({ pos: [s * (X - pw / 2), dy, H + 45], dir: [0, 0, -1], through: 45, receive: 200, insertion: 70, type: 'structuralScrew6', label: 'capping rail–post' });
    // latwerk: twee lagen diagonale latten vóór het frame; latten lopen 25 mm over palen en regels door
    const xa = -X + pw - 25, xb = X - pw + 25, za = zLower + 20, zb = zUpper + 25;
    const rectangle = [[xa, za], [xb, za], [xb, zb], [xa, zb]];
    const d = p.pane, half = 22.5;
    const layers = [{ y0: pf - 28, direction: [1, 1] }, { y0: pf - 56, direction: [1, -1] }];
    const centres = [], layer2 = [];
    const inside = (x, z) => x >= xa - 0.1 && x <= xb + 0.1 && z >= za - 0.1 && z <= zb + 0.1;
    for (const [li, layer] of layers.entries()) {
      const r = norm([layer.direction[0], 0, layer.direction[1]]);
      const dir2 = [layer.direction[0] / Math.SQRT2, layer.direction[1] / Math.SQRT2];
      const nrm = [layer.direction[1] / Math.SQRT2, -layer.direction[0] / Math.SQRT2];   // haaks op de lat (2D: x, z)
      const proj = rectangle.map((q) => nrm[0] * q[0] + nrm[1] * q[1]);
      const cMin = Math.min(...proj), cMax = Math.max(...proj);
      const list = [];
      for (let c = Math.ceil(cMin / d) * d; c <= cMax; c += d) {
        let poly = clip(rectangle, nrm, c + half);
        poly = clip(poly, [-nrm[0], -nrm[1]], -(c - half));
        if (poly.length < 3) continue;
        const along = poly.map((q) => q[0] * dir2[0] + q[1] * dir2[1]);
        const L = Math.max(...along) - Math.min(...along);
        if (L < 120) continue;
        const part = b.part({ name: 'Trellis slat', section: lat, poly: poly.map(([x, z]) => [x, layer.y0, z]), n: [0, 1, 0], as: r, length: L, angleA: 45, angleB: 45, remark: 'ends 45°' });
        if (li === 1) layer2.push({ part, poly });
        list.push({ c });
        if (li === 0) {
          // middellijn binnen de rechthoek: uiteinden op palen/regels vastzetten
          // hoekstukjes: de middellijn kan buiten de rechthoek vallen; neem dan het midden van het stukje zelf
          const cm = proj.length && poly.reduce((s2, q) => s2 + q[0] * nrm[0] + q[1] * nrm[1], 0) / poly.length;
          const cc = Math.abs(cm - c) > 1 ? cm : c;
          const P = (l) => [cc * nrm[0] + l * dir2[0], cc * nrm[1] + l * dir2[1]];
          const ls = [];
          for (let l = -5000; l <= 5000; l += 2) { const [x, z] = P(l); if (inside(x, z)) ls.push(l); }
          if (!ls.length) continue;
          for (const l of [ls[0] + 14, ls[ls.length - 1] - 14]) {
            const [x, z] = P(l);
            const atFrame = x < -X + pw - 2 || x > X - pw + 2 || z < zLower + 43 || z > zUpper + 2;
            if (atFrame) b.screw({ fromRear: true, pos: [x, layer.y0, z], dir: [0, 1, 0], through: 28, receive: 45, insertion: 20, type: 'deckScrew', label: 'slat–frame' });
          }
        }
      }
      centres.push(list);
    }
    // tweede laag op de kruispunten vastzetten
    let crossing = 0;
    const [A, B2] = centres;
    const n1 = [1 / Math.SQRT2, -1 / Math.SQRT2], n2 = [-1 / Math.SQRT2, -1 / Math.SQRT2];
    const det = n1[0] * n2[1] - n1[1] * n2[0];
    for (const a of A) for (const bb of B2) {
      const x = (a.c * n2[1] - n1[1] * bb.c) / det, z = (n1[0] * bb.c - a.c * n2[0]) / det;
      if (x > xa + 10 && x < xb - 10 && z > za + 10 && z < zb - 10) { b.screw({ fromRear: true, pos: [x, pf - 56, z], dir: [0, 1, 0], through: 28, receive: 28, insertion: 18, type: 'deckScrew', label: 'slat–slat (crossing)' }); crossing++; }
    }
    // hoekstukjes van de tweede laag zonder kruispunt: vastzetten waar ze over een lat van de eerste laag liggen
    for (const { part, poly } of layer2) {
      const hasIt = b.fastening.some((f) => f.pos && insidePart(part, [f.pos[0], f.pos[1] + 1, f.pos[2]]));
      if (hasIt) continue;
      const cx = poly.reduce((a, q) => a + q[0], 0) / poly.length, cz = poly.reduce((a, q) => a + q[1], 0) / poly.length;
      const candidate = [[cx, cz]];
      const xs2 = poly.map((q) => q[0]), zs2 = poly.map((q) => q[1]);
      for (let x = Math.min(...xs2) + 8; x < Math.max(...xs2) - 8; x += 8) for (let z = Math.min(...zs2) + 8; z < Math.max(...zs2) - 8; z += 8) candidate.push([x, z]);
      const p1 = candidate.find(([x, z]) => insidePart(part, [x, pf - 56 + 14, z], -6) && b.parts.some((e) => e !== part && e.name === 'Trellis slat' && insidePart(e, [x, pf - 28 + 14, z], -6)));   // ≥ 6 mm van de randen
      if (p1) b.screw({ fromRear: true, pos: [p1[0], pf - 56, p1[1]], dir: [0, 1, 0], through: 28, receive: 28, insertion: 18, type: 'deckScrew', label: 'slat–slat (corner piece)' });
      else b.removeItem(part);   // ligt nergens op: weglaten (klein hoekje blijft open)
    }
    // afdeklijst rondom over de latuiteinden (verstek op de hoeken): een strakke rand zoals bij een gekocht spalier
    {
      const yl = pf - 84, o0 = [xa - 10, za - 10, xb + 10, zb + 10], i0 = [xa + 35, za + 35, xb - 35, zb - 35];
      const piece = (name, pts, as, L) => b.part({ name, section: lat, poly: pts.map(([x, z]) => [x, yl, z]), n: [0, 1, 0], as, length: L, angleA: 45, angleB: 45, remark: 'mitre 45°, covers the slat ends' });
      piece('Bottom cover strip', [[o0[0], o0[1]], [o0[2], o0[1]], [i0[2], i0[1]], [i0[0], i0[1]]], [1, 0, 0], o0[2] - o0[0]);
      piece('Top cover strip', [[i0[0], i0[3]], [i0[2], i0[3]], [o0[2], o0[3]], [o0[0], o0[3]]], [1, 0, 0], o0[2] - o0[0]);
      piece('Side cover strip', [[o0[0], o0[1]], [i0[0], i0[1]], [i0[0], i0[3]], [o0[0], o0[3]]], [0, 0, 1], o0[3] - o0[1]);
      piece('Side cover strip', [[o0[2], o0[1]], [o0[2], o0[3]], [i0[2], i0[3]], [i0[2], i0[1]]], [0, 0, 1], o0[3] - o0[1]);
      // RVS-schroeven verzonken door lijst en beide latlagen in palen en regels (om de ± 400 mm)
      // schroefplek: waar beide latlagen onder de lijst liggen (niet in een ruitopening)
      const laths = b.parts.filter((e) => e.name === 'Trellis slat');
      const atLat = (x, z) => [pf - 42, pf - 14].every((y) => laths.some((e) => insidePart(e, [x, y, z], -4)));
      // zoek in de strook onder de lijst (2D) een plek boven een kruispunt van beide lagen, dicht bij het doel
      const searchSpot = (x, z, as) => {
        const band = as === 'x' ? (z < (za + zb) / 2 ? [za - 2, za + 27, zLower + 4, zLower + 41] : [zb - 27, zb + 2, zUpper + 4, zUpper + 41]) : [0, 0, 0, 0];
        for (let k = 0; k < 260; k += 3) for (const sg of [1, -1]) for (let t = -10; t <= 10; t += 2) {
          const q = as === 'x' ? [x + sg * k, z + t] : [x + t, z + sg * k];
          if (as === 'x' && (q[1] < Math.max(band[0], band[2]) || q[1] > Math.min(band[1], band[3]))) continue;
          if (atLat(...q)) return q;
        }
        return null;
      };
      for (const s2 of [1, -1]) { const n = Math.max(2, Math.round((zb - za) / 400)); for (let i = 0; i <= n; i++) { const q = searchSpot(s2 * (X - pw + 2), za + 40 + (i * (zb - za - 80)) / n, 'z'); if (q) b.screw({ pos: [q[0], yl, q[1]], dir: [0, 1, 0], through: 84, receive: pw, insertion: 25, type: 'deckScrew', label: 'cover strip–post (stainless, countersunk)' }); } }
      // plus RVS-nagels + buitenlijm op het latwerk, om de ± 250 mm (houdt de lijst ook tussen de schroeven strak)
      for (const [x0, z0, x1, z1] of [[xa + 12, za + 12, xb - 12, za + 12], [xa + 12, zb - 12, xb - 12, zb - 12], [xa + 12, za + 12, xa + 12, zb - 12], [xb - 12, za + 12, xb - 12, zb - 12]]) {
        const n = Math.max(2, Math.round(Math.hypot(x1 - x0, z1 - z0) / 250));
        for (let i = 0; i <= n; i++) b.hole({ pos: [x0 + (i * (x1 - x0)) / n, yl, z0 + (i * (z1 - z0)) / n], dir: [0, 1, 0], d: 2, L: 28 + 28, label: 'stainless nail + exterior glue (cover strip on the trellis)' });
        b.glueLineStrokeLine([x0, yl + 28, z0], [x1, yl + 28, z1]);
      }
      b.glue(1);
      for (const z of [zLower + 22.5, zUpper + 22.5]) { const n = Math.max(2, Math.round((xb - xa) / 400)); for (let i = 0; i <= n; i++) { const q = searchSpot(xa + 80 + (i * (xb - xa - 160)) / n, z, 'x'); if (q) b.screw({ pos: [q[0], yl, q[1]], dir: [0, 1, 0], through: 84, receive: 70, insertion: 25, type: 'deckScrew', label: 'cover strip–rail (stainless, countersunk)' }); } }
    }
    for (const s2 of [1, -1]) b.hardware({ id: 'footPad', pos: [s2 * (X - pw / 2), 0, 0], n: [0, 0, -1], as: [1, 0, 0], size: [120, 120, 6], colour: '#555', label: 'base plate', explanation: 'anchor the posts (or post spike/post base, or 60 cm in the ground with gravel)' });
    b.bending({ name: 'Post (wind on the screen)', L: H, t: pw, w: pw, n: 1, P: 0.5 * (2 * X) * H * 1e-6 * 300, kind: 'cantilever', consequence: 'high' });
    b.size('front', [-X - 30, 0, H + 45], [X + 30, 0, H + 45], 'h', 'upper', 0);
    b.size('front', [-X, 0, 0], [-X, 0, H + 45], 'v', 'left', 0);
    b.size('side', [0, yOff0, H + 45], [0, pw / 2, H + 45], 'h', 'upper', 0);
    b.infoLine('Outside dimension', `${2 * X + 60} × ${Math.round(pw / 2 - yOff0)} × ${H + 45} mm`);
    b.infoLine('Trellis', `2 layers 28 × 45 at 45°, centre-to-centre ${d} mm, ${crossing} crossings`);
    b.step('Cut posts, rails and capping rail. Make the frame flat on the ground: rails between the posts (2 structural screws per end).');
    b.step('Lay the first layer of slats at 45° over the frame (start with a slat through a corner, use a spacer block), cut the ends flush with the edge and screw them onto the frame.');
    b.step('Lay the second layer square to the first and fix every crossing (small screw or stainless rivet + exterior glue).');
    b.step('Cover strip: cut four battens with mitres and screw them all round over the slat ends (stainless, countersunk). Screw the capping rail onto the posts, stand the screen up and anchor the posts.');
  },
};

/** De ontwerpen in dit bestand (voor het register in index.js). */
export const designs = [pergola, trellis];
