// Pergola and spaljé (trellis with a cover lath).
import { footings } from '../blocks/footings.js';
import { inside as insidePart, clip, norm } from '../core/geo.js';
import { axes } from '../blocks/basis.js';
import { twinBeamKnee } from '../blocks/brace.js';
import { WOOD_OUTSIDE, WOOD_OUTSIDE_PANEL, finishParameter, fixMatParameter, number, speciesParameter } from '../blocks/parameters.js';

// ===================================================================== pergola
export const pergola = { // #35
  id: 'pergola', name: 'Pergola', sv: 'Pergola', category: 'Decks, fences & paths', outside: true,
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
    const zP = Hv;                                           // underside of the top beams
    const hb = 195, zT = zP + hb;                            // posts run up to the top of the beams
    const nField = Math.max(1, Math.ceil((L - 2 * pw) / 3200)), FOOT = 50;    // post bases, 50 mm clear of the ground
    const xs = Array.from({ length: nField + 1 }, (_, i) => -L / 2 + 300 + (i * (L - 600 - pw)) / nField);
    const ys = [-D / 2 + 300, D / 2 - 300 - pw];
    // double top beam: on both sides of the posts, with 2 carriage bolts M10 through beam–post–beam (as a carpenter builds a pergola; no
    // brackets). Braces of post timber between the two beams, bolted as well.
    const bolt = (pos, dir, label) => b.bolt({ pos, dir, clamp: 45 + pw + 45, d: 10, label });
    for (const y0 of ys) {
      b.begin('Long frame', `posts + 2 beams ${beam.replace('x', ' × ')} on both sides, carriage bolts M10; knee braces between them (assemble on the ground, then raise)`);
      for (const x0 of xs) b.block({ name: 'Post', section: post, min: [x0, y0, FOOT], max: [x0 + pw, y0 + pw, zT], remark: 'top flush with the beams; chamfer the end grain slightly (water)' });
      for (const [yb, name] of /** @type {[number, string][]} */ ([[y0 - 45, 'Top beam'], [y0 + pw, 'Top beam']])) b.block({ name, section: beam, chamfer: { direction: [0, 0, -1], size: 60 }, min: [-L / 2, yb, zP], max: [L / 2, yb + 45, zT], remark: 'finish the ends angled or rounded' });
      for (const x0 of xs) for (const z of [zP + 45, zT - 70]) bolt([x0 + pw / 2, y0 - 45, z], [0, 1, 0], 'beam–post–beam');
      // braces in the XZ plane to both sides of every post (where the beam continues), 95 × 95 between the beams
      for (const x0 of xs) for (const side of [-1, 1]) {
        const xFace = side > 0 ? x0 + pw : x0;
        // reach: up to 650, but two braces in one bay do not touch
        const reach = Math.min(650, ((L - 600 - pw) / nField - pw) / 2 - 40);
        if ((side < 0 && xFace - reach - 100 < -L / 2) || (side > 0 && xFace + reach + 100 > L / 2)) continue;
        twinBeamKnee(axes(b, { o: [xFace, y0, 0], u: [side, 0, 0] }), { zT, r: reach });
      }
      b.end();
    }
    for (const x0 of xs) for (const y0 of ys) {
      const x = x0 + pw / 2, y = y0 + pw / 2;
      b.cladding({ name: 'Concrete footing', poly: Array.from({ length: 16 }, (_, i) => [x + 100 * Math.cos((i * Math.PI) / 8), y + 100 * Math.sin((i * Math.PI) / 8), 0]), n: [0, 0, 1], as: [1, 0, 0], t: FOOT, colour: '#b9b6ae' });
      b.hardware({ id: 'postShoe96', pos: [x, y, FOOT], n: [0, 0, -1], as: [1, 0, 0], size: [95, 95, 6], colour: '#555', label: 'post base', explanation: 'cast in the concrete footing, top 50 mm above ground' });
      b.anchorScrews(8);
    }
    footings(b, 2 * xs.length, { N: 2 });
    // portal per row of posts: a cross rail on both sides of the posts under the top beams, bolted, with knee braces between them
    const yo = D / 2 - 300, yi = yo - pw, zd = zP - 145;
    for (const x0 of xs) {
      const A = axes(b, { o: [x0, 0, 0], u: [0, 1, 0], v: [1, 0, 0] });
      for (const v of [-45, pw]) A.block('Cross rail', joist, [-yo - 130, v, zd], [yo + 130, v + 45, zP], { chamfer: { direction: [0, 0, -1], size: 45 }, remark: 'bottom corners of the ends at 45°' });
      for (const t of [-1, 1]) {
        for (const [u, z] of [[-20, zd + 42], [20, zd + 103]]) b.bolt({ pos: A.p(t * (yo - pw / 2) + u, -45, z), dir: A.d(0, 1, 0), clamp: 45 + pw + 45, d: 10, label: 'cross rail–post–cross rail' });
        twinBeamKnee(axes(b, { o: A.p(t * yi, 0, 0), u: [0, -t, 0], v: [1, 0, 0] }), { zT: zP, r: Math.min(550, Math.floor((yi - 60) / 10) * 10), name: 'Transverse knee brace', remark: 'post timber; one end vertical, one horizontal (flush with the top of the cross rails)' });
      }
    }
    // joists across the beams
    const nL = Math.max(2, Math.floor((L - 45) / p.joistDistance) + 1);
    for (let i = 0; i < nL; i++) {
      const x0 = -L / 2 + (i * (L - 45)) / (nL - 1);
      b.block({ name: 'Bearer', section: joist, chamfer: { direction: [0, 0, -1], size: 45 },  min: [x0, -D / 2, zT], max: [x0 + 45, D / 2, zT + 145], remark: 'finish the ends angled or rounded' });
      for (const y0 of ys) for (const yb of [y0 - 22.5, y0 + pw + 22.5]) {
        const e = x0 > 0 ? -1 : 1;                           // on the side towards the middle
        b.angleBracket({ c: [x0 + (e > 0 ? 45 : 0), yb, zT], nA: [0, 0, 1], nB: [e, 0, 0], explanation: 'bearer on the beams, on the side towards the middle' });
        b.hole({ pos: [x0 + (e > 0 ? 45 : 0), yb, zT + 45], dir: [-e, 0, 0], d: 5, L: 30, label: 'anchor screws 5 × 35' });
      }
    }
    const field = (L - 600 - pw) / nField;
    b.bending({ name: 'Double top beam (bearers + 1 person doing maintenance)', L: field, t: 195, w: 45, n: 2, P: 1000, consequence: 'high' });
    b.bending({ name: 'Bearer (span + cantilever)', L: D - 600 - pw, t: 145, w: 45, n: 1, P: 1000, consequence: 'high' });
    b.message('info', 'Posts on post bases (stolpsko) in concrete footings below the frost line, or on ground screws with a post base. A pergola catches a lot of wind once climbing plants or fabric are on it – do not omit the knee braces.');
    b.size('front', [-L / 2, 0, 0], [L / 2, 0, 0], 'h', 'lower', 0);
    b.size('front', [-L / 2, 0, 0], [-L / 2, 0, zT + 145], 'v', 'left', 0);
    b.size('front', [-L / 2, 0, 0], [-L / 2, 0, zP], 'v', 'left', 1);
    b.size('side', [0, -D / 2, 0], [0, D / 2, 0], 'h', 'lower', 0);
    b.infoLine('Outside dimension (L × D × H)', `${L} × ${D} × ${zT + 145} mm`);
    b.step('For each row lay the posts on the ground and clamp the two top beams on either side (top flush with the posts); drill through beam–post–beam and fix with 2 carriage bolts M10 per post.');
    b.step('Set the knee braces (post timber, 45°) between the two beams: screwed to the post at the bottom, at the top with a carriage bolt through beam–knee brace–beam. Cast the footings with their post bases first, level and in line; then raise the frame with four people, set the posts in the bases and prop it.');
    b.step('Bolt the two cross rails of each portal on both sides of the posts, directly under the top beams, and the transverse knee braces between them.');
    b.step('Lay the joists at equal spacing and fix them on every beam with an angle bracket.');
  },
};
// ===================================================================== spaljé (trellis)
export const trellis = { // #36
  id: 'trellis', name: 'Trellis / plant screen', sv: 'Spaljé', category: 'Decks, fences & paths', outside: true,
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
    const X = p.width / 2, H = p.height, post = '95x95', pw = 95, rail = '45x70', lath = '28x45';
    const pf = -pw / 2;                                    // front of the posts; rails and trellis flush with it
    const hb = 100;                                        // bottom rail clear of the ground
    const zLower = hb, zUpper = H - 45;                    // bottom rail z [hb, hb+45], top rail z [H-45, H]
    for (const s of [1, -1]) {
      const x0 = s > 0 ? X - pw : -X;
      b.block({ name: 'Post', section: post, min: [x0, -pw / 2, 0], max: [x0 + pw, pw / 2, H] });
    }
    // rails (70 deep, 45 high) between the posts, front flush with the posts
    for (const [name, z0] of /** @type {[string, number][]} */ ([['Bottom rail', zLower], ['Top rail', zUpper]])) {
      b.block({ name, section: rail, min: [-X + pw, pf, z0], max: [X - pw, pf + 70, z0 + 45] });
      for (const s of [1, -1]) b.angleBracket({ c: [s * (X - pw), pf + 40, z0], nA: [0, 0, -1], nB: [-s, 0, 0], explanation: 'rail between the posts, out of sight under the rail' });
    }
    // capping rail on the posts (also covers the trellis)
    const yOff0 = pf - 84 - 10, yOff1 = yOff0 + 145;                // sticks out 10 mm in front of the cover lath
    b.block({ name: 'Capping rail', section: '45x145', min: [-X - 30, yOff0, H], max: [X + 30, yOff1, H + 45], remark: 'cut the end grain at an angle, round over the top' });
    for (const s of [1, -1]) for (const dy of [-35, -8]) b.screw({ pos: [s * (X - pw / 2), dy, H + 45], dir: [0, 0, -1], through: 45, receive: 200, insertion: 55, type: 'structuralScrew5', label: 'capping rail–post' });
    // trellis: two layers of diagonal laths in front of the frame; the laths run 25 mm over posts and rails
    const xa = -X + pw - 25, xb = X - pw + 25, za = zLower + 20, zb = zUpper + 25;
    const rectangle = [[xa, za], [xb, za], [xb, zb], [xa, zb]];
    const d = p.pane, half = 22.5;
    const layers = [{ y0: pf - 28, direction: [1, 1] }, { y0: pf - 56, direction: [1, -1] }];
    const centres = [], layer2 = [];
    const inside = (x, z) => x >= xa - 0.1 && x <= xb + 0.1 && z >= za - 0.1 && z <= zb + 0.1;
    for (const [li, layer] of layers.entries()) {
      const r = norm([layer.direction[0], 0, layer.direction[1]]);
      const dir2 = [layer.direction[0] / Math.SQRT2, layer.direction[1] / Math.SQRT2];
      const nrm = [layer.direction[1] / Math.SQRT2, -layer.direction[0] / Math.SQRT2];   // square to the lath (2D: x, z)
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
        const part = b.part({ name: 'Trellis slat', section: lath, poly: poly.map(([x, z]) => [x, layer.y0, z]), n: [0, 1, 0], as: r, length: L, angleA: 45, angleB: 45, remark: 'ends 45°' });
        if (li === 1) layer2.push({ part, poly });
        list.push({ c });
        if (li === 0) {
          // centre line within the rectangle: fix the ends on posts/rails. Corner pieces: the centre line may fall outside the rectangle; then
          // take the centre of the piece itself
          const cm = proj.length && poly.reduce((s2, q) => s2 + q[0] * nrm[0] + q[1] * nrm[1], 0) / poly.length;
          const cc = Math.abs(cm - c) > 1 ? cm : c;
          const P = (l) => [cc * nrm[0] + l * dir2[0], cc * nrm[1] + l * dir2[1]];
          const ls = [];
          for (let l = -5000; l <= 5000; l += 2) { const [x, z] = P(l); if (inside(x, z)) ls.push(l); }
          if (!ls.length) continue;
          for (const l of [ls[0] + 14, ls[ls.length - 1] - 14]) {
            const [x, z] = P(l);
            const atFrame = x < -X + pw - 2 || x > X - pw + 2 || z < zLower + 43 || z > zUpper + 2;
            if (atFrame) b.screw({ pos: [x, layer.y0, z], dir: [0, 1, 0], through: 28, receive: 45, insertion: 27, type: 'deckScrew', label: 'slat–frame (from the front, under the cover strip)' });
          }
        }
      }
      centres.push(list);
    }
    // fix the second layer at the crossings
    let crossing = 0;
    const [A, B2] = centres;
    const n1 = [1 / Math.SQRT2, -1 / Math.SQRT2], n2 = [-1 / Math.SQRT2, -1 / Math.SQRT2];
    const det = n1[0] * n2[1] - n1[1] * n2[0];
    for (const a of A) for (const bb of B2) {
      const x = (a.c * n2[1] - n1[1] * bb.c) / det, z = (n1[0] * bb.c - a.c * n2[0]) / det;
      if (x > xa + 10 && x < xb - 10 && z > za + 10 && z < zb - 10) { b.screw({ fromRear: true, pos: [x, pf - 56, z], dir: [0, 1, 0], through: 28, receive: 28, insertion: 18, type: 'deckScrew', label: 'slat–slat (crossing)' }); crossing++; }
    }
    // corner pieces of the second layer without a crossing: fix where they lie over a lath of the first layer
    for (const { part, poly } of layer2) {
      const hasIt = b.fastening.some((f) => f.pos && insidePart(part, [f.pos[0], f.pos[1] + 1, f.pos[2]]));
      if (hasIt) continue;
      const cx = poly.reduce((a, q) => a + q[0], 0) / poly.length, cz = poly.reduce((a, q) => a + q[1], 0) / poly.length;
      const candidate = [[cx, cz]];
      const xs2 = poly.map((q) => q[0]), zs2 = poly.map((q) => q[1]);
      for (let x = Math.min(...xs2) + 8; x < Math.max(...xs2) - 8; x += 8) for (let z = Math.min(...zs2) + 8; z < Math.max(...zs2) - 8; z += 8) candidate.push([x, z]);
      const p1 = candidate.find(([x, z]) => insidePart(part, [x, pf - 56 + 14, z], -6) && b.parts.some((e) => e !== part && e.name === 'Trellis slat' && insidePart(e, [x, pf - 28 + 14, z], -6)));   // ≥ 6 mm from the edges
      if (p1) b.screw({ fromRear: true, pos: [p1[0], pf - 56, p1[1]], dir: [0, 1, 0], through: 28, receive: 28, insertion: 18, type: 'deckScrew', label: 'slat–slat (corner piece)' });
      else b.removeItem(part);   // rests on nothing: leave out (a small corner stays open)
    }
    // cover lath all round over the lath ends (mitred corners): a neat edge as on a bought trellis
    {
      const yl = pf - 84, o0 = [xa - 10, za - 10, xb + 10, zb + 10], i0 = [xa + 35, za + 35, xb - 35, zb - 35];
      const piece = (name, pts, as, L) => b.part({ name, section: lath, poly: pts.map(([x, z]) => [x, yl, z]), n: [0, 1, 0], as, length: L, angleA: 45, angleB: 45, remark: 'mitre 45°, covers the slat ends' });
      piece('Bottom cover strip', [[o0[0], o0[1]], [o0[2], o0[1]], [i0[2], i0[1]], [i0[0], i0[1]]], [1, 0, 0], o0[2] - o0[0]);
      piece('Top cover strip', [[i0[0], i0[3]], [i0[2], i0[3]], [o0[2], o0[3]], [o0[0], o0[3]]], [1, 0, 0], o0[2] - o0[0]);
      piece('Side cover strip', [[o0[0], o0[1]], [i0[0], i0[1]], [i0[0], i0[3]], [o0[0], o0[3]]], [0, 0, 1], o0[3] - o0[1]);
      piece('Side cover strip', [[o0[2], o0[1]], [o0[2], o0[3]], [i0[2], i0[3]], [i0[2], i0[1]]], [0, 0, 1], o0[3] - o0[1]);
      // stainless screws countersunk through cover lath and both layers into posts and rails (every ± 400 mm); screw position: where both
      // layers lie under the cover lath (not in a diamond opening)
      const laths = b.parts.filter((e) => e.name === 'Trellis slat');
      const atLath = (x, z) => [pf - 42, pf - 14].every((y) => laths.some((e) => insidePart(e, [x, y, z], -4)));
      // search the strip under the cover lath (2D) for a spot above a crossing of both layers, close to the target
      const searchSpot = (x, z, as) => {
        const band = as === 'x' ? (z < (za + zb) / 2 ? [za - 2, za + 27, zLower + 4, zLower + 41] : [zb - 27, zb + 2, zUpper + 4, zUpper + 41]) : [0, 0, 0, 0];
        for (let k = 0; k < 260; k += 3) for (const sg of [1, -1]) for (let t = -10; t <= 10; t += 2) {
          const q = as === 'x' ? [x + sg * k, z + t] : [x + t, z + sg * k];
          if (as === 'x' && (q[1] < Math.max(band[0], band[2]) || q[1] > Math.min(band[1], band[3]))) continue;
          if (as === 'z' && Math.abs(q[0]) < X - pw + 8) continue;          // well into the post
          if (atLath(...q)) return q;
        }
        return null;
      };
      for (const s2 of [1, -1]) { const n = Math.max(2, Math.round((zb - za) / 400)); for (let i = 0; i <= n; i++) { const q = searchSpot(s2 * (X - pw + 14), za + 40 + (i * (zb - za - 80)) / n, 'z'); if (q) b.screw({ pos: [q[0], yl, q[1]], dir: [0, 1, 0], through: 84, receive: pw, insertion: 36, type: 'structuralScrew5', label: 'cover strip–post (stainless, countersunk)' }); } }
      // plus stainless nails + outdoor glue on the trellis, every ± 250 mm (keeps the cover lath tight between the screws too)
      for (const [x0, z0, x1, z1] of [[xa + 12, za + 12, xb - 12, za + 12], [xa + 12, zb - 12, xb - 12, zb - 12], [xa + 12, za + 12, xa + 12, zb - 12], [xb - 12, za + 12, xb - 12, zb - 12]]) {
        const n = Math.max(2, Math.round(Math.hypot(x1 - x0, z1 - z0) / 250));
        for (let i = 0; i <= n; i++) b.hole({ pos: [x0 + (i * (x1 - x0)) / n, yl, z0 + (i * (z1 - z0)) / n], dir: [0, 1, 0], d: 2, L: 28 + 28, label: 'stainless nail + exterior glue (cover strip on the trellis)' });
        b.glueSeamLine([x0, yl + 28, z0], [x1, yl + 28, z1]);
      }
      b.article('stainlessNail', 1, 'for the cover strip on the trellis');
      b.glue(1);
      for (const z of [zLower + 22.5, zUpper + 22.5]) { const n = Math.max(2, Math.round((xb - xa) / 400)); for (let i = 0; i <= n; i++) { const q = searchSpot(xa + 80 + (i * (xb - xa - 160)) / n, z, 'x'); if (q) b.screw({ pos: [q[0], yl, q[1]], dir: [0, 1, 0], through: 84, receive: 70, insertion: 36, type: 'structuralScrew5', label: 'cover strip–rail (stainless, countersunk)' }); } }
    }
    // the iron stands on edge against the wind on the screen; two bolts far apart hold the post upright
    for (const s2 of [1, -1]) {
      b.hardware({ id: 'postIron', pos: [s2 * X, 0, 122], n: [s2, 0, 0], as: [0, 0, 1], size: [245, 40, 8], colour: '#555', label: 'ground anchor', explanation: 'on the outside of each post with two bolts, 255 mm in the concrete' });
      for (const z of [70, 215]) b.hole({ pos: [s2 * X, 0, z], dir: [-s2, 0, 0], d: 10, L: pw, label: 'bolt M10 × 120 through ground anchor and post' });
    }
    b.article('ironBolt', 4, 'two per post through the ground anchor');
    b.article('concreteFooting', 2, 'one under each post, with the ground anchor cast in');
    b.bending({ name: 'Post (wind on the screen)', L: H, t: pw, w: pw, n: 1, P: 0.5 * (2 * X) * H * 1e-6 * 300, kind: 'cantilever', consequence: 'high' });
    b.size('front', [-X - 30, 0, H + 45], [X + 30, 0, H + 45], 'h', 'upper', 0);
    b.size('front', [-X, 0, 0], [-X, 0, H + 45], 'v', 'left', 0);
    b.size('side', [0, yOff0, H + 45], [0, pw / 2, H + 45], 'h', 'upper', 0);
    b.infoLine('Outside dimension', `${2 * X + 60} × ${Math.round(pw / 2 - yOff0)} × ${H + 45} mm`);
    b.infoLine('Trellis', `2 layers 28 × 45 at 45°, centre-to-centre ${d} mm, ${crossing} crossings`);
    b.step('Cut posts, rails and capping rail. Make the frame flat on the ground: rails between the posts (an angle bracket at each end, under the rail).');
    b.step('Lay the first layer of slats at 45° over the frame (start with a slat through a corner, use a spacer block), cut the ends flush with the edge and screw every end on the frame from the front, where the cover strip will hide it.');
    b.step('Lay the second layer square to the first and fix every crossing with a screw from the rear.');
    b.step('Cover strip: cut four battens with mitres, glue and nail them all round over the slat ends and screw them through to the posts and rails, heads countersunk. Screw the capping rail onto the posts, stand the screen up, bolt a ground anchor to the outside of each post and cast it in a concrete footing.');
  },
};

export const designs = [pergola, trellis];
