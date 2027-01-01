// Classic picnic table with fixed benches (A-frame legs, carriage bolts).
import { parseSize } from '../core/catalogue.js';
import { rad, norm } from '../core/geo.js';
import { topParameters, buildTop } from '../blocks/top.js';
import { axes, cornerCleat, CORNER_CLEAT, clip } from '../blocks/basis.js';
import { finishParameter, fixMatParameter, speciesParameter, WOOD_OUTSIDE } from '../blocks/parameters.js';

const MATERIAL = {
  treated: { label: 'Pressure-treated (NTR/AB)', groups: ['pressureTreated', 'deckingBoards'] },
  spruce: { label: 'Untreated spruce C24 (paint/oil)', groups: WOOD_OUTSIDE.spruce.groups },
};

export default {
  id: 'picnicTable',
  category: 'Garden furniture',
  name: 'Picnic table',
  sv: 'Picknickbord',
  outside: true,
  marketPrice: { wording: 'Picnic table 177 cm pressure-treated (Hortus, flat-pack kit, thinner wood)', price: 2069, source: 'Byggmax 2026-11-30' },
  description: 'Classic picnic table with fixed benches. A-frame legs with carriage bolts, braces for stiffness. Entirely of standard structural timber.',
  parameters: [
    { id: 'length', label: 'Top length', group: 'Dimensions', type: 'number', unit: 'mm', min: 1200, max: 2700, step: 100, defaultValue: 1800 },
    { id: 'topBoards', label: 'Number of top boards', group: 'Dimensions', type: 'number', min: 4, max: 7, step: 1, defaultValue: 5, hint: 'determines the width of the top' },
    { id: 'tableHeight', label: 'Table height', group: 'Dimensions', type: 'number', unit: 'mm', min: 600, max: 800, step: 10, defaultValue: 740 },
    { id: 'seatHeight', label: 'Seat height', group: 'Dimensions', type: 'number', unit: 'mm', min: 320, max: 480, step: 10, defaultValue: 440 },
    { id: 'overhang', label: 'Top overhang beyond the legs', group: 'Dimensions', type: 'number', unit: 'mm', min: 150, max: 450, step: 10, defaultValue: 260 },
    { id: 'legAngle', label: 'Leg angle', group: 'Construction', type: 'number', unit: '°', min: 15, max: 30, step: 1, defaultValue: 22 },
    { id: 'personKg', label: 'Weight of heaviest person', group: 'Construction', type: 'number', unit: 'kg', min: 30, max: 150, step: 5, defaultValue: 100, hint: 'for the strength and tipping calculation' },
    speciesParameter(MATERIAL),
    { id: 'topSection', label: 'Top boards + seat', group: 'Material', type: 'choice', defaultValue: '45x145', options: ['45x145', '45x120', '45x195', '34x145', '28x145', '28x120'].map((m) => ({ value: m, label: m.replace('x', ' × ') + ' mm' })) },
    ...topParameters({ inside: false, defaultValueType: 'boards', sectionList: [], direction: false, group: 'Table top' }).filter((x) => !['topSheet', 'topSection'].includes(x.id)),
    { id: 'frameSection', label: 'Legs, rails, braces', group: 'Material', type: 'choice', defaultValue: '45x95', options: ['45x95', '45x120', '45x145'].map((m) => ({ value: m, label: m.replace('x', ' × ') + ' mm' })) },
    fixMatParameter('stainless_a2', { a4: true }),
    finishParameter('woodOil'),
  ],

  groups: (p) => MATERIAL[p.material].groups,

  build(p, b) {
    const { t: tb, w: wb } = parseSize(p.topSection);
    const { t: tf, w: wf } = parseSize(p.frameSection);
    const glued = p.topType === 'glued';
    const gap = glued ? 0 : p.topGap, gapSeat = Math.max(6, p.topGap ?? 8);
    const n = p.topBoards;
    const wTop = glued && p.topRipping ? wb - 6 : wb;
    const L = p.length, H = p.tableHeight, Hs = p.seatHeight;
    const B = n * wTop + (n - 1) * gap;          // width of the top
    const Hc = H - tb;                           // underside of the top = top of the rail
    const supTop = Hs - tb, supBottomZ = supTop - wf; // seat bearer
    const supMid = (supTop + supBottomZ) / 2;
    const xf = L / 2 - p.overhang;               // outside of the legs
    const a = rad(p.legAngle);
    const d = wf / (2 * Math.cos(a));            // half the horizontal leg width
    const Lc = B - 40;                           // length of the top rail
    const yT = Lc / 2 - 55 - d;                  // centre of the leg at the top (bolt ≥ 4·d from the end of the rail)
    const yF = yT + Hc * Math.tan(a);            // centre of the leg at the bottom
    const yc = (z) => yF + (yT - yF) * (z / Hc); // centre of the leg at height z
    const yi = Math.max(B / 2 + 40, yc(Hs - tb) + d + 15); // inside of the seat (the leg slopes: the underside of the seat board decides)
    const yo = yi + 2 * wb + gapSeat;              // outside of the seat

    const geoError = yT < d + 10 || supBottomZ < 120 || supTop > Hc - wf - 20 || xf < 300;
    if (yT < d + 10) b.message('error', `Top too narrow (${Math.round(B)} mm) for these legs: the legs touch each other at the top. More or wider top boards, or a smaller leg angle.`);
    if (supBottomZ < 120) b.message('error', 'Seat height too low for this board thickness/rail height.');
    if (supTop > Hc - wf - 20) b.message('error', `Seat height too high relative to table height: bench support and top rail clash. Maximum ${Math.floor(Hc - wf - 20 + tb)} mm seat height.`);
    if (H - Hs < 260 || H - Hs > 330) b.message('warning', `Table difference–seat is ${H - Hs} mm; comfortable is 270–310 mm.`);
    if (xf < 300) b.message('error', 'Overhang too large for this length.');
    if (p.overhang > 0.22 * L + 60) b.message('warning', 'Large overhang: table can tip if someone leans on the end.');
    if (yo - (yF + d) > 160) b.message('warning', `Seat projects ${Math.round(yo - (yF + d))} mm beyond the base – tipping risk. Increase the leg angle.`);
    if (yi > B / 2 + 140) b.message('warning', 'Seat is far from the top; do not increase the leg angle any further, or lower the seat height.');
    if (geoError) { b.abort(); return; }
    if (2 * (xf - 1.5 * tf) > 1600 && yT - d < tf / 2 + 5) { b.message('error', `Top too narrow (${Math.round(B)} mm) for the middle A-frame: the legs hit the long beam. Choose more or wider top boards.`); b.abort(); return; }   // geometry is not possible: do not build further

    const frames = [1, -1];
    const xs = xf - 1.5 * tf;                      // centre of the seat bearer / top rail
    const middle = 2 * xs > 1600;                  // long table: third A-frame in the middle
    const railX = [], frameInfo = [];
    const k = { B, H, Hc, Hs, L, Lc, a, d, frameInfo, frames, gap, gapSeat, middle, n, railX, supBottomZ, supMid, supTop, tb, tf, glued, wb, wf, xf, xs, yF, yT, yc, yi, yo };
    aFrames(p, b, k);
    Object.assign(k, longBeam(p, b, k));
    const bracesOut = braces(p, b, k);              // before the top: after it nobody reaches the long beam
    if (!bracesOut) return;
    Object.assign(k, bracesOut, topAndSeatings(p, b, k));
    strengthAndInfo(p, b, k);
  },
};

