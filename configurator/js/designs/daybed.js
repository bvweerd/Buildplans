// Daybed for a single mattress: a sofa by day, a bed by night. Two long beams of 45 × 120 carry the slats and span the
// whole length, so drawers on castors roll in underneath. Back and arms are horizontal boards, screwed on from the side
// that is not seen, under dowelled capping boards.
import { axes, distribution } from '../blocks/basis.js';
import { dowelJoint } from '../blocks/dowel.js';
import { rollDrawer } from '../blocks/rollDrawer.js';
import { finishParameter, number } from '../blocks/parameters.js';

const BT = 45, BW = 120, T = 21, PLAY = 5, RAIL = 45, LATH = { t: 34, w: 70 };

export default {
  id: 'daybed', name: 'Daybed with back and arms', sv: 'Dagbädd med rygg- och armstöd', category: 'Bedroom & kids\' room', outside: false,
  description: 'Sofa by day, bed by night: a standard mattress of 80 or 90 × 200 cm on slats, a back and two arms, and drawers on castors underneath.',
  parameters: [
    { id: 'mattressB', label: 'Mattress width', group: 'Dimensions', type: 'choice', defaultValue: '900', options: [{ value: '800', label: '80 cm' }, { value: '900', label: '90 cm' }] },
    number('height', 'Height of top of slats', 300, 420, 340, { hint: 'with a 14 cm mattress: seat height ± 480' }),
    number('armHeight', 'Armrest above the slats', 220, 420, 320),
    number('backHeight', 'Back above the slats', 350, 650, 500),
    { id: 'drawers', label: 'Drawers underneath', group: 'Layout', type: 'number', min: 0, max: 2, step: 1, defaultValue: 2 },
    { id: 'cushions', label: 'Show mattress and cushions', group: 'Options', type: 'tick', defaultValue: true },
    finishParameter('furnitureOil'),
  ],
  groups: () => ['structural', 'planed'],
  fixMat: () => 'galvanised',
  build,
};

function build(p, b) {
  // the front legs run on to the armrests beside the mattress: 45 mm of room for them at both ends
  const MB = +p.mattressB, X = (2000 + 2 * PLAY) / 2 + 45, Y = (MB + 2 * PLAY) / 2, zLath = p.height;
  const zTop = zLath + 40, zBot = zTop - BW, zRail = zLath - LATH.t;
  const Ha = zLath + p.armHeight, Hb = zLath + Math.max(p.backHeight, p.armHeight + 80);
  if (p.backHeight < p.armHeight + 80) b.adjusted(`Back raised to ${Hb - zLath} mm above the slats: it stays at least 80 mm above the arms.`);
  const k = { p, b, A: axes(b), MB, X, Y, zLath, zTop, zBot, zRail, Ha, Hb };
  for (const s of [-1, 1]) end(k, s);
  longSides(k);
  slats(k);
  back(k);
  arms(k);
  drawers(k);
  if (p.cushions) cushions(k);
  finish(k);
}

/** End frame: front leg, back leg and the end beam, screwed from inside through the legs. */
function end(k, s) {
  const { b, A, X, Y, zTop, zBot, Ha, Hb } = k, u = (a) => s * a;
  b.begin(s < 0 ? 'Left end frame' : 'Right end frame', 'front leg, back leg and end beam, screwed from inside through the legs');
  A.block('Front leg', '45x70', [u(X - 45), -Y, 0], [u(X), -Y + 70, Ha]);
  A.block('Back leg', '45x70', [u(X - 45), Y + BT, 0], [u(X), Y + BT + 70, Hb - T]);
  A.block('End beam', '21x118', [u(X), -Y, zTop - 118], [u(X + T), Y, zTop], { visible: 'front' });
  for (const z of [zBot + 30, zTop - 30]) for (const y of [-Y + 20, -Y + 52]) A.screw([u(X - 45), y, z], [s, 0, 0], { through: 45, receive: T, insertion: 15, type: 'woodScrew', label: 'front leg–end beam (from inside, + glue)' });
  b.glue(2);
  b.end();
}

