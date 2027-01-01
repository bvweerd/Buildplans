// Frame: four legs with bolted rails; the low long rails run on under the motor. Then the two end walls and the outside boards.
import { clearOfBolts, distribution } from '../../../blocks/basis.js';
import { bearings, controls, motor } from './drive.js';
import { BOARD, LEG, LOW, PLY, RAIL, RC, ROD, STUD, OPENING, YI } from './sizes.js';

const H = 95;

export function frame(k) {
  const { b, A, s, p } = k, xl = s.XI + PLY;
  b.begin('Frame', 'four legs with bolted rails; the low rails run on to carry the motor');
  for (const e of [-1, 1]) for (const d of [-1, 1]) A.block('Leg', '70x70', [e * xl, d * (YI - LEG), 0], [e * (xl + LEG), d * YI, s.top]);
  for (const d of [-1, 1]) {
    A.block('Long rail', '45x95', [-s.XF, d * YI, s.midRail], [s.XF, d * (YI + RAIL), s.midRail + H]);
    A.block('Low long rail', '45x95', [-s.XF, d * YI, LOW], [s.xm, d * (YI + RAIL), LOW + H], p.wheels ? { chamfer: { direction: [1, 0, -1], size: 40 } } : {});
    if (!p.wheels) A.block('Motor leg', '70x70', [s.xm - LEG, d * (YI - LEG), 0], [s.xm, d * YI, LOW + H]);
    for (const [x, z] of [[-s.legX, s.midRail], [s.legX, s.midRail], [-s.legX, LOW], [s.legX, LOW], ...(p.wheels ? [] : [[s.xm - LEG / 2, LOW]])]) for (const dz of [23, 72]) b.bolt({ pos: [x, d * (YI + RAIL), z + dz], dir: [0, -d, 0], clamp: RAIL + LEG, d: 8, label: 'long rail–leg' });
  }
  for (const e of [-1, 1]) {
    // the bearing rails take the drum and the pull of the belt: bolts through the legs
    A.block('Bearing rail', '45x145', [e * (s.XF - RAIL), -YI, s.za - 72.5], [e * s.XF, YI, s.za + 72.5], { remark: 'hole Ø28 in the middle; drill both rails together' });
    for (const d of [-1, 1]) for (const dz of [-40, 40]) b.bolt({ pos: [e * s.XF, d * (YI - 42), s.za + dz], dir: [-e, 0, 0], clamp: RAIL + LEG, d: 10, label: 'bearing rail–leg' });
    A.hole([e * s.XF, 0, s.za], [-e, 0, 0], { d: 28, L: RAIL, label: 'shaft hole Ø28' });
    // the left end stays open below: there the grain box slides out
    for (const [name, z] of e > 0 ? [['End rail', s.endRail], ['Low end rail', LOW]] : [['End rail', s.midRail]]) {
      A.block(name, '45x95', [e * (s.XF - RAIL), -YI, z], [e * s.XF, YI, z + H]);
      const up = z === s.endRail ? s.midRail - s.endRail : 0;            // clear of the bolts of the long rails
      for (const d of [-1, 1]) for (const dz of [36, 60]) A.screw([e * s.XF, d * s.legY + (dz > 40 ? 14 : -14), z + up + dz], [-e, 0, 0], { through: RAIL, receive: LEG, insertion: 50, type: 'structuralScrew5', label: 'end rail–leg' });
    }
  }
  bearings(k);
  b.end();
  b.begin('Motor base', 'three heavy boards over the low rails');
  for (const q of distribution(s.xm - 435, s.xm, 145, 0, 'equal')) {
    A.block('Motor base board', '45x145', [q.a0, -YI - RAIL, LOW + H], [q.a1, YI + RAIL, LOW + H + 45]);
    for (const d of [-1, 1]) for (const f of [0.25, 0.75]) A.screw([q.a0 + f * 145, d * (YI + RAIL / 2), LOW + H + 45], [0, 0, -1], { through: 45, receive: H, insertion: 45, type: 'structuralScrew5', label: 'motor base board–low rail' });
  }
  motor(k);
  b.end();
}

/** Two end walls of birch plywood (a row of holes this close would split solid boards), drilled as a pair: the bars of the concave and the shaft run through both. */
export function endWalls(k) {
  const { b, A, s } = k, z0 = s.zf - 54;
  for (const e of [-1, 1]) {
    b.begin('End wall', 'birch plywood; clamp both together and drill all holes in one go');
    b.sheet({ name: 'End wall', kind: 'birchPlywood', thickness: PLY, min: [e > 0 ? s.XI : -s.XI - PLY, -YI, z0], max: [e > 0 ? s.XI + PLY : -s.XI, YI, s.top], ...(k.p.drum === 'steel' ? {} : { remark: `${s.bars} holes Ø12, every ${s.crop.step}°, on a half circle of radius ${Math.round(RC)} mm round the shaft hole` }) });
    A.hole([e * (s.XI + PLY), 0, s.za], [-e, 0, 0], { d: 40, L: PLY, label: 'shaft hole Ø40' });
    if (k.p.drum !== 'steel') for (const a of s.angles) A.hole([e * (s.XI + PLY), RC * Math.cos(a), s.za + RC * Math.sin(a)], [-e, 0, 0], { d: 2 * ROD, L: PLY, label: 'bar Ø12' });
    b.end();
    for (const d of [-1, 1]) for (let i = 0; i < 6; i++) {
      const y = d * (s.legY + (i % 2 ? 12 : -12)), z = z0 + 60 + (i * (s.top - z0 - 130)) / 5;
      A.screw([e * s.XI, y, z + clearOfBolts(b, (q) => A.p(e * s.XI, y, z + q), A.d(e, 0, 0), 50)], [e, 0, 0], { through: PLY, receive: LEG, insertion: 32, type: 'woodScrew', label: 'end wall–leg (from inside)' });
    }
  }
}

