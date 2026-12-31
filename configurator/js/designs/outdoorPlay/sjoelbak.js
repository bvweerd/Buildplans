// Dutch shuffleboard (sjoelbak): discs slide 2 m over a flat, hard sheet into four gates worth 2, 3, 4 and 1. Boards cup and
// have seams that stop a disc, so the running surface is a sheet, stiffened by the side walls. It lies on a table or on a stand
// of its own; the thirty discs stand in a tray that is full when none is missing.
import { axes } from '../../blocks/basis.js';
import { dowelJoint } from '../../blocks/dowel.js';
import { legFrame, RAIL } from '../../blocks/legFrame.js';
import { finishParameter, fixMatParameter, number } from '../../blocks/parameters.js';
import { roundShape } from '../../blocks/roundShape.js';

const PLY = 12, WALL = 21, WH = 69, LATH = 15;            // sheet; side walls; gate bar, dividers and feet of 15 × 69
const INNER = 380, W = INNER + 2 * WALL;                   // between the side walls; outside
const START = 430, SCORE = 390;                            // push-off line from the front; depth of the scoring boxes
const DISC = { d: 52, t: 13, n: 30 }, GATE = { w: 60, h: 17 }, POINTS = [2, 3, 4, 1];
const LOW = 190, OVER = 200;                               // underside of the low rails; how far the board reaches past the stand

export default {
  id: 'sjoelbak', name: 'Dutch shuffleboard (sjoelbak)', sv: 'Shuffleboard, holländskt (sjoelbak)', category: 'Play', outside: false,
  description: 'Sjoelbak in the size of the Dutch federation: thirty wooden discs slide over a smooth sheet into four gates. On a stand of its own or loose on the table, with a tray for the discs.',
  parameters: [
    { id: 'base', label: 'Stands on', group: 'Layout', type: 'choice', defaultValue: 'stand', options: [{ value: 'stand', label: 'its own stand (the board lifts off)' }, { value: 'table', label: 'a table (no stand)' }] },
    { id: 'length', label: 'Length of the board', group: 'Dimensions', type: 'choice', defaultValue: '2000', options: [{ value: '2000', label: '2000 mm (official size)' }, { value: '1600', label: '1600 mm (small room, children)' }] },
    number('height', 'Height of the running surface', 600, 850, 750, { step: 10, hint: '750 mm for adults, 650 mm for children', isVisible: (p) => p.base === 'stand' }),
    { id: 'discs', label: 'Discs', group: 'Layout', type: 'choice', defaultValue: 'bought', options: [{ value: 'bought', label: 'buy a set of 30' }, { value: 'own', label: 'I have them' }] },
    fixMatParameter('hotDipGalvanised'), finishParameter('lacquer'),
  ],
  groups: () => ['structural', 'planed'],
  build(p, b) {
    const L = Number(p.length), stand = p.base === 'stand', z0 = stand ? p.height - PLY : LATH, z = z0 + PLY;
    const A = axes(b, { o: [-L / 2, 0, 0] }), X = L / 2 - OVER, foot = z;             // foot beams as wide as the board is high
    if (stand) buildStand(b, X, z0, foot);
    board(A, { L, z0, z, X });
    discTray(b, stand ? [0, LOW + 70] : [L / 2 + 80, 0], stand);
    if (stand) {
      b.bending({ name: 'Long rails of the stand (somebody leans on the board, 100 kg)', L: 2 * X, t: 70, w: RAIL, n: 2, P: 1000 });
      b.tilt({ name: 'somebody leans on the end of the board with 50 kg', P: 500, armLoad: OVER, armWeight: X });
      b.tilt({ name: 'somebody pushes sideways against the board with 10 kg', P: 100, armLoad: z, armWeight: foot / 2 });
    }
    texts(b, p, { foot, L, z0, z, X, stand });
  },
};

/** Leg frame as wide as the board, with a wide foot beam bolted outside each leg pair, so it does not fall over sideways. */
function buildStand(b, X, top, foot) {
  b.begin('Stand', 'four legs in two rings of rails, bolted, with a wide foot beam at each end');
  legFrame(axes(b), { X, Y: W / 2, top, rails: [{ name: 'Top', z: top - 70, h: 70 }, { name: 'Low', z: LOW, h: 70 }] });
  for (const s of [-1, 1]) {
    b.block({ name: 'Foot beam', section: '45x95', min: [s > 0 ? X - RAIL : -X, -foot / 2, 0], max: [s > 0 ? X : -X + RAIL, foot / 2, 95], chamfer: { direction: [0, 0, 1], size: 45 }, remark: 'plane 3 mm away from the middle of the underside, so it stands on its ends' });
    for (const d of [-1, 1]) for (const [dy, dz] of [[-14, 34], [14, 62]]) b.bolt({ pos: [s * X, d * (W / 2 - RAIL - 35 + dy), dz], dir: [-s, 0, 0], clamp: RAIL + 70, d: 8, label: 'foot beam–leg' });
  }
  b.end();
}

