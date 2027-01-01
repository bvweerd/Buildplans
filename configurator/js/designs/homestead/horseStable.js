// Loose boxes for horses in an existing building: posts on the floor, partitions of loose structural planks in slots, a front with a sliding
// or hinged door, steel bars above, everything held by a header, a top plate and a tie to the rear wall over every partition.
// Sizes: SJVFS 2021:30 (reprint of 2019:17) ch. 3 § 17–18 and table 1; bars at most 50–60 mm apart, planks 40 mm and solid up to 0.8 × withers:
// German guidelines (BMELV); a kick gives up to 8.7 kN and walls should take 350 J (SLU, epsilon 8162). All read 2026-12-31.
import { axes } from '../../blocks/basis.js';
import { orderHouseFixings } from '../../blocks/houseFixings.js';
import { fixMatParameter, number } from '../../blocks/parameters.js';
import { boxShape, roundShape } from '../../blocks/roundShape.js';
import { template } from '../../language.js';

const T = 45, PW = 145, G = 2, HALF = PW / 2, END = 95;     // timber; post width; gap between planks; post against a wall
const YO = -45, YI = 90, JW = 3 * T;                        // front and inside of the front; width of the jamb
const BAR = 26.9, PITCH = 77, LAP = 60, RUN = 10;           // tube 3/4", 50 mm between the bars; leaf past the opening; leaf from the front
/** Height at the withers up to (m); box area m² and short side mm, the same for a mare with foal; weight kg. */
const CLASSES = {
  h085: { h: 0.85, area: 3, side: 1500, foalArea: 3.5, foalSide: 1600, kg: 150 },
  h107: { h: 1.07, area: 4, side: 1600, foalArea: 4.5, foalSide: 1900, kg: 230 },
  h130: { h: 1.3, area: 5, side: 1900, foalArea: 6.5, foalSide: 2300, kg: 330 },
  h140: { h: 1.4, area: 6, side: 2100, foalArea: 7.5, foalSide: 2500, kg: 400 },
  h148: { h: 1.48, area: 7, side: 2200, foalArea: 8.5, foalSide: 2600, kg: 450 },
  h160: { h: 1.6, area: 8, side: 2350, foalArea: 10, foalSide: 2800, kg: 550 },
  h170: { h: 1.7, area: 9, side: 2500, foalArea: 11, foalSide: 3000, kg: 630 },
  h180: { h: 1.8, area: 10, side: 2700, foalArea: 13, foalSide: 3200, kg: 700 },
  h190: { h: 1.9, area: 11, side: 2800, foalArea: 14, foalSide: 3400, kg: 800 },
};

export default {
  id: 'horseStable', name: 'Loose boxes for horses', sv: 'Hästboxar', category: 'Animals', outside: false,
  description: 'A row of boxes to build inside a barn or shed: kick-proof partitions of structural timber, steel bars above them and a front with a sliding or hinged door. The size follows the Swedish rules for the height of your horse.',
  parameters: [
    { id: 'horse', label: 'Height of the horse at the withers', group: 'Dimensions', type: 'choice', defaultValue: 'h170', options: Object.entries(CLASSES).map(([value, k]) => ({ value, label: `up to ${Math.round(k.h * 100)} cm` })) },
    { id: 'foal', label: 'Room for a mare with foal', group: 'Dimensions', type: 'tick', defaultValue: false },
    number('boxes', 'Number of boxes', 1, 4, 2, { step: 1, unit: '' }),
    number('width', 'Width of a box', 1600, 4000, 3000, { hint: 'clear, between the partitions' }),
    number('depth', 'Depth of a box', 1600, 4500, 3000, { hint: 'clear, from the front to the wall of the building' }),
    number('height', 'Height of the boxes', 2000, 2800, 2450, { step: 50 }),
    number('ceiling', 'Ceiling height in the building', 2100, 5000, 2800, { step: 50, hint: 'at the lowest place above the boxes' }),
    { id: 'door', label: 'Door', group: 'Layout', type: 'choice', defaultValue: 'sliding', options: [{ value: 'sliding', label: 'sliding door: nothing in the aisle' }, { value: 'hinged', label: 'hinged door, opens into the aisle' }] },
    number('doorWidth', 'Clear width of the door', 900, 1400, 1200, { hint: '1200 is the usual minimum for a horse' }),
    { id: 'ends', label: 'Ends of the row', group: 'Layout', type: 'choice', defaultValue: 'left', options: [{ value: 'both', label: 'between two walls' }, { value: 'left', label: 'wall on the left, free on the right' }, { value: 'free', label: 'free at both ends' }] },
    { id: 'partition', label: 'Top of the partitions', group: 'Layout', type: 'choice', defaultValue: 'bars', options: [{ value: 'bars', label: 'steel bars' }, { value: 'open', label: 'open: for horses that get along' }] },
    { id: 'edging', label: 'Steel angle on the edges they can chew', group: 'Layout', type: 'tick', defaultValue: true },
    
  ],
  groups: () => ['structural'],
  fixMat: () => 'hotDipGalvanised',     // an unheated, damp building that is washed out
  build(p, b) {
    const k = layout(p, b);
    for (let i = 0; i <= k.n; i++) post(k, i);
    for (let i = 0; i <= k.n; i++) if (!k.lines[i].wall) partition(k, k.lines[i]);
    for (let i = 0; i < k.n; i++) front(k, i);
    overhead(k);
    for (let i = 0; i < k.n; i++) boxDoor(k, i);
    orderHouseFixings(b); report(k); strength(k); advice(k);
  },
};