/** Front and back beam on the legs, with the slat rails inside. */
function longSides(k) {
  const { b, A, X, Y, zTop, zBot, zRail } = k, Xo = X + T;
  A.block('Front beam', '45x120', [-Xo, -Y - BT, zBot], [Xo, -Y, zTop], { visible: 'front', remark: 'round over the top edge well: you sit on it' });
  A.block('Back beam', '45x120', [-Xo, Y, zBot], [Xo, Y + BT, zTop]);
  for (const s of [-1, 1]) {
    for (const du of [12, 33]) for (const z of [zBot + 25, zTop - 25 - (du > 20 ? 12 : 0)]) {
      A.screw([s * (X - du), -Y + 70, z], [0, -1, 0], { through: 70, receive: BT, insertion: 30, type: 'structuralScrew6', label: 'front leg–front beam (from inside, no glue)' });
      A.screw([s * (X - du), Y + BT + 70, z + 6], [0, -1, 0], { through: 70, receive: BT, insertion: 30, type: 'structuralScrew6', label: 'back leg–back beam (from behind, no glue)' });
    }
  }
  for (const [y0, x, face, dir] of /** @type {[number, number, number, number][]} */ ([[-Y, X - 45, -Y + RAIL, -1], [Y - RAIL, X, Y - RAIL, 1]])) {
    A.block('Slat rail', '45x45', [-x, y0, zRail - RAIL], [x, y0 + RAIL, zRail]);
    const n = Math.ceil((2 * x - 100) / 300) + 1;
    for (let i = 0; i < n; i++) A.screw([-x + 50 + (i * (2 * x - 100)) / (n - 1), face, zRail - RAIL / 2], [0, dir, 0], { through: RAIL, receive: BT, insertion: 30, type: 'structuralScrew5', label: 'slat rail–beam (from inside, + glue)' });
    b.glue(1);
  }
}

/** Slats across on the rails. */
function slats(k) {
  const { b, A, X, Y, zRail, zLath } = k, half = X - 45, n = Math.floor((2 * half + 75) / (LATH.w + 60));
  const gap = (2 * half - n * LATH.w) / (n - 1);
  b.begin('Slats', 'loose slats screwed to the slat rails');
  for (let i = 0; i < n; i++) {
    const x0 = -half + i * (LATH.w + gap);
    A.block('Slat', '34x70', [x0, -Y, zRail], [x0 + LATH.w, Y, zLath]);
    for (const y of [-Y + 22.5, Y - 22.5]) for (const dx of [-16, 16]) A.screw([x0 + LATH.w / 2 + dx, y, zLath], [0, 0, -1], { through: LATH.t, receive: RAIL, insertion: 26, type: 'woodScrew', label: 'slat–slat rail (under the mattress)' });
  }
  b.end();
  k.n = n; k.gap = gap;
}

