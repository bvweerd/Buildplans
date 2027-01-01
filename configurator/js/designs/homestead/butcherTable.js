// Butcher table with a hanging frame: a glued top on a working table, and two posts bolted to its ends that carry a double beam
// with eyes for the gambrel hooks.
import { finishParameter, number } from '../../blocks/parameters.js';
import { SLOTS, workTable } from '../../blocks/workTable.js';

const P = 70, BH = 145, BL = 200;                          // post; hanging beam 45 × 145; block between the beams

export default {
  id: 'butcherTable', name: 'Butcher table with hanging frame', sv: 'Slaktbord med hängställning', category: 'Kitchen & dining', outside: false,
  description: 'Solid table for cutting up game, a pig or a lamb, with a frame above it to hang the carcass or the quarters at working height while you skin and bone.',
  parameters: [
    number('length', 'Table length', 1200, 2000, 1500, { step: 50 }), number('depth', 'Depth', 600, 800, 700, { step: 50 }),
    number('height', 'Working height', 800, 950, 900, { hint: 'about 100 mm below your elbow' }),
    { id: 'frame', label: 'Hanging frame', group: 'Layout', type: 'tick', defaultValue: true },
    number('beamHeight', 'Height of the hanging eyes', 1800, 2200, 2050, { isVisible: (p) => p.frame }),
    { id: 'load', label: 'Heaviest carcass', group: 'Load', type: 'number', unit: 'kg', min: 50, max: 200, step: 10, defaultValue: 100, isVisible: (p) => p.frame },
    finishParameter('none'),
  ],
  groups: () => ['structural', 'planed', 'batten'],
  fixMat: () => 'stainless_a2',
  build(p, b) {
    const X = p.length / 2, Y = p.depth / 2 - 20, H = p.height;
    const T = workTable(b, { X, Y, H, overU: 0, name: 'Table top', remark: 'treat the foot with end-grain preservative; the floor gets wet' });
    let top = H;
    if (p.frame) top = frame(b, { p, X, zt: T.zt });
    b.bending({ name: 'Top between the bearers (a blow with the cleaver)', L: 500, t: 45, w: 285, P: 2000 });
    b.tilt({ name: 'leaning on the front edge', P: 500, armLoad: 20, armWeight: Y });
    b.infoLine('Outside dimension (W × D × H)', `${Math.round(2 * X + (p.frame ? 2 * P : 0))} × ${p.depth} × ${Math.round(top)} mm`);
    b.message('info', 'Leave the top bare. Scrape it after use, scrub it with coarse salt and hot water along the grain, stand it to dry in moving air and plane it when the cuts get deep. Use a loose plastic board for poultry.');
    b.message('info', 'Meat has to cool to 7 °C within a day and stay cold: work in a cool room or in winter. The rules for slaughter for your own household differ per animal; check them, and what you sell needs an approved place.');
    if (p.frame) b.message('info', 'Fix the frame to a wall or ceiling when animals are hoisted with a winch: it is calculated for a carcass that hangs still. Never stand under a load.');
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
    b.size('side', [0, -Y - 20, 0], [0, Y + 20, 0], 'h', 'lower', 0);
    if (p.frame) b.size('side', [0, Y, 0], [0, Y, top], 'v', 'right', 0);
    b.step('Cut the legs and rails; drill the bolt holes in the long rails and legs together. Bolt them, screw the end rails on and check the diagonals.');
    b.step('Screw the bearers between the long rails, tops flush, and the shelf on its cleats.');
    b.step('Glue the top boards with waterproof glue (D4), plane them flat.');
    b.step(SLOTS);
    if (p.frame) b.step('Bolt the two posts to the end rails, bolt the beams on both sides and the blocks with the eyes between them.');
  },
};

function frame(b, { p, X, zt }) {
  const top = p.beamHeight + BH + 12, z0 = top - BH, h = P / 2, L = 2 * X;
  b.begin('Hanging frame', 'two posts with a beam on both sides, blocks with eye bolts between the beams');
  for (const s of [-1, 1]) {
    b.block({ name: 'Frame post', section: '70x70', min: [Math.min(s * X, s * (X + P)), -h, 0], max: [Math.max(s * X, s * (X + P)), h, top], remark: 'treat the foot with end-grain preservative' });
    b.block({ name: 'Hanging beam', section: '45x145', min: [-X - P - 60, Math.min(s * h, s * (h + 45)), z0], max: [X + P + 60, Math.max(s * h, s * (h + 45)), top], chamfer: { direction: [0, 0, -1], size: 40 } });
    for (const [dx, z] of [[-13, z0 + 45], [13, z0 + 100]]) b.bolt({ pos: [s * (X + h) + dx, -h - 45, z], dir: [0, 1, 0], clamp: P + 90, d: 10, label: 'hanging beams–post' });
  }
  const n = L > 1500 ? 3 : 2;
  for (let i = 0; i < n; i++) {
    const x = -X / 2 + (i * X) / (n - 1);
    b.block({ name: 'Eye block', section: '70x70', min: [x - BL / 2, -h, z0], max: [x + BL / 2, h, z0 + P] });
    for (const d of [-1, 1]) b.bolt({ pos: [x + d * 55, -h - 45, z0 + 35], dir: [0, 1, 0], clamp: P + 90, d: 10, label: 'hanging beams–eye block' });
    b.hole({ pos: [x, 0, z0], dir: [0, 0, 1], d: 13, L: P, label: 'hole for the eye bolt' });
    b.hardware({ id: 'liftingEye', pos: [x, 0, z0], n: [0, 0, -1], as: [1, 0, 0], size: [40, 40, 6], label: 'eye bolt M12', explanation: 'shank of 100 mm, through the block; nut and large washer on top' });
  }
  b.end();
  for (const s of [-1, 1]) for (const [dy, z] of [[-14, 222], [14, 248], [-14, zt - 65], [14, zt - 30]]) b.bolt({ pos: [s * (X + P), dy, z], dir: [-s, 0, 0], clamp: P + 45, d: 10, label: 'frame post–end rail' });
  b.bending({ name: 'Hanging beams (carcass in the middle)', L: L + P, t: BH, w: 45, n: 2, P: p.load * 9.81 });
  return top;
}