/** Bars of the concave: round steel through both end walls, held by a push-on washer at each end. */
export function concave(k) {
  const { b, round, s } = k, L = 2 * (s.XI + PLY) + 12, kg = (0.888 * L) / 1000;
  for (const a of s.angles) round('Concave bar Ø12', [-L / 2, RC * Math.cos(a), s.za + RC * Math.sin(a)], 0, ROD, L, '#9ba3a9', { kg });
  b.article('roundBar12', Math.ceil((s.bars * L) / 1000), `the concave: ${s.bars} bars of ${Math.round(L)} mm`);
  b.article('pushLock12', 2 * s.bars, 'on both ends of every bar, outside the end walls');
}

/** Boards on the front and rear of the legs, with the opening for the crop (front) and for the straw (rear). */
export function walls(k) {
  const { b, A, s } = k, xl = s.XI + PLY + LEG, z0 = s.midRail + H;
  for (const d of [-1, 1]) {
    const o = d < 0 ? s.feed : s.straw, side = d < 0 ? -1 : 1, name = d < 0 ? 'Front board' : 'Rear board', edge = d < 0 ? o[1] : o[0];
    b.begin(d < 0 ? 'Front wall' : 'Rear wall', 'boards with tongue and groove, screwed to the legs');
    A.block('Shoulder rail', '45x70', [-s.XI, d * (YI - 70), s.za - 45], [s.XI, d * YI, s.za], { remark: 'its top is the upper edge of the concave' });
    A.block('Trimmer', '45x45', [edge, d * (YI - STUD), s.za], [edge - side * STUD, d * YI, s.top]);
    const xh = side > 0 ? s.XI : -s.XI;
    A.block('Opening header', '45x45', [xh, d * (YI - STUD), s.za + OPENING], [edge, d * YI, s.top]);
    A.screw([edge - side * STUD, d * (YI - 20), s.za + OPENING + 25], [side, 0, 0], { through: STUD, receive: 190, insertion: 55, type: 'structuralScrew5', label: 'trimmer–opening header' });
    const board = (x0, x1, za, zb, size, into) => {
      const w = zb - za, W = Number(size.split('x')[1]);
      A.block(name, size, [x0, d * YI, za], [x1, d * (YI + BOARD), zb], { rip: w < W - 0.01 ? w : undefined, ripCuts: w < W - 0.01 ? 1 : 0 });
      for (const [x, z] of into) A.screw([x, d * (YI + BOARD), z], [0, -d, 0], { through: BOARD, receive: 45, insertion: 30, type: 'woodScrew', label: 'wall board' });
    };
    const twice = (x, q) => [0.22, 0.78].map((f) => [x + (f > 0.5 ? 8 : -8), q.a0 + f * (q.a1 - q.a0)]);
    const rows = distribution(z0, s.za, 120, 0, 'equal');
    for (const [i, q] of rows.entries()) {
      const rail = i === rows.length - 1 ? Array.from({ length: 4 }, (_, j) => [-s.XI + 60 + (j * (2 * s.XI - 120)) / 3, s.za - 22]) : [];
      board(-xl, xl, q.a0, q.a1, '20x120', [...twice(-s.legX, q), ...twice(s.legX, q), ...rail]);
    }
    for (const q of distribution(s.za, s.top, 95, 0, 'equal')) board(Math.min(edge, -side * xl), Math.max(edge, -side * xl), q.a0, q.a1, '20x95', [...twice(-side * s.legX, q), ...twice(edge - side * STUD / 2, q)]);
    // beside and above the opening
    const [xa, xb] = [side * s.XI, side * xl].sort((m, n) => m - n), w = xb - xa;
    A.block('Opening jamb', '20x95', [xa, d * YI, s.za], [xb, d * (YI + BOARD), s.za + OPENING], { rip: w, ripCuts: 1 });
    for (const z of [30, 75, 125, 175]) A.screw([side * s.legX + (z % 50 ? -12 : 12), d * (YI + BOARD), s.za + z], [0, -d, 0], { through: BOARD, receive: LEG, insertion: 30, type: 'woodScrew', label: 'jamb–leg' });
    const [ha, hb] = [edge, side * xl].sort((m, n) => m - n), zh = (s.za + OPENING + s.top) / 2;
    board(ha, hb, s.za + OPENING, s.top, '20x95', [[side * s.legX - 14, zh], [side * s.legX + 14, zh], [edge + side * 40, zh], [edge + side * 115, zh], [side * (s.XI - 25), zh]]);
    if (d < 0) controls(k);
    b.end();
  }
}
