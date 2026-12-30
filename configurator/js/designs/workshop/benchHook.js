// Bench hook and shooting board: two small helpers for the hand saw and the plane, glued and screwed from below.
import { finishParameter, number } from '../../blocks/parameters.js';

const T = 21, H0 = 45;                                     // boards; the hook hangs this far down (example height of the bench)

export default {
  id: 'benchHook', name: 'Bench hook and shooting board', sv: 'Sågstöd och stötlåda', category: 'Workshop', outside: false,
  description: 'Bench hook to saw small pieces square and steady by hand, and a shooting board to plane their ends exactly square. A good first project from a few boards.',
  parameters: [
    { id: 'what', label: 'What to make', group: 'Layout', type: 'choice', defaultValue: 'both', options: [{ value: 'both', label: 'Both' }, { value: 'hook', label: 'Bench hook only' }, { value: 'shooting', label: 'Shooting board only' }] },
    number('hookLength', 'Depth of the bench hook', 200, 350, 260, { isVisible: (p) => p.what !== 'shooting' }),
    number('shootLength', 'Length of the shooting board', 350, 700, 500, { isVisible: (p) => p.what !== 'hook' }),
    { id: 'hand', label: 'You saw and plane with your', group: 'Layout', type: 'choice', defaultValue: 'right', options: [{ value: 'right', label: 'Right hand' }, { value: 'left', label: 'Left hand' }] },
    finishParameter('furnitureOil'),
  ],
  groups: () => ['planed', 'structural'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const both = p.what === 'both', s = p.hand === 'left' ? -1 : 1;
    if (p.what !== 'shooting') hook(b, { x: both ? -200 : 0, L: p.hookLength, s });
    if (p.what !== 'hook') shooting(b, { x: both ? 160 : 0, L: p.shootLength, s });
    b.message('info', 'Set the stops with a good square and check with a test cut before the glue dries: every piece you make on it copies the fault.');
    if (p.what !== 'hook') b.message('info', 'The plane lies on its side on the lower bed and runs along the edge of the upper one. Let the work stick out no more than a shaving beyond the stop, and take thin cuts with a sharp iron.');
    if (p.what !== 'shooting') b.step('Glue the two base boards of the bench hook side by side, sand flat and saw them square.');
    if (p.what !== 'shooting') b.step('Glue the hook under the front edge and the stop on top at the rear, exactly square, and screw both from the side that does not show.');
    if (p.what !== 'hook') b.step('Glue the lower bed of the shooting board, then the upper bed on it: its edge is the guide for the plane, so it has to be dead straight.');
    if (p.what !== 'hook') b.step('Clamp the stop at exactly 90° to that edge, screw it from below and test it with a square and a plane.');
    b.step('Break all edges, except the one the plane runs along. Oil it, and wax the track of the plane.');
  },
};

/** Base boards glued side by side between x0 and x1. */
function bed(b, { name, x0, x1, y0, y1, z, size = '21x118' }) {
  const w = Number(size.split('x')[1]), n = Math.round((x1 - x0) / w);
  for (let i = 0; i < n; i++) b.block({ name, section: size, min: [x0 + i * w, y0, z], max: [x0 + (i + 1) * w, y1, z + T], glued: true, visible: 'upper' });
  if (n > 1) b.glue(n - 1);
  return Array.from({ length: n }, (_, i) => x0 + (i + 0.5) * w);
}

