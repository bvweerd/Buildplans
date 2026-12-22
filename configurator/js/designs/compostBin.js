// Compostbak met 3 vakken (trefackskompost) op open grond: gavels en tussenwanden van liggende planken met een
// luchtspleet tussen palen 95 × 95, een achterwand, en per vak losse voorplanken die achter voorlatten in een
// sponning schuiven (er één voor één uit te tillen om te keren of te legen). Geen bodem: wormen en bodemleven
// komen van onderen. Afdekregels bovenop beschermen de kopse kanten van palen en planken.
// Bouwwijze zoals de Zweedse bouwbeschrijvingen (Hornbach "bygga kompost", Yle): eerst de gavels, dan de rest.
// Matavfall (Torsby kommun, avfallsföreskrifter SuToHaMu § 29 en de bouwbeschrijving op torsby.se): melden bij de
// miljö-, bygg- och räddningsnämnd, een skadedjurssäker bak (geen openingen groter dan 5–8 mm – wij houden 5 mm aan,
// zoals Sunne en Värmdö –, goed geventileerd, deksel), en zoals de Torsby-tekening een strövak naast de composteervakken.
// Opties: muisdicht (spleten ≤ 5 mm, gaasbodem 5 × 5 mm, deksels op alle vakken), wintervak (eerste vak met 50 mm
// cellplast in de spouw tussen de palen, een binnenwand van planken, een geïsoleerde voorkant en deksel) en strövak.
import { distributeBoards } from '../blocks/distribute.js';
import { axes, layer } from '../blocks/basis.js';
import { hinge } from '../blocks/lid.js';
import { roofArticles } from '../blocks/roof.js';
import { template } from '../language.js';
import { finishParameter, fixMatParameter, speciesParameter, screwType, WOOD_OUTSIDE } from '../blocks/parameters.js';

const add = (a, c) => a.map((v, i) => v + c[i]), mul = (a, s) => a.map((v) => v * s);

const MATERIAL = {
  spruce: { ...WOOD_OUTSIDE.spruce, label: 'Untreated spruce (recommended for compost for the vegetable garden, ± 6–10 years)' },
  treated: WOOD_OUTSIDE.treated,
};

