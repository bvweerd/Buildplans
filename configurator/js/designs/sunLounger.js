// Ligbed (solsäng) met verstelbare rug.
//  - frame: zijbalken 45x145 buiten, kopbalken ertussen, poten 70x70 in de hoeken (van binnenuit
//    door de poot in balk en kopbalk geschroefd: geen schroefkop aan de buitenkant)
//  - vast ligvlak: latten 22x95 op latregels 45x45 (van onderaf door de latregel)
//  - rugdeel: twee rugregels 45x70 met latten, scharnierend op een slotbout door zijbalk + vulklos
//  - steunbeugel: twee armen 45x45 met een dwarsregel, scharnierend aan de zijbalk; de dwarsregel
//    valt achter een nokklos onder de rugregels (standen 20°, 40°, 60°); plat: beugel ligt op de grond
import { parseSize } from '../core/catalogue.js';
import { distribution } from '../blocks/basis.js';
import { rad } from '../core/geo.js';
import { WOOD_OUTSIDE, finishParameter, fixMatParameter, speciesParameter } from '../blocks/parameters.js';

const STANDS = [20, 40, 60];

export default {
  id: 'sunLounger', name: 'Sun lounger with adjustable back', sv: 'Solsäng', category: 'Garden & patio', outside: true,
  description: 'Garden lounger with a slatted base and a back you can set in three positions (20°, 40°, 60°) or flat. The support bracket drops behind notch blocks under the back.',
  parameters: [
    { id: 'length', label: 'Length', group: 'Dimensions', type: 'number', unit: 'mm', min: 1800, max: 2100, step: 10, defaultValue: 1950 },
    { id: 'width', label: 'Width', group: 'Dimensions', type: 'number', unit: 'mm', min: 600, max: 800, step: 10, defaultValue: 680 },
    { id: 'height', label: 'Lying surface height', group: 'Dimensions', type: 'number', unit: 'mm', min: 280, max: 450, step: 10, defaultValue: 340, hint: 'with cushion ± 8 cm higher' },
    { id: 'backLength', label: 'Back section length', group: 'Dimensions', type: 'number', unit: 'mm', min: 650, max: 800, step: 10, defaultValue: 700 },
    { id: 'backPosition', label: 'Back position', group: 'Dimensions', type: 'choice', defaultValue: '40', options: [{ value: '0', label: 'flat' }, ...STANDS.map((a) => ({ value: String(a), label: `${a}°` }))] },
    speciesParameter(WOOD_OUTSIDE),
    fixMatParameter('stainless_a2'),
    finishParameter('woodOil'),
  ],
  groups: (p) => WOOD_OUTSIDE[p.material].groups,
  build(p, b) {
    const L = p.length, Yo = p.width / 2, Yi = Yo - 45, zL = p.height, Lr = p.backLength;
    const lat = p.material === 'treated' ? '28x120' : '34x70', { t: tl, w: wl } = parseSize(lat);   // 22×95 is te slap over ± 550 mm
    const zR = zL - tl - 70;                            // onderkant rugregels (plat): bovenkant hoofdpoten en kopbalk
    if (zR - 95 < 80) { b.message('error', 'Lying surface too low for this frame.'); b.abort(); return; }
    const xK = -L / 2;                                  // hoofdeinde
    const xh = xK + 70 + 5 + Lr - 40;                   // scharnier rug (rug begint 5 mm na de hoofdpoten)
    const zh = zL - tl - 35;                            // hart rugregel als de rug plat ligt
    const qx = -0.357 * Lr, qz = -50, lA = 0.5 * Lr;     // draaipunt steunbeugel t.o.v. het scharnier, armlengte
    const Q = [xh + qx, zh + qz];
    // plat: beugel naar het voeteneinde geklapt, dwarsregel op de grond
    const sinP = Math.min(1, (Q[1] - 22.5) / lA), Cplat = [Q[0] + lA * Math.sqrt(1 - sinP * sinP), 22.5];
    const xM = Math.max(xh + 150, Cplat[0] + 22.5 + 15), xV = L / 2 - 45;   // middenpoot, binnenkant voeteneinde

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

    // ---- vast ligvlak ----
    const xl0 = xh + 80;                                  // vrij van het draaiende rugdeel
    for (const s of [1, -1]) {
      const y0 = s > 0 ? Yi - 45 : -Yi;
      b.block({ name: 'Slat rail', section: '45x45', min: [xl0, y0, zL - tl - 45], max: [xV, y0 + 45, zL - tl] });
      const n = Math.max(3, Math.round((xV - xl0) / 350));
      for (let i = 0; i < n; i++) b.screw({ pos: [xl0 + 40 + (i * (xV - xl0 - 80)) / (n - 1), s * (Yi - 45), zL - tl - 22.5], dir: [0, s, 0], through: 45, receive: 45, insertion: 35, type: 'structuralScrew5', label: 'slat rail–side beam (from inside + glue)' });
    }
    const fixed = distribution(xl0, xV, wl, 20, 'equal');
    for (const q of fixed) {
      b.block({ name: 'Slat', section: lat, rip: q.rip, ripCuts: q.rip ? 1 : 0, min: [q.a0, -Yi, zL - tl], max: [q.a1, Yi, zL] });
      for (const s of [1, -1]) b.screw({ fromRear: true, pair: true, pos: [(q.a0 + q.a1) / 2, s * (Yi - 22.5), zL], dir: [0, 0, -1], through: tl, receive: 45, type: 'deckScrew', label: 'slat–slat rail (from below)' });
    }

    // ---- rugdeel ----
    const al = rad(+p.backPosition);
    const u = [-Math.cos(al), 0, Math.sin(al)], nn = [Math.sin(al), 0, Math.cos(al)];
    const W = (a, n2, y) => [xh + a * u[0] + n2 * nn[0], y, zh + a * u[2] + n2 * nn[2]];
    const yR = Yi - 45;                                   // binnenkant vulklos / buitenkant rugregel
    b.begin('Back section', 'two back rails with slats; hinges on carriage bolts, notch blocks for the positions');
    for (const s of [1, -1]) {
      const y0 = s > 0 ? yR - 45 : -yR;
      // ronde kop om de scharnierbout (R 35): draait vrij en heeft geen scherpe hoek
      // middelpunt 10 mm achter de bout: 45 mm hout achter de bout (≥ 4·d), draaicirkel 45 i.p.v. 57 mm
      const head = Array.from({ length: 9 }, (_, i) => { const t = Math.PI / 2 + (i * Math.PI) / 8; return W(-10 + 35 * Math.cos(t), 35 * Math.sin(t), y0); });
      b.part({ name: 'Back rail', section: '45x70', poly: [W(Lr, -35, y0), W(Lr, 35, y0), ...head], n: [0, 1, 0], as: u, length: Lr + 45, remark: 'end at the hinge rounded (R 35)' });
    }
    const backLat = distribution(-25, Lr - 5, wl, 20, 'equal');
    for (const q of backLat) {
      const yl = q.a0 < Math.hypot(50, 35) + 2 ? yR : Yi - 5;   // bij het scharnier: vrij van de vulklos
      b.part({ name: 'Back slat', section: lat, rip: q.rip, ripCuts: q.rip ? 1 : 0, poly: [W(q.a0, 35, -yl), W(q.a1, 35, -yl), W(q.a1, 35, yl), W(q.a0, 35, yl)], n: nn, as: [0, 1, 0], length: 2 * yl, remark: yl === yR ? 'shorter: turns past the packing blocks' : undefined });
      const am = (q.a0 + q.a1) / 2, da = (q.a1 - q.a0) >= 60 ? [-14, 14] : [0];
      for (const s of [1, -1]) for (const d of da) b.screw({ pos: W(Math.max(am + d, 4), -35, s * (yR - 22.5)), dir: nn, through: 70, receive: tl, insertion: tl - 6, type: 'structuralScrew5', label: 'back rail–slat (from below)' });
    }
    // nokklossen onder de rugregels: de dwarsregel van de steunbeugel valt erachter
    const aFrom = (deg) => {
      const r = rad(deg), uu = [-Math.cos(r), Math.sin(r)], n2 = [Math.sin(r), Math.cos(r)];
      const C = (a) => [xh + a * uu[0] - 57.5 * n2[0], zh + a * uu[1] - 57.5 * n2[1]];
      let lo = 0, hi = Lr;                                // afstand tot Q neemt toe met a
      for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; const c = C(m); if (Math.hypot(c[0] - Q[0], c[1] - Q[1]) < lA) lo = m; else hi = m; }
      return lo;
    };
    for (const st of STANDS) {
      const a = aFrom(st);
      if (a + 22.5 + 1 + 21 > Lr) { b.message('error', `Back part too short for position ${st}°.`); continue; }
      for (const s of [1, -1]) {
        const y0 = s > 0 ? yR - 44 : -yR + 1;
        b.part({ name: 'Notch block', section: p.material === 'treated' ? '28x45' : '21x43', groups: p.material === 'treated' ? ['pressureTreated'] : ['planed'], poly: [W(a + 23.5, -35, y0), W(a + 23.5, -35, y0 + 43), W(a + 23.5, -75, y0 + 43), W(a + 23.5, -75, y0)], n: u, as: nn, length: 40, remark: `position ${st}°` });
        b.screw({ pos: W(a + 34, -75, s * (yR - 22.5)), dir: nn, through: 40, receive: 70, insertion: 30, type: 'structuralScrew5', label: 'notch block–back rail (+ glue)' });
      }
      b.glue(2);
    }
    b.end();
    // scharnier: vulklos tegen de zijbalk, slotbout door zijbalk + vulklos + rugregel
    for (const s of [1, -1]) {
      const y0 = s > 0 ? yR : -Yi;
      b.block({ name: 'Hinge packing block', section: '45x70', min: [xh - 50, y0, zh - 35], max: [xh + 50, y0 + 45, zh + 35] });
      for (const dx of [-30, 30]) b.screw({ pos: [xh + dx, s * yR, zh], dir: [0, s, 0], through: 45, receive: 45, insertion: 35, type: 'structuralScrew5', label: 'packing block–side beam (+ glue)' });
      b.glue(1);
      b.bolt({ pos: [xh, s * Yo, zh], dir: [0, -s, 0], clamp: 135, d: 10, label: 'back hinge (carriage bolt, washer between packing block and back rail)' });
    }

    // ---- steunbeugel ----
    b.begin('Support bracket', 'two arms 45 × 45 and a cross rail; pivots on carriage bolts through the side beams');
    let C, rich;
    if (+p.backPosition > 0) {
      const a = aFrom(+p.backPosition);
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

    // ---- sterkte ----
    b.bending({ name: 'Slat (person 120 kg, 2 carry slats)', L: 2 * Yi - 45, t: tl, w: wl, n: 1, P: 600 });
    b.bending({ name: 'Side beam between centre leg and foot end', L: xV - 70 - xM - 70, t: 145, w: 45, n: 2, P: 1200 });
    b.bending({ name: 'Back rail (leaning)', L: Lr * 0.6, t: 70, w: 45, n: 2, P: 600 });

    // ---- maten ----
    b.size('front', [-L / 2, 0, zL], [L / 2, 0, zL], 'h', 'upper', 0);
    b.size('front', [L / 2, 0, 0], [L / 2, 0, zL], 'v', 'right', 0);
    b.size('front', [xK, 0, 0], [xh, 0, 0], 'h', 'lower', 0);
    b.size('side', [0, -Yo, zL], [0, Yo, zL], 'h', 'upper', 0);
    b.infoLine('Outside dimension (L × W)', `${L} × ${2 * Yo} mm, lying surface at ${zL} mm`);
    b.infoLine('Back', `${Lr} mm, positions flat / ${STANDS.join('° / ')}° (now ${+p.backPosition ? p.backPosition + '°' : 'flat'})`);
    b.infoLine('Cushion', `± ${L - 60} × ${2 * Yi} mm, 2-part (bend at the hinge, ${Math.round(xh - xK)} mm from the head end)`);

    b.step('Cut all parts (cut-list). Chamfer the bottom corners of the side beams and round over all edges (R5).');
    b.step('Frame: screw the legs from inside against the side beams and end beams (2 screws per face, pre-drill). Measure the diagonals.');
    b.step('Screw the slat rails from inside against the side beams and the slats from below through the slat rails (gap ± 20 mm).');
    b.step('Back section: screw the slats from below through the back rails and glue + screw the notch blocks under the back rails (dimensions from the drawing: one block per position).');
    b.step('Glue and screw the packing blocks against the side beams, drill Ø11 through side beam, packing block and back rail and fix the back section with carriage bolts (washer in between).');
    b.step('Support bracket: glue and screw the cross rail between the arms, drill Ø11 and fix the arms to the side beams with carriage bolts. Back up, cross rail behind the desired notch block.');
  },
};
