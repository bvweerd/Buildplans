// Small things for the kitchen: drawer divider made to measure, knife block and dish draining rack.
import { axes } from '../blocks/basis.js';
import { dowelJoint } from '../blocks/dowel.js';
import { finishParameter, number } from '../blocks/parameters.js';
import { equalBoards, ripSize } from '../blocks/distribute.js';
import { rad } from '../core/geo.js';

const S = 15;                                              // thin slat

// ===================================================================== drawer divider
export const drawerDivider = {
  id: 'drawerDivider', name: 'Drawer divider', sv: 'Lådindelning', category: 'Kitchen & dining', outside: false,
  description: 'Loose insert made to measure for your drawer, with partitions for cutlery and one wide compartment in front. No bottom: it stands on the bottom of the drawer and lifts out to clean.',
  parameters: [
    number('width', 'Inside width of the drawer', 200, 1100, 500, { step: 1 }),
    number('depth', 'Inside depth of the drawer', 250, 600, 450, { step: 1 }),
    number('height', 'Height of the partitions', 40, 95, 60, { step: 1, hint: 'at least 5 mm lower than the inside of the drawer' }),
    number('columns', 'Compartments side by side', 2, 10, 5, { unit: undefined, step: 1 }),
    { id: 'front', label: 'Wide compartment in front', group: 'Dimensions', type: 'tick', defaultValue: true },
    number('frontDepth', 'Depth of the wide compartment', 60, 200, 100, { isVisible: (p) => p.front }),
    finishParameter('furnitureOil'),
  ],
  groups: () => ['planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const A = axes(b), X = p.width / 2 - 1.5, Y = p.depth / 2 - 1.5, h = p.height, section = h > 69 ? '15x95' : '15x69', full = h > 69 ? 95 : 69;
    const most = Math.max(2, Math.floor((2 * X - S) / (50 + S))), n = Math.min(p.columns, most), cell = (2 * X - (n + 1) * S) / n;
    if (n < p.columns) b.adjusted(`Compartments side by side ${p.columns} → ${n}: a compartment of less than 50 mm is too narrow for a hand.`);
    const slat = (/** @type {string} */ name, u0, v0, u1, v1, remark = undefined) => A.block(name, section, [u0, v0, 0], [u1, v1, h], { rip: ripSize(h, full), ripCuts: h < full ? 1 : 0, remark });
    const joint = (/** @type {number} */ x, y, dir, label) => dowelJoint(b, { at: [0.28, 0.72].map((f) => [x, y, f * h]), dir, d: 6, L: 30, into: 10, seam: [[x, y, 4], [x, y, h - 4]], label });
    // gluing order: first the partitions between two slats, then everything between the sides: one direction at a time
    const cross = (/** @type {string} */ name, y) => slat(name, S - X, y, X - S, y + S, 'round over the top edges');
    const yc = p.front ? -Y + S + p.frontDepth : -Y;       // the slat at the front of the partitions
    b.begin('Partitions', 'glued between two slats first, so the sides can be pressed on afterwards');
    cross('Rear slat', Y - S); cross(p.front ? 'Cross slat' : 'Front slat', yc);
    for (let i = 1; i < n; i++) {
      const x = -X + i * (cell + S);
      slat('Partition', x, yc + S, x + S, Y - S);
      for (const [y, d] of [[yc + S, -1], [Y - S, 1]]) joint(x + S / 2, y, [0, d, 0], 'partition–slat');
    }
    b.end();
    if (p.front) cross('Front slat', -Y);
    for (const s of [-1, 1]) slat('Side slat', s * X, -Y, s * (X - S), Y, 'round over the top edges');
    for (const s of [-1, 1]) for (const y of new Set([-Y, yc, Y - S])) joint(s * (X - S), y + S / 2, [s, 0, 0], 'slat–side');
    b.message('info', 'Measure the drawer inside at the bottom, at the front and the back: drawers are seldom exactly square. The insert is 3 mm smaller all in all.');
    if (cell < 65) b.message('info', `The compartments are ${Math.round(cell)} mm wide. Cutlery wants 70–90 mm, so choose fewer compartments for forks and spoons.`);
    b.size('upper', [-X, -Y, h], [X, -Y, h], 'h', 'lower', 0);
    b.size('upper', [-X, -Y, h], [-X, Y, h], 'v', 'left', 0);
    b.size('front', [X, 0, 0], [X, 0, h], 'v', 'right', 0);
    b.infoLine('Outside dimension (W × D × H)', `${2 * X} × ${2 * Y} × ${h} mm`);
    b.infoLine('Compartments', `${n} of ${Math.round(cell)} mm wide`);
    b.step('Rip the slats to the height and cut them to length. Lay them in the drawer as a test before you drill.');
    b.step('Mark the place of the partitions on their two slats at the same time, clamped together, and drill the dowel holes ø6 with a stop on the drill.');
    b.step('Glue the partitions between their two slats and let that dry. Then press both sides on the ends of all slats, in one go. Check the diagonals and let it dry under a weight on a flat surface.');
    b.step('Round over the top edges, sand with grit 180 and oil it. Thin cork under it keeps it from sliding.');
  },
};

