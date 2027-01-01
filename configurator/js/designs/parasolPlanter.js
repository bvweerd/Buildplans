// Planter with a sleeve for a garden parasol: the weight of the soil keeps the parasol standing. The pole slides into a square wooden tube in
// the middle, held by the floor and by two rails under the rim.
import { axes, cornerBlock, distribution } from '../blocks/basis.js';
import { boardBox } from '../blocks/boardBox.js';
import { finishParameter, fixMatParameter, number } from '../blocks/parameters.js';
import { roundShape } from '../blocks/roundShape.js';

const T = 22, FEET = 45, IN = 56;                              // boards; feet; inside of the sleeve
const RIM = { size: '28x120', t: 28, w: 120, over: 20 };

export default {
  id: 'parasolPlanter', name: 'Planter that holds a parasol', sv: 'Blomlåda med parasollfot', category: 'Yard & outdoor living', outside: true,
  description: 'Heavy planter for the terrace with a sleeve for the pole of a parasol in the middle: flowers at the foot, and no concrete slab to trip over.',
  parameters: [
    number('size', 'Side of the planter', 500, 800, 600, { step: 50 }), number('height', 'Depth of the soil box', 350, 600, 450, { step: 10 }),
    number('parasol', 'Diameter of the parasol', 1800, 3500, 2500, { step: 100 }),
    fixMatParameter('stainless_a2'), finishParameter('linseedPaint'),
  ],
  groups: () => ['pressureTreated', 'deckingBoards', 'structural', 'panel'],
  fixMat: (p) => p.fixMat,
  build(p, b) {
    const A = axes(b), X = p.size / 2, H = p.height, KV = ['pressureTreated'];
    b.begin('Box', 'boards round posts in the corners, screwed from inside; floor boards with gaps, on two feet');
    for (const s of [-1, 1]) {
      A.block('Foot', '45x70', [-X + 30, s * (X - 60), 0], [X - 30, s * (X - 130), FEET], { groups: KV });
    }
    const box = boardBox(A, { X, Y: X, z0: FEET, H, size: '22x120', bottom: true, drain: 6, mid: 0, outside: true, name: 'Planter', extra: { visible: undefined } });
    for (const s of [-1, 1]) for (const q of distribution(-X, X, 120, 6, 'equal')) for (const dy of [-15, 15]) A.screw([Math.min(X - 50, Math.max(50 - X, (q.a0 + q.a1) / 2 + dy)), s * (X - 95) + dy, 0], [0, 0, 1], { through: FEET, receive: T, insertion: 15, type: 'deckScrew', label: 'foot–floor board (from below)' });
    b.end();
    const top = sleeve(b, A, { box, X, H });              // before the rim: its rails fit tight between the walls
    rim(b, A, { box, X });
    const litres = ((2 * box.xi) ** 2 * (H - 50)) / 1e6, soil = litres * 1.3;
    b.article('geotextile', Math.ceil(((8 * box.xi * H) / 1e6) * 11) / 10, 'against the walls, so the soil stays in and the boards dry');
    b.article('filterGravel', Math.ceil(((2 * box.xi) ** 2 * 100 * 1.6e-6) / 20), 'the lowest 100 mm');
    b.cladding({ name: 'Soil', poly: [[-box.xi + 1, -box.xi + 1, box.zb + 1], [box.xi - 1, -box.xi + 1, box.zb + 1], [box.xi - 1, box.xi - 1, box.zb + 1], [-box.xi + 1, box.xi - 1, box.zb + 1]], n: [0, 0, 1], as: [1, 0, 0], t: H - 51, colour: '#5a4636', kg: 0 });
    roundShape(b, 'Parasol pole (yours)', [0, 0, box.zb + 2], 2, 24, top + 500, '#c9c3b5');
    // moderate breeze of 8 m/s on the tilted canopy: half of its area, cf 1.0
    const area = (Math.PI * (p.parasol / 2000) ** 2), F = 0.5 * 1.25 * 8 ** 2 * area * 0.5, arm = 2200;
    b.tilt({ name: 'parasol in a moderate breeze (8 m/s)', P: F, armLoad: arm, armWeight: X - 30, extraKg: soil, advice: 'Make the planter larger or deeper, or choose a smaller parasol.' });
    b.infoLine('Outside dimension (W × D × H)', `${p.size + 2 * RIM.over} × ${p.size + 2 * RIM.over} × ${Math.round(box.top + RIM.t)} mm`);
    b.infoLine('Soil', `± ${Math.round(litres / 5) * 5} litres, ± ${Math.round(soil / 5) * 5} kg when moist`);
    b.infoLine('Sleeve', `${IN} × ${IN} mm inside, for poles of 35 to 52 mm`);
    b.message('warning', 'Close the parasol when nobody sits under it and as soon as leaves and small branches move (above 8 m/s). No base of this size holds an open parasol in a squall.');
    b.message('info', 'Fill the box completely: half a box of dry compost weighs too little. Put gravel in the lowest 100 mm for more weight and for the water.');
    b.message('info', 'Full it weighs more than 200 kg: fill it where it will stand, and on a balcony or roof terrace ask first what the floor carries.');
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, box.top + RIM.t], 'v', 'left', 0);
    b.size('upper', [-IN / 2, 0, 0], [IN / 2, 0, 0], 'h', 'upper', 0);
    b.step('Cut the boards. Screw the walls round the corner posts from inside, then the floor boards, 6 mm apart, and the two feet across them.');
    b.step('Make the sleeve: two wide boards with two laths between them. Try the pole of your parasol in it before you screw it shut, and oil the inside.');
    b.step('Stand the sleeve on the floor in the middle, plumb, and screw it on from below. Fix the two rails on both sides of it under the rim.');
    b.step('Screw a block beside every corner post. Cut the rim boards with mitres of 45° and screw them on from below through the blocks.');
    b.step('Line the walls with geotextile. Lay 100 mm of gravel, fill up with soil round the sleeve and press it down.');
    b.step('Put the pole in and take up the play with two wedges at the top of the sleeve.');
  },
};

