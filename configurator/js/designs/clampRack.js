// Clamp rack: a wall rail with a row of arms; the bar of a clamp slides between two arms and its fixed head rests on both. A
// ledger over the arms holds their back ends down: the weight pulls on side grain and on the wall screws, not on end grain.
import { finishParameter } from '../blocks/parameters.js';
import { ownWeight, wallCheck, wallParameter, wallPositions } from '../blocks/wallHanging.js';

const T = 45, Z0 = 1500;                                    // timber thickness; underside of the wall rail (example height)

export default {
  id: 'clampRack', name: 'Clamp rack for the wall', sv: 'Tvinghylla för vägg', category: 'Workshop', outside: false,
  description: 'Wall rack for bar clamps: each clamp hangs with its head on two arms and its bar between them, so you take it out with one hand. Shelf on top for spring clamps and glue.',
  parameters: [
    { id: 'places', label: 'Places for clamps', group: 'Dimensions', type: 'number', min: 4, max: 24, step: 1, defaultValue: 12 },
    { id: 'slot', label: 'Slot between the arms', group: 'Dimensions', type: 'number', unit: 'mm', min: 12, max: 40, step: 1, defaultValue: 18, hint: 'thickness of the bar + 5 mm; the head has to be wider than the slot' },
    { id: 'reach', label: 'Usable arm length', group: 'Dimensions', type: 'number', unit: 'mm', min: 80, max: 220, step: 10, defaultValue: 130, hint: 'long enough for the bar and half of the jaw' },
    { id: 'clampKg', label: 'Weight per clamp', group: 'Load', type: 'number', unit: 'kg', min: 1, max: 8, step: 0.5, defaultValue: 3.5, hint: 'parallel clamp of 1 m ± 3.5 kg, F-clamp ± 1.5 kg' },
    wallParameter,
    { id: 'shelf', label: 'Shelf on top', group: 'Options', type: 'tick', defaultValue: true },
    finishParameter('furnitureOil'),
  ],
  groups: () => ['structural', 'planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const n = p.places, pitch = T + p.slot, L = n * pitch + T, x0 = -L / 2, zf = Z0 + 55, zt = Z0 + 195, yf = -(2 * T + p.reach);
    const arms = Array.from({ length: n + 1 }, (_, i) => x0 + i * pitch + T / 2), slots = arms.slice(0, -1).map((x) => x + pitch / 2);
    const { xs, short } = wallPositions(L, p.wall, { taken: [...arms, ...slots], clear: 11 });
    b.block({ name: 'Wall rail', section: '45x195', min: [x0, -T, Z0], max: [x0 + L, 0, zt], remark: 'lower front edge rounded over' });
    b.block({ name: 'Ledger over the arms', section: '45x45', min: [x0, -2 * T, zf + 95], max: [x0 + L, -T, zt] });
    slots.forEach((x, i) => { if (i % 3 === 0 || i === n - 1) b.screw({ pos: [x, 0, zf + 117.5], dir: [0, -1, 0], through: T, receive: T, insertion: 35, type: 'structuralScrew5', label: 'wall rail–ledger (from behind, + glue)' }); });
    b.glue(2);
    for (const x of arms) {
      b.block({ name: 'Arm', section: '45x95', min: [x - T / 2, yf, zf], max: [x + T / 2, -T, zf + 95], chamfer: { direction: [0, -1, -1], size: 45 }, remark: 'round over the top edges, so the clamps slide' });
      for (const z of [zf + 25, zf + 68]) b.screw({ pos: [x, 0, z], dir: [0, -1, 0], through: T, receive: p.reach + T, insertion: 75, type: 'structuralScrew6', label: 'wall rail–arm (from behind, + glue)' });
      b.screw({ pos: [x, -1.5 * T, zt], dir: [0, 0, -1], through: T, receive: 95, insertion: 45, type: 'structuralScrew5', label: 'ledger–arm (from above)' });
      b.glue(1);
    }
    if (p.shelf) {
      b.begin('Shelf', 'board with a rim, glued and screwed from below');
      b.block({ name: 'Shelf board', visible: 'upper', section: '21x95', min: [x0, -95, zt], max: [x0 + L, 0, zt + 21] });
      b.block({ name: 'Shelf rim', section: '15x27', min: [x0, -95, zt + 21], max: [x0 + L, -80, zt + 48], remark: 'spring clamps grip on it' });
      const m = Math.ceil((L - 60) / 300) + 1;
      for (let i = 0; i < m; i++) b.screw({ pos: [x0 + 30 + (i * (L - 60)) / (m - 1), -87.5, zt], dir: [0, 0, 1], through: 21, receive: 27, insertion: 14, type: 'woodScrew', label: 'shelf–rim (from below, + glue)' });
      b.glue(1);
      b.end();
      slots.forEach((x, i) => { if (i % 3 === 1 || (n < 5 && i === n - 2)) b.screw({ pos: [x, -1.5 * T, zf + 95], dir: [0, 0, 1], through: T, receive: 21, insertion: 14, type: 'woodScrew', label: 'ledger–shelf (from below)' }); });
    }
    // wall screws: the top row through ledger and rail, above the arms; the bottom row under the arms
    for (const x of xs) {
      b.hole({ pos: [x, -2 * T, zf + 124], dir: [0, 1, 0], d: 7, L: 2 * T, label: 'wall screw (top row)' });
      b.hole({ pos: [x, -T, Z0 + 27], dir: [0, 1, 0], d: 7, L: T, label: 'wall screw (bottom row)' });
    }
    const own = ownWeight(b), load = n * p.clampKg + (p.shelf ? 5 : 0);
    wallCheck(b, { kg: own + load, e: (own * 80 + load * (2 * T + 0.6 * p.reach)) / (own + load), h: zf + 124 - Z0, top: xs.length, all: 2 * xs.length, wall: p.wall, short });
    b.bending({ name: 'Arm (a heavy clamp dropped in)', L: p.reach + T, t: 95, w: T, n: 1, P: Math.max(200, 30 * p.clampKg), kind: 'cantilever' });
    clampsShown(b, p, slots, zf + 95);

    b.message('info', 'Hang long clamps at the ends and heavy ones over the wall screws. Longest clamp + 100 mm = height of the arms above the floor; keep the arms out of a walkway at head height.');
    b.size('front', [x0, 0, zt + (p.shelf ? 48 : 0)], [x0 + L, 0, zt + (p.shelf ? 48 : 0)], 'h', 'upper', 0);
    b.size('front', [arms[0] + T / 2, 0, zf], [arms[1] - T / 2, 0, zf], 'h', 'lower', 0);
    b.size('front', [xs[0], 0, Z0], [xs[1], 0, Z0], 'h', 'lower', 1);
    b.size('front', [x0, 0, Z0], [x0, 0, zt], 'v', 'left', 0);
    b.size('side', [0, yf, zf], [0, 0, zf], 'h', 'lower', 0);
    b.infoLine('Outside dimension', `${L} × ${-yf} × ${195 + (p.shelf ? 48 : 0)} mm`);
    b.infoLine('Load', `${n} clamps of ${p.clampKg} kg = ${Math.round(n * p.clampKg)} kg`);
    b.step('Cut the wall rail, the ledger and the arms; saw the lower front corner of each arm off at 45° and round over the top edges.');
    b.step('Glue and screw the ledger to the wall rail, tops flush. Then the arms: a spacer as thick as the slot keeps them equal; glue, two screws from behind and one from above through the ledger.');
    if (p.shelf) b.step('Screw the rim on the shelf from below, then the shelf on the ledger from below, between the arms.');
    b.step('Drill the wall holes where your studs are, hold the rack level and drive the top row first, then the bottom row.');
  },
};

/** Some clamps in the slots (display only). */
function clampsShown(b, p, slots, z) {
  const plate = (name, x, y0, y1, z0, z1, t, colour) => b.cladding({ name, poly: [[x - t / 2, y0, z0], [x - t / 2, y1, z0], [x - t / 2, y1, z1], [x - t / 2, y0, z1]], n: [1, 0, 0], as: [0, 0, 1], t, colour, kg: 0 });
  const bar = Math.max(6, p.slot - 6), wide = p.slot + 16;
  slots.forEach((x, i) => {
    if (i % 3 === 2) return;
    const y = -(2 * T + 12), long = 620 + 160 * (i % 2);
    plate('Clamp bar', x, y - 28, y, z - long, z + 40, bar, '#8c9196');
    plate('Clamp head', x, y - Math.min(100, p.reach), y + 4, z, z + 38, wide, '#a8322a');
    plate('Sliding jaw', x, y - 100, y + 4, z - long + 130, z - long + 168, Math.min(wide, 40), '#a8322a');
    plate('Clamp handle', x, y - 85, y - 58, z - long + 10, z - long + 130, 26, '#2c2c2c');
  });
}
