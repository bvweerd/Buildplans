// Lean-to roof (pulpettak) of a small building: high at the front (−y), low at the rear. Rafters, boarding (råspont), covering,
// drip edges, fascias on the rafter ends and bargeboards over the cladding of the side walls.
import { norm, rad } from '../core/geo.js';
import { bevelledSurface, distribution } from './basis.js';
import { bargeboard, dripEdge, roofArticles, roofBoarding, roofCovering, tailCut } from './roof.js';

const PANEL = { groups: ['panel'] }, TR = 45, TB = 20;

/**
 * xs: left sides of the rafters (the first and last flush with the outside of the side frames); X: outside of the side cladding,
 * tc: its thickness; hS: height of the rafters; y0/y1: rafter ends front and rear; Y: outside of the walls front and rear;
 * zR(y): underside of the rafters, falling at `pitch` degrees to the rear.
 * fullFiller: the filler behind the bargeboard runs the whole way (the side cladding ends below the rafter).
 * Returns { zB(y): underside of the boarding, zMax, m2, Q, down }.
 */
export function leanRoof(b, { xs, X, tc = 20, hS, y0, y1, Y, zR, pitch, cover, fascia = '22x145', fullFiller = false }) {
  const a = rad(pitch), ca = Math.cos(a), sa = Math.sin(a), ta = Math.tan(a), hv = hS / ca, zB = (y) => zR(y) + hv;
  // fascias on the plumb rafter ends; higher rafters are cut at the tail so the fascia covers the whole end
  const [tf, hf] = fascia.split('x').map(Number), hF = Math.min(hf, hv - 5), zF = [zB(y0), zB(y1 + tf)];
  const front = tailCut({ yE: y0, yW: -Y, zU: zR, zF: zF[0] - hF }), rear = tailCut({ yE: y1, yW: Y, zU: zR, zF: zF[1] - hF }), cut = front.length + rear.length > 2;
  b.begin('Rafters', 'sloping down to the rear, both ends plumb');
  for (const x of xs) b.part({ name: 'Roof rafter', section: `45x${hS}`, groups: ['structural'], poly: [...front, ...rear.toReversed(), [y1, zB(y1)], [y0, zB(y0)]].map(([y, z]) => [x, y, z]), n: [1, 0, 0], as: [0, ca, -sa], length: (y1 - y0) / ca + hS * ta, angleA: pitch, angleB: pitch, remark: cut ? 'both ends plumb; underside of the tails cut to the height of the fascia' : 'both ends plumb' });
  b.end();
  const n = [0, sa, ca], d = [0, ca, -sa], down = n.map((v) => -v), Ls = (y1 - y0) / ca, Q = bevelledSurface([0, y0, zB(y0)], d, n), xe = X + 30;
  b.begin('Roof', 'råspont, covering, drip edges, fascias and bargeboards');
  const rows = distribution(0, Ls, 95, 0, 'full');
  roofBoarding(b, Q, { rows, x0: -xe, x1: xe, n, part: { name: 'Roof boarding (råspont)', section: '20x95', ...PANEL, works: true, remark: 'tongue and groove' }, attach: (sm, q) => {
    const w = q.a1 - q.a0, e = w >= 70 ? w * 0.24 : 0;
    for (const x of xs) for (const s of e ? [sm - e, sm + e] : [sm]) b.screw({ pos: Q(s, x + TR / 2, TB), dir: down, through: TB, receive: hS, insertion: 35, type: 'deckScrew', label: 'roof board–rafter' });
  } });
  const m2 = (2 * xe * Ls) / 1e6;
  roofCovering(b, Q, { kind: cover, s0: -8, s1: Ls + 8, x0: -xe - 8, x1: xe + 8, h: TB, n });
  roofArticles(b, cover, m2);
  dripEdge(b, Q, { s0: -8, s1: Ls + 8, x0: -xe - 8, x1: xe + 8, hTop: TB + 5, flap: 45, edges: ['begin', 'end', 'left', 'right'], dir: d });
  // fascias, bargeboards over the side cladding with a filler in the overhangs
  for (const [y, s] of [[y0, -1], [y1, 1]]) {
    const zt = zF[s < 0 ? 0 : 1], h = hF;
    b.block({ name: 'Fascia', section: fascia, ...PANEL, rip: h < hf - 0.01 ? h : undefined, ripCuts: h < hf - 0.01 ? 1 : 0, min: [-X, Math.min(y, y + s * tf), zt - h], max: [X, Math.max(y, y + s * tf), zt], remark: 'on the plumb rafter ends, between the bargeboards' });
    for (const x of xs) for (const dz of [-h / 4, h / 4]) b.screw({ pos: [x + TR / 2, y + s * tf, zt - h / 2 + dz], dir: [0, -s, 0], through: tf, receive: 300, insertion: 48, type: 'deckScrew', label: 'fascia–rafter' });
  }
  const yA = y0 - tf, yC = y1 + tf, hb = hF;
  for (const sx of [-1, 1]) {
    // the filler first: the bargeboard covers its screws
    for (const [ya, yb] of fullFiller ? [[y0, y1]] : [[y0, -Y], [Y, y1]]) {
      const F = (y, z) => [sx < 0 ? -X : X - tc, y, z], hw = Math.min(95, hv - 5);
      b.part({ name: 'Bargeboard filler rail', section: '20x95', ...PANEL, rip: hw < 94.99 ? hw : undefined, ripCuts: hw < 94.99 ? 1 : 0, poly: [F(ya, zB(ya) - hw), F(yb, zB(yb) - hw), F(yb, zB(yb)), F(ya, zB(ya))], n: [1, 0, 0], as: norm([0, ca, -sa]), length: (yb - ya) / ca, remark: fullFiller ? 'against the end rafter, as thick as the wall cladding' : 'in the overhang against the end rafter, as thick as the wall cladding' });
      for (const f of fullFiller ? [0.06, 0.35, 0.65, 0.94] : [0.25, 0.75]) for (const dz of [-22, 22]) { const y = ya + f * (yb - ya); b.screw({ pos: [sx * X, y, zB(y) - hw / 2 + dz], dir: [-sx, 0, 0], through: tc, receive: TR, insertion: 32, type: 'deckScrew', label: 'filler rail–end rafter' }); }
    }
    bargeboard(b, { x: sx < 0 ? -X - tf : X, y0: yA, y1: yC, zTop: zB, h: hb / ca, section: fascia, extra: { ...PANEL, rip: hb < hf - 0.01 ? hb : undefined, ripCuts: hb < hf - 0.01 ? 1 : 0 }, length: (yC - yA) / ca, angleA: pitch, angleB: pitch, remark: 'both ends plumb, flush with the fascias' });
    const nS = Math.ceil((yC - yA) / 500);
    for (let i = 0; i < nS; i++) for (const dz of [-24, 24]) {
      const y = y0 + 40 + (i * (y1 - y0 - 80)) / (nS - 1) + (dz > 0 ? 10 : -10);
      b.screw({ pos: [sx * (X + tf), y, zB(y) - 48 + dz * 0.9], dir: [-sx, 0, 0], through: tf + tc, receive: TR, insertion: 30, type: 'deckScrew', label: 'bargeboard–end rafter (through cladding or filler)' });
    }
  }
  b.end();
  return { zB, zMax: Q(0, 0, TB + 6)[2], m2, Ls, depth: yC - yA, width: 2 * (xe + 8) };
}