// ===================================================================== knife block
export const knifeBlock = {
  id: 'knifeBlock', name: 'Knife block', sv: 'Knivblock', category: 'Kitchen & dining', outside: false,
  description: 'Leaning block of glued layers with a slot for every knife, wide ones at the back and narrow ones in front. The edges do not touch each other and the handles come towards you.',
  parameters: [
    number('knives', 'Number of knives', 4, 9, 6, { unit: undefined, step: 1 }),
    number('blade', 'Length of the longest blade', 150, 260, 200),
    finishParameter('furnitureOil'),
  ],
  groups: () => ['planed'],
  fixMat: () => 'stainless_a2',
  build(p, b) {
    const t = 21, w = 118, n = p.knives + 1, X = (n * t) / 2, a = rad(18), d = [0, -Math.sin(a), Math.cos(a)], u = [0, Math.cos(a), Math.sin(a)];
    const Lf = p.blade + 25, yb = w / Math.cos(a), zTop = t + (Lf + w * Math.tan(a)) * Math.cos(a), foot = { x: X + 15, y0: -Lf * Math.sin(a) * 0.55 - 15, y1: yb + 12 };
    const at = (/** @type {number} */ x, v, l) => [x, v * u[1] + l * d[1], t + v * u[2] + l * d[2]];
    b.begin('Block', `${n} layers glued on top of each other, with the slots on the seams`);
    for (let i = 0; i < n; i++) {
      const x = -X + i * t, deep = (/** @type {number} */ k) => (k % 2 ? 'narrow slot in front' : 'wide slot at the back');
      b.part({ name: 'Layer', section: '21x118', glued: true, poly: [at(x, 0, 0), at(x, w, -w * Math.tan(a)), at(x, w, Lf), at(x, 0, Lf)], n: [1, 0, 0], as: d, length: Lf + w * Math.tan(a), angleA: 18, remark: i < n - 1 ? `rout a slot 3 mm deep and ${p.blade + 10} mm long in the right face, from the top: ${deep(i)}` : undefined });
      if (i) b.glueSeamLine(at(x, 10, 15), at(x, 10, Lf - 10));
    }
    b.glue(n);
    for (let i = 1; i < n; i++) {
      const x = -X + i * t, [v0, v1] = i % 2 ? [54, 106] : [12, 44];
      b.cladding({ name: 'Opening', poly: [at(x - 1.5, v0, Lf + 0.2), at(x + 1.5, v0, Lf + 0.2), at(x + 1.5, v1, Lf + 0.2), at(x - 1.5, v1, Lf + 0.2)], n: d, as: u, t: 0.5, colour: '#1d1a17', hole: true });
    }
    b.end();
    b.begin('Foot', 'wider and deeper than the block');
    for (const [x0, x1] of equalBoards(-foot.x, foot.x, w, 0)) b.block({ name: 'Foot board', section: '21x118', glued: true, rip: ripSize(x1 - x0, w), ripCuts: 1, min: [x0, foot.y0, 0], max: [x1, foot.y1, t], visible: 'upper', remark: 'round over the edges' });
    for (const i of [0, 1, n - 2, n - 1]) for (const y of [32, yb - 32]) b.screw({ pos: [-X + (i + 0.5) * t, y, 0], dir: [0, 0, 1], through: t, receive: 150, insertion: 39, type: 'woodScrew', label: 'foot–block (from below, + glue)' });
    b.glue(2);
    b.end();
    b.article('rubberFoot', 4, 'under the foot');
    b.tilt({ name: 'a knife that sticks is pulled out (5 N forward)', P: 5, extraKg: 0.15 * p.knives, armLoad: zTop, armWeight: (foot.y1 - foot.y0) / 2 - 25, advice: 'Choose more knives (a wider and heavier block) or shorter blades.' });
    b.message('info', 'Put only dry knives in it and with the edge up, so the edge does not cut the wood. Keep it at the back of the worktop, out of reach of small children.');
    b.size('side', [0, foot.y0, 0], [0, foot.y1, 0], 'h', 'lower', 0);
    b.size('side', [0, foot.y1, 0], [0, foot.y1, zTop], 'v', 'right', 0);
    b.size('front', [-foot.x, 0, 0], [foot.x, 0, 0], 'h', 'lower', 0);
    b.infoLine('Slots', `${Math.ceil(p.knives / 2)} of 52 mm wide and ${Math.floor(p.knives / 2)} of 32 mm wide, 3 mm thick`);
    b.step('Cut all layers the same with a stop on the mitre saw: the bottom under 18°, the top square.');
    b.step('Clamp a layer flat on the bench and rout the slot 3 mm deep between two fences, from the top end. It stops above the bottom, so nothing shows from outside.');
    b.step('Glue the layers with little glue next to the slots and pull a strip of waxed card through every slot before the glue dries. Sand all faces flat after a day.');
    b.step('Glue the block on the foot and screw it from below. Round over the edges and oil it, also in the slots as far as you can reach.');
  },
};

