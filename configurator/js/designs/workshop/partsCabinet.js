// Cabinet with small drawers for screws and parts: upright partitions with runner laths, and drawers that slide on their bottom.
import { dowelJoint } from '../../blocks/dowel.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { backBoards, fixedBoard, glued, pineFrame, sidePanels, T, TB, wallRail } from '../../blocks/pineCabinet.js';
import { ownWeight, wallCheck, wallParameter, wallPositions } from '../../blocks/wallHanging.js';

const RUN = { w: 27, h: 15 }, PLY = 9, D = 251;             // runner lath flat; drawer bottom; outside depth: 2 × 118 + the back
/** Drawer fronts: board of the sides and the height they get. */
const FRONTS = { 69: { side: '15x69', h: 43 }, 95: { side: '15x69', h: 69 }, 118: { side: '15x95', h: 91 } };

export default {
  id: 'partsCabinet', name: 'Small-parts cabinet with drawers', sv: 'Sortimentsskåp med lådor', category: 'Workshop', outside: false,
  description: 'Wall cabinet full of small wooden drawers for screws, plugs, hinges and fittings. The drawers slide on their own bottom, without runners to buy.',
  parameters: [
    { id: 'columns', label: 'Drawers side by side', group: 'Dimensions', type: 'number', min: 2, max: 6, step: 1, defaultValue: 4 },
    { id: 'rows', label: 'Drawers above each other', group: 'Dimensions', type: 'number', min: 3, max: 9, step: 1, defaultValue: 5 },
    number('drawerWidth', 'Width of a drawer', 110, 240, 150, { step: 5 }),
    { id: 'front', label: 'Height of the fronts', group: 'Dimensions', type: 'choice', defaultValue: '95', options: Object.keys(FRONTS).map((value) => ({ value, label: `${value} mm` })) },
    { id: 'load', label: 'Weight per drawer', group: 'Load', type: 'number', unit: 'kg', min: 1, max: 6, step: 0.5, defaultValue: 2.5, hint: 'a box of 200 screws 5 × 60 weighs 1.3 kg' },
    wallParameter, finishParameter('furnitureOil'),
  ],
  groups: () => ['planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const fh = Number(p.front), step = fh + 3, cw = p.drawerWidth, pitch = cw + T, W = p.columns * pitch + T, H = 2 * T + p.rows * step + 2;
    const c = pineFrame(b, W, H, D), cells = Array.from({ length: p.columns }, (_, i) => -W / 2 + T + i * pitch);
    const k = { p, b, c, fh, step, cw, cells, H };
    fixedBoard(c, { name: 'Bottom', z: 0 });
    partitions(k);
    b.begin('Top with wall rail', 'pieces of rail with dowels under the top, between the partitions');
    fixedBoard(c, { name: 'Top', z: H - T, extra: { visible: 'upper' } });
    for (const x of cells) wallRail(c, { x0: x, x1: x + cw, z: H - T - 69, hung: true });
    b.end();
    for (const s of [-1, 1]) {
      b.begin('Side with runners', 'laths screwed on while it lies flat');
      sidePanels(c, 0, [s]);
      runners(k, s < 0 ? cells[0] : cells[cells.length - 1], s < 0 ? 0 : 1);
      b.end();
    }
    backBoards(c, 0);
    b.begin('Drawer', 'sides dowelled to the front, bottom of plywood glued and screwed on from below', { perKind: true });
    for (const x of cells) for (let i = 0; i < p.rows; i++) drawer(k, x, T + i * step);
    b.end();
    finish(k);
  },
};

/** Partitions, each with its laths on both sides: screwed on while it lies flat, a cell is too narrow for a screwdriver. */
function partitions(k) {
  const { b, c, cells, H } = k;
  for (const [i, x] of cells.slice(1).entries()) {
    b.begin('Partition with runners', 'laths screwed on both sides while it lies flat');
    glued(b, { name: 'Partition', min: [x - T, c.yF, T], max: [x, c.yB, H - T], along: 'z' });
    for (const [z, d] of [[T, -1], [H - T, 1]]) dowelJoint(b, { at: [0.12, 0.37, 0.63, 0.88].map((f) => [x - T / 2, c.yF + f * (c.yB - c.yF), z]), dir: [0, 0, d], L: 40, into: 13, seam: [[x - T / 2, c.yF + 5, z], [x - T / 2, c.yB - 5, z]], label: 'partition–top/bottom' });
    runners(k, cells[i], 1);
    runners(k, x, 0);
    b.end();
  }
}

/** Runner laths on the left (s = 0) or the right (1) side of the cell from x. */
function runners({ p, b, c, step, cw }, x, s) {
  const xa = s ? x + cw - RUN.w : x, y1 = c.yB - T - 2;
  for (let i = 0; i < p.rows; i++) {
    const z = T + i * step;
    b.block({ name: 'Runner lath', section: '15x27', min: [xa, c.yF + 2, z], max: [xa + RUN.w, y1, z + RUN.h], remark: 'wax the top' });
    for (const y of [c.yF + 35 + s * 14, y1 - 45 + s * 14]) b.screw({ pos: [s ? x + cw - RUN.w : x + RUN.w, y, z + RUN.h / 2], dir: [s ? 1 : -1, 0, 0], through: RUN.w, receive: T, insertion: 14, type: 'woodScrew', label: 'runner lath–side (+ glue)' });
    b.glue(1);
  }
}

