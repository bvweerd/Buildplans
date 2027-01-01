// Bunk bed / loft bed (children).
//  - four posts 70x70; beams 45x145 between them, flush with the outside; corner blocks on the inside (under the slats), so
//    no screw head outside
//  - slatted base 34x70 on slat rails; upper bed with guard rail after EN 747: top ≥ 160 mm above the mattress, openings
//    ≤ 75 mm, end panels closed
//  - ladder with rungs on cleats, on the outside of the side beam(s)
//  - knee braces under the upper bed lengthwise; the loft bed also across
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
    const xm = ML / 2 + 10, ym = MB / 2 + 10;          // inside of the posts (10 mm play around the mattress)
    const lath = '34x70', { t: tl, w: wl } = parseSize(lath);
    const zRail = zB + Math.max(320, p.mattress + 160 + 10);   // top of the guard rail
    const H = zRail;                                     // posts up to the top of the guard rail
    const zLower = 300;                                  // slats of the lower bed
    if (stack && zB - 85 - (zLower + p.mattress) < 650) b.message('warning', `Little sitting height in the bottom bunk (${Math.round(zB - 85 - zLower - p.mattress)} mm to the underside of the top bunk); 750 mm or more is nicer.`);

    // ---- posts ----
    for (const sx of [1, -1]) for (const sy of [1, -1]) b.block({ name: 'Upright', section: '70x70', min: [sx > 0 ? xm : -xm - 70, sy > 0 ? ym : -ym - 70, 0], max: [sx > 0 ? xm + 70 : -xm, sy > 0 ? ym + 70 : -ym, H] });

    // beam/rail between the posts, flush with the outside, with corner blocks on the inside
    const cleatZ = (z0, z1) => [z0, Math.min(z1, z0 + Math.max(60, z1 - z0))];
    const along = (name, size, z0, z1, s, x0 = -xm, x1 = xm, end = [1, -1]) => {
      const { t } = parseSize(size);
      const ya = s > 0 ? ym + 70 - t : -ym - 70, yb = ya + t;
      b.block({ name, section: size, min: [x0, ya, z0], max: [x1, yb, z1] });
      const yi = s > 0 ? ya : yb, dk = 70 - t;
      for (const e of end) {
        const xs = e > 0 ? x1 : x0;
        const [k0, k1] = cleatZ(z0, z1);
        cornerBlock(A, { from: [xs - e * 45, yi - s * dk, k0], to: [xs, yi, k1], extra: dk < 45 ? { rip: dk, ripCuts: 1 } : {}, targets: [{ dir: [0, s, 0], thickness: t, label: `cleat–${name.toLowerCase()}` }, { dir: [e, 0, 0], thickness: 70, label: 'block–upright', dry: true }] });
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

    const ctx = { A, H, endGrain, along, lath, stack, tl, wl, xm, ym, zB, zLower, zRail };
    Object.assign(ctx, beds(p, b, ctx));
    endPanels(p, b, ctx);
    ladder(p, b, ctx);
    knees(p, b, ctx);
    strengthAndInfo(p, b, ctx);
  },
};

