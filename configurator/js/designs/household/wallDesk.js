// Wall desk (secretary): a shallow cabinet on the wall whose front folds down into a desk. Two straps hold the front level; folded up
// it sticks out no further than a bookcase.
import { jointHinge } from '../../blocks/lid.js';
import { backBoards, fixedBoard, glued, pineFrame, sidePanels, T, TB, wallRail } from '../../blocks/pineCabinet.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { ownWeight, wallCheck, wallParameter, wallPositions } from '../../blocks/wallHanging.js';

const FT = 18;                                               // front: edge-glued panel

export default {
  id: 'wallDesk', name: 'Wall desk with a fold-down front', sv: 'Väggsekretär', category: 'Living room', outside: false,
  description: 'Shallow cabinet on the wall; its front folds down into a desk for a laptop, with pigeonholes behind it. Folded up it takes 220 mm of the room.',
  parameters: [
    number('width', 'Width', 750, 1100, 900), number('desk', 'Height of the desk', 700, 780, 740, { hint: '740 for adults; with a high chair or standing choose another design' }),
    number('front', 'Height of the cabinet', 450, 600, 520, { hint: 'also how far the desk comes out' }), number('depth', 'Depth of the cabinet', 180, 260, 200),
    wallParameter, finishParameter('furnitureOil'),
  ],
  groups: () => ['planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const z0 = p.desk - T, H = z0 + p.front, c = pineFrame(b, p.width, H, p.depth), { X, xi, yF, yB, D } = c;
    b.begin('Carcass', 'sides with bottom, shelf and top between them, dowelled and glued in one go; a wall rail under the top');
    sidePanels(c, z0);
    fixedBoard(c, { name: 'Bottom', z: z0, y0: yF + FT, extra: { visible: 'upper' } });   // set back: the folded front stands before it
    pigeonholes(c, z0, p.front);
    fixedBoard(c, { name: 'Top', z: H - T });
    wallRail(c, { z: H - T - 69 });
    b.end();
    backBoards(c, z0);
    front(c, p);
    // both forearms lie on the leaf: half its depth carries
    b.bending({ name: 'Desk (adult of 80 kg leaning on the edge with both arms, 30 kg)', L: 2 * (xi - 60), t: FT, w: 250, P: 300 });
    const { xs, short } = wallPositions(2 * xi, p.wall), own = ownWeight(b), L = p.front - 2 * T, out = D + L - FT;
    for (const z of [H - T - 34, z0 + 60]) for (const x of xs) b.hole({ pos: [x, yB - (z > z0 + 100 ? T : 0), z], dir: [0, 1, 0], d: 6, L: z > z0 + 100 ? T + TB : TB, label: p.wall === 'studs' ? 'wall: screw 6 × 90 in a stud' : 'wall: screw 6 × 80 in a plug' });
    // everything that hangs in front of the wall, with its centre: cabinet, books, and someone leaning on the edge of the desk
    const load = [[own, 0.7 * D], [20, D / 2], [30, out]], kg = load.reduce((m, [q]) => m + q, 0);
    wallCheck(b, { kg, e: load.reduce((m, [q, e]) => m + q * e, 0) / kg, h: p.front - 60, top: xs.length, all: 2 * xs.length, wall: p.wall, short });
    b.message('info', 'Keep the laptop and a cup on it, but do not sit on it: the straps and the wall screws are made for leaning arms.');
    b.message('info', 'Have a socket behind it? Saw a slot of 60 × 30 mm in the back board above the bottom for the cable.');
    b.size('front', [-X, 0, H], [X, 0, H], 'h', 'upper', 0);
    b.size('front', [-X, 0, z0], [-X, 0, H], 'v', 'left', 0);
    b.size('front', [X, 0, 0], [X, 0, p.desk], 'v', 'right', 0);
    b.size('side', [0, yF + FT - L, p.desk], [0, 0, p.desk], 'h', 'lower', 0);
    b.size('side', [0, yF, H], [0, 0, H], 'h', 'upper', 0);
    b.infoLine('Outside dimension (W × D × H)', `${p.width} × ${D} × ${p.front} mm folded up, ${out} mm deep with the desk down`);
    b.infoLine('Desk', `${2 * xi - 4} × ${L} mm, ${p.desk} mm above the floor`);
    b.step('Glue the sides, bottom and top from boards; let them dry overnight, sand them flat and cut them to size.');
    b.step('Drill the dowel holes with a jig. Glue the two partitions under the shelf and screw the bottom on below them. Then glue bottom, shelf, top and wall rail between the sides in one go, clamp and check the diagonals. Screw the back boards on from behind.');
    b.step('Saw the front so that it has 2 mm of play all round. Let the hinges into the joint, one leaf in the edge of the bottom and one in the edge of the front, with the knuckle just above the top: the desk then lies level with the bottom and folds up in front of the shelves.');
    b.step('Screw the cabinet to the wall through the rail and low through the back. Fix the two straps with the desk level, and the magnetic catches under the top.');
  },
};

