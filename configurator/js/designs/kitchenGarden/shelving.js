// Racks on the frame of rack.js: a seedling rack with rails for grow lights and a drying rack for onions and herbs.
import { makeRack } from '../rack.js';

const TRAY = { b: 280, d: 540, kg: 8 };                  // standard tray 28 × 54 cm with 6 cm of wet soil

export const seedlingRack = makeRack({
  id: 'seedlingRack', name: 'Seedling rack for grow lights', sv: 'Odlingshylla för frösådd', category: 'Storage',
  description: 'Rack for sowing indoors: shelves for trays of 28 × 54 cm and two rails under every shelf to hang grow lights at any height.',
  std: { width: 1250, height: 1800, depth: 560, shelfBoards: 4, board: '22x95', upright: '45x45', lowest: 250, finish: 'lacquer' },
  range: { width: [700, 1300], height: [900, 2000], depth: [400, 700], shelfBoards: 5, lowest: 100 }, maxField: 1300, rearBrace: true,
  boards: [['22x95', 'baspanel'], ['22x120', 'baspanel'], ['21x95', 'planed']],
  loadPerM: 0.3, loadName: 'wet trays, 30 kg per metre',
  finish(p, b, c) {
    const { B, D, st, zs, tr, wr } = c, xi = B / 2 - st - tr, inside = B - 2 * st, trays = Math.floor(inside / (TRAY.b + 5));
    // lamp rails between the cross rails, under every shelf with another one below it
    for (const z of zs.slice(1)) {
      for (const y of [-D / 6, D / 6]) {
        b.block({ name: 'Lamp rail', section: '45x45', min: [-xi, y - 22.5, z - wr], max: [xi, y + 22.5, z] });
        for (const s of [-1, 1]) b.screw({ pair: true, pos: [s * (xi + tr), y, z - wr / 2], dir: [-s, 0, 0], through: tr, receive: 200, insertion: 45, type: 'structuralScrew5', label: 'cross rail–lamp rail' });
        const zl = z - wr - 90, bar = (x0, x1, y0, y1, z0, z1, name, colour) => b.cladding({ name, poly: [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], n: [0, 0, 1], as: [1, 0, 0], t: z1 - z0, colour, kg: 0 });
        bar(-xi + 40, xi - 40, y - 20, y + 20, zl - 25, zl, 'Grow light (not included)', '#f3f1e6');
        for (const s of [-1, 1]) bar(s * (xi - 120) - 1.5, s * (xi - 120) + 1.5, y - 1.5, y + 1.5, zl, z - wr, 'Cord', '#8a8d91');
      }
    }
    const lamps = 2 * (zs.length - 1), low = zs.length > 1 ? zs[1] - wr - zs[0] - 22 : 0;
    if (lamps) { b.article('eyeScrew', 2 * lamps, 'two in every lamp rail'); b.article('cord6', Math.ceil(lamps / 8), 'to hang the lights; with a loop and a knot every 5 cm you set the height'); }
    if (low && low < 300) b.message('warning', `Only ${Math.round(low)} mm between a shelf and the lamp rail above it: seedlings of tomato and pepper need at least 300 mm. Choose fewer shelves or a higher rack.`);
    if (p.depth < TRAY.d) b.message('info', `Trays of 28 × 54 cm stick out ${TRAY.d - p.depth} mm at this depth; smaller trays of 38 × 24 cm fit.`);
    b.message('info', 'Water and 230 V: use lights of class IP44 or better on a socket with an earth-leakage breaker (jordfelsbrytare). Hang the power strip and the drivers beside the rack above the highest tray, never on a shelf, and let every cable hang in a loop so drops fall off.');
    b.message('info', 'Always use trays with a closed drip tray under them. Water from below and wipe up spills; varnish all sides of the shelf boards before you assemble the rack.');
    b.infoLine('Trays of 28 × 54 cm', `${trays} per shelf, ${trays * zs.length} in all (± ${TRAY.kg} kg each when wet)`);
    if (low) b.infoLine('Free height under the lamp rail', `${Math.round(low)} mm`);
    b.step('Screw the lamp rails between the cross rails, under the shelves, from the outside.');
    if (lamps) b.step('Turn two eye screws into every lamp rail and hang the lights on cords: close above the seedlings, higher as they grow.');
  },
});

