// Bench at a radiator under a window. Over a low radiator: slatted seat that stops short of the wall, slatted front and sides with an
// opening below. In front of a higher radiator: the same bench, open all round, with a slatted shelf, at a distance from it.
import { axes, cornerCleat, distribution } from '../../blocks/basis.js';
import { dowelRail } from '../../blocks/dowelRail.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { slats } from '../radiatorCover.js';

const P = 45, RAIL = 95, SEAT = 21, OV = 15, BESIDE = 60, BEFORE = 40, ABOVE = 20;   // posts, seat rails, seat; free space round the radiator
const SLOT = 40, AWAY = 100, GAP = 18, LOW = 100;           // slot along the wall, distance to a radiator behind the bench, gaps in the seat, opening below
const SHELF = 150;                                          // underside of the shelf rails

export default {
  id: 'radiatorBench', name: 'Bench at a radiator', sv: 'Bänk vid element', category: 'Living room', outside: false,
  description: 'Bench for the warmest place in the house: over a low radiator with a slatted seat and front, or in front of a higher one. Openings and distances follow from the radiator, so the room stays warm.',
  parameters: [
    { id: 'place', label: 'Place', group: 'Layout', type: 'choice', defaultValue: 'over', options: [{ value: 'over', label: 'Over a low radiator' }, { value: 'before', label: 'In front of the radiator' }] },
    number('radiatorWidth', 'Radiator width (with valve)', 500, 1800, 1100),
    number('radiatorTop', 'Top of the radiator above the floor', 200, 900, 300),
    number('radiatorDepth', 'Front of the radiator from the wall', 60, 220, 110),
    number('depth', 'Seat depth', 350, 500, 420),
    number('seatHeight', 'Seat height', 420, 540, 460),
    finishParameter('furnitureOil'),
  ],
  groups: () => ['structural', 'planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    let H = p.seatHeight; const over = p.place === 'over', least = Math.ceil((p.radiatorTop + ABOVE + RAIL + SEAT) / 10) * 10;
    if (over && least > 540) { b.message('error', `The radiator is too high for a bench over it: its top is at ${p.radiatorTop} mm and at most ${540 - ABOVE - RAIL - SEAT} mm fits. Choose the bench in front of the radiator.`); b.abort(); return; }
    if (over && least > H) { b.adjusted(`Seat height ${H} → ${least} mm: the rails have to stay ${ABOVE} mm above the radiator.`); H = least; }
    const yb = over ? -SLOT : -(p.radiatorDepth + AWAY), need = p.radiatorDepth + BEFORE + P - SLOT + OV;
    let depth = p.depth;
    if (over && depth < need) { depth = Math.ceil(need / 10) * 10; b.adjusted(`Seat depth ${p.depth} → ${depth} mm: the front has to stay ${BEFORE} mm clear of the radiator.`); }
    const X = p.radiatorWidth / 2 + BESIDE + P, k = { p, b, A: axes(b), over, H, depth, X, xi: X - P, yb, yf: yb - depth + OV, zs: H - SEAT };
    frame(k);
    if (over) uprights(k); else shelf(k);
    seat(k); finish(k);
  },
};

/** Front and rear frame, each glued flat on the table, and the rails that go between them. */
function frame(k) {
  const { b, A, over, X, xi, yb, yf, zs } = k, z = zs - RAIL, rows = [LOW, z - 69];
  const long = (/** @type {string} */ name, /** @type {number} */ y, /** @type {number} */ z0, extra = {}) => dowelRail(A, { name, size: '21x69', from: [-xi, y, z0], to: [xi, y + 21, z0 + 69], label: 'rail–post', ...extra });
  for (const [name, y] of /** @type {[string, number][]} */ ([['Front frame', yf], ['Rear frame', yb - P]])) {
    b.begin(name, 'two posts with the long rails between them, dowels and glue', { perKind: true });
    dowelRail(A, { name: 'Seat rail', size: '45x95', from: [-xi, y, z], to: [xi, y + P, zs], L: 50, into: 20, label: 'seat rail–post', extra: { visible: 'front' } });
    if (!over) long('Shelf rail', y === yf ? yf + 12 : yb - 33, SHELF, { extra: { visible: 'front' } });
    else if (y === yf) for (const zr of rows) long('Front rail', yf + 21, zr, { edge: 12 });   // the end rails meet them in the posts
    for (const x of [-X, xi]) A.block('Post', '45x45', [x, y, 0], [x + P, y + P, zs], { remark: 'round the edges lightly' });
    b.end();
  }
  const short = (/** @type {string} */ name, /** @type {string} */ size, /** @type {number} */ x, /** @type {number} */ z0, /** @type {number} */ h, extra = {}) => dowelRail(A, { name, size, from: [x, yf + P, z0], to: [x + 21, yb - P, z0 + h], along: 'v', into: 16, label: 'side rail–post', ...extra });
  b.begin('Side rails', 'between the front and the rear frame, all at once');
  for (const x of [-X, X - 21]) short('Side rail', '21x95', x, z, 95, { extra: { visible: 'front' } });
  if (over) for (const x of [-X + 21, X - 42]) for (const zr of rows) short('Side rail (for the slats)', '21x69', x, zr, 69, { edge: 27 });
  b.end();
}

