// Tool cabinet for the wall: a dowelled carcass with a solid back that hangs on a French cleat, behind two box doors that hold
// tools too. Everything heavy goes back board → cleat → studs; side posts behind the back tie the doors into the same plate.
import { axes, cornerCleat, distribution } from '../blocks/basis.js';
import { dowelJoint } from '../blocks/dowel.js';
import { finishParameter, number } from '../blocks/parameters.js';
import { ownWeight, wallCheck, wallParameter, wallPositions } from '../blocks/wallHanging.js';
import { parseSize } from '../core/catalogue.js';
import { handleParameter, pull } from '../blocks/pull.js';

const Z0 = 1100, T = 21, K = 45, BACK = K + T;               // underside (example height); boards; cleat zone; front of the back
const GAP = 2, SHELF = 220;                                  // carcass–door; clear height per shelf

export default {
  id: 'toolCabinet', name: 'Tool cabinet for the wall', sv: 'Verktygsskåp för vägg', category: 'Workshop', outside: false,
  description: 'Solid wall cabinet for hand tools: deep doors with rails for tools, a wooden back to hang everything on, shelves for planes. Hangs on a French cleat, so one person can put it up.',
  parameters: [
    number('width', 'Width', 700, 1200, 900),
    number('height', 'Height', 600, 1000, 800),
    { id: 'body', label: 'Depth of the cabinet', group: 'Dimensions', type: 'choice', defaultValue: '236', options: [{ value: '190', label: '190 mm (2 × 95)' }, { value: '236', label: '236 mm (2 × 118)' }] },
    { id: 'door', label: 'Depth of the doors', group: 'Dimensions', type: 'choice', defaultValue: '69', options: [{ value: '69', label: '69 mm (chisels, saws)' }, { value: '95', label: '95 mm (drills, braces)' }] },
    { id: 'shelves', label: 'Shelves', group: 'Layout', type: 'number', min: 0, max: 2, step: 1, defaultValue: 1, hint: 'for planes; tools hang above them' },
    { id: 'load', label: 'Tools in the cabinet', group: 'Load', type: 'number', unit: 'kg', min: 20, max: 80, step: 5, defaultValue: 40 },
    { id: 'doorLoad', label: 'Tools in each door', group: 'Load', type: 'number', unit: 'kg', min: 0, max: 15, step: 1, defaultValue: 8 },
    wallParameter,
    { id: 'lock', label: 'Hasp for a padlock', group: 'Options', type: 'tick', defaultValue: true, hint: 'keeps sharp tools away from children' },
    finishParameter('furnitureOil'),
    handleParameter(),
  ],
  groups: () => ['planed', 'structural'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const X = p.width / 2, H = p.height, D = Number(p.body), xi = X - T, z1 = Z0 + H;
    const c = { p, b, X, H, D, xi, z1, zi: Z0 + T, zt: z1 - T, zc: z1 - T - K - 95, w: D / 2 };
    c.wall = wallPositions(2 * (xi - K - 5), p.wall);
    carcass(c);
    backAndShelves(c);
    const body = ownWeight(b);
    for (const s of [-1, 1]) boxDoor(c, s);
    finishCabinet(c, body, ownWeight(b) - body);
  },
};

