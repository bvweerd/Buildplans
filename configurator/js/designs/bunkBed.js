// Stapelbed / hoogslaper (kinderen).
//  - vier staanders 70x70; balken 45x145 tussen de staanders, gelijk met de buitenkant;
//    hoekklossen aan de binnenkant (onder de latten) – geen schroefkop aan de buitenkant
//  - lattenbodem 34x70 op latregels; bovenbed met valbeveiliging volgens EN 747:
//    bovenkant ≥ 160 mm boven de matras, openingen ≤ 75 mm, kopschotten dicht
//  - ladder met sporten op klosjes, aan de buitenkant van de zijbalk(en)
//  - korbelen onder het bovenbed in de lengte; hoogslaper ook in de breedte
import { parseSize } from '../core/catalogue.js';
import { axes, cornerBlock, distribution } from '../blocks/basis.js';
import { knee } from '../blocks/brace.js';
import { finishParameter } from '../blocks/parameters.js';

export default {
  id: 'bunkBed', name: 'Bunk bed / loft bed', sv: 'Våningssäng / loftsäng', category: 'Bedroom & kids\' room', outside: false,
  description: 'Bunk bed or loft bed for a mattress of 80–90 × 190–200 cm: uprights with beams (joined with corner blocks on the inside), closed end panels, fall protection and a ladder.',
  parameters: [
    { id: 'type', label: 'Version', group: 'Dimensions', type: 'choice', defaultValue: 'bunkBed', options: [{ value: 'bunkBed', label: 'Bunk bed (2 beds)' }, { value: 'loftBed', label: 'Loft bed (1 bed at the top)' }] },
    { id: 'mattressB', label: 'Mattress width', group: 'Dimensions', type: 'choice', defaultValue: '900', options: ['800', '900'].map((m) => ({ value: m, label: `${Number(m) / 10} cm` })) },
    { id: 'mattressL', label: 'Mattress length', group: 'Dimensions', type: 'choice', defaultValue: '2000', options: ['1900', '2000'].map((m) => ({ value: m, label: `${Number(m) / 10} cm` })) },
    { id: 'height', label: 'Top bunk slat height', group: 'Dimensions', type: 'number', unit: 'mm', min: 1150, max: 1600, step: 10, defaultValue: 1300, hint: 'bunk bed: ± 1300; loft bed with a desk underneath: ± 1500' },
    { id: 'mattress', label: 'Mattress thickness', group: 'Dimensions', type: 'number', unit: 'mm', min: 80, max: 160, step: 10, defaultValue: 120, hint: 'max. thickness for the fall protection' },
    { id: 'ladderPlace', label: 'Ladder', group: 'Dimensions', type: 'choice', defaultValue: 'footboard', options: [{ value: 'footboard', label: 'along the side, at the foot end' }, { value: 'middle', label: 'along the side, in the middle' }] },
    finishParameter('lacquer'),
  ],
  groups: () => ['planed', 'structural', 'panel'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const A = axes(b, {});
    const ML = +p.mattressL, MB = +p.mattressB, zB = p.height, stack = p.type === 'bunkBed';
    const xm = ML / 2 + 10, ym = MB / 2 + 10;          // binnenkant staanders (10 mm speling rond de matras)
    const lat = '34x70', { t: tl, w: wl } = parseSize(lat);
    const zRail = zB + Math.max(320, p.mattress + 160 + 10);   // bovenkant valbeveiliging
    const H = zRail;                                     // staanders tot de bovenkant van de valbeveiliging
    const zLower = 300;                                  // latten onderbed
    if (stack && zB - 85 - (zLower + p.mattress) < 650) b.message('warning', `Little sitting height in the bottom bunk (${Math.round(zB - 85 - zLower - p.mattress)} mm to the underside of the top bunk); 750 mm or more is nicer.`);

    // ---- staanders ----
    for (const sx of [1, -1]) for (const sy of [1, -1]) b.block({ name: 'Upright', section: '70x70', min: [sx > 0 ? xm : -xm - 70, sy > 0 ? ym : -ym - 70, 0], max: [sx > 0 ? xm + 70 : -xm, sy > 0 ? ym + 70 : -ym, H] });

    // balk/regel tussen de staanders, gelijk met de buitenkant, met hoekklossen aan de binnenkant
    const cleatZ = (z0, z1) => [z0, Math.min(z1, z0 + Math.max(60, z1 - z0))];
    const along = (name, size, z0, z1, s, x0 = -xm, x1 = xm, end = [1, -1]) => {
      const { t } = parseSize(size);
      const ya = s > 0 ? ym + 70 - t : -ym - 70, yb = ya + t;
      b.block({ name, section: size, min: [x0, ya, z0], max: [x1, yb, z1] });
      const yi = s > 0 ? ya : yb, dk = 70 - t;
      for (const e of end) {
        const xs = e > 0 ? x1 : x0;
        const [k0, k1] = cleatZ(z0, z1);
        cornerBlock(A, { from: [xs - e * 45, yi - s * dk, k0], to: [xs, yi, k1], extra: dk < 45 ? { rip: dk, ripCuts: 1 } : {}, targets: [{ dir: [0, s, 0], thickness: t, label: `cleat–${name.toLowerCase()}` }, { dir: [e, 0, 0], thickness: 70, label: 'block–upright' }] });
      }
    };
    const endGrain = (name, size, z0, z1, e) => {
      const { t } = parseSize(size);
      const xa = e > 0 ? xm + 70 - t : -xm - 70, xb = xa + t;
      b.block({ name, section: size, min: [xa, -ym, z0], max: [xb, ym, z1] });
      const xi = e > 0 ? xa : xb, dk = 70 - t;
      for (const s of [1, -1]) {
        const [k0, k1] = cleatZ(z0, z1);
        cornerBlock(A, { from: [xi - e * dk, s * (ym - 45), k0], to: [xi, s * ym, k1], extra: dk < 45 ? { rip: dk, ripCuts: 1 } : {}, targets: [{ dir: [e, 0, 0], thickness: t, label: `cleat–${name.toLowerCase()}` }, { dir: [0, s, 0], thickness: 70, label: 'block–upright' }] });
      }
    };

    const ctx = { A, H, endGrain, along, lat, stack, tl, wl, xm, ym, zB, zLower, zRail };
    Object.assign(ctx, beds(p, b, ctx));
    endPanels(p, b, ctx);
    ladder(p, b, ctx);
    knees(p, b, ctx);
    strengthAndInfo(p, b, ctx);
  },
};

