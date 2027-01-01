// Sun lounger (solsäng) with an adjustable back.
//  - frame: side beams 45x145 outside, end beams between them, legs 70x70 in the corners (screwed from the inside through the leg into side
//    and end beam: no screw head outside)
//  - fixed part: slats 22x95 on slat rails 45x45 (from below through the slat rail)
//  - back part: two back rails 45x70 with slats, hinging on a carriage bolt through side beam + packer
//  - prop: two arms 45x45 with a cross rail, hinging on the side beam; the cross rail drops behind a batten under the back rails
//    (positions 30°, 50°, 70°); flat: the prop lies on the ground
import { parseSize } from '../core/catalogue.js';
import { distribution } from '../blocks/basis.js';
import { rad } from '../core/geo.js';
import { carryInfo } from '../blocks/moving.js';
import { WOOD_OUTSIDE, finishParameter, fixMatParameter, speciesParameter } from '../blocks/parameters.js';

// name of the position in a link → its angle. Not lower than 30°: the flatter the back, the harder the prop pushes along it
const STANDS = { 20: 30, 40: 50, 60: 70 };
const END = 75, SHEAR = 1060, PULL = 38.8;                   // where someone sits: from the top end; screw 6 mm in C24 outdoors, for a short time: sideways N, withdrawal N per mm

