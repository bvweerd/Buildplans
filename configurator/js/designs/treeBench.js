// Boomrondbank: zeshoekige bank rond een boom.
//  - 6 hoekframes: radiale regel 45x145 onder de zitting (precies onder de verstekvoeg), met twee
//    poten 45x95 ertegen (2 slotbouten per poot)
//  - zitplanken evenwijdig aan de zijden, beide uiteinden 30° verstek; de verstekken van twee
//    segmenten vallen samen op de regel; van onderaf door de regel geschroefd
import { parseSize } from '../core/catalogue.js';
import { distribution, axes, cornerCleat, CORNER_CLEAT } from '../blocks/basis.js';
import { rad, norm } from '../core/geo.js';
import { WOOD_OUTSIDE, finishParameter, fixMatParameter, speciesParameter, screwType } from '../blocks/parameters.js';


export default {
  id: 'treeBench', name: 'Tree bench (hexagonal)', sv: 'Trädbänk / runt träd', category: 'Garden & patio', outside: true,
  description: 'Hexagonal bench around a tree: mitred seat boards on six corner frames, optionally with a backrest on the inside (back towards the trunk). Leave enough room for the trunk to grow.',
  parameters: [
    { id: 'inside', label: 'Clear space for the trunk', group: 'Dimensions', type: 'number', unit: 'mm', min: 400, max: 1200, step: 10, defaultValue: 700, hint: 'between the flats (with backrest: between the armrests); trunk + ± 15 cm growing space all round' },
    { id: 'seatDepth', label: 'Seat depth', group: 'Dimensions', type: 'number', unit: 'mm', min: 350, max: 550, step: 10, defaultValue: 430 },
    { id: 'seatHeight', label: 'Seat height', group: 'Dimensions', type: 'number', unit: 'mm', min: 380, max: 480, step: 10, defaultValue: 450 },
    { id: 'backrest', label: 'Backrest (inside, back towards the tree)', group: 'Dimensions', type: 'tick', defaultValue: false },
    { id: 'backAngle', label: 'Back angle', group: 'Dimensions', type: 'number', unit: '°', min: 5, max: 20, step: 1, defaultValue: 12, isVisible: (p) => p.backrest, hint: 'backward tilt relative to vertical' },
    { id: 'backHeight', label: 'Backrest height', group: 'Dimensions', type: 'number', unit: 'mm', min: 300, max: 500, step: 10, defaultValue: 400, isVisible: (p) => p.backrest, hint: 'above the seat' },
    { id: 'board', label: 'Seat boards', group: 'Material', type: 'choice', defaultValue: '45x120', options: ['28x120', '28x145', '45x95', '45x120', '45x145'].map((m) => ({ value: m, label: m.replace('x', ' × ') + ' mm' })) },
    { id: 'gap', label: 'Gap between boards', group: 'Material', type: 'number', unit: 'mm', min: 4, max: 12, step: 1, defaultValue: 7 },
    speciesParameter(WOOD_OUTSIDE),
    fixMatParameter('stainless_a2'),
    finishParameter('woodOil'),
  ],
  groups: (p) => WOOD_OUTSIDE[p.material].groups,
  build(p, b) {
    const { t: tz, w: wz } = parseSize(p.board);
    const Hs = p.seatHeight, t30 = Math.tan(rad(30)), c30 = Math.cos(rad(30));
    const zRt = Hs - tz, zRb = zRt - 145;
    if (zRb < 150) { b.message('error', 'Seat height too low.'); b.abort(); return; }
    const V = (r, phi, z) => [r * Math.cos(phi), r * Math.sin(phi), z];
    const add = (a, c, f = 1) => a.map((v, i) => v + f * c[i]);

    // ---- rugleuning aan de BINNENKANT (je zit met je rug naar de stam, kijkt naar buiten): per hoek twee schuine
    //      halve stijlen 45x70 aan weerszijden van de naar binnen verlengde hoekregel (slotbouten), voorkant schuin
    //      gezaagd; daarop per segmentkant een rugklamp 28x120 (samen een V om de hoek, verstek op de hoeklijn); de
    //      rugplanken lopen vóór de klampen tot de hoeklijn (verstek, zoals de zitting) en worden van achteren door de
    //      klamp geschroefd (rugleuning-les). De leuning helt naar de stam.
    const back = !!p.backrest, beta = rad(p.backAngle ?? 12), tbR = Math.tan(beta);
    const sp = p.gap, nR = Math.max(2, Math.floor((p.backHeight - 60 + sp) / (wz + sp)));
    const sR = (i) => 60 / Math.cos(beta) + i * (wz + sp);  // langs de helling, vanaf de zitting
    const zTop = Hs + (sR(nR - 1) + wz) * Math.cos(beta);
    const cb = Math.cos(beta), sb = Math.sin(beta), KL = 28, KB = 120;   // rugklamp 28 × 120 (trall): genoeg om de planken náást de stijl van achteren te schroeven
    const SW = 70, wrS = SW / Math.cos(Math.atan(tbR / c30));        // horizontale breedte schuine stijl (langs de hoeklijn)
    // apothema van de vlakken van de rug op hoogte z (a0 = voorkant rugplank op zithoogte): voorkant plank, achterkant
    // klamp = voorkant stijl; de stijl (vlak naast de hoekregel, afstand d tot de hoeklijn) ligt met d = 22,5 vooraan
    const backSurfaces = (a0) => {
      const aF = (z) => a0 - (z - Hs) * tbR, aK = (z) => aF(z) - (tz + KL) / cb;
      const rF = (z, d = 22.5) => (aK(z) - 0.5 * d) / c30;   // voorkant stijl langs de hoeklijn
      return { aF, aK, rF, rBack: (z) => rF(z) - wrS };
    };
    const zSb = zRb - 20;                                     // onderkant stijl
    // vrije ruimte voor de stam: zonder leuning = binnenkant zitting; met leuning = binnenkant leuning bovenaan
    // binnenste punt van de leuning (apothema) als functie van ri: bovenkant rugplank achter, binnenkant stijl
    // bovenaan en het binnenste eind van de hoekregel; alles schuift 1-op-1 mee met ri
    const innermost = (ri0) => {
      const v = backSurfaces(ri0 - 36 - tz * tbR);
      return Math.min(v.aK(zTop), v.rBack(zTop) * c30 + 11.25, (v.rBack(zRt) - 25) * c30);
    };
    const ri = p.inside / 2 + (back ? p.inside / 2 - innermost(p.inside / 2) : 0), ro = ri + p.seatDepth;
    const pl = distribution(ri, ro, wz, p.gap, 'equal');
    const aF0 = ri - 36 - tz * tbR;                           // voorkant rug (apothema, kant van de zitter) op zithoogte
    const { aF, rF, rBack } = backSurfaces(aF0);                // helt naar binnen (naar de stam)
    const rA0 = ri / c30 + 15, rB = ro / c30 - 25;          // regel langs de hoeklijn, onder de zitting
    const rA = back ? rBack(zRt) - 25 : rA0;               // hoekregel verlengd tot achter (binnen) de stijlen
    const legMin = back ? Math.max(rA0 + 30, rF(zSb) + 8) : rA0 + 30;
    // hoekbalkjes (läkt 28 × 45, bouwsteen hoekbalkje) aan beide kanten van de hoekregel, bovenkant gelijk: de zitplanken worden van onderaf met
    // korte schroeven door het balkje vastgezet (niet met 160 mm door de hele regel – hoekbalkje-les). Aan de kant
    // van de poten (+q) loopt het balkje tussen de poten door; een plankeind boven een poot gaat schuin vanuit de poot.
    const legs = [[legMin, legMin + 95], [rB - 125, rB - 30]], HB = CORNER_CLEAT.outside;
    const rb0 = back ? Math.max(rA, rF(zRt - 45) + 3) : rA;
    const battens = {
      [-1]: [[rb0, rB]],
      [1]: [[rb0, legs[0][0]], [legs[0][1], legs[1][0]], [legs[1][1], rB]].filter(([a, c]) => c - a >= 60),
    };
    const k = { HB, Hs, KB, KL, SW, V, aF, add, battens, c30, cb, nR, pl, legMin, legs, rA, rB, rBack, rF, ri, ro, back, sR, sb, t30, tbR, tz, wz, zRb, zRt, zSb, zTop };
    cornerFrames(p, b, k);
    seatBoards(p, b, k);
    backrest(p, b, k);
    strengthAndInfo(p, b, k);
  },
};

