// Tables, benches and a stool on a welded steel frame: two mitred leg frames, two long rails between them in the corners (so the
// frame is stiff both ways without a brace), cross rails, and a glued timber top on fixing strips with slots.
import { axes } from '../../blocks/basis.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { buildTop, topParameters } from '../../blocks/top.js';
import { FOOT, STRIP, bar, choice, evenly, feet, fixingStrip, mitredFrame, paintParameter, tick, tubeFor, tubeParameter, tubeSize, tubeStrength, weldingDone } from '../../blocks/steelFrame.js';
import { distributeBoards } from '../../blocks/distribute.js';
import { E_STEEL, FY, sway } from '../../core/steel.js';

const TOPS = { '45x145': 'structural timber', '45x195': 'structural timber, wide boards', '45x95': 'structural timber, narrow boards', '21x118': 'planed pine' };
const SHAPES = [['closed', 'Closed frames (rail on the floor)'], ['open', 'Four legs'], ['trapezium', 'Trapezium (feet wider than the top)']];

/** Boards of the top: always glued; the choices that only matter for other tops are left out. */
const top = (sections) => topParameters({ defaultValueSection: sections[0], sectionList: sections.map((m) => [m, TOPS[m]]) })
  .filter((/** @type {any} */ q) => ['topSection', 'topRipping', 'topDowels'].includes(q.id)).map((/** @type {any} */ q) => ({ ...q, isVisible: undefined }));

/**
 * One design of the family. s: { std, range, shapes, tops, tube, tubes, load: { P, name }, push (N sideways), seat, shelf, rung, wall, info }
 * @param {any} s @returns {import('../../types').Design}
 */
function weldedTable(s) {
  const { std, range } = s, shapes = SHAPES.filter(([v]) => s.shapes.includes(v));
  return {
    id: s.id, name: s.name, sv: s.sv, category: s.category, outside: false, description: s.description, welded: true,
    parameters: [
      number('length', 'Length', ...range.length, std.length), number('width', s.widthLabel ?? 'Width', ...range.width, std.width), number('height', 'Height', ...range.height, std.height),
      number('inset', 'Legs in from the ends', 20, s.insetMax ?? 250, std.inset),
      choice('legShape', 'Legs', 'Construction', shapes[0][0], shapes),
      ...(s.shapes.includes('trapezium') ? [number('splay', 'Feet wider than the top, per side', 30, 100, 70, { isVisible: (p) => p.legShape === 'trapezium' })] : []),
      ...(s.shelf ? [tick('lowerShelf', 'Lower shelf', true), number('shelfHeight', 'Height of the lower shelf', ...s.shelf.range, s.shelf.std, { isVisible: (p) => p.lowerShelf })] : []),
      ...(s.rung ? [number('rungHeight', 'Height of the footrest', ...s.rung.range, s.rung.std)] : []),
      tubeParameter(s.tube ?? '40x40x2', s.tubes), ...top(s.tops ?? ['45x145', '45x195']), paintParameter(), finishParameter('furnitureOil'),
    ],
    groups: () => ['structural', 'planed', 'steelTube', 'steelFlat'],
    fixMat: () => 'galvanised',
    build: (p, b) => build(s, p, b),
  };
}