export default {
  id: 'sunLounger', name: 'Sun lounger with adjustable back', sv: 'Solsäng', category: 'Garden furniture', outside: true,
  description: 'Garden lounger with a slatted base and a back you can set in three positions (30°, 50°, 70°) or flat. The support bracket drops behind battens under the back.',
  parameters: [
    { id: 'length', label: 'Length', group: 'Dimensions', type: 'number', unit: 'mm', min: 1800, max: 2100, step: 10, defaultValue: 1950 },
    { id: 'width', label: 'Width', group: 'Dimensions', type: 'number', unit: 'mm', min: 600, max: 800, step: 10, defaultValue: 680 },
    { id: 'height', label: 'Lying surface height', group: 'Dimensions', type: 'number', unit: 'mm', min: 280, max: 450, step: 10, defaultValue: 340, hint: 'with cushion ± 8 cm higher' },
    { id: 'backLength', label: 'Back section length', group: 'Dimensions', type: 'number', unit: 'mm', min: 650, max: 800, step: 10, defaultValue: 700 },
    { id: 'backPosition', label: 'Back position', group: 'Dimensions', type: 'choice', defaultValue: '40', options: [{ value: '0', label: 'flat' }, ...Object.entries(STANDS).map(([value, a]) => ({ value, label: `${a}°` }))] },
    speciesParameter(WOOD_OUTSIDE),
    fixMatParameter('stainless_a2'),
    finishParameter('woodOil'),
  ],
  groups: (p) => WOOD_OUTSIDE[p.material].groups,
  build(p, b) {
    const L = p.length, Yo = p.width / 2, Yi = Yo - 45, zL = p.height, Lr = p.backLength;
    const lath = p.material === 'treated' ? '28x120' : '34x70', { t: tl, w: wl } = parseSize(lath);   // 22×95 is too weak over ± 550 mm
    const zR = zL - tl - 70;                            // underside of the back rails (flat): top of the head legs and end beam
    if (zR - 95 < 80) { b.message('error', 'Lying surface too low for this frame.'); b.abort(); return; }
    const xK = -L / 2;                                  // head end
    const xh = xK + 70 + 5 + Lr - 40;                   // hinge of the back (the back starts 5 mm past the head legs)
    const zh = zL - tl - 35;                            // centre of the back rail when the back lies flat
    const qx = -0.357 * Lr, qz = -50, lA = 0.5 * Lr;     // pivot of the prop from the hinge, arm length
    const Q = [xh + qx, zh + qz];
    // flat: prop folded to the foot end, cross rail on the ground
    let zC = 22.5, sinP = 0;                             // the lower corner of the sloping arms stays 3 mm above the ground
    for (let i = 0; i < 8; i++) { sinP = Math.min(1, (Q[1] - zC) / lA); zC = 3 + 22.5 * (sinP + Math.sqrt(1 - sinP * sinP)); }
    const Cplat = [Q[0] + lA * Math.sqrt(1 - sinP * sinP), zC];
    const xM = Math.max(xh + 150, Cplat[0] + 22.5 + 15), xV = L / 2 - 45;   // middle leg, inside of the foot end

    // ---- frame ----
    b.begin('Frame', 'side beams, end beams and legs; screwed from inside through the legs');
    for (const s of [1, -1]) b.block({ name: 'Side beam', section: '45x145', min: [-L / 2, s > 0 ? Yi : -Yo, zL - 145], max: [L / 2, s > 0 ? Yo : -Yi, zL], chamfer: [{ direction: [-1, 0, -1], size: 20 }, { direction: [1, 0, -1], size: 20 }] });
    b.block({ name: 'Head end beam', section: '45x95', min: [xK, -Yi, zR - 95], max: [xK + 45, Yi, zR] });
    b.block({ name: 'Foot end beam', section: '45x145', min: [xV, -Yi, zL - 145], max: [L / 2, Yi, zL] });
    const leg = (name, x0, top, head) => {
      for (const s of [1, -1]) {
        const y0 = s > 0 ? Yi - 70 : -Yi;
        b.block({ name, section: '70x70', min: [x0, y0, 0], max: [x0 + 70, y0 + 70, top] });
        const lo = zL - 145, zs = top - lo >= 70 ? [[x0 + 20, lo + 20], [x0 + 50, top - 20]] : [[x0 + 20, (lo + top) / 2], [x0 + 50, (lo + top) / 2]];
        for (const [x, z] of zs) b.screw({ pos: [x, s * (Yi - 70), z], dir: [0, s, 0], through: 70, receive: 45, insertion: 35, type: 'structuralScrew5', label: `leg–side beam (from inside)` });
        if (head) for (const z of head.z) b.screw({ pos: [head.x, s * (Yi - 35), z], dir: [head.dir, 0, 0], through: 70, receive: 45, insertion: 35, type: 'structuralScrew5', label: 'leg–end beam (from inside)' });
      }
    };
    leg('Head end leg', xK + 45, zR, { x: xK + 115, dir: -1, z: [zR - 73, zR - 23] });
    leg('Foot end leg', xV - 70, zL - tl - 45, { x: xV - 70, dir: 1, z: [zL - 120, zL - 85] });
    leg('Centre leg', xM, zL - tl - 45, null);
    b.end();

    // ---- fixed part ----
    const xl0 = xh + 80;                                  // clear of the turning back
    b.begin('Slatted base', 'slats on two rails, screwed from below before it goes over the legs');
    for (const s of [1, -1]) b.block({ name: 'Slat rail', section: '45x45', min: [xl0, s > 0 ? Yi - 45 : -Yi, zL - tl - 45], max: [xV, s > 0 ? Yi : 45 - Yi, zL - tl] });
    const fixed = distribution(xl0, xV, wl, 20, 'equal');
    for (const q of fixed) {
      b.block({ name: 'Slat', section: lath, rip: q.rip, ripCuts: q.rip ? 1 : 0, min: [q.a0, -Yi, zL - tl], max: [q.a1, Yi, zL] });
      for (const s of [1, -1]) b.screw({ pair: true, pos: [(q.a0 + q.a1) / 2, s * (Yi - 22.5), zL - tl - 45], dir: [0, 0, 1], through: 45, receive: tl, insertion: tl > 30 ? 25 : 15, type: 'structuralScrew5', label: 'slat rail–slat (from below)' });
    }
    b.end();
    const n = Math.max(3, Math.round((xV - xl0) / 350));
    for (const s of [1, -1]) for (let i = 0; i < n; i++) b.screw({ pos: [xl0 + 40 + (i * (xV - xl0 - 80)) / (n - 1), s * (Yi - 45), zL - tl - 22.5], dir: [0, s, 0], through: 45, receive: 45, insertion: 35, type: 'structuralScrew5', label: 'slat rail–side beam (from inside + glue)' });

    const yR = Yi - 45;                                   // inside of the packer / outside of the back rail
    // hinge: packing block against the side beam, before the back section covers its screws
    for (const s of [1, -1]) {
      const y0 = s > 0 ? yR : -Yi;
      b.block({ name: 'Hinge packing block', section: '45x70', min: [xh - 50, y0, zh - 35], max: [xh + 50, y0 + 45, zh + 35] });
      for (const dx of [-30, 30]) b.screw({ pos: [xh + dx, s * yR, zh], dir: [0, s, 0], through: 45, receive: 45, insertion: 35, type: 'structuralScrew5', label: 'packing block–side beam (+ glue)' });
      b.glue(1);
    }

    // ---- back part ----
    const angle = STANDS[p.backPosition] ?? 0, al = rad(angle);
    const u = [-Math.cos(al), 0, Math.sin(al)], nn = [Math.sin(al), 0, Math.cos(al)];
    const W = (a, n2, y) => [xh + a * u[0] + n2 * nn[0], y, zh + a * u[2] + n2 * nn[2]];
    b.begin('Back section', 'two back rails with slats; hinges on carriage bolts, battens for the positions');
    for (const s of [1, -1]) {
      const y0 = s > 0 ? yR - 45 : -yR;
      // round end around the hinge bolt (R 35): turns freely and has no sharp corner; centre 10 mm behind the bolt: 45 mm of timber behind the
      // bolt (≥ 4·d), turning circle 45 instead of 57 mm
      const head = Array.from({ length: 9 }, (_, i) => { const t = Math.PI / 2 + (i * Math.PI) / 8; return W(-10 + 35 * Math.cos(t), 35 * Math.sin(t), y0); });
      b.part({ name: 'Back rail', section: '45x70', poly: [W(Lr, -35, y0), W(Lr, 35, y0), ...head], n: [0, 1, 0], as: u, length: Lr + 45, remark: 'end at the hinge rounded (R 35)' });
    }
    const backLath = distribution(-25, Lr - 5, wl, 20, 'equal');
    for (const q of backLath) {
      const yl = q.a0 < Math.hypot(50, 35) + 2 ? yR : Yi - 5;   // at the hinge: clear of the packer
      b.part({ name: 'Back slat', section: lath, rip: q.rip, ripCuts: q.rip ? 1 : 0, poly: [W(q.a0, 35, -yl), W(q.a1, 35, -yl), W(q.a1, 35, yl), W(q.a0, 35, yl)], n: nn, as: [0, 1, 0], length: 2 * yl, remark: yl === yR ? 'shorter: turns past the packing blocks' : undefined });
      const am = (q.a0 + q.a1) / 2, da = (q.a1 - q.a0) >= 60 ? [-14, 14] : [0];
      for (const s of [1, -1]) for (const d of da) b.screw({ pos: W(Math.max(am + d, 4), -35, s * (yR - 22.5)), dir: nn, through: 70, receive: tl, insertion: tl - 6, type: 'structuralScrew5', label: 'back rail–slat (from below)' });
    }
    // battens across both back rails: the cross rail of the prop drops behind them
    const aFrom = (deg) => {
      const r = rad(deg), uu = [-Math.cos(r), Math.sin(r)], n2 = [Math.sin(r), Math.cos(r)];
      const C = (a) => [xh + a * uu[0] - 57.5 * n2[0], zh + a * uu[1] - 57.5 * n2[1]];
      let lo = 0, hi = Lr;                                // the distance to Q grows with a
      for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; const c = C(m); if (Math.hypot(c[0] - Q[0], c[1] - Q[1]) < lA) lo = m; else hi = m; }
      return lo;
    };
    /** The prop (from Q to the cross rail) holds someone of 100 kg on the top end: its push along one back rail, and how far that loads the screws (with 1.5, no glue). */
    const batten = (st, a, t, rows) => {
      const r = rad(st), uu = [-Math.cos(r), Math.sin(r)], C = [a * uu[0] - 57.5 * Math.sin(r), a * uu[1] - 57.5 * Math.cos(r)];
      const d = [C[0] - qx, C[1] - qz], l = Math.hypot(...d), lever = Math.abs(C[0] * d[1] - C[1] * d[0]) / l;
      const N = (((1000 * (Lr - END) * Math.cos(r)) / lever) * (d[0] * uu[0] + d[1] * uu[1])) / l / 2;
      // sideways on all screws; the batten tilts over its far edge (the push lands halfway its height), which the first row holds
      const side = (1.5 * N) / (2 * rows.length * SHEAR), pull = (1.5 * N * 22.5) / (t - 11 - 3) / (2 * 55 * PULL);
      return { st, N, use: Math.sqrt(side ** 2 + pull ** 2) };
    };
    const at = Object.values(STANDS).map((st) => [st, aFrom(st)]).sort((q, r) => r[1] - q[1]), push = [];
    for (const [i, [st, a]] of at.entries()) {
      // up to the slot of the next position, with 8 mm to drop in; the last one stays clear of the head legs when the back lies flat
      const a0 = a + 23.5, t = Math.min(45, Math.floor((i ? at[i - 1][1] - 22.5 - 8 : Lr - 82) - a0));
      if (t < 25) { b.message('error', `Back part too short for position ${st}°.`); continue; }
      const P = (da, n2, y) => W(a0 + da, -35 - n2, y);
      b.part({ name: 'Position batten', section: '45x45', rip: t < 45 ? t : undefined, ripCuts: t < 45 ? 1 : 0, poly: [P(0, 0, 1 - yR), P(t, 0, 1 - yR), P(t, 0, yR - 1), P(0, 0, yR - 1)], n: nn.map((v) => -v), as: [0, 1, 0], length: 2 * yR - 2, remark: `position ${st}°` });
      const rows = t >= 40 ? [11, t - 11] : [11];
      for (const s of [1, -1]) for (const da of rows) for (const dy of [-11, 11]) b.screw({ pos: P(da, 45, s * (yR - 22.5) + dy), dir: nn, through: 45, receive: 70, insertion: 55, type: 'structuralScrew6', label: 'position batten–back rail (+ glue)' });
      push.push(batten(st, a, t, rows));
    }
    b.glue(6);
    b.end();
    for (const s of [1, -1]) b.bolt({ pos: [xh, s * Yo, zh], dir: [0, -s, 0], clamp: 135, d: 10, label: 'back hinge (carriage bolt, washer between packing block and back rail)' });

    // ---- prop ----
    b.begin('Support bracket', 'two arms 45 × 45 and a cross rail; pivots on carriage bolts through the side beams');
    let C, rich;
    if (angle > 0) {
      const a = aFrom(angle);
      const c = W(a, -57.5, 0);
      C = [c[0], c[2]];
      rich = [u, nn];
    } else {
      C = Cplat;
      rich = [[1, 0, 0], [0, 0, 1]];
    }
    const e = [C[0] - Q[0], C[1] - Q[1]], le = Math.hypot(...e), eu = [e[0] / le, e[1] / le], ep = [-eu[1], eu[0]];
    for (const s of [1, -1]) {
      const y0 = s > 0 ? yR : -Yi;
      const P = (t2, q) => [Q[0] + eu[0] * t2 + ep[0] * q, y0, Q[1] + eu[1] * t2 + ep[1] * q];
      const headS = Array.from({ length: 9 }, (_, i) => { const t = Math.PI / 2 + (i * Math.PI) / 8; return P(-20 + 22.5 * Math.cos(t), 22.5 * Math.sin(t)); });
      b.part({ name: 'Support arm', section: '45x45', poly: [P(le + 22.5, -22.5), P(le + 22.5, 22.5), ...headS], n: [0, 1, 0], as: [eu[0], 0, eu[1]], length: le + 65, remark: 'hole Ø11 for the carriage bolt, 45 mm from the end' });
      b.bolt({ pos: [Q[0], s * Yo, Q[1]], dir: [0, -s, 0], clamp: 90, d: 10, label: 'support bracket pivot (carriage bolt)' });
      for (const dt of [-10, 10]) b.screw({ pos: [C[0] + eu[0] * dt, s * Yi, C[1] + eu[1] * dt], dir: [0, -s, 0], through: 45, receive: 45, insertion: 35, type: 'structuralScrew5', label: 'support arm–cross rail (+ glue)' });
    }
    {
      const [du, dn] = rich, D = (x, y, z) => [x, y, z];
      const Pd = (a2, y) => D(C[0] + a2 * du[0] - 22.5 * dn[0], y, C[1] + a2 * du[2] - 22.5 * dn[2]);
      b.part({ name: 'Support cross rail', section: '45x45', poly: [Pd(-22.5, -yR), Pd(22.5, -yR), Pd(22.5, yR), Pd(-22.5, yR)], n: dn, as: [0, 1, 0], length: 2 * yR });
    }
    b.glue(2);
    b.end();

    // ---- strength ----
    b.bending({ name: 'Slat (person 120 kg, 2 carry slats)', L: 2 * Yi - 45, t: tl, w: wl, n: 1, P: 600 });
    b.bending({ name: 'Side beam between centre leg and foot end', L: xV - 70 - xM - 70, t: 145, w: 45, n: 2, P: 1200 });
    b.bending({ name: 'Back rail (leaning)', L: Lr * 0.6, t: 70, w: 45, n: 2, P: 600 });

    const worst = push.reduce((m, q) => (q.use > m.use ? q : m), { use: 0, N: 0, st: 0 });
    b.infoLine('Battens for the positions', `someone of 100 kg on the top end pushes with ${Math.round(worst.N / 10) * 10} N along each back rail (${worst.st}°); the screws are loaded to ${Math.round(100 * worst.use)} %`);
    if (worst.use > 1) b.message('error', `The screws of the batten for ${worst.st}° are loaded to ${Math.round(100 * worst.use)} % when someone sits on the top end.`, 'strength.batten');

    report(b, { L, Yo, Yi, zL, xK, xh, Lr, angle });
  },
};

