// Threshing box: a tray with raised slats and a rubbing board that frees grain, beans and seeds from the ears, with a loose sieve.
import { axes, distribution } from '../../blocks/basis.js';
import { boardBox, boxBoards, meshLid } from '../../blocks/boardBox.js';
import { finishParameter, number } from '../../blocks/parameters.js';

export default {
  id: 'threshingBox', name: 'Threshing box with rubbing board and sieve', sv: 'Tröskelåda med gnidbräda och såll', category: 'Kitchen garden', outside: false,
  description: 'For the harvest of a kitchen garden: rub ears, bean pods and seed heads over the ribbed bottom, then shake the grain through the sieve that lies on the rim.',
  parameters: [
    number('length', 'Length', 600, 1000, 800), number('width', 'Width', 400, 600, 500),
    { id: 'mesh', label: 'Mesh', group: 'Layout', type: 'choice', defaultValue: 'weldMesh6', options: [{ value: 'weldMesh6', label: 'fine, 6 × 6 mm (wheat, rye, seeds)' }, { value: 'chickenWire', label: 'medium, 13 × 13 mm (beans, peas)' }] },
    boxBoards(), finishParameter('none'),
  ],
  groups: () => ['planed', 'panel', 'structural'],
  fixMat: () => 'hotDipGalvanised',     // works in a damp barn or in moist air
  build(p, b) {
    const X = p.length / 2, Y = p.width / 2, A = axes(b), H = 236;
    b.begin('Box', 'boards screwed from the inside through the corner posts, bottom from below', { turned: true });
    const B = boardBox(A, { X, Y, z0: 0, H, size: p.board, low: 25, name: 'Box' });
    // ribs: laths flat on the bottom, screwed from below
    const n = Math.floor((2 * B.xi - 130) / 60);
    for (let i = 0; i <= n; i++) {
      const u = -B.xi + 55 + (i * (2 * B.xi - 110 - 27)) / n;
      A.block('Threshing rib', '15x27', [u, -B.yi + 50, B.zb], [u + 27, B.yi - 50, B.zb + 15], { remark: 'break the edges only a little: they do the rubbing' });
      for (const v of [-1, 0, 1]) A.screw([u + 13.5, v * (B.yi - 75), 0], [0, 0, 1], { through: B.t, receive: 15, insertion: 9, type: 'woodScrew', label: 'bottom board–rib (from below, + glue)' });
    }
    b.glue(n + 1);
    b.end();
    const top = meshLid(A, { X, Y, z: B.top, xi: B.xi, yi: B.yi, name: 'Sieve', mesh: p.mesh, hooks: false });
    rubbingBoard(b, A, B.zb + 15);
    b.bending({ name: 'Bottom boards (leaning on the rubbing board)', L: 2 * B.yi, t: 21, w: 110, n: 2, P: 500 });
    b.infoLine('Outside dimension (W × D × H)', `${p.length} × ${p.width} × ${Math.round(top)} mm`);
    b.message('info', 'Dry the ears until the grain cracks between your teeth: damp grain stays in the husk and moulds. Rub a handful at a time, lift off the straw and sieve the rest.');
    b.message('info', 'Wear a dust mask and work outside: grain dust irritates the lungs. The chaff goes out in the winnower, or by pouring from one tub to another in a light wind.');
    b.message('info', 'Store grain below 14 % moisture in closed tins or bins, out of reach of mice. Kidney beans and other dry beans have to boil for 10 minutes before you eat them.');
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, top], 'v', 'left', 0);
    b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
    b.step('Screw the long boards on two corner posts each, flat on the table, from the inside.');
    b.step('Screw the ends between them and the bottom boards on from below.');
    b.step('Glue the ribs in with equal gaps and screw them on through the bottom: they are rubbed sideways all day.');
    b.step('Make the sieve frame, staple the mesh on from below and try it on the rim.');
    b.step('Glue the rubbing board with its ribs and grip.');
  },
};

/** Loose board that lies on the ribs of the bottom; z0: their top. */
function rubbingBoard(b, A, z0) {
  const z = z0 + 15, r = 150, y = 100;
  b.newUnit();
  b.begin('Rubbing board', 'board with ribs below and a grip on top', { turned: true });
  for (const q of distribution(-y, y, 118, 0, 'equal')) A.block('Rubbing board', '21x118', [-r, q.a0, z], [r, q.a1, z + 21], { rip: q.rip, ripCuts: q.rip ? 1 : 0, glued: true, loose: true });
  for (let i = 0; i < 5; i++) {
    const u = -r + 10 + i * 63;
    A.block('Rubbing rib', '15x27', [u, -y, z - 15], [u + 27, y, z], { loose: true });
    for (const v of [-70, -30, 30, 70]) A.screw([u + 13.5, v, z + 21], [0, 0, -1], { through: 21, receive: 15, insertion: 9, type: 'woodScrew', label: 'rubbing board–rib (+ glue)' });
  }
  A.block('Rubbing grip', '45x45', [-r + 30, -22.5, z + 21], [r - 30, 22.5, z + 66], { loose: true, remark: 'round over well' });
  // in the gaps between the ribs, so you can get at them
  for (const [u, v] of [[-95, -9], [-95, 9], [-32, -9], [31, 9], [94, -9], [94, 9]]) A.screw([u, v, z], [0, 0, 1], { through: 21, receive: 45, insertion: 30, type: 'woodScrew', label: 'rubbing board–grip (from below)' });
  b.glue(8);
  b.end();
}
