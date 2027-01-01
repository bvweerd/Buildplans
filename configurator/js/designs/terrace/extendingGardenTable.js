// Garden table that grows: at both ends two bearers slide out from under the top and carry a loose leaf. The bearers run over a guide
// rail between the legs, and the battens under the top hold their inner ends down.
import { axes, cornerBlock, distribution } from '../../blocks/basis.js';
import { knee } from '../../blocks/brace.js';
import { finishParameter, fixMatParameter, number, speciesParameter, WOOD_OUTSIDE } from '../../blocks/parameters.js';

const TOP = 28, BT = 28, BW = 70, T = 45, LEG = 95, RAIL = 120;      // boards; battens; rails, bearers and guides; leg along the table

export default {
  id: 'extendingGardenTable', name: 'Extending garden table', sv: 'Utdragbart trädgårdsbord', category: 'Garden furniture', outside: true,
  description: 'Garden table for six that becomes a table for ten: pull out the bearers under the top at each end and lay a leaf on them. No metal slides that rust or jam.',
  parameters: [
    number('length', 'Length without leaves', 1500, 2200, 1800), number('width', 'Width', 850, 1000, 900), number('height', 'Height', 720, 770, 750),
    number('leaf', 'Width of a leaf', 350, 500, 450, { hint: '600 mm of edge per person' }),
    { id: 'ends', label: 'Leaves', group: 'Layout', type: 'choice', defaultValue: '2', options: [{ value: '1', label: 'at one end' }, { value: '2', label: 'at both ends' }] },
    { id: 'out', label: 'Show it extended', group: 'Options', type: 'tick', defaultValue: true },
    speciesParameter(WOOD_OUTSIDE), fixMatParameter('stainless_a2'), finishParameter('woodOil'),
  ],
  groups: (p) => WOOD_OUTSIDE[p.material].groups,
  fixMat: (p) => p.fixMat,
  build(p, b) {
    const X = p.length / 2, Y = p.width / 2, zb = p.height - TOP, Xl = X - 15, Yr = Y - 20, yi = Yr - T, E = p.leaf - 10;
    const k = { p, b, A: axes(b), X, Y, zb, Xl, Yr, yi, E, zc: zb - BT, zg: zb - BT - T, rows: distribution(-Y, Y, 120, 5, 'equal'), sides: p.ends === '2' ? [-1, 1] : [1] };
    base(k);
    top(k);
    for (const s of k.sides) { bearers(k, s); if (p.out) leaf(k, s); }
    finish(k);
  },
};

/** Legs inside the long rails, a guide rail with braces between the legs of each end, a guide in the middle. */
function base({ b, A, zc, Xl, Yr, yi, zg }) {
  const yl = yi - T, x0 = Xl - LEG;
  for (const d of [-1, 1]) A.block('Long rail', '45x120', [-Xl, d * Yr, zc - RAIL], [Xl, d * yi, zc], { visible: 'front', remark: 'round over the lower edge' });
  for (const s of [-1, 1]) {
    b.begin('End frame', 'two legs with the guide rail between them, screwed through the legs before the long rails cover the screws, and two braces');
    for (const d of [-1, 1]) {
      A.block('Leg', '45x95', [s * Xl, d * yi, 0], [s * x0, d * yl, zc], { remark: 'treat the foot well, or stand it on a plastic glide' });
      for (const u of [12, 33]) A.screw([s * (Xl - u), d * yi, zg - T / 2 + (u - 22)], [0, -d, 0], { through: T, receive: 300, insertion: 75, type: 'structuralScrew6', label: 'leg–guide rail (behind the long rail)' });
      const end = { type: 'structuralScrew5', insertion: 28, receive: T };
      knee(b, { name: 'Brace', size: '45x45', corner: A.p(s > 0 ? Xl - T : -Xl, d * yl, zg - T), post: [0, 0, -1], beam: [0, -d, 0], r: 170, n: [1, 0, 0], fastening: { a: 32, k: 32, spread: [-9, 9], post: { ...end, label: 'brace–leg' }, beam: { ...end, label: 'brace–guide rail (from below)' } } });
    }
    A.block('Guide rail', '45x45', [s * Xl, -yl, zg - T], [s * (Xl - T), yl, zg], { remark: 'plane the top smooth and rub it with a candle' });
    b.end();
    for (const d of [-1, 1]) for (const z of [zc - 34, zc - RAIL + 34]) b.bolt({ pos: A.p(s * (x0 + 27), d * Yr, z), dir: [0, -d, 0], clamp: 2 * T, d: 8, label: 'long rail–leg' });
  }
  A.block('Middle guide', '45x45', [-T / 2, -yi, zg - T], [T / 2, yi, zg], {});
  for (const d of [-1, 1]) cornerBlock(A, { name: 'Guide block', from: [d * T / 2, d * yi, zg - T], to: [d * 1.5 * T, d * (yi - T), zg], targets: [{ dir: [0, d, 0], thickness: T, label: 'block–long rail', dry: true }, { dir: [-d, 0, 0], thickness: T, label: 'block–middle guide', dry: true }], extra: { groups: ['structural', 'pressureTreated'] } });
}

