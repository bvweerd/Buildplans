// Christmas tree stand: a cross of two halved beams with a square tube on it; four knobs with threaded rod press the trunk upright. Comes
// apart with nothing but the knobs, and lasts longer than the trees.
import { axes } from '../../blocks/basis.js';
import { halfLap } from '../../blocks/halfLap.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { roundShape } from '../../blocks/roundShape.js';

const IN = 101, T = 22, BW = 95, BT = 45;                    // inside of the tube; boards; beams

export default {
  id: 'christmasTreeStand', name: 'Christmas tree stand', sv: 'Julgransfot', category: 'Seasonal & decoration', outside: false,
  description: 'Heavy wooden foot for a Christmas tree: a cross with a square tube and four knobs that hold the trunk upright. Use it every year.',
  parameters: [
    number('size', 'Length of the cross', 500, 900, 740, { hint: 'about a third of the height of the tree' }), number('tree', 'Height of the tree', 1200, 2500, 2000, { step: 50 }),
    number('tube', 'Height of the tube', 200, 320, 260), finishParameter('linseedPaint'),
  ],
  groups: () => ['structural', 'panel'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const A = axes(b), X = p.size / 2, h = IN / 2, o = h + T, z1 = BW + p.tube;
    b.begin('Cross', 'two beams on edge, halved over each other and glued');
    const lower = A.block('Beam with the notch on top', '45x95', [-X, -BT / 2, 0], [X, BT / 2, BW], { chamfer: [{ direction: [1, 0, 1], size: 30 }, { direction: [-1, 0, 1], size: 30 }] });
    const upper = A.block('Beam with the notch below', '45x95', [-BT / 2, -X, 0], [BT / 2, X, BW], { chamfer: [{ direction: [0, 1, 1], size: 30 }, { direction: [0, -1, 1], size: 30 }] });
    halfLap(b, lower, upper, [0, 0, 0]);
    b.end();
    // every board gets its gusset while it lies on the bench: inside the finished tube there is no room for a drill
    for (const d of [-1, 1]) {
      b.begin('Tube side with gusset', 'the gusset glued and screwed on through the board; make this before the tube');
      A.block('Tube side', '22x145', [-o, d * h, BW], [o, d * o, z1], { groups: ['panel'] });
      gusset(b, A, { o, h, z1 }, [0, d]);
      b.end();
    }
    for (const d of [-1, 1]) {
      b.begin('Tube end with gusset', 'the gusset glued and screwed on through the board; make this before the tube');
      A.block('Tube end', '22x120', [d * h, -h, BW], [d * o, h, z1], { groups: ['panel'], rip: IN, ripCuts: 1 });
      gusset(b, A, { o, h, z1 }, [d, 0]);
      b.end();
    }
    for (const d of [-1, 1]) {
      for (const e of [-1, 1]) for (const f of [0.12, 0.4, 0.88]) A.screw([e * (h + T / 2), d * o, BW + f * p.tube], [0, -d, 0], { through: T, receive: 95, insertion: 33, type: 'woodScrew', label: 'tube side–end (sunk, + glue)' });
    }
    b.glue(8);
    for (const [dx, dy] of ARMS) for (const r of [30, 80]) A.screw(onArm(dx, dy)(o + r, r > 40 ? 8 : -8, 0), [0, 0, 1], { through: BW, receive: 100, insertion: r > 40 ? 35 : 60, type: 'structuralScrew6', label: 'beam–gusset (from below, + glue)' });
    for (const [dx, dy] of ARMS) {
      const z = z1 - 45;
      b.hole({ pos: [dx * o, dy * o, z], dir: [-dx, -dy, 0], d: 10, L: T, label: 'hole Ø10 for the drive-in nut M8 (from inside)' });
      b.hardware({ id: 'trunkScrew', pos: [dx * o, dy * o, z], n: [dx, dy, 0], as: [0, 0, 1], size: [40, 40, 45], label: 'knob on threaded rod M8', explanation: 'with a drive-in nut inside the tube; it presses on the trunk' });
    }
    roundShape(b, 'Trunk (yours)', [0, 0, BW + 2], 2, 40, p.tube + 350, '#7a5a3c');
    // knocked by a child or a dog: 40 N at a third of the height
    const kg = Math.round((p.tree / 1000) ** 2 * 3);
    b.tilt({ name: 'someone bumping into the tree', P: 40, armLoad: p.tree / 3, armWeight: (X - 20) * Math.SQRT1_2, extraKg: kg, advice: 'Make the cross longer.' });
    b.message('warning', 'This foot holds no water. Stand a dish with water on the cross inside the tube, or take the tree for ten days only: a dry tree burns in seconds. No real candles on it, and electric ones off when you leave.');
    b.message('info', 'Saw the trunk fresh and trim the lower branches over the height of the tube. A trunk thicker than 95 mm: trim it square with an axe.');
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, z1], 'v', 'left', 0);
    b.size('upper', [-h, 0, 0], [h, 0, 0], 'h', 'upper', 0);
    b.infoLine('Outside dimension', `${p.size} × ${p.size} × ${z1} mm`);
    b.infoLine('Trunk', `60 to 95 mm thick, tree up to ${(p.tree / 1000).toFixed(1)} m (about ${kg} kg)`);
    b.step('Saw the two beams and bevel their ends. Saw the halvings, 45 mm wide and half the height deep, and glue the cross; check that it stands flat.');
    b.step('Drill a hole Ø10 in each tube board, 45 mm below the top, and knock a drive-in nut M8 into it from inside. Glue and screw a gusset in the middle of each board, flush with its lower end and through the board, while it lies on the bench. Then screw and glue the four boards to a tube.');
    b.step('Stand the tube on the cross with a gusset on every arm. Glue them and screw them on from below through the beams.');
    b.step('Paint it. Stick felt under the four ends of the cross.');
    b.step('Turn in the four rods with their knobs, set the tree in the tube and tighten them in turn until it stands plumb.');
  },
};

const ARMS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
/** Point on an arm: r along it from the middle, s across, z up. */
const onArm = (/** @type {number} */ dx, /** @type {number} */ dy) => (/** @type {number} */ r, /** @type {number} */ s, /** @type {number} */ z) => [dx * r - dy * s, dy * r + dx * s, z];

/** Upright gusset on one arm, screwed on through the tube board beside it. */
function gusset(b, A, { o, h, z1 }, [dx, dy]) {
  const t = 45, w = 110, z = z1 - 95, q = onArm(dx, dy);
  A.part('Gusset', '45x120', [q(o, -t / 2, BW), q(o + w, -t / 2, BW), q(o + w, -t / 2, BW + 30), q(o + 30, -t / 2, z), q(o, -t / 2, z)], [-dy, dx, 0], [0, 0, 1], { rip: w, ripCuts: 1, remark: 'saw the slope; round over the edges' });
  for (const [s, f] of [[-11, 0.3], [11, 0.65]]) A.screw(q(h, s, BW + f * (z - BW)), [dx, dy, 0], { through: T, receive: 60, insertion: 23, type: 'woodScrew', label: 'tube–gusset (through the board, + glue)' });
}