/** One shelf with two uprights below it, dowelled; they stop short of the front. */
function pigeonholes(c, z0, h) {
  const { b, xi, yF, yB } = c, z = z0 + T + Math.round(0.45 * (h - 2 * T)), y0 = yF + FT + 30;
  fixedBoard(c, { name: 'Shelf', z, y0, extra: { visible: 'upper' } });
  for (const s of [-1, 1]) {
    const x = (s * xi) / 3;
    glued(b, { name: 'Partition', min: [x - T / 2, y0, z0 + T], max: [x + T / 2, yB, z], along: 'z', extra: { visible: 'front' } });
    for (const y of [y0 + 20, yB - 20]) b.screw({ pos: [x, y, z0], dir: [0, 0, 1], through: T, receive: 150, insertion: 29, type: 'woodScrew', label: 'bottom–partition (from below, + glue)' });
    b.glueSeamLine([x, y0 + 3, z], [x, yB - 3, z]); b.glue(1);
  }
}

/** The front, drawn folded down: level with the top of the bottom, between the sides when it is up. */
function front(c, p) {
  const { b, xi, yF } = c, L = p.front - 2 * T, zt = p.desk, x = xi - 2, y1 = yF + FT, far = y1 - L;   // y1: joint with the bottom
  b.newUnit();
  const id = b.begin('Folding front', 'edge-glued panel on hinges, held level by two straps');
  const leaf = b.sheet({ name: 'Desk leaf', kind: 'gluedPanel_pine', thickness: FT, min: [-x, far + 2, zt - FT], max: [x, y1 - 1, zt], visible: 'upper', remark: 'grain along the width; round over the edges' });
  leaf.loose = 'hangs on the hinges';
  for (const f of xi > 450 ? [-0.75, 0, 0.75] : [-0.7, 0.7]) jointHinge(b, { leafId: id, pos: [f * xi, y1 - 0.5, zt], out: [0, 1, 0], as: [1, 0, 0], explanation: 'let into the joint between bottom and front, knuckle on top' });
  for (const s of [-1, 1]) {
    b.hardware({ id: 'tiltStay', pos: [s * xi, yF + 20, zt + 250], n: [-s, 0, 0], as: [0, 1, 0], size: [30, 20, 6], label: 'strap', explanation: 'from the side to the desk, on both sides; the desk hangs level on them' });
    b.chain([[s * (xi - 4), yF + 20, zt + 250], [s * (xi - 4), y1 - 0.6 * L, zt - 2]]);
    b.hardware({ id: 'magnetCatch', pos: [s * (xi - 90), yF + FT + 12, zt - T + p.front - T], n: [0, 0, -1], as: [1, 0, 0], size: [45, 15, 14], label: 'magnetic catch', explanation: 'holds the front when it is up' });
  }
  b.hardware({ id: 'pullHandle', pos: [0, far + 40, zt - FT], n: [0, 0, -1], as: [1, 0, 0], size: [140, 25, 4], label: 'grip', explanation: 'on the outside, at the top when folded up' });
  b.end();
}
