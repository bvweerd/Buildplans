// Window box: a planter of two rows of boards with a liner, on timber brackets against the wall (45 mm of air behind it, so the
// wall stays dry) or on wedge-shaped runners on a deep window sill.
import { distribution } from '../blocks/basis.js';
import { knee } from '../blocks/brace.js';
import { finishParameter, fixMatParameter, number, sizeChoice, speciesParameter, WOOD_OUTSIDE_PANEL } from '../blocks/parameters.js';
import { parseSize } from '../core/catalogue.js';
import { rad } from '../core/geo.js';

const LT = 28, LB = 45, SLAT = 22, RIM = 70, OV = 20, AIR = 45, LATH = { section: '28x45', groups: ['pressureTreated', 'batten'] };
/** Wet potting soil with plants, kg per litre. */
const SOIL = 1.6;

export default {
  id: 'windowBox', name: 'Window box', sv: 'Fönsterlåda / balkonglåda', category: 'Kitchen garden', outside: true,
  description: 'Planter under the window with a liner, a slatted bottom that drains and a mitred rim. On timber brackets with air behind the box, or on wedge-shaped runners on a deep sill.',
  parameters: [
    number('length', 'Length', 400, 2400, 1000, { hint: 'as wide as the window with its architraves looks best' }),
    number('depth', 'Depth of the box', 180, 320, 220),
    { id: 'mounting', label: 'Mounting', group: 'Layout', type: 'choice', defaultValue: 'wall', options: [{ value: 'wall', label: 'on brackets against the wall' }, { value: 'sill', label: 'on a deep window sill' }] },
    { id: 'sillSlope', label: 'Slope of the sill', group: 'Layout', type: 'number', unit: '°', min: 0, max: 10, step: 1, defaultValue: 5, isVisible: (p) => p.mounting === 'sill' },
    speciesParameter(WOOD_OUTSIDE_PANEL),
    sizeChoice('board', 'Boards (two rows)', '22x95', ['22x95', '28x120', '28x145']),
    fixMatParameter('stainless_a2'), finishParameter('linseedPaint'),
  ],
  groups: (p) => WOOD_OUTSIDE_PANEL[p.material].groups,
  build(p, b) {
    const { t, w } = parseSize(p.board), X = p.length / 2, h = 2 * w, wall = p.mounting === 'wall';
    const yb = wall ? -AIR : -15, yf = yb - p.depth, r = Math.min(p.depth - 40, 200);
    const ta = Math.tan(rad(p.sillSlope)), front = 20 + p.depth * ta;             // height of the runner at the front
    const zb = wall ? r + 70 + 30 : front, zT = zb + h;
    const litres = ((2 * X - 2 * t) * (p.depth - 2 * t) * (h - LT - SLAT - 30)) / 1e6;
    const k = { p, b, t, w, X, h, yb, yf, r, zb, zT, ta, front, kg: litres * SOIL + (2 * X * (4 * w + p.depth) * t * 0.6) / 1e6 + 2 };
    // two brackets at a quarter of the ends, more when the box is long
    const n = Math.max(2, Math.ceil(p.length / 700)), e = Math.max(90, p.length / (2 * n));
    const xs = Array.from({ length: n }, (_, i) => -X + e + (i * (2 * X - 2 * e)) / (n - 1));
    box(k);
    if (wall) brackets(k, xs); else runners(k, xs);
    rim(k);                                                 // last: you screw the box to the brackets from inside, and the liner goes under it
    const q = (k.kg * 9.81) / p.length, span = Math.max(300, xs[1] - xs[0]);
    b.bending({ name: 'Long sides of the box (wet soil)', L: span, t: w, w: t, n: 2, P: 0.625 * q * span, duration: 'long' });
    b.infoLine('Outside dimension (L × D × H)', `${p.length + 2 * (LT + OV)} × ${p.depth + 2 * OV} × ${h + LT} mm`);
    b.infoLine('Soil', `${Math.round(litres)} litres; with wet soil the box weighs approx. ${Math.round(k.kg)} kg`);
    texts(k, xs);
  },
};