/** Rim with mitred corners over the walls and posts, screwed on from below through a block on both sides of every corner post. */
function rim(b, A, { box, X }) {
  const o = X + RIM.over, a = o - RIM.w, P = 45, h = 60, G = ['deckingBoards', 'pressureTreated'], KV = { groups: ['pressureTreated'] };
  b.begin('Rim', 'four boards flat on the walls, mitred; screwed on from below through the corner blocks');
  for (const d of [-1, 1]) {
    for (const along of [0, 1]) {
      const pts = [[-o, d * o], [o, d * o], [a, d * a], [-a, d * a]].map(([u, v]) => (along ? [v, u, box.top] : [u, v, box.top]));
      b.part({ name: 'Rim board', visible: 'upper', section: RIM.size, groups: G, poly: pts, n: [0, 0, 1], as: along ? [0, 1, 0] : [1, 0, 0], length: 2 * o, angleA: 45, angleB: 45, remark: 'mitre 45°, round the edges' });
    }
    for (const e of [-1, 1]) {
      const c = box.xi - P, up = { dir: [0, 0, 1], thickness: RIM.t, label: 'block–rim (from below)' };
      cornerBlock(A, { from: [e * (c - P), d * box.xi, box.top - h], to: [e * c, d * c, box.top], targets: [{ dir: [e, 0, 0], thickness: P, label: 'block–post' }, up], extra: KV });
      cornerBlock(A, { from: [d * box.xi, e * (c - P), box.top - h], to: [d * c, e * c, box.top], targets: [{ dir: [0, e, 0], thickness: P, label: 'block–post' }, up], extra: KV });
    }
  }
  b.end();
}

/** Square tube of two boards and two laths, between two rails under the rim. Returns the top of the sleeve. */
function sleeve(b, A, { box, X, H }) {
  const t = 28, h = IN / 2, z0 = box.zb, z1 = z0 + H - 15, w = IN + 2 * t, G = ['pressureTreated', 'deckingBoards'];
  b.begin('Sleeve', 'square tube for the pole: two boards and two laths, screwed together');
  for (const d of [-1, 1]) {
    A.block('Sleeve board', '28x120', [-w / 2, d * h, z0], [w / 2, d * (h + t), z1], { groups: G, rip: w, ripCuts: 1 });
    A.block('Sleeve lath', '28x70', [d * h, -h, z0], [d * (h + t), h, z1], { groups: G, rip: IN, ripCuts: 1 });
  }
  for (const d of [-1, 1]) for (const e of [-1, 1]) for (const f of [0.1, 0.42, 0.68]) A.screw([e * (h + t / 2), d * (h + t), z0 + f * H], [0, -d, 0], { through: t, receive: IN, insertion: 32, type: 'deckScrew', label: 'sleeve board–lath' });
  for (const d of [-1, 1]) for (const x of [-42, 42]) A.screw([x, d * (h + t / 2), z0 - T], [0, 0, 1], { through: T, receive: H, insertion: 40, type: 'deckScrew', label: 'floor–sleeve (from below)' });
  b.end();
  // rails from wall to wall on both sides of the sleeve
  const y0 = h + t, zr = z1 - 70 - 20;
  for (const d of [-1, 1]) {
    A.block('Sleeve rail', '45x70', [-box.xi, d * y0, zr], [box.xi, d * (y0 + 45), zr + 70], { groups: ['pressureTreated'] });
    for (const x of [-30, 30]) A.screw([x, d * (y0 + 45), zr + 35 + x / 3], [0, -d, 0], { through: 45, receive: t, insertion: 20, type: 'structuralScrew5', label: 'sleeve rail–sleeve' });
    for (const e of [-1, 1]) for (const dz of [20, 50]) A.screw([e * X, d * (y0 + 22.5), zr + dz], [-e, 0, 0], { through: T, receive: 400, insertion: 53, type: 'deckScrew', label: 'box end–sleeve rail' });
  }
  return z1;
}