/** Back: a middle leg, horizontal boards screwed from behind through the legs, capping board on top. */
function back(k) {
  const { b, A, X, Y, zTop, zBot, Hb } = k, y = Y + BT, v = y - T;
  b.begin('Back', 'middle leg, horizontal boards screwed from behind through the legs, capping board dowelled on top');
  A.block('Middle back leg', '45x70', [-22.5, y, 0], [22.5, y + 70, Hb - T]);
  for (const z of [zBot + 30, zTop - 30]) for (const dx of [-10, 10]) A.screw([dx, y + 70, z + dx / 2], [0, -1, 0], { through: 70, receive: BT, insertion: 30, type: 'structuralScrew6', label: 'back leg–back beam (from behind, no glue)' });
  for (const q of distribution(zTop, Hb - T, 95, 3, 'equal')) {
    A.block('Back board', '21x95', [-X, v, q.a0], [X, y, q.a1], { rip: q.rip, ripCuts: q.rip ? 1 : 0, visible: 'front', remark: 'round over the front edges' });
    for (const x of [-X + 22.5, 0, X - 22.5]) for (const f of [0.25, 0.75]) A.screw([x, y + 45, Math.min(q.a0 + f * (q.a1 - q.a0), Hb - T - 36)], [0, -1, 0], { through: 45, receive: T, insertion: 15, type: 'woodScrew', label: 'back leg–back board (from behind)' });
  }
  A.block('Back capping board', '21x118', [-X - T, v - 12, Hb - T], [X + T, y + 82, Hb], { visible: 'upper', rip: y + 82 - v + 12, ripCuts: 1, remark: 'round over all edges well' });
  for (const x of [-X + 22.5, 0, X - 22.5]) dowelJoint(b, { at: [-15, 15].map((d) => A.p(x, y + 35 + d, Hb - T)), dir: [0, 0, 1], d: 8, L: 40, into: 14, seam: [A.p(x, y + 5, Hb - T), A.p(x, y + 65, Hb - T)], label: 'capping board–back leg' });
  b.end();
}

/** Arms: boards on the outside of the legs, screwed from inside, with a capping board as armrest. */
function arms(k) {
  const { b, A, X, Y, zTop, Ha } = k, y1 = Y + BT + 70, vb = Y + BT - T;
  for (const s of [-1, 1]) {
    b.begin('Arm', 'horizontal boards screwed from inside through the legs, armrest dowelled on top');
    for (const q of distribution(zTop, Ha, 95, 3, 'equal')) {
      A.block('Arm board', '21x95', [s * X, -Y - BT, q.a0], [s * (X + T), y1, q.a1], { rip: q.rip, ripCuts: q.rip ? 1 : 0, visible: 'front', remark: 'round over the edges' });
      for (const y of [-Y + 35, Y + BT + 35]) for (const f of [0.25, 0.75]) A.screw([s * (X - 45), y, q.a0 + f * (q.a1 - q.a0)], [s, 0, 0], { through: 45, receive: T, insertion: 15, type: 'woodScrew', label: 'leg–arm board (from inside)' });
    }
    A.block('Armrest', '21x118', [s * (X - 80), -Y - BT - 15, Ha], [s * (X + 38), vb - 12, Ha + T], { visible: 'upper', chamfer: { direction: [0, -1, 0], size: 25 }, remark: 'round over all edges well' });
    dowelJoint(b, { at: [15, 55].map((d) => A.p(s * (X - 22.5), -Y + d, Ha)), dir: [0, 0, 1], d: 8, L: 40, into: 14, seam: [A.p(s * (X - 22.5), -Y + 5, Ha), A.p(s * (X - 22.5), -Y + 65, Ha)], label: 'armrest–front leg' });
    b.glueSeamLine(A.p(s * (X + T / 2), -Y - 20, Ha), A.p(s * (X + T / 2), vb - 40, Ha));
    b.glue(1);
    b.end();
  }
}

function drawers(k) {
  const { p, b, X, Y, zBot } = k;
  if (!p.drawers) return;
  const Ht = zBot - 10, gap = 20, room = 2 * (X - 45) - 10, L = (room - (p.drawers - 1) * gap) / p.drawers;
  if (Ht < 150) { b.adjusted('No drawers: under the beams there is less than 160 mm. Raise the slats for drawers.'); return; }
  k.drawer = { Ht, L: Math.min(1200, Math.floor(L / 10) * 10), D: 600 };
  const W = p.drawers * k.drawer.L + (p.drawers - 1) * gap;
  for (let i = 0; i < p.drawers; i++) {
    b.newUnit();
    rollDrawer(b, axes(b, { o: [-W / 2 + i * (k.drawer.L + gap), -Y - 20, 0] }), { L: k.drawer.L, D: k.drawer.D, Ht });
  }
}