/** Box: long boards over the full length, ends between them, corner blocks inside and laths over the end grain. */
function box(k) {
  const { b, p, t, w, X, h, yb, yf, zb } = k, yi = [yf + t, yb - t], Xi = X - t, zs = zb + LT + SLAT;
  b.begin('Box', 'boards screwed from inside to blocks and bottom laths');
  for (const row of [0, 1]) {
    const z = zb + row * w;
    b.block({ name: 'Front board', section: p.board, visible: 'front', min: [-X, yf, z], max: [X, yf + t, z + w] });
    b.block({ name: 'Rear board', section: p.board, min: [-X, yb - t, z], max: [X, yb, z + w] });
    for (const s of [-1, 1]) b.block({ name: 'End board', section: p.board, visible: 'front', min: [s < 0 ? -X : Xi, yi[0], z], max: [s < 0 ? -Xi : X, yi[1], z + w] });
  }
  // laths flat along the lower edge of front and rear carry the slats
  for (const [y, d] of [[yi[0], -1], [yi[1], 1]]) {
    b.block({ name: 'Bottom lath', ...LATH, min: [-Xi, d < 0 ? y : y - LB, zb], max: [Xi, d < 0 ? y + LB : y, zb + LT] });
    const n = Math.max(2, Math.ceil((2 * Xi - 120) / 300) + 1);
    for (let i = 0; i < n; i++) b.screw({ pos: [-Xi + 60 + (i * (2 * Xi - 120)) / (n - 1), y - d * LB, zb + LT / 2], dir: [0, d, 0], through: LB, receive: t, insertion: 15, type: 'structuralScrew5', label: 'bottom lath–long side (from inside)' });
  }
  for (const q of distribution(-Xi, Xi, 95, 8, 'full')) {
    b.block({ name: 'Bottom slat', section: '22x95', groups: ['deckingBoards', 'panel'], min: [q.a0, yi[0], zb + LT], max: [q.a1, yi[1], zs], rip: q.rip, ripCuts: q.rip ? 1 : 0, remark: '8 mm gaps: water runs out' });
    for (const y of [yi[0] + 20, yi[1] - 20]) for (const f of [0.25, 0.75]) b.screw({ pos: [q.a0 + f * (q.a1 - q.a0), y, zs], dir: [0, 0, -1], through: SLAT, receive: LT, insertion: 20, type: 'deckScrew', label: 'bottom slat–lath' });
  }
  const rows = [zb + 0.62 * w, zb + 0.85 * w, zb + 1.27 * w, zb + 1.73 * w];
  for (const s of [-1, 1]) for (const [y, d] of [[yi[0], -1], [yi[1], 1]]) {
    // corner block; its screws to the end board run on into the lath that covers the end grain
    b.block({ name: 'Corner block', ...LATH, min: [s < 0 ? -Xi : Xi - LT, d < 0 ? y : y - LB, zs], max: [s < 0 ? -Xi + LT : Xi, d < 0 ? y + LB : y, zb + h], remark: 'upright in the corner' });
    const yo = d < 0 ? yf : yb - LB;
    b.block({ name: 'Corner trim', ...LATH, visible: 'front', min: [s < 0 ? -X - LT : X, yo, zb], max: [s < 0 ? -X : X + LT, yo + LB, zb + h], remark: 'covers the end grain; edges lightly rounded' });
    for (const [i, z] of rows.entries()) {
      b.screw({ pos: [s * (Xi - LT / 2), y - d * LB, z], dir: [0, d, 0], through: LB, receive: t, insertion: 15, type: 'structuralScrew5', label: 'corner block–long side (from inside)' });
      b.screw({ pos: [s * (Xi - LT), y - d * (LB - t) / 2, z + 11], dir: [s, 0, 0], through: LT + t, receive: LT, insertion: 20, type: 'structuralScrew5', label: 'corner block–end board–corner trim (from inside)' });
      if (i % 2) b.screw({ pos: [s * (Xi - LT), y - d * 34, z - 9], dir: [s, 0, 0], through: LT, receive: t, insertion: 14, type: 'deckScrew', label: 'corner block–end board (from inside)' });
    }
  }
  for (const x of middle(k)) for (const [y, d] of [[yi[0], -1], [yi[1], 1]]) {
    b.block({ name: 'Middle block', ...LATH, min: [x - 22.5, d < 0 ? y : y - LT, zs], max: [x + 22.5, d < 0 ? y + LT : y, zb + h], remark: 'holds both rows in line' });
    for (const [j, z] of rows.entries()) b.screw({ pos: [x + (j % 2 ? 9 : -9), y - d * LT, z], dir: [0, d, 0], through: LT, receive: t, insertion: 14, type: 'deckScrew', label: 'middle block–long side (from inside)' });
  }
  b.end();
}