/** Zes hoekframes: hoekregel met twee poten, hoekbalkjes en (met rugleuning) de halve rugstijlen. */
function cornerFrames(p, b, k) {
  const { KL, SW, V, add, battens, c30, legMin, rA, rB, rBack, rF, back, sb, tbR, tz, zRb, zRt, zSb, zTop } = k;
  for (let k = 0; k < 6; k++) {
    const phi = rad(60 * k), c = [Math.cos(phi), Math.sin(phi), 0], q = [-Math.sin(phi), Math.cos(phi), 0];
    b.begin('Corner frame', 'radial rail 45 × 145 with two legs 45 × 95, carriage bolts');
    const R0 = add(V(rA, phi, zRb), q, -22.5), R1 = add(V(rB, phi, zRb), q, -22.5);
    b.part({ name: 'Corner rail', section: '45x145', poly: [R0, R1, add(R1, [0, 0, 145]), add(R0, [0, 0, 145])], n: q, as: c, length: rB - rA, remark: 'under the mitre joint of the seat boards' + (back ? '; runs inwards to behind the back stiles' : '') });
    for (const [name, r] of /** @type {[string, number][]} */ ([['Inner leg', legMin], ['Outer leg', rB - 30 - 95]])) {
      const P0 = add(V(r, phi, 0), q, 22.5), P1 = add(V(r + 95, phi, 0), q, 22.5);
      b.part({ name, section: '45x95', poly: [P0, P1, add(P1, [0, 0, zRt]), add(P0, [0, 0, zRt])], n: q, as: [0, 0, 1], length: zRt });
      for (const [dr, z] of [[30, zRt - 40], [65, zRb + 40]]) b.bolt({ pos: add(V(r + dr, phi, z), q, 67.5), dir: q.map((v) => -v), clamp: 90, d: 10, label: 'leg–corner rail' });
    }
    const AH = axes(b, { u: c, v: q });                      // u langs de hoeklijn, v dwars op de hoekregel
    for (const sg of [1, -1]) for (const [r0, r1] of battens[sg]) cornerCleat(AH, { u0: r0, u1: r1, v: sg * 22.5, side: sg, z: zRt, receive: 45, label: 'corner cleat–corner rail (+ glue)' });
    if (back) for (const sg of [1, -1]) {
      // halve stijl: zijvlak tegen de hoekregel (d = 22,5), voorkant evenwijdig aan de rugklamp van zijn segment
      // (aan de buitenkant d = 67,5 dus 26 mm verder naar binnen)
      const dV = 0.5 * 45 / c30, S = (r, z, d) => add(V(r, phi, z), q, sg * d);
      const zSt = zTop - sb * (tz + KL);                        // bovenkant gelijk met de achterkant van de klamp
      const d0 = sg > 0 ? 22.5 : 67.5, poly = [[rBack(zSb), zSb], [rF(zSb, d0), zSb], [rF(zSt, d0), zSt], [rBack(zSt), zSt]].map(([r, z]) => S(r, z, d0));
      const vs = sg > 0 ? -dV : dV, front = c.map((x) => x * vs), zero = [0, 0, 0];
      const tilt = Math.atan(tbR / c30);
      b.part({ name: 'Back stile', section: `45x${SW}`, poly, n: q, as: [-c[0] * Math.sin(tilt), -c[1] * Math.sin(tilt), Math.cos(tilt)], translate: [zero, front, front, zero], length: (zSt - zSb) / Math.cos(tilt), remark: 'half stile next to the corner rail; bottom and top horizontal, front 30° angled (parallel to the back cleat)' });
    }
    if (back) for (const z of [zRt - 40, zRb + 40]) b.bolt({ pos: add(V(rBack(z) + 35, phi, z), q, 67.5), dir: q.map((v) => -v), clamp: 135, d: 10, label: 'back stile–corner rail–back stile' });
    b.end();
  }
}