function build(s, p0, b) {
  const p = { ...p0, tube: tubeFor(b, p0.tube, p0.length - 2 * p0.inset - 60) };
  const { t: T } = tubeSize(p.tube), X = p.length / 2, Y = p.width / 2, tt = Number(p.topSection.split('x')[0]), zu = p.height - tt;
  const splay = p.legShape === 'trapezium' ? p.splay : 0, side = Math.min(s.side ?? 40, Y - 110);
  // legs in from the ends: only as far as a load on the end cannot tip it (own weight against 1.5 × the load)
  const edge = s.seat ? 100 : 0;   // nobody sits on the very end
  const G = 9.81 * (p.length * p.width * tt * 480e-9 + 4e-3 * (p.length + p.width + 2 * p.height)), limit = Math.floor((G * X + 1.5 * s.load.P * edge) / (1.5 * s.load.P + G) / 10) * 10;
  let inset = p.inset;
  if (inset > limit) { inset = Math.max(10, limit); b.adjusted(`Legs ${inset} mm in from the ends: further in, a load on the end tips it over.`); }
  const k = { s, p, b, A: axes(b), T, X, Y, tt, zu, splay, inset, xo: X - inset, xi: X - inset - T, yT: Y - side - splay, yF: Y - side };
  // outside of the legs at height z
  k.yAt = (z) => k.yT + splay * (1 - (z - FOOT) / (zu - FOOT));
  const built = buildTop(b, { ...p, topType: 'glued', topDirection: 'length' }, { x0: -X, x1: X, y0: -Y, y1: Y, z: zu, name: s.seat ? 'Seat board' : 'Top board' });
  k.boards = built.boards;
  legFrames(k);
  longRails(k);
  const cross = crossRails(k);
  if (s.shelf && p.lowerShelf) shelf(k);
  if (s.rung) for (const y of [-1, 1]) lowRail(k, 'Footrest', p.rungHeight, y);
  feet(b, [-1, 1].flatMap((a) => [-1, 1].map((c) => [a * (k.xo - T / 2), c * (k.yF - T / 2 - 2), FOOT])), { size: T, outside: s.rubber });
  if (s.wall) b.wallAnchor({ side: 1, explanation: 'fix the table to the wall' });
  strength(k, built, cross);
  drawn(k);
}

/** Where the screws go along a strip across the table: evenly, but never in a glue line. */
const across = (half, boards) => evenly(-half + 25, half - 25, 220, 2).map((y) => { const seam = boards.slice(1).map((r) => r.a0).find((g) => Math.abs(g - y) < 18); return seam === undefined ? y : seam + (y > 0 ? -18 : 18); });

function legFrames(k) {
  const { p, b, T, xo, xi, zu, yT, yF, tt, s } = k, closed = p.legShape !== 'open', inner = yT - T;
  for (const e of [-1, 1]) {
    b.begin('Leg frame', closed ? 'four mitred tubes, welded all round; check that both diagonals are equal' : 'two legs and a top rail, mitred and welded all round; check that the legs are parallel');
    const P = (y, z) => [e * xo, y, z];
    mitredFrame(b, { pts: [P(-yF, FOOT), P(-yT, zu), P(yT, zu), P(yF, FOOT)], n: [-e, 0, 0], section: p.tube, closed, names: ['Leg', 'Top rail', 'Leg', 'Floor rail'], label: 'corner of the leg frame',
      flush: (i) => (i === 1 || i === 2 ? [2] : []) });   // the long rails come against the inside of the top corners
    if (s.rung) innerRail(k, e, p.rungHeight, 'Footrest, short side');
    if (s.shelf && p.lowerShelf) { innerRail(k, e, p.shelfHeight, 'Shelf rail'); shelfStrip(k, e); }
    fixingStrip(b, { p: [e * xi, -inner + 5, zu], q: [e * xi, inner - 5, zu], out: [-e, 0, 0], across: [0, 1, 0], screws: across(inner - 5, k.boards).map((y) => y + inner - 5), receive: tt, what: s.seat ? 'seat' : 'top' });
    b.end();
  }
}

/** Tube between the two legs of one frame with its top at z. */
function innerRail(k, e, z, name) {
  const { b, p, T, xo, splay, zu, yAt } = k, zm = z - T / 2, legN = [0, zu - FOOT, splay], y = yAt(zm) - (T * Math.hypot(zu - FOOT, splay)) / (zu - FOOT);
  const x = e * (xo - T / 2);
  bar(b, { name, section: p.tube, p: [x, -y, zm], q: [x, y, zm], n: [0, 0, 1], cutP: [0, legN[1], -legN[2]], cutQ: legN, weld: 'pq', label: 'rail–leg' });
}

function longRails(k) {
  const { p, b, T, xi, zu, yT } = k;
  for (const y of [-1, 1]) bar(b, { name: 'Long rail', section: p.tube, p: [-xi, y * (yT - T / 2), zu - T / 2], q: [xi, y * (yT - T / 2), zu - T / 2], n: [0, 0, 1], weld: 'pq', label: 'long rail–leg frame', flush: [2], remark: 'grind the weld on top flat: the timber lies on it' });
}