/** Sides, top and bottom of two glued boards, dowelled; French cleat, rails and side posts behind the back. */
function carcass(c) {
  const { b, X, D, H, xi, z1, zi, zt, zc, w } = c, size = `21x${w}`;
  b.begin('Carcass', 'dowelled box with rails, cleat and posts at the rear, back boards, shelves and tool rails', { perKind: true });
  const panel = (name, x0, x1, z0, z2) => { for (const i of [0, 1]) b.block({ name, section: size, min: [x0, -D + i * w, z0], max: [x1, -D + (i + 1) * w, z2], glued: true }); };
  panel('Bottom', -xi, xi, Z0, zi);
  panel('Top', -xi, xi, zt, z1);
  // the sides after them: bottom and top have dowels at both ends
  panel('Side', -X, -xi, Z0, z1);
  panel('Side', xi, X, Z0, z1);
  b.glue(4);
  for (const s of [-1, 1]) for (const z of [Z0 + T / 2, zt + T / 2])
    dowelJoint(b, { at: [0.12, 0.31, 0.5, 0.69, 0.88].map((f) => [s * xi, -D * f, z]), dir: [s, 0, 0], L: 40, into: 13, seam: [[s * xi, -D, z], [s * xi, 0, z]], label: 'top/bottom–side' });
  b.block({ name: 'Lower rail', section: '45x45', min: [-xi, -K, zi], max: [xi, 0, zi + K] });
  b.block({ name: 'Upper rail', section: '45x45', min: [-xi, -K, zt - K], max: [xi, 0, zt] });
  // cabinet cleat: 45 × 95 with the lower edge at 45°, high side in front, so it hooks over the wall cleat
  b.part({ name: 'Cabinet cleat', section: '45x95', poly: [[-xi, 0, zc], [xi, 0, zc], [xi, 0, zc + 95], [-xi, 0, zc + 95]], n: [0, -1, 0], as: [1, 0, 0], translate: [[0, 0, K], [0, 0, K], [0, 0, 0], [0, 0, 0]], remark: 'lower edge sawn at 45°, wide face to the wall' });
  const m = Math.ceil((2 * xi - 100) / 250) + 1;
  for (let i = 0; i < m; i++) {
    const x = -xi + 50 + (i * (2 * xi - 100)) / (m - 1);
    b.screw({ pos: [x, -K / 2, zt - K], dir: [0, 0, 1], through: K, receive: T, insertion: 14, type: 'woodScrew', label: 'upper rail–top (from inside, + glue)' });
    b.screw({ pos: [x, -K / 2, zi + K], dir: [0, 0, -1], through: K, receive: T, insertion: 14, type: 'woodScrew', label: 'lower rail–bottom (from inside, + glue)' });
  }
  for (const s of [-1, 1]) {
    b.block({ name: 'Side post', section: '45x45', min: [Math.min(s * xi, s * (xi - K)), -K, zi + K], max: [Math.max(s * xi, s * (xi - K)), 0, zc] });
    const n = Math.max(2, Math.ceil((H - 300) / 180) + 1);
    for (let i = 0; i < n; i++) b.screw({ pos: [s * (xi - K), -K / 2, zi + K + 40 + (i * (zc - zi - K - 80)) / (n - 1)], dir: [s, 0, 0], through: K, receive: T, insertion: 14, type: 'woodScrew', label: 'side post–side (from inside, + glue)' });
  }
  b.glue(4);
  b.glueSeamLine([-xi + 60, -K, zt - K], [xi - 60, -K, zt - K]);
  b.glue(1);
}