/** The board, u from the player to the rear wall. */
function board(A, { L, z0, z, X }) {
  const { b } = A, y = INNER / 2, rear = L - WALL, gate = rear - SCORE, zt = z + WH;
  const under = (u, v, label, part = WH) => A.screw([u, v, z0], [0, 0, 1], { through: PLY, receive: part, insertion: 28, type: 'woodScrew', label: `${label} (from below, + glue)` });
  b.begin('Board', 'everything is glued on the sheet and screwed from below, heads countersunk');
  b.sheet({ name: 'Running surface', kind: 'birchPlywood', thickness: PLY, min: A.p(0, -W / 2, z0), max: A.p(L, W / 2, z), visible: 'upper', remark: 'one piece without a seam, the face grain lengthwise' });
  for (const d of [-1, 1]) {
    A.block('Side wall', '21x69', [0, d * y, z], [L, d * W / 2, zt], { remark: 'round over the upper edges 3 mm' });
    const n = Math.ceil((L - 80) / 250);
    for (let i = 0; i <= n; i++) under(40 + (i * (L - 80)) / n, d * (y + WALL / 2), 'sheet–side wall');
  }
  A.block('Rear wall', '21x69', [rear, -y, z], [L, y, zt]);
  for (const v of [-1, 0, 1]) under(L - WALL / 2, v * (y - 40), 'sheet–rear wall');
  // the gate bar stands on five feet glued under it; that leaves four gates of exactly the same height
  const box = (INNER - 3 * LATH) / 4, mid = POINTS.map((_v, i) => y - box / 2 - i * (box + LATH));      // 2 on the player's left
  A.block('Gate bar', '15x69', [gate - LATH, -y, z + GATE.h], [gate, y, zt], { rip: WH - GATE.h, remark: 'round over the lower edge 1 mm' });
  for (let i = 0; i <= 4; i++) {
    const a = i ? mid[4 - i] + GATE.w / 2 : -y, c = i < 4 ? mid[3 - i] - GATE.w / 2 : y;
    A.block('Gate foot', '15x69', [gate - LATH, a, z], [gate, c, z + GATE.h], { rip: GATE.h, glued: true, remark: 'from one ripped strip; glued under the gate bar' });
    b.glueSeamLine(A.p(gate - LATH / 2, a, z + GATE.h), A.p(gate - LATH / 2, c, z + GATE.h));
  }
  for (let i = 0; i < 3; i++) {
    const v = mid[i] - (box + LATH) / 2;
    A.block('Divider', '15x69', [gate, v - LATH / 2, z], [rear, v + LATH / 2, zt]);
    for (const u of [gate + 40, gate + SCORE / 2, rear - 40]) under(u, v, 'sheet–divider');
    A.screw([gate - LATH / 2, v, z0], [0, 0, 1], { through: PLY + GATE.h, receive: WH - GATE.h, insertion: 20, type: 'woodScrew', label: 'sheet–gate bar (from below, + glue)' });
  }
  A.block('Push-off bar', '15x69', [START - 69, -W / 2, zt], [START, W / 2, zt + LATH], { remark: 'its rear edge is the push-off line; round over the edges' });
  for (const d of [-1, 1]) dowelJoint(b, { at: [START - 52, START - 17].map((u) => A.p(u, d * (y + WALL / 2), zt)), dir: [0, 0, 1], L: 40, into: 10, seam: [A.p(START - 69, d * (y + WALL / 2), zt), A.p(START, d * (y + WALL / 2), zt)], label: 'side wall–push-off bar' });
  for (const [i, n] of POINTS.entries()) for (let k = 0; k < n; k++) roundShape(b, 'Points', A.p(gate - LATH - 0.4, mid[i] + (k - (n - 1) / 2) * 15, z + 44), 0, 4.5, 0.4, '#5a2d12');
  // feet: between the long rails and against the legs of the stand, so the board cannot slide; on a table it stands on them
  const c = L / 2, half = W / 2 - RAIL - 3, xs = [-(X - RAIL - 70 - 4 - 69), -34.5, X - RAIL - 70 - 4 - 69];
  for (const u of xs) {
    A.block('Foot lath', '15x69', [c + u, -half, z0 - LATH], [c + u + 69, half, z0], { glued: true, remark: 'glue it on over its whole length; keeps the board on the stand, or stands on the table' });
    b.glueSeamLine(A.p(c + u, -half, z0), A.p(c + u, half, z0));
  }
  b.glue(11);
  b.end();
}