/** Zitplanken per segment, verstek 30° aan beide uiteinden. */
function seatBoards(p, b, k) {
  const { HB, V, add, battens, c30, pl, legs, t30, tz, zRt } = k;
  for (let k = 0; k < 6; k++) {
    const ph = rad(60 * k + 30), nrm = [Math.cos(ph), Math.sin(ph), 0], tg = [-Math.sin(ph), Math.cos(ph), 0];
    for (const qq of pl) {
      const P = (a, t2) => add(add([0, 0, zRt], nrm, a), tg, t2);
      const poly = [P(qq.a0, -qq.a0 * t30), P(qq.a0, qq.a0 * t30), P(qq.a1, qq.a1 * t30), P(qq.a1, -qq.a1 * t30)];
      b.part({ name: 'Seat board', visible: 'upper', section: p.board, rip: qq.rip, ripCuts: qq.rip ? 1 : 0, poly, n: [0, 0, 1], as: tg, length: 2 * qq.a1 * t30, angleA: 30, angleB: 30, remark: 'both ends 30° mitre' });
      // elk uiteinde van onderaf door het hoekbalkje aan zijn kant van de hoekregel (2 schroeven); boven een poot
      // schuin vanuit de buitenkant van de poot omhoog in de plank
      for (const e of [-1, 1]) {
        const phiC = ph + e * rad(30), qC = [-Math.sin(phiC), Math.cos(phiC), 0], sg = -e;   // plank ligt aan kant −e·qC
        const P = (r, z, qq2) => add(V(r, phiC, z), qC, sg * qq2);
        const rFrom = (f) => (qq.a0 + f * (qq.a1 - qq.a0) - 0.5 * (22.5 + HB.b / 2)) / c30;   // hart balkje onder het plankdeel op fractie f
        const fs = [0.22, 0.78, 0.36, 0.64, 0.5], needed = qq.a1 - qq.a0 >= 70 ? 2 : 1;
        const atBatten = fs.map(rFrom).filter((r) => battens[sg].some(([r0, r1]) => r >= r0 + 15 && r <= r1 - 15));
        const chosen = [];
        for (const r of atBatten) if (chosen.length < needed && chosen.every((x) => Math.abs(x - r) >= 30)) chosen.push(r);
        const ins = Math.min(tz - 6, 25);
        for (const r of chosen) b.screw({ pos: P(r, zRt - HB.h, 22.5 + HB.b / 2), dir: [0, 0, 1], through: HB.h, receive: tz, insertion: ins, type: screwType(HB.h + ins, true), label: 'seat board–corner cleat (from below)' });
        if (chosen.length >= needed || sg < 0) continue;
        const atLeg = fs.map(rFrom).filter((r) => legs.some(([r0, r1]) => r >= r0 + 15 && r <= r1 - 15) && chosen.every((x) => Math.abs(x - r) >= 30));
        const dS = norm(add(qC.map((v) => -sg * 0.5 * v), [0, 0, 0.866]));
        for (const r of atLeg.slice(0, needed - chosen.length)) b.screw({ pos: P(r, zRt - 30, 67.5), dir: dS, through: 35, receive: tz / 0.866, insertion: 20, type: 'structuralScrew5', label: 'seat board–leg (angled from below)' });
      }
    }
  }
}