/** Upright back boards, shelves for planes, and rails with hooks above them. */
function backAndShelves(c) {
  const { p, b, D, xi, zi, zt, zc } = c, boards = distribution(-xi, xi, 118, 2, 'equal');
  for (const q of boards) {
    b.block({ name: 'Back board', section: '21x118', rip: q.rip, ripCuts: q.rip ? 1 : 0, min: [q.a0, -BACK, zi], max: [q.a1, -K, zt], remark: 'lightly chamfer the edges (V-groove)' });
    const mid = (q.a0 + q.a1) / 2, dx = (q.a1 - q.a0) / 4;
    for (const z of [zt - 22, zc + 70, zi + 32]) for (const x of [mid - dx, mid + dx]) b.screw({ pos: [x, 0, z], dir: [0, -1, 0], through: K, receive: T, insertion: 14, type: 'woodScrew', label: 'cleat/lower rail–back board (from behind)' });
  }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.screw({ pos: [s * (xi - 22), 0, zi + K + 45 + (i * (zc - zi - K - 90)) / 3], dir: [0, -1, 0], through: K, receive: T, insertion: 14, type: 'woodScrew', label: 'side post–back board (from behind)' });
  // shelves, from the bottom up; at least 300 mm stays free for hanging tools
  const n = Math.min(p.shelves, Math.floor((zt - zi - 300) / (SHELF + T))), deep = D - BACK - 10;
  if (n < p.shelves) b.adjusted(`Shelves ${p.shelves} → ${n}: at least 300 mm of height stays free to hang tools.`);
  for (let i = 1; i <= n; i++) {
    const z = zi + i * SHELF + (i - 1) * T, qs = distribution(-D + 10, -BACK, deep > 118 ? 95 : 118, 0, 'equal'), ws = parseSize(deep > 118 ? '21x95' : '21x118').w;
    for (const s of [-1, 1]) {
      const k = cornerCleat(axes(b, { u: [0, 1, 0], v: [1, 0, 0] }), { name: 'Shelf cleat', u0: -D + 18, u1: -BACK, v: s * xi, side: -s, z, outside: false, receive: T, label: 'shelf cleat–side (+ glue)' });
      for (const y of [-D + 45, -BACK - 28]) k.lower(y, { receive: T, label: 'shelf–cleat (from below)' });
    }
    for (const q of qs) b.block({ name: 'Shelf', section: `21x${ws}`, rip: q.rip, ripCuts: q.rip ? 1 : 0, min: [-xi, q.a0, z], max: [xi, q.a1, z + T], visible: 'upper', ...(qs.length > 1 ? { glued: true } : {}) });
    if (qs.length > 1) b.glue(qs.length - 1);
    for (const q of boards) if (q.a0 > -xi + K && q.a1 < xi - K) for (const f of [0.3, 0.7]) b.screw({ pos: [q.a0 + f * (q.a1 - q.a0), -K, z + T / 2], dir: [0, -1, 0], through: T, receive: 90, insertion: 34, type: 'woodScrew', label: 'back board–shelf (from behind)' });
  }
  c.shelves = n;
  c.free = zi + n * (SHELF + T);
  if (n) b.bending({ name: 'Shelf full of planes (15 kg)', L: 2 * xi, t: T, w: deep, n: 1, P: 0.625 * 150, duration: 'long' });
  const rows = Math.max(1, Math.floor((zt - c.free - 60) / 260));
  for (let i = 0; i < rows; i++) {
    const z = zt - 70 - (i * (zt - c.free - 60)) / rows;
    toolRail(b, { name: 'Tool rail', size: '21x43', x0: -xi, x1: xi, y: -BACK, z, boards, dir: 1 });
    toolsShown(b, { x0: -xi + 40, x1: xi - 40, y: -BACK - T, z: z - 8, room: (zt - c.free - 60) / rows - 60, dir: 1, kg: 0, start: i });
  }
  b.end();
}

/** Rail with hooks across the boards; screwed from inside, where only you see the screws. dir: +1 = on the back, −1 = in a door. */
function toolRail(b, { name, size, x0, x1, y, z, boards, dir }) {
  const h = parseSize(size).w, y1 = y - dir * T;
  b.block({ name, section: size, min: [x0, Math.min(y, y1), z - h / 2], max: [x1, Math.max(y, y1), z + h / 2] });
  // on the back: between the screws that come from behind
  for (const q of boards) for (const dx of dir > 0 ? [-0.12, 0.12] : [-0.25, 0.25]) b.screw({ pos: [(q.a0 + q.a1) / 2 + dx * (q.a1 - q.a0), y1, z + (h > 60 ? 80 * dx : 0)], dir: [0, dir, 0], through: T, receive: T, insertion: 14, type: 'woodScrew', label: 'tool rail–boards' });
  const n = Math.max(3, Math.floor((x1 - x0 - 40) / 90));
  for (let i = 0; i < n; i++) b.hardware({ id: 'toolHook', pos: [x0 + 20 + ((x1 - x0 - 40) * (i + 0.5)) / n, y1, z], n: [0, -dir, 0], as: [0, 0, 1], size: [30, 8, 26], colour: '#2a2a2a', label: 'tool hook', explanation: 'on the tool rails, every ± 90 mm; move them to suit your tools' });
}

/** Tools on the rails (display; in a door they also count as weight on the hinges). */
function toolsShown(b, { x0, x1, y, z, room, dir, kg, start }) {
  const kinds = /** @type {[number, number, string, number, number][]} */ ([[60, 210, '#aeb4ba', 26, 90], [22, 150, '#aeb4ba', 26, 100], [16, 130, '#aeb4ba', 24, 100], [90, 60, '#6d7277', 28, 170], [26, 170, '#aeb4ba', 26, 90]]);
  const n = Math.max(2, Math.floor((x1 - x0) / 105));
  for (let i = 0; i < n; i++) {
    const [w, h, colour, wh, hh] = kinds[(i + 2 * start) % kinds.length], x = x0 + ((x1 - x0) * (i + 0.5)) / n, f = Math.min(1, room / (h + hh)), y0 = y - dir * 6;
    const plate = (name, wide, za, zb, t, col, m) => b.cladding({ name, poly: [[x - wide / 2, y0, za], [x + wide / 2, y0, za], [x + wide / 2, y0, zb], [x - wide / 2, y0, zb]], n: [0, -dir, 0], as: [0, 0, 1], t, colour: col, kg: m });
    plate('Tool handle', wh, z - hh * f, z, 20, '#a8652f', kg / n);
    plate('Tool blade', w, z - (h + hh) * f, z - hh * f, 5, colour, 0);
  }
}