/** Bed onder en/of boven: zijbalken, kopbalken, latten; bij de hoogslaper een kopregel onder. */
function beds(p, b, ctx) {
  const { A, endGrain, along, lat, stack, tl, wl, xm, ym, zB, zLower, zRail } = ctx;
  const ladderX = p.ladderPlace === 'middle' ? 0 : xm - 70 - 330;   // hart ladder
  const xa = ladderX - 200, xb = ladderX + 200;                       // opening tussen de ladderstijlen
  const bed = (zL, upper) => {
    b.begin(upper ? 'Top bunk' : 'Bottom bunk', 'beams with corner blocks between the uprights, slat rails and slatted base');
    const z0 = zL + 60 - 145, z1 = zL + 60;          // balk steekt 60 mm boven de latten uit
    // hoekklossen onder de latten (bovenkant = onderkant lat), zodat de latten erop doorlopen
    const kz = zL - tl;
    for (const s of [1, -1]) {
      const { t } = parseSize('45x145');
      const ya = s > 0 ? ym + 70 - t : -ym - 70, yb = ya + t, yi = s > 0 ? ya : yb;
      b.block({ name: 'Side beam', section: '45x145', min: [-xm, ya, z0], max: [xm, yb, z1] });
      for (const e of [1, -1]) cornerBlock(A, { from: [e * (xm - 45), yi - s * 25, z0], to: [e * xm, yi, kz], extra: { rip: 25, ripCuts: 1 }, targets: [{ dir: [0, s, 0], thickness: 45, label: 'block–side beam' }, { dir: [e, 0, 0], thickness: 70, label: 'block–upright' }] });
      // latregel tussen de hoekklossen, van binnenuit tegen de zijbalk
      const yr0 = s > 0 ? yi - 45 : yi;
      b.block({ name: 'Slat rail', section: '45x45', min: [-(xm - 45), yr0, kz - 45], max: [xm - 45, yr0 + 45, kz] });
      const n = Math.max(3, Math.round(2 * xm / 400));
      for (let i = 0; i < n; i++) b.screw({ pos: [-(xm - 45) + 60 + (i * (2 * xm - 210)) / (n - 1), s > 0 ? yr0 : yr0 + 45, kz - 22.5], dir: [0, s, 0], through: 45, receive: 45, insertion: 35, type: 'structuralScrew5', label: 'slat rail–side beam (+ glue)' });
    }
    for (const e of [1, -1]) endGrain('End beam', '45x145', z0, z1, e);
    // lattenbodem: ± 50 mm tussenruimte, latten tot tegen de staanders
    const ylat = ym + 25;
    for (const q of distribution(-xm, xm, wl, 50, 'equal')) {
      b.block({ name: 'Slat', section: lat, rip: q.rip, ripCuts: q.rip ? 1 : 0, min: [q.a0, -ylat, zL - tl], max: [q.a1, ylat, zL] });
      for (const s of [1, -1]) b.screw({ fromRear: true, pos: [(q.a0 + q.a1) / 2, s * (ym + 2.5), zL], dir: [0, 0, -1], through: tl, receive: 45, type: 'woodScrew', label: 'slat–slat rail (from below)' });
    }
    if (upper) {
      // valbeveiliging: twee regels 45x95 (openingen ≤ 75 mm), aan de ladderkant onderbroken
      const hV = zRail - z1, nR = Math.max(1, Math.ceil((hV - 75) / (95 + 75))), g = (hV - nR * 95) / nR;
      const rr = Array.from({ length: nR }, (_, i) => [z1 + g + i * (95 + g), z1 + g + i * (95 + g) + 95]);
      for (const [za, zc] of rr) {
        along('Guard rail', '45x95', za, zc, -1);
        along('Guard rail', '45x95', za, zc, 1, -xm, xa, [-1]);
        along('Guard rail', '45x95', za, zc, 1, xb, xm, [1]);
      }
    }
    b.end();
    return { z0, z1 };
  };
  const upper = bed(zB, true);
  const lower = stack ? bed(zLower, false) : null;
  // hoogslaper: onderaan een kopregel tussen de staanders (stijf in de breedte)
  if (!stack) for (const e of [1, -1]) endGrain('Lower head rail', '45x95', 150, 245, e);
  return { upper, ladderX, lower, xa, xb };
}

