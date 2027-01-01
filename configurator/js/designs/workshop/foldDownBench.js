// Fold-down wall workbench: a strip fixed on a wall rail carries the hinges of a thick top; two braced gates turn out from the
// wall and carry it. Folded, the top hangs down in front of the closed gates.
import { axes, distribution } from '../../blocks/basis.js';
import { knee } from '../../blocks/brace.js';
import { gripHole } from '../../blocks/lid.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { ownWeight, wallCheck, wallParameter, wallPositions } from '../../blocks/wallHanging.js';

const T = 45, STRIP = 145, GATE = 620;                     // thickness of rail, strip and top; depth of the strip; height of a gate

export default {
  id: 'foldDownBench', name: 'Fold-down wall workbench', sv: 'Fällbar arbetsbänk för vägg', category: 'Workshop', outside: false,
  description: 'Full workbench for a garage or shed where the car has to fit too: a thick top on two braced gates that turn against the wall, so only 20 cm of it sticks out when folded.',
  parameters: [
    number('length', 'Length', 1100, 2000, 1400, { step: 50 }), number('depth', 'Depth (unfolded)', 450, 750, 600, { step: 10 }),
    number('height', 'Working height', 750, 1000, 900, { hint: 'height of your wrist' }),
    { id: 'load', label: 'Load on the top', group: 'Load', type: 'number', unit: 'kg', min: 50, max: 150, step: 10, defaultValue: 100 },
    wallParameter, finishParameter('furnitureOil'),
  ],
  groups: () => ['structural', 'batten'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const L = p.length, X = L / 2, H = p.height, zt = H - T, xg = X - 75, most = Math.floor((xg + 60) / 10) * 10, depth = Math.min(p.depth, most);
    if (depth < p.depth) b.adjusted(`Depth ${p.depth} → ${depth} mm: the two gates have to fold flat beside each other. A longer bench can be deeper.`);
    const Dp = depth - STRIP - 2, c = { p, b, A: axes(b), L, X, H, zt, xg, Dp, y0: -STRIP - 2, reach: Dp - 40 };
    const wall = wallPart(c);
    top(c);
    for (const s of [-1, 1]) gate(c, s);
    const own = ownWeight(b);
    wallCheck(b, { kg: own + p.load, e: (own * 200 + p.load * (depth - 60)) / (own + p.load), h: GATE - 20, top: wall.xs.length, all: 2 * wall.xs.length + 4, wall: p.wall, short: wall.short });
    b.bending({ name: 'Top between the gates (load in the middle)', L: 2 * xg, t: T, w: Math.min(300, Dp), n: 1, P: p.load * 9.81, duration: 'medium' });
    b.bending({ name: 'Arm of a gate in front of the brace', L: Math.max(60, c.reach - 70 - c.r), t: 70, w: T, n: 1, P: (p.load * 9.81) / 2, kind: 'cantilever', duration: 'medium' });
    b.infoLine('Unfolded (W × D × H)', `${L} × ${depth} × ${H} mm`);
    b.infoLine('Folded', `${STRIP + 2 + T} mm from the wall`);
    b.message('info', 'Let the top down slowly with both hands: it is heavy and can pinch your fingers at the hinges. Turn both gates fully out against their stops before you put anything on it.');
    b.message('info', 'Meant for assembling, sawing and drilling. For heavy planing or a vice, screw a loose leg under the front corner.');
    b.size('front', [-X, 0, H], [X, 0, H], 'h', 'upper', 0);
    b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
    b.size('side', [0, -depth, H], [0, 0, H], 'h', 'upper', 0);
    b.size('side', [0, 0, zt - T - GATE], [0, 0, zt - T], 'v', 'right', 0);
    b.step('Fix the wall rail dead level, its top 45 mm below the working height, and the two uprights under it.');
    b.step('Glue and screw the lath under the strip against the front of the rail, tops flush, and screw the strip on it from below.');
    b.step('Glue the top boards, plane the panel flat and screw the two bearers and stops under it.');
    b.step('Make the two gates: stile, arm and knee brace, square and exactly equal. Hang them on the uprights with three hinges each, on the inner faces, so they fold towards each other.');
    b.step('Lay the top against the strip, upside down on the gates if you work alone, and screw the hinges on the underside. Test it with your own weight before you use it.');
  },
};

/** Rail and uprights on the wall, and the fixed strip of the top. */
function wallPart(c) {
  const { p, b, L, X, H, zt, xg } = c, zu = zt - T - GATE - 30, wall = wallPositions(L, p.wall, { margin: 60, taken: [-xg, xg], clear: 30 });
  b.begin('Wall rail with strip', 'rail on the wall, a lath in front of it and the strip on top');
  b.block({ name: 'Wall rail', section: '45x145', min: [-X, -T, zt - 145], max: [X, 0, zt] });
  b.block({ name: 'Strip lath', section: '28x45', groups: ['batten'], min: [-X + 20, -2 * T, zt - 28], max: [X - 20, -T, zt] });
  b.block({ name: 'Fixed strip', section: '45x145', min: [-X, -STRIP, zt], max: [X, 0, H], visible: 'upper', remark: 'round over the edges' });
  const n = Math.ceil((L - 120) / 200) + 1;
  for (let i = 0; i < n; i++) {
    const x = -X + 60 + (i * (L - 120)) / (n - 1);
    b.screw({ pos: [x, -2 * T, zt - 14], dir: [0, 1, 0], through: T, receive: T, insertion: 35, type: 'structuralScrew5', label: 'strip lath–wall rail (+ glue)' });
    for (const [dx, y] of [[25, -57], [-25, -78]]) if (Math.abs(x + dx) < X - 35) b.screw({ pos: [x + dx, y, zt - 28], dir: [0, 0, 1], through: 28, receive: T, insertion: 32, type: 'woodScrew', label: 'strip lath–fixed strip (from below)' });
  }
  b.glue(1);
  b.end();
  for (const x of wall.xs) for (const z of [zt - 55, zt - 118]) b.hole({ pos: [x, -T, z], dir: [0, 1, 0], d: 7, L: T, label: 'wall screw through the rail' });
  for (const s of [-1, 1]) {
    b.block({ name: 'Wall upright', section: '45x95', min: [s * xg - 47.5, -T, zu], max: [s * xg + 47.5, 0, zt - 145] });
    for (const z of [zu + 50, zt - 145 - 50]) b.hole({ pos: [s * xg - s * 30, -T, z], dir: [0, 1, 0], d: 7, L: T, label: 'wall screw through the upright' });
  }
  return wall;
}