// ---------- sizes ----------
/** All sizes, with the minimum of the rules; lines: the partitions and end walls (x of the middle, wall: −1 / 1 for a wall on the left / right). */
function layout(p, b) {
  const c = CLASSES[p.horse] ?? CLASSES.h170, area = p.foal ? c.foalArea : c.area, side = p.foal ? c.foalSide : c.side, up = (x) => Math.ceil(x / 50) * 50;
  let w = Math.max(p.width, side), d = Math.max(p.depth, side);
  if (w * d < area * 1e6) d = up((area * 1e6) / w);
  if (d > 4500) { d = 4500; w = up((area * 1e6) / d); }
  if (w !== p.width || d !== p.depth) b.adjusted(template('Box made {w} × {d} mm: for this horse the rules ask at least {area} m² and a short side of {side} mm.', { w, d, area, side }));
  const ceiling = 1.5 * c.h * 1000;
  if (p.ceiling < ceiling) b.message('error', template('The ceiling is too low for this horse: at least {h} mm (1.5 × the height at the withers).', { h: Math.round(ceiling) }));
  const barred = up(1.3 * c.h * 1000);
  let H = Math.max(p.height, barred, 2000);
  if (H !== p.height) b.adjusted(template('Boxes made {h} mm high: 1.3 × the height at the withers, so a horse cannot get its head or a leg over the bars.', { h: H }));
  if (H > p.ceiling - 50) { H = p.ceiling - 50; b.adjusted(template('Boxes made {h} mm high, to stay below the ceiling.', { h: H })); }
  const heavy = c.kg > 650, BW = heavy ? 195 : 145, zt = H - 2 * T, n = Math.round(p.boxes), pitch = w + T;
  const rows = Math.min(Math.ceil((0.8 * c.h * 1000 - 2 * T) / (BW + G)), Math.floor((zt - 400) / (BW + G))), zc = T + rows * (BW + G);
  const lines = Array.from({ length: n + 1 }, (_, i) => {
    const x = i * pitch, wall = i === 0 && p.ends !== 'free' ? -1 : i === n && p.ends === 'both' ? 1 : 0;
    const [l, r] = wall < 0 ? [x + T / 2, x + T / 2 + END] : wall > 0 ? [x - T / 2 - END, x - T / 2] : [x - HALF, x + HALF];
    return { x, wall, l, r };
  });
  const k = { p, b, c, w, d, D: YI + d, H, zt, zh: zt - PW, BW, bs: `45x${BW}`, rows, zc, n, lines, area, side, sliding: p.door !== 'hinged', door: p.doorWidth, bars: 0, edges: 0 };
  doorFits(k);
  return k;
}

/** Narrower or hinged door when the leaf cannot park in front of the fixed part. */
function doorFits(k) {
  const { b, lines, n } = k, room = (i) => (lines[i + 1].wall ? lines[i + 1].l + END - 5 : lines[i + 1].r - LAP - 10) - lines[i].r;
  const most = Math.min(...Array.from({ length: n }, (_, i) => room(i))), widest = Math.floor((most - 2 * LAP) / 2 / 10) * 10, fixed = lines[1].l - lines[0].r - JW - 250;
  if (k.sliding && k.door > widest) {
    if (widest >= 1000 || (widest >= 900 && k.c.h < 1.5)) { k.door = widest; b.adjusted(template('Door made {w} mm wide: a wider sliding door cannot park in front of its own box.', { w: widest })); }
    else { k.sliding = false; b.adjusted('Hinged door instead of a sliding one: the box is too narrow to park a sliding door in front of it.'); }
  }
  if (!k.sliding && k.door > fixed) { k.door = Math.floor(fixed / 10) * 10; b.adjusted(template('Door made {w} mm wide, so it fits in the front beside the posts.', { w: k.door })); }
}

// ---------- shared details ----------
const screw = (b, type, pos, dir, through, receive, insertion, label) => b.screw({ pos, dir, through, receive, insertion, type, label });

/** Steel angle on a long edge along x or y (display); counts its length. */
function edging(k, name, lo, hi) {
  if (!k.p.edging) return;
  boxShape(k.b, name, lo, hi, '#9aa0a4');
  k.edges += Math.max(hi[0] - lo[0], hi[1] - lo[1]);
}

