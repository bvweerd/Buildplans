// Recycling cabinet for the fractions a Swedish household sorts: every compartment has a tilting front that is a small tray
// with a bought 20 l bin in it. The bin lifts out to be emptied; tray and compartment are varnished, so they wipe clean.
// Carcass of glued pine, one or two compartments above each other, screwed to the wall.
import { anchorToWall, backBoards, fixedBoard, glued, pineFrame, PLINTH, plinthBoard, sidePanels, T, TB, wallRail } from '../blocks/pineCabinet.js';
import { cornerCleat, distribution } from '../blocks/basis.js';
import { dowelJoint } from '../blocks/dowel.js';
import { finishParameter, number } from '../blocks/parameters.js';
import { ownWeight, wallParameter } from '../blocks/wallHanging.js';
import { handleParameter, pull } from '../blocks/pull.js';

/** Bought sorting bin of 20 l: width × depth × height. */
const BIN = { w: 338, d: 246, h: 330 };
const WC = BIN.w + 2 * TB + 16, HC = 470;                  // compartment: room for the tray, and for the bin to tilt
const CH = 95, ANGLE = 40;                                  // height of the tray sides; opening angle: the bin comes out past the shelf above
/** Fractions in the order of use at home; the first n get a compartment. */
const FRACTIONS = ['food waste', 'plastic packaging', 'paper packaging', 'residual waste', 'metal', 'glass (clear and coloured)', 'newspapers', 'deposit bottles and batteries'];

export default {
  id: 'recyclingCabinet', name: 'Recycling cabinet with tilting fronts', sv: 'Källsorteringsskåp med lutande luckor', category: 'Storage', outside: false,
  description: 'Low cabinet of solid pine for waste sorting: every fraction has a front that tilts open with a bought 20 l bin in it.',
  parameters: [
    { id: 'fractions', label: 'Number of fractions', group: 'Layout', type: 'number', min: 2, max: 8, step: 1, defaultValue: 6, hint: 'Swedish homes sort food waste, packaging of paper, plastic, metal and glass, newspapers and residual waste' },
    { id: 'tiers', label: 'Compartments above each other', group: 'Layout', type: 'choice', defaultValue: '2', options: [{ value: '1', label: 'One row (bench height)' }, { value: '2', label: 'Two rows (sideboard height)' }] },
    number('depth', 'Depth', 340, 450, 360),
    wallParameter,
    finishParameter('lacquer'),
    handleParameter(),
  ],
  groups: () => ['planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const tiers = Number(p.tiers), cols = Math.max(1, Math.ceil(p.fractions / tiers));
    const W = cols * WC + (cols + 1) * T, H = PLINTH + T + tiers * (HC + T);
    const c = pineFrame(b, W, H, p.depth);
    Object.assign(c, { p, tiers, cols, x: (k) => -W / 2 + T + k * (WC + T), z: (t) => PLINTH + T + t * (HC + T) });
    carcass(c);
    backBoards(c);
    const kg = ownWeight(b);
    let n = 0;
    for (let t = tiers - 1; t >= 0; t--) for (let k = 0; k < cols; k++) tray(c, k, t, n++);
    finish(c, kg, ownWeight(b));
  },
};

/** Sides, bottom, shelf between the rows, top, partitions and wall rails. */
function carcass(c) {
  const { b, H, yF, yB, tiers, cols } = c;
  b.begin('Carcass', 'glued side panels, bottom, shelf and top with dowels, partitions, wall rails and a plinth');
  sidePanels(c);
  fixedBoard(c, { name: 'Bottom', z: PLINTH, extra: { visible: 'upper' } });
  if (tiers > 1) fixedBoard(c, { name: 'Fixed shelf', z: c.z(1) - T, extra: { visible: 'upper' } });
  fixedBoard(c, { name: 'Top', z: H - T, extra: { visible: 'upper' } });
  plinthBoard(c);
  for (let k = 1; k < cols; k++) {
    const x = c.x(k) - T / 2;
    for (let t = 0; t < tiers; t++) {
      const z0 = c.z(t), z1 = z0 + HC;
      glued(b, { name: 'Partition', min: [x - T / 2, yF, z0], max: [x + T / 2, yB, z1], along: 'z', extra: { visible: 'front' } });
      const ys = [0.15, 0.5, 0.85].map((f) => yF + f * (yB - yF));
      for (const [z, dz] of [[z0, -1], [z1, 1]]) dowelJoint(b, { at: ys.map((y) => [x, y, z]), dir: [0, 0, dz], L: 40, into: 10, seam: [[x, yF + 5, z], [x, yB - 5, z]], label: 'partition–shelf' });
    }
  }
  const spans = Array.from({ length: cols }, (_, k) => [c.x(k), c.x(k) + WC]);
  for (const [x0, x1] of spans) wallRail(c, { x0, x1, z: H - T - 69 });
  b.end();
  b.bending({ name: 'Top (someone sits or leans on it, 100 kg)', L: WC, t: T, w: yB - yF, P: 1000 });
}

