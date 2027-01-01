// Baker's table: a heavy glued top at kneading height with an overhang at the front and a raised edge at the rear, flour bins
// that slide out over a slatted shelf, and a cupboard with racks: open for loaves, or closed and warmed for proofing.
// Proofing at 26–28 °C (thefreshloaf.com, hackaday.com 2024-09-25, read 2027-01-01). The heat source is bought complete.
import { parseSize } from '../../core/catalogue.js';
import { axes, distribution } from '../../blocks/basis.js';
import { boardBox, boxBoards, liftLid } from '../../blocks/boardBox.js';
import { postLath } from '../../blocks/lathShelf.js';
import { END } from '../../blocks/panTable.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { boxShape, roundShape } from '../../blocks/roundShape.js';
import { SLOTS, workTable } from '../../blocks/workTable.js';
import { handleParameter, pull } from '../../blocks/pull.js';

const OVER = 60, SHELF = 150, SLAT = 28, TRAY = 475, P = 45, T = 21;   // overhang; low rails; slat; width between the posts
const LATH = 45, LT = 22, HEAT = 170, STEP = 150, BIN = 354;            // rack laths; first rack above the heater; rack pitch; bin inside
const proof = (/** @type {any} */ p) => p.cupboard === 'proof';

export default {
  id: 'breadTable', name: 'Baker\'s table with proofing cupboard', sv: 'Bakbord med jässkåp', category: 'Kitchen & dining', outside: false,
  description: 'Heavy kneading table for bread and buns: glued top with an overhang to clamp your mill on, a raised edge that keeps the flour off the floor, flour bins that slide out and a cupboard with racks for dough and loaves.',
  parameters: [
    number('length', 'Length', 1300, 2000, 1500, { step: 50 }),
    number('depth', 'Depth of the top', 650, 800, 700, { step: 50 }),
    number('height', 'Height of the top', 780, 950, 860, { hint: 'for kneading: level with your wrist when your arm hangs down, lower than a kitchen worktop' }),
    { id: 'cupboard', label: 'Cupboard', group: 'Layout', type: 'choice', defaultValue: 'proof', options: [{ value: 'proof', label: 'proofing cupboard with a door, warmed' }, { value: 'racks', label: 'open, with racks for loaves' }] },
    { id: 'side', label: 'Cupboard at the', group: 'Layout', type: 'choice', defaultValue: 'right', options: [{ value: 'right', label: 'right' }, { value: 'left', label: 'left' }] },
    { id: 'edge', label: 'Raised edge at the rear', group: 'Options', type: 'tick', defaultValue: true },
    { ...boxBoards('door and front frame are always planed; turn the planed side to where you see it'), defaultValue: '22x120' },
    finishParameter('none'),
    handleParameter(),
  ],
  groups: () => ['structural', 'planed', 'panel', 'batten'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const X = p.length / 2 - 40, Y = p.depth / 2 - OVER, H = p.height;
    const W = workTable(b, { X, Y, H, over: OVER, overU: 40, shelf: SHELF, name: 'Table top' });
    const t = parseSize(p.board).t, u1 = X - END - 6, wide = TRAY + 2 * (P + t), m = p.side === 'left' ? -1 : 1, z0 = SHELF + SLAT;
    const k = { b, p, X, Y, H, t, u1, wide, m, z0, room: W.zt - 95 - 4 - z0 };
    if (p.edge) rearEdge(k);
    cupboard(k); bins(k); report(k);
  },
};

/** Board against the rear of the top, screwed from behind. */
function rearEdge({ b, p, Y, H }) {
  const x = p.length / 2, y = Y + OVER, n = Math.ceil(p.length / 250);
  b.block({ name: 'Rear edge', section: '21x118', min: [-x, y, H - 45], max: [x, y + T, H + 73], remark: 'keeps flour and dough on the table; round over the top edges' });
  for (let i = 0; i < n; i++) b.screw({ pos: [-x + 60 + (i * (p.length - 120)) / (n - 1), y + T, H - 22 + (i % 2 ? 9 : -9)], dir: [0, -1, 0], through: T, receive: 90, insertion: 35, type: 'woodScrew', label: 'rear edge–table top (from behind, + glue)' });
  b.glue(3);
}

