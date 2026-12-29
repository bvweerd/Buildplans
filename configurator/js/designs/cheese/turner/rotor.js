// The rotor: two end frames joined by four long rails. Every cheese lies between two loose planks; half a turn later it lies
// on the other one. Because the rotor swings back the way it came, the cheeses always lean on the rear battens, and the front
// stays open for loading.
import { axes, distribution } from '../../../blocks/basis.js';
import { roundShape } from '../../../blocks/roundShape.js';
import { CHEESE, PLANK_REMARK, STEEL } from '../shared.js';
import { R45, RUN, TB } from './sizes.js';

export function rotor(k) {
  const { b, s } = k, A = axes(b, { o: [0, 0, s.Za] });
  b.newUnit();
  b.begin('Rotor', 'two end frames, four long rails and the rear battens; turns on two stub shafts');
  for (const e of [-1, 1]) endFrame(b, s, A, e);
  longRails(s, A);
  battens(s, A);
  b.end();
  planks(b, s, A);
}

function endFrame(b, s, A, e) {
  const xi = (e * s.Lr) / 2, X = (d) => xi + e * d;
  b.begin(e < 0 ? 'Rotor end frame' : 'Rotor end frame (drive side)', 'two uprights, runners in pairs for the planks and the hub rail on the outside');
  const uprights = [s.ys, s.yr - R45];
  for (const y of uprights) A.block('Rotor upright', '45x45', [X(0), y, -s.Zr], [X(R45), y + R45, s.Zr]);
  const runner = (z) => {
    A.block('Plank runner', '21x33', [X(0), s.ys, z], [X(-RUN.t), s.yb, z + RUN.h], { groups: ['planed'], remark: 'the plank slides between two of them with 1 mm play' });
    for (const y of [s.ys + R45 / 2, s.yb - 12]) for (const d of [-1, 1]) A.screw([X(-RUN.t), y + d * 6, z + RUN.h / 2 + d * 8], [e, 0, 0], { through: RUN.t, receive: R45, insertion: 27, type: 'woodScrew', label: 'plank runner–upright' });
  };
  for (const z of s.zs) { runner(z - RUN.h); runner(z + TB); }
  A.block('Hub rail', '45x145', [X(R45), s.ys - R45, -72.5], [X(2 * R45), s.yr + R45, 72.5], { remark: 'the hub sits exactly on the axle: mark it from both diagonals' });
  for (const y of uprights) for (const [dy, z] of [[-4, -45], [4, 45]]) b.bolt({ pos: A.p(X(2 * R45), y + R45 / 2 + dy, z), dir: [-e, 0, 0], clamp: 2 * R45, d: 8, label: 'hub rail–upright' });
  b.hardware({ id: 'shaftHub25', pos: A.p(X(2 * R45), 0, 0), n: [e, 0, 0], as: [0, 0, 1], size: [90, 90, 8], label: 'flange hub', explanation: 'takes the stub shaft; key and set screw' });
  roundShape(b, 'Hub', A.p(e > 0 ? X(2 * R45) + 8 : X(2 * R45) - 40, 0, 0), 0, 25, 32, STEEL);
  // the stop on the drive side: it swings through the lower half and meets a stop block at both ends of the half turn
  if (e > 0) {
    A.block('Stop pin', '45x45', [X(2 * R45), s.yr, -22.5], [X(2 * R45 + R45), s.yr + R45, 22.5], { remark: 'hardwood is better; rubber on the top and bottom' });
    for (const d of [-1, 1]) A.screw([X(R45), s.yr + 22.5 + d * 9, d * 9], [e, 0, 0], { through: R45, receive: R45, insertion: 35, type: 'structuralScrew5', label: 'hub rail–stop pin (from behind, + glue)' });
    b.glue(1);
  }
  b.end();
}

function longRails(s, A) {
  const X = s.Lr / 2 + R45;
  for (const [y, side] of [[s.ys - R45, -1], [s.yr, 1]]) for (const z of [-s.Zr, s.Zr - R45]) {
    A.block('Rotor long rail', '45x45', [-X, y, z], [X, y + R45, z + R45]);
    for (const e of [-1, 1]) for (const d of [-1, 1]) A.screw([e * (X - R45 / 2) + d * 9, side < 0 ? y : y + R45, z + R45 / 2 + d * 9], [0, -side, 0], { through: R45, receive: R45, insertion: 35, type: 'structuralScrew5', label: 'long rail–upright (+ glue)' });
    A.b.glue(2);
  }
}

/** Upright battens behind the cheeses: each cheese rests on the edges of two of them. */
function battens(s, A) {
  const batten = (u0, u1) => {
    const w = Math.min(43, u1 - u0);
    A.block('Rear batten', '21x43', [u0, s.yb, -s.Zr], [u0 + w, s.yr, s.Zr], { rip: w < 42.9 ? w : undefined, ripCuts: w < 42.9 ? 1 : 0, groups: ['planed'], remark: 'round over the edges by 10 mm: the cheese leans on them' });
    for (const z of [-s.Zr + R45 / 2, s.Zr - R45 / 2]) for (const d of [-1, 1]) A.screw([u0 + w / 2 + (w > 25 ? d * 8 : 0), s.yr + R45, z + d * 8], [0, -1, 0], { through: R45, receive: TB, insertion: 15, type: 'woodScrew', label: 'long rail–rear batten (from behind)' });
  };
  const half = s.open / 2;
  s.xs.forEach((x, i) => {
    // to the left of the first cheese and to the right of the last one half a gap; between two cheeses one or two battens
    if (i === 0) { const u1 = x - half, w = Math.min(43, u1 + s.Lr / 2); batten(u1 - w, u1); }
    const u0 = x + half, last = i === s.per - 1, free = last ? s.Lr / 2 - u0 : s.cell - s.open;
    if (last) batten(u0, u0 + Math.min(43, free));
    else if (free > 95) { batten(u0, u0 + 43); batten(u0 + free - 43, u0 + free); }
    else if (free <= 43) batten(u0, u0 + free);
    else wide(s, A, u0, u0 + free);
  });
}

/** One wide batten between two cheeses. */
function wide(s, A, u0, u1) {
  const w = u1 - u0, size = w <= 69 ? '21x69' : '21x95', full = w <= 69 ? 69 : 95;
  A.block('Rear batten (wide)', size, [u0, s.yb, -s.Zr], [u1, s.yr, s.Zr], { rip: w < full - 0.1 ? w : undefined, ripCuts: w < full - 0.1 ? 1 : 0, groups: ['planed'], remark: 'round over the edges by 10 mm: the cheese leans on them' });
  for (const z of [-s.Zr + R45 / 2, s.Zr - R45 / 2]) for (const f of [0.28, 0.72]) A.screw([u0 + f * w, s.yr + R45, z], [0, -1, 0], { through: R45, receive: TB, insertion: 15, type: 'woodScrew', label: 'long rail–rear batten (from behind)' });
}

function planks(b, s, A) {
  for (const z of s.zs) for (const q of distribution(s.ys, s.yb, 118, 5, 'equal')) {
    A.block('Cheese plank', '21x118', [-s.Lr / 2 + 2, q.a0, z], [s.Lr / 2 - 2, q.a1, z + TB], { rip: q.rip, ripCuts: q.rip ? 1 : 0, loose: true, groups: ['planed'], remark: PLANK_REMARK });
  }
  for (const z of s.zs.slice(0, -1)) for (const x of s.xs) roundShape(b, 'Cheese', A.p(x, 0, z + TB), 2, s.r, s.h, CHEESE);
}
