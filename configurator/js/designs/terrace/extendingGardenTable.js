// Garden table that grows: at both ends two bearers slide out from under the top and carry a loose leaf. The bearers run over a guide
// rail between the legs, and the battens under the top hold their inner ends down.
import { axes, cornerBlock, distribution } from '../../blocks/basis.js';
import { knee } from '../../blocks/brace.js';
import { finishParameter, fixMatParameter, number, speciesParameter, WOOD_OUTSIDE } from '../../blocks/parameters.js';

const TOP = 28, BT = 28, BW = 70, T = 45, LEG = 95, RAIL = 95;   // boards; battens; rails, bearers and guides; leg along the table

export default {
  id: 'extendingGardenTable', name: 'Extending garden table', sv: 'Utdragbart trädgårdsbord', category: 'Garden furniture', outside: true,
  description: 'Garden table for six that becomes a table for ten: pull out the bearers under the top at each end and lay a leaf on them. No metal slides that rust or jam.',
  parameters: [
    number('length', 'Length without leaves', 1500, 2200, 1800), number('width', 'Width', 850, 1000, 900), number('height', 'Height', 720, 770, 750),
    number('leaf', 'Width of a leaf', 350, 450, 450, { hint: '600 mm of edge per person' }),
    { id: 'ends', label: 'Leaves', group: 'Layout', type: 'choice', defaultValue: '2', options: [{ value: '1', label: 'at one end' }, { value: '2', label: 'at both ends' }] },
    speciesParameter(WOOD_OUTSIDE), fixMatParameter('stainless_a2'), finishParameter('woodOil'),
  ],
  groups: (p) => WOOD_OUTSIDE[p.material].groups,
  fixMat: (p) => p.fixMat,
  build(p, b) {
    const X = p.length / 2, Y = p.width / 2, zb = p.height - TOP, Xl = X - 15, Yr = Y - 20, yi = Yr - T, E = p.leaf - 10;
    const R = Math.min(200, Math.floor(Xl - LEG - E - 10 - BW / 2 - 5));   // long brace: clear of the block under the batten
    const k = { p, R, b, A: axes(b), X, Y, zb, Xl, Yr, yi, E, zc: zb - BT, zg: zb - BT - T, rows: distribution(-Y, Y, 120, 5, 'equal'), sides: p.ends === '2' ? [-1, 1] : [1] };
    base(k);
    top(k);
    for (const make of [bearers, stops, leaf]) for (const s of k.sides) make(k, s);
    finish(k);
  },
};

/** Legs inside the long rails, a guide rail with braces between the legs of each end, a guide in the middle. */
function base({ b, R, A, zc, Xl, Yr, yi, zg }) {
  const yl = yi - T, x0 = Xl - LEG;
  for (const s of [-1, 1]) {
    b.begin('End frame', 'two legs with the guide rail between them, screwed through the legs before the long rails cover the screws, and two braces');
    for (const d of [-1, 1]) {
      A.block('Leg', '45x95', [s * Xl, d * yi, 0], [s * x0, d * yl, zc], { remark: 'treat the foot well, or stand it on a plastic glide' });
      for (const u of [12, 33]) A.screw([s * (Xl - u), d * yi, zg - T / 2 + (u - 22)], [0, -d, 0], { through: T, receive: 300, insertion: 75, type: 'structuralScrew6', label: 'leg–guide rail (behind the long rail)' });
    }
    A.block('Guide rail', '45x45', [s * Xl, -yl, zg - T], [s * (Xl - T), yl, zg], { remark: 'plane the top smooth and rub it with a candle' });
    for (const d of [-1, 1]) {
      const end = { type: 'structuralScrew5', insertion: 28, receive: T };
      knee(b, { name: 'Brace', size: '45x45', corner: A.p(s > 0 ? Xl - T : -Xl, d * yl, zg - T), post: [0, 0, -1], beam: [0, -d, 0], r: 170, n: [1, 0, 0], fastening: { a: 32, k: 32, spread: [-9, 9], post: { ...end, label: 'brace–leg' }, beam: { ...end, label: 'brace–guide rail (from below)' } } });
    }
    b.end();
  }
  for (const d of [-1, 1]) A.block('Long rail', '45x95', [-Xl, d * Yr, zc - RAIL], [Xl, d * yi, zc], { visible: 'front', remark: 'round over the lower edge' });
  for (const s of [-1, 1]) for (const d of [-1, 1]) {
    for (const [u, z] of [[17, 32], [36, RAIL - 32]]) b.bolt({ pos: A.p(s * (x0 + u), d * Yr, zc - z), dir: [0, -d, 0], clamp: 2 * T, d: 8, label: 'long rail–leg' });
    longBrace(A, s * x0, d, -s, yi, zc, R);
  }
  A.block('Middle guide', '45x45', [-T / 2, -yi, zg - T], [T / 2, yi, zg], {});
  for (const d of [-1, 1]) cornerBlock(A, { name: 'Guide block', from: [d * T / 2, d * yi, zg - T], to: [d * 1.5 * T, d * (yi - T), zg], targets: [{ dir: [0, d, 0], thickness: T, label: 'block–long rail', dry: true }, { dir: [-d, 0, 0], thickness: T, label: 'block–middle guide', dry: true }], extra: { groups: ['structural', 'pressureTreated'] } });
}