/** A-frames: legs, top rail and seat bearer. */
function aFrames(p, b, k) {
  const { Hc, Lc, a, d, frameInfo, frames, middle, railX, supBottomZ, supMid, supTop, tf, wf, xf, yF, yT, yc, yo } = k;
  for (const f of middle ? [1, -1, 0] : frames) {
    b.begin(f === 0 ? 'A-frame (middle)' : 'A-frame', 'two legs with top rail and bench support, carriage bolts M10');
    const legX0 = f > 0 ? xf - tf : f < 0 ? -xf : -tf;          // leg
    const inX0 = f > 0 ? xf - 2 * tf : f < 0 ? -xf + tf : 0;   // rail + seat bearer (inside the legs)
    railX.push(inX0 + tf / 2); frameInfo.push({ f, inX0 });
    b.block({ name: 'Top rail', visible: 'upper', section: p.frameSection, chamfer: { direction: [0, 0, -1], size: wf >= 120 ? 20 : Math.round(wf * 0.35) },  min: [inX0, -Lc / 2, Hc - wf], max: [inX0 + tf, Lc / 2, Hc] });
    b.block({ name: 'Bench support', section: p.frameSection, chamfer: { direction: [0, 0, -1], size: wf >= 120 ? 20 : Math.round(wf * 0.35) },  min: [inX0, -yo, supBottomZ], max: [inX0 + tf, yo, supTop] });
    for (const s of [1, -1]) {
      const poly = [
        [legX0, s * (yF + d), 0], [legX0, s * (yF - d), 0],
        [legX0, s * (yT - d), Hc], [legX0, s * (yT + d), Hc],
      ];
      b.part({
        name: 'Leg', section: p.frameSection, poly, n: [1, 0, 0], as: norm([0, s * (yT - yF), Hc]),
        length: Hc / Math.cos(a) + wf * Math.tan(a), angleA: p.legAngle, angleB: p.legAngle,
        remark: 'cut both ends parallel',
      });
      // carriage bolts: head on the outside of the leg
      const xHead = f > 0 ? xf : f < 0 ? -xf : -tf;
      // ≥ 4·d (40 mm) from the end of the leg and ≥ 2·d from the edges of the rail
      const boltZ = wf >= 120 ? [Hc - 45, Hc - wf + 25] : [Hc - wf / 2];
      for (const z of boltZ) b.bolt({ pos: [xHead, s * yc(z), z], dir: [f > 0 ? -1 : 1, 0, 0], clamp: 2 * tf, label: 'leg–top rail' });
      for (const z of [supMid + wf * 0.23, supMid - wf * 0.23]) b.bolt({ pos: [xHead, s * yc(z), z], dir: [f > 0 ? -1 : 1, 0, 0], clamp: 2 * tf, label: 'leg–bench support' });
    }
    b.end();
  }
}