/** Middle blocks at most 500 apart. */
function middle({ X, t }) {
  const L = 2 * (X - t), m = Math.ceil(L / 500) - 1;
  return Array.from({ length: m }, (_, i) => -L / 2 + ((i + 1) * L) / (m + 1));
}

/** Liner and mitred rim, screwed at a slant from inside the box. */
function rim(k) {
  const { b, p, t, X, h, yb, yf, zb, zT } = k, Xo = X + LT + OV, y0 = yf - OV, y1 = yb + OV, Xi = Xo - RIM, zs = zb + LT + SLAT;
  const a = [-X + t + LT, yf + t + LT], c = [X - t - LT, yb - t - LT], C = { colour: '#26282a', t: 1.5, kg: 0.2 };
  b.cladding({ name: 'EPDM liner', poly: [[a[0], a[1], zs], [c[0], a[1], zs], [c[0], c[1], zs], [a[0], c[1], zs]], n: [0, 0, 1], as: [1, 0, 0], ...C });
  for (const y of [a[1], c[1]]) b.cladding({ name: 'EPDM liner', poly: [[a[0], y, zs], [c[0], y, zs], [c[0], y, zT - 2], [a[0], y, zT - 2]], n: [0, y === a[1] ? 1 : -1, 0], as: [1, 0, 0], ...C });
  b.article('epdm', Math.ceil((((2 * X + 2 * h) * (p.depth + 2 * h)) / 1e6) * 10) / 10, 'liner in one piece, corners folded, over the top of the boards under the rim; a hole Ø10 every 150 mm in the bottom');
  b.begin('Rim', 'mitred, screwed at a slant from inside');
  const piece = (name, pts, as, L) => b.part({ name, section: '28x70', groups: ['pressureTreated', 'batten'], visible: 'upper', poly: pts.map(([x, y]) => [x, y, zT]), n: [0, 0, 1], as, length: L, angleA: 45, angleB: 45, remark: 'mitre 45°, round over the edges' });
  piece('Long rim', [[-Xo, y0], [Xo, y0], [Xi, y0 + RIM], [-Xi, y0 + RIM]], [1, 0, 0], 2 * Xo);
  piece('Long rim', [[-Xi, y1 - RIM], [Xi, y1 - RIM], [Xo, y1], [-Xo, y1]], [1, 0, 0], 2 * Xo);
  piece('Short rim', [[-Xo, y0], [-Xi, y0 + RIM], [-Xi, y1 - RIM], [-Xo, y1]], [0, 1, 0], y1 - y0);
  piece('Short rim', [[Xo, y0], [Xo, y1], [Xi, y1 - RIM], [Xi, y0 + RIM]], [0, 1, 0], y1 - y0);
  const slant = (pos, d) => b.screw({ pos: [pos[0], pos[1], zT - 18], dir: [d[0], d[1], 1], through: 25, receive: 36, insertion: 28, type: 'deckScrew', label: 'box–rim (at a slant, from inside)' });
  const L = 2 * X - 2 * t - 160, n = Math.max(2, Math.ceil(L / 300) + 1);
  for (let i = 0; i < n; i++) {
    const x = -L / 2 + (i * L) / (n - 1), near = middle(k).find((v) => Math.abs(v - x) < 32), xm = near === undefined ? x : near + 34;   // beside the middle blocks
    slant([xm, yf + t], [0, -1]); slant([xm, yb - t], [0, 1]);
  }
  const ym = (yf + yb) / 2, dy = Math.max(8, (p.depth - 2 * t - 2 * LB) / 2 - 12);
  for (const s of [-1, 1]) for (const e of [-1, 1]) slant([s * (X - t), ym + e * dy], [s, 0]);
  b.end();
}