/** Long rail lower down, from leg to leg (footrest, under the shelf). */
function lowRail(k, name, z, y) {
  const { p, b, T, xi, yAt } = k, yc = y * (yAt(z - T / 2) - T / 2);
  bar(b, { name, section: p.tube, p: [-xi, yc, z - T / 2], q: [xi, yc, z - T / 2], n: [0, 0, 1], weld: 'pq', label: `${name.toLowerCase()}–leg` });
}

/** Cross rails between the long rails, each with a strip that keeps the top flat. Returns the largest free span of the top. */
function crossRails(k) {
  const { s, p, b, T, xi, zu, yT, tt } = k, n = Math.max(0, Math.ceil((2 * xi) / 900) - 1), y = yT - T, pitch = (2 * xi) / (n + 1);
  for (let i = 1; i <= n; i++) {
    const x = -xi + i * pitch;
    b.begin('Cross rail', 'tube with the fixing strip welded flush with its top');
    bar(b, { name: 'Cross rail', section: p.tube, p: [x, -y, zu - T / 2], q: [x, y, zu - T / 2], n: [0, 0, 1], weld: 'pq', label: 'cross rail–long rail', flush: [2] });
    fixingStrip(b, { p: [x + T / 2, -y + 5, zu], q: [x + T / 2, y - 5, zu], out: [1, 0, 0], across: [0, 1, 0], screws: across(y - 5, k.boards).map((v) => v + y - 5), receive: tt, what: s.seat ? 'seat' : 'top' });
    b.end();
  }
  return { n, pitch };
}

/** Size and places of the shelf boards. */
function shelfRows({ p, T, xi, yAt }) {
  const z = p.shelfHeight, span = 2 * xi, size = span <= 750 ? '21x95' : span <= 1100 ? '34x70' : '45x95', [t, w] = size.split('x').map(Number), y = yAt(z) - T - 3;
  return { z, span, size, t, w, y, rows: distributeBoards(-y, y, w, 5) };
}

/** Strip under the shelf, welded on with the leg frame: no welding near the boards. */
function shelfStrip(k, e) {
  const { b, xi } = k, { z, t, y, rows } = shelfRows(k), L = 2 * (y - 6);
  const at = rows.flatMap((r) => { const h = r.a1 - r.a0, d = h >= 70 ? 0.22 * h : 0; return d ? [(r.a0 + r.a1) / 2 - d, (r.a0 + r.a1) / 2 + d] : [(r.a0 + r.a1) / 2]; });
  fixingStrip(b, { p: [e * xi, -L / 2, z], q: [e * xi, L / 2, z], out: [-e, 0, 0], across: [0, 1, 0], screws: at.map((v) => v + L / 2), receive: t, name: 'Shelf strip', what: 'shelf board', slot: 0 });
}

/** Boards on the shelf rails of the two leg frames, between the legs. */
function shelf(k) {
  const { b, xo } = k, { z, span, size, t, w, rows } = shelfRows(k);
  for (const r of rows) b.block({ name: 'Shelf board', section: size, min: [-xo, r.a0, z], max: [xo, r.a1, z + t], visible: 'upper', ...(r.a1 - r.a0 < w - 0.01 ? { rip: r.a1 - r.a0 } : {}) });
  b.bending({ name: 'Shelf board (box of 30 kg)', L: span, t, w, P: 300 });
}