export default {
  id: 'compostBin',
  name: 'Compost bin with 3 bays',
  sv: 'Trädgårdskompost, tre fack',
  category: 'Garden & patio',
  outside: true,
  description: 'Compost bin on open ground with (by default) three bays: fill, turn, let mature. Walls of boards with air gaps, loose front boards in a rebate, capping rails on top.',
  parameters: [
    { id: 'bays', label: 'Number of bays', group: 'Dimensions', type: 'number', min: 2, max: 4, step: 1, defaultValue: 3, hint: '3 bays: fill – turn – mature' },
    { id: 'bayWidth', label: 'Width per bay (inside)', group: 'Dimensions', type: 'number', unit: 'mm', min: 700, max: 1400, step: 10, defaultValue: 1000, hint: 'a wheelbarrow fits from ± 900' },
    { id: 'depth', label: 'Depth', group: 'Dimensions', type: 'number', unit: 'mm', min: 700, max: 1400, step: 10, defaultValue: 1000 },
    { id: 'height', label: 'Height', group: 'Dimensions', type: 'number', unit: 'mm', min: 600, max: 1200, step: 10, defaultValue: 900, hint: 'above ± 1 m turning gets heavy' },
    { id: 'gap', label: 'Wall air gap', group: 'Dimensions', type: 'number', unit: 'mm', min: 5, max: 30, step: 1, defaultValue: 15 },
    { id: 'coverPart', label: 'Capping rails on top', group: 'Dimensions', type: 'tick', defaultValue: true },
    { id: 'use', label: 'Use', group: 'Use', type: 'choice', defaultValue: 'garden', options: [{ value: 'garden', label: 'garden waste (without notification (anmälan))' }, { value: 'mat', label: 'food waste (pest-proof (skadedjurssäker), notify the municipality)' }], hint: 'Torsby kommun: report composting food waste and use a pest-proof bin' },
    { id: 'persons', label: 'People in the household', group: 'Use', type: 'number', min: 1, max: 10, step: 1, defaultValue: 4, isVisible: (p) => p.use === 'mat', hint: 'for the contents: ≥ 50 l per person insulated, ≥ 100 l uninsulated' },
    { id: 'mouseProof', label: 'Mouse-proof (pest-proof (skadedjurssäker))', group: 'Use', type: 'tick', defaultValue: false, hint: 'gaps ≤ 5 mm, bottom with 5 × 5 mm mesh underneath, lids on all bays' },
    { id: 'base', label: 'Bottom', group: 'Use', type: 'choice', defaultValue: 'open', options: [{ value: 'open', label: 'open (worms come in from below)' }, { value: 'mesh', label: 'mesh 5 × 5 mm' }, { value: 'boards', label: 'boards with 5 mm gap on rails (like Torsby)' }], hint: 'mouse-proof: always a bottom, with mesh underneath' },
    { id: 'lids', label: 'Lids (hinged)', group: 'Use', type: 'tick', defaultValue: false, hint: 'keeps rain and animals out' },
    { id: 'lidKind', label: 'Lid', group: 'Use', type: 'choice', defaultValue: 'shared', options: [{ value: 'shared', label: 'in two parts: the front half folds back (light, for the daily bucket)' }, { value: 'whole', label: 'one piece' }], isVisible: (p) => p.lids || p.mouseProof || p.winterBay || p.use === 'mat', hint: 'sloped with roofing felt; a chain holds the open lid' },
    { id: 'frontSide', label: 'Front', group: 'Use', type: 'choice', defaultValue: 'boards', options: [{ value: 'boards', label: 'loose boards (out one by one)' }, { value: 'plates', label: 'panels of three boards with battens (lift less often)' }] },
    { id: 'winterBay', label: 'Winter bay (first bay insulated)', group: 'Use', type: 'tick', defaultValue: false, hint: '50 mm EPS in the walls, front and lid: the compost stays warm in winter' },
    { id: 'strawBay', label: 'Last bay as litter bay', group: 'Use', type: 'tick', defaultValue: false, hint: 'for litter (sawdust, leaves) with every bucket of food waste; closed partition, like the Torsby drawing' },
    speciesParameter(MATERIAL, 'spruce'),
    fixMatParameter('hotDipGalvanised'),
    finishParameter('none'),
  ],
  groups: (p) => MATERIAL[p.material].groups,

  build(p, b) {
    const mat = p.use === 'mat', mouse = p.mouseProof || mat, winter = !!p.winterBay, strawBay = !!p.strawBay;
    if (mat && !p.mouseProof) b.adjusted('Food waste must go in a pest-proof bin (Torsby kommun, avfallsföreskrifter § 29): mouse-proof switched on.');
    let g = p.gap;
    if (mouse && g > 5) { b.adjusted(template('Air gap {g} mm is too large for a mouse-proof bin (openings ≤ 5 mm): 5 mm used.', { g })); g = 5; }
    let base = p.base ?? 'open';
    if (mouse && base === 'open') { b.adjusted('A mouse-proof bin has a bottom: boards with 5 mm gap and 5 × 5 mm mesh underneath.'); base = 'boards'; }
    const withLid = mouse || p.lids || winter;
    const coverPart = p.coverPart || withLid;
    if (!p.coverPart && withLid) b.adjusted('Cover rails switched on: the lids rest on them.');
    const n = p.bays, vb = p.bayWidth, D = p.depth, H = p.height;
    const pw = 95, post = '95x95', board = '28x120', tp = 28, wp = 120;
    const frontBoard = board, tv = tp, dist = '45x45', ta = 45, frontLath = '28x145';
    // x: buitenkant gavelplank links tot rechts; palen op de lijn van elke wand
    // de planken van tussenwand k (k ≥ 1) zitten in vak k: dat vak wordt zoveel breder, zodat elk vak vb vrij is
    const B = 2 * tp + (n + 1) * pw + n * vb + (n - 1) * tp, X = B / 2;
    const xp = [-X + tp];                                                          // linkerkant van paal k
    for (let k = 0; k < n; k++) xp.push(xp[k] + pw + vb + (k >= 1 ? tp : 0));
    const yv = -D / 2, ya = D / 2;                                                // voorkant voorpaal / achterkant achterpaal
    const z0 = 20;                                                                // planken net vrij van de grond
    const rows = distributeBoards(z0, H, wp, g);

    // ---- gavels en tussenwanden: 2 palen + planken (gavels buitenom, tussenwanden aan één kant) ----
    for (let k = 0; k <= n; k++) {
      const gableEnd = k === 0 || k === n, x0 = xp[k];
      b.begin(gableEnd ? 'End wall' : 'Partition', `2 posts ${post.replace('x', ' × ')} with horizontal boards ${board.replace('x', ' × ')}, ${g} mm air gap`);
      for (const [y0, name] of /** @type {[number, string][]} */ ([[yv, 'Front post'], [ya - pw, 'Rear post']])) b.block({ name, section: post, min: [x0, y0, 0], max: [x0 + pw, y0 + pw, H], remark: 'on a paving slab or in a ground socket; top below the capping rail' });
      // planken aan de buitenkant van de gavels; tussenwand: aan de rechterkant van de paal (de compost drukt ze tegen de paal)
      const xa = k === 0 ? x0 - tp : x0 + pw, side = k === 0 ? 1 : -1;
      const y1 = gableEnd ? ya + tp : ya;                                           // gavels dekken de kopse kanten van de achterwand
      const closed = strawBay && k === n - 1, wRows = closed ? distributeBoards(z0, H, wp, 0) : rows;
      for (const r of wRows) {
        b.block({ name: gableEnd ? 'End wall board' : closed ? 'Divider board (litter bay (strövak), closed)' : 'Divider board', section: board, rip: r.rip, ripCuts: 1, min: [xa, yv, r.a0], max: [xa + tp, y1, r.a1] });
        for (const y of [yv + pw / 2, ya - pw / 2]) b.screw({ pair: true, pos: [k === 0 ? xa : xa + tp, y, (r.a0 + r.a1) / 2], dir: [side, 0, 0], through: tp, receive: pw, insertion: 32, type: 'deckScrew', label: 'wall board–post' });
      }
      b.end();
    }

    // ---- achterwand: planken achter de achterpalen, tussen de gavelplanken; te lang (> 4,8 m): stoot op een middenpaal ----
    const kButtJoint = B - 2 * tp > 4800 ? Math.ceil(n / 2) : -1, xButtJoint = kButtJoint > 0 ? xp[kButtJoint] + pw / 2 : null;
    const pieces = xButtJoint === null ? [[-X + tp, X - tp]] : [[-X + tp, xButtJoint], [xButtJoint, X - tp]];
    for (const r of rows) {
      const zm = (r.a0 + r.a1) / 2;
      for (const [xa, xb] of pieces) b.block({ name: 'Back panel board', section: board, rip: r.rip, ripCuts: 1, min: [xa, ya, r.a0], max: [xb, ya + tp, r.a1], remark: xButtJoint === null ? undefined : 'butt joint on the centre of a post' });
      for (const [k, x0] of xp.entries()) {
        if (k === kButtJoint) { for (const dx of [-24, 24]) for (const dz of [-1, 1]) b.screw({ pos: [x0 + pw / 2 + dx, ya + tp, zm + dz * Math.min(28, (r.a1 - r.a0) / 2 - 15)], dir: [0, -1, 0], through: tp, receive: pw, insertion: 32, type: 'deckScrew', label: 'back wall board–post (butt joint)' }); continue; }
        b.screw({ pair: true, pos: [x0 + pw / 2, ya + tp, zm], dir: [0, -1, 0], through: tp, receive: pw, insertion: 32, type: 'deckScrew', label: 'back wall board–post' });
      }
    }

    // ---- voorkant: per voorpaal een afstandslat + voorlat; de voorplanken schuiven in de sponning erachter ----
    b.begin('Front battens', `per front post a spacer lath ${dist.replace('x', ' × ')} and a front lath ${frontLath.replace('x', ' × ')}: rebate for the loose front boards`);
    for (let k = 0; k <= n; k++) {
      const x0 = xp[k], xm = x0 + pw / 2;
      b.block({ name: 'Spacer batten', section: dist, min: [xm - ta / 2, yv - ta, 0], max: [xm + ta / 2, yv, H] });
      // voorlat: 25 mm over de voorplanken aan elke open kant; bij de gavels gelijk met de buitenkant van de gavelplank
      const xl0 = k === 0 ? x0 - tp : x0 - 25, xl1 = k === n ? x0 + pw + tp : x0 + pw + 25;
      const wL = Math.min(145, xl1 - xl0), xc = (xl0 + xl1) / 2;
      b.block({ name: 'Front batten', section: frontLath, rip: wL < 144.99 ? wL : undefined, ripCuts: 1, min: [xc - wL / 2, yv - ta - tp, 0], max: [xc + wL / 2, yv - ta, H], chamfer: { direction: [0, -1, 1], size: 8 }, remark: 'slightly bevel the top at the front' });
      for (const z of [120, H / 2, H - 120]) b.screw({ pair: true, pos: [xm, yv - ta - tp, z], dir: [0, 1, 0], through: ta + tp, receive: pw, insertion: 40, type: 'structuralScrew5', label: 'front batten–spacer batten–post' });
    }
    b.end();
    frontSide({ b, n, H, xp, yv, pw, tp, ta, wp }, { plates: p.frontSide === 'plates', winter, mouse, baseZ: base === 'boards' ? 80 : 0 });

    // ---- afdekregels: over de gavels/tussenwanden en de achterwand ----
    if (coverPart) {
      const off = '28x145', ya0 = ya - pw - 11;                                    // voorkant afdekregel achter
      const offPieces = xButtJoint === null ? [[-X - 11, X + 11]] : [[-X - 11, xButtJoint], [xButtJoint, X + 11]];
      for (const [xa, xb] of offPieces) b.block({ name: 'Rear capping rail', section: off, min: [xa, ya0, H], max: [xb, ya0 + 145, H + tp], chamfer: { direction: [0, 1, 1], size: 8 }, remark: 'overhangs 11 mm on the outside; bevel the top at the back' });
      for (const [k, x0] of xp.entries()) {
        if (k === kButtJoint) { for (const dx of [-24, 24]) for (const dy of [-22, 22]) b.screw({ pos: [x0 + pw / 2 + dx, ya - pw / 2 + dy, H + tp], dir: [0, 0, -1], through: tp, receive: H, insertion: 50, type: 'structuralScrew5', label: 'capping rail–post (butt joint)' }); continue; }
        b.screw({ pair: true, pos: [x0 + pw / 2, ya - pw / 2, H + tp], dir: [0, 0, -1], through: tp, receive: H, insertion: 50, type: 'structuralScrew5', label: 'capping rail–post' });
      }
      for (let k = 0; k <= n; k++) {
        const x0 = xp[k], xa = k === 0 ? x0 - tp - 11 : k === n ? x0 - 11 : x0 - 25, xb = Math.min(xa + 145, k === n ? x0 + pw + tp + 11 : 1e9);
        // over de voorpaal tot voor de sponning (de voorplanken moeten er uit kunnen): eindigt aan de voorkant van de paal
        b.block({ name: 'Wall capping rail', section: off, rip: xb - xa < 144.99 ? xb - xa : undefined, ripCuts: 1, min: [xa, yv, H], max: [xb, ya0, H + tp], remark: 'finish the front angled or rounded' });
        b.screw({ pair: true, pos: [x0 + pw / 2, yv + pw / 2, H + tp], dir: [0, 0, -1], through: tp, receive: H, insertion: 50, type: 'structuralScrew5', label: 'capping rail–post' });
      }
    }

    // ---- wintervak, deksels, gaasbodem en de regels van de gemeente ----
    const G = { b, n, vb, D, H, xp, X, yv, ya, pw, tp, ta, wp, z0, rows, kButtJoint, xButtJoint };
    const w = winter ? winterBay(G) : null;
    if (withLid) lids(G, { every: mouse || p.lids, w, shared: p.lidKind !== 'whole', rho: p.material === 'treated' ? 600 : 500 });
    if (base === 'boards') baseBoards(G, w);
    if (base === 'mesh' || mouse) meshBase(G);
    torsby(G, { p, mat, mouse, w, strawBay });

    // ---- sterkte: zijdelingse druk van de compost (± 3 kN/m² onderin) op een plank ----
    b.bending({ name: 'Wall board (compost pressure)', L: vb + pw, t: tp, w: wp, n: 1, P: 0.625 * 3e-3 * wp * (vb + pw), duration: 'long', limit: 100 });
    b.bending({ name: 'Front board (compost pressure, loose)', L: vb + 20, t: tv, w: wp, n: 1, P: 0.625 * 3e-3 * wp * vb, duration: 'long', limit: 100 });

    b.message('info', 'Set the posts on a concrete slab or in a ground socket, or dig them in 30 cm. Choose a spot in partial shade; the bottom stays open so worms and soil life can get in. Untreated timber is advisable if you use the compost in the vegetable garden.');
    b.infoLine('Outside dimension (W × D × H)', `${Math.round(B + 22)} × ${Math.round(D + ta + 2 * tp)} × ${H + (coverPart ? tp : 0)} mm`);
    b.infoLine('Volume', `${n} bays of ± ${((vb * (D - pw) * H) / 1e9).toFixed(2)} m³`);
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [xp[0] + pw, 0, H], [xp[1], 0, H], 'h', 'upper', 0);
    b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
    b.size('side', [0, yv - ta - tp, 0], [0, ya + tp, 0], 'h', 'lower', 0);

    b.step('Cut posts, boards, battens and capping rails according to the cut list.');
    b.step(`Build the end walls and dividers flat on the ground: 2 posts, boards with ${g} mm gap (a batten as spacer), 2 screws per post.`);
    b.step('Stand the walls upright on slabs or in ground sockets, square and level, and screw the back wall boards to the back of the rear posts (the end wall boards cover the ends).');
    b.step(mouse ? 'Screw a spacer batten and a front batten to the front of each front post: the front boards slide in from above (no hand holes: the bin stays mouse-proof).' : 'On each front post, screw a spacer lath and a front lath on the front: the front boards slide in from above. Drill in every ' + (p.frontSide === 'plates' ? 'top board of a panel' : 'front board') + ' two hand holes (2× Ø30, saw out in between) ± 135 mm from the ends, so that you can lift them out.');
    if (p.frontSide === 'plates') b.step('Screw the front boards in threes (or twos) into a panel: two battens 28 × 70 on the inside, screwed from the inside. You slide a panel out of the groove in one go.');
    if (winter) b.step('Winter bay: screw the studs to the back wall, put 50 mm EPS in the cavity between the posts and between the studs, and screw the inner walls on, tight together. Glue EPS to the back of the front boards of the winter bay (EPS adhesive (cellplastlim)).');
    if (withLid) {
      b.step('Saw the firrings at an angle (two from one board 45 × 145) and screw them onto the cover rails; screw the lid rail on edge at the back of the cover rail. This gives the lid a slope: rain runs off to the front and drips off the apron in front of the bin.');
      b.step((p.lidKind !== 'whole' ? 'Make two lid parts per bay: ' : 'Make one lid per bay: ') + 'boards crosswise on two battens (screwed from below), at the front the front cleat with the apron and the handle. Nail roofing felt (ytpapp) over the lid and fold it 100 mm around the edges.' + (winter ? ' Glue EPS under the lid of the winter bay, between the battens.' : ''));
      b.step((p.lidKind !== 'whole' ? 'Fit two hinges on top across the joint (the front half folds back onto the rear one) and two at the back on the lid rail and lid. ' : 'Fit two hinges at the back on the lid rail and lid. ') + 'Screw an eye screw into the rear batten and one into the lid rail and hang the chain between them: when open, the lid stays just past vertical and does not fall backwards.');
    }
    if (base === 'boards') b.step('Bottom: lay three 45 × 70 rails flat from front to back in each bay and screw the bottom boards on, 5 mm gap (water drains away, worms can get through).');
    if (base === 'mesh' || mouse) b.step('Mesh: lay 5 × 5 mm mesh under the bin, turn it up 100 mm all round against the bottom boards and staple it every 100 mm.' + (mouse ? ' Check that no opening larger than 5 mm remains anywhere.' : ''));
    if (coverPart) b.step('Screw the capping rails onto the posts: first at the back over the full length, then over each wall up to the front of the post.');
    b.step((p.frontSide === 'plates' ? 'Slide the panels into the grooves.' : 'Slide the front boards into the rebates.') + ' Fill the first bay; turn it into the second when it has warmed up, and let it mature in the third.');
  },
};