/** Bars from the capping (hole 25 deep) into the rail above, evenly spaced over from … to along axis a (0 = x, 1 = y). */
function barsBetween(k, a, from, to, across, z0, z1) {
  const { b } = k, n = Math.max(1, Math.ceil((to - from - 50) / PITCH) - 1), step = (to - from + BAR) / (n + 1);
  for (let i = 1; i <= n; i++) {
    const s = from - BAR / 2 + i * step, at = (z) => (a ? [across, s, z] : [s, across, z]);
    roundShape(b, 'Steel bar', at(z0 - 25), 2, BAR / 2, z1 - z0 + 50, '#a9afb3');
    b.hole({ pos: at(z0), dir: [0, 0, -1], d: 28, L: 25, label: 'blind hole Ø28 × 25 for a steel bar' });
    b.hole({ pos: at(z1), dir: [0, 0, 1], d: 28, L: 25, label: 'blind hole Ø28 × 25 for a steel bar' });
    k.bars += (z1 - z0 + 50) / 1000;
  }
}

// ---------- posts and partitions ----------
/** Front post of three pieces 45 thick: the front one is shorter and carries the header. Against a wall it is 95 wide. */
function post(k, i) {
  const { b, lines, zt, zh } = k, { l, r, wall } = lines[i], size = wall ? '45x95' : '45x145', xm = (l + r) / 2, e = wall ? 22 : 40;
  b.begin(wall ? 'Wall post' : 'Front post', 'three pieces screwed together; the shorter one carries the header');
  b.block({ name: 'Post front piece', section: size, min: [l, YO, 0], max: [r, 0, zh], remark: 'round over the edges (r 5)' });
  for (const y of [0, T]) b.block({ name: 'Post piece', section: size, min: [l, y, 0], max: [r, y + T, zt], remark: 'round over the edges (r 5)' });
  for (let j = 0, m = Math.ceil((zh - 200) / 300); j <= m; j++) {
    const z = 100 + (j * (zh - 200)) / m, s = j % 2 ? 1 : -1;
    screw(b, 'structuralScrew5', [xm + s * e, T, z], [0, -1, 0], T, T, 35, 'post piece–post front piece');
    screw(b, 'structuralScrew5', [xm - s * e, 2 * T, z], [0, -1, 0], T, T, 35, 'post piece–post piece');
  }
  if (wall) for (const [f, dy] of [[0.06, 22], [0.35, 66], [0.65, 22], [0.94, 66]]) { b.hole({ pos: [wall < 0 ? r : l, dy, f * zt], dir: [wall, 0, 0], d: 10, L: END, label: 'frame screw 10 × 160 into the wall of the building' }); }
  else {
    b.hardware({ id: 'footingAnchor40', pos: [l, YO + 21, 45], n: [-1, 0, 0], as: [0, 0, 1], size: [90, 40, 2.5], label: 'floor anchor', explanation: 'beside the post in the recess of the front: 4 anchor screws 5 × 35 in the wood, 1 concrete screw 10 × 80 in the floor' });
  }
  b.end();
}

/** Partition: wall post, slots of guides, loose planks linked by steel pins, a capping and bars. */
function partition(k, { x }) {
  const { b, D, zt, zc, rows, BW, bs, p } = k, A = axes(b, { o: [x, 0, 0] }), y0 = YI, y1 = D - T;
  b.begin('Partition', 'wall post, guides, loose planks, capping and bars');
  A.block('Partition wall post', '45x145', [-HALF, y1, 0], [HALF, D, zt + T], { remark: 'plumb against the wall of the building' });
  for (const [u, z] of [[-40, 0.05], [40, 0.05], [0, 0.35], [0, 0.65], [-40, 0.93], [40, 0.93]]) { b.hole({ pos: A.p(u, y1, z * zt), dir: [0, 1, 0], d: 10, L: T, label: 'frame screw 10 × 120 into the wall of the building' }); }
  A.block('Floor sill', '45x45', [-T / 2, y0, 0], [T / 2, y1, T], { groups: ['pressureTreated'], remark: 'on a strip of roofing felt' });
  for (let j = 0, m = Math.max(1, Math.ceil((y1 - y0 - 300) / 700)); j <= m; j++) { b.hole({ pos: A.p(0, y0 + 150 + (j * (y1 - y0 - 300)) / m, T), dir: [0, 0, -1], d: 8, L: T, label: 'concrete screw 10 × 80 into the floor' }); }
  const zs = (m) => Array.from({ length: m + 1 }, (_, j) => 70 + (j * (zc - 140)) / m);
  for (const s of [-1, 1]) for (const [ya, back] of /** @type {[number, boolean][]} */ ([[y0, false], [y1 - 70, true]])) {
    const u = s * (T / 2 + 1);
    A.block('Plank guide', '45x70', [Math.min(u, u + s * T), ya, 0], [Math.max(u, u + s * T), ya + 70, zc], { remark: 'round over the edges (r 5)' });
    for (const z of zs(back ? 7 : 5)) screw(b, 'structuralScrew6', A.p(u + s * T / 2, back ? ya : ya + 70, z), [0, back ? 1 : -1, 0], 70, back ? T : 2 * T, back ? 40 : 70, 'plank guide–post');
  }
  const pins = [0.25, 0.5, 0.75].map((f) => y0 + f * (y1 - y0));
  for (let i = 0; i < rows; i++) {
    const z = T + i * (BW + G);
    A.block('Partition plank', bs, [-T / 2, y0 + 2, z], [T / 2, y1 - 2, z + BW], { loose: true, visible: 'front', remark: 'drop into the slot from above; round over the edges' });
    if (i < rows - 1) for (const y of pins) b.hole({ pos: A.p(0, y, z + BW), dir: [0, 0, -1], d: 10, L: 40, label: 'hole Ø10 × 40 for a steel pin between two planks (also in the plank above)' });
  }
  b.article('steelPin10', 3 * (rows - 1), 'between the planks of a partition, so three planks share a kick');
  const open = p.partition === 'open';
  A.block('Partition capping', '45x145', [-HALF, y0, zc], [HALF, y1, zc + T], { remark: 'round over the edges (r 5)' });
  for (const s of [-1, 1]) for (const y of [y0 + 18, y0 + 52, y1 - 52, y1 - 18]) screw(b, 'structuralScrew5', A.p(s * (T + 1), y, zc + T), [0, 0, -1], T, 200, 55, 'capping–plank guide');
  for (let j = 1, m = Math.ceil((y1 - y0) / 500); j < m; j++) screw(b, 'structuralScrew5', A.p(j % 2 ? 9 : -9, y0 + (j * (y1 - y0)) / m + 38, zc + T), [0, 0, -1], T, BW, 55, 'capping–partition plank');
  for (const s of [-1, 1]) edging(k, 'Steel angle', [x + s * HALF - (s > 0 ? 30 : 0), y0, zc + T], [x + s * HALF + (s > 0 ? 0 : 30), y1, zc + T + 2]);
  if (!open) barsBetween(k, 1, y0, y1, x, zc + T, zt + T);
  b.end();
}

