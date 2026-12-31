// Under the concave: two sloping pans bring grain and chaff together in a slot of 50 mm. Below it two fans blow across: the grain
// drops through the opening in the floor into the box, the chaff flies over the threshold and out at the rear.
import { axes, distribution } from '../../../blocks/basis.js';
import { boardBox } from '../../../blocks/boardBox.js';
import { sheetPart } from '../../../blocks/sheetPart.js';
import { slope } from '../../../blocks/slope.js';
import { LEG, PLY, YI } from './sizes.js';

const CL = 21, CH = 33, PAN = 12;                          // cleat (thick × high), plywood of pans and ceiling

export function channel(k) {
  const { b, A, s, T: FT, size, w } = k, X = s.XI;
  // cleats on the inside of the end walls carry every board and pan
  b.begin('Wind channel', 'floor, threshold and ceiling on cleats against the end walls');
  const cleat = (/** @type {number} */ e, y0, y1, z, name) => {
    A.block(name, '21x33', [e * (X - CL), y0, z], [e * X, y1, z + CH], { groups: ['planed'] });
    for (const f of [0.18, 0.82]) A.screw([e * (X - CL), y0 + f * (y1 - y0), z + CH / 2], [e, 0, 0], { through: CL, receive: PLY, insertion: 12, type: 'woodScrew', label: 'cleat–end wall (+ glue)' });
    b.glue(1);
  };
  for (const [a, c] of [[-YI, s.drop[0]], [s.drop[1], YI]]) {
    for (const e of [-1, 1]) cleat(e, a + 4, c - 4, s.zf - FT - CH, 'Floor cleat');
    for (const q of distribution(a, c, w, 0, 'equal')) {
      A.block('Channel floor board', size, [-X, q.a0, s.zf - FT], [X, q.a1, s.zf], { rip: q.rip, ripCuts: q.rip ? 1 : 0 });
      for (const e of [-1, 1]) for (const f of [0.25, 0.75]) A.screw([e * (X - CL / 2), q.a0 + f * (q.a1 - q.a0), s.zf - FT - CH], [0, 0, 1], { through: CH, receive: FT, insertion: 12, type: 'woodScrew', label: 'cleat–floor board (from below)' });
    }
  }
  A.block('Threshold board', '21x69', [-X, s.drop[1], s.zf], [X, s.drop[1] + 21, s.zf + 69], { remark: 'grain stops before it, chaff flies over it' });
  for (const f of [-0.8, -0.27, 0.27, 0.8]) A.screw([f * X, s.drop[1] + 10.5, s.zf - FT], [0, 0, 1], { through: FT, receive: 69, insertion: 30, type: 'woodScrew', label: 'floor board–threshold (from below)' });
  for (const d of [-1, 1]) {
    const y = [40, YI].map((v) => d * v), lo = Math.min(...y), hi = Math.max(...y);
    for (const e of [-1, 1]) cleat(e, lo + 6, hi - 6, s.zc - CH, 'Ceiling cleat');
    b.sheet({ name: 'Channel ceiling', kind: 'birchPlywood', thickness: PAN, min: [-X, lo, s.zc], max: [X, hi, s.zc + PAN] });
    for (const e of [-1, 1]) for (const f of [0.15, 0.5, 0.85]) A.screw([e * (X - CL / 2), lo + f * (hi - lo), s.zc + PAN], [0, 0, -1], { through: PAN, receive: CH, insertion: 22, type: 'woodScrew', label: 'channel ceiling–cleat' });
  }
  b.end();
}