/** Geometrie van de bak, gedeeld door de onderdelen hieronder. */
/** @typedef {{ b: any, n: number, vb: number, D: number, H: number, xp: number[], X: number, yv: number, ya: number, pw: number, tp: number, ta: number, wp: number, z0: number, rows: {a0: number, a1: number}[], kButtJoint: number, xButtJoint: number | null }} Bin */

/**
 * Wintervak (vak 1): 50 mm cellplast in de spouw tussen de palen (gavel en tussenwand) en achter (tussen stijlen
 * 45 × 95 tegen de achterwand), aan de binnenkant een dichte wand van planken; de voorplanken krijgen cellplast op de
 * achterkant gelijmd (zie de voorkant) en het deksel cellplast eronder. De binnenwanden lopen tot 17 mm vóór de
 * voorpaal: daartussen schuiven de geïsoleerde voorplanken. Geeft de binnenmaat terug.
 * @param {Bin} G
 */
function winterBay(G) {
  const { b, H, xp, yv, ya, pw, tp, wp, z0 } = G;
  const board = '28x120', rows = distributeBoards(z0, H, wp, 0);
  const xa = xp[0] + pw, xb = xp[1];                                    // binnenkant van de palen links en rechts
  const yI = yv - 17, yA = ya - pw - tp;                                // voorkant binnenwand, achterkant binnenruimte
  const eps = (name, poly, nrm, as) => b.cladding({ name, poly, n: nrm, as, t: 50, colour: '#eef0f2', kg: 0.3 });
  b.begin('Winter bay', 'inner walls of tight boards with 50 mm EPS in the cavity: the compost stays warm in winter');
  // zijwanden: tegen de binnenkant van de palen (gavel links, tussenwand rechts), van voor tot achter
  for (const [x0, side] of /** @type {[number, number][]} */ ([[xa, 1], [xb - tp, -1]])) {
    for (const r of rows) {
      b.block({ name: 'Inner wall winter bay', section: board, min: [x0, yI, r.a0], max: [x0 + tp, ya, r.a1], rip: r.rip, ripCuts: 1, remark: 'tight together; shields the EPS' });
      for (const y of [yv + pw / 2, ya - pw / 2]) b.screw({ pair: true, pos: [side > 0 ? x0 + tp : x0, y, (r.a0 + r.a1) / 2], dir: [-side, 0, 0], through: tp, receive: pw, insertion: 32, type: 'deckScrew', label: 'inner wall–post (from inside)' });
    }
    const xe = side > 0 ? xa - 50 : xb;                                  // cellplast in de spouw tegen de binnenwand
    eps('Cellplast EPS 50 (cavity)', [[xe, yv + pw, z0], [xe, ya - pw, z0], [xe, ya - pw, H], [xe, yv + pw, H]], [1, 0, 0], [0, 1, 0]);
  }
  // achter: stijlen tegen de achterwand (de binnenwand heeft daar geen paal), binnenwand ervoor
  const xs0 = xa + tp, xs1 = xb - tp, nSt = xs1 - xs0 > 800 ? 3 : 2;
  const stiles = Array.from({ length: nSt }, (_, i) => xs0 + (i * (xs1 - xs0 - 45)) / (nSt - 1));
  for (const xs of stiles) {
    b.block({ name: 'Stud back wall winter bay', section: '45x95', min: [xs, ya - pw, z0], max: [xs + 45, ya, H], remark: 'back wall boards screwed on from outside' });
    // de achterwandplanken van buiten in de stijl: zo zit de stijl vast en draagt hij de binnenwand
    for (const r of G.rows) b.screw({ pair: true, pos: [xs + 22.5, ya + tp, (r.a0 + r.a1) / 2], dir: [0, -1, 0], through: tp, receive: pw, insertion: 32, type: 'deckScrew', label: 'back wall board–stile' });
  }
  for (const r of rows) {
    b.block({ name: 'Inner wall winter bay back', section: board, min: [xs0, yA, r.a0], max: [xs1, yA + tp, r.a1], rip: r.rip, ripCuts: 1, remark: 'between the side walls, tight together' });
    for (const xs of stiles) b.screw({ pair: true, pos: [xs + 22.5, yA, (r.a0 + r.a1) / 2], dir: [0, 1, 0], through: tp, receive: pw, insertion: 32, type: 'deckScrew', label: 'inner wall–stile (from inside)' });
  }
  for (let i = 0; i + 1 < stiles.length; i++) eps('Cellplast EPS 50 (cavity)', [[stiles[i] + 45, ya - pw, z0], [stiles[i + 1], ya - pw, z0], [stiles[i + 1], ya - pw, H], [stiles[i] + 45, ya - pw, H]], [0, 1, 0], [1, 0, 0]);
  b.end();
  const bi = { x0: xs0, x1: xs1, y0: yv + 33, y1: yA };
  const m2 = (2 * (ya - yv) * (H - z0) + (xs1 - xs0) * (H - z0) + (xs1 - xs0 - 6) * H + (xs1 - xs0) * (bi.y1 - bi.y0)) / 1e6;
  b.article('eps50', Math.ceil(m2 * 10) / 10, 'EPS 50 mm: cavity of the winter bay, behind the front boards and under the lid');
  b.article('purlim', 1, 'glue EPS to the front boards and under the lid');
  return bi;
}

