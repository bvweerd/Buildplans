// Open bookcase: welded ladders (two uprights with rungs) and glued timber shelves that run past them. Two rails behind it and the
// wall keep it from leaning sideways.
import { finishParameter, number } from '../../blocks/parameters.js';
import { FOOT, bar, beamOf, choice, evenly, feet, fixingStrip, gluedPanel, mitredFrame, paintParameter, tubeFor, tubeParameter, tubeSize, wallScrew, weldingDone } from '../../blocks/steelFrame.js';

const OVER = 50;   // the shelves stick out past the outer ladders

/** @type {import('../../types').Design} */
export const weldedBookcase = {
  id: 'weldedBookcase', name: 'Open bookcase with welded steel ladders', sv: 'Öppen bokhylla med svetsade stålgavlar', category: 'Living room', outside: false, welded: true,
  description: 'Slender black steel ladders with thick timber shelves, open on all sides and fixed to the wall. You need to be able to weld.',
  parameters: [
    number('length', 'Width', 600, 2400, 1200), number('depth', 'Depth', 220, 400, 300), number('height', 'Height', 800, 2200, 1800),
    { id: 'shelves', label: 'Number of shelves', group: 'Layout', type: 'number', min: 3, max: 7, step: 1, defaultValue: 5 },
    choice('shelfSection', 'Shelf boards', 'Material', '45x145', [['45x145', '45 × 145 mm'], ['45x195', '45 × 195 mm'], ['21x118', '21 × 118 mm']]),
    tubeParameter('30x30x1.5', ['30x30x1.5', '40x40x1.5', '40x40x2']), paintParameter(), finishParameter('furnitureOil'),
  ],
  groups: () => ['structural', 'planed', 'steelTube', 'steelFlat'],
  fixMat: () => 'galvanised',
  build(p0, b) {
    const p = /** @type {any} */ ({ ...p0, tube: tubeFor(b, p0.tube, p0.height) }), T = tubeSize(p.tube).t, t = tubeSize(p.shelfSection).t, X = p.length / 2, Y = p.depth / 2, zu = p.height - t, low = 150;
    // a free height of at least 200 mm between two shelves
    const most = Math.max(2, Math.floor((zu - low) / (200 + t)) + 1), n = Math.min(p.shelves, most);
    if (n < p.shelves) b.adjusted(`${n} shelves instead of ${p.shelves}: otherwise there is less than 200 mm between them.`);
    const ladders = evenly(-X + OVER + T / 2, X - OVER - T / 2, t < 30 ? 620 : 950), rows = evenly(low, zu, (zu - low) / (n - 1) + 0.01, n - 1).slice(0, -1), yi = Y - T;
    const bay = ladders[1] - ladders[0];
    gluedPanel(b, { name: 'Shelf on top', section: p.shelfSection, x0: -X, x1: X, y0: -Y, y1: Y, z: zu, title: 'Shelf on top' });
    for (const z of rows) gluedPanel(b, { name: 'Shelf board', section: p.shelfSection, x0: -X, x1: X, y0: -yi + 2, y1: yi - 2, z });
    ladders.forEach((x, i) => {
      const s = i === ladders.length - 1 ? -1 : 1, x0 = x - (s * T) / 2, inside = x + (s * T) / 2, P = (y, z) => [x0, y, z];
      b.begin('Ladder', 'two uprights and a top rail, mitred, with rungs between them; check that the uprights are parallel');
      mitredFrame(b, { pts: [P(-Y, FOOT), P(-Y, zu), P(Y, zu), P(Y, FOOT)], n: [s, 0, 0], section: p.tube, closed: false, names: ['Upright', 'Top rail', 'Upright'], label: 'corner of the ladder' });
      for (const z of [...rows, zu]) {
        if (z !== zu) bar(b, { name: 'Rung', section: p.tube, p: [x, -yi, z - T / 2], q: [x, yi, z - T / 2], n: [0, 0, 1], weld: 'pq', label: 'rung–upright', flush: [2] });
        const half = yi - 5;
        fixingStrip(b, { p: [inside, -half, z], q: [inside, half, z], out: [s, 0, 0], across: [0, 1, 0], screws: [half * 0.45, half * 1.55], receive: t, what: 'shelf', slot: 8, name: 'Shelf strip' });
      }
      b.end();
      feet(b, [[x, -Y + T / 2, FOOT], [x, Y - T / 2, FOOT]], { size: T });
    });
    // rails behind it, against the wall: below the top shelf and below the lowest one
    for (const z of [zu - T / 2, low - T / 2]) for (let i = 0; i + 1 < ladders.length; i++) bar(b, { name: 'Rear rail', section: p.tube, p: [ladders[i] + T / 2, Y - T / 2, z], q: [ladders[i + 1] - T / 2, Y - T / 2, z], n: [0, 0, 1], weld: 'pq', label: 'rear rail–ladder', flush: z > low ? [2] : [] });
    for (const x of [ladders[0] + T / 2 + 90, ladders[ladders.length - 1] - T / 2 - 90]) wallScrew(b, { pos: [x, yi, zu - T / 2], dir: [0, 1, 0], through: T });
    // books: 1.0 kg per cm of shelf per 300 mm depth; spread load gives the same moment and sag as 5/8 of it in the middle
    const load = 0.625 * 1000 * (p.depth / 300) * ((bay - T) / 1000) * 0.4, w = 2 * yi - 4;
    b.bending({ name: 'Shelf (full of books)', L: bay - T, t, w, P: load, duration: 'long' });
    b.bending({ name: 'Rung (full of books)', L: 2 * yi, P: load * 2, ...beamOf(b, p.tube) });
    b.size('front', [-X, 0, p.height], [X, 0, p.height], 'h', 'upper', 0); b.size('front', [-X, 0, 0], [-X, 0, p.height], 'v', 'left', 0);
    b.size('front', [ladders[0], 0, 0], [ladders[1], 0, 0], 'h', 'lower', 0); b.size('side', [0, -Y, p.height], [0, Y, p.height], 'h', 'upper', 0);
    if (rows.length > 1) b.size('front', [-X, 0, rows[0]], [-X, 0, rows[1]], 'v', 'left', 1);
    b.infoLine('Outside dimension (L × W × H)', `${p.length} × ${p.depth} × ${p.height} mm`);
    if (rows.length > 1) b.infoLine('Free height between the shelves', `${Math.round(rows[1] - rows[0] - t)} mm`);
    b.message('info', 'Screw the bookcase to the wall through the top rail behind it: a loose one can fall on a child.');
    weldingDone(b, p);
    b.step('Make the first ladder flat on the floor and use it as a pattern: clamp the next one on it, so every shelf lies level.');
    b.step('Stand the ladders upright, tack the rear rails between them, check both diagonals and weld.');
    b.step('Grind, degrease and paint the frame. Push plugs in the open tube ends and stick the glides under it.');
    b.step('Slide the shelves between the uprights, screw them from below through the slots, lay the top shelf on it last and screw the bookcase to the wall.');
  },
};
