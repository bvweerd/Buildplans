// Winnower: grain falls from a hopper through a stream of air in a channel; the grain drops into the box below, the chaff flies out.
import { parseSize } from '../../core/catalogue.js';
import { axes, distribution } from '../../blocks/basis.js';
import { boardBox, boxBoards } from '../../blocks/boardBox.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { boxShape, roundShape } from '../../blocks/roundShape.js';

const W = 420, SLOT = 25, HOP = 236;               // boards; width of the channel (a table fan of 300–400 mm blows into it); slot; hopper

export default {
  id: 'winnower', name: 'Winnower with fan', sv: 'Sädesvanna med fläkt', category: 'Kitchen garden', outside: false,
  description: 'Cleans threshed grain, beans and seeds: a household fan blows through the channel, the heavy grain falls straight down into the box and the chaff and dust fly out at the open end.',
  parameters: [
    number('length', 'Channel length', 1000, 1500, 1200), number('height', 'Height of the channel above the floor', 400, 600, 450, { hint: 'the grain box has to fit under it' }),
    boxBoards(), finishParameter('none'),
  ],
  groups: () => ['planed', 'panel', 'structural'],
  fixMat: () => 'hotDipGalvanised',     // works in a damp barn or in moist air
  build(p, b) {
    const size = p.board, { t: T, w } = parseSize(size), X = p.length / 2, Y = W / 2 + T, A = axes(b), H = 354, z0 = p.height, uh = -X + 330;   // uh: middle of the slot
    b.begin('Channel', 'two long sides on four legs, open at both ends; the fan blows in on the left');
    const B = boardBox(A, { X, Y, z0, H, bottom: false, legs: z0, size, ends: [false, false], name: 'Channel', extra: { visible: undefined } });
    // cross rails hold the sides apart: low between the legs and high under the cover
    for (const e of [-1, 1]) {
      const u = e * (B.xi - 22.5), a = u - 22.5;
      A.block('Leg cross rail', '45x70', [a, -B.yi + 45, 120], [a + 45, B.yi - 45, 190]);
      for (const d of [-1, 1]) for (const dz of [18, 52]) A.screw([u, d * B.yi, 120 + dz], [0, -d, 0], { through: 45, receive: 2 * B.yi - 90, insertion: 55, type: 'structuralScrew5', label: 'leg–cross rail' });
      A.block('Leg side rail', '45x70', [-B.xi + 45, e * B.yi, 120], [B.xi - 45, e * (B.yi - 45), 190]);
      for (const d of [-1, 1]) for (const dz of [18, 52]) A.screw([d * B.xi, e * (B.yi - 22.5) + (dz > 30 ? 8 : -8), 120 + dz], [-d, 0, 0], { through: 45, receive: 2 * B.xi - 90, insertion: 55, type: 'structuralScrew5', label: 'leg–side rail' });
    }
    // floor of the channel on the fan side: the air stays in, the grain falls behind it
    const uf = uh - 60;
    for (const q of distribution(-X + T + 46, uf, w, 0, 'equal')) floorBoard(A, q, Y, z0, size, T);
    // threshold: grain that is thrown on by the air stops here, chaff goes over it
    const us = uh + 330;
    A.block('Threshold board', size, [us, -B.yi, z0], [us + T, B.yi, z0 + w], { remark: 'heavy grain stops before it, chaff flies over it' });
    for (const d of [-1, 1]) for (const dz of [30, 88]) A.screw([us + T / 2, d * Y, z0 + dz], [0, -d, 0], { through: T, receive: 200, insertion: 35, type: 'woodScrew', label: 'channel side–threshold' });
    b.end();
    cover(b, A, { X, Y, B, uh, size });
    fan(b, { X, z0 });
    boxShape(b, 'Tub for the grain', [uf + 10, -B.yi + 50, 195], [us + 40, B.yi - 50, Math.min(z0 - 20, 380)], '#5b7f95');
    b.article('mortarTub', 1, 'under the slot: catches the grain');
    b.article('boxFan', 1, 'at the closed-floor end of the channel; with three speeds');
    b.tilt({ name: 'a push against the hopper', P: 40, armLoad: B.top + 100, armWeight: Y - T, extraKg: 5 });
    b.infoLine('Outside dimension (W × D × H)', `${p.length} × ${2 * Y} × ${Math.round(B.top + T + HOP)} mm`);
    b.message('info', 'Start with the fan on its lowest speed and pour slowly. Grain among the chaff: less air. Chaff among the grain: more air, or send it through again; two or three rounds are normal.');
    b.message('info', 'Work outside with the wind in your back and wear a dust mask. Keep the fan dry and its cable out of the way; use an outlet with a residual-current device.');
    b.message('info', 'Clean the channel between two kinds of seed, or you sow a mixture next year.');
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, z0], 'v', 'left', 0);
    b.size('front', [X, 0, 0], [X, 0, B.top + T + HOP], 'v', 'right', 0);
    b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
    b.step('Screw the side boards on two legs each, flat on the table, from the inside.');
    b.step('Join the two sides with the cross rails, the floor boards at the fan end and the threshold board.');
    b.step('Screw the cover boards on with a slot of 25 mm and set the hopper over it. A loose lath over the slot doses the grain.');
    b.step('Stand the fan before the end with the floor and close the gaps beside it with cardboard. Try it with a handful of grain.');
  },
};