// ---------- front ----------
/** Front of box i: jamb, closed part with lying planks and bars. The opening lies against the left post. */
function front(k, i) {
  const { b, lines, door, zt, zh, zc, rows, BW, bs } = k, xj = lines[i].r + door, x0 = xj + JW, x1 = lines[i + 1].l;
  b.begin('Box front', 'jamb and closed part beside the door');
  for (const u of [0, T]) b.block({ name: 'Door jamb piece', section: '45x145', rip: 135, ripCuts: 1, min: [xj + u, YO, 0], max: [xj + u + T, YI, zh], remark: 'round over the edges (r 5)' });
  b.block({ name: 'Long jamb piece', section: '45x95', rip: 90, ripCuts: 1, min: [xj + 2 * T, 0, 0], max: [x0, YI, zt], remark: 'behind the header, up to the top plate' });
  for (const f of [0.05, 0.2, 0.4, 0.6, 0.8, 0.96]) b.bolt({ pos: [xj, 45, f * zh], dir: [1, 0, 0], clamp: JW, d: 10, label: 'jamb pieces (round head in the doorway)' });
  b.hardware({ id: 'footingAnchor40', pos: [xj + 2 * T, YO + 21, 45], n: [1, 0, 0], as: [0, 0, 1], size: [90, 40, 2.5], label: 'floor anchor', explanation: 'beside the jamb in the recess of the front: 4 anchor screws 5 × 35 in the wood, 1 concrete screw 10 × 80 in the floor' });
  if (k.sliding) b.hardware({ id: 'stableGuide', pos: [xj + 45, YO, 32], n: [0, -1, 0], as: [1, 0, 0], size: [70, 60, 6], label: 'floor guide', explanation: 'steel guide that grips round the bottom of the door on both sides, on the jamb and the floor; fit it when the door hangs' });
  b.block({ name: 'Floor sill', section: '45x45', groups: ['pressureTreated'], min: [x0, T, 0], max: [x1, YI, T], remark: 'on a strip of roofing felt' });
  for (const x of [x0 + 120, x1 - 120]) b.hole({ pos: [x, 1.5 * T, T], dir: [0, 0, -1], d: 8, L: T, label: 'concrete screw 10 × 80 into the floor' });
  const ribs = x1 - x0 > 1500 ? [(x0 + x1) / 2 - 35] : [];
  for (const [xa, s] of /** @type {[number, number][]} */ ([[x0, -1], [x1 - 70, 1], ...ribs.map((x) => [x, 0])])) {
    b.block({ name: 'Front batten', section: '45x70', min: [xa, 0, 0], max: [xa + 70, T, zc] });
    if (s) for (let j = 0; j <= 7; j++) screw(b, 'structuralScrew6', [s < 0 ? xa + 70 : xa, 22, 60 + (j * (zc - 120)) / 7], [s, 0, 0], 70, s < 0 ? T : END, s < 0 ? 38 : 60, 'front batten–post');
  }
  for (let r = 0; r < rows; r++) {
    const z = T + r * (BW + G);
    b.block({ name: 'Front plank', section: bs, min: [x0, T, z], max: [x1, YI, z + BW], visible: 'front', remark: 'smooth side towards the horse' });
    for (const xa of [x0, x1 - 70, ...ribs]) for (const [dx, dz] of [[22, 38], [48, BW - 38]]) screw(b, 'structuralScrew5', [xa + dx, 0, z + dz], [0, 1, 0], T, T, 35, 'front batten–front plank (from the aisle)');
  }
  b.block({ name: 'Front capping', section: '45x95', rip: 90, ripCuts: 1, min: [x0, 0, zc], max: [x1, YI, zc + T], remark: 'round over the edges (r 5)' });
  for (let j = 0, m = Math.ceil((x1 - x0) / 450); j <= m; j++) screw(b, 'structuralScrew5', [x0 + 50 + (j * (x1 - x0 - 100)) / m, 70, zc + T], [0, 0, -1], T, BW, 55, 'capping–front plank');
  edging(k, 'Steel angle', [x0, YI - 30, zc + T], [x1, YI, zc + T + 2]);
  barsBetween(k, 0, x0, x1, 45, zc + T, zt);
  b.end();
}

