// Router table: a sheet top (it has to be flat and to keep a rebate for the insert plate) on a grid of rails that carries the
// plate on all four sides, and a fence of the same sheet with sliding faces and a dust box behind the bit.
import { axes, cornerCleat } from '../blocks/basis.js';
import { finishParameter, number } from '../blocks/parameters.js';
import { stand } from '../blocks/stand.js';

const T = 18, PLATE = { l: 306, w: 229, t: 10 }, LIP = 15;   // birch plywood; common insert plate; rebate the plate rests on
const OV = 40, GRID = '45x70', FACE = 100;                   // overhang (clamps); rails; height of the fence
const PLY = { kind: 'birchPlywood', thickness: T };

export default {
  id: 'routerTable', name: 'Router table', sv: 'Fräsbord', category: 'Workshop', outside: false,
  description: 'Router table with a flat plywood top on a grid of rails, an opening for a common insert plate, a fence with sliding faces and dust port, and a no-volt switch within reach.',
  parameters: [
    { id: 'base', label: 'Base', group: 'Construction', type: 'choice', defaultValue: 'floor', options: [{ value: 'floor', label: 'On the floor, with lower shelf' }, { value: 'bench', label: 'Low, to clamp on a workbench' }] },
    number('length', 'Length', 800, 1100, 900),
    number('width', 'Width', 560, 700, 600),
    number('height', 'Height', 800, 1000, 900, { isVisible: (p) => p.base === 'floor', hint: '50–100 mm above the wrist, so you see the bit' }),
    { id: 'port', label: 'Dust port for a hose of', group: 'Options', type: 'choice', defaultValue: '58', options: [{ value: '38', label: '38 mm (small shop vacuum)' }, { value: '58', label: '58 mm (shop vacuum)' }] },
    finishParameter('furnitureOil'),
  ],
  groups: () => ['structural', 'planed', 'panel'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const floor = p.base === 'floor', H = floor ? p.height : 420, X = p.length / 2 - OV, Y = p.width / 2 - OV, hp = H - T;
    const st = stand(b, { X, Y, zTop: hp, levels: [floor ? { z: 150, name: 'bottom rail', shelf: true } : { z: 0, name: 'bottom rail', shelf: false }] });
    const xo = PLATE.l / 2 - LIP, yo = PLATE.w / 2 - LIP;    // half of the opening
    // slots for the fence bolts: between the grid and the corner cleats
    const c = { p, b, H, X, Y, hp, st, floor, xo, yo, xs: (xo + 45 + st.xInner - 21) / 2, slot: [55, st.yInner - 21 - 14], cleats: /** @type {Record<number, any[]>} */ ({}) };
    c.cleats = longCleats(c);
    grid(c);
    topSheet(c);
    fence(c);
    machine(c);
    finishTable(c);
  },
};

/** Corner cleats on the long top rails, before the grid: its trimmers leave no room for the screwdriver. */
function longCleats({ b, hp, st, xo }) {
  const A = axes(b), on = (/** @type {number} */ s) => [[-st.xInner, -xo - 45], [-xo, xo], [xo + 45, st.xInner]].map(([u0, u1]) => ({ u0, u1, k: cornerCleat(A, { name: 'Top corner cleat', u0, u1, v: s * st.yInner, side: -s, z: hp, outside: false, receive: 45, label: 'corner cleat–rail (+ glue)' }) }));
  return { [-1]: on(-1), 1: on(1) };
}

/** Two cross rails and two trimmers around the opening, flush with the top rails. */
function grid({ b, Y, hp, st, xo, yo }) {
  const z0 = hp - 70;
  b.begin('Grid', 'two cross rails with two trimmers between them: made on the bench, there is no room for the screwdriver between the rails');
  for (const s of [-1, 1]) {
    b.block({ name: 'Cross rail', section: GRID, min: [s < 0 ? -xo - 45 : xo, -st.yInner, z0], max: [s < 0 ? -xo : xo + 45, st.yInner, hp] });
  }
  for (const sy of [-1, 1]) {
    b.block({ name: 'Trimmer', section: GRID, min: [-xo, sy < 0 ? -yo - 45 : yo, z0], max: [xo, sy < 0 ? -yo : yo + 45, hp] });
    for (const s of [-1, 1]) for (const dz of [-17.5, 17.5]) b.screw({ pos: [s * (xo + 45), sy * (yo + 22.5), z0 + 35 + dz], dir: [-s, 0, 0], through: 45, receive: 200, insertion: 55, type: 'structuralScrew5', label: 'cross rail–trimmer' });
  }
  b.end();
  for (const s of [-1, 1]) for (const sy of [-1, 1]) for (const dz of [-17.5, 17.5]) b.screw({ pos: [s * (xo + 22.5), sy * Y, z0 + 35 + dz], dir: [0, -sy, 0], through: 45, receive: 200, insertion: 75, type: 'structuralScrew6', label: 'long rail–cross rail' });
}