function strength(k, built, { pitch }) {
  const { s, p, b, T, X, xi, xo, zu, yT, inset } = k, steel = tubeStrength(b, p.tube), fy = FY[steel.grade], M = { t: steel.t, w: steel.w, tube: steel.tube, E: E_STEEL, fmd: fy }, { P, name } = s.load;
  const what = s.seat ? 'Seat' : 'Table top';
  b.bending({ name: `${what} (${name})`, L: pitch, t: built.t, w: built.wStrength, P });
  if (inset > 60) b.bending({ name: `End of the top (${name})`, L: inset, t: built.t, w: built.wStrength, P, kind: 'cantilever' });
  b.bending({ name: `Long rail (${name})`, L: 2 * xi, P, ...M });
  b.bending({ name: `Top rail of the leg frame (${name})`, L: 2 * (yT - T), P, ...M });
  const floorRail = p.legShape !== 'open', h = zu - T;
  b.steelCase(sway({ name: 'Frame, pushed lengthwise', H: s.push, h, L: 2 * xi, tube: steel.tube, fy }));
  b.steelCase(sway({ name: 'Frame, pushed across', H: s.push, h, L: 2 * (yT - T), tube: steel.tube, fy, floorRail }));
  b.tilt({ name: name.replace(/^/, 'at the end: '), P, armLoad: Math.max(0, X - xo - (s.seat ? 100 : 0)), armWeight: xo, advice: 'Legs further out.' });
}

function drawn(k) {
  const { s, p, b, X, Y, xo, zu, yF, yT, T } = k, H = p.height;
  b.size('front', [-X, 0, H], [X, 0, H], 'h', 'upper', 0);
  b.size('front', [-xo, 0, 0], [xo, 0, 0], 'h', 'lower', 0);
  b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
  b.size('front', [-X, 0, 0], [-X, 0, zu - T], 'v', 'left', 1);
  b.size('side', [0, -Y, H], [0, Y, H], 'h', 'upper', 0);
  b.size('side', [0, -yF, 0], [0, yF, 0], 'h', 'lower', 0);
  if (yT !== yF) b.size('side', [0, -yT, zu], [0, yT, zu], 'h', 'upper', 1);
  b.infoLine('Outside dimension (L × W × H)', `${p.length} × ${p.width} × ${H} mm`);
  if (!s.seat) b.infoLine('Room for your knees', `${Math.round(zu - T)} mm under the rails`);
  for (const [a, v] of s.info?.(p, k) ?? []) b.infoLine(a, v);
  weldingDone(b, p);
  b.step(`Tack the two leg frames flat on a level floor or bench: outside ${Math.round(zu - FOOT)} mm high. Measure both diagonals, correct, and only then weld all round, alternating between the corners so the frame stays flat.`);
  b.step('Drill the slots in the fixing strips and weld the strips flush with the top of the rails with short stitches.');
  b.step('Stand the leg frames upside down on their top rails on a flat floor. Tack the long rails in the corners and the cross rails between them, check square and diagonals once more, and weld. Grind the welds on the top side flat.');
  b.step(s.rubber ? 'Grind, degrease and paint the frame. Push plugs in the open tube ends and glue the rubber feet under it.' : 'Grind, degrease and paint the frame. Push plugs in the open tube ends and stick the glides under it.');
  b.step(`Lay the ${s.seat ? 'seat' : 'top'} upside down on a blanket, put the frame on it and screw through the middle of the slots with a washer: hand tight, so the wood can move ± ${Math.max(1, Math.round(p.width * 0.005))} mm per side with the seasons.`);
  if (s.shelf && p.lowerShelf) b.step('Lay the boards of the lower shelf on the two shelf strips with 5 mm between them and screw them on from below.');
  if (s.wall) b.step('Put the table in its place and screw it to the wall through the rear long rail: drill Ø8 through the tube and use a washer.');
}

const dining = { P: 1000, name: 'person of 100 kg on it' }, seat = { P: 1000, name: 'person of 100 kg' };