/** Header, top plate and the rails over the partitions that tie the front to the rear wall. */
function overhead(k) {
  const { b, lines, n, zt, zh, D, door, p } = k;
  b.begin('Header, top plate and ties', 'header on the short post pieces, plate flat on top, a rail over every partition to the rear wall');
  for (let i = 0; i < n; i++) {
    const a = lines[i], c = lines[i + 1], xa = a.wall ? a.l : i ? a.x : a.l, xb = c.wall ? c.r : i < n - 1 ? c.x : c.r, xj = a.r + door;
    b.block({ name: 'Front header', section: '45x145', min: [xa, YO, zh], max: [xb, 0, zt], remark: 'joints in the middle of a post' });
    b.block({ name: 'Top plate', section: '45x145', min: [xa, YO, zt], max: [xb, YO + PW, zt + T], remark: 'joints in the middle of a post' });
    for (const [x, s] of [[xa, 1], [xb, -1]]) {
      for (const dz of [35, 110]) screw(b, 'structuralScrew5', [x + s * 36, YO, zh + dz], [0, 1, 0], T, 2 * T, 70, 'header–post');
      for (const y of [22, 68]) for (const e of [20, 52]) screw(b, 'structuralScrew6', [x + s * e, y, zt + T], [0, 0, -1], T, 300, 95, 'top plate–post');
    }
    for (const dz of [35, 110]) screw(b, 'structuralScrew5', [xj + 2.5 * T, YO, zh + dz], [0, 1, 0], T, YI, 70, 'header–long jamb piece');
    for (const y of [22, 68]) screw(b, 'structuralScrew6', [xj + 2.5 * T, y, zt + T], [0, 0, -1], T, 300, 95, 'top plate–long jamb piece');
    for (let j = 1, m = Math.ceil((xb - xa) / 500); j < m; j++) screw(b, 'structuralScrew5', [xa + (j * (xb - xa)) / m + 13, YO + 22, zt + T], [0, 0, -1], T, PW, 55, 'top plate–header');
  }
  for (const { x, wall } of lines) {
    if (wall) continue;
    b.block({ name: 'Partition tie', section: '45x145', min: [x - HALF, YO, zt + T], max: [x + HALF, D, zt + 2 * T], remark: 'from the front to the rear wall' });
    for (const s of [-1, 1]) {
      for (const y of [-10, 45]) screw(b, 'structuralScrew5', [x + s * 45, y + 6 * s, zt + 2 * T], [0, 0, -1], T, T, 40, 'partition tie–top plate');
      screw(b, 'structuralScrew6', [x + s * 45, D - 22, zt + 2 * T], [0, 0, -1], T, 300, 95, 'partition tie–wall post');
    }
  }
  if (k.sliding) for (let i = 0; i < n; i++) {
    const xl = lines[i].r - LAP, L = 2 * door + 2 * LAP, y = YO - RUN - T;
    boxShape(b, 'Sliding rail', [xl, y - 17, zt - 90], [xl + L, y + 17, zt - 52], '#8f969a');
    for (let j = 0, m = Math.ceil(L / 600); j <= m; j++) {
      const x = xl + 40 + (j * (L - 80)) / m;
      boxShape(b, 'Rail bracket', [x - 20, y - 20, zt - 52], [x + 20, YO, zt - 46], '#8f969a');
      boxShape(b, 'Rail bracket', [x - 20, YO - 5, zt - 52], [x + 20, YO, zt - 5], '#8f969a');
      b.hole({ pos: [x, YO, zt - 25], dir: [0, 1, 0], d: 8, L: T, label: 'bolt or coach screw M10 of the rail bracket' });
    }
    b.article('stableRail', L / 1000, 'level on the header, with a stop at both ends');
  }
  b.end();
  if (p.edging) b.article('steelAngle30', Math.ceil(k.edges / 100) / 10, 'on the edges of the cappings, screwed on with the screw heads flush');
}