/**
 * Voorkant per vak: losse planken die achter de voorlatten in de sponning schuiven, of borden van (hooguit) drie
 * planken met twee klampen 28 × 70 aan de binnenkant (binnen de opening, vrij van palen en afdekregels): minder
 * vaak tillen. Wintervak: cellplast op de achterkant, bij borden tussen de klampen. Zonder muisdicht twee greepgaten
 * (in de bovenste plank van elk bord); muisdicht: met het deksel open van boven eruit tillen.
 * @param {{ b: any, n: number, H: number, xp: number[], yv: number, pw: number, tp: number, ta: number, wp: number }} G
 * @param {{ plates: boolean, winter: boolean, mouse: boolean, baseZ: number }} o
 */
function frontSide(G, { plates, winter, mouse, baseZ }) {
  const { b, n, H, xp, yv, pw, tp, ta, wp } = G;
  const vRows = distributeBoards(0, H, wp, 0), m = vRows.length;
  // borden: zo gelijk mogelijk verdeeld, hooguit drie planken per bord
  const nB = Math.ceil(m / 3), groups = [];
  for (let i = 0, j = 0; i < nB; i++) { const k = Math.round(((i + 1) * m) / nB); groups.push(vRows.slice(j, k)); j = k; }
  for (let k = 0; k < n; k++) {
    const xa = xp[k] + pw - 10, xb = xp[k + 1] + 10, wv = winter && k === 0;
    const xi0 = xp[k] + pw + (k >= 1 ? tp : 0) + (wv ? tp : 0), xi1 = xp[k + 1] - (wv ? tp : 0);
    const kl = [xi0 + 15, xi1 - 85];                                     // klampen 70 breed, 15 mm van de wanden
    const e0 = xp[0] + pw + tp + 3, e1 = xp[1] - tp - 3;                 // cellplast wintervak
    const name = wv ? 'Front board winter bay (with EPS)' : 'Front board';
    for (const row of plates ? groups : vRows.map((r) => [r])) {
      const z0 = row[0].a0, z1 = row[row.length - 1].a1;
      if (plates) b.begin(wv ? 'Front panel winter bay' : 'Front panel', 'boards on two battens on the inside; as one panel in the groove');
      for (const r of row) {
        if (wv) {
          const pieces = plates ? [[e0, kl[0] - 2], [kl[0] + 72, kl[1] - 2], [kl[1] + 72, e1]] : [[e0, e1]];
          for (const [c0, c1] of pieces) b.cladding({ name: 'Cellplast EPS 50 (glued to the front board)', poly: [[c0, yv - 17, r.a0], [c1, yv - 17, r.a0], [c1, yv - 17, r.a1], [c0, yv - 17, r.a1]], n: [0, 1, 0], as: [1, 0, 0], t: 50, colour: '#eef0f2', kg: 0.1 });
        }
        b.block({ name: plates ? name : `${name} (loose)`, section: '28x120', rip: r.rip, ripCuts: 1, min: [xa, yv - ta, r.a0], max: [xb, yv - ta + tp, r.a1], loose: plates ? 'panel: slides with its ledges in the rebate behind the front laths' : 'slides in the rebate behind the front laths', remark: mouse ? 'lift out from above with the lid open' : r === row[row.length - 1] ? 'two hand holes' : undefined });
        // twee greepgaten (2× Ø30 h.o.h. 70, ertussen uitzagen) bij de uiteinden: daar is het buigend moment klein
        if (r.a1 - r.a0 < 80 || mouse || r !== row[row.length - 1]) continue;
        const zm = (r.a0 + r.a1) / 2;
        for (const xc of [xp[k] + pw + 25 + 110, xp[k + 1] - 25 - 110])
          b.hole({ pos: [xc - 35, yv - ta, zm], dir: [0, 1, 0], d: 30, L: tp, to: [xc + 35, yv - ta, zm], label: 'hand hole 30 × 100 (2× Ø30 centre to centre 70, cut out in between)' });
      }
      if (!plates) continue;
      const zk0 = Math.max(z0, baseZ);                                  // vrij van de bodem
      for (const x0 of kl) {
        b.block({ name: 'Front panel batten', section: '28x70', min: [x0, yv - 17, zk0], max: [x0 + 70, yv + 11, z1], loose: 'belongs to the panel', remark: 'on the inside, inside the opening' });
        for (const r of row) {
          const a = Math.max(r.a0, zk0), c = Math.min(r.a1, z1);
          if (c - a > 20) b.screw({ pair: true, pos: [x0 + 35, yv + 11, (a + c) / 2], dir: [0, -1, 0], through: 28, receive: tp, insertion: 20, type: 'deckScrew', label: 'ledge–front board (from inside)' });
        }
      }
      b.end();
    }
  }
}