/** Brackets of an upright against the wall, an arm under the box and a knee brace. */
function brackets(k, xs) {
  const { b, p, t, w, yb, yf, r, zb, zT } = k;
  for (const x of xs) {
    b.begin('Bracket', 'upright, arm and knee brace; screw it to the wall first');
    b.block({ name: 'Bracket upright', section: '45x45', min: [x - 22.5, -AIR, 0], max: [x + 22.5, 0, zT - 6], chamfer: { direction: [0, -1, -1], size: 20 }, remark: 'keeps 45 mm of air between box and wall' });
    b.block({ name: 'Bracket arm', section: '45x70', min: [x - 22.5, yf + 10, zb - 70], max: [x + 22.5, -AIR, zb], chamfer: { direction: [0, -1, -1], size: 30 } });
    for (const [dx, z] of [[-9, zb - 52], [9, zb - 20]]) b.screw({ pos: [x + dx, 0, z], dir: [0, -1, 0], through: AIR, receive: p.depth - 10, insertion: 65, type: 'structuralScrew5', label: 'upright–arm (from behind)' });
    knee(b, { name: 'Bracket brace', size: '45x70', corner: [x - 22.5, -AIR, zb - 70], post: [0, 0, -1], beam: [0, -1, 0], r, n: [1, 0, 0], remark: 'both ends 45°, against upright and arm',
      fastening: { a: 58, k: 40, spread: [-10, 10], post: { receive: 45, insertion: 32, type: 'structuralScrew5', label: 'bracket brace–upright' }, beam: { receive: 70, insertion: 35, type: 'structuralScrew5', label: 'bracket brace–arm' } } });
    for (const z of [28, zb + 40, zT - 50]) b.hole({ pos: [x, -AIR, z], dir: [0, 1, 0], d: 9, L: AIR, label: 'wall screw 8 × 120 with washer (in a stud or masonry)' });
    b.article('wallScrew120', 3, 'three per bracket; in a stud of the house without the plug');
    b.end();
    for (const y of [yf + t + 22, yb - t - 22]) for (const dx of [-11, 11]) b.screw({ pos: [x + dx, y, zb - 70], dir: [0, 0, 1], through: 70, receive: LT, insertion: 20, type: 'structuralScrew5', label: 'arm–bottom lath (from below)' });
    for (const [i, f] of [0.6, 0.85, 1.25, 1.55].entries()) b.screw({ pos: [x + (i % 2 ? 10 : -10), yb - t, zb + f * w], dir: [0, 1, 0], through: t, receive: AIR, insertion: 32, type: 'deckScrew', label: 'rear board–upright (from inside)' });
  }
}

