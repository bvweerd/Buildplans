// Harvest crate of planed pine: slatted walls and bottom, corner posts inside, hand holes in the ends. Two battens under the
// bottom drop into the crate below (stacking) and run between the runners of a rack (produce rack).
// Axes A: u = length, v = width, z = 0 is the underside of the bottom slats; the battens hang 15 mm below it.
import { parseSize } from '../core/catalogue.js';
import { evenLaths } from './postBox.js';

/** Weight of a litre of potatoes, carrots or apples in a crate (kg), on the safe side. */
export const BULK = 0.65;
/** What the battens under the bottom stick out, and the gap between the wall boards. */
export const BATTEN = 15, WALL_GAP = 10;
/** One person lifts at most this (kg): above 25 kg the model of the Swedish Work Environment Authority calls lifting unsuitable in most cases. */
export const LIFT_MAX = 25;
const T = 15, TE = 21, PU = 33, PV = 21;                  // sides, ends, corner post along u and v

/** Sizes of a crate L × W with `rows` wall boards: height (rim above the underside of the bottom), litres, weight full. */
export function crateSize({ L, W, rows, board }) {
  const { w } = parseSize(board), H = T + rows * w + (rows - 1) * WALL_GAP;
  const litres = ((L - 2 * TE) * (W - 2 * T) * (H - T)) / 1e6;
  return { w, H, litres, content: litres * BULK };
}

export function crate(A, { L, W, rows, board }) {
  const { b } = A, { w, H } = crateSize({ L, W, rows, board }), ends = board.replace('15x', '21x'), X = L / 2, Y = W / 2;
  b.begin('Harvest crate', 'slatted walls screwed from inside through the corner posts, glued');
  for (const su of [-1, 1]) for (const sv of [-1, 1]) A.block('Corner post', '21x33', [su * (X - TE), sv * (Y - T), T], [su * (X - TE - PU), sv * (Y - T - PV), H], { groups: ['planed'] });
  for (let i = 0; i < rows; i++) {
    const z = T + i * (w + WALL_GAP), zc = z + w / 2;
    for (const s of [-1, 1]) {
      A.block(i === rows - 1 ? 'End board (with hand hole)' : 'End board', ends, [s * X, -Y + T, z], [s * (X - TE), Y - T, z + w], { visible: 'front', remark: 'round over the edges' });
      A.block('Side board', board, [-X, s * Y, z], [X, s * (Y - T), z + w], { visible: 'front', remark: 'round over the edges' });
      for (const r of [-1, 1]) {
        for (const f of [-0.32, 0.32]) A.screw([r * (X - TE - PU / 2), s * (Y - T - PV), zc + f * w], [0, s, 0], { through: PV, receive: T, insertion: 9, type: 'woodScrew', label: 'corner post–side board (from inside, + glue)' });
        for (const f of [-0.13, 0.13]) A.screw([s * (X - TE - PU), r * (Y - T - PV / 2), zc + f * w], [s, 0, 0], { through: PU, receive: TE, insertion: 12, type: 'woodScrew', label: 'corner post–end board (from inside, + glue)' });
      }
      b.glue(2);
    }
  }
  // hand holes in the middle of the highest end boards
  const zh = H - Math.min(w / 2, 40);
  for (const s of [-1, 1]) A.hole([s * X, -35, zh], [-s, 0, 0], { d: 30, L: TE, to: A.p(s * X, 35, zh), outsideSize: true, label: 'hand hole (2 × Ø30, saw out between)' });
  // bottom slats, screwed from below into the end boards
  const { u: vs } = evenLaths(-Y, Y, 69, 12), yb = Y - T - PV - 4;
  for (const v of vs) {
    A.block('Bottom slat', '15x69', [-X, v, 0], [X, v + 69, T], { visible: 'upper' });
    for (const s of [-1, 1]) A.screw([s * (X - TE / 2), Math.min(Math.max(v + 34.5, -Y + T + 12), Y - T - 12), 0], [0, 0, 1], { through: T, receive: w, insertion: 25, type: 'woodScrew', label: 'bottom slat–end board (from below, + glue)' });
  }
  for (const s of [-1, 1]) {
    A.block('Stacking batten', '15x27', [s * (X - TE - 3), -yb, -BATTEN], [s * (X - TE - 30), yb, 0], { remark: 'drops into the crate below' });
    for (const v of vs) A.screw([s * (X - TE - 16.5), Math.min(Math.max(v + 34.5, -yb + 10), yb - 10), -BATTEN], [0, 0, 1], { through: BATTEN, receive: T, insertion: 9, type: 'woodScrew', label: 'stacking batten–bottom slat (from below, + glue)' });
  }
  b.end();
  return { n: vs.length };
}

/** Strength of the bottom and of the timber above the hand hole when the crate is full. */
export function crateStrength(b, o, n) {
  const { w, content } = crateSize(o), N = content * 9.81;
  b.bending({ name: 'Bottom slats of a full crate', L: o.L - 42, t: T, w: 69, n, P: 0.625 * N, duration: 'long' });
  b.bending({ name: 'Timber above the hand hole (lifting)', L: 100, t: w - Math.min(w / 2, 40) - 15 > 0 ? Math.min(w / 2, 40) - 15 : 15, w: TE, n: 1, P: 0.75 * N });
}

/** Settings of the crate, shared with the rack it fits. */
export const crateParameters = () => [
  { id: 'crateRows', label: 'Wall boards above each other', group: 'Crates', type: 'number', min: 1, max: 3, step: 1, defaultValue: 2, hint: '1 for apples in one layer, 2 for potatoes and roots' },
  { id: 'crateBoard', label: 'Wall boards', group: 'Material', type: 'choice', defaultValue: '15x69', options: [{ value: '15x69', label: '15 × 69 mm' }, { value: '15x95', label: '15 × 95 mm' }] },
];

/** Info lines and a word on lifting. */
export function crateInfo(b, o) {
  const { H, litres, content } = crateSize(o), own = 0.4 + (((o.L + o.W) * 2 * (H - T) * 17 + o.L * o.W * T) * 480) / 1e9, full = own + content;
  b.infoLine('Crate, outside', `${o.L} × ${o.W} × ${Math.round(H)} mm, ± ${Math.round(litres)} litres`);
  b.infoLine('Crate full of potatoes', `± ${Math.round(full)} kg`);
  if (full > LIFT_MAX) b.message('warning', `A crate full of potatoes weighs ± ${Math.round(full)} kg: too heavy for one person (at most ${LIFT_MAX} kg). Fill it no more than ${Math.floor((((LIFT_MAX - own) / content) * (H - T)) / 10) * 10} mm deep or carry it with two people.`);
}