export function pans(k) {
  const { b, s } = k, X = s.XI, L = (YI - 25) * Math.SQRT2;
  for (const d of [-1, 1]) {
    const S = slope(b, { o: [d * 25, s.slot], angle: 45, side: d }), under = S.n.map((v) => -v);
    b.begin('Pan', 'smooth plywood at 45° on two cleats; seal its edges');
    for (const e of [-1, 1]) {
      S.edge('Pan cleat', '21x33', e > 0 ? X - CL : -X, [80, 330], [-PAN - CH, -PAN], { groups: ['planed'] });
      for (const c of [95, 185, 280]) S.screw(e * (X - CL), c, -PAN - CH / 2, [e, 0, 0], { through: CL, receive: PLY, insertion: 12, type: 'woodScrew', label: 'cleat–end wall (+ glue)' });
      for (const c of [90, 190, 290]) S.screw(e * (X - CL / 2), c, 0, under, { through: PAN, receive: CH, insertion: 20, type: 'woodScrew', label: 'pan–cleat (countersunk)' });
      b.glue(1);
    }
    const flat = [0, 0, 0], up = S.d.map((/** @type {number} */ v) => v * PAN);
    sheetPart(b, { name: 'Pan', kind: 'birchPlywood', thickness: PAN, poly: [S.point(-X, 0, -PAN), S.point(X, 0, -PAN), S.point(X, L - PAN, -PAN), S.point(-X, L - PAN, -PAN)], translate: [flat, flat, up, up], n: S.n, as: [1, 0, 0], remark: 'upper edge bevelled 45° against the wall; wax the top so the chaff slides' });
    b.end();
  }
  b.article('sealant', 1, 'along the edges of pans and channel, food-safe silicone');
}

export function fans(k) {
  const { b, s } = k, xl = s.XI + PLY + LEG, z = s.zf + s.channel / 2, z0 = z - 155, z1 = z + 155;
  b.begin('Fan board', 'birch plywood with two round openings and the fans on the outside');
  b.sheet({ name: 'Fan board', kind: 'birchPlywood', thickness: PLY, min: [-xl, -YI - PLY, z0], max: [xl, -YI, z1] });
  for (const e of [-1, 1]) {
    for (let i = 0; i < 4; i++) b.screw({ pos: [e * (s.legX + (i % 2 ? 10 : -10)), -YI - PLY, z0 + 35 + i * 80], dir: [0, 1, 0], through: PLY, receive: LEG, insertion: 32, type: 'woodScrew', label: 'fan board–leg' });
    b.hole({ pos: [e * s.fans, -YI - PLY, z], dir: [0, 1, 0], d: 250, L: PLY, label: 'fan opening Ø250' });
    b.hardware({ id: 'plateFan250', pos: [e * s.fans, -YI - PLY, z], n: [0, -1, 0], as: [1, 0, 0], size: [308, 308, 6], label: 'fan Ø250', explanation: 'blows into the channel; finger guard on both sides', colour: '#59636b' });
    for (const [r, t, c] of /** @type {[number, number, string][]} */ ([[122, 9, '#23282c'], [45, 60, '#8a9298']])) k.round('Fan', [e * s.fans, -YI - PLY - 6 - t, z], 1, r, t, c);
  }
  b.end();
}

/** Loose box for the grain on the floor, with a sieve tray on its rim; both slide out at the left end. */
export function grainBox(k) {
  const { b, s, p } = k, A = axes(b, { o: [0, 8, 0] }), X = s.XI + 25, Y = 205;
  b.newUnit();
  b.begin('Grain box', 'loose box under the channel; slides out at the left', { turned: true });
  const B = boardBox(A, { X, Y, z0: 0, H: 174, size: k.size, name: 'Grain box', extra: { glued: true } });
  b.glue(8);
  for (const e of [-1, 1]) A.hole([e * X, -35, 140], [-e, 0, 0], { d: 30, L: B.t, to: A.p(e * X, 35, 140), label: 'hand hole 30 × 100' });
  b.end();
  b.newUnit();
  b.begin('Sieve tray', 'loose frame with mesh on the rim of the grain box');
  const R = boardBox(A, { X, Y, z0: B.top, H: 69, size: '21x69', bottom: false, name: 'Sieve tray' });
  b.cladding({ name: 'Mesh', poly: [A.p(-X, -Y, B.top), A.p(X, -Y, B.top), A.p(X, Y, B.top), A.p(-X, Y, B.top)], n: [0, 0, 1], as: [1, 0, 0], t: 1, colour: '#9a9ea3', mesh: true, seeThrough: 0.3, kg: 0.6 });
  b.article(s.crop.mesh, Math.ceil((4 * X * Y) / 1e5) / 10, p.crop === 'beans' ? 'sieve tray for beans and peas; take 6 × 6 mm for grain' : 'sieve tray, stapled on from below');
  b.article('meshStaples', 1, 'sieve tray: every 50 mm');
  b.end();
  return { litres: ((2 * B.xi) * (2 * B.yi) * 150) / 1e6, top: R.top };
}