export const weldedTables = [
  { id: 'weldedDiningTable', name: 'Dining table on a welded steel frame', sv: 'Matbord med svetsat stålunderrede', category: 'Kitchen & dining',
    description: 'Thick timber top on a slender black steel frame, without braces: free room for your knees and chairs. You need to be able to weld.',
    std: { length: 1800, width: 900, height: 750, inset: 200 }, range: { length: [1200, 2600], width: [700, 1050], height: [720, 780] },
    shapes: ['closed', 'trapezium', 'open'], load: dining, push: 400,
    info: (p, { xi }) => [['Seats', `${2 * Math.max(1, Math.floor((2 * xi) / 600)) + (p.width >= 850 ? 2 : 0)} people`]] },
  { id: 'weldedBench', name: 'Dining bench on a welded steel frame', sv: 'Matbänk med svetsat stålunderrede', category: 'Kitchen & dining', seat: true, side: 20,
    description: 'Bench to go with the welded dining table: thick seat on two steel frames. You need to be able to weld.',
    std: { length: 1400, width: 340, height: 450, inset: 60 }, insetMax: 150, range: { length: [700, 2200], width: [300, 420], height: [420, 480] },
    shapes: ['closed', 'open'], load: seat, push: 400, info: (p) => [['Seats', `${Math.max(1, Math.floor(p.length / 600))} people`]] },
  { id: 'weldedCoffeeTable', name: 'Coffee table on a welded steel frame', sv: 'Soffbord med svetsat stålunderrede', category: 'Living room',
    description: 'Low table with a timber top and a shelf for magazines in a slender steel frame. You need to be able to weld.',
    std: { length: 1100, width: 600, height: 420, inset: 60 }, insetMax: 150, range: { length: [600, 1400], width: [400, 800], height: [350, 500] },
    shapes: ['closed', 'open'], tube: '30x30x1.5', tubes: ['30x30x1.5', '40x40x1.5', '40x40x2'], load: dining, push: 400, shelf: { range: [100, 200], std: 140 } },
  { id: 'weldedHallTable', name: 'Narrow hall table on a welded steel frame', sv: 'Hallbord med svetsat stålunderrede', category: 'Living room', widthLabel: 'Depth', side: 20, wall: true,
    description: 'Slim console table with a shelf for shoes or baskets, fixed to the wall. You need to be able to weld.',
    std: { length: 1000, width: 300, height: 820, inset: 40 }, insetMax: 150, range: { length: [600, 1400], width: [260, 400], height: [750, 950] },
    shapes: ['closed', 'open'], tops: ['45x145', '21x118'], tube: '30x30x1.5', tubes: ['30x30x1.5', '40x40x1.5', '40x40x2'], load: { P: 300, name: 'leaning with 30 kg' }, push: 200, shelf: { range: [100, 350], std: 160 } },
  { id: 'weldedDesk', name: 'Desk on a welded steel frame', sv: 'Skrivbord med svetsat stålunderrede', category: 'Living room', widthLabel: 'Depth',
    description: 'Wide desk without anything in the way of your knees: timber top on a steel frame that does not wobble while you type. You need to be able to weld.',
    std: { length: 1500, width: 750, height: 740, inset: 60 }, range: { length: [1000, 2000], width: [600, 900], height: [680, 780] },
    shapes: ['open', 'closed', 'trapezium'], load: dining, push: 300 },
  { id: 'weldedBarStool', name: 'Bar stool with a welded steel frame', sv: 'Barstol med svetsat stålunderrede', category: 'Kitchen & dining', seat: true, side: 10, widthLabel: 'Depth',
    description: 'Tall stool with a thick timber seat and a steel footrest all round. You need to be able to weld.',
    std: { length: 360, width: 360, height: 650, inset: 20 }, insetMax: 50, range: { length: [330, 420], width: [320, 400], height: [600, 800] },
    shapes: ['open', 'closed'], tube: '30x30x1.5', tubes: ['30x30x1.5', '40x40x1.5', '40x40x2'], load: seat, push: 400, rung: { range: [180, 350], std: 220 } },
  { id: 'weldedWorkbench', name: 'Heavy workbench on a welded steel frame', sv: 'Arbetsbänk med svetsat stålstativ', category: 'Workshop', widthLabel: 'Depth',
    description: 'Workbench that does not give way when you plane, hammer or clamp: 50 mm tube, thick top and a shelf for heavy things. You need to be able to weld.',
    std: { length: 1800, width: 700, height: 900, inset: 60 }, insetMax: 150, range: { length: [1000, 2500], width: [500, 900], height: [800, 1000] },
    shapes: ['open', 'closed'], tube: '50x50x3', tubes: ['40x40x3', '50x50x2', '50x50x3'], load: { P: 2000, name: '200 kg in one place' }, push: 600, rubber: true, shelf: { range: [120, 400], std: 200 } },
].map(weldedTable);