/** Upright slats in front and at both ends, flush with the posts, on the rails behind them. */
function uprights(k) {
  const { b, A, X, xi, yb, yf, zs } = k, z1 = zs - RAIL, rails = [LOW + 34.5, z1 - 34.5], y = yf + 21, a0 = yf + P, c0 = yb - P;
  b.begin('Slats', 'upright slats between the posts, screwed on from inside; open below for cool air', { perKind: true });
  k.slats = slats(b, {
    size: '21x43', a: -xi, c: xi, gap: 22, z0: LOW, z1, rails,
    at: (a, c, za, zb, rip) => A.block('Slat', '21x43', [a, yf, za], [c, y, zb], { visible: 'front', ...rip }),
    screw: (x, z) => A.screw([x, y + 21, z], [0, -1, 0], { through: 21, receive: 21, insertion: 15, type: 'woodScrew', label: 'rail–slat (from behind)' }),
  });
  for (const s of [-1, 1]) slats(b, {
    size: '21x43', a: a0, c: c0, gap: 22, z0: LOW, z1, rails,
    at: (a, c, za, zb, rip) => A.block('End slat', '21x43', [s > 0 ? X - 21 : -X, a, za], [s > 0 ? X : -X + 21, c, zb], { visible: 'front', ...rip }),
    screw: (v, z) => A.screw([s * (X - 42), v, z], [s, 0, 0], { through: 21, receive: 21, insertion: 15, type: 'woodScrew', label: 'rail–slat (from behind)' }),
  });
  b.end();
}

/** Slats from front to rear on corner cleats against two rails. */
function slatsOn(k, { name, u, v, z, faces }) {
  const { A, xi } = k, cleats = faces.map(([y, side]) => cornerCleat(A, { u0: -xi + 8, u1: xi - 8, v: y, side, z, outside: false, receive: 21, label: 'corner cleat–rail (+ glue)' }));
  const n = Math.round((2 * u + GAP) / (95 + GAP)), g = (2 * u - n * 95) / (n - 1);
  for (let i = 0; i < n; i++) {
    const a = -u + i * (95 + g), lo = Math.max(a + 14, -xi + 18), hi = Math.min(a + 81, xi - 18);
    A.block(name, '21x95', [a, v[0], z], [a + 95, v[1], z + 21], { visible: 'upper', remark: 'round the edges' });
    for (const c of cleats) for (const x of [lo, hi]) c.lower(x, { receive: 21, label: 'corner cleat–slat (from below)' });
  }
  return { n, g };
}

/** In front of the radiator: a slatted shelf for baskets, open to all sides. */
function shelf(k) {
  const { b, xi, yb, yf } = k;
  b.begin('Shelf', 'slats on the two shelf rails; the air passes through and under it');
  slatsOn(k, { name: 'Shelf slat', u: xi, v: [yf + 12, yb - 12], z: SHELF + 69, faces: [[yf + 33, 1], [yb - 33, -1]] });
  b.end();
}

/** Slatted seat, screwed on from below. */
function seat(k) {
  const { b, X, yb, yf, zs } = k;
  b.begin('Seat', 'slats from front to rear, screwed on from below through corner cleats');
  k.seat = slatsOn(k, { name: 'Seat slat', u: X, v: [yf - OV, yb], z: zs, faces: [[yf + P, 1], [yb - P, -1]] });
  b.end();
}

