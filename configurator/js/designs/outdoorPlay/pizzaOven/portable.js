// Stand for a portable oven: leg frame, a bay of loose concrete slabs on flat bearers (open below, so the heat goes away) and a
// shelf of boards beside it.
import { axes, distribution } from '../../../blocks/basis.js';
import { LEG, legFrame, RAIL } from '../../../blocks/legFrame.js';
import { castorBolsters, ON_BOLSTERS } from '../../../blocks/castor.js';
import { slattedShelf } from '../../../blocks/workTable.js';
import { boxShape, roundShape } from '../../../blocks/roundShape.js';

const SLAB = 400, JOINT = 3, T = 50, OVER = 20, BOARD = 45, FREE = 100, DEPTH = 2 * SLAB + JOINT;
const CONCRETE = '#b9b8b3', OVEN = '#4a4d50', G = { groups: ['pressureTreated'] };

export function portableStand(p, b) {
  const n = Math.ceil((p.ovenWidth + 2 * FREE) / (SLAB + JOINT)), field = n * SLAB + (n - 1) * JOINT, side = p.shelfWidth + 10, both = p.sides === 'both';
  const W = field + side * (both ? 2 : 1), X = W / 2 - OVER, Y = DEPTH / 2 - OVER, yi = Y - RAIL, z0 = p.base === 'castors' ? ON_BOLSTERS : 0, zt = p.height - T, h = zt - z0;
  const f0 = -W / 2 + (both ? side : 0), A = axes(b, { o: [0, 0, z0] });
  b.begin('Base', 'four legs, long rails bolted outside them, flat bearers under the slabs and the shelf');
  legFrame(A, { X, Y, top: h, rails: [{ name: 'Top', z: h - 95, h: 95 }, { name: 'Low', z: 200, h: 70 }], remark: 'treat the sawn ends with wood preservative' });
  const slabs = Array.from({ length: n - 1 }, (_, i) => f0 + (i + 1) * (SLAB + JOINT) - JOINT / 2), end = X - RAIL - LEG - 35, bays = [];
  if (both) { slabs.unshift(f0 + 35); bays.push([-W / 2, f0 - 10, -end, f0 - 45]); }
  slabs.push(f0 + field - 35);
  bays.push([f0 + field + 10, W / 2, f0 + field + 45, end]);
  for (const u of [...slabs, ...bays.flatMap((q) => [q[2], q[3]])]) {
    A.block('Top bearer', '45x70', [u - 35, -yi, h - 45], [u + 35, yi, h], G);
    for (const d of [-1, 1]) for (const du of [-20, 20]) A.screw([u + du, d * Y, h - 22], [0, -d, 0], { through: RAIL, receive: 2 * yi, insertion: 55, type: 'structuralScrew5', label: 'long rail–top bearer' });
  }
  b.end();
  slattedShelf({ b, A, X, Y, yi, outside: true }, 270);
  if (z0) castorBolsters(b, { X, Y, ...G, u: X - RAIL - LEG / 2, v: yi - LEG / 2 });
  for (const q of bays) sideShelf(b, q, { yi, zt });
  for (let i = 0; i < n; i++) for (const s of [0, 1]) {
    const x = f0 + i * (SLAB + JOINT), y = -DEPTH / 2 + s * (SLAB + JOINT);
    boxShape(b, 'Concrete slab', [x, y, zt], [x + SLAB, y + SLAB, zt + T], CONCRETE, { kg: 18.8 });
  }
  b.article('pavingSlab', 2 * n, 'the oven stands on these; lay them loose on the bearers with 3 mm between them, each corner on a thin rubber pad');
  for (const y of [-120, 0, 120]) b.hardware({ id: 'toolHook', pos: [X, y, zt - 48], n: [1, 0, 0], as: [0, 1, 0], size: [40, 20, 20], colour: '#3a3d40', label: 'hook for peel and brush', explanation: 'on the end rail beside the shelf' });
  oven(b, f0 + field / 2, p);
  texts(p, b, { n, field, W, X, Y, yi, zt, bays, slabs });
}