/** Kopschotten: liggende planken tussen de staanders, op latten aan de binnenkant. */
function endPanels(p, b, ctx) {
  const { upper, lower, xm, ym, zRail } = ctx;
  const board = '21x95';
  for (const e of [1, -1]) {
    b.begin('End panel', 'horizontal boards on two vertical battens, screwed from inside');
    const surfaces = [[upper.z1, zRail], ...(lower ? [[lower.z1, Math.min(lower.z1 + 450, upper.z0 - 10)]] : [])];
    for (const [za, zc] of surfaces) {
      if (zc - za < 60) continue;
      const xp = e > 0 ? xm + 70 - 21 : -xm - 70, xi = e > 0 ? xp : xp + 21;
      const pl = distribution(za, zc, 95, 3, 'equal');
      for (const s of [1, -1]) {
        // staande lat 21x43 tegen de binnenkant van de staander, achter de planken
        const y0 = s > 0 ? ym - 43 : -ym;
        b.block({ name: 'End panel batten', section: '21x43', min: [xi - e * 21, y0, za], max: [xi, y0 + 43, zc] });
        for (const f of [0.25, 0.75]) b.screw({ pos: [xi - e * 10.5, s > 0 ? y0 : y0 + 43, za + f * (zc - za)], dir: [0, s, 0], through: 43, receive: 70, insertion: 35, type: 'woodScrew', label: 'end panel batten–upright (+ glue)' });
      }
      for (const q of pl) {
        b.block({ name: 'End panel board', section: board, rip: q.rip, ripCuts: q.rip ? 1 : 0, min: [xp, -ym, q.a0], max: [xp + 21, ym, q.a1] });
        for (const s of [1, -1]) b.screw({ fromRear: true, pair: true, pos: [xp + (e > 0 ? 21 : 0), s * (ym - 21.5), (q.a0 + q.a1) / 2], dir: [-e, 0, 0], through: 21, receive: 21, type: 'woodScrew', label: 'end panel board–slat (from inside)' });
      }
    }
    b.end();
  }
}