export const herbDryingRack = makeRack({
  id: 'herbDryingRack', name: 'Drying rack for onions and herbs', sv: 'Torkställ för lök och örter', category: 'Storage',
  description: 'Slatted shelves for onions and garlic with air from below, and round rods at the top to hang bunches of herbs.',
  std: { width: 900, height: 1700, depth: 450, shelfBoards: 4, board: '21x43', upright: '45x45', lowest: 250 },
  range: { width: [500, 1200], height: [1200, 2000], depth: [350, 600], shelfBoards: 5, lowest: 100 }, maxField: 1200, rearBrace: true, gap: 20,
  boards: [['21x43', 'planed'], ['21x69', 'planed']],
  loadPerM: 0.2, loadName: 'onions, 20 kg per metre',
  parameters: [
    { id: 'rods', label: 'Rods for bunches', group: 'Dimensions', type: 'number', min: 1, max: 4, step: 1, defaultValue: 3 },
    { id: 'hanging', label: 'Height for the bunches', group: 'Dimensions', type: 'number', unit: 'mm', min: 300, max: 600, step: 10, defaultValue: 400 },
  ],
  levels(p, zTop, b) {
    // drying shelves below, the hanging space (rods 105 mm under the top shelf) above them
    const high = zTop - 45 - 105 - p.hanging, n = Math.min(p.shelfBoards - 1, Math.floor((high - p.lowest) / 170) + 1);
    if (n < 1) return [zTop];
    if (n < p.shelfBoards - 1) b.adjusted(`${p.shelfBoards - 1} → ${n} drying shelves: with less than 170 mm between them there is too little air.`);
    return [...Array.from({ length: n }, (_, i) => (n === 1 ? high : p.lowest + (i * (high - p.lowest)) / (n - 1))), zTop];
  },
  finish(p, b, c) {
    const { B, D, st, sw, zs, tr, wr, zTop } = c, xi = B / 2 - st - tr, zr = zTop - wr - 60 - 45;
    for (const s of [-1, 1]) {
      const x0 = s > 0 ? xi : -xi - tr;
      b.block({ name: 'Rod rail', section: '45x45', min: [x0, -D / 2, zr], max: [x0 + tr, D / 2, zr + 45] });
      for (const r of [-1, 1]) b.screw({ pos: [s * xi, r * (D / 2 - sw / 2), zr + 22.5], dir: [s, 0, 0], through: tr, receive: st, type: 'structuralScrew5', label: 'rod rail–upright' });
    }
    const span = D - 2 * sw - 60, d = 27;
    for (let i = 0; i < p.rods; i++) {
      const y = p.rods === 1 ? 0 : -span / 2 + (i * span) / (p.rods - 1);
      b.block({ name: 'Rod (round rod ø27)', section: '27x27', groups: ['dowelRod'], min: [-xi, y - d / 2, zr + 9], max: [xi, y + d / 2, zr + 9 + d] });
      for (const s of [-1, 1]) b.screw({ pos: [s * (xi + tr), y, zr + 22.5], dir: [-s, 0, 0], through: tr, receive: 60, insertion: 35, type: 'structuralScrew5', label: 'rod rail–rod (+ glue)' });
    }
    b.glue(p.rods);
    b.bending({ name: 'Rod (bunches, 5 kg)', L: 2 * xi, t: d, w: d, round: true, n: 1, P: 0.625 * 50, duration: 'long' });
    const free = zs.length > 2 ? zs[1] - zs[0] - 21 : null;
    if (free !== null && free < 170) b.message('warning', `Only ${Math.round(free)} mm between the drying shelves: too little air above the onions. Choose fewer shelves or a higher rack.`);
    b.infoLine('Drying shelves', `${((zs.length - 1) * (B - 2 * st) * D / 1e6).toFixed(1)} m² for onions in one layer`);
    b.infoLine('Rods', `${p.rods} × ${Math.round(2 * xi)} mm, ± ${p.rods * Math.floor((2 * xi) / 120)} bunches`);
    b.message('info', 'Dry onions and garlic for 2–3 weeks in one layer in a dry, airy place out of the rain, until the necks are thin and rustle. After that they keep in a cool, dry room, not in the damp potato cellar.');
    b.message('info', 'Hang herbs in small bunches, upside down, out of the sun: thin bunches do not go mouldy inside. Leave the top shelf free of closed boxes, so the moist air can rise.');
    b.step('Screw the two rod rails to the uprights from the inside, then the rods between them, from the outside through the rails.');
  },
});