/** Long beam on edge in the middle, between the top rails. */
function longBeam(p, b, k) {
  const { Hc, frames, middle, tf, wf, xf } = k;
  const xb = xf - 2 * tf;                         // inside of the top rail / seat bearer
  if (!middle) b.block({ name: 'Long beam', section: p.frameSection, min: [-xb, -tf / 2, Hc - wf], max: [xb, tf / 2, Hc], remark: 'on edge under the middle of the top, between the top rails' });
  else {
    // two parts: from each outer top rail to the middle one; screwed at an angle (toe screw) into the middle rail
    b.block({ name: 'Long beam', section: p.frameSection, min: [-xb, -tf / 2, Hc - wf], max: [0, tf / 2, Hc], remark: 'on edge, between outer and middle top ledge' });
    b.block({ name: 'Long beam', section: p.frameSection, min: [tf, -tf / 2, Hc - wf], max: [xb, tf / 2, Hc], remark: 'on edge, between middle and outer top ledge' });
    for (const [x, sy, dx] of [[-70, -1, 1], [tf + 70, 1, -1]]) for (const z of [Hc - wf * 0.3, Hc - wf * 0.7])
      b.screw({ pos: [x, sy * tf / 2, z], dir: norm([dx, -sy * 0.6, 0]), through: 82, receive: 50, insertion: 50, type: 'structuralScrew6', label: 'long beam–middle rail (angled)' });
  }
  for (const f of frames) for (const dz of [-0.25, 0.25]) b.screw({ fromRear: true, pos: [f * (xb + tf), 0, Hc - wf / 2 + dz * wf], dir: [-f, 0, 0], through: tf, receive: 2 * xb, insertion: 80, type: 'structuralScrew6', label: 'top rail–long beam' });
  return { xb };
}