// ===================================================================== dish draining rack
/** Upright round rod ø12 (display only: ordered as rods). */
function rod(b, x, y, z, h) {
  const d = b.cladding({ name: 'Rod ø12', poly: [[x - 6, y - 6, z], [x + 6, y - 6, z], [x + 6, y - 6, z + h], [x - 6, y - 6, z + h]], n: [0, 1, 0], as: [0, 0, 1], t: 12, w: 12, length: h, colour: '#dcc093', kg: 0.01 });
  d.round = true;
}

export const dishRack = {
  id: 'dishRack', name: 'Dish draining rack', sv: 'Diskställ', category: 'Kitchen & dining', outside: false,
  description: 'Draining rack with round rods for the plates and open slats in front for glasses and pans. It stands over a drip tray, or over the edge of the sink.',
  parameters: [
    number('plates', 'Number of plates', 6, 18, 10, { unit: undefined, step: 1 }),
    number('pitch', 'Space per plate', 30, 50, 38, { step: 1, hint: 'flat plates 32, deep plates 40–45' }),
    { id: 'glasses', label: 'Slats in front for glasses', group: 'Dimensions', type: 'tick', defaultValue: true },
    finishParameter('furnitureOil'),
  ],
  groups: () => ['planed'],
  fixMat: () => 'stainless_a2',
  build(p, b) {
    const A = axes(b), t = 21, w = 43, rods = p.plates + 1, X = (p.plates * p.pitch) / 2 + 25, zr = 45, rodH = 95;
    const centres = [0, -150, ...(p.glasses ? [-207, -264, -321] : [])], y1 = w / 2 + 12, y0 = centres[centres.length - 1] - w / 2 - 12;
    b.begin('Slats', 'drilled first; the ends are pressed on afterwards');
    centres.forEach((y, i) => {
      A.block(i < 2 ? 'Rod slat' : 'Slat', '21x43', [-X, y - w / 2, zr], [X, y + w / 2, zr + t], { visible: 'upper', remark: i < 2 ? `${rods} holes ø12 and 15 mm deep, ${p.pitch} mm apart` : 'round over the top edges' });
    });
    for (let i = 0; i < rods; i++) for (const y of centres.slice(0, 2)) {
      const x = (i - p.plates / 2) * p.pitch;
      rod(b, x, y, zr + t, rodH);
      b.hole({ pos: [x, y, zr + t], dir: [0, 0, -1], d: 12, L: 15, label: 'hole Ø12, 15 mm deep for a rod (+ glue)' });
    }
    b.glue(2);
    b.end();
    b.begin('Ends', 'two boards that carry the slats, on dowels');
    for (const s of [-1, 1]) A.block('End board', '21x95', [s * X, y0, 0], [s * (X + t), y1, 95], { chamfer: [{ direction: [0, -1, 1], size: 30 }, { direction: [0, 1, 1], size: 30 }], remark: 'round over the edges; they are the handles too' });
    for (const y of centres) for (const s of [-1, 1]) dowelJoint(b, { at: [-11, 11].map((k) => [s * X, y + k, zr + t / 2]), dir: [s, 0, 0], d: 8, L: 40, into: 14, seam: [[s * X, y - 18, zr + t / 2], [s * X, y + 18, zr + t / 2]], label: 'slat–end board' });
    b.end();
    b.article('beechRod12', Math.ceil((2 * rods) / Math.floor(900 / (rodH + 18))), `${2 * rods} pieces of ${rodH + 15} mm, tops rounded`);
    const trays = Math.floor((2 * X) / 405);                // a tray of 400 mm between the ends
    if (trays) b.article('plasticTray', trays, 'drip tray under the rack, not needed over the sink');
    else b.message('info', `Between the ends is ${Math.round(2 * X)} mm: too narrow for the usual drip tray of 400 mm. Use a baking tray, or put the rack over the sink.`);
    b.waterproofGlue();
    b.article('rubberFoot', 4, 'under the ends');
    b.bending({ name: 'Rod slat (full of plates, 0.8 kg each)', L: 2 * X, t, w, n: 2, P: 8 * p.plates, duration: 'long' });
    b.tilt({ name: 'someone bumps against the plates (15 N)', P: 15, armLoad: 200, armWeight: p.glasses ? 90 : 35, extraKg: 0.5 * p.plates, advice: 'Choose the slats in front: they make it deeper.' });
    b.message('info', 'Oil with linseed or tung oil that is fit for food, twice a year: soft wood that stays wet turns black. Glue with exterior wood glue (D3) and empty the tray every day.');
    b.size('front', [-X - t, 0, 0], [X + t, 0, 0], 'h', 'lower', 0);
    b.size('side', [0, y0, 0], [0, y1, 0], 'h', 'lower', 0);
    b.size('front', [X + t, 0, 0], [X + t, 0, zr + t + rodH], 'v', 'right', 0);
    b.infoLine('Outside dimension (W × D × H)', `${Math.round(2 * (X + t))} × ${Math.round(y1 - y0)} × ${zr + t + rodH} mm`);
    b.infoLine('Plates', `${p.plates}, ${p.pitch - 12} mm between the rods, up to ø300 mm`);
    b.step('Cut the slats and the ends. Clamp the two rod slats together and drill the holes ø12 at the same time, 15 mm deep, with a stop on the drill.');
    b.step('Drill the dowel holes. Glue all slats in one end with exterior wood glue (D3), press the other end on at once and check it for square.');
    b.step('Saw the rods to length, round the tops and glue them in the holes. Sight along them: they have to stand in line.');
    b.step('Sand everything smooth and oil it three times, the end grain more often. Stick the rubber feet under the ends.');
  },
};

export const designs = [drawerDivider, knifeBlock, dishRack];