/** Cupboard on the slatted shelf: a box on its side, open at the front, with a planed front frame, racks on laths and a door. */
function cupboard(k) {
  const { b, p, Y, t, u1, wide, m, z0, room } = k, xc = m * (u1 - wide / 2), x = wide / 2, deep = 2 * Y - T, Hi = room - 2 * t;
  // u from front to rear, v across
  const A = axes(b, { o: [xc, T / 2, 0], u: [0, 1, 0], v: [1, 0, 0] }), size = p.board;
  b.newUnit();
  b.begin('Cupboard', 'boards screwed from the inside to four posts, open at the front; racks on laths');
  const B = boardBox(A, { X: deep / 2, Y: x, z0, H: Hi, size, ends: [false, true], flush: true, name: 'Cupboard' });
  for (const q of distribution(-deep / 2, deep / 2, parseSize(size).w, 0, 'equal')) {
    A.block('Cupboard top board', size, [q.a0, -x, B.top], [q.a1, x, B.top + t], { rip: q.rip, ripCuts: q.rip ? 1 : 0 });
    for (const d of [-1, 1]) for (const f of [0.2, 0.8]) A.screw([q.a0 + f * (q.a1 - q.a0), d * (x - t / 2), B.top + t], [0, 0, -1], { through: t, receive: 90, insertion: 28, type: 'woodScrew', label: 'cupboard top–side' });
  }
  const C = axes(b, { o: [xc, -Y, 0] }), zt = B.top + t, pw = P + t, xi = TRAY / 2;
  for (const s of [-1, 1]) {
    C.block('Front stile', '21x69', [s * x, 0, z0], [s * xi, T, zt], { rip: pw, ripCuts: 1, visible: 'front', remark: 'covers the ends of the boards' });
    for (const z of [0.08, 0.36, 0.64, 0.92].map((f) => B.zb + f * Hi)) C.screw([s * (xi + P / 2 - 6), T + P, z], [0, -1, 0], { through: P, receive: T, insertion: 15, type: 'woodScrew', label: 'post–front stile (from inside, + glue)' });
  }
  b.glue(2);
  const first = proof(p) ? HEAT : STEP, n = Math.max(1, Math.floor((Hi - first - 110) / STEP) + 1), zs = Array.from({ length: n }, (_, i) => B.zb + first + i * STEP);
  for (const z of zs) for (const s of [-1, 1]) postLath(C, { name: 'Rack lath', size: '22x95', rip: LATH, u: s * xi, s, z, v: [T, 2 * Y - t], at: [T + P / 2, 2 * Y - t - P / 2], receive: P, label: 'rack lath–post (+ glue)' });
  b.end();
  for (const z of zs) rack(k, C, z, xi, 2 * Y - t);
  Object.assign(k, { C, xi, Hi, zt, n, x, xc, zs, zb: B.zb, deep });
  if (proof(p)) { door(k); heater(k); }
}

/** Loose rack: slats across on two battens; it slides out like an oven tray. */
function rack({ b }, C, z, xi, yr) {
  b.begin('Rack', 'slats on two battens between the laths; it slides out like an oven tray');
  const y0 = T + 2, y1 = yr - 4, xb = xi - LT - 30;
  for (const s of [-1, 1]) C.block('Rack batten', '28x45', [Math.min(s * xb, s * (xb - 45)), y0, z - 28], [Math.max(s * xb, s * (xb - 45)), y1, z], { groups: ['batten'], loose: true, remark: 'runs between the laths' });
  const gap = 42, n = Math.round((y1 - y0 + gap) / (45 + gap)), g = (y1 - y0 - n * 45) / (n - 1);
  for (let i = 0; i < n; i++) {
    const y = y0 + i * (45 + g);
    C.block('Rack slat', '28x45', [-xi + 2, y, z], [xi - 2, y + 45, z + 28], { groups: ['batten'], visible: 'upper', loose: true, remark: 'sand smooth, edges rounded' });
    for (const s of [-1, 1]) for (const d of [-9, 9]) C.screw([s * (xb - 22) + d, y + 22 + d, z - 28], [0, 0, 1], { through: 28, receive: 28, insertion: 21, type: 'woodScrew', label: 'rack batten–slat (from below)' });
  }
  b.end();
}

