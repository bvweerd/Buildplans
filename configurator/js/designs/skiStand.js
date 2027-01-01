// Free-standing ski rack (skistandaard) for outdoors or the garage.
//  - two end frames: post 70x70 on a foot beam 45x145, braces across the width (y)
//  - top rail 45x95 on the posts with braces lengthwise (x) and a capping board
//  - pegs 45x45 on both sides of the top rail (pairs with a slot for a pair of skis), screwed through the rail from the other side; the sides
//    are staggered so the screws stay clear
//  - tail laths with an upstand on the foot beams: the ski tails stand on them
import { knee } from '../blocks/brace.js';
import { finishParameter, fixMatParameter } from '../blocks/parameters.js';

export default {
  id: 'skiStand', name: 'Ski rack (free-standing)', sv: 'Fristående skidställ', category: 'Storage', outside: true,
  description: 'Free-standing rack for skis and poles: skis lean on both sides between pegs against the top rail, with the tail on a batten. For the terrace, the carport or the garage.',
  parameters: [
    { id: 'pairs', label: 'Pairs of skis per side', group: 'Dimensions', type: 'number', min: 2, max: 8, step: 1, defaultValue: 4 },
    { id: 'doubleSided', label: 'On both sides', group: 'Dimensions', type: 'tick', defaultValue: true },
    { id: 'groove', label: 'Space between the pegs', group: 'Dimensions', type: 'number', unit: 'mm', min: 40, max: 90, step: 5, defaultValue: 60, hint: 'cross-country ± 50, alpine ± 80' },
    { id: 'height', label: 'Top rail height', group: 'Dimensions', type: 'number', unit: 'mm', min: 1300, max: 1900, step: 10, defaultValue: 1550, hint: '± chest height; skis of 1.6–2 m' },
    fixMatParameter('hotDipGalvanised'),
    finishParameter('woodOil'),
  ],
  groups: () => ['pressureTreated', 'deckingBoards'],
  build(p, b) { build(p, b); },
};