/** Boards on five battens; the battens lie on the long rails and are screwed down before the boards cover the screws. */
function top({ b, A, X, zb, Xl, Yr, yi, E, zc, rows }) {
  const a = Xl - BW / 2 - 1;
  for (const q of rows) A.block('Top board', '28x120', [-X, q.a0, zb], [X, q.a1, zb + TOP], { rip: q.rip, ripCuts: q.rip ? 1 : 0, visible: 'upper', remark: 'round over the edges' });
  for (const x of [-a, -(E + 10), 0, E + 10, a]) {
    A.block('Batten', '28x70', [x - BW / 2, -Yr, zc], [x + BW / 2, Yr, zb], { groups: ['pressureTreated', 'batten'] });
    for (const d of [-1, 1]) for (const du of [-16, 16]) A.screw([x + du, d * (Yr - T / 2 + du / 2), zb], [0, 0, -1], { through: BT, receive: RAIL, insertion: 32, type: 'deckScrew', label: 'batten–long rail (from above, under the boards)' });
    for (const q of rows) fix(A, x, q, zc, yi - 12);
  }
}

/** Two screws from below through a batten into one board, clear of the rails or the edge. */
function fix(A, x, q, z, lim) {
  const mid = (q.a0 + q.a1) / 2, e = (q.a1 - q.a0) / 2 - 22, c = (v) => Math.max(-lim, Math.min(lim, v));
  for (const f of [-1, 1]) A.screw([x + f * 18, c(mid + f * e), z], [0, 0, 1], { through: BT, receive: TOP, insertion: 20, type: 'deckScrew', label: 'batten–top board (from below)' });
}

/** y range of the bearer on side d for end s: the two ends slide past each other. */
const lane = (yi, s, d) => { const o = yi - T - 15 - (s > 0 ? 0 : BW + 8); return [d * (o - BW), d * o]; };

function bearers({ p, b, A, Xl, yi, E, zc, zg }, s) {
  const L = Xl + 40, x1 = Xl + (p.out ? E : 0);
  for (const d of [-1, 1]) {
    const [y0, y1] = lane(yi, s, d), o = Xl - T - 48 - (p.out ? 0 : E);
    b.newUnit();
    A.block('Bearer', '45x70', [s * (x1 - L), y0, zg], [s * x1, y1, zc], { loose: true, remark: 'plane smooth and wax; it slides' });
    A.block('Stop block', '28x45', [s * o, y0, zg - 28], [s * (o + 45), y1, zg], { groups: ['pressureTreated', 'batten'] });
    for (const f of [0.25, 0.75]) A.screw([s * (o + 22.5), y0 + f * (y1 - y0), zg - 28], [0, 0, 1], { through: 28, receive: T, insertion: 27, type: 'deckScrew', label: 'stop block–bearer (from below)' });
  }
}