/**
 * Deksels: per vak (alle) of alleen op het wintervak, onder afschot met dakleer zodat de regen eraf loopt. Op de
 * afdekregels van de wanden een opdikking (45 breed, voor 20, achter 120 mm), achter een dekselregel 45 × 120 op
 * zijn kant; het deksel ligt daarop. Planken 28 × 120 van voor naar achter op klampen; voor een voorklamp die op de
 * voorlatten rust (dicht: geen muizengat tussen deksel en voorkant) en een schort met greep. Gedeeld: de voorste helft
 * klapt met twee scharnieren bovenop naar achteren op de achterste (de dagelijkse emmer), het hele deksel draait
 * achter om de dekselregel. Een ketting tussen de achterste klamp en de dekselregel houdt het open deksel net voorbij
 * verticaal vast: het klapt niet naar achteren.
 * @param {Bin} G
 * @param {{ every: boolean, w: {x0: number, x1: number, y0: number, y1: number} | null, shared: boolean, rho: number }} o
 */
function lids(G, { every, w, shared, rho }) {
  const { b, n, H, xp, X, yv, ya, pw, tp, ta, kButtJoint, xButtJoint } = G;
  const ya0 = ya - pw - 11, yB = ya0 + 45, yS = yv - ta - 2 * tp - 3, zA = H + tp, h0 = 20, hR = 120;
  const tg = (hR - h0) / (ya0 - yv), cf = Math.cos(Math.atan(tg)), sf = Math.sin(Math.atan(tg));
  const zu = (y) => zA + h0 + (y - yv) * tg, dz = tp / cf;                 // onderkant deksel; dikte verticaal
  const nL = [0, -sf, cf], vs = [0, tp * sf, tp * sf * tg];                // normaal; verschuiving: eindvlakken loodrecht
  const Q = (y, x, h = 0) => [x, y - h * sf, zu(y) + h * cf];
  
  // ---- steun: dekselregel achter en opdikkingen op de afdekregels ----
  b.begin('Slope rails', 'firrings on the cover rails and a rail at the back: the lid lies at a slope');
  for (const [a, c] of xButtJoint === null ? [[-X - 11, X + 11]] : [[-X - 11, xButtJoint], [xButtJoint, X + 11]]) b.block({ name: 'Rear lid rail', section: '45x120', min: [a, ya0, zA], max: [c, yB, zA + hR], remark: xButtJoint === null ? 'on edge on the rear cover rail' : 'on edge; butt joint on the centre of a post' });
  for (const [k, x0] of xp.entries()) for (const dx of k === kButtJoint ? [-24, 24] : [0]) b.screw({ pair: k !== kButtJoint, pos: [x0 + pw / 2 + dx, ya0 + 22.5, zA + hR], dir: [0, 0, -1], through: hR, receive: H + tp, insertion: tp + 50, type: 'structuralScrew6', label: 'lid ledge–capping rail–post' });
  for (let k = 0; k <= n; k++) {
    const xw = k === 0 ? -X - 11 : k === n ? X + 11 - 45 : xp[k] + pw / 2 - 22.5, P = (y, z) => [xw, y, z];
    b.part({ name: 'Lid firring', section: '45x145', poly: [P(yv, zA), P(ya0, zA), P(ya0, zu(ya0)), P(yv, zu(yv))], n: [1, 0, 0], as: [0, 1, 0], remark: `sawn at an angle: ${h0} mm front, ${hR} mm at the back (two from one board)` });
    for (const y of [yv + 100, Math.min((yv + ya0) / 2 + 60, yv + (70 - h0) / tg)]) b.screw({ pos: [xw + 22.5, y, zu(y)], dir: [0, 0, -1], through: zu(y) - zA, receive: tp, insertion: 20, type: screwType(zu(y) - zA + 20, true), label: 'firring–capping rail' });
  }
  b.end();

  // ---- deksels: planken dwars (langs x) op twee klampen van voor naar achter, binnen de opening ----
  const yM = (yS + yB) / 2, kg = { front: 0, whole: 0, chain: 0 };
  const parts = shared ? [{ y0: yS, y1: yM - 2, front: true }, { y0: yM + 2, y1: yB, front: false }] : [{ y0: yS, y1: yB, front: true }];
  const zT = (y) => zu(y) + dz;
  let m2 = 0, span = 0;
  for (let k = 0; k < n; k++) {
    if (!every && !(w && k === 0)) continue;
    const lx0 = k === 0 ? -X - 11 : xp[k] + pw / 2 + 2, lx1 = k === n - 1 ? X + 11 : xp[k + 1] + pw / 2 - 2, Wl = lx1 - lx0;
    const kx0 = (k === 0 ? xp[0] + pw + 11 : xp[k] + 120) + 10, kx1 = (k === n - 1 ? xp[n] - 11 : xp[k + 1] - 25) - 10;
    const kl = [kx0, kx1 - 70];
    span = Math.max(span, kl[1] - kl[0] - 70);
    b.begin(w && k === 0 ? 'Lid winter bay' : 'Lid', shared ? 'two parts: the front half folds back on top, the whole pivots at the back' : 'boards on ledges, apron with handle at the front, hinges at the back');
    let weightedWhole = 0;
    for (const d of parts) {
      // klampen van voor naar achter: achter de voorklamp (of de naad) tot vóór de dekselregel (of de naad)
      const ky0 = d.front ? yv + 2 : d.y0 + 3, ky1 = d.front && shared ? d.y1 - 3 : ya0 - 3 - 28 * sf;
      for (const x0 of kl) b.part({ name: 'Lid ledge', section: '28x70', poly: [Q(ky0, x0), Q(ky0, x0 + 70), Q(ky1, x0 + 70), Q(ky1, x0)], n: mul(nL, -1), as: [0, cf, sf], remark: 'flat under the boards, inside the opening' });
      let full = 2 * 28 * 70 * ((ky1 - ky0) / cf);
      if (d.front) {
        // voorklamp: onderkant plat op voorlatten en voorplanken (dicht), bovenkant onder het deksel
        const f0 = yS + tp, f1 = yv - 1, z0 = H, o0 = zu(f0) - z0 - 45, o1 = zu(f1) - z0 - 45;
        b.part({ name: 'Lid front cleat', section: '45x95', rip: f1 - f0, ripCuts: 1, poly: [[lx0, f0, z0], [lx1, f0, z0], [lx1, f1, z0], [lx0, f1, z0]], n: [0, 0, 1], as: [1, 0, 0], translate: [[0, 0, o0], [0, 0, o0], [0, 0, o1], [0, 0, o1]], remark: 'top angled (slope); rests tight on the front laths' });
        b.block({ name: 'Lid apron', section: '28x70', min: [lx0, yS, zu(yS) - 70], max: [lx1, yS + tp, zu(yS)], chamfer: { direction: [0, -1, -1], size: 6 }, remark: 'hangs in front of the front battens' });
        for (const x of [lx0 + 60, (lx0 + lx1) / 2, lx1 - 60]) b.screw({ pos: [x, yS, zu(yS) - 20], dir: [0, 1, 0], through: tp, receive: f1 - f0, insertion: 40, type: 'structuralScrew5', label: 'apron–front cleat' });
        b.hardware({ id: 'barHandle', pos: [(lx0 + lx1) / 2, yS, zu(yS) - 40], n: [0, -1, 0], as: [1, 0, 0], size: [180, 12, 30], label: 'handle 160', explanation: shared ? 'lift the front half' : 'lift the lid' });
        full += 45 * (f1 - f0) * Wl + 28 * 70 * Wl;
      }
      // planken dwars, rijen langs de helling (2 mm spleet), elk op beide klampen en voor op de voorklamp
      // achteraan een hele plank (ook boven de dekselregel nog op de klampen), een eventuele smalle voor
      const Ld = (d.y1 - d.y0) / cf;
      for (const r of distributeBoards(0, Ld, 120, 2, 60)) {
        const y0 = d.y1 - r.a1 * cf, y1 = d.y1 - r.a0 * cf;
        b.part({ name: 'Lid board', section: '28x120', rip: r.rip, ripCuts: 1, poly: [Q(y0, lx0), Q(y0, lx1), Q(y1, lx1), Q(y1, lx0)], n: nL, as: [1, 0, 0], translate: [vs, vs, vs, vs], remark: 'under roofing felt; 2 mm gap' });
        const o0 = Math.max(y0, ky0), o1 = Math.min(y1, ky1 - 30 * sf), yk = (o0 + o1) / 2;
        if (o1 - o0 > 25) for (const x0 of kl) b.screw({ pair: o1 - o0 > 60, pos: Q(yk, x0 + 35, -28), dir: nL, through: 28, receive: tp, insertion: 20, type: 'deckScrew', label: 'ledge–lid board (from below)' });
        if (d.front && y0 < yv - 1 && y1 > yS + tp) {
          const yq = (Math.max(y0, yS + tp) + Math.min(y1, yv - 1)) / 2, through = zu(yq) - H;
          for (const x of [lx0 + 60, lx1 - 60]) b.screw({ pair: true, pos: [x, yq, H], dir: [0, 0, 1], through, receive: tp, insertion: 20, type: screwType(through + 20, true), label: 'front cleat–lid board (from below)' });
        }
      }
      // wintervak: 50 mm cellplast onder de planken, tussen de klampen
      if (w && k === 0) b.cladding({ name: 'Cellplast EPS 50 (under the lid)', poly: [Q(ky0, kl[0] + 72), Q(ky0, kl[1] - 2), Q(ky1, kl[1] - 2), Q(ky1, kl[0] + 72)], n: mul(nL, -1), as: [1, 0, 0], t: 50, colour: '#eef0f2', kg: 0.3 });
      // dakleer over het deel, 100 mm om de randen gezet
      const T = (y, x) => add(Q(y, x, tp), vs);
      b.cladding({ name: 'Roofing felt (ytpapp) on the lid', poly: [T(d.y0, lx0), T(d.y0, lx1), T(d.y1, lx1), T(d.y1, lx0)], n: nL, as: [1, 0, 0], t: 3, colour: '#2f3033', kg: 0 });
      const opp = (Wl * (d.y1 - d.y0)) / cf / 1e6;
      m2 += ((Wl + 200) * ((d.y1 - d.y0) / cf + 200)) / 1e6;
      full += tp * Wl * ((d.y1 - d.y0) / cf);
      const weighted = (full / 1e9) * rho + opp * 4;
      if (d.front) kg.front = weighted;
      weightedWhole += weighted;
    }
    kg.whole = Math.max(kg.whole, weightedWhole);
    // scharnieren: achter op dekselregel en deksel (één vlak), gedeeld ook bovenop over de naad
    for (const x of [lx0 + 150, lx1 - 150]) hinge(b, { kind: 'hinge75', pos: [x, yB, zT(yB) - 18], n: [0, 1, 0], as: [1, 0, 0], hingeAxis: [1, 0, 0], group: 'lid', explanation: 'lid to the rear lid rail' });
    if (shared) for (const x of [lx0 + 150, lx1 - 150]) hinge(b, { kind: 'hinge75', pos: add(Q(yM, x, tp), vs), n: nL, as: [1, 0, 0], hingeAxis: [1, 0, 0], group: 'foldSeam', explanation: 'on top over the seam: the front half folds back' });
    // ketting: van het achtereind van een klamp naar de voorkant van de dekselregel, lengte zo dat het deksel 100° opengaat
    const xc = kl[0] + 35, ka = ya0 - 3 - 28 * sf - 40, L0 = Q(ka, xc, -28), Wk = [xc, ya0, zA + 30];
    const ay = yB, az = zT(yB) - 18, th = (100 * Math.PI) / 180, dy = L0[1] - ay, dzz = L0[2] - az;
    const Lo = [ay + dy * Math.cos(th) + dzz * Math.sin(th), az - dy * Math.sin(th) + dzz * Math.cos(th)];
    const lang = Math.hypot(Lo[0] - Wk[1], Lo[1] - Wk[2]), short = Math.hypot(L0[1] - Wk[1], L0[2] - Wk[2]);
    const bag = Math.sqrt(Math.max(0, (lang / 2) ** 2 - (short / 2) ** 2));
    b.chain([L0, [xc, (L0[1] + Wk[1]) / 2, (L0[2] + Wk[2]) / 2 - bag], Wk]);
    kg.chain = lang;
    b.end();
  }
  const nD = every ? n : 1;
  b.article('chainRoll8', Math.ceil((nD * (kg.chain + 60)) / 2000), template('chain ± {l} cm per lid: holds the open lid (does not fall backwards)', { l: Math.round((kg.chain + 60) / 10) }));
  b.article('eyeScrew', 2 * nD, 'chain to the rear batten and the lid rail');
  roofArticles(b, 'capSheet', m2);
  b.infoLine('Lid', shared
    ? template('front half ± {v} kg (lifting ± {fv} kg), whole ± {h} kg (± {fh} kg); slope {a}°, roofing felt', { v: Math.round(kg.front), fv: Math.round(kg.front / 2), h: Math.round(kg.whole), fh: Math.round(kg.whole / 2), a: Math.round((Math.atan(tg) * 180) / Math.PI) })
    : template('± {h} kg (lifting ± {fh} kg); slope {a}°, roofing felt', { h: Math.round(kg.whole), fh: Math.round(kg.whole / 2), a: Math.round((Math.atan(tg) * 180) / Math.PI) }));
  if (!shared && kg.whole / 2 > 10) b.message('warning', template('The lid weighs ± {h} kg: you lift ± {f} kg at the handle. Choose a split lid: then for the daily bucket you only lift the front half.', { h: Math.round(kg.whole), f: Math.round(kg.whole / 2) }));
  // sneeuw op het deksel (Torsby ± 3 kN/m²): een dekselplank tussen de klampen
  b.bending({ name: 'Lid board (snow)', L: span, t: 28, w: 120, n: 1, P: 0.625 * 3e-3 * 120 * span, duration: 'medium' });
}