/** Corner cleats, top boards and seats. */
function topAndSeatings(p, b, k) {
  const { B, Hc, Hs, L, Lc, d, frameInfo, gapSeat, n, supTop, tb, tf, wb, yT, yc, yi, yo } = k;
  const AY = axes(b, { u: [0, 1, 0], v: [1, 0, 0] });      // u = y, v = x
  const HB = CORNER_CLEAT.outside;
  const yLeg = Math.min(yT, yc(Hc - HB.h)) - d - 3;       // inside of the leg at the height of the cleat
  const topBattens = [], seatBattens = [];
  for (const { f, inX0 } of frameInfo) {
    // inside (towards the middle): over the length, except around the long beam and the braces
    const [vI, kI] = f > 0 ? [inX0, -1] : [inX0 + tf, 1], yM = tf / 2 + tf + 5;
    const segI = [[-Lc / 2 + 3, -yM], [yM, Lc / 2 - 3]];
    // outside (against the legs): a short cleat in the middle, for the boards above the long beam
    const [vO, kO] = f > 0 ? [inX0 + tf, 1] : f < 0 ? [inX0, -1] : [0, -1], yO = Math.min(yLeg, yM + 60);
    const segO = f === 0 ? [] : [[-yO, yO]];
    for (const [u0, u1, v, side] of [...segI.map(([a, c]) => [a, c, vI, kI]), ...segO.map(([a, c]) => [a, c, vO, kO])])
      if (u1 - u0 >= 60) topBattens.push({ u0, u1, hb: cornerCleat(AY, { name: 'Top rail corner cleat', u0, u1, v, side, z: Hc, receive: tf, label: 'corner cleat–top rail (+ glue)' }) });
    const [vZ, kZ] = f > 0 ? [inX0, -1] : [inX0 + tf, 1];
    for (const [u0, u1] of [[yi - 10, yo - 3], [-(yo - 3), -(yi - 10)]]) seatBattens.push({ u0, u1, hb: cornerCleat(AY, { name: 'Bench support corner cleat', u0, u1, v: vZ, side: kZ, z: supTop, receive: tf, label: 'corner cleat–bench support (+ glue)' }) });
  }
  // two screws per board and cleat (within board and cleat)
  const fixedAt = (battens, a0, a1, label, tp) => {
    for (const { u0, u1, hb } of battens) {
      const lo = Math.max(a0 + 8, u0 + 10), hi = Math.min(a1 - 8, u1 - 10);
      if (hi < lo) continue;
      const w2 = a1 - a0, near = [a0 + 0.27 * w2, a0 + 0.73 * w2].map((y) => Math.min(hi, Math.max(lo, y)));
      const ys = near[1] - near[0] >= 16 || hi - lo < 30 ? near : [lo, hi];      // cleat under one half of the board: as far apart as it allows
      for (const y of ys[1] - ys[0] >= 16 ? ys : [(lo + hi) / 2]) hb.lower(y, { receive: tp, label });
    }
  };

  // ---- top ----
  const top = buildTop(b, p, { x0: -L / 2, x1: L / 2, y0: -B / 2, y1: B / 2, z: Hc, count: n, direction: 'length', outside: true });
  for (const pl of top.boards) fixedAt(topBattens, pl.a0, pl.a1, 'sheet–corner cleat (from below)', tb);
  // ---- seats ----
  for (const s of [1, -1]) for (let j = 0; j < 2; j++) {
    const ya = yi + j * (wb + gapSeat), yb = ya + wb;
    b.block({ name: 'Seat board', visible: 'upper', section: p.topSection, min: [-L / 2, s > 0 ? ya : -yb, supTop], max: [L / 2, s > 0 ? yb : -ya, Hs] });
    fixedAt(seatBattens, s > 0 ? ya : -yb, s > 0 ? yb : -ya, 'seat–corner cleat (from below)', tb);
  }
  return { top };
}