/** Rugklampen en rugplanken aan de binnenkant. */
function backrest(p, b, k) {
  const { Hs, KB, KL, SW, aF, add, c30, cb, nR, back, sR, sb, t30, tbR, tz, wz, zRt, zTop } = k;
  if (back) {
    const sTop = sR(nR - 1) + wz;
    for (let k = 0; k < 6; k++) {
      const ph = rad(60 * k + 30), nrm = [Math.cos(ph), Math.sin(ph), 0], tg = [-Math.sin(ph), Math.cos(ph), 0];
      const nB = [-cb * nrm[0], -cb * nrm[1], -sb];               // dikte naar binnen (naar de stam)
      // punt op de hoeklijn-snede (verticaal vlak door de hoeklijn) aan eind e, op helling s2, k2 mm achter de voorkant
      const Pe = (s2, e, k2) => { const z = Hs + s2 * cb - sb * k2, a = aF(Hs + s2 * cb) - cb * k2; return add(add([0, 0, z], nrm, a), tg, e * a * t30); };
      const inw = (pt, e, d) => add(pt, tg, -e * d / c30);       // d mm (loodrecht) van de hoeklijn-snede af
      const vEnd = (e, k2) => tg.map((v) => -e * v * cb * k2 * t30);   // achterkant ligt dichter bij het hart: korter
      const zero = [0, 0, 0];
      // rugklamp per kant: in verstek op de hoeklijn, plat achter de planken, op de halve stijl geschroefd
      for (const e of [-1, 1]) {
        const s0k = sR(0), poly = [Pe(s0k, e, tz), Pe(sTop, e, tz), inw(Pe(sTop, e, tz), e, KB * c30), inw(Pe(s0k, e, tz), e, KB * c30)];
        b.part({ name: 'Back cleat', section: `${KL}x${KB}`, poly, n: nB, as: [0, 0, 1].map((_, i) => (i < 2 ? -tbR * nrm[i] : 1) / Math.hypot(tbR, 1)), translate: [vEnd(e, KL), vEnd(e, KL), zero, zero], length: sTop - s0k, angleA: 30, angleB: 30, remark: 'flat behind the back boards; one long side mitred (30°, vertical) on the corner line' });
        // schuin door de klamp (± 22 mm naar de hoeklijn): start zo dat hij midden in de stijl uitkomt
        for (const s2 of [s0k + 35, sTop - 35]) b.screw({ pos: inw(Pe(s2, e, tz), e, 45 + 0.5 * cb * KL), dir: nB, through: KL, receive: 60, insertion: 40, type: 'structuralScrew5', label: 'back cleat–back stile (in front of the boards)' });
      }
      for (let i = 0; i < nR; i++) {
        const s0 = sR(i), s1 = s0 + wz;
        const poly = [Pe(s0, -1, 0), Pe(s0, 1, 0), Pe(s1, 1, 0), Pe(s1, -1, 0)];
        b.part({ name: 'Back board', visible: 'front', section: p.board, poly, n: nB, as: tg, translate: [vEnd(-1, tz), vEnd(1, tz), vEnd(1, tz), vEnd(-1, tz)], length: 2 * aF(Hs + s0 * cb) * t30, angleA: 30, angleB: 30, remark: 'both ends 30° mitre (vertical, on the corner line)' });
        // van achteren door de rugklamp (naast de stijl), 2 schroeven per uiteinde
        for (const f of [0.3, 0.7]) for (const e of [-1, 1]) b.screw({ pos: inw(Pe(s0 + f * wz, e, tz + KL), e, 85), dir: nB.map((v) => -v), through: KL, receive: tz, insertion: tz - 8, type: 'structuralScrew5', label: 'back board–back cleat (from behind)' });
      }
    }
    b.bending({ name: 'Back board (leaning)', L: 2 * (aF(Hs) * t30), t: tz, w: wz, n: 1, P: 400 });
    // per hoek leunen ± 2 mensen (1 kN) op 2/3 van de leuning, ingeklemd bij de bovenste bout: twee halve stijlen 45 × 70
    b.bending({ name: 'Back stiles per corner (leaning)', L: Hs + (2 / 3) * (zTop - Hs) - (zRt - 40), t: SW, w: 45, n: 2, P: 1000, kind: 'cantilever' });
    b.infoLine('Backrest', `inside (back towards the trunk): ${nR} boards per side, ${p.backAngle}° backwards, top at ${Math.round(zTop)} mm`);
  }
}