/** Loose leaf: the same boards on two battens that rest on the bearers, blocks beside the bearers and a pin in each. */
function leaf({ p, b, A, X, zb, Yr, yi, zc, rows }, s) {
  const x0 = X + 2, half = Yr, xs = [x0 + 60, x0 + p.leaf - 75], lim = half - 20;
  b.newUnit();
  b.begin('Leaf', 'boards on two battens, screwed from below; blocks beside the bearers and a pin in each bearer keep it in place');
  for (const q of rows) A.block('Leaf board', '28x120', [s * x0, q.a0, zb], [s * (x0 + p.leaf), q.a1, zb + TOP], { rip: q.rip, ripCuts: q.rip ? 1 : 0, visible: 'upper', remark: 'round over the edges' });
  for (const x of xs) {
    A.block('Leaf batten', '28x70', [s * (x - BW / 2), -half, zc], [s * (x + BW / 2), half, zb], { groups: ['pressureTreated', 'batten'] });
    for (const q of rows) fix(A, s * x, q, zc, lim);
  }
  for (const d of [-1, 1]) {
    const [y0] = lane(yi, s, d), y = y0 - d * 3, x = xs[1];
    A.block('Locating block', '28x45', [s * (x - BW / 2), y, zc - 28], [s * (x + BW / 2), y - d * 45, zc], { groups: ['pressureTreated', 'batten'] });
    for (const du of [-20, 20]) A.screw([s * x + du, y - d * 22.5 + du / 3, zc - 28], [0, 0, 1], { through: 28, receive: BT, insertion: 20, type: 'deckScrew', label: 'locating block–leaf batten (from below)' });
    b.hole({ pos: A.p(s * x, y0 + d * BW / 2, zc - 25), dir: [0, 0, 1], d: 10, L: 45, label: 'pin Ø10, glued in the leaf batten, loose in the bearer' });
  }
  b.article('woodDowel', 2, 'pins Ø10 under the leaves');
  b.end();
}

function finish({ p, b, X, Y, Xl, E, zg, sides }) {
  const n = sides.length, full = p.length + n * (p.leaf + 2), x1 = X + p.leaf + 2, inside = Xl + 40 - E;
  b.bending({ name: 'Two bearers (adult leaning on the end of the leaf)', L: E, t: T, w: BW, n: 2, P: 800, kind: 'cantilever' });
  b.bending({ name: 'Long rail (two adults leaning on one side)', L: 2 * (Xl - LEG), t: RAIL, w: T, P: 1500 });
  b.tilt({ name: 'adult leaning with 40 kg on the end of a leaf', P: 400, armLoad: p.leaf + 17, armWeight: Xl, advice: 'Narrower leaves, or a longer table.' });
  b.message('info', 'Nobody sits on the leaves. Lay a leaf on only after both bearers are pulled out to their stops and the pins have dropped in.');
  b.message('info', 'Wood swells outdoors: leave 1 to 2 mm of play round the bearers and rub them with candle wax each spring. Keep the loose leaves indoors or under cover when you do not use them.');
  b.size('front', [-X, 0, p.height], [X, 0, p.height], 'h', 'upper', 0);
  if (p.out) b.size('front', [n === 2 ? -x1 : -X, 0, p.height], [x1, 0, p.height], 'h', 'upper', 1);
  b.size('front', [-X, 0, 0], [-X, 0, p.height], 'v', 'left', 0);
  b.size('side', [0, -Y, p.height], [0, Y, p.height], 'h', 'upper', 0);
  b.size('side', [0, Y, 0], [0, Y, zg - T], 'v', 'right', 0);
  b.infoLine('Size', `${p.length} × ${p.width} × ${p.height} mm; extended ${full} mm long`);
  b.infoLine('Seats', `${2 * Math.floor((p.length - 200) / 600) + 2}, extended ${2 * Math.floor((full - 200) / 600) + 2}`);
  b.infoLine('Room for the knees', `${zg - T} mm under the guide rails at the ends, ${p.height - TOP - BT - RAIL} mm under the long rails`);
  b.infoLine('Bearers', `${E} mm out, ${Math.round(inside)} mm stays under the top`);
  b.step('Cut the legs, rails, battens, bearers and boards. Plane the bearers and the tops of the guide rails smooth.');
  b.step('Make the two end frames: screw the guide rail between the legs, through the legs from outside, and set the braces in the corners.');
  b.step('Bolt the long rails to the outside of the legs. Measure the diagonals. Screw the middle guide between the rails on its blocks.');
  b.step('Lay the bearers on the guides. Then screw the five battens across on the long rails: they hold the bearers down.');
  b.step('Slide the bearers in and out: they run with 1 to 2 mm of play. Plane them where they bind.');
  b.step('Turn the table upside down on its boards, with 5 mm gaps, and screw the battens to the boards from below.');
  b.step('Pull the bearers out to the right length and screw the stop blocks under them, against the guide rail.');
  b.step('Make the leaves the same way, lying against the end of the table so that the gaps line up. Screw the locating blocks on with the leaf in place and drill the pin holes through the battens into the bearers.');
}