/** Runners on the sill, underside sawn to its slope, and a hook at both ends against tipping. */
function runners(k, xs) {
  const { b, t, X, yb, yf, zb, ta, front, h } = k, size = front <= 45 ? '45x45' : front <= 70 ? '45x70' : '45x95';
  for (const x of xs) {
    const x0 = x - 22.5, zAt = (y) => (y - yf) * ta;
    b.part({ name: 'Wedge runner', section: size, poly: [[x0, yf + 10, zAt(yf + 10)], [x0, yb, zAt(yb)], [x0, yb, zb], [x0, yf + 10, zb]], n: [1, 0, 0], as: [0, 1, 0], rip: front < parseSize(size).w - 0.5 ? front : undefined, ripCuts: 1, remark: 'underside sawn to the slope of the sill, so the box stands level' });
    for (const y of [yf + t + 22, yb - t - 22]) for (const dx of [-11, 11]) {
      const through = zb - zAt(y);
      b.screw({ pos: [x + dx, y, zAt(y)], dir: [0, 0, 1], through, receive: LT, insertion: 20, type: through + 20 <= 57 ? 'deckScrew' : 'structuralScrew5', label: 'wedge runner–bottom lath (from below)' });
    }
  }
  for (const s of [-1, 1]) b.hardware({ id: 'cabinHook', pos: [s * X, (yb + yf) / 2, zb + h * 0.75], n: [s, 0, 0], as: [0, 1, 0], size: [70, 16, 3], label: 'storm hook', explanation: 'from the end of the box to an eye in the window reveal: the box cannot be pushed or blown off the sill' });
}

function texts(k, xs) {
  const { b, p, X, yb, yf, zb, zT, kg, h } = k, wall = p.mounting === 'wall';
  if (wall) {
    const arm = AIR + p.depth / 2, pull = (kg * 9.81 * arm) / (zT - 50 - 28) / xs.length;
    b.infoLine('Brackets', `${xs.length} pieces, c/c ${Math.round(xs[1] - xs[0])} mm; approx. ${Math.round(kg / xs.length)} kg each, the upper wall screws hold ${Math.max(0.1, pull / 1000).toFixed(1)} kN of pull`);
    b.message('info', 'Screw the brackets into the studs of the house or into masonry with plugs, never only into the cladding; the brackets may move sideways to meet the studs.');
    b.message('info', 'Swedish windows open outwards: keep the rim at least 30 mm below the lower edge of the open window, and leave the sill flashing free so its water drips in front of the box.');
  } else {
    b.message('warning', `The sill has to carry approx. ${Math.round(kg)} kg and support at least two thirds of the depth of the box (${Math.round((p.depth * 2) / 3)} mm). A thin sheet-metal sill does not: choose brackets.`);
    b.message('info', 'Lay a strip of EPDM under each runner: it protects the flashing and stops the box from sliding. A window that opens outwards cannot open over the box.');
  }
  b.message('info', 'Wet soil weighs about 1.6 kg per litre. A layer of 30 mm of expanded clay under the soil keeps the roots dry; above a pavement or neighbours, water moderately so nothing drips on them.');
  b.size('front', [-X - LT - OV, 0, 0], [X + LT + OV, 0, 0], 'h', 'lower', 0);
  b.size('front', [-X - LT - OV, 0, zb], [-X - LT - OV, 0, zb + h + LT], 'v', 'left', 0);
  b.size('front', [xs[0], 0, 0], [xs[1], 0, 0], 'h', 'lower', 1);
  b.size('side', [0, yf, 0], [0, yb, 0], 'h', 'lower', 0);
  if (wall) b.size('side', [0, 0, 0], [0, 0, zT - 6], 'v', 'right', 0);
  b.step('Screw the bottom laths to the front and rear boards, the corner blocks to the end boards with the corner trims outside, and join the four sides from inside.');
  b.step('Lay the slats on the bottom laths with 8 mm gaps. Paint or oil the box inside and outside before the liner goes in.');
  b.step(wall ? 'Assemble the brackets, find the studs and screw the uprights plumb and level to the wall. Set the box on the arms and screw it from below and from inside.' : 'Saw the runners to the slope of the sill, screw them under the box, set the box on the sill and fix the hooks to the reveal.');
  b.step('Fold the liner into the box, pierce the bottom every 150 mm, staple it over the top of the boards and screw the mitred rim over it.');
}