function build(p, b) {
  const n = p.pairs, g = p.groove, a = g + 45 + 110, H = p.height;
  const sides = p.doubleSided ? [1, -1] : [1];
  const X = (n * a + (p.doubleSided ? a / 2 : 0)) / 2 + 70 + 20;   // half the length (outside of the posts)
  const zV = 145, zR = H - 95;                          // top of the foot beam, underside of the top rail
  const corner = 12 * Math.PI / 180;                      // skis lean ± 12°
  const ys = Math.max(22.5 + (H - zV - 45) * Math.tan(corner), 35 + 220 + 15 + 47.5);   // centre of the tail lath, clear of the braces
  const D = 2 * (ys + 47.5 + 85);                      // length of the foot beam
  const k = 220;                                        // brace: 220 mm along both legs, 45°
  const xs = (s) => s * (X - 35);                       // centre of the post

  for (const s of [1, -1]) {
    b.begin('End frame', 'foot beam, upright and two knee braces');
    const xc = xs(s);
    b.block({ name: 'Foot beam', visible: 'upper', section: '45x145', min: [xc - 22.5, -D / 2, 0], max: [xc + 22.5, D / 2, zV], chamfer: { direction: [0, 0, 1], size: 40 } });
    b.block({ name: 'Upright', section: '70x70', min: [xc - 35, -35, zV], max: [xc + 35, 35, zR] });
    b.hole({ pos: [xc, 0, zV + 60], dir: [0, 0, -1], d: 16, L: 120, label: 'dowel Ø16 × 120 + glue (upright–foot beam)' });
    b.glueSeamLine([xc - 35, 0, zV], [xc + 35, 0, zV]);
    for (const e of [1, -1]) {
      const Y = (d) => e * (35 + d);
      knee(b, { name: 'Foot knee brace', size: '45x70', corner: [xc - 22.5, Y(0), zV], post: [0, 0, 1], beam: [0, e, 0], r: k, n: [1, 0, 0],
        fastening: { a: 55, post: { receive: 70, insertion: 40, type: 'structuralScrew5', label: 'knee brace–upright' }, beam: { receive: 145, insertion: 45, type: 'structuralScrew5', label: 'knee brace–foot beam' } } });
      b.glue(1);
    }
    b.end();
  }

  b.article('hardwoodDowel16', 4, 'between upright, foot beam and top rail');

  // ---- top rail with capping board and braces lengthwise ----
  b.block({ name: 'Top rail', section: '45x95', min: [-X, -22.5, zR], max: [X, 22.5, H] });
  for (const s of [1, -1]) {
    b.hole({ pos: [xs(s), 0, zR + 60], dir: [0, 0, -1], d: 16, L: 120, label: 'dowel Ø16 × 120 + glue (top rail–upright)' });
    b.glueSeamLine([xs(s) - 35, 0, zR], [xs(s) + 35, 0, zR]);
    const Xk = (d) => s * (X - 70 - d), k = Math.min(220, X - 70 - 25);
    knee(b, { name: 'Upper knee brace', size: '45x70', corner: [Xk(0), -22.5, zR], post: [0, 0, -1], beam: [-s, 0, 0], r: k, n: [0, 1, 0],
      fastening: { a: 55, post: { receive: 70, insertion: 40, type: 'structuralScrew5', label: 'knee brace–upright' }, beam: { receive: 95, insertion: 45, type: 'structuralScrew5', label: 'knee brace–top rail' } } });
    b.glue(1);
  }
  b.block({ name: 'Capping board', visible: 'upper', section: '28x120', groups: ['deckingBoards'], min: [-X - 30, -60, H], max: [X + 30, 60, H + 28], chamfer: { direction: [0, 0, 1], size: 6 } });
  const nA = Math.max(3, Math.round((2 * X) / 400));
  for (let i = 0; i < nA; i++) b.screw({ fromRear: true, pos: [-X + 105 + (i * (2 * X - 210)) / (nA - 1), 0, H + 28], dir: [0, 0, -1], through: 28, receive: 95, type: 'deckScrew', label: 'capping board–top rail (from below)' });

  // ---- pegs: per pair of skis two pegs with a slot between them ----
  const x0 = -X + 70 + 20;
  for (const side of sides) {
    const off = side < 0 ? a / 2 : 0;
    for (let i = 0; i < n; i++) {
      const xc = x0 + off + a / 2 + i * a;
      for (const e of [-1, 1]) {
        const xp = e > 0 ? xc + g / 2 : xc - g / 2 - 45;
        b.block({ name: 'Peg', section: '45x45', min: [xp, side > 0 ? 22.5 : -22.5 - 120, H - 45], max: [xp + 45, side > 0 ? 22.5 + 120 : -22.5, H], chamfer: { direction: [0, side, 0], size: 8 }, remark: 'front chamfered' });
        b.screw({ pair: true, pos: [xp + 22.5, -side * 22.5, H - 22.5], dir: [0, side, 0], through: 45, receive: 120, insertion: 60, type: 'structuralScrew5', label: 'top rail–peg (from the other side, + glue)' });
        b.glue(1);
      }
    }
  }

  // ---- tail laths with upstand: screwed together first, because the foot beam closes off the outer screws ----
  for (const side of sides) {
    const y0 = side * ys - 47.5;
    b.begin('Tail batten with upstand', 'upstand screwed on from below, before the batten goes on the foot beams');
    b.block({ name: 'Tail batten', section: '45x95', min: [-X, y0, zV], max: [X, y0 + 95, zV + 45] });
    const yr = side > 0 ? y0 + 95 - 28 : y0;
    b.block({ name: 'Upstand', section: '28x45', min: [-X, yr, zV + 45], max: [X, yr + 28, zV + 45 + 45] });
    const nR = Math.max(3, Math.round((2 * X) / 400));
    for (let i = 0; i < nR; i++) b.screw({ fromRear: true, pos: [-X + 50 + (i * (2 * X - 100)) / (nR - 1), yr + 14, zV + 90], dir: [0, 0, -1], through: 45, receive: 45, type: 'structuralScrew5', label: 'rim–tail batten (from below)' });
    b.end();
    for (const s of [1, -1]) b.screw({ pair: true, pos: [xs(s), side * ys, zV + 45], dir: [0, 0, -1], through: 45, receive: 145, insertion: 45, type: 'structuralScrew5', label: 'tail batten–foot beam' });
  }

  // ---- strength & stability ----
  b.bending({ name: 'Top rail (skis lean against it)', L: 2 * X - 140, t: 95, w: 45, n: 1, P: sides.length * n * 2 * 40 });
  b.bending({ name: 'Peg (pair of skis)', L: 120, t: 45, w: 45, n: 1, P: 80, kind: 'cantilever' });
  b.tilt({ name: 'skis on one side + 6 kg push against the top rail', P: 60, armLoad: H, armWeight: D / 2, advice: 'Longer foot beams or anchor the rack.' });

  b.size('front', [-X, 0, H + 28], [X, 0, H + 28], 'h', 'upper', 0);
  b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
  b.size('side', [0, -D / 2, 0], [0, D / 2, 0], 'h', 'lower', 0);
  b.infoLine('Places', `${n * sides.length} pair of skis (${sides.length === 2 ? 'both sides' : 'one side'}), slot ${g} mm`);
  b.infoLine('Outside dimension (L × D × H)', `${Math.round(2 * X + 60)} × ${Math.round(D)} × ${H + 28} mm`);
  b.step('Cut all parts (cut-list). Knee braces with 45° at both ends; chamfer the foot beams at the top of the end, chamfer the pegs at the front.');
  b.step('End frames: drill Ø16 in upright and foot beam, glue the dowel in and set the upright on it; screw the two knee braces on. Measure for square.');
  b.step('Set the top rail on the uprights (dowel + glue) and screw the knee braces on lengthwise.');
  b.step('Screw the pegs from the other side through the top rail (glue + 2 screws), the capping board from below.');
  b.step('Screw the upstands from below to the tail battens, then the tail battens from above to the foot beams. Poles can hang between the pegs too.');
}