function cushions(k) {
  const { b, X, Y, zLath } = k, H = 140;
  b.cladding({ name: 'Mattress', poly: [[-1000, -Y + PLAY, zLath], [1000, -Y + PLAY, zLath], [1000, Y - PLAY, zLath], [-1000, Y - PLAY, zLath]], n: [0, 0, 1], as: [1, 0, 0], t: H, colour: '#d9d4c6', kg: 14 });
  const n = 3, w = 2 * (X - 20) / n;
  for (let i = 0; i < n; i++) {
    const a = -X + 20 + i * w + 5, c = a + w - 10, z0 = zLath + H, z1 = zLath + H + 340;
    b.cladding({ name: 'Back cushion', poly: [[a, Y + 20, z0], [c, Y + 20, z0], [c, Y + 20, z1], [a, Y + 20, z1]], n: [0, -1, 0], as: [1, 0, 0], t: 140, colour: '#9aa79a', kg: 1 });
  }
}

function finish(k) {
  const { p, b, MB, X, Y, zLath, zBot, Ha, Hb, n, gap, drawer } = k, Xo = X + 38, mid = 2 * (X - 45);
  b.bending({ name: 'Front beam (two adults sitting on the front edge)', L: mid, t: BW, w: BT, P: 1250, duration: 'medium' });
  b.bending({ name: 'Back beam (two adults on the bed)', L: X, t: BW, w: BT, P: 1250, duration: 'medium' });
  b.bending({ name: 'Slat (adult of 100 kg on 3 slats)', L: 2 * Y - RAIL, t: LATH.t, w: LATH.w, n: 3, P: 1000, duration: 'medium' });
  b.tilt({ name: 'child of 30 kg standing on an armrest', P: 300, armLoad: 20, armWeight: Y + BT, advice: 'Lower arms or a wider mattress.' });
  b.message('info', 'A daybed is a bed for adults and older children: not for children under 6, who can fall or climb over the arms.');
  b.size('front', [-X - T, 0, Ha], [X + T, 0, Ha], 'h', 'upper', 0);
  b.size('front', [-Xo, 0, 0], [-Xo, 0, Hb], 'v', 'left', 1);
  b.size('front', [-Xo, 0, 0], [-Xo, 0, Ha], 'v', 'left', 0);
  b.size('front', [-X, 0, 0], [-X, 0, zBot], 'v', 'right', 0);
  b.size('side', [0, -Y - BT, Hb], [0, Y + BT + 82, Hb], 'h', 'upper', 0);
  b.size('side', [0, -Y - BT, 0], [0, -Y - BT, zLath], 'v', 'left', 0);
  b.infoLine('Outside dimension (L × D × H)', `${Math.round(2 * Xo)} × ${Math.round(2 * Y + 2 * BT + 97)} × ${Hb} mm`);
  b.infoLine('Mattress', `${MB / 10} × 200 cm (not included); seat height ± ${zLath + 140} mm with a mattress of 14 cm`);
  b.infoLine('Slats', `${n} pieces 34 × 70 with ${Math.round(gap)} mm between them`);
  if (drawer) b.infoLine('Drawers', `${p.drawers}: ${drawer.L} × ${drawer.D} × ${drawer.Ht} mm, on castors`);
  b.step('Cut legs, beams, slat rails, slats and boards to length (cut-list). Sand everything and round over every edge you can touch.');
  b.step('Make two end frames: front leg, back leg and end beam, glued and screwed from inside the leg.');
  b.step('Stand the end frames up and screw the front and back beam on from inside through the legs, without glue: then the daybed comes apart for a move. Check the diagonals.');
  b.step('Glue and screw the slat rails inside the beams, then screw the slats down with equal gaps.');
  b.step('Screw the back boards from behind to the three back legs, the arm boards from inside to the legs, and dowel the capping boards and armrests on top.');
  if (drawer) b.step('Build the drawers: cleats on the walls, the bottom screwed onto the cleats, and only then the corner posts on top of it. Screw the castors under their end cleats and roll them in under the front beam.');
}