/** Brace against the inside of a long rail, butted against the leg: it keeps the table from swaying along its length. */
function longBrace(A, u, d, e, yi, zc, R) {
  const c = yi - T / 2, v = d > 0 ? yi - T : -yi;
  knee(A.b, { name: 'Long brace', size: '45x45', corner: A.p(u, v, zc), post: [0, 0, -1], beam: [e, 0, 0], r: R, n: [0, 1, 0] });
  for (const dv of [-9, 9]) A.screw([u + e * 32, d * c + dv, zc - R + 32], [-e, 0, 0], { through: 32, receive: LEG, insertion: 38, type: 'structuralScrew5', label: 'long brace–leg' });
  for (const a of [24, 54]) A.screw([u + e * (R - 32 - a), d * (yi - T), zc - a], [0, d, 0], { through: T, receive: T, insertion: 30, type: 'structuralScrew5', label: 'long brace–long rail (from inside)' });
}

/** Boards on five battens, made as one panel while nothing is in the way of the screws; then the frame goes on it, everything upside down. */
function top({ b, A, X, zb, Xl, Yr, yi, E, zc, zg, rows }) {
  const a = Xl - BW / 2 - 1, xs = [-a, -(E + 10), 0, E + 10, a];
  b.begin('Top', 'boards on five battens, screwed from below, with a spacer in the middle of three battens');
  for (const x of xs) A.block('Batten', '28x70', [x - BW / 2, -Yr, zc], [x + BW / 2, Yr, zb], { groups: ['pressureTreated', 'batten'] });
  for (const q of rows) A.block('Top board', '28x120', [-X, q.a0, zb], [X, q.a1, zb + TOP], { rip: q.rip, ripCuts: q.rip ? 1 : 0, visible: 'upper', remark: 'round over the edges' });
  for (const x of xs) for (const q of rows) fix(A, x, q, zc, yi - 12);
  const spacers = [-(Xl - T / 2), 0, Xl - T / 2], up = [0, 0, 1];   // above the guides, between the bearers of both sides
  for (const x of spacers) {
    A.block('Spacer', '45x45', [x - T / 2, -35, zg], [x + T / 2, 35, zc], { remark: 'between the batten and the guide' });
    for (const y of [-25, 25]) A.screw([x, y, zg], up, { through: T, receive: BT, insertion: 20, type: 'structuralScrew5', label: 'spacer–batten (from below)' });
  }
  b.end();
  for (const x of spacers) for (const y of [-9, 9]) A.screw([x, y, zg - T], up, { through: T, receive: T, insertion: 30, type: 'structuralScrew5', label: 'guide–spacer (from below)' });
  for (const x of [xs[1], xs[3]]) for (const d of [-1, 1]) {
    A.block('Batten block', '45x45', [x - BW / 2, d * (yi - T), zc - T], [x + BW / 2, d * yi, zc], { remark: 'in the corner of batten and long rail' });
    for (const u of [-25, 25]) A.screw([x + u, d * (yi - T), zc - T / 2], [0, d, 0], { through: T, receive: T, insertion: 30, type: 'structuralScrew5', label: 'batten block–long rail (from inside)' });
    for (const u of [-9, 9]) A.screw([x + u, d * (yi - T / 2), zc - T], up, { through: T, receive: BT, insertion: 20, type: 'structuralScrew5', label: 'batten block–batten (from below)' });
  }
}

/** Two screws from below through a batten into one board, clear of the rails or the edge. */
function fix(A, x, q, z, lim) {
  const mid = (q.a0 + q.a1) / 2, e = (q.a1 - q.a0) / 2 - 22, c = (v) => Math.max(-lim, Math.min(lim, v));
  for (const f of [-1, 1]) A.screw([x + f * 18, c(mid + f * e), z], [0, 0, 1], { through: BT, receive: TOP, insertion: 20, type: 'deckScrew', label: 'batten–top board (from below)' });
}