/** Braces from the seat bearer at an angle to the long beam; false when they get too steep. */
function braces(p, b, k) {
  const { Hc, frames, supBottomZ, supMid, supTop, tf, wf, xb } = k;
  let xt = Math.max(120, xb - (Hc - wf / 2 - supMid)), U = 0, beta = 0, h = 0;   // ± 45°
  // further to the middle when that is needed to stay within the 50° of a mitre saw; the braces pass on either side of the beam
  for (; ; xt -= 10) {
    U = xb - xt; beta = rad(45);
    for (let i = 0; i < 30; i++) { h = wf / Math.cos(beta); beta = Math.atan((Hc - wf - supTop + h) / U); }
    h = wf / Math.cos(beta);
    if (beta * 180 / Math.PI <= 50 || xt <= 40) break;
  }
  const zb = supMid;
  if (beta * 180 / Math.PI > 60) { b.message('error', `Brace too steep (${Math.round(beta * 180 / Math.PI)}°): the table is too high relative to the seat or too short. Lower table, higher seat or smaller overhang.`); b.abort(); return null; }
  // (u, z): u = distance inwards from the seat bearer; lower edge z = supTop - h + u·tanβ, upper edge + h
  const tb2 = Math.tan(beta), A0 = supTop - h, E = 3 * wf;
  let band = [[-E, A0 - E * tb2], [U + E, A0 + (U + E) * tb2], [U + E, A0 + h + (U + E) * tb2], [-E, A0 + h - E * tb2]];
  band = clip(band, [-1, 0], 0); band = clip(band, [1, 0], U); band = clip(band, [0, -1], -supBottomZ); band = clip(band, [0, 1], Hc);
  for (const f of frames) {
    const y0 = f > 0 ? tf / 2 : -tf / 2 - tf;           // beside the long beam, alternating
    const poly = band.map(([u, z]) => [f * (xb - u), y0, z]);
    b.part({
      name: 'Brace', section: p.frameSection, poly, n: [0, 1, 0], as: norm([-f * Math.cos(beta), 0, Math.sin(beta)]),
      length: Math.max(...band.map(([u, z]) => u * Math.cos(beta) + z * Math.sin(beta))) - Math.min(...band.map(([u, z]) => u * Math.cos(beta) + z * Math.sin(beta))),
      angleA: +(beta * 180 / Math.PI).toFixed(1), angleB: +(beta * 180 / Math.PI).toFixed(1),
      remark: 'two saw cuts per end: vertical against bench support/long beam (full height), horizontal flush with the underside of the support and against the underside of the top',
    });
    // bottom: horizontally through the seat bearer into the brace; top: through the brace into the long beam
    const D = 55, sp = Math.min(0.18 * h, 0.3 * wf);
    const clamp = (z, lo, hi) => Math.min(hi - 12, Math.max(lo + 12, z));
    for (const dz of [-sp, sp]) {
      const zLower = clamp(zb + (D * Math.tan(beta)) / 2 + dz, supBottomZ, supTop);
      b.screw({ pos: [f * (xb + tf), y0 + tf / 2, zLower], dir: [-f, 0, 0], through: tf, receive: 80, type: 'structuralScrew6', label: 'bench support–brace' });
    }
    const yOutside = f > 0 ? y0 + tf : y0;
    for (const z of [Hc - wf + 15, Hc - 38]) b.screw({ pos: [f * (xt + 20), yOutside, z], dir: [0, -Math.sign(yOutside), 0], through: tf, receive: tf, insertion: 35, type: 'structuralScrew5', label: 'brace–long beam' });
  }
  if (beta * 180 / Math.PI > 50) b.message('warning', 'Brace angle > 50°: awkward on a mitre saw.');
  return { beta };
}