/** Tray in which the thirty discs stand in one row: full means complete. It lies across the low rails or beside the board. */
function discTray(b, [x, z], stand) {
  const l = W / 2, w = (DISC.d + 4) / 2, zf = z + PLY;
  b.newUnit();
  b.begin('Disc tray', 'glued and screwed from below; thirty discs in one row fill it');
  b.sheet({ name: 'Tray bottom', kind: 'birchPlywood', thickness: PLY, min: [x - w - LATH, -l, z], max: [x + w + LATH, l, zf], loose: true });
  const up = (px, y, label) => b.screw({ pos: [px, y, z], dir: [0, 0, 1], through: PLY, receive: 34, insertion: 18, type: 'woodScrew', label: `${label} (from below, + glue)` });
  for (const s of [-1, 1]) {
    b.block({ name: 'Tray side', section: '15x69', rip: 34, min: [s > 0 ? x + w : x - w - LATH, -l, zf], max: [s > 0 ? x + w + LATH : x - w, l, zf + 34], loose: true });
    for (const y of [-l + 30, 0, l - 30]) up(x + s * (w + LATH / 2), y, 'tray bottom–side');
    b.block({ name: 'Tray end', section: '15x69', min: [x - w, s > 0 ? l - LATH : -l, zf], max: [x + w, s > 0 ? l : -l + LATH, zf + 69], loose: true, remark: 'round over the top: you lift the tray by it' });
    for (const d of [-14, 14]) up(x + d, s * (l - LATH / 2), 'tray bottom–end');
  }
  b.glue(4);
  b.end();
  for (let i = 0; i < DISC.n; i++) roundShape(b, 'Disc', [x, -(DISC.n * DISC.t) / 2 + i * DISC.t + 0.5, zf + DISC.d / 2], 1, DISC.d / 2, DISC.t - 1, i % 2 ? '#c98f55' : '#b87a42');
  return stand;
}

function texts(b, p, { foot, L, z0, z, X, stand }) {
  b.article('slidingWax', 1, 'for the running surface: spray thinly and rub it out, again when the discs slow down');
  if (p.discs === 'bought') b.article('sjoelDiscs', 1, 'thirty beech discs Ø52 × 13 mm with a hollow face');
  b.infoLine('Outside dimension (L × W × H)', `${L} × ${stand ? foot : W} × ${z + WH + LATH} mm`);
  b.infoLine('Board', `${L} × ${W} × ${WH + PLY} mm outside, ${INNER} mm between the walls`);
  b.infoLine('Gates', `4 gates of ${GATE.w} × ${GATE.h} mm for discs of Ø${DISC.d} × ${DISC.t} mm, worth 2, 3, 4 and 1 from left to right`);
  if (stand) b.infoLine('Feet', `${foot} mm wide, ${2 * X} mm long`);
  b.message('info', 'The running surface is birch plywood on purpose: boards cup and have seams, and a disc of 20 g stops at a step of half a millimetre. The rest is solid timber. One sheet is enough for two boards.');
  if (L === 2000) b.message('info', 'Length, push-off line, scoring boxes and discs follow the regulations of the Dutch federation; its boards have walls of 12 mm, these are 21 mm because the shop has them.');
  b.size('front', [-L / 2, 0, 0], [L / 2, 0, 0], 'h', 'lower', 1);
  b.size('upper', [-L / 2, W / 2, z], [-L / 2 + START, W / 2, z], 'h', 'upper', 0);
  b.size('upper', [L / 2 - WALL - SCORE, W / 2, z], [L / 2 - WALL, W / 2, z], 'h', 'upper', 0);
  b.size('side', [0, -W / 2, z0], [0, W / 2, z0], 'h', 'upper', 0);
  if (stand) {
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0); b.size('front', [L / 2, 0, 0], [L / 2, 0, z], 'v', 'right', 0);
    b.size('side', [0, -foot / 2, 0], [0, foot / 2, 0], 'h', 'lower', 0);
    b.step('Make the stand: bolt the long rails and the foot beams to the legs and screw the end rails between them. Check that it does not wobble before you tighten the bolts.');
  }
  b.step('Pick a sheet that is flat and has one flawless face. Have it sawn to size in the shop, fill nothing on the running surface, and sand it lengthwise with 180 and 240 grit.');
  b.step('Rip the strip for the gate feet 17 mm high, saw the five feet and glue them under the gate bar with a block of exactly 60 mm between them. Try every gate: a disc runs through without touching.');
  b.step('Lacquer the running surface twice, very thinly, and sand it with 400 grit in between; mask the strips where the walls are glued. Oil is no good here: it makes the discs stick.');
  b.step('Draw the walls, gate bar and dividers on the sheet, drill the holes through it, glue the parts on and screw them from below. Wipe off glue at once: a drop in the corner stops a disc.');
  b.step('Dowel and glue the push-off bar on the side walls, 430 mm from the front to its rear edge, and draw the push-off line on the sheet under that edge.');
  b.step('Burn or paint the points on the gate bar: 2, 3, 4 and 1 dots from left to right, seen by the player.');
  b.step('Glue the foot laths under the board and put weights on them for a night. No screws: they would come through the sheet.');
  b.step('Glue the tray. Spray silicone wax on a cloth, rub the running surface with it, and slide a few rounds until it runs evenly.');
  b.step('Play: thirty discs in three turns. After a turn the discs that did not score come back. A full set (one disc in each gate) counts 20 points, the other discs count what is above their gate.');
}