/** One drawer in the cell from x at height z (underside of its laths). */
function drawer({ b, c, fh, cw, p }, x, z) {
  const f = FRONTS[p.front] ?? FRONTS[95], a = x + 1, e = x + cw - 1, y0 = c.yF, y1 = c.yB - T - 5, z0 = z + RUN.h, zs = z0 + PLY, mid = x + cw / 2, o = { loose: 'slides on the runner laths' };
  const cut = f.h < Number(f.side.split('x')[1]) ? { rip: f.h, ripCuts: 1 } : {};
  b.newUnit();
  b.block({ name: 'Drawer front', section: `21x${fh}`, min: [x - T / 2 + 1.5, y0 - T, z + 1], max: [x + cw + T / 2 - 1.5, y0, z + 1 + fh], visible: 'front', remark: 'round over the edges', ...o });
  for (const s of [0, 1]) {
    const xa = s ? e - 15 : a;
    b.block({ name: 'Drawer side', section: f.side, min: [xa, y0, zs], max: [xa + 15, y1, zs + f.h], ...cut, ...o });
    dowelJoint(b, { at: [0.25, 0.75].map((g) => [xa + 7.5, y0, zs + g * f.h]), dir: [0, -1, 0], d: 6, L: 30, into: 12, seam: [[xa + 7.5, y0, zs + 3], [xa + 7.5, y0, zs + f.h - 3]], label: 'drawer side–front' });
    for (const g of [0.25, 0.75]) b.screw({ pos: [s ? e : a, y1 - 7.5, zs + g * f.h], dir: [s ? -1 : 1, 0, 0], through: 15, receive: cw - 40, insertion: 25, type: 'woodScrew', label: 'drawer side–back (+ glue)' });
  }
  b.block({ name: 'Drawer back', section: f.side, min: [a + 15, y1 - 15, zs], max: [e - 15, y1, zs + f.h], ...cut, ...o });
  b.sheet({ name: 'Drawer bottom', kind: 'plywood', thickness: PLY, min: [a, y0, z0], max: [e, y1, zs], remark: 'slides on the laths: sand and wax it', ...o });
  for (const s of [0, 1]) for (const g of [0.2, 0.75]) b.screw({ pos: [s ? e - 7.5 : a + 7.5, y0 + g * (y1 - y0), z0], dir: [0, 0, 1], through: PLY, receive: f.h, insertion: 20, type: 'woodScrew', label: 'drawer bottom–side (from below, + glue)' });
  b.glueSeamLine([a + 20, y0, z0 + PLY / 2], [e - 20, y0, z0 + PLY / 2]);
  b.glue(3);
  b.hardware({ id: 'woodKnob', pos: [mid, y0 - T, z + 1 + fh / 2], n: [0, -1, 0], as: [1, 0, 0], size: [40, 40, 2], colour: '#c9a26b', label: 'knob' });
}

function finish({ p, b, c, cells, cw, H, fh }) {
  const n = p.columns * p.rows, W = c.W, rail = H - T - 34;
  // one screw per column at most, on the studs
  const { xs, short } = wallPositions(2 * c.xi, p.wall, { margin: 40, taken: cells.slice(1).map((x) => x - T / 2), clear: 28 });
  for (const x of xs) for (const dz of [-17, 17]) b.hole({ pos: [x, c.yB - T, rail + dz], dir: [0, 1, 0], d: 7, L: T + TB, label: 'wall screw through the wall rail' });
  const own = ownWeight(b), kg = own + n * p.load;
  wallCheck(b, { kg, e: D * 0.55, h: rail - 17, top: 2 * xs.length, all: 2 * xs.length, wall: p.wall, short });
  b.infoLine('Room for', `${n} drawers, inside ${Math.round(cw - 32)} × ${D - TB - T - 20} × ${(FRONTS[p.front] ?? FRONTS[95]).h} mm`);
  b.infoLine('Outside dimension (W × D × H)', `${Math.round(W)} × ${D + T} × ${Math.round(H)} mm`);
  b.infoLine('Weight when full', `± ${Math.round(kg)} kg`);
  b.message('info', 'Put a drawer stop, a small turning lath, on the rear of drawers you pull out often, and stick a sample of the content on every front.');
  b.message('info', 'Saw all parts of one size in one go against a stop block: with this many drawers that saves more time than anything else.');
  b.size('front', [-W / 2, 0, H], [W / 2, 0, H], 'h', 'upper', 0);
  b.size('front', [-W / 2, 0, 0], [-W / 2, 0, H], 'v', 'left', 0);
  b.size('front', [W / 2, 0, T + 1], [W / 2, 0, T + 1 + fh], 'v', 'right', 0);
  b.size('side', [0, -D - T, H], [0, 0, H], 'h', 'upper', 0);
  b.step('Glue the sides, partitions, top and bottom, and saw them exactly square.');
  b.step('Screw the runner laths on the sides and partitions while they lie flat, all against the same marking stick.');
  b.step('Glue the pieces of wall rail with dowels under the top. Glue the partitions between bottom and top, then push both sides on the dowels. Check the diagonals and screw the back boards on.');
  b.step('Saw the drawer parts in series. Dowel the sides to the fronts, screw the back between them and the bottom under them.');
  b.step('Fit each drawer with 1 mm play on each side, wax the laths and the bottoms and screw on the knobs.');
  b.step('Hang the cabinet empty: screw it to the wall through the wall rail, then slide the drawers in.');
}