/** Door over the front frame: boards glued to one panel, two ledges inside, hinges on its edge. */
function door(k) {
  const { b, C, x, xi, z0, zt, m, xc } = k, za = z0 + 3, zb = zt - 3, h = zb - za, s = m;             // hinges at the outer end of the table
  const id = b.begin('Cupboard door', 'upright boards glued to one panel, two ledges inside, hinges on the edge');
  const rows = distribution(-x + 1, x - 1, 118, 0, 'equal'), zl = [za + 50, zb - 93];
  for (const q of rows) C.block('Door board', '21x118', [q.a0, -T, za], [q.a1, 0, zb], { rip: q.rip, ripCuts: q.rip ? 1 : 0, visible: 'front', glued: true });
  b.glue(rows.length - 1);
  const e = xi - LT - 20;
  for (const z of zl) {
    C.block('Door ledge', '21x43', [-e, 0, z], [e, T, z + 43], { remark: 'keeps the door flat; slotted holes, no glue' });
    for (const q of rows) { const lo = Math.max(q.a0, -e) + 16, hi = Math.min(q.a1, e) - 16; if (hi > lo) for (const [u, d] of [[lo, -8], [hi, 8]]) C.screw([u, T, z + 21 + d], [0, -1, 0], { through: T, receive: T, insertion: 14, type: 'woodScrew', label: 'ledge–door (from inside)' }); }
  }
  pull(b, { pos: C.p(-s * (x - 45), -T, za + h * 0.62), n: [0, -1, 0], as: [0, 0, 1] });
  b.end();
  for (const z of [za + 75, zb - 75]) b.hardware({ id: 'hinge75', leafId: id, pos: [xc + s * x, C.p(0, 0, 0)[1], z], n: [s, 0, 0], as: [0, 0, 1], hingeAxis: [0, 0, 1], pin: [xc + s * x, C.p(0, 0, 0)[1], z], size: [75, 36, 3], label: 'hinge 75', explanation: 'one leaf on the edge of the door, the other on the edge of the front stile' });
  b.hardware({ id: 'magnetCatchSmall', pos: C.p(-s * xi, T / 2, za + h * 0.62), n: [s, 0, 0], as: [0, 0, 1], size: [40, 15, 14], label: 'magnetic catch', explanation: 'on the edge of the front stile, plate on the door' });
  k.doorH = h;
}

/** The bought heater on the bottom, holes for air and cable, sensor on the lowest rack. */
function heater(k) {
  const { b, C, xi, x, zb, zt, zs, Y, t, Hi, deep } = k, y = 2 * Y - t - 130;
  roundShape(b, 'Tube heater 45–60 W', C.p(-170, y, zb + 65), 0, 20, 340, '#d9dcdf');
  for (const s of [-1, 1]) boxShape(b, 'Foot of the heater', C.p(s * 140 - 8, y - 30, zb), C.p(s * 140 + 8, y + 30, zb + 45), '#55595e');
  boxShape(b, 'Thermostat sensor', C.p(-20, 90, zs[0] + 28), C.p(20, 110, zs[0] + 38), '#3a3f44');
  b.article('tubeHeater', 1, 'on its own feet on the bottom, screwed down; nothing within 100 mm above it');
  b.article('plugThermostat', 1, 'sensor on the lowest rack; switches the heater, set to 27 °C');
  for (const [u, z] of [[-xi + 60, zb + 40], [xi - 60, zb + 40], [-xi + 60, zb + Hi - 40], [xi - 60, zb + Hi - 40]]) C.hole([u, 2 * Y, z], [0, -1, 0], { d: 20, L: t, label: 'ventilation hole Ø20; one of the lower ones also takes the cable' });
  // loss through the boards (pine 21 mm with air films: U ± 3.2 W/m²K) from 20 to 28 °C
  const area = (2 * (2 * x * deep) + 2 * (2 * x + deep) * (zt - zb)) / 1e6;
  k.watt = Math.ceil((area * 3.2 * 8) / 5) * 5;
}

/** Flour bins beside the cupboard: boxes with a lid that slide out over the slats. */
function bins(k) {
  const { b, p, Y, u1, wide, m, z0, t } = k, free = 2 * u1 - wide - 12, n = Math.max(1, Math.floor(free / 250)), w = Math.min(320, (free - (n - 1) * 12) / n);
  for (let i = 0; i < n; i++) {
    const xc = -m * (u1 - w / 2 - i * (w + 12)), A = axes(b, { o: [xc, 0, 0] });
    b.newUnit();
    b.begin('Flour bin', 'boards screwed from the inside through the corner posts, bottom from below');
    const B = boardBox(A, { X: w / 2, Y: Y - 2, z0, H: BIN, size: p.board, low: 45, name: 'Bin' });
    pull(b, { pos: A.p(0, -Y + 2, B.top - 70), n: [0, -1, 0], as: [1, 0, 0] });
    b.end();
    liftLid(A, { X: w / 2, Y: Y - 2, xi: B.xi, yi: B.yi, z: B.top, size: p.board, over: 4, name: 'Bin lid', handle: false });
    b.hardware({ id: 'woodKnob', pos: A.p(0, 0, B.top + t), n: [0, 0, 1], as: [1, 0, 0], size: [40, 40, 30], label: 'wooden knob' });
  }
  const litre = ((w - 2 * t) * (2 * Y - 4 - 2 * t) * (BIN - 50)) / 1e6;
  Object.assign(k, { bins: n, flour: Math.floor(litre * 0.55) });
}