/** The sheet: from below through corner cleats at the outside and through the grid around the opening. */
function topSheet({ b, p, hp, st, xo, yo, xs, slot, cleats }) {
  const L = p.length, W = p.width, xi = st.xInner, yi = st.yInner;
  const B = axes(b, { u: [0, 1, 0], v: [1, 0, 0] });
  for (const s of [-1, 1]) {
    for (const { k, u0, u1 } of cleats[s]) for (const f of u1 - u0 > 200 ? [0.15, 0.5, 0.85] : [0.25, 0.75]) k.lower(u0 + f * (u1 - u0), { receive: T, label: 'table top–corner cleat (from below)' });
    const k = cornerCleat(B, { name: 'Top corner cleat', u0: -yi + 21, u1: yi - 21, v: s * xi, side: -s, z: hp, outside: false, receive: 45, label: 'corner cleat–rail (+ glue)' });
    for (const y of [-yi * 0.6, 0, yi * 0.6]) k.lower(y, { receive: T, label: 'table top–corner cleat (from below)' });
    for (const y of [-yo - 60, 0, yo + 60]) b.screw({ pos: [s * (xo + 32), y, hp - 67], dir: [0, 0, 1], through: 67, receive: T, insertion: 13, type: 'structuralScrew5', label: 'table top–cross rail (from below, head 3 mm countersunk)' });
    b.hole({ pos: [s * xs, slot[0], hp + T], dir: [0, 0, -1], d: 9, L: T, to: [s * xs, slot[1], hp + T], label: 'slot for the fence' });
  }
  b.sheet({ name: 'Table top', ...PLY, min: [-L / 2, -W / 2, hp], max: [L / 2, W / 2, hp + T], visible: 'upper', remark: 'opening for the plate: see the steps; round over the edges 3 mm' });
  const r = yo;                                              // opening through the sheet, under the plate
  b.hole({ pos: [-xo + r, 0, hp + T], dir: [0, 0, -1], d: 2 * r, L: T, to: [xo - r, 0, hp + T], label: 'router opening, saw it out square' });
}