// ---------- door ----------
/** Leaf: lying planks on the inside of upright stiles, a capping and a top rail with bars between them. yo: outer face. */
function leaf(k, { x0, x1, z0, z1, yo }) {
  const { b, zc, rows, BW, bs } = k, yi = yo + T, y2 = yo + 2 * T, L = x1 - x0, xm = (x0 + x1) / 2;
  for (const x of [x0, x1 - PW]) {
    b.block({ name: 'Door stile', section: '45x145', min: [x, yo, z0], max: [x + PW, yi, z1 - T], remark: 'round over the edges (r 5)' });
    b.block({ name: 'Inner door stile', section: '45x145', min: [x, yi, zc], max: [x + PW, y2, z1 - T], remark: 'round over the edges (r 5)' });
    for (const [dx, f] of [[35, 0.12], [110, 0.3], [35, 0.5], [110, 0.7], [35, 0.88]]) screw(b, 'structuralScrew5', [x + dx, yo, zc + f * (z1 - T - zc)], [0, 1, 0], T, T, 35, 'door stile–inner door stile');
  }
  b.block({ name: 'Door mid stile', section: '45x145', min: [xm - HALF, yo, z0 + 95], max: [xm + HALF, yi, zc], remark: 'round over the edges (r 5)' });
  b.block({ name: 'Door bottom rail', section: '45x95', min: [x0 + PW, yo, z0], max: [x1 - PW, yi, z0 + 95], remark: 'round over the edges (r 5)' });
  for (let j = 0, m = 4; j <= m; j++) screw(b, 'structuralScrew5', [x0 + PW + 60 + (j * (L - 2 * PW - 120)) / m, yo, z0 + (j % 2 ? 72 : 48)], [0, 1, 0], T, T, 35, 'door bottom rail–door plank');
  for (let r = 0; r < rows; r++) {
    const z = T + r * (BW + G);
    b.block({ name: 'Door plank', section: bs, min: [x0, yi, z], max: [x1, y2, z + BW], visible: 'front', remark: 'smooth side towards the horse' });
    for (const x of [x0, x1 - PW, xm - HALF]) for (const [dx, dz] of /** @type {[number, number][]} */ ([[35, 38], [110, BW - 38]])) screw(b, 'structuralScrew5', [x + dx, yo, z + (r || x !== xm - HALF ? dz : BW - 38)], [0, 1, 0], T, T, 35, 'door stile–door plank (from the aisle)');
  }
  b.block({ name: 'Door capping', section: '45x95', rip: 90, ripCuts: 1, min: [x0 + PW, yo, zc], max: [x1 - PW, y2, zc + T], remark: 'round over the edges (r 5)' });
  for (const f of [0.08, 0.36, 0.64, 0.92]) screw(b, 'structuralScrew5', [x0 + PW + f * (L - 2 * PW), yi + 25, zc + T], [0, 0, -1], T, BW, 55, 'capping–door plank');
  for (const s of [-1, 1]) screw(b, 'structuralScrew6', [xm + s * 45, yo + 22, zc + T], [0, 0, -1], T, 300, 95, 'capping–door mid stile');
  b.block({ name: 'Door top rail', section: '45x95', rip: 90, ripCuts: 1, min: [x0, yo, z1 - T], max: [x1, y2, z1], remark: 'round over the edges (r 5)' });
  for (const x of [x0, x1 - PW]) for (const dx of [35, 110]) for (const y of [yo + 22, yi + 22]) screw(b, 'structuralScrew6', [x + dx, y, z1], [0, 0, -1], T, 300, 95, 'door top rail–door stile');
  edging(k, 'Steel angle', [x0 + PW, y2 - 30, zc + T], [x1 - PW, y2, zc + T + 2]);
  const before = k.bars;
  barsBetween(k, 0, x0 + PW, x1 - PW, yi, zc + T, z1 - T);
  return (T * (2 * PW * (z1 - z0) + 2 * PW * (z1 - zc) + PW * zc + L * (zc + 270)) * 450) / 1e9 + 1.45 * (k.bars - before) + 8;
}