/**
 * Bodem van planken 28 × 120 (zoals de Torsby-bak, daar 19 × 100) met 5 mm spleet, per vak op drie regels 45 × 70
 * plat op de grond, van boven geschroefd. Van de voorplanken (17 mm achter de voorkant) tot de achterwand; in het
 * wintervak binnen de binnenwanden, achter de geïsoleerde voorplanken.
 * @param {Bin} G
 * @param {{x0: number, x1: number, y0: number, y1: number} | null} w
 */
function baseBoards(G, w) {
  const { b, n, xp, yv, ya, pw, tp } = G;
  const A = axes(b);
  for (let k = 0; k < n; k++) {
    const winter = w && k === 0;
    const x0 = winter ? w.x0 : xp[k] + pw + (k >= 1 ? tp : 0), x1 = winter ? w.x1 : xp[k + 1];
    const y0 = winter ? w.y0 : yv - 17, y1 = winter ? w.y1 : ya;
    b.begin('Bottom', 'boards with 5 mm gap on three rails');
    for (const x of [x0 + 10, (x0 + x1) / 2 - 35, x1 - 80]) A.block('Bottom rail', '45x70', [x, y0, 0], [x + 70, y1, 45], { remark: 'flat on the ground (or on a few tiles)' });
    layer(A, { name: 'Bottom board', size: '28x120', s: [x0, x1], r: [y0, y1], surface: 45, gap: 5, label: undefined, fastening: 'outside', outside: true, extra: { remark: '5 mm gap: water drains away, worms can get through' } });
    b.end();
  }
}