/** Fence: base and upright with a dust box behind the bit, braces, and two sliding faces. */
function fence({ b, p, H, xs }) {
  const L = p.length, h = H + T, zt = H + FACE, y1 = 138, half = 40, bx = 75, port = Number(p.port), z = (a, c) => [H + a, H + c];
  const sheet = (/** @type {string} */ name, /** @type {number[]} */ x, /** @type {number[]} */ y, /** @type {number[]} */ [z0, z2], extra = {}) => b.sheet({ name, ...PLY, min: [x[0], y[0], z0], max: [x[1], y[1], z2], ...extra });
  const glued = (p1, p2) => { b.glueSeamLine(p1, p2); b.glue(1); };
  b.begin('Fence', 'base and upright with a dust box behind the bit; glued and screwed, exactly square', { perKind: true });
  sheet('Fence base', [-L / 2, L / 2], [18, y1], z(0, T));
  for (const s of [-1, 1]) {
    const xr = s < 0 ? [-L / 2, -half] : [half, L / 2];
    sheet('Fence upright', xr, [18, 36], z(T, FACE));
    glued([xr[0], 27, h], [xr[1], 27, h]);
    const up = (x, y) => b.screw({ pos: [x, y, H], dir: [0, 0, 1], through: T, receive: 70, insertion: 32, type: 'woodScrew', label: 'fence base–part above (from below, + glue)' });
    for (const x of [s * 55, s * (L / 4 + 25), s * (L / 2 - 90)]) up(x, 27);
    // braces: triangles that keep the upright square to the table
    for (const x of [s * 105, s * (L / 2 - 40)]) {
      b.part({ name: 'Fence brace', section: '21x95', poly: [[x - 10.5, 36, h], [x - 10.5, 116, h], [x - 10.5, 36, zt]], n: [1, 0, 0], as: [0, 0, 1], length: FACE - T, angleA: 0, angleB: 45, remark: 'triangle 80 × 82, exactly 90° between the straight sides' });
      up(x - 4, 52); up(x - 4, 80);
      for (const dz of [22, 48]) b.screw({ pos: [x + 4, 18, h + dz], dir: [0, 1, 0], through: T, receive: 40, insertion: dz < 30 ? 30 : 17, type: 'woodScrew', label: 'fence upright–brace (+ glue)' });
      b.glue(2);
    }
    // dust box
    const xc = s < 0 ? [-bx, -bx + T] : [bx - T, bx], xm = s * (bx - T / 2);
    sheet('Dust box cheek', xc, [36, y1], z(T, FACE));
    up(xm, 60); up(xm, 105);
    glued([xm, 36, h + 20], [xm, 36, zt - 20]);
    for (const y of [60, 105]) b.screw({ pos: [xm, y, zt + T], dir: [0, 0, -1], through: T, receive: 80, insertion: 27, type: 'woodScrew', label: 'dust box cover–cheek' });
    // sliding face: two bolts in slots, so the opening closes up to the bit
    sheet('Sliding face', s < 0 ? [-L / 2, -20] : [20, L / 2], [0, 18], z(0, FACE), { visible: 'front', remark: 'two slots 9 × 40 with a counterbore for the bolt heads; wax the face' });
    for (const x of [s * 150, s * (L / 2 - 100)]) b.bolt({ pos: [x, 0, H + 62], dir: [0, 1, 0], clamp: 36, d: 8, label: 'sliding face–fence (slot, wing nut behind)', nut: 'nutWing' });
  }
  sheet('Dust box back', [-bx + T, bx - T], [y1 - T, y1], z(T, FACE));
  b.hole({ pos: [0, y1, H + T + 41], dir: [0, -1, 0], d: port, L: T, label: `dust port Ø${port}` });
  for (const s of [-1, 1]) glued([s * (bx - T), y1 - T / 2, h + 5], [s * (bx - T), y1 - T / 2, zt - 5]);
  sheet('Dust box cover', [-bx, bx], [18, y1], z(FACE, FACE + T));
  b.end();
  for (const s of [-1, 1]) {
    b.bolt({ pos: [s * xs, 80, H - T], dir: [0, 0, 1], clamp: 2 * T, d: 8, label: 'table–fence (from below through the slot, star knob on top)' });
    b.hardware({ id: 'starKnob', pos: [s * xs, 80, h], n: [0, 0, 1], as: [1, 0, 0], size: [26, 26, 8], label: 'star knob M8', explanation: 'clamps the fence on the table' });
  }
}

/** Insert plate, router and guard (display) and the switch. */
function machine({ b, H, X, Y, hp }) {
  const round = (name, r, z0, t, colour) => b.cladding({ name, poly: Array.from({ length: 16 }, (_, i) => [r * Math.cos((i * Math.PI) / 8), r * Math.sin((i * Math.PI) / 8), z0]), n: [0, 0, 1], as: [1, 0, 0], t, colour, kg: 0 });
  b.hardware({ id: 'routerPlate', pos: [0, 0, H - PLATE.t + 0.5], n: [0, 0, 1], as: [1, 0, 0], size: [PLATE.l, PLATE.w, PLATE.t], colour: '#9aa1a8', label: 'insert plate', explanation: 'in a rebate in the table top, level with it; the router hangs under it' });
  round('Opening in the plate', 24, H + 0.6, 0.6, '#1d1a17');
  round('Router bit (yours)', 9, H + 1.2, 24, '#c9ced3');
  round('Router (yours)', 72, H - 230, 218, '#34424f');
  b.cladding({ name: 'Bit guard', poly: [[-60, 18, H + FACE + T], [60, 18, H + FACE + T], [60, -52, H + 45], [-60, -52, H + 45]], n: [0, -0.7219, 0.6923], as: [1, 0, 0], t: 5, colour: '#bcd7e6', kg: 0, seeThrough: 0.45 });
  b.article('bitGuard', 1, 'over the bit, screwed to the cover of the dust box; bend it warm or use a small hinge');
  b.hardware({ id: 'safetySwitch', pos: [-X + 85, -Y, hp - 35], n: [0, -1, 0], as: [1, 0, 0], size: [110, 66, 50], colour: '#d9b400', label: 'no-volt switch with stop button', explanation: 'on the front rail, to reach with your left hand or knee; the router plugs into it' });
}