function boxDoor(k, i) {
  const { b, lines, door, zt, zh, zc, sliding } = k, xl = lines[i].r, xj = xl + door;
  b.newUnit();                                             // it hangs on its rail or hinges, free of the front
  if (sliding) {
    const yo = YO - RUN - 2 * T, x0 = xl - LAP, x1 = xj + LAP, z1 = zt - 115;
    b.begin('Sliding box door', 'stiles with lying planks behind them, bars above; hangs on two rollers');
    k.leafKg = leaf(k, { x0, x1, z0: 25, z1, yo });
    for (const x of [x0 + HALF, x1 - HALF]) {
      b.hardware({ id: 'stableRoller', pos: [x, yo, z1 - 100], n: [0, -1, 0], as: [0, 0, 1], size: [200, 50, 5], label: 'roller with strap', explanation: 'on the outside of the door stile, bolted through; the wheels run in the rail' });
      for (const dz of [150, 60]) b.hole({ pos: [x, yo, z1 - dz], dir: [0, 1, 0], d: 11, L: 2 * T, label: 'bolt M10 of the roller strap, round head on the inside' });
      boxShape(b, 'Roller', [x - 45, yo + T - 12, z1], [x + 45, yo + T + 12, zt - 60], '#6f7679');
    }
    for (const z of [zc - 60, 160]) b.hardware({ id: 'stableLatch', pos: [x0 + 55, yo, z], n: [0, -1, 0], as: [1, 0, 0], size: [100, 45, 8], label: 'stable latch (handle)', explanation: 'sliding door: spring latch that needs two movements, its U-shaped keeper on the post; one high and one at the bottom' });
    b.end();
    return;
  }
  const x0 = xl + 8, x1 = xj - 8, z1 = zh - 10;
  b.begin('Hinged box door', 'stiles with lying planks behind them, bars above; three bolted hinges');
  k.leafKg = leaf(k, { x0, x1, z0: 25, z1, yo: YO });
  for (const z of [200, zc - 60, z1 - 200]) {
    b.hardware({ id: 'stableHinge', pos: [x0 + 62, YO, z], n: [0, -1, 0], as: [1, 0, 0], hingeAxis: [0, 0, 1], pin: [xl + 4, YO, z], size: [110, 80, 6], label: 'hinge plate', explanation: 'hinged door: bolted through the stile with M10, the pin on a plate on the post' });
    for (const dx of [40, 90]) b.hole({ pos: [x0 + dx, YO, z + (dx - 65) * 0.7], dir: [0, 1, 0], d: 11, L: 2 * T, label: 'bolt M10 of the hinge plate, round head on the inside' });
  }
  for (const z of [zc - 60, 160]) b.hardware({ id: 'stableLatch', pos: [x1 - 55, YO, z], n: [0, -1, 0], as: [1, 0, 0], size: [100, 45, 8], label: 'stable latch (handle)', explanation: 'hinged door: spring latch that needs two movements, its keeper on the jamb; one high and one at the bottom' });
  b.end();
}

// ---------- strength, sizes and advice ----------
/** Kick: 8.7 kN at most, on a springy plank wall no more than the energy gives: F = √(2·U·k), U = 250 J at 650 kg after the loss of the impact. */
function kick(kg, { L, t, w, n }) {
  const stiff = (48 * 11000 * ((n * w * t ** 3) / 12)) / L ** 3, U = 250e3 * (kg / 650);
  return Math.min(8700 * Math.min(1.2, kg / 650), Math.sqrt(2 * U * stiff));
}

function strength(k) {
  const { b, c, d, BW, zt, lines, door, w } = k, fmd = 33;                   // impact, C24: 24 × 1.27 (short, thin) × 1.1 (instantaneous)
  const wall = { L: d - 70 - 2 * 70 + 45, t: T, w: BW, n: 3 }, x0 = lines[0].r + door + JW, free = lines[1].l - x0;
  const plank = { L: Math.max(400, free > 1500 ? free / 2 : free - 140), t: T, w: BW, n: 3 }, hit = 8700 * Math.min(1.2, c.kg / 650);
  b.bending({ name: 'Partition planks (a kick in the middle, three planks share it)', ...wall, P: kick(c.kg, wall), fmd, g: 1, limit: 15 });
  b.bending({ name: 'Front planks (a kick in the middle)', ...plank, P: kick(c.kg, plank), fmd, g: 1, limit: 15 });
  b.bending({ name: 'Door jamb (a kick beside the door, 1 m high)', L: (4 * 1000 * (zt - 1000)) / zt, t: 135, w: T, n: 2, P: hit, fmd, g: 1, limit: 60 });
  b.bending({ name: 'Top plate (holds the top of the jamb)', L: w, t: PW, w: T, P: (hit * 1000) / zt, fmd, g: 1, limit: 60 });
  if (k.sliding) b.bending({ name: 'Front header (the open door hangs on it)', L: w, t: PW, w: T, P: k.leafKg * 9.81 + 600 });
}

