// Dart cabinet: a shallow box on the wall with the board in it and two doors; open they protect the wall and carry the scores.
import { axes } from '../../blocks/basis.js';
import { fixedBoard, pineDoor, pineFrame, T } from '../../blocks/pineCabinet.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { ownWeight, wallCheck, wallParameter, wallPositions } from '../../blocks/wallHanging.js';
import { handleParameter } from '../../blocks/pull.js';

const BULL = 1730, BOARD = 451, PT = 12;                     // centre of the bull and diameter of a board (WDF); back panel

export default {
  id: 'dartCabinet', name: 'Dart cabinet with score boards', sv: 'Dartskåp', category: 'Play', outside: false,
  description: 'Cabinet for a dartboard: the open doors protect the wall and hold two blackboards for the scores; closed it is a calm cupboard.',
  parameters: [
    number('side', 'Width and height', 560, 700, 620), number('depth', 'Inside depth', 70, 110, 90, { hint: 'a board is 38 mm thick; the darts stay out' }),
    wallParameter, finishParameter('lacquer'),
    handleParameter(),
  ],
  groups: () => ['planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const S = p.side, z0 = BULL - S / 2, H = BULL + S / 2, D = p.depth + PT, c = pineFrame(b, S, H, D), { X, xi, yF } = c, A = axes(b);
    c.yB = -PT;
    b.begin('Carcass', 'sides, bottom and top with dowels, a back panel of plywood screwed on from behind');
    const size = p.depth > 95 ? '21x118' : '21x95';
    for (const [name, z] of /** @type {[string, number][]} */ ([['Bottom', z0], ['Top', H - T]])) fixedBoard(c, { name, z });
    // the sides last: they go onto the dowels of top and bottom from both ends
    for (const s of [-1, 1]) A.block('Side panel', size, [s * xi, yF, z0], [s * X, c.yB, H], { rip: p.depth, ripCuts: 1, visible: 'front' });
    b.sheet({ name: 'Back panel', kind: 'birchPlywood', thickness: PT, min: [-X, -PT, z0], max: [X, 0, H], remark: 'carries the board and the wall screws' });
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      const q = z0 + 50 + (i * (S - 100)) / 3;
      A.screw([s * (X - T / 2), 0, q], [0, -1, 0], { through: PT, receive: 90, insertion: 28, type: 'woodScrew', label: 'back panel–side (from behind)' });
      if (i && i < 3) for (const z of [z0 + T / 2, H - T / 2]) A.screw([s * (i === 1 ? xi / 4 : xi * 0.75), 0, z], [0, -1, 0], { through: PT, receive: 90, insertion: 28, type: 'woodScrew', label: 'back panel–top and bottom (from behind)' });
    }
    b.end();
    dartboard(b);
    for (const [xa, xb, side, xIn] of /** @type {[number, number, string, number[]][]} */ ([[-X, -1, 'left', [-xi + 4, -24]], [1, X, 'right', [24, xi - 4]]])) {
      pineDoor(c, { xa, xb, za: z0, zb: H, side, zLedges: [z0 + 45, H - 88], xIn, zHandle: BULL, flat: true, extra: () => b.cladding({ name: 'Blackboard paint', poly: [[xIn[0], yF, z0 + 95], [xIn[1], yF, z0 + 95], [xIn[1], yF, H - 95], [xIn[0], yF, H - 95]], n: [0, 1, 0], as: [0, 0, 1], t: 0.5, colour: '#2f3b36', kg: 0 }) });
      b.hardware({ id: 'magnetCatchSmall', pos: [side === 'left' ? -40 : 40, yF + 22, H - T], n: [0, 0, -1], as: [1, 0, 0], size: [32, 14, 12], label: 'magnetic catch' });
    }
    const { xs, short } = wallPositions(2 * xi, p.wall), kg = ownWeight(b) + 6;
    for (const x of xs) for (const z of [z0 + 40, H - 40]) b.hole({ pos: [x, -PT, z], dir: [0, 1, 0], d: 6, L: PT, label: p.wall === 'studs' ? 'wall: screw 6 × 80 in a stud' : 'wall: screw 6 × 70 in a plug' });
    wallCheck(b, { kg, e: 0.8 * D, h: S - 40, top: xs.length, all: 2 * xs.length, wall: p.wall, short });
    b.message('info', 'The middle of the bull hangs 1730 mm above the floor, and you throw from 2370 mm in front of the board. Lay a mat there: darts that bounce off damage the floor.');
    b.message('info', 'Hang it where nobody walks past or comes through a door beside it. Steel darts are not for small children: put a lock on the cabinet, or keep the darts elsewhere.');
    b.size('front', [-X, 0, H], [X, 0, H], 'h', 'upper', 0);
    b.size('front', [-X, 0, z0], [-X, 0, H], 'v', 'left', 0);
    b.size('front', [X, 0, 0], [X, 0, BULL], 'v', 'right', 0);
    b.size('side', [0, yF - T, H], [0, 0, H], 'h', 'upper', 0);
    b.infoLine('Outside dimension (W × D × H)', `${S} × ${D + T} × ${S} mm; ${2 * S} mm wide with the doors open`);
    b.step('Cut the boards and the back panel. Drill the dowel holes. Glue bottom and top into one side, then put the other side on. Check the diagonals and screw the back panel on from behind.');
    b.step('Glue each door from boards. Screw the ledges on through slotted holes and paint the inside between them with two coats of blackboard paint.');
    b.step(`Screw the hinges on the outside of the side panels and on the edges of the doors, the knuckle at the joint: the doors then swing right round and lie beside the cabinet. Keep ${Math.round(S / 2)} mm of wall free on both sides.`);
    b.step('Screw the bracket of the dartboard to the back panel, with the bull exactly in the middle.');
    b.step('Hang the cabinet with the bull 1730 mm above the floor and screw it to the wall. Stick cork round the board: it saves the points of the darts.');
  },
};

/** The dartboard itself (bought), for orientation. */
function dartboard(b) {
  const disc = (name, r, y, t, colour) => b.cladding({ name, poly: Array.from({ length: 40 }, (_, i) => [r * Math.cos((i * Math.PI) / 20), y, BULL + r * Math.sin((i * Math.PI) / 20)]), n: [0, -1, 0], as: [1, 0, 0], t, colour, kg: 0 });
  disc('Dartboard (yours)', BOARD / 2, -PT, 38, '#22262a');
  disc('Dartboard (yours)', 170, -PT - 38, 0.6, '#d9cfae');
  disc('Dartboard (yours)', 16, -PT - 38.6, 0.6, '#b3332b');
}