/** Tray with the front: it turns on two hinges at the lower front edge and is held open by a stay. */
function tray(c, k, t, n) {
  const { b, A, yF, p } = c, x0 = c.x(k), z0 = c.z(t), zf = z0 + 2, mid = x0 + WC / 2;
  const front = { x0: x0 + 2, x1: x0 + WC - 2, z1: z0 + HC - 5 };               // room above: the wood moves
  const xa = x0 + 3, xb = x0 + WC - 3, len = BIN.d + 50;                 // tray floor behind the front
  b.newUnit();
  const what = FRACTIONS[n] ?? 'spare';
  const id = b.begin('Tilting door', 'front of glued boards; tray of 15 mm boards with low sides, a back lip and a cleat against the front');
  for (const q of distribution(zf, front.z1, 95, 0, 'equal')) A.block('Front board', '21x95', [front.x0, yF, q.a0], [front.x1, yF + T, q.a1], { rip: q.rip, ripCuts: q.rip ? 1 : 0, visible: 'front', glued: true, remark: 'glued into one panel' });
  b.glue(4);
  const y0 = yF + T, y1 = y0 + len;
  for (const q of distribution(y0, y1, 95, 0, 'equal')) A.block('Tray floor', '15x95', [xa, q.a0, zf], [xb, q.a1, zf + TB], { visible: 'upper', rip: q.rip, ripCuts: q.rip ? 1 : 0, glued: true });
  b.glue(2);
  // cleat in the corner: floor to front, without a screw in the face of the front
  const cl = cornerCleat(A, { name: 'Tray cleat', u0: xa + TB, u1: xb - TB, v: y0, side: 1, z: zf + TB + 33, outside: false, receive: T, label: 'tray cleat–front (+ glue)' });
  for (const x of [xa + 60, mid, xb - 60]) b.screw({ pos: [x, y0 + cl.b / 2, zf], dir: [0, 0, 1], through: TB, receive: 33, insertion: 20, type: 'woodScrew', label: 'tray floor–cleat (from below)' });
  for (const [x, s] of [[xa, 0], [xb - TB, 1]]) {
    A.block('Tray side', '15x95', [x, y0, zf + TB], [x + TB, y1, zf + TB + CH]);
    for (const y of [y0 + 70, y0 + len / 2 + 30, y1 - 30]) b.screw({ pos: [x + TB / 2, y, zf], dir: [0, 0, 1], through: TB, receive: CH, insertion: 25, type: 'woodScrew', label: 'tray floor–side (from below)' });
    // the stay runs from the tray side to the partition
    b.hardware({ id: 'tiltStay', count: s ? 0 : 1, pos: [s ? x + TB : x, y1 - 30, zf + TB + CH - 15], n: [s ? 1 : -1, 0, 0], as: [0, 1, 0], size: [40, 15, 2], label: 'stay', explanation: `stops the front at ${ANGLE}°` });
  }
  A.block('Tray back lip', '15x69', [xa + TB, y1 - TB, zf + TB], [xb - TB, y1, zf + TB + 69]);
  for (const x of [xa + 60, xb - 60]) b.screw({ pos: [x, y1 - TB / 2, zf], dir: [0, 0, 1], through: TB, receive: 69, insertion: 25, type: 'woodScrew', label: 'tray floor–back lip (from below)' });
  // the bought bin (shown, not made): part of the tray, for it tilts out with it
  const bx = mid - BIN.w / 2, by = y0 + 30;
  b.cladding({ name: 'Sorting bin', poly: [[bx, by, zf + TB], [bx + BIN.w, by, zf + TB], [bx + BIN.w, by + BIN.d, zf + TB], [bx, by + BIN.d, zf + TB]], n: [0, 0, 1], as: [1, 0, 0], t: BIN.h, colour: ['#6f8f5a', '#d8b13a', '#4f7fae', '#6b6b6b'][n % 4], kg: 0 });
  pull(b, { pos: [mid, yF, front.z1 - 45], n: [0, -1, 0], as: [1, 0, 0] });
  b.end();
  // hinges in the 2 mm gap under the front, the knuckle at the front edge
  for (const x of [x0 + 70, x0 + WC - 70]) b.hardware({ id: 'hinge75', leafId: id, group: `compartment ${n + 1}`, pos: [x, yF + 18, zf - 2], n: [0, 0, 1], as: [1, 0, 0], hingeAxis: [1, 0, 0], pin: [x, yF, zf - 2], size: [75, 35, 2], label: 'hinge 75', explanation: 'under the front, one leaf let into the shelf, the other on the tray' });
  b.article('sortingBin', 1, `20 l, ${BIN.w} × ${BIN.d} × ${BIN.h} mm, one per front`);
  if (k === 0 && t === 0 && p.depth - TB < T + len + 5) b.message('error', 'Too shallow for the bin and its tray.');
  c.what = c.what ?? [];
  c.what.push(what);
}