/** Gaasbodem 5 × 5 mm onder de hele bak, rondom 100 mm omhoog tegen de binnenkant van de wanden geniet. @param {Bin} G */
function meshBase(G) {
  const { b, X, yv, ya, ta, tp } = G;
  const y0 = yv - ta, y1 = ya, x0 = -X + tp, x1 = X - tp;
  b.cladding({ name: 'Mesh base 5 × 5 mm', poly: [[x0, y0, -1], [x1, y0, -1], [x1, y1, -1], [x0, y1, -1]], n: [0, 0, 1], as: [1, 0, 0], t: 1, colour: '#8c9196', kg: 1, seeThrough: 0.5 });
  const m2 = ((x1 - x0 + 200) * (y1 - y0 + 200)) / 1e6;
  b.article('mouseMesh', Math.ceil(m2 * 10) / 10, 'mesh bottom under the bin, turned up 100 mm all round against the walls');
  b.article('meshStaples', 1, 'staple the mesh to the bottom boards every 100 mm');
}

/**
 * Regels van de gemeente (Torsby kommun, avfallsföreskrifter SuToHaMu §§ 28–29, torsby.se "Kompostering av
 * matavfall") en de inhoud per persoon (vuistregel Zweedse gemeenten: ≥ 50 l geïsoleerd, ≥ 100 l ongeïsoleerd).
 * @param {Bin} G
 * @param {{ p: any, mat: boolean, mouse: boolean, w: {x0: number, x1: number, y0: number, y1: number} | null, strawBay: boolean }} o
 */