function report(k) {
  const { b, p, c, w, d, D, H, zt, zh, zc, lines, n, door, area, side } = k, xa = lines[0].l, xb = lines[n].r, out = YO - (k.sliding ? RUN + 2 * T : 0);
  const anchors = b.hardwareItems.filter((h) => h.id === 'footingAnchor40').length;
  b.article('concreteScrew', b.holes.filter((h) => h.label.startsWith('concrete screw')).length + anchors, 'sills and floor anchors to the floor');
  b.article('stableTube', Math.ceil(k.bars * 10) / 10, 'sawn to length, edges filed smooth; loose in the holes');
  b.infoLine('Outside dimension (W × D × H)', `${Math.round(xb - xa)} × ${Math.round(D - out)} × ${H} mm`);
  b.infoLine('Box, clear', `${w} × ${d} mm = ${((w * d) / 1e6).toFixed(1)} m²`);
  b.infoLine('Smallest box for this horse', `${area} m², short side ${side} mm (SJVFS 2021:30)`);
  b.infoLine('Doorway', `${door} × ${zh} mm`);
  b.infoLine('Closed part', `${zc + T} mm high, bars 50 mm apart above it`);
  b.infoLine('Door leaf', `± ${Math.round(k.leafKg)} kg`);
  b.size('front', [xa, 0, H], [xb, 0, H], 'h', 'upper', 0);
  for (let i = 0; i < n; i++) b.size('front', [lines[i].x + T / 2, 0, 0], [lines[i + 1].x - T / 2, 0, 0], 'h', 'lower', 1);
  b.size('front', [lines[0].r, 0, 0], [lines[0].r + door, 0, 0], 'h', 'lower', 0);
  b.size('front', [xb, 0, 0], [xb, 0, H], 'v', 'right', 1);
  b.size('front', [xb, 0, 0], [xb, 0, zc + T], 'v', 'right', 0);
  b.size('front', [xa, 0, 0], [xa, 0, zh], 'v', 'left', 0);
  b.size('side', [0, YI, 0], [0, D, 0], 'h', 'lower', 0);
  b.size('side', [0, out, 0], [0, D, 0], 'h', 'lower', 1);
  b.step('Mark the row on the floor: the front line, the middle of every partition, the diagonals. Find out what the floor and the walls are made of and choose the anchors for it.');
  b.step('Screw every post together from its three pieces, with the shorter piece at the front. Set the posts plumb with a temporary brace and anchor them to the floor and the wall.');
  b.step('Partitions: wall post and floor sill first, then the guides. Drop the planks in from above, with three steel pins between every two planks. Screw the capping on.');
  b.step('Fronts: bolt the jamb pieces together and anchor them to the floor. Screw the battens on the post and the jamb, the planks from the bottom up from the aisle, then the capping.');
  b.step('Drill the holes for the bars in the cappings and in the rails that come above them at the same time, so they line up. Set the bars in the cappings of partitions and fronts.');
  b.step('Lay the header on the short post pieces and the jambs and screw it on. Lower the top plate over the bars of the fronts and the ties over those of the partitions, and screw them down.');
  b.step(k.sliding ? 'Make the doors flat on the floor. Bolt the rail level to the header, hang the door on its rollers, fit both stops, the floor guide and the latches.' : 'Make the doors flat on the floor, hang them on three hinges with 8 mm of room on both sides, and fit the latches.');
  b.step('Round over every edge a horse can reach, fix the steel angle on the cappings, file the screw heads smooth and feel along everything with your bare hand.');
  if (c.kg > 650) b.infoLine('Planks', '45 × 195 mm, for a heavy horse');
  if (p.ends !== 'both') b.infoLine('Free end', 'closed with a partition as well');
}

function advice(k) {
  const { b, p, c, door, sliding } = k;
  b.message('info', template('The planks are calculated for a kick of a horse of ± {kg} kg: they spring and may crack, but should not break through. Use straight planks of class C24 without large knots in the middle, and replace a cracked plank the same day: they lift out.', { kg: c.kg }));
  b.message('info', 'The bars keep heads and hooves out, but a full kick can bend them. A horse that kicks high needs planks up to the top or another place.');
  b.message('info', 'The building carries the row: the rear wall and the end walls have to be solid up to the height of the closed part. A wall of thin boards or sheet needs the same planks on battens on the inside.');
  b.message('info', 'Horses have to see, hear and smell each other. Light, water, a place for hay and a lying area that stays dry come on top of this drawing; the lowest wire, lamp or socket belongs out of reach.');
  b.message('info', 'Floor: rough concrete or rubber mats on concrete, level or with a slope of 1–2 % to a drain outside the box; a grating in a box takes no hoof or shoe. Let the floor under the sills dry out.');
  b.message('info', 'Ventilation: air in along the eaves and out at the ridge, no draught on the horse; at most 80 % relative humidity and 10 ppm ammonia. Never close the boxes up to the ceiling.');
  b.message('info', sliding ? 'Keep the aisle at least 2.4 m wide, better 3 m, and free on both sides, so a horse can turn and everyone gets out in a fire.' : template('The door swings out into the aisle: keep at least {w} mm there, and open it all the way against the front before you lead a horse through.', { w: Math.max(2400, 2 * door) }));
  b.message('info', 'Use untreated timber where a horse can chew; the treated sills lie under the planks. Before you build a stable for hire or for more than a few horses, ask the county board (länsstyrelsen) and your insurance company about approval and fire safety.');
  if (door < 1200 && c.h > 1.48) b.message('warning', 'The door is narrower than 1200 mm: a horse knocks its hip on it easily. Choose a wider box or a hinged door.');
  if (p.partition === 'open') b.message('info', 'Open partitions: only for horses that know each other well. Feed them apart, and watch the first days.');
  if (p.foal) b.message('info', 'With a foal: fill the gap under the door with a loose plank or thick bedding, and hang water and hay so that no small hoof gets caught.');
}