/** y range of the bearer on side d for end s: the two ends slide past each other. */
const lane = (yi, s, d) => { const o = yi - T - 20 - (s > 0 ? 0 : BW + 8); return [d * (o - BW), d * o]; };

function bearers({ b, A, Xl, yi, E, zc, zg }, s) {
  const L = Xl + 40, x1 = Xl + E;
  for (const d of [-1, 1]) {
    const [y0, y1] = lane(yi, s, d);
    b.newUnit();
    A.block('Bearer', '45x70', [s * (x1 - L), y0, zg], [s * x1, y1, zc], { loose: true, remark: 'plane smooth and wax; it slides' });
  }
}

/** Blocks under the bearers that meet the guide rail when they are out far enough. */
function stops({ A, Xl, yi, zg }, s) {
  const o = Xl - T - 48;
  for (const d of [-1, 1]) {
    const [y0, y1] = lane(yi, s, d);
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

function finish({ p, b, R, X, Y, Xl, E, zg, sides }) {
  const n = sides.length, full = p.length + n * (p.leaf + 2), x1 = X + p.leaf + 2, inside = Xl + 40 - E, knees = p.height - TOP - BT - RAIL;
  if (knees < 590) b.message('warning', `Room for the knees: ${knees} mm under the long rails, 600 mm is comfortable. Make the table higher.`);
  b.bending({ name: 'Two bearers (adult leaning on the end of the leaf)', L: E, t: T, w: BW, n: 2, P: 800, kind: 'cantilever' });
  b.bending({ name: 'Long rail (two adults of 75 kg leaning on one side)', L: 2 * (Xl - LEG - 0.75 * R), t: RAIL, w: T, P: 1000 });   // one at each third of the span: as much bending as 2/3 of both in the middle
  b.tilt({ name: 'adult leaning with 40 kg on the end of a leaf', P: 400, armLoad: p.leaf + 17, armWeight: Xl, advice: 'Narrower leaves, or a longer table.' });
  b.message('info', 'Nobody sits on the leaves. Lay a leaf on only after both bearers are pulled out to their stops and the pins have dropped in.');
  b.message('info', 'Wood swells outdoors: leave 1 to 2 mm of play round the bearers and rub them with candle wax each spring. Keep the loose leaves indoors or under cover when you do not use them.');
  b.size('front', [-X, 0, p.height], [X, 0, p.height], 'h', 'upper', 0);
  b.size('front', [n === 2 ? -x1 : -X, 0, p.height], [x1, 0, p.height], 'h', 'upper', 1);
  b.size('front', [-X, 0, 0], [-X, 0, p.height], 'v', 'left', 0);
  b.size('side', [0, -Y, p.height], [0, Y, p.height], 'h', 'upper', 0);
  b.size('side', [0, Y, 0], [0, Y, zg - T], 'v', 'right', 0);
  b.infoLine('Size', `${p.length} × ${p.width} × ${p.height} mm; extended ${full} mm long`);
  b.infoLine('Seats', `${2 * Math.floor((p.length - 200) / 600) + 2}, extended ${2 * Math.floor((full - 200) / 600) + 2}`);
  b.infoLine('Room for the knees', `${zg - T} mm under the guide rails at the ends, ${knees} mm under the long rails`);
  b.infoLine('Bearers', `${E} mm out, ${Math.round(inside)} mm stays under the top`);
  b.step('Cut the legs, rails, battens, bearers and boards. Plane the bearers and the tops of the guide rails smooth.');
  b.step('Make the two end frames: screw the guide rail between the legs, through the legs from outside, and set the braces in the corners.');
  b.step('Bolt the long rails to the outside of the legs and set the long braces against them. Measure the diagonals. Screw the middle guide between the rails on its blocks.');
  b.step('Top: lay the boards upside down on a flat floor with 5 mm gaps, screw the five battens across them and the three spacers on the middle of the end battens and the middle batten.');
  b.step('Turn the frame over onto the battens. Screw the guide rails and the middle guide to the spacers, and screw a block in the corner between each long rail and the two battens beside the middle one.');
  b.step('With the table still upside down, slide the bearers in from the ends, between the guide rails and the battens: they run with 1 to 2 mm of play. Plane them where they bind.');
  b.step('Pull the bearers out to the right length and screw the stop blocks on them, against the guide rail. Turn the table upright with two people.');
  b.step('Make the leaves the same way, lying against the end of the table so that the gaps line up. Screw the locating blocks on with the leaf in place and drill the pin holes through the battens into the bearers.');
}
