// Children's easel: two frames hinged at the top, a blackboard on one side and a whiteboard or paper on the other, each with a tray. A cord
// on both sides keeps it from sliding open; folded it is 100 mm thick.
import { axes } from '../../blocks/basis.js';
import { dowelJoint } from '../../blocks/dowel.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { sheetPart } from '../../blocks/sheetPart.js';

const T = 21, W = 69, PT = 9, LEAN = (14 * Math.PI) / 180;

export default {
  id: 'easel', name: 'Children\'s easel with a blackboard', sv: 'Ritstaffli med griffeltavla för barn', category: 'Play', outside: false,
  description: 'Double easel for two children: a blackboard on one side, a board for paper on the other, a tray for chalk and paint on both. Folds flat behind a door.',
  parameters: [
    number('width', 'Width', 500, 800, 600), number('height', 'Height', 950, 1300, 1100, { hint: '1000 for a toddler, 1200 from five years' }),
    { id: 'back', label: 'Second side', group: 'Layout', type: 'choice', defaultValue: 'paper', options: [{ value: 'paper', label: 'board for paper with a clip' }, { value: 'blackboard', label: 'blackboard as well' }] },
    finishParameter('lacquer'),
  ],
  groups: () => ['planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const H = p.height, X = p.width / 2, c = Math.cos(LEAN), s = Math.sin(LEAN), L = H / c, v0 = T * Math.tan(LEAN), zTray = Math.round(0.45 * L);
    const top = T * c + 2, Y = top + L * s;                              // the inner faces nearly touch at the top
    const k = { p, b, H, X, L, v0, zTray, c, s, Y };
    let second;
    for (const [i, d] of [-1, 1].entries()) {
      if (i) b.newUnit();
      second = frame(k, axes(b, { o: [0, d * Y, 0], u: [1, 0, 0], v: [0, -d * s, c], w: [0, d * c, s] }), i ? 'Second frame' : 'First frame', i === 0 || p.back === 'blackboard');
    }
    for (const x of [-X + 80, X - 80]) b.hardware({ id: 'hinge75', leafId: second, pos: [x, 0, L * c - T * s + 1], n: [0, 0, 1], as: [1, 0, 0], hingeAxis: [1, 0, 0], size: [75, 40, 2], label: 'hinge 75', explanation: 'over the two top rails' });
    // the cords between the stiles
    const vc = 0.25 * L, yc = Y - vc * s - (T / 2) * c, zc = vc * c - (T / 2) * s;
    for (const e of [-1, 1]) b.chain([-1, 1].map((d) => [e * (X - W / 2), d * yc, zc]));
    b.article('cord6', 1, `two stops of ${Math.round((2 * yc) / 10) + 15} cm, knots included`);
    b.bending({ name: 'Tray (child of 20 kg leaning on it)', L: 2 * X, t: T, w: 95, P: 200 });
    b.message('info', 'Blackboard: two thin coats of blackboard paint with a roller. Before the first drawing, rub the whole board with the side of a piece of chalk and wipe it off.');
    b.message('info', 'The cord keeps the frames from sliding apart: check the knots. Little fingers go between the frames when it folds, so fold it yourself.');
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
    b.size('front', [X, 0, 0], [X, 0, Math.round(zTray * c)], 'v', 'right', 0);
    b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
    b.infoLine('Outside dimension (W × D × H)', `${p.width} × ${Math.round(2 * Y)} × ${H} mm; folded about 290 mm thick with the trays`);
    b.infoLine('Board', `${p.width} × ${Math.round(L - zTray - T)} mm`);
    b.step('Cut the stiles, rails and trays. Bevel the feet of the stiles at 14° so they stand flat. Round over the edges and sand.');
    b.step('Glue the rails between the stiles with dowels: two flat frames. Check the diagonals.');
    b.step('Paint the plywood before you fit it. Screw it on the frames, over the top and the middle rail.');
    b.step('Screw each tray to its middle rail from behind, with the lip in front.');
    b.step('Lay the frames back to back, screw the two hinges over the top rails, open the easel and tie the cords: 14° on both sides.');
  },
};