/** Strength, tipping, safety, sizes and steps. */
function finishTable({ b, p, H, X, Y, st, floor, xo, yo, slot }) {
  const L = p.length, W = p.width;
  b.bending({ name: 'Table top (50 kg between the rails)', L: Math.max(st.xInner - xo - 45, 2 * yo), t: T, w: 200, n: 1, P: 500, E: 9000, fmd: 18 });
  b.bending({ name: 'Cross rail (router of 8 kg and a person leaning on it)', L: 2 * st.yInner, t: 70, w: 45, n: 2, P: 600 });
  if (floor) {
    const own = { armLoad: H, extraKg: 8, advice: 'Make the table wider or put something heavy on the lower shelf.' };   // router and plate 8 kg
    b.tilt({ name: 'feeding the work past the bit (80 N lengthwise at table height)', P: 80, armWeight: X, ...own });
    b.tilt({ name: 'pressing the work against the fence (40 N at table height)', P: 40, armWeight: Y - 45, ...own });
  }
  b.message('warning', 'Safety: pull the plug before you touch the bit. Feed from right to left, against the rotation, and never between the bit and the fence. Use the guard, a push block and a featherboard, take several light passes, and wear eye and ear protection.');
  b.message('info', 'The switch has to have a no-volt release: after a power cut or a pulled plug the router must not start by itself. Leave the switch of the router itself on, and only use a router whose maker allows table use.');
  b.message('info', floor ? 'Put sand or your heaviest tools on the lower shelf: a heavy table stands still and vibrates less.' : 'Clamp the low rails on the workbench with two clamps before you start.');
  b.size('front', [-L / 2, 0, H + FACE + T], [L / 2, 0, H + FACE + T], 'h', 'upper', 0);
  b.size('front', [-L / 2, 0, 0], [-L / 2, 0, H], 'v', 'left', 0);
  b.size('side', [0, -W / 2, 0], [0, W / 2, 0], 'h', 'lower', 0);
  b.size('side', [0, W / 2, H], [0, W / 2, H + FACE + T], 'v', 'right', 0);
  b.size('upper', [-PLATE.l / 2, -PLATE.w / 2, H], [PLATE.l / 2, -PLATE.w / 2, H], 'h', 'lower', 0);
  b.size('upper', [-PLATE.l / 2, -PLATE.w / 2, H], [-PLATE.l / 2, PLATE.w / 2, H], 'v', 'left', 0);
  b.infoLine('Outside dimension', `${L} × ${W} × ${H} mm, fence ${FACE + T} mm high`);
  b.infoLine('Opening', `rebate ${PLATE.l} × ${PLATE.w} × ${PLATE.t} mm, through ${2 * xo} × ${2 * yo} mm (lip ${LIP} mm all round, on the rails)`);
  b.infoLine('Fence', `moves ${Math.round(80 - slot[0])} mm to the front and ${Math.round(slot[1] - 80)} mm to the rear; faces open up to ± 80 mm`);
  b.step('Make two side frames of two legs with short rails, and join them with the long rails on the outside. Glue and screw the corner cleats against the inside of the long top rails, in three pieces each: the cross rails come between them. Screw the two trimmers between the cross rails on the bench, then set this grid between the long rails and screw it on from outside: it carries the edge of the plate, so set it exactly flush.');
  b.step('Glue and screw the last two corner cleats against the short top rails. Check the whole grid with a straightedge and plane down what is high.');
  b.step(`Opening: lay your own plate in the middle and draw around it. Clamp four straight laths along the line, rout the rebate as deep as the plate (± ${PLATE.t} mm) with a pattern bit that has the corner radius of the plate, then saw out the inside ${LIP} mm from the edge.`);
  b.step('Rout the two slots for the fence. Lay the top on the grid and screw it on from below; the plate rests on the lip with its levelling screws.');
  b.step(`Fence: glue and screw base, uprights and braces with a square; then the dust box with the port Ø${p.port}. Bolt on the sliding faces last and check that they stand at 90° to the table over the whole length.`);
  b.step('Seal the plywood, also the edges and the rebate, and wax the top and the faces. Screw on the switch and the guard, and tie the cable up clear of the bit.');
}