/** Box door: dowelled frame on edge with a glued front panel, two or three rails for tools; hinged on the outside of the cabinet. */
function boxDoor(c, s) {
  const { p, b, X, D, H, z1 } = c, d = Number(p.door), size = `21x${d}`, ya = -D - GAP, yf = ya - d;
  const xa = s < 0 ? -X : 1, xb = s < 0 ? -1 : X, xe = s < 0 ? xa : xb - T;   // xe: hinge stile
  b.newUnit();                                             // hangs 2 mm clear of the cabinet, on its hinges only
  const id = b.begin('Door', 'box of planed pine on edge, dowelled; glued front panel on corner cleats, rails for tools');
  for (const x of [xa, xb - T]) b.block({ name: 'Door stile', section: size, min: [x, yf, Z0], max: [x + T, ya, z1] });
  for (const z of [Z0, z1 - T]) {
    b.block({ name: 'Door frame rail', section: size, min: [xa + T, yf, z], max: [xb - T, ya, z + T] });
    for (const [x, r] of [[xa + T, -1], [xb - T, 1]]) dowelJoint(b, { at: [0.25, 0.75].map((f) => [x, yf + f * d, z + T / 2]), dir: [r, 0, 0], L: 40, into: 13, seam: [[x, yf, z + T / 2], [x, ya, z + T / 2]], label: 'door rail–stile' });
  }
  const boards = distribution(xa, xb, 95, 0, 'equal');
  for (const q of boards) b.block({ name: 'Door panel board', section: '21x95', rip: q.rip, ripCuts: q.rip ? 1 : 0, min: [q.a0, yf - T, Z0], max: [q.a1, yf, z1], visible: 'front', glued: true, remark: 'glued to one panel; round over the outer edges' });
  b.glue(boards.length - 1);
  const F = axes(b, { u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }), inner = boards.map((q) => ({ a0: Math.max(q.a0, xa + T), a1: Math.min(q.a1, xb - T) }));
  for (const [v, side] of /** @type {[number, number][]} */ ([[Z0 + T, 1], [z1 - T, -1]])) {
    const k = cornerCleat(F, { name: 'Door corner cleat', u0: xa + T, u1: xb - T, v, side, z: -yf, outside: false, receive: T, label: 'door cleat–frame rail (+ glue)' });
    for (const q of inner) k.lower((q.a0 + q.a1) / 2, { receive: T, label: 'door cleat–panel (from inside)' });
  }
  b.glueSeamLine([xe + T / 2, yf, Z0 + 20], [xe + T / 2, yf, z1 - 20]);
  b.glue(3);
  const n = H > 750 ? 3 : 2, room = (H - 2 * T - 80) / n;
  for (let i = 0; i < n; i++) {
    const z = z1 - T - 95 - i * room;
    toolRail(b, { name: 'Door tool rail', size: '21x69', x0: xa + T, x1: xb - T, y: yf, z, boards: inner, dir: -1 });
    toolsShown(b, { x0: xa + T + 25, x1: xb - T - 25, y: yf + T, z: z - 12, room: room - 70, dir: -1, kg: p.doorLoad / n, start: i + 1 });
  }
  pull(b, { pos: [s * 48, yf - T, Z0 + 0.42 * H], n: [0, -1, 0], as: [0, 0, 1] });
  b.end();
  const zs = H > 700 || p.doorLoad > 8 ? [Z0 + 90, Z0 + H / 2, z1 - 90] : [Z0 + 90, z1 - 90];
  for (const z of zs) b.hardware({ id: 'hinge75', leafId: id, group: s < 0 ? 'left door' : 'right door', pos: [s * X, ya - 18, z], n: [s, 0, 0], as: [0, 0, 1], pin: [s * X, -D - GAP / 2, z], hingeAxis: [0, 0, 1], size: [75, 35, 2], label: 'hinge 75', explanation: 'outside on the side of the cabinet and the door stile: the doors open flat against the wall' });
}