/** One frame in sloping axes: v up along the slope, w square to the board and outwards. */
function frame(k, A, name, black) {
  const { b, X, L, v0, zTray } = k, xi = X - W;
  const id = b.begin(name, 'stiles and rails with dowels, plywood screwed on, a tray with a lip');
  for (const e of [-1, 1]) A.part('Stile', '21x69', [[e * X, v0, -T], [e * xi, v0, -T], [e * xi, L, -T], [e * X, L, -T]], [0, 0, 1], [0, 1, 0], { remark: 'bevel the foot 14°' });
  for (const [nm, v] of /** @type {[string, number][]} */ ([['Lower rail', 120], ['Middle rail', zTray - W / 2 + T / 2], ['Top rail', L - W]])) {
    A.part(nm, '21x69', [[-xi, v, -T], [xi, v, -T], [xi, v + W, -T], [-xi, v + W, -T]], [0, 0, 1], [1, 0, 0], {});
    for (const e of [-1, 1]) dowelJoint(b, { at: [17, 52].map((q) => A.p(e * xi, v + q, -T / 2)), dir: A.d(e, 0, 0), L: 40, into: 20, seam: [A.p(e * xi, v + 3, -T / 2), A.p(e * xi, v + W - 3, -T / 2)], label: 'rail–stile' });
  }
  const vb = zTray + T;
  sheetPart(b, { name: black ? 'Blackboard' : 'Board for paper', kind: 'plywood', thickness: PT, poly: [[-X, vb], [X, vb], [X, L], [-X, L]].map(([u, v]) => A.p(u, v, 0)), n: A.d(0, 0, 1), as: A.d(0, 1, 0), visible: 'front', remark: black ? 'two coats of blackboard paint on the front' : 'lacquer it white; a clip at the top holds the paper' });
  if (black) b.cladding({ name: 'Blackboard paint', poly: [[-X + 1, vb + 1], [X - 1, vb + 1], [X - 1, L - 1], [-X + 1, L - 1]].map(([u, v]) => A.p(u, v, PT)), n: A.d(0, 0, 1), as: A.d(0, 1, 0), t: 0.5, colour: '#2f3b36', kg: 0 });
  for (const e of [-1, 1]) for (let i = 0; i < 4; i++) A.screw([e * (X - W / 2), vb + 40 + (i * (L - vb - 80)) / 3, PT], [0, 0, -1], { through: PT, receive: T, insertion: 16, type: 'woodScrew', label: 'plywood–frame (sunk, filled)' });
  // tray square to the slope, screwed from behind through the middle rail
  A.part('Tray', '21x95', [[-X, zTray, 0], [X, zTray, 0], [X, zTray, 95], [-X, zTray, 95]], [0, 1, 0], [1, 0, 0], { visible: 'upper', remark: 'round over the edges and corners' });
  for (const u of [-X + 120, 0, X - 120]) A.screw([u, zTray + T / 2, -T], [0, 0, 1], { through: T, receive: 95, insertion: 35, type: 'woodScrew', label: 'middle rail–tray (from behind, + glue)' });
  A.part('Tray lip', '21x43', [[-X, zTray, 95], [X, zTray, 95], [X, zTray + 43, 95], [-X, zTray + 43, 95]], [0, 0, 1], [1, 0, 0], { remark: 'round over the edges' });
  for (const u of [-X + 50, -X / 3, X / 3, X - 50]) A.screw([u, zTray + T / 2, 95 + T], [0, 0, -1], { through: T, receive: 95, insertion: 29, type: 'woodScrew', label: 'lip–tray (sunk, filled, + glue)' });
  b.glue(2);
  if (!black) b.hardware({ id: 'paperClip', pos: A.p(0, L - 30, PT), n: A.d(0, 0, 1), as: [1, 0, 0], size: [200, 30, 12], label: 'paper clip', explanation: 'screwed at the top of the board' });
  b.end();
  return id;
}