/** Bed below and/or above: side beams, end beams, slats; the loft bed has an end rail below. */
function beds(p, b, ctx) {
  const { A, endGrain, along, lath, stack, tl, wl, xm, ym, zB, zLower, zRail } = ctx;
  const ladderX = p.ladderPlace === 'middle' ? 0 : xm - 70 - 330;   // centre of the ladder
  const xa = ladderX - 200, xb = ladderX + 200;                       // opening between the ladder stiles
  const bed = (zL, upper) => {
    b.begin(upper ? 'Top bunk' : 'Bottom bunk', 'beams with corner blocks between the uprights, slat rails and slatted base');
    const z0 = zL + 60 - 145, z1 = zL + 60;          // beam sticks out 60 mm above the slats
    // corner blocks under the slats (top = underside of the slat), so the slats run over them
    const kz = zL - tl;
    for (const s of [1, -1]) {
      const { t } = parseSize('45x145');
      const ya = s > 0 ? ym + 70 - t : -ym - 70, yb = ya + t, yi = s > 0 ? ya : yb;
      b.block({ name: 'Side beam', section: '45x145', min: [-xm, ya, z0], max: [xm, yb, z1] });
      for (const e of [1, -1]) cornerBlock(A, { from: [e * (xm - 45), yi - s * 25, z0], to: [e * xm, yi, kz], extra: { rip: 25, ripCuts: 1 }, targets: [{ dir: [0, s, 0], thickness: 45, label: 'block–side beam' }, { dir: [e, 0, 0], thickness: 70, label: 'block–upright', dry: true }] });
      // slat rail from the inside against the side beam; it stops short of the corner blocks, whose screws into the uprights stay free
      const yr0 = s > 0 ? yi - 45 : yi;
      b.block({ name: 'Slat rail', section: '45x45', min: [-(xm - 110), yr0, kz - 45], max: [xm - 110, yr0 + 45, kz] });
      const n = Math.max(3, Math.round(2 * xm / 400));
      for (let i = 0; i < n; i++) b.screw({ pos: [-(xm - 110) + 40 + (i * (2 * xm - 300)) / (n - 1), s > 0 ? yr0 : yr0 + 45, kz - 22.5], dir: [0, s, 0], through: 45, receive: 45, insertion: 35, type: 'structuralScrew5', label: 'slat rail–side beam (+ glue)' });
    }
    for (const e of [1, -1]) endGrain('End beam', '45x145', z0, z1, e);
    // slatted base: ± 50 mm between slats, slats up to the posts
    const ylat = ym + 25;
    for (const q of distribution(-xm, xm, wl, 50, 'equal')) {
      b.block({ name: 'Slat', section: lath, rip: q.rip, ripCuts: q.rip ? 1 : 0, min: [q.a0, -ylat, zL - tl], max: [q.a1, ylat, zL] });
      for (const s of [1, -1]) b.screw({ fromRear: true, pos: [(q.a0 + q.a1) / 2, s * (ym + 2.5), zL], dir: [0, 0, -1], through: tl, receive: 45, type: 'structuralScrew5', label: 'slat–slat rail (from below)' });
    }
    if (upper) {
      // guard: rails 45x70 with openings of 60 to 75 mm (no finger, hand or foot gets stuck), interrupted at the ladder
      const hV = zRail - z1, w = 70, nR = Math.max(1, Math.ceil((hV - 75) / (w + 75))), g = (hV - nR * w) / nR;
      const rr = Array.from({ length: nR }, (_, i) => [z1 + g + i * (w + g), z1 + g + i * (w + g) + w]);
      for (const [za, zc] of rr) {
        along('Guard rail', '45x70', za, zc, -1);
        along('Guard rail', '45x70', za, zc, 1, -xm, xa, [-1]);
        along('Guard rail', '45x70', za, zc, 1, xb, xm, [1]);
      }
    }
    b.end();
    return { z0, z1 };
  };
  const upper = bed(zB, true);
  const lower = stack ? bed(zLower, false) : null;
  // loft bed: end rail between the posts at the bottom (stiff across)
  if (!stack) for (const e of [1, -1]) endGrain('Lower head rail', '45x95', 150, 245, e);
  return { upper, ladderX, lower, xa, xb };
}

/** End panels: lying boards between the posts, on laths on the inside. */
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
        // upright lath 21x43 against the inside of the post, behind the boards
        const y0 = s > 0 ? ym - 43 : -ym;
        b.block({ name: 'End panel batten', section: '21x43', min: [xi - e * 21, y0, za], max: [xi, y0 + 43, zc] });
        for (const f of [0.25, 0.75]) b.screw({ pos: [xi - e * 10.5, s > 0 ? y0 : y0 + 43, za + f * (zc - za)], dir: [0, s, 0], through: 43, receive: 70, insertion: 35, type: 'woodScrew', label: 'end panel batten–upright (+ glue)' });
      }
      for (const q of pl) {
        b.block({ name: 'End panel board', section: board, rip: q.rip, ripCuts: q.rip ? 1 : 0, min: [xp, -ym, q.a0], max: [xp + 21, ym, q.a1] });
        for (const s of [1, -1]) b.screw({ pair: true, pos: [xi - e * 21, s * (ym - 21.5), (q.a0 + q.a1) / 2], dir: [e, 0, 0], through: 21, receive: 21, insertion: 14, type: 'woodScrew', label: 'end panel board–slat (from inside)' });
      }
    }
    b.end();
  }
}