function torsby(G, { p, mat, mouse, w, strawBay }) {
  const { b, n, vb, D, H, pw } = G;
  const nComp = strawBay ? n - 1 : n;
  if (mouse) b.infoLine('Pest-proof (skadedjurssäker)', 'openings ≤ 5 mm, mesh bottom 5 × 5 mm, lids on every bay, ventilation through the gaps');
  if (w) b.infoLine('Winter bay', template('{l} l inside, 50 mm EPS all round and in the lid', { l: Math.round(((w.x1 - w.x0) * (w.y1 - w.y0) * H) / 1e6) }));
  if (strawBay) b.infoLine('Litter bay (strövak)', 'last bay: litter (sawdust, wood chips, leaves); a scoop over every bucket of food waste');
  if (!mat) return;
  b.message('info', 'Torsby kommun: anyone composting food waste on their own plot must notify the miljö-, bygg- och räddningsnämnd in advance (compost notification (kompostanmälan), avfallsföreskrifter (waste regulations) § 29). The bin must be pest-proof (skadedjurssäker) – no openings larger than 5–8 mm (here 5 mm) – and well ventilated; you use the compost on your own plot. In a built-up area, discuss the location with the neighbours. Garden waste needs no notification (§ 28).');
  const needed = w ? 50 * p.persons : 100 * p.persons;
  const content = w ? ((w.x1 - w.x0) * (w.y1 - w.y0) * H) / 1e6 : (nComp * vb * (D - pw) * H) / 1e6;
  b.infoLine('Food waste volume', template('{l} l ({kind}); needed ± {needed} l for {p} people', { l: Math.round(content), kind: w ? 'winter bay, insulated' : 'uninsulated', needed, p: p.persons }));
  if (content < needed) b.message('warning', template('The bin is small for {p} people: {l} l, municipalities count on ± {needed} l. Choose larger bays or one more bay.', { p: p.persons, l: Math.round(content), needed }));
  if (!w) b.message('info', 'Without insulation, composting stops in a Värmland winter. Choose a winter bay, or take the food waste to the collection in winter.');
  if (!strawBay) b.message('info', 'Tip from the Torsby building guide: keep a bay (or a bucket) of litter at hand and sprinkle it over every load of food waste – that keeps the compost airy and odour-free.');
}