/** Strength, stability, sizes, info and steps. */
function strengthAndInfo(p, b, k) {
  const { B, H, Hc, Hs, L, beta, top, d, gap, gapSeat, middle, n, supTop, tb, glued, wb, wf, xf, xs, yF, yi, yo } = k;
  const Pp = (p.personKg ?? 100) * 10;
  const Lv = middle ? xs : 2 * xs;       // span between the A-frames
  const uitk = L / 2 - xs;
  b.bending({ name: 'Seat boards (1 person in the middle)', L: Lv, t: tb, w: wb, n: 2, P: Pp });
  b.bending({ name: 'Seat boards (someone on the end)', L: uitk, t: tb, w: wb, n: 2, P: Pp, kind: 'cantilever' });
  b.bending({ name: glued ? 'Table top (leaning/sitting on the top)' : 'Top board (leaning/sitting on the top)', L: Lv, t: tb, w: top.wStrength, n: 1, P: Pp });
  b.bending({ name: glued ? 'Top end (leaning)' : 'Top board end (leaning)', L: uitk, t: tb, w: top.wStrength, n: 1, P: 0.6 * Pp, kind: 'cantilever' });
  b.tilt({ name: 'sitting on the end of the bench', P: Pp, armLoad: L / 2 - xf, armWeight: xf });
  b.tilt({ name: 'sitting on the outer edge of the bench (across)', P: Pp, armLoad: Math.max(0, yo - (yF + d)), armWeight: yF + d });

  // ---- dimensions ----
  b.size('front', [-L / 2, 0, H], [L / 2, 0, H], 'h', 'upper', 0);
  b.size('front', [-L / 2, 0, H], [-xf, 0, H], 'h', 'upper', 1);
  b.size('front', [-xf, 0, 0], [xf, 0, 0], 'h', 'lower', 0);
  b.size('front', [-L / 2, 0, 0], [-L / 2, 0, H], 'v', 'left', 0);
  b.size('front', [-L / 2, 0, 0], [-L / 2, 0, Hs], 'v', 'left', 1);
  b.size('side', [0, -yo, 0], [0, yo, 0], 'h', 'lower', 1);
  b.size('side', [0, -(yF + d), 0], [0, yF + d, 0], 'h', 'lower', 0);
  b.size('side', [0, -B / 2, H], [0, B / 2, H], 'h', 'upper', 0);
  b.size('side', [0, -yo, Hs], [0, -yi, Hs], 'h', 'upper', 1);
  b.size('side', [0, yo, 0], [0, yo, supTop], 'v', 'right', 0);
  b.size('side', [0, yo, 0], [0, yo, Hc - wf], 'v', 'right', 1);
  b.size('upper', [-L / 2, -yo, 0], [-L / 2, yo, 0], 'v', 'left', 0);
  b.text('side', [0, -(yF + d) - 30, 120], `${p.legAngle}°`, 0, 0);

  // ---- info ----
  b.infoLine('Outside dimension (L × W × H)', `${L} × ${Math.round(2 * yo)} × ${H} mm`);
  b.infoLine('Top width', `${Math.round(B)} mm (${n} boards${glued ? ', glued' : `, gap ${gap} mm`})`);
  if (middle) b.infoLine('A-frames', '3 (long table: extra frame in the middle against sagging)');
  b.infoLine('Seats', `${2 * Math.max(1, Math.floor(L / 550))} people`);
  b.infoLine('Leg angle / braces', `${p.legAngle}° / ${(beta * 180 / Math.PI).toFixed(1)}° (from square)`);

  // ---- assembly steps ----
  b.step('Cut all parts according to the cut list. Legs: cut both ends parallel at the angle shown. Braces likewise. Round over all visible edges and sand.');
  b.step(`For each A-frame lay two legs on a flat floor. Lay the top rail (above) and bench support (below) on them; check the dimensions ${Math.round(2 * (yF + d))} mm (feet) and heights against the drawing. Fix with 2 clamps or temporary screws.`);
  b.step(`At each crossing drill ${wf >= 120 ? 2 : '1 (rail) or 2 (bench bearer)'} holes Ø${10 + 1} mm right through leg and rail. Fit carriage bolts M10 with the domed head on the outside; washer + nut on the inside. Tap the domed head into the wood before tightening.`);
  b.step('Glue and screw the corner cleats against the top rails and the bench supports, tops flush: the boards are fixed through them, so no screw shows on top.');
  b.step('Stand both A-frames up at the right distance and check for square by measuring the diagonals.');
  if (middle) b.step('Long table: set the third A-frame exactly in the middle; the long beam consists of two parts that are skew-screwed into the middle top ledge.');
  b.step('Screw the long beam (on edge) between the two top rails, in the middle under the top – this leaves room for the knees under the top. Place the braces next to the long beam, angled upwards from the bench support, and fix them with structural screws through the bench support and through the brace into the long beam.');
  b.step(glued ? 'Lay the glued top on and screw it on from below through the corner cleats; make the holes in the cleats oval across the grain.' : `Lay the top boards on with ${gap} mm spacers and screw them on from below through the corner cleats, 2 screws per board and cleat.`);
  b.step(`Screw the seat boards on in the same way, from below through the corner cleats (gap ${gapSeat} mm).`);
  b.step('Check all bolts after a few weeks (wood shrinks) and retighten them. Finish according to the finishing list.');
}