/** Sterkte, maten, info en bouwstappen. */
function strengthAndInfo(p, b, k) {
  const { Hs, c30, pl, rA, rB, ri, ro, back, t30, tz, wz } = k;
  const spanMax = 2 * pl[pl.length - 1].a1 * t30;
  b.bending({ name: 'Outer seat board (person 100 kg)', L: spanMax, t: tz, w: wz, n: 1, P: 1000 });
  b.bending({ name: 'Corner rail (2 people)', L: rB - rA - 120, t: 145, w: 45, n: 1, P: 2000 });

  const Ro = ro / c30;
  b.size('upper', [-Ro, 0, Hs], [Ro, 0, Hs], 'h', 'lower', 0);
  b.size('upper', [0, -ro, Hs], [0, ro, Hs], 'v', 'right', 0);
  b.size('upper', [0, -ri, Hs], [0, ri, Hs], 'v', 'left', 0);
  b.size('front', [-Ro, 0, 0], [-Ro, 0, Hs], 'v', 'left', 0);
  b.infoLine('Outside dimension', `${Math.round(2 * Ro)} mm across the corners, ${Math.round(2 * ro)} mm across the flats`);
  b.infoLine('Opening', `${p.inside} mm free ${back ? 'between the armrests' : 'between the flats'}: trunk max. ± ${Math.max(0, p.inside - 300)} mm (15 cm room to grow all round)`);
  b.infoLine('Seats', `${Math.max(6, Math.round((6 * 2 * ((ri + ro) / 2) * t30) / 550))}`);
  b.step('For each segment cut the seat boards with a 30° mitre at both ends (length along the long side, see cut list); cut a trial segment first.');
  b.step('Make six corner frames: corner rail with two legs, drill Ø11 and fix with carriage bolts. Glue and screw a corner cleat 28 × 45 (28 high) on both sides against the corner rail, tops flush (on the leg side, between the legs).');
  b.step('Set the frames around the tree on tiles or paving slabs (don\'t dig into the roots), at the corners of a hexagon; level them.');
  b.step('Lay the boards per segment: innermost board first, mitre joint exactly on the centre of the corner rail, gap with spacers. Screw them from below through the corner cleats (2 per end); above a leg, angled from the leg.');
  if (back) b.step('Backrest (inside, back towards the tree): at each corner fit two half back stiles 45 × 70 against the inward extension of the corner rail, angled towards the trunk (carriage bolts through). Screw a back cleat 28 × 120 onto each stile (mitre on the corner line, together a V). Cut the back boards with a 30° mitre like the seat, lay them in front of the cleats (mitre joint on the corner line) and screw them from behind through the cleats, from bottom to top.');
  b.step('Round over all edges and finish with garden oil.');
}