/**
 * Blocking 45 × 70 between the rafters on a beam or top rail with a bevelled top, and insect mesh over the slit above it.
 * xs: left sides of the rafters; ya: low y of the beam (45 thick); s: which side is outside (±1); zt: top of the blocks at ya;
 * hv: plumb height of the rafters; bev: how much lower the top lies over the 45 mm.
 */
export function eavesBlocking(b, { xs, ya, s, zt, zR, hv, bev, groups = ['structural'] }) {
  const y = ya + TR / 2, up = [0, 0, -bev], o = [0, 0, 0];                                   // underside planed like the top of the rail
  for (let i = 0; i + 1 < xs.length; i++) {
    const a = xs[i] + TR, c = xs[i + 1];
    b.part({ name: 'Eaves blocking', section: '45x70', groups, poly: [[a, ya, zR(ya)], [c, ya, zR(ya)], [c, ya, zt], [a, ya, zt]], translate: [up, up, o, o], n: [0, 1, 0], as: [1, 0, 0], w: 70, remark: 'between the rafters on the top rail; staple insect mesh over the slit above it' });
    for (const f of [0.2, 0.8]) b.screw({ pos: [a + f * (c - a), y, zt], dir: [0, 0, -1], through: zt - zR(y), receive: TR, insertion: 32, type: 'structuralScrew5', label: 'blocking–top rail' });
    // the slit above the block, on its outer face
    const yo = s > 0 ? ya + TR : ya, zo = zt - (s > 0 ? bev : 0), zr = zR(yo) + hv - 1;
    b.cladding({ name: 'Insect mesh', poly: [[a, yo, zo - 15], [c, yo, zo - 15], [c, yo, zr], [a, yo, zr]], n: [0, s, 0], as: [1, 0, 0], t: 1, colour: '#8b8f92', kg: 0 });
  }
}