/** Dimensions, information and building steps. */
function report(b, { L, Yo, Yi, zL, xK, xh, Lr, angle }) {
  // ---- sizes ----
  b.size('front', [-L / 2, 0, zL], [L / 2, 0, zL], 'h', 'upper', 0);
  b.size('front', [L / 2, 0, 0], [L / 2, 0, zL], 'v', 'right', 0);
  b.size('front', [xK, 0, 0], [xh, 0, 0], 'h', 'lower', 0);
  b.size('side', [0, -Yo, zL], [0, Yo, zL], 'h', 'upper', 0);
  b.infoLine('Outside dimension (L × W)', `${L} × ${2 * Yo} mm, lying surface at ${zL} mm`);
  carryInfo(b);
  b.infoLine('Back', `${Lr} mm, positions flat / ${Object.values(STANDS).join('° / ')}° (now ${angle ? angle + '°' : 'flat'})`);
  b.infoLine('Cushion', `± ${L - 60} × ${2 * Yi} mm, 2-part (bend at the hinge, ${Math.round(xh - xK)} mm from the head end)`);

  b.step('Cut all parts (cut-list). Chamfer the bottom corners of the side beams and round over all edges (R5).');
  b.step('Frame: screw the legs from inside against the side beams and end beams (2 screws per face, pre-drill). Measure the diagonals.');
  b.step('Screw the slats on the two slat rails from below (gap ± 20 mm). Set this slatted base between the side beams, on the legs, and screw the rails from inside against the side beams.');
  b.step('Glue and screw the packing blocks for the hinge against the side beams, while you can still reach them.');
  b.step('Back section: screw the slats from below through the back rails and glue + screw the three battens across the back rails (dimensions from the drawing: one batten per position). Pre-drill them.');
  b.step('Drill Ø11 through side beam, packing block and back rail and fix the back section with carriage bolts (washer in between).');
  b.step('Support bracket: glue and screw the cross rail between the arms, drill Ø11 and fix the arms to the side beams with carriage bolts. Back up, cross rail behind the batten of the position you want.');
}