/** Hinged top with a bearer over each gate, and a stop that holds the gate square. */
function top(c) {
  const { b, A, X, H, zt, xg, Dp, y0 } = c, rows = distribution(y0 - Dp, y0, 95, 0, 'equal');
  const leafId = b.begin('Hinged top', 'boards glued to one panel, with a bearer and a stop per gate');
  for (const q of rows) b.block({ name: 'Bench top board', section: '45x95', min: [-X, q.a0, zt], max: [X, q.a1, H], rip: q.rip, ripCuts: q.rip ? 1 : 0, glued: true, visible: 'upper', remark: 'round over the edges' });
  b.glue(rows.length - 1);
  for (const s of [-1, 1]) {
    const a = xg - 25, e = xg + 70, yb = y0 - Dp + 25;
    b.block({ name: 'Top bearer', section: '45x95', min: [Math.min(s * a, s * e), yb, zt - T], max: [Math.max(s * a, s * e), y0 - 5, zt], remark: 'drill the holes 2 mm wider: the top moves' });
    for (const q of rows) for (const [x, f] of [[xg - 5, 0.3], [xg + 50, 0.7]]) {
      const v = Math.min(Math.max(q.a0 + f * (q.a1 - q.a0), yb + 20), y0 - 25);
      b.screw({ pos: [s * x, v, zt - T], dir: [0, 0, 1], through: T, receive: T, insertion: 33, type: 'structuralScrew5', label: 'top bearer–bench top (from below)' });
    }
    const y1 = yb + 30;
    b.block({ name: 'Gate stop', section: '28x45', groups: ['batten'], min: [Math.min(s * (xg + 24), s * (xg + 69)), y1, zt - T - 28], max: [Math.max(s * (xg + 24), s * (xg + 69)), y1 + 150, zt - T], remark: 'the open gate rests against it' });
    for (const dy of [30, 95]) b.screw({ pos: [s * (xg + 40), y1 + dy, zt - T - 28], dir: [0, 0, 1], through: 28, receive: T, insertion: 32, type: 'woodScrew', label: 'stop–top bearer' });
  }
  gripHole(A, { pos: [0, y0 - Dp + 60, H], L: T });
  b.end();
  const m = c.L > 1500 ? 4 : 3, u = xg - 140;
  for (let i = 0; i < m; i++) b.hardware({ id: 'hinge75', pos: [-u + (i * 2 * u) / (m - 1), y0 + 1, zt], n: [0, 0, -1], as: [1, 0, 0], hingeAxis: [1, 0, 0], group: 'top', leafId, size: [75, 35, 2], label: 'hinge 75', explanation: 'under the joint between the strip and the hinged top' });
}

/** Gate: stile, arm and knee brace in one plane, hinged on the upright; drawn turned out. */
function gate(c, s) {
  const { b, zt, xg, reach, y0 } = c, x0 = s * xg - T / 2, x1 = x0 + T, z1 = zt - T, z0 = z1 - GATE, ys = -T - 70, ye = y0 - reach;
  c.r = Math.min(ys - ye - 30, 380);
  b.begin('Gate', 'stile, arm and knee brace; turns flat against the wall');
  b.block({ name: 'Gate stile', section: '45x70', min: [x0, ys, z0], max: [x1, -T, z1] });
  b.block({ name: 'Gate arm', section: '45x70', min: [x0, ye, z1 - 70], max: [x1, ys, z1], chamfer: { direction: [0, -1, -1], size: 25 }, remark: 'wax the top edge' });
  for (const [dx, z] of [[-9, z1 - 50], [9, z1 - 20]]) b.screw({ pos: [s * xg + dx, -T, z], dir: [0, -1, 0], through: 70, receive: 200, insertion: 80, type: 'structuralScrew6', label: 'gate stile–arm (+ glue)' });
  b.glue(1);
  const fix = (receive, label) => ({ receive, insertion: 45, type: 'structuralScrew5', label });
  knee(b, { size: '45x70', corner: [x0, ys, z1 - 70], post: [0, 0, -1], beam: [0, -1, 0], n: [1, 0, 0], r: c.r, fastening: { a: 50, k: 45, spread: [-9, 9], post: fix(70, 'knee brace–gate stile'), beam: fix(70, 'knee brace–gate arm') } });
  b.end();
  // the pin on the inner edge: on the outer one the stile would jam against the upright
  for (const z of [z1 - 90, (z0 + z1) / 2, z0 + 60]) b.hardware({ id: 'hinge75', pos: [s * xg - (s * T) / 2, -T - 1, z], n: [-s, 0, 0], as: [0, 0, 1], hingeAxis: [0, 0, 1], group: `gate ${s}`, pin: [s * xg - (s * T) / 2, -T, z], size: [75, 35, 2], label: 'hinge 75', explanation: 'on the inner face of the gate: it folds inwards' });
}