/** Ladder: twee stijlen met sporten op klosjes. */
function ladder(p, b, ctx) {
  const { A, upper, lower, xa, xb, ym, zRail } = ctx;
  b.begin('Ladder', 'two stiles 45 × 70 with rungs on blocks; screwed from inside through the side beam');
  const yL = ym + 70;                                  // buitenkant zijbalk
  const zT = upper.z1;                                 // bovenste sport gelijk met de zijbalk
  for (const [x0, e] of [[xa - 45, -1], [xb, 1]]) {
    b.block({ name: 'Ladder stile', section: '45x70', min: [x0, yL, 0], max: [x0 + 45, yL + 70, zRail], chamfer: { direction: [0, 0, 1], size: 10 } });
    const zs = [upper.z0 + 30, upper.z1 - 30, ...(lower ? [lower.z0 + 40, lower.z1 - 40] : [])];
    for (const z of zs) b.screw({ pos: [x0 + 22.5, ym + 25, z], dir: [0, 1, 0], through: 45, receive: 70, insertion: 35, type: 'structuralScrew5', label: 'side beam–ladder stile (from inside)' });
    // valregels aan de ladderkant eindigen op de stijl: van binnenuit door de regel in de stijl
    for (const d of b.parts.filter((q) => q.name === 'Guard rail')) {
      const pts = [...d.lower, ...d.upper], lo = [0, 1, 2].map((i) => Math.min(...pts.map((q) => q[i]))), hi = [0, 1, 2].map((i) => Math.max(...pts.map((q) => q[i])));
      if (lo[1] < ym || hi[0] < x0 || lo[0] > x0 + 45) continue;
      for (const dz of [0.3, 0.7]) b.screw({ pos: [x0 + 22.5, lo[1], lo[2] + dz * (hi[2] - lo[2])], dir: [0, 1, 0], through: 45, receive: 70, insertion: 35, type: 'structuralScrew5', label: 'guard rail–ladder stile (from inside)' });
    }
    void e;
  }
  const nS = Math.max(3, Math.ceil((zT - 200) / 280));
  const step = (zT - 200) / nS;
  for (let i = 0; i < nS; i++) {
    const zt = zT - i * step;
    b.block({ name: 'Rung', section: '45x70', min: [xa, yL, zt - 45], max: [xb, yL + 70, zt], chamfer: { direction: [0, 1, 0], size: 8 } });
    for (const e of [-1, 1]) {
      const xs = e < 0 ? xa : xb;
      cornerBlock(A, { from: [xs - e * 21, yL + 5, zt - 45 - 43], to: [xs, yL + 65, zt - 45], name: 'Rung block', size: '21x43', targets: [{ dir: [e, 0, 0], thickness: 45, label: 'small block–ladder stile' }, { dir: [0, 0, 1], thickness: 45, label: 'small block–rung' }] });
    }
  }
  b.end();
}

