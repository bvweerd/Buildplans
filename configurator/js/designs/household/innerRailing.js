// Railing round a stairwell or along a landing: newel posts, a handrail and round bars, without a foothold. Openings and the smooth lowest
// 0.8 m follow what Boverket writes about child safety (boverket.se, read 2027-01-01).
import { axes } from '../../blocks/basis.js';
import { dowelJoint } from '../../blocks/dowel.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { barSpacing, roundBars } from '../../blocks/roundBars.js';

const N = 95, S = 45, UNDER = 45, DOWN = 190, HT = 21;                // newels; rails; gap under the bottom rail; newel down along the joist

export default {
  id: 'innerRailing', name: 'Landing railing with round bars', sv: 'Räcke till trappöppning och loft', category: 'Stairs, walls & floors', outside: false,
  description: 'Solid pine railing along a landing, a loft or a stairwell: newels screwed to the joist, a handrail you can grip and bars a child cannot climb.',
  parameters: [
    number('length', 'Length', 800, 4500, 2400), number('height', 'Height', 900, 1200, 1100, { hint: 'Boverket gives no fixed height; 1100 on a landing is the usual advice' }),
    finishParameter('lacquer'),
  ],
  groups: () => ['structural', 'planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const A = axes(b), X = p.length / 2, H = p.height, n = Math.ceil((p.length - N) / 1300), pitch = (p.length - N) / n, zh = H - HT, us = Array.from({ length: n + 1 }, (_, i) => -X + i * pitch);
    const newels = () => { for (const u of us) {
      A.block('Newel post', '95x95', [u, -N / 2, -DOWN], [u + N, N / 2, zh], { remark: 'stands against the trimmer joist of the opening; round over the edges (r 5)' });
      for (const z of [-45, -95, -145]) b.hole({ pos: [u + N / 2, -N / 2, z], dir: [0, 1, 0], d: 10, L: N, label: 'screw 10 × 180 into the joist, with a washer, sunk and plugged' });
    } };
    b.article('newelScrew', 3 * (n + 1), 'three per newel, into solid timber of at least 90 mm');
    b.cladding({ name: 'Edge of the floor (yours)', poly: [[-X - 150, N / 2, -220], [X + 150, N / 2, -220], [X + 150, N / 2 + 260, -220], [-X - 150, N / 2 + 260, -220]], n: [0, 0, 1], as: [1, 0, 0], t: 220, colour: '#d8cdb8', kg: 0 });
    const w = pitch - N, { n: k, g } = barSpacing(w, 90), zr = zh - S;
    for (let i = 0; i < n; i++) {
      const u0 = us[i] + N, u1 = us[i + 1];
      b.begin(`Field ${i + 1}`, 'round bars glued into two rails, the rails dowelled between the newels');
      // the order of gluing: bars into the bottom rail, top rail over them; the newels go on the ends of the finished fields
      const rail = (name, z) => A.block(name, '45x45', [u0, -S / 2, z], [u1, S / 2, z + S], { remark: `${k} holes Ø27, 22 mm deep; drill both rails clamped together` });
      rail('Bottom rail', UNDER);
      roundBars(A, { u0, n: k, g, zb: UNDER + S, zt: zr });
      rail('Top rail', zr);
      b.end();
    }
    newels();
    for (let i = 0; i < n; i++) for (const z of [UNDER, zr]) for (const [u, s] of [[us[i] + N, -1], [us[i + 1], 1]]) dowelJoint(b, { at: [z + 12, z + 33].map((q) => [u, 0, q]), dir: [s, 0, 0], d: 10, L: 60, into: 30, seam: [[u, 0, z + 3], [u, 0, z + S - 3]], label: 'rail–newel' });
    handrail(b, A, { X, zh, us, zr });
    const FIELD = pitch / 1000;
    b.bending({ name: 'Newel (50 kg per metre pushing on the handrail)', L: H + 50, t: N, w: N, P: Math.round(500 * FIELD * (n > 1 ? 1 : 0.5)), kind: 'cantilever', consequence: 'high' });
    b.bending({ name: 'Handrail, flat, with the top rail (100 kg leaning on them)', L: w, t: 95, w: HT + 9, P: 1000, consequence: 'low' });
    b.message('info', 'Child safety after Boverket: openings of at most 100 mm, at most 50 mm under the bottom rail, and no foothold in the lowest 0.8 m. This railing meets that as long as no bench, chest or plant stand is next to it.');
    b.message('warning', 'The strength is in the floor: screw the newels to a solid trimmer joist, not to the floor boards or to a chipboard edge. Push hard against the handrail afterwards: it may give a few millimetres at most.');
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
    b.size('front', [X, 0, -DOWN], [X, 0, 0], 'v', 'right', 0);
    b.infoLine('Outside dimension (L × H)', `${p.length + 40} × ${H} mm above the floor`);
    b.infoLine('Bars', `${n * k}, openings of ${Math.round(g)} mm`);
    b.step('Cut the newels, rails and bars. Clamp the rails of a field together and drill the holes Ø27, 22 mm deep, with a depth stop.');
    b.step('Round over all edges and sand everything. Glue the bars into both rails of each field and check the diagonals.');
    b.step('Dowel and glue the newels on the ends of the fields, on the floor, as one piece of at most two fields; longer railings are joined in place.');
    b.step('Stand the railing against the joist with two helpers, plumb, and screw each newel on with three screws. Glue plugs over the heads.');
    b.step('Screw the handrail on from below through the top rails, and round it over well. Lacquer it three times: hands make it dirty.');
  },
};

/** Handrail: one broad board over newels and rails, screwed from below through the top rails. */
function handrail(b, A, { X, zh, us, zr }) {
  b.begin('Handrail', 'planed board over the newels and rails, screwed from below');
  A.block('Handrail', '21x95', [-X - 20, -47.5, zh], [X + 20, 47.5, zh + HT], { visible: 'upper', remark: 'round over all edges well (r 8)' });
  for (let i = 0; i + 1 < us.length; i++) {
    const a = us[i] + N + 40, e = us[i + 1] - 40, m = Math.max(2, Math.ceil((e - a) / 350) + 1);
    for (let j = 0; j < m; j++) A.screw([a + (j * (e - a)) / (m - 1), j % 2 ? 9 : -9, zr], [0, 0, 1], { through: S, receive: HT, insertion: 14, type: 'structuralScrew5', label: 'top rail–handrail (from below, + glue)' });
  }
  b.glue(us.length - 1);
  b.end();
}