function sideShelf(b, [x0, x1, ...bearers], { yi, zt }) {
  const A = axes(b);
  b.begin('Side shelf', 'boards beside the slabs, screwed from below through the bearers');
  for (const q of distribution(-DEPTH / 2, DEPTH / 2, 95, 5, 'equal')) {
    A.block('Shelf board', '45x95', [x0, q.a0, zt], [x1, q.a1, zt + BOARD], { ...G, rip: q.rip, ripCuts: q.rip ? 1 : 0, visible: 'upper', remark: 'round over the edges; 5 mm lower than the slabs' });
    const lo = Math.max(q.a0 + 16, -yi + 12), hi = Math.min(q.a1 - 16, yi - 12);
    for (const u of bearers) for (const [v, du] of hi - lo >= 20 ? [[lo, -12], [hi, 12]] : [[(lo + hi) / 2, -14], [(lo + hi) / 2, 14]]) A.screw([u + du, v, zt - 45], [0, 0, 1], { through: 45, receive: BOARD, insertion: 30, type: 'structuralScrew5', label: 'top bearer–shelf board (from below)' });
  }
  b.end();
}

/** Outline of the oven, so you see how much room stays free. */
function oven(b, x, p) {
  const w = p.ovenWidth, z = p.height, d = Math.min(620, w * 1.05), name = 'Oven (not included)';
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) roundShape(b, name, [x + sx * (w / 2 - 60), sy * (d / 2 - 60), z], 2, 14, 90, OVEN);
  boxShape(b, name, [x - w / 2, -d / 2, z + 90], [x + w / 2, d / 2, z + 190], OVEN);
  boxShape(b, name, [x - w / 2 + 25, -d / 2 + 40, z + 190], [x + w / 2 - 25, d / 2, z + 260], OVEN);
  boxShape(b, name, [x - w / 2 + 70, -d / 2 + 90, z + 260], [x + w / 2 - 70, d / 2 - 30, z + 300], OVEN);
  boxShape(b, 'Oven mouth', [x - w / 2 + 70, -d / 2 - 3, z + 110], [x + w / 2 - 70, -d / 2, z + 180], '#e08a3c');
}

function texts(p, b, { n, field, W, X, Y, yi, zt, bays, slabs }) {
  const H = p.height, beside = Math.round((field - p.ovenWidth) / 2), end = Math.max(...bays.map((q) => q[3] - q[2])), kg = 80;
  b.bending({ name: 'Bearer under the oven and the slabs', L: 2 * yi, t: 45, w: 70, P: (0.6 * kg + 38) * 9.81, duration: 'long' });
  b.bending({ name: 'Side shelf (somebody leans on it)', L: end, t: BOARD, w: 95, P: 1000 });
  b.bending({ name: 'Long rail (oven, slabs and shelf)', L: 2 * (X - RAIL - LEG), t: 95, w: 45, P: (0.5 * kg + n * 19 + 20) * 9.81, duration: 'long' });
  b.tilt({ name: 'a push against the oven', P: 150, armLoad: H + 200, armWeight: p.base === 'castors' ? yi - LEG / 2 : Y, extraKg: 15, advice: 'Fix the stand to the terrace.' });
  b.infoLine('Outside dimension (L × W × H)', `${W} × ${DEPTH} × ${H} mm`);
  b.infoLine('Concrete field', `${field} × ${DEPTH} mm: ${beside} mm free on both sides of the oven`);
  b.message('warning', 'The manual of your oven comes first. Most ask for about 1 m free to walls, hedges and roofs on all sides, 3 m above it, and a table that does not burn. Never use it indoors, under an awning or in a carport.');
  b.message('info', 'Stand the gas bottle outside on the ground, beside the stand and not under the oven. Do not keep firewood on the shelf below while you burn gas, and keep ash and embers in a metal bucket with a lid.');
  b.message('info', 'Flames come out of the mouth: let the oven stand 50 mm back from the front edge of the slabs, never over the wooden shelf.');
  if (p.base === 'castors') b.message('info', 'Move the stand only with a cold oven, without the gas bottle, and put all brakes on before you light it. The castors need paving; on grass choose legs.');
  void slabs;
  b.size('front', [-W / 2, 0, 0], [W / 2, 0, 0], 'h', 'lower', 0); b.size('front', [0, 0, 0], [0, 0, H], 'v', 'left', 0);
  b.size('side', [0, -DEPTH / 2, 0], [0, DEPTH / 2, 0], 'h', 'lower', 0); b.size('side', [0, 0, 0], [0, 0, zt], 'v', 'right', 0);
  b.step('Bolt the long rails to the legs, screw in the end rails and check the diagonals.');
  b.step('Screw the bearers between the long rails, flush with the top: one under every joint between the slabs and two under each side shelf.');
  b.step('Screw the slats of the wood shelf and the boards of the side shelf from below. Do this with the frame upside down.');
  b.step('Turn the stand over with two people, set it level on paving and only then lay the concrete slabs in it: they weigh 19 kg each.');
  b.step('Set the oven in the middle of the slabs, hang up the peel and make the first fire a small one.');
}