function report(k) {
  const { b, p, X, Y, H, n, xi, zs, bins: nb, flour, deep } = k, r = Math.round, rear = p.edge ? T : 0;
  b.bending({ name: 'Top between the bearers (leaning with both hands)', L: 500, t: 45, w: 270, P: 1000 });
  b.bending({ name: 'Front of the top (100 kg on the overhang)', L: OVER + 45, t: 45, w: 89, kind: 'cantilever', P: 1000 });
  b.bending({ name: 'Rack slat (a loaf and a stone plate)', L: 2 * xi - 4, t: 28, w: 45, P: 80 });
  b.tilt({ name: 'leaning on the front edge', P: 500, armLoad: OVER, armWeight: Y });
  if (proof(p)) {
    b.message('warning', 'Fire: use only a complete tube heater with CE mark that is made for closed spaces, at most 60 W, with its own feet, a guard and an over-temperature cut-out. Never a loose bulb, a heating wire or a heating mat under cloth. Screw it down and keep cloths, paper and flour off it.');
    b.message('warning', 'Plug it into a socket with an earth-leakage switch, with a smoke alarm in the room, and only when you are at home and awake. Pull the plug when the dough is out. Keep the water away from plug and thermostat, and do not set more than 35 °C.');
    b.message('info', 'Dough dries out in the warm air: cover it, or set a shallow dish of water on the lowest rack, never above the heater. Leave the door open after use until the wood is dry, so no mould grows.');
  }
  b.message('info', 'Leave the top bare: scrape it with a dough scraper, wipe it with a damp cloth and let it dry. No soap, no soaking. A little food-safe oil once a year is enough.');
  b.message('info', 'Keep the flour in its paper sack in the bin, or in a food-safe bucket, and brush the bin out before you put in the next: old flour attracts moths and beetles.');
  b.infoLine('Outside dimension (W × D × H)', `${p.length} × ${p.depth + rear} × ${H + (p.edge ? 73 : 0)} mm`);
  b.infoLine('Racks', `${n} loose racks of ${r(2 * xi)} × ${r(deep)} mm, ${STEP - 28 - 28} mm free above each; an oven tray of 465 mm wide slides in too`);
  b.infoLine('Flour bins', `${nb} × ± ${flour} kg of flour`);
  if (k.watt) b.infoLine('Heat needed', `± ${k.watt} W to keep 28 °C in a kitchen of 20 °C`);
  b.step('Cut the legs and rails; drill the bolt holes in the long rails and legs together. Bolt them, screw the end rails on and check the diagonals. Screw the bearers between the long rails and the slats on their cleats.');
  b.step('Rip the boards of the top to equal width and glue them with water-resistant glue (D3), heart side alternately up and down. Plane or sand flat, and round over the edges.');
  b.step(SLOTS);
  if (p.edge) b.step('Glue and screw the rear edge against the rear of the top, from behind, so no crumbs fall between them.');
  b.step('Cupboard: screw the boards to the four posts from the inside, then bottom and top. Glue on the two front stiles, which hide the board ends. Screw the rack laths to the posts, level in pairs.');
  b.step('Racks: lay the battens in a jig, screw the slats on from below, sand them and round every edge. Try whether they slide easily.');
  b.step('Flour bins: screw the short ends on two corner posts each from the inside, flat on the bench, then the long sides, also from the inside; the bottom from below and the handle on the front. Rub candle wax on the slats, so the bins slide.');
  if (proof(p)) {
    b.step('Glue the door boards on a flat floor and screw on the ledges. Fix hinges, handle and magnet; the door closes against the front frame.');
    b.step('Drill the four ventilation holes in the rear. Screw the heater by its feet on the bottom, feed the cable through a lower hole and lay the sensor on the lowest rack. Let it run empty for two hours under your eyes and measure the temperature on every rack before you use it.');
  }
  b.size('front', [-p.length / 2, 0, 0], [p.length / 2, 0, 0], 'h', 'lower', 0);
  b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
  b.size('front', [X, 0, k.zb], [X, 0, zs[0]], 'v', 'right', 0);
  b.size('side', [0, -Y - OVER, 0], [0, Y + OVER + rear, 0], 'h', 'lower', 0);
}