const floorBoard = (A, q, Y, z0, size, T) => {
  A.block('Channel floor board', size, [q.a0, -Y, z0 - T], [q.a1, Y, z0], { rip: q.rip, ripCuts: q.rip ? 1 : 0 });
  for (const d of [-1, 1]) for (const f of [0.2, 0.8]) A.screw([q.a0 + f * (q.a1 - q.a0), d * (Y - T / 2), z0 - T], [0, 0, 1], { through: T, receive: 100, insertion: 28, type: 'woodScrew', label: 'floor board–channel side (from below)' });
};

/** Boards over the channel with a slot, and the hopper on it. */
function cover(b, A, { X, Y, B, uh, size }) {
  const { t: T, w } = parseSize(size);
  b.begin('Cover', 'boards over the channel, screwed into the sides, with a slot under the hopper');
  for (const [a, c] of [[-X, uh - SLOT / 2], [uh + SLOT / 2, X]]) for (const q of distribution(a, c, w, 0, 'equal')) {
    A.block('Cover board', size, [q.a0, -Y, B.top], [q.a1, Y, B.top + T], { rip: q.rip, ripCuts: q.rip ? 1 : 0 });
    for (const d of [-1, 1]) for (const f of [0.2, 0.8]) A.screw([q.a0 + f * (q.a1 - q.a0), d * (Y - T / 2), B.top + T], [0, 0, -1], { through: T, receive: 100, insertion: 28, type: 'woodScrew', label: 'cover board–channel side' });
  }
  b.end();
  const C = axes(b, { o: [uh, 0, 0], u: [0, 1, 0], v: [1, 0, 0] }), Xh = 86, z = B.top + T;
  b.begin('Hopper', 'box without a bottom over the slot, screwed on from below');
  // too narrow for a drill across: the short walls with their posts first, flat on the table, then the long walls along the free length
  const K = boardBox(C, { X: Y - 40, Y: Xh, z0: z, H: HOP, size, bottom: false, name: 'Hopper' });
  // the walls stand on the cover boards, screwed on from below
  for (const e of [-1, 1]) for (const f of [-0.8, -0.3, 0.3, 0.8]) C.screw([f * K.xi, e * (Xh - T / 2), B.top], [0, 0, 1], { through: T, receive: 118, insertion: 34, type: 'woodScrew', label: 'cover board–hopper (from below)' });
  b.end();
}

function fan(b, { X, z0 }) {
  roundShape(b, 'Fan (household)', [-X - 90, 0, z0 + 190], 0, 170, 70, '#d9dcde', { seeThrough: 0.5 });
  roundShape(b, 'Fan (household)', [-X - 60, 0, z0 - 160], 2, 14, 180, '#8a8d91');
}