/** Air, strength, sizes, notes and steps. */
function finish(k) {
  const { p, b, over, H, depth, X, xi, yb, yf, zs, seat: s } = k, L = 2 * X, cm2 = (v) => Math.round(v / 100), w = p.radiatorWidth, d = p.radiatorDepth;
  b.bending({ name: 'Seat rails (two people of 100 kg)', L: 2 * xi, t: RAIL, w: P, n: 2, P: 2000 });
  b.bending({ name: 'Seat slat (person of 100 kg)', L: depth - OV - 2 * P, t: SEAT, w: 95, n: 2, P: 1000 });
  // the radiator and the wall behind it, only to show the distances
  b.cladding({ name: 'Radiator (for orientation)', poly: [[-w / 2, -d, 100], [w / 2, -d, 100], [w / 2, -d, p.radiatorTop], [-w / 2, -d, p.radiatorTop]], n: [0, 1, 0], as: [1, 0, 0], t: d - 40, colour: '#e8e8e8', kg: 0 });
  if (over) {
    const need = 0.7 * w * d, below = 2 * xi * LOW, above = 2 * xi * SLOT + (s.n - 1) * s.g * (depth - OV - 2 * P);
    if (Math.min(below, above) < need) b.message('warning', `The openings (${cm2(below)} cm² below, ${cm2(above)} cm² above) are small for this radiator (± ${cm2(need)} cm² wanted): the room gets less heat.`);
    b.infoLine('Air openings', `below ${cm2(below)} cm², above ${cm2(above)} cm² (wanted: at least ${cm2(need)} cm²)`);
    b.infoLine('Space round the radiator', `${BESIDE} mm on both sides, ${Math.round(-yf - P - d)} mm in front, ${Math.round(zs - p.radiatorTop)} mm up to the seat`);
    b.message('info', `Keep the slot of ${SLOT} mm along the wall open: the warm air rises there and stops the cold draught from the window. No cushion or blanket over the whole seat; a loose cushion of 400 mm for each person is fine.`);
    b.message('info', 'A thermostat under a bench measures warm air and closes too early: fit a thermostat with a remote sensor.');
  } else {
    b.infoLine('Space round the radiator', `${AWAY} mm between the bench and the radiator`);
    b.message('info', `Leave ${AWAY} mm between radiator and bench and no baskets higher than the shelf opening: the air then flows under, through and behind the bench. Put a stop block behind the rear posts when the bench tends to move.`);
  }
  b.message('info', 'Electric radiators get hotter than hot water: only put a bench over or near one when the manufacturer allows it (fire hazard).');
  b.message('info', 'Seat under a window: a child can climb from the seat into the window. Fit a window restrictor that limits the opening to 10 cm, and glass that is safe to lean against (Boverket BFS 2024:9).');
  b.message('info', 'Dry warm air shrinks the wood: use timber that has lain indoors for a few weeks, and a finish that can take heat.');
  b.size('front', [-X, 0, H], [X, 0, H], 'h', 'upper', 0);
  b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
  if (over) b.size('front', [X, 0, 0], [X, 0, LOW], 'v', 'right', 0);
  b.size('side', [0, yf - OV, H], [0, yb, H], 'h', 'upper', 0);
  b.size('side', [0, yb, H], [0, over ? 0 : -d, H], 'h', 'upper', 1);
  b.infoLine('Outside dimension (L × D × H)', `${L} × ${depth} × ${H} mm`);
  b.step('Measure the radiator with valve, pipes and brackets. Cut posts, rails and slats to length (cut-list) and round the edges before assembly.');
  b.step('Drill two dowel holes Ø8 in every rail end and in the posts (dowel jig). Glue front and rear flat on the table: two posts with all the long rails between them; check the diagonals.');
  b.step(over ? 'Glue all the short rails between front and rear at once. Screw the upright slats on from inside with spacers of the same width.' : 'Glue the side rails between front and rear and check that the frame stands flat.');
  b.step('Glue and screw the corner cleats to the long rails, flush with the top edge.');
  if (!over) b.step('Lay the shelf slats on the lower rails with equal gaps and screw them on from below.');
  b.step('Lay the seat slats with equal gaps, flush with the rear rail, and screw them on from below through the corner cleats.');
  b.step(over ? `Oil the bench and slide it over the radiator, ${SLOT} mm from the wall. It stands loose, so you can take it away to bleed or clean the radiator.` : `Oil the bench and put it in its place, ${AWAY} mm in front of the radiator.`);
}