function finish(c, kg, total) {
  const { p, b, W, H, D, yF, cols, tiers } = c, hf = HC - 4;
  const arm = Math.round(hf * Math.sin((ANGLE * Math.PI) / 180));
  anchorToWall(c, { wall: p.wall, z: H - T - 34.5, xs: [c.x(0) + WC / 2, c.x(cols - 1) + WC / 2], kg: Math.min(kg, total), arm, what: 'a child of 25 kg leaning on an open front' });
  b.size('front', [-W / 2, 0, H], [W / 2, 0, H], 'h', 'upper', 0);
  b.size('front', [-W / 2, 0, 0], [-W / 2, 0, H], 'v', 'left', 0);
  b.size('front', [c.x(0), 0, c.z(0)], [c.x(0) + WC, 0, c.z(0)], 'h', 'lower', 0);
  b.size('side', [0, yF, H], [0, 0, H], 'h', 'upper', 0);
  b.infoLine('Outside dimension (W × D × H)', `${W} × ${D} × ${H} mm`);
  b.infoLine('Compartments', `${cols * tiers}, each ${WC} × ${HC} mm for a bin of ${BIN.w} × ${BIN.d} × ${BIN.h} mm`);
  b.infoLine('Fractions (from the top left)', c.what.join(', '));
  if (cols * tiers > p.fractions) b.infoLine('Spare compartment', 'for bags, batteries or deposit bottles');
  b.message('info', 'Measure your bins before you build. Line the food-waste bin with the paper bag from your municipality and keep it where you can air it; empty it at least twice a week.');
  b.message('info', 'Varnish the trays and the compartments three times, also the end grain: then spills wipe off. A front lifts out of the way no further than its stay allows; an open front is not a step.');
  b.step('Glue the panels for sides, bottom, shelf, top, partitions and fronts; let them dry overnight, sand flat and cut to size.');
  b.step('Glue bottom, shelf, partitions, top, wall rails and plinth between the sides with dowels; clamp and check every compartment for square. Screw the back boards on from behind.');
  b.step('Trays: screw the cleat to the back of the front, then screw the floor to cleat, sides and back lip from below. All screws are inside or underneath.');
  b.step(`Let the hinges into the shelf under each front, screw them on and hang the tray; adjust until the gaps are even. Screw on the stays so the front stops at ${ANGLE}°, and fit the handles. Try it with a bin: it has to come out past the shelf above.`);
  b.step('Varnish, screw the cabinet to the wall through a wall rail, and put in the bins.');
}
