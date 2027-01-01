// Garden kneeler that turns into a seat: a board between two end frames. One way up you kneel close to the ground and push
// yourself up on the handles, the other way up it is a low stool.
import { axes, distribution } from '../blocks/basis.js';
import { dowelJoint } from '../blocks/dowel.js';
import { finishParameter, number } from '../blocks/parameters.js';

const S = 45, LOW = 130;                                     // legs 45 × 45; top of the kneeling board above the ground

export default {
  id: 'gardenKneeler', name: 'Garden kneeler and seat', sv: 'Knäpall och trädgårdspall', category: 'Kitchen garden', outside: true,
  description: 'Light bench for weeding: kneel on the padded board and push yourself up on the handles, or turn it over and sit on it.',
  parameters: [
    number('width', 'Width', 480, 650, 560, { hint: 'room for your knees between the handles: the width less 90 mm' }),
    number('depth', 'Depth', 240, 320, 280),
    number('seat', 'Seat height', 360, 450, 400, { hint: 'the other way up; the handles are then 130 mm less above the kneeling board' }),
    finishParameter('woodOil'),
  ],
  groups: () => ['structural', 'planed', 'dowelRod'],
  fixMat: () => 'stainless_a2',
  build(p, b) {
    const A = axes(b), X = p.width / 2, Y = p.depth / 2, T = 34, H = p.seat + LOW - T, zB = LOW - T, xi = X - S, R = 45;
    const ends = (xm, d, z, dz) => dowelJoint(b, { at: [-11, 11].map((q) => [xm, d * (Y - S / 2) + q, z]), dir: [0, 0, dz], d: 10, L: 60, into: 28, seam: [[xm, d * (Y - 4), z], [xm, d * (Y - S + 4), z]], label: 'leg–foot and handle' });
    for (const s of [-1, 1]) {
      b.begin('End frame', 'two legs, a handle on top and a rail under the board, all dowelled');
      const x0 = s > 0 ? xi : -X, xm = s * (X - S / 2);
      for (const d of [-1, 1]) A.block('Leg', '45x45', [x0, d * Y, S], [x0 + S, d * (Y - S), H - S], { remark: 'round over all edges' });
      A.block('Board rail', '45x45', [x0, -Y + S, zB - R], [x0 + S, Y - S, zB], { remark: 'carries the boards' });
      for (const d of [-1, 1]) dowelJoint(b, { at: [-11, 11].map((q) => [xm, d * (Y - S), zB - R / 2 + q]), dir: [0, d, 0], d: 10, L: 60, into: 28, seam: [[xm, d * (Y - S), zB - R + 4], [xm, d * (Y - S), zB - 4]], label: 'board rail–leg' });
      // handle last: its dowels point up, those of the board rail sideways
      A.block('Handle', '45x45', [x0, -Y, H - S], [x0 + S, Y, H], { remark: 'round over all edges well (r 10): your hands push on it' });
      for (const d of [-1, 1]) ends(xm, d, H - S, 1);
      b.end();
    }
    b.begin('Board', 'side rails between the end frames, boards on the rails, screwed from below; the underside stays smooth, because that is the seat the other way up');
    // stretcher: keeps the end frames upright when you lean on one handle
    for (const d of [-1, 1]) {
      A.block('Side rail', '21x43', [-xi, d * (Y - 12), zB - 43], [xi, d * (Y - 33), zB], { remark: 'upright, flush with the underside of the boards' });
      for (const s of [-1, 1]) dowelJoint(b, { at: [-11, 11].map((q) => [s * xi, d * (Y - 22.5), zB - 21.5 + q]), dir: [s, 0, 0], d: 8, L: 50, into: 20, seam: [[s * xi, d * (Y - 22.5), zB - 40], [s * xi, d * (Y - 22.5), zB - 3]], label: 'side rail–leg' });
    }
    const rows = distribution(-Y + S + 2, Y - S - 2, 70, 4, 'equal');
    for (const q of rows) {
      A.block('Seat board', '34x70', [-X, q.a0, zB], [X, q.a1, zB + T], { rip: q.rip, ripCuts: q.rip ? 1 : 0, visible: 'upper', remark: 'round over the edges' });
      const at = q.a1 - q.a0 > 60 ? [q.a0 + 15, q.a1 - 15] : [(q.a0 + q.a1) / 2];
      for (const s of [-1, 1]) for (const y of at) for (const dx of at.length > 1 ? [0] : [-10, 10]) A.screw([s * (X - S / 2) + dx, y, zB - R], [0, 0, 1], { through: R, receive: T, insertion: 25, type: 'structuralScrew5', label: 'board rail–seat board (from below)' });
    }
    b.end();
    // the feet last: they lie 6 mm under the board rails, over the screws of the boards
    b.begin('Feet', 'dowelled on the ends of the legs, after the boards are screwed on');
    for (const s of [-1, 1]) {
      A.block('Foot', '45x45', [s > 0 ? xi : -X, -Y, 0], [s > 0 ? X : -xi, Y, S], { remark: 'round over the edges' });
      for (const d of [-1, 1]) ends(s * (X - S / 2), d, S, -1);
    }
    b.end();
    // somebody who sits covers at least 140 mm of the depth
    b.bending({ name: 'Seat boards (adult of 100 kg)', L: 2 * xi, t: T, w: rows[0].a1 - rows[0].a0, n: Math.min(rows.length, Math.round(140 / (rows[0].a1 - rows[0].a0 + 4))), P: 1000 });
    b.tilt({ name: 'leaning on one handle to get up, 60 kg', P: 600, armLoad: 0.1, armWeight: X - S / 2, advice: 'Make it wider.' });
    b.infoLine('Outside dimension (W × D × H)', `${p.width} × ${p.depth} × ${H} mm`);
    b.infoLine('Kneeling', `board ${LOW} mm above the ground, handles ${H - LOW} mm above it`);
    b.infoLine('Sitting (turned over)', `${H - zB} mm high`);
    b.message('info', 'Lay a kneeling mat of closed foam on the board, or a folded sack. Nothing is glued on, so both sides stay usable.');
    b.message('info', 'Stand it on firm ground and push down on both handles together, not on one.');
    b.size('front', [-X, 0, H], [X, 0, H], 'h', 'upper', 0);
    b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 1);
    b.size('front', [-X, 0, 0], [-X, 0, LOW], 'v', 'left', 0);
    b.size('front', [-X, 0, LOW], [-X, 0, H], 'v', 'left', 0);
    b.size('side', [0, -Y, H], [0, Y, H], 'h', 'upper', 0);
    b.step('Cut the parts and round over every edge. Mark the dowel holes of both end frames together, so they come out the same.');
    b.step('Glue each end frame with a waterproof wood glue (D3 or D4): first the board rail between the two legs, then the handle on top. Clamp and check that it is square; the foot comes last.');
    b.step('Glue the two side rails between the end frames and clamp until dry.');
    b.step('Screw the boards on from below through the rails: as a seat you hang on these screws.');
    b.step('Turn it over and glue the feet on the ends of the legs: they cover the screws of the boards.');
    b.step('Oil it twice, the end grain and the feet three times. Store it dry in winter.');
  },
};
