// Garden storage: bicycle rack, firewood store (vedförråd) and canoe/kayak rack.
import { distributeBoards } from '../blocks/distribute.js';
import { roofCovering, roofBoarding, dripEdge } from '../blocks/roof.js';
import { parseSize } from '../core/catalogue.js';
import { norm, rad } from '../core/geo.js';
import { axes, clearOfBolts, cornerBlock, bevelledSurface } from '../blocks/basis.js';
import { brace, knee } from '../blocks/brace.js';
import { WOOD_OUTSIDE, WOOD_OUTSIDE_PANEL, finishParameter, fixMatParameter, number, speciesParameter } from '../blocks/parameters.js';
import { ballast, CP, uplift } from '../core/loads.js';

// ===================================================================== bicycle rack
export const bikeRack = { // #37
  id: 'bikeRack', name: 'Bike rack', sv: 'Cykelställ', category: 'Yard & outdoor living', outside: true,
  description: 'Free-standing rack: wheel slots on the floor and a back rail at ± 40 cm for the front wheel to rest against, on posts with braces.',
  parameters: [
    { id: 'bikes', label: 'Number of bikes', group: 'Dimensions', type: 'number', min: 1, max: 8, step: 1, defaultValue: 3 },
    { id: 'distance', label: 'Centre to centre', group: 'Dimensions', type: 'number', unit: 'mm', min: 350, max: 600, step: 10, defaultValue: 400, hint: 'with handlebars side by side: ± 400; alternately high/low: 350' },
    { id: 'groove', label: 'Wheel slot width', group: 'Dimensions', type: 'number', unit: 'mm', min: 45, max: 80, step: 5, defaultValue: 60, hint: 'mountain bike 70–80' },
    { id: 'height', label: 'Back rail height', group: 'Dimensions', type: 'number', unit: 'mm', min: 300, max: 550, step: 10, defaultValue: 400, hint: 'children\'s bikes ± 300' },
    speciesParameter(WOOD_OUTSIDE), fixMatParameter('hotDipGalvanised'),
    finishParameter('none'),
  ],
  groups: (p) => WOOD_OUTSIDE[p.material].groups,
  build(p, b) {
    const n = p.bikes, a = p.distance, g = p.groove, H = p.height;
    const L = (n - 1) * a + 2 * (g / 2 + 45) + 2 * 160;   // outside of the end rails
    const rail = '45x95', sideCheekPart = '45x145';
    const yF = -180, yB = 180;                             // centre of the bottom rails
    const R = 220, h45 = 95 * Math.SQRT2;                  // brace behind the post
    const yP0 = yB - 47.5, yP1 = yB + 47.5;                // the post stands on the line of the rear bottom rail
    // end rails (across) with the bottom rails between them
    for (const s of [1, -1]) {
      const x0 = s > 0 ? L / 2 - 45 : -L / 2;
      b.block({ name: 'End rail', section: rail, chamfer: { direction: [0, 0, 1], size: 30 },  min: [x0, yF - 47.5, 0], max: [x0 + 45, yP1 + R, 95], remark: 'finish the rear corner angled or rounded' });
      // corner block next to every bottom rail, against the inside of the end rail (no heads on the end)
      for (const [y, e] of [[yF, 1], [yB, -1]]) cornerBlock(axes(b), { from: [s * (L / 2 - 90), y + e * 47.5, 0], to: [s * (L / 2 - 45), y + e * 92.5, 45], targets: [{ dir: [s, 0, 0], thickness: 45, label: 'block–end rail' }, { dir: [0, -e, 0], thickness: 95, label: 'block–bottom rail' }] });
      // post next to the end rail (outside), from the ground, with 2 carriage bolts – no long screw into end grain; the brace lies in the
      // plane of the post and is cut flat against the end rail
      const xp = s > 0 ? L / 2 : -L / 2 - 45, xOutside = s > 0 ? xp + 45 : xp;
      b.block({ name: 'Post', section: rail, min: [xp, yP0, 0], max: [xp + 45, yP1, H], remark: 'next to the end rail, with 2 carriage bolts' });
      for (const z of [45, 75]) b.bolt({ pos: [xOutside, yB, z], dir: [-s, 0, 0], clamp: 90, d: 10, label: 'post–end rail' });
      knee(b, { name: 'Brace', size: rail, corner: [xp, yP1, 0], post: [0, 0, 1], beam: [0, 1, 0], r: R, n: [1, 0, 0], remark: 'one end vertical (against the post), one horizontal (on the ground); lapped against the end rail' });
      b.screw({ pos: [xp + 22.5, yP1 + 20, R - h45 / 2 - 10], dir: [0, -1, 0], through: 30, receive: 95, insertion: 50, type: 'structuralScrew6', label: 'brace–post' });
      for (const [y, z] of [[yP1 + 150, 35], [yP1 + 110, 60]]) b.screw({ pos: [xOutside, y, z], dir: [-s, 0, 0], through: 45, receive: 45, insertion: 35, type: 'structuralScrew5', label: 'brace–end rail (lapped)' });
    }
    // bottom rails (long) between the end rails, flat
    for (const y of [yF, yB]) b.block({ name: 'Bottom rail', section: rail, min: [-L / 2 + 45, y - 47.5, 0], max: [L / 2 - 45, y + 47.5, 45], remark: 'flat' });
    // rear rail against the front of the posts
    const yR0 = yP0 - 45;
    b.block({ name: 'Back rail', section: rail, min: [-L / 2 - 45, yR0, H - 95], max: [L / 2 + 45, yP0, H], remark: 'round over the tops' });
    for (const s of [1, -1]) for (const dz of [-25, 25]) b.screw({ pos: [s * (L / 2 + 22.5), yR0, H - 47.5 + dz], dir: [0, 1, 0], through: 45, receive: 95, insertion: 70, type: 'structuralScrew6', label: 'back rail–post' });
    // cheeks (wheel slots) on the bottom rails
    for (let i = 0; i < n; i++) {
      const xc = -((n - 1) * a) / 2 + i * a;
      for (const e of [1, -1]) {
        const x0 = e > 0 ? xc + g / 2 : xc - g / 2 - 45;
        b.block({ name: 'Cheek', section: sideCheekPart, min: [x0, -260, 45], max: [x0 + 45, 220, 190], remark: 'generously round the front top corner (R 60)' });
        for (const y of [yF, yB]) b.screw({ pair: true, pos: [x0 + 22.5, y, 0], dir: [0, 0, 1], through: 45, receive: 145, insertion: 60, type: 'structuralScrew6', label: 'bottom rail–cheek (from below)' });
      }
    }
    b.bending({ name: 'Back rail (bike leaning, 30 kg)', L: L + 45, t: 45, w: 95, n: 1, P: 300 });
    b.size('front', [-L / 2 - 45, 0, 0], [L / 2 + 45, 0, 0], 'h', 'lower', 0);
    b.size('front', [-L / 2 - 45, 0, 0], [-L / 2 - 45, 0, H], 'v', 'left', 0);
    b.size('side', [0, yF - 47.5, 0], [0, yP1 + R, 0], 'h', 'lower', 0);
    b.size('side', [0, -260, 190], [0, 220, 190], 'h', 'upper', 0);
    b.infoLine('Outside dimension', `${Math.round(L + 90)} × ${Math.round(yP1 + R - (yF - 47.5))} × ${H} mm`);
    b.infoLine('Places', `${n} bikes, centre-to-centre ${a} mm, slot ${g} mm`);
    b.step('Cut the end rails, lower rails, posts, braces, back rail and cheeks; generously round the front top corner of the cheeks (jigsaw) and sand all edges.');
    b.step('Screw a corner block beside every end of the lower rails, against the inside of the end rails and against the side of the lower rail, with glue. Check the diagonals.');
    b.step('Set the posts outside against the end rails (drill Ø11, 2 carriage bolts M10) and screw the braces behind them: against the post and lapped flat against the end rail.');
    b.step('Screw the back rail against the front of the posts.');
    b.step(`Mark out the slots (${g} mm, centre to centre ${a} mm). Lay the rack on its back and screw the cheeks on from below through the lower rails.`);
  },
};
// ===================================================================== firewood store
export const logStore = { // #27
  id: 'logStore', name: 'Firewood shed', sv: 'Vedförråd', category: 'Outbuildings', outside: true,
  description: 'Covered firewood store with a mono-pitch roof, open front, slats at the back and sides for ventilation, and a slatted floor. Snow load adjustable per region.',
  parameters: [
    { id: 'length', label: 'Length', group: 'Dimensions', type: 'number', unit: 'mm', min: 1000, max: 3600, step: 50, defaultValue: 2000 },
    { id: 'depth', label: 'Depth', group: 'Dimensions', type: 'number', unit: 'mm', min: 500, max: 1200, step: 10, defaultValue: 800, hint: 'firewood 30–50 cm: depth 600–900' },
    { id: 'height', label: 'Front height', group: 'Dimensions', type: 'number', unit: 'mm', min: 1200, max: 2200, step: 10, defaultValue: 1800 },
    { id: 'slope', label: 'Roof pitch', group: 'Dimensions', type: 'number', unit: '°', min: 5, max: 20, step: 1, defaultValue: 10 },
    { id: 'snow', label: 'Snow load', group: 'Dimensions', type: 'number', unit: 'kN/m²', min: 1, max: 5.5, step: 0.5, defaultValue: 2.5, hint: 'Southern Sweden 1.5–2.5 · Middle 2.5–3.5 · North 3.5–5.5 (Boverket)' },
    { id: 'sideWalls', label: 'Slatted side walls', group: 'Dimensions', type: 'tick', defaultValue: true },
    speciesParameter(WOOD_OUTSIDE), fixMatParameter('hotDipGalvanised'),
    finishParameter('none'),
  ],
  groups: (p) => WOOD_OUTSIDE[p.material].groups,
  build(p, b) {
    const L = p.length, D = p.depth, Hv = p.height;
    const post = '70x70', pw = 70, topBeam = '45x145', track = '45x95', floorJoist = '45x95';
    const th = rad(p.slope), tt = Math.tan(th), ct = Math.cos(th), st = Math.sin(th);
    const y0 = -D / 2, y1 = D / 2;
    const zBV = Hv - 95 / ct - 22;                          // top of the front beam (under rafter + boarding)
    // beams against the inside of the posts, 2 carriage bolts per post (no brackets); the rafters rest on the rear of the front beam
    // and the rear of the rear beam
    const yBV = y0 + 70, yBA = y1 - 70 - 45;                 // front of the beams (posts 70 deep)
    const zLower = (y) => zBV - (y - (yBV + 45)) * tt;       // underside of the rafter
    const zBA = zLower(yBA + 45);                            // top of the rear beam
    if (zBA - 145 < 600) { b.message('error', 'Too low for this depth and roof pitch.'); b.abort(); return; }
    const nField = Math.max(1, Math.ceil((L - 2 * pw) / 1600));
    const xs = Array.from({ length: nField + 1 }, (_, i) => -L / 2 + (i * (L - pw)) / nField); // left side of the posts
    // posts up to the rafters (top level, touches the rafter at the rear of the post)
    for (const x0 of xs) for (const [ya, zTop, name] of /** @type {[number, number, string][]} */ ([[y0, zLower(y0 + pw), 'Front post'], [y1 - pw, zLower(y1), 'Rear post']])) {
      b.block({ name, section: post, min: [x0, ya, 0], max: [x0 + pw, ya + pw, zTop] });
    }
    // beams (on edge) against the inside of the posts, 2 carriage bolts M10 per post
    for (const [ya, zTop, name, yPost, dir] of /** @type {[number, number, string, number, number][]} */ ([[yBV, zBV, 'Front top beam', y0, 1], [yBA, zBA, 'Rear top beam', y1, -1]])) {
      b.block({ name, section: topBeam, chamfer: { direction: [0, 0, -1], size: 40 }, min: [-L / 2 - 60, ya, zTop - 145], max: [L / 2 + 60, ya + 45, zTop], remark: '60 mm beyond the corner posts, bottom corner chamfered 45°' });
      const zPost = zLower(dir > 0 ? y0 + pw : y1);
      for (const x0 of xs) for (const z of [Math.min(zTop, zPost) - 45, zTop - 105]) b.bolt({ pos: [x0 + pw / 2, yPost, z], dir: [0, dir, 0], clamp: pw + 45, d: 10, label: 'post–top beam' });
    }
    // floor: joists between the posts (per bay) + slats with a ventilation gap
    for (let v = 0; v < nField; v++) {
      const xa = xs[v] + pw, xb = xs[v + 1];
      for (const [ya, s] of [[y0, 1], [y1 - 45, -1]]) {
        b.block({ name: 'Floor joist', section: floorJoist, min: [xa, ya, 0], max: [xb, ya + 45, 95] });
        for (const [x, d] of [[xa - pw, 1], [xb + pw, -1]]) b.screw({ pos: [x, ya + 22.5, 47.5], dir: [d, 0, 0], through: pw, receive: 80, insertion: 60, type: 'structuralScrew6', label: 'post–floor joist' });
        void s;
      }
      const lath = '28x120', w = 120, gap = 15;
      for (const q of distributeBoards(xa, xb, w, gap)) {
        const x0 = q.a0, wq = q.a1 - q.a0;
        b.block({ name: 'Floor slat', section: lath, groups: ['deckingBoards', 'pressureTreated', 'panel'], rip: q.rip, ripCuts: 1, min: [x0, y0, 95], max: [x0 + wq, y1, 123] });
        for (const yy of [y0 + 22.5, y1 - 22.5]) for (const f of wq >= 60 ? [0.25, 0.75] : [0.5]) b.screw({ pos: [x0 + f * wq, yy + (f - 0.5) * 16, 123], dir: [0, 0, -1], through: 28, receive: 95, insertion: 27, type: 'deckScrew', label: 'floor slat–floor joist' });
      }
    }
    // rafters: sloping, rest on the rear corner of front and rear beam
    const yv = y0 - 150, ya = y1 + 100, hv = 95 / ct;
    const nSp = Math.max(2, Math.ceil(L / 600) + 1);
    const spX = Array.from({ length: nSp }, (_, i) => -L / 2 + (i * (L - 45)) / (nSp - 1));
    for (const x0 of spX) {
      const poly = [[x0, yv, zLower(yv)], [x0, ya, zLower(ya)], [x0, ya, zLower(ya) + hv], [x0, yv, zLower(yv) + hv]];
      b.part({ name: 'Rafter (roof beam)', section: track, poly, n: [1, 0, 0], as: norm([0, 1, -tt]), length: (ya - yv) / ct + 95 * tt, angleA: p.slope, angleB: p.slope, remark: 'ends vertical when installed (parallel)' });
      for (const [yy, zz] of [[yBV + 38, zLower(yBV + 38)], [yBA + 38, zLower(yBA + 38)]]) b.screw({ pos: [x0 + 22.5 + clearOfBolts(b, (k) => [x0 + 22.5 + k, yy, zz + hv], [0, 0, -1], hv + 65, { d: 6, steps: [0, 12, -12] }), yy, zz + hv], dir: [0, 0, -1], through: hv, receive: 145, insertion: 45, type: 'structuralScrew6', label: 'rafter–top beam' });
    }
    // boarding (råspont/panel) along X on the rafters, in the sloping plane
    const roof = '22x120', { t: td, w: wd } = parseSize(roof);
    const dir = [0, ct, -st], nrm = [0, st, ct];              // along the slope down to the rear, normal up
    const sLen = (ya - yv) / ct;
    const nD = Math.ceil(sLen / wd);
    const P0 = [0, yv, zLower(yv) + hv];                      // top of the rafter at the front
    const Q = bevelledSurface(P0, dir), Qh = bevelledSurface(P0, dir, nrm);
    const rows = [];
    for (let i = 0; i < nD; i++) {
      const sa = i * wd, se = Math.min(sLen, sa + wd);
      const rip = se - sa < wd - 0.01 ? se - sa : undefined;
      if (rip === undefined || rip >= 20) rows.push({ a0: sa, a1: se, rip });
    }
    roofBoarding(b, Q, { rows, x0: -L / 2 - 100, x1: L / 2 + 100, n: nrm, part: { name: 'Roof boarding', section: roof, groups: ['panel', 'deckingBoards', 'pressureTreated'] },
      attach: (sm) => { for (const x0 of spX) b.screw({ pair: true, pos: Qh(sm, x0 + 22.5, td), dir: [0, -st, -ct], through: td, receive: 95, type: 'structuralScrew5', label: 'roof boarding–rafter' }); } });
    // roofing felt (ytpapp) over the boarding (± 4 kg/m²) and a drip edge all round (water drips clear of the timber)
    const roofM2 = roofCovering(b, Qh, { kind: 'capSheet', s0: -10, s1: sLen + 10, x0: -L / 2 - 110, x1: L / 2 + 110, h: td, n: nrm, m2: ((L + 200) * sLen) / 1e6, articles: true });
    dripEdge(b, Qh, { s0: 0, s1: sLen, x0: -L / 2 - 100, x1: L / 2 + 100, hTop: td + 3, flap: 45, edges: ['begin', 'end', 'left', 'right'], dir });
    b.infoLine('Roof covering', `± ${roofM2.toFixed(1)} m² roofing felt (top layer) with drip edge all round`);
    // rear and side walls: horizontal slats 28×70 with a gap of 25 mm
    const lathW = '28x70', gapW = 25;
    const wall = (name, make) => { for (let z = 150; z + 70 < zBA - 160; z += 70 + gapW) make(z); void name; };
    wall('rear', (z) => {
      b.block({ name: 'Rear wall slat', section: lathW, groups: ['pressureTreated', 'deckingBoards', 'panel'], min: [-L / 2, y1, z], max: [L / 2, y1 + 28, z + 70] });
      for (const x0 of xs) b.screw({ pair: true, pos: [x0 + pw / 2, y1 + 28, z + 35], dir: [0, -1, 0], through: 28, receive: pw, type: 'deckScrew', label: 'wall slat–post' });
    });
    if (p.sideWalls) for (const s of [1, -1]) wall('side', (z) => {
      const x0 = s > 0 ? L / 2 : -L / 2 - 28;
      b.block({ name: 'Side wall slat', section: lathW, groups: ['pressureTreated', 'deckingBoards', 'panel'], min: [x0, y0, z], max: [x0 + 28, y1, z + 70] });
      for (const yy of [y0 + pw / 2, y1 - pw / 2]) b.screw({ pair: true, pos: [s > 0 ? x0 + 28 : x0, yy, z + 35], dir: [-s, 0, 0], through: 28, receive: pw, type: 'deckScrew', label: 'wall slat–post' });
    });
    // strength under snow load
    const q = p.snow * 1000 / 1e6;                         // N/mm²
    const sSp = (L - 45) / (nSp - 1);
    const spanSp = D - 45;
    b.bending({ name: `Rafter (snow ${p.snow} kN/m²)`, L: spanSp, t: 95, w: 45, n: 1, P: 0.625 * q * sSp * spanSp * 1.5 / 1.5, duration: 'medium', serviceClass: 2, consequence: 'high' });
    b.bending({ name: `Roof boarding (snow, between rafters)`, L: sSp, t: td, w: wd, n: 1, P: 0.625 * q * wd * sSp, duration: 'medium', serviceClass: 2, consequence: 'high' });
    const field = (L - pw) / nField;
    b.bending({ name: 'Front top beam (half roof + snow)', L: field, t: 145, w: 45, n: 1, P: 0.625 * q * (D / 2 + 150) * field, duration: 'medium', serviceClass: 2, consequence: 'high' });
    const up = uplift({ qp: 0.75, cp: CP.canopy, area: roofM2 / (2 * Math.max(2, nField)), g: 0.2 });   // a post between two fields carries a whole one
    b.infoLine('Uplift', `wind under the roof pulls ${up.toFixed(1)} kN on each post: footing with the soil on it at least ${ballast(up)} kg, or a ground screw that holds this`);
    b.message('info', 'Set the posts on concrete footings or ground screws (not directly in the ground) and brace the front temporarily until the roof is on.');

    b.size('front', [-L / 2, 0, 0], [L / 2, 0, 0], 'h', 'lower', 0);
    b.size('side', [0, yv, 0], [0, ya, 0], 'h', 'lower', 0);
    b.size('side', [0, yv, 0], [0, yv, zLower(yv) + hv + td], 'v', 'left', 0);
    b.text('side', [0, 0, zBV + 150], `${p.slope}°`);
    b.infoLine('Outside dimension (L × D × H)', `${L + 200} × ${Math.round(ya - yv)} × ${Math.round(zLower(yv) + hv + td)} mm`);
    b.infoLine('Volume', `± ${(((L - 2 * pw) * (D - 90) * (zBA - 300)) / 1e9).toFixed(1)} m³ stacked wood`);
    b.step('Set the posts level on footings or ground screws; front posts higher than rear posts (see drawing).');
    b.step('Set the top beams against the inside of the posts (see drawing for the height), drill through post and beam and fix with 2 carriage bolts M10 per post.');
    b.step('Screw the floor joists between the posts and lay the floor slats with a 15 mm gap.');
    b.step('Cut the rafters with vertical ends under the roof pitch and screw them onto the top beams (every ± 600 mm).');
    b.step('Screw the roof boarding onto the rafters. First nail the drip edge along the edges, then lay the roofing felt over it (from the low side, 10 cm overlap) and nail it down.');
    b.step('Screw the wall slats with a 25 mm gap to the back (and sides) – ventilation keeps the wood dry.');
  },
};
// ===================================================================== canoe/kayak rack
export const canoeRack = { // #40
  id: 'canoeRack', name: 'Canoe/kayak rack', sv: 'Kajakställ', category: 'Yard & outdoor living', outside: true,
  description: 'Free-standing rack of two A-frames with support arms on both sides (2 boats per level) and a ridge beam. Cover the arms with old carpet or foam.',
  parameters: [
    { id: 'distance', label: 'A-frame spacing', group: 'Dimensions', type: 'number', unit: 'mm', min: 1000, max: 2400, step: 50, defaultValue: 1600, hint: '± 1/3 of the boat length' },
    { id: 'height', label: 'Height', group: 'Dimensions', type: 'number', unit: 'mm', min: 1200, max: 2200, step: 50, defaultValue: 1700 },
    { id: 'levels', label: 'Levels', group: 'Dimensions', type: 'number', min: 1, max: 3, step: 1, defaultValue: 2 },
    { id: 'projection', label: 'Arm length (beyond the leg)', group: 'Dimensions', type: 'number', unit: 'mm', min: 400, max: 700, step: 10, defaultValue: 550, hint: 'kayak ± 600 wide, canoe ± 900' },
    speciesParameter(WOOD_OUTSIDE_PANEL), fixMatParameter('hotDipGalvanised'),
    finishParameter('none'),
  ],
  groups: (p) => WOOD_OUTSIDE_PANEL[p.material].groups,
  build(p, b) {
    const Lr = p.distance, H = p.height, leg = '45x95', arm = '45x95', ridge = '45x145';
    const a = rad(15), ta = Math.tan(a), ca = Math.cos(a);
    const d = 95 / (2 * ca), yT = d, yF = yT + H * ta;
    const yc = (z) => yF + (yT - yF) * (z / H);
    const zArm = Array.from({ length: p.levels }, (_, i) => H - 300 - i * 450);
    if (zArm[zArm.length - 1] < 350) { b.message('error', 'Too many levels for this height (450 mm between the arms).'); b.abort(); return; }
    for (const s of [1, -1]) {
      const x0 = s > 0 ? Lr / 2 - 45 : -Lr / 2;            // legs
      const xa = s > 0 ? Lr / 2 : -Lr / 2 - 45;            // arms on the outside
      for (const sy of [1, -1]) {
        const poly = [[x0, sy * (yF + d), 0], [x0, sy * (yF - d), 0], [x0, sy * (yT - d), H], [x0, sy * (yT + d), H]];
        b.part({ name: 'Leg', section: leg, poly, n: [1, 0, 0], as: norm([0, sy * (yT - yF), H]), length: H / ca + 95 * ta, angleA: 15, angleB: 15, remark: 'both ends parallel, horizontal when installed' });
      }
      for (const z0 of zArm) {
        const e = yc(z0) + d + p.projection;
        // arm with bevelled lower corners at the ends
        b.part({ name: 'Support arm', section: arm, poly: [[xa, -e, z0 + 45], [xa, -e + 50, z0], [xa, e - 50, z0], [xa, e, z0 + 45], [xa, e, z0 + 95], [xa, -e, z0 + 95]], n: [1, 0, 0], as: [0, 1, 0], length: 2 * e, remark: 'bottom corners angled, round over the top' });
        for (const sy of [1, -1]) for (const dz of [25, 70]) b.bolt({ pos: [s * (Lr / 2 + 45), sy * yc(z0 + dz), z0 + dz], dir: [-s, 0, 0], clamp: 90, d: 10, label: 'arm–leg' });
        // stop block at the end
        for (const sy of [1, -1]) {
          b.block({ name: 'Stop block', section: '45x45', chamfer: { direction: [0, 0, 1], size: 10 },  min: [xa, sy > 0 ? e - 45 : -e, z0 + 95], max: [xa + 45, sy > 0 ? e : -e + 45, z0 + 140], remark: 'round over' });
          b.screw({ pos: [xa + 22.5, sy * (e - 22.5), z0 + 140], dir: [0, 0, -1], through: 45, receive: 95, insertion: 50, type: 'structuralScrew6', label: 'stop block–arm' });
        }
      }
    }
    // ridge beam flat on the tops: short screws from above and a bracket under it on the inside of each frame, against racking
    const Xn = Lr / 2 + 45 + 60, top = H + 45;
    b.block({ name: 'Ridge beam', section: ridge, min: [-Xn, -72.5, H], max: [Xn, 72.5, top], chamfer: [-1, 1].map((e) => ({ direction: [e, 0, -1], size: 25 })), remark: 'lies flat; round over the top edges, so the rain runs off' });
    for (const s of [1, -1]) for (const sy of [1, -1]) {
      for (const dy of [30, 58]) b.screw({ pos: [s * (Lr / 2 - 22.5), sy * dy, top], dir: [0, 0, -1], through: 45, receive: 300, insertion: 55, type: 'structuralScrew5', label: 'ridge beam–leg' });
      b.angleBracket({ c: [s * (Lr / 2 - 45), sy * 45, H], nA: [0, 0, -1], nB: [-s, 0, 0], explanation: 'ridge beam on the legs, on the inside (2 per A-frame)' });
    }
    // long rails low between the A-frames (stiffness lengthwise)
    const zl = 300;
    for (const sy of [1, -1]) {
      const y = sy * yc(zl + 47.5);
      b.block({ name: 'Long rail', section: '45x95', min: [-Lr / 2 + 45, y - 22.5, zl], max: [Lr / 2 - 45, y + 22.5, zl + 95] });
      for (const s of [1, -1]) for (const dz of [25, 70]) b.screw({ pos: [s * Lr / 2, y, zl + dz], dir: [-s, 0, 0], through: 45, receive: 300, insertion: 55, type: 'structuralScrew5', label: 'leg–long rail' });
    }
    b.article('boatPadding', Math.ceil(zArm.reduce((m, z) => m + 4 * (yc(z) + d + p.projection), 0) / 1000), 'on the arms and the faces of the stop blocks; glue or staple underneath');
    // a brace from corner to corner against the inside of the legs on both sides, in opposite directions: the rack cannot fold lengthwise
    for (const sy of [1, -1]) {
      const A = axes(b, { o: [0, sy * (yF - d), 0], v: [0, -sy * ca, -Math.sin(a)], w: [0, -sy * Math.sin(a), ca] }), v0 = (zl + 115) / ca, v1 = (H - 170) / ca, u = Lr / 2;
      const { t, centre } = brace(A, { name: 'Long brace', size: '22x95', u0: -sy * u, v0, u1: sy * u, v1, remark: 'against the inside of the legs; both ends flush with the leg' });
      for (const e of [-1, 1]) for (const k of [0, 1]) A.screw([e * (u - 22.5) + (k ? 8 : -8), t, e * sy < 0 ? v0 + 18 + k * 28 : v1 - 18 - k * 28], [0, -1, 0], { through: t, receive: 95, insertion: 33, type: 'deckScrew', label: 'long brace–leg (from inside)' });
      void centre;
    }
    b.bending({ name: 'Support arm (boat 30 kg per side)', L: p.projection + d, t: 95, w: 45, n: 1, P: 1.5 * 150, kind: 'cantilever', duration: 'long', consequence: 'high' });
    const armLoad = yc(zArm[0]) + d + p.projection / 2 - (yF + d);   // boat outside the foot?
    if (armLoad > 0) b.tilt({ name: 'boat on one side on the top level', P: 300, armLoad, armWeight: yF + d, extraKg: 0, advice: 'Larger spread, shorter arms or anchor the rack.' });
    b.message('info', 'Cover the arms with old carpet, pipe insulation or foam so the boat is not damaged. Store kayaks hull up or on their side.');
    b.size('front', [-Xn, 0, top], [Xn, 0, top], 'h', 'upper', 0);
    b.size('front', [-Lr / 2, 0, 0], [Lr / 2, 0, 0], 'h', 'lower', 0);
    b.size('front', [-Lr / 2, 0, 0], [-Lr / 2, 0, top], 'v', 'left', 0);
    b.size('side', [0, -(yF + d), 0], [0, yF + d, 0], 'h', 'lower', 0);
    const e0 = yc(zArm[0]) + d + p.projection;
    b.size('side', [0, -e0, zArm[0] + 95], [0, e0, zArm[0] + 95], 'h', 'upper', 0);
    b.infoLine('Outside dimension', `${Math.round(2 * Xn)} × ${Math.round(2 * Math.max(e0, yF + d))} × ${top} mm`);
    b.infoLine('Places', `${2 * p.levels} boats (2 per level)`);
    b.step('Cut the legs (both ends 15°), support arms (bottom corners angled), stop blocks, long rails and ridge beam.');
    b.step('For each A-frame lay two legs on the ground, lay the support arms on them at the right height and drill Ø11 for the carriage bolts (2 per crossing).');
    b.step('Stand the A-frames up, screw the long rails between them and lay the ridge beam flat on the tops (screws from above, angle brackets on the inside).');
    b.step('Measure both diagonals, then screw a brace from corner to corner against the inside of the legs, on both sides and in opposite directions.');
    b.step('Screw the stop blocks onto the arms and glue or staple the padding on the arms and the blocks.');
  },
};


export const designs = [bikeRack, logStore, canoeRack];