/** Ladder: two stiles with rungs on cleats. */
function ladder(p, b, ctx) {
  const { A, upper, lower, xa, xb, ym, zRail } = ctx;
  b.begin('Ladder', 'two stiles 45 × 70 with rungs on blocks; screwed from inside through the side beam');
  const yL = ym + 70;                                  // outside of the side beam
  const zT = upper.z1;                                 // top rung flush with the side beam
  for (const [x0, e] of [[xa - 45, -1], [xb, 1]]) {
    b.block({ name: 'Ladder stile', section: '45x70', min: [x0, yL, 0], max: [x0 + 45, yL + 70, zRail], chamfer: { direction: [0, 0, 1], size: 10 } });
    // above the slats: lower down the slat rails cover the heads
    for (const { z1 } of [upper, ...(lower ? [lower] : [])]) for (const [dx, z] of [[-10, z1 - 40], [10, z1 - 18]]) b.screw({ pos: [x0 + 22.5 + dx, ym + 25, z], dir: [0, 1, 0], through: 45, receive: 70, insertion: 35, type: 'structuralScrew5', label: 'side beam–ladder stile (from inside)' });
    // guard rails on the ladder side end on the stile: from the inside through the rail into the stile
    for (const d of b.parts.filter((q) => q.name === 'Guard rail')) {
      const pts = [...d.lower, ...d.upper], lo = [0, 1, 2].map((i) => Math.min(...pts.map((q) => q[i]))), hi = [0, 1, 2].map((i) => Math.max(...pts.map((q) => q[i])));
      if (lo[1] < ym || hi[0] < x0 || lo[0] > x0 + 45) continue;
      for (const dz of [0.3, 0.7]) b.screw({ pos: [x0 + 22.5, lo[1], lo[2] + dz * (hi[2] - lo[2])], dir: [0, 1, 0], through: 45, receive: 70, insertion: 35, type: 'structuralScrew5', label: 'guard rail–ladder stile (from inside)' });
    }
    void e;
  }
  const nS = Math.ceil(zT / 280), step = zT / nS;      // all steps the same, the first one from the floor too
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

/** Knee braces under the upper bed, lengthwise and (loft bed) across. */
function knees(p, b, ctx) {
  const { upper, ladderX, stack, xm, ym } = ctx;
  const k = 300, zb = upper.z0;
  let nK = 0;
  for (const s of [1, -1]) for (const e of [1, -1]) {
    if (s > 0 && Math.abs(e * xm - ladderX) < k + 250) continue;   // clear of the ladder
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

/** Strength, safety, sizes, info and steps. */
function strengthAndInfo(p, b, ctx) {
  const { H, upper, lower, tl, wl, xa, xb, xm, ym, zB, zLower, zRail } = ctx;
  b.bending({ name: 'Slat (child 80 kg, spread over 2 slats)', L: 2 * ym, t: tl, w: wl, n: 2, P: 800, consequence: 'high' });
  b.bending({ name: 'Side beam (upright, adult on the edge)', L: 2 * xm, t: 145, w: 45, n: 1, P: 1000, consequence: 'high' });
  b.bending({ name: 'Rung (adult)', L: xb - xa, t: 45, w: 70, n: 1, P: 1000, consequence: 'high' });
  b.message('warning', 'The upper bed is not for children under 6 years, and nobody may jump on it. Openings in the guard rail between 60 and 75 mm: check this after building.');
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
  b.step('Make the two end frames: 2 uprights + end beam(s) + end panel battens; glue and screw the blocks into the uprights and the end panel boards from inside through the battens.');
  b.step('Stand the end frames up and join them with the side beams: screw these blocks into the uprights without glue, so that the bed comes apart again for a move. Measure the diagonals. Screw the slat rails against the side beams.');
  b.step('Fit guard rails; on the ladder side they end at the ladder stiles. Screw the ladder stiles from inside through the side beam(s), rungs on the blocks.');
  b.step('Fix the slats from below through the slat rails. Anchor the bed to the wall with angle brackets.');
}