/** Wall cleat, wall fixing, strength, sizes and steps. */
function finishCabinet(c, body, doors) {
  const { p, b, X, H, D, xi, z1, zi, zc, wall } = c, a = xi - K - 5, d = Number(p.door) + T, zl = zc - 50;
  b.part({ name: 'Wall cleat', section: '45x95', poly: [[-a, 0, zl], [a, 0, zl], [a, 0, zc], [-a, 0, zc]], n: [0, -1, 0], as: [1, 0, 0], translate: [[0, 0, 0], [0, 0, 0], [0, 0, K], [0, 0, K]], remark: 'upper edge sawn at 45°, narrow face to the wall; screwed to the studs first' });
  for (const x of wall.xs) {
    for (const s of [-1, 1]) b.hole({ pos: [x + s * 10, -K, zl + 24 + s * 6], dir: [0, 1, 0], d: 7, L: K, label: 'wall screw' });
    b.hole({ pos: [x, -BACK, zi + 14], dir: [0, 1, 0], d: 7, L: BACK, label: 'wall screw (lock)' });
  }
  if (p.lock) b.hardware({ id: 'hasp', pos: [25, -D - GAP - d, Z0 + 0.42 * H + 150], n: [0, -1, 0], as: [1, 0, 0], size: [110, 35, 4], label: 'hasp', explanation: 'over both doors, with a padlock' });
  // worst case: both doors open straight out
  const load = p.load + 2 * p.doorLoad, kg = body + doors + load;
  const e = ((body + p.load) * (D / 2) + (doors + 2 * p.doorLoad) * (D + X / 2)) / kg;
  wallCheck(b, { kg, e, h: zl + 24 - Z0, top: 2 * wall.xs.length, all: 3 * wall.xs.length, wall: p.wall, short: wall.short });
  b.message('info', 'Heavy tools low and near the hinges. A door full of tools swings on by itself: a magnetic catch in the top keeps it closed, a stop on the wall keeps it off the lamp.');

  const yf = -D - GAP - d;
  b.size('front', [-X, 0, z1], [X, 0, z1], 'h', 'upper', 0);
  b.size('front', [-X, 0, Z0], [-X, 0, z1], 'v', 'left', 0);
  b.size('side', [0, yf, z1], [0, 0, z1], 'h', 'upper', 1);
  b.size('side', [0, -D, z1], [0, 0, z1], 'h', 'upper', 0);
  b.size('side', [0, yf, Z0], [0, -D - GAP, Z0], 'h', 'lower', 0);
  b.infoLine('Outside dimension (W × D × H)', `${p.width} × ${-yf} × ${H} mm; ${2 * p.width} mm wide with the doors open`);
  b.infoLine('Weight', `cabinet ± ${Math.round(body)} kg + doors ± ${Math.round(doors)} kg + tools ${load} kg`);
  b.step('Glue up the panels: two boards for each side, the top and the bottom, and the front panels of the doors. Leave them in the clamps for a night, sand flat and cut to size.');
  b.step('French cleat: rip a 45 × 95 lengthwise at 45° for the cabinet cleat, and another for the wall cleat. The two sloping edges fit on each other.');
  b.step('Carcass: drill the dowel holes with a jig. Glue top and bottom upright in one side, put the other side on their dowels and check the diagonals. Screw in the lower and the upper rail, then the cabinet cleat under the upper rail and the side posts, all flush at the rear.');
  b.step('Lay the carcass face down and screw the back boards on from behind, 2 mm apart. ' + (c.shelves ? 'Then the shelf cleats and the shelves.' : ''));
  b.step('Doors: dowel and glue the frames, glue and screw the corner cleats in top and bottom. Glue the panel along the hinge stile only; drill the other screw holes 1 mm wider, so the panel can shrink and swell.');
  b.step('Screw the tool rails across the back and the doors and set the hooks where your tools need them.');
  b.step('Take the doors off for hanging. Screw the wall cleat level to the studs, lift the cabinet over it and screw through the back and the lower rail into the studs, so that the cabinet cannot be lifted off. Then hang the doors: two people, or a box under them.');
}