/** Korbelen onder het bovenbed, in de lengte en (hoogslaper) in de breedte. */
function knees(p, b, ctx) {
  const { upper, ladderX, stack, xm, ym } = ctx;
  const k = 300, zb = upper.z0;
  let nK = 0;
  for (const s of [1, -1]) for (const e of [1, -1]) {
    if (s > 0 && Math.abs(e * xm - ladderX) < k + 250) continue;   // niet in de weg van de ladder
    const y0 = s > 0 ? ym + 25 : -ym - 70;
    const X = (dx) => e * (xm - dx);
    knee(b, { size: '45x70', corner: [X(0), y0, zb], post: [0, 0, -1], beam: [-e, 0, 0], r: k, n: [0, 1, 0],
      fastening: { a: 55, post: { receive: 70, insertion: 35, type: 'structuralScrew5', label: 'knee brace–upright' }, beam: { receive: 145, insertion: 40, type: 'structuralScrew5', label: 'knee brace–side beam' } } });
    b.glue(1); nK++;
  }
  if (!stack) for (const e of [1, -1]) for (const s of [1, -1]) {
    const x0 = e > 0 ? xm + 25 : -xm - 70;
    const Y = (dy) => s * (ym - dy);
    knee(b, { name: 'Head end knee brace', size: '45x70', corner: [x0, Y(0), zb], post: [0, 0, -1], beam: [0, -s, 0], r: k, n: [1, 0, 0],
      fastening: { a: 55, post: { receive: 70, insertion: 35, type: 'structuralScrew5', label: 'knee brace–upright' }, beam: { receive: 145, insertion: 40, type: 'structuralScrew5', label: 'knee brace–end beam' } } });
    b.glue(1); nK++;
  }
  b.infoLine('Braces', `${nK} knee braces under the upper bed${stack ? ' (across the width the end panels of both beds stiffen the frame)' : ' (in length and width)'}; bed fixed to the wall with 2 angle brackets`);
}

/** Sterkte, veiligheid, maten, info en bouwstappen. */
function strengthAndInfo(p, b, ctx) {
  const { H, upper, lower, tl, wl, xa, xb, xm, ym, zB, zLower, zRail } = ctx;
  b.bending({ name: 'Slat (child 80 kg, spread over 2 slats)', L: 2 * ym, t: tl, w: wl, n: 2, P: 800, consequence: 'high' });
  b.bending({ name: 'Side beam (upright, adult on the edge)', L: 2 * xm, t: 145, w: 45, n: 1, P: 1000, consequence: 'high' });
  b.bending({ name: 'Rung (adult)', L: xb - xa, t: 45, w: 70, n: 1, P: 1000, consequence: 'high' });
  b.message('warning', 'The upper bed is not for children under 6 years, and nobody may jump on it. Openings in the guard rail ≤ 75 mm: check this after building.');
  b.message('info', 'Fix the bed to the wall with 2 angle brackets. Fall protection round the top bunk ≥ 160 mm above the mattress; use a mattress of max. ' + p.mattress + ' mm.');
  b.wallAnchor({ side: -1, explanation: 'anchor the bed to the wall (side without ladder)' });

  b.size('front', [-xm - 70, 0, H], [xm + 70, 0, H], 'h', 'upper', 0);
  b.size('front', [-xm - 70, 0, 0], [-xm - 70, 0, zB], 'v', 'left', 0);
  b.size('front', [-xm - 70, 0, 0], [-xm - 70, 0, H], 'v', 'left', 1);
  if (lower) b.size('front', [xm + 70, 0, 0], [xm + 70, 0, zLower], 'v', 'right', 0);
  b.size('side', [0, -ym - 70, H], [0, ym + 140, H], 'h', 'upper', 0);
  b.infoLine('Outside dimension (L × W × H)', `${2 * xm + 140} × ${2 * ym + 210} × ${H} mm (incl. ladder)`);
  b.infoLine('Fall protection', `${Math.round(zRail - zB - p.mattress)} mm above a mattress of ${p.mattress} mm; ladder opening ${xb - xa} mm`);
  if (lower) b.infoLine('Bottom bunk', `slats at ${zLower} mm, ${Math.round(upper.z0 - zLower - p.mattress)} mm sitting height to the underside of the top bunk`);

  b.step('Cut all parts (cut-list), sand and round over all edges (children\'s hands!). Varnish or oil preferably before assembly.');
  b.step('Glue and screw the corner blocks against the ends of the beams and guard rails (2 screws into the beam).');
  b.step('Make the two end frames: 2 uprights + end beam (and) + end panel battens; screw the blocks into the uprights and the end panel boards from inside through the battens.');
  b.step('Stand the end frames up and join them with the side beams (blocks in the uprights). Measure the diagonals. Screw the slat rails against the side beams.');
  b.step('Fit guard rails; on the ladder side they end at the ladder stiles. Screw the ladder stiles from inside through the side beam(s), rungs on the blocks.');
  b.step('Fix the slats from below through the slat rails. Anchor the bed to the wall with angle brackets.');
}