function hook(b, { x, L, s }) {
  b.newUnit();
  b.begin('Bench hook', 'base of two glued boards, a hook under the front and a stop on top');
  const x0 = x - 118, x1 = x + 118, y0 = -L / 2, y1 = L / 2, mids = bed(b, { name: 'Hook base', x0, x1, y0, y1, z: H0 });
  b.block({ name: 'Hook', section: '45x45', groups: ['structural'], min: [x0, y0, 0], max: [x1, y0 + 45, H0], glued: true, remark: 'hangs over the edge of the bench' });
  // the stop leaves room for the saw on the side of the sawing hand
  const a = s > 0 ? x0 : x0 + 30, c = s > 0 ? x1 - 30 : x1;
  b.block({ name: 'Hook stop', section: '45x45', groups: ['structural'], min: [a, y1 - 45, H0 + T], max: [c, y1, H0 + T + 45], glued: true, remark: 'exactly square; 30 mm shorter where the saw comes down' });
  for (const m of mids) for (const d of [-32, 32]) {
    b.screw({ pos: [m + d, y0 + 22, 0], dir: [0, 0, 1], through: 45, receive: T, insertion: 14, type: 'woodScrew', label: 'hook–base (from below, + glue)' });
    if (m + d > a + 14 && m + d < c - 14) b.screw({ pos: [m + d, y1 - 22, H0], dir: [0, 0, 1], through: T, receive: 45, insertion: 34, type: 'woodScrew', label: 'base–stop (from below, + glue)' });
  }
  b.glue(2);
  b.end();
  b.size('upper', [x0, y0, H0 + T], [x1, y0, H0 + T], 'h', 'lower', 0);
  b.size('upper', [x0, y0, H0 + T], [x0, y1, H0 + T], 'v', 'left', 0);
  b.infoLine('Bench hook', `${x1 - x0} × ${L} mm`);
}

function shooting(b, { x, L, s }) {
  b.newUnit();
  b.begin('Shooting board', 'lower bed for the plane, upper bed for the work, and a stop at exactly 90°');
  const w = 3 * 95, x0 = x - w / 2, x1 = x + w / 2, y0 = -L / 2, y1 = L / 2, o = { y0, y1, size: '21x95' };
  bed(b, { name: 'Lower bed', x0, x1, z: H0, ...o });
  const u0 = s > 0 ? x0 : x0 + 95, u1 = u0 + 190, mids = bed(b, { name: 'Upper bed', x0: u0, x1: u1, z: H0 + T, ...o });
  for (const m of mids) b.glueSeamLine([m, y0 + 40, H0 + T], [m, y1 - 40, H0 + T]);
  b.block({ name: 'Hook', section: '45x45', groups: ['structural'], min: [x0, y0, 0], max: [x1, y0 + 45, H0], glued: true, remark: 'hangs over the edge of the bench' });
  b.block({ name: 'Stop of the shooting board', section: '45x45', groups: ['structural'], min: [u0, y1 - 75, H0 + 2 * T], max: [u1, y1 - 30, H0 + 2 * T + 45], glued: true, remark: 'exactly 90° to the edge of the upper bed' });
  for (const m of [x0 + 47.5, x0 + 142.5, x0 + 237.5]) for (const d of [-25, 25]) b.screw({ pos: [m + d, y0 + 22, 0], dir: [0, 0, 1], through: 45, receive: T, insertion: 14, type: 'woodScrew', label: 'hook–base (from below, + glue)' });
  for (const m of mids) for (const d of [-25, 25]) {
    b.screw({ pos: [m + d, y1 - 52, H0], dir: [0, 0, 1], through: 2 * T, receive: 45, insertion: 28, type: 'woodScrew', label: 'beds–stop (from below, + glue)' });
    for (const v of [y0 + 90, 0]) b.screw({ pos: [m + d, v, H0], dir: [0, 0, 1], through: T, receive: T, insertion: 13, type: 'woodScrew', label: 'lower bed–upper bed (from below, + glue)' });
  }
  b.glue(4);
  b.end();
  b.size('upper', [x0, y1, H0 + T], [x1, y1, H0 + T], 'h', 'upper', 0);
  b.size('upper', [x1, y0, H0 + T], [x1, y1, H0 + T], 'v', 'right', 0);
  b.infoLine('Shooting board', `${w} × ${L} mm, track for the plane 95 mm`);
}
