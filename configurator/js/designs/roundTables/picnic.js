// Round picnic table: four rails cross under the table in half laps (#) and carry four benches; the four posts of the table
// stand in the corners of the crossings and are bolted to both rails. Eight legs under the benches take the load to the ground,
// so the table does not tip and you step in between two benches.
import { axes, cornerCleat, distribution } from '../../blocks/basis.js';
import { halfLap } from '../../blocks/halfLap.js';
import { roundTop } from '../../blocks/roundTop.js';
import { finishParameter, fixMatParameter, number, screwType, sizeChoice, speciesParameter, WOOD_OUTSIDE } from '../../blocks/parameters.js';
import { parseSize } from '../../core/catalogue.js';

const T = 45, HR = 145, POST = 70, LEG = '45x95', BEARER = '45x95', TAN = Math.tan((33 * Math.PI) / 180);

export const roundPicnicTable = {
  id: 'roundPicnicTable', name: 'Round picnic table', sv: 'Runt picknickbord', category: 'Garden furniture', outside: true,
  description: 'Round table with four fixed benches for eight people. You step in between two benches, everyone can see each other, and the table cannot tip over.',
  parameters: [
    number('diameter', 'Diameter of the table', 1100, 1300, 1200), number('height', 'Table height', 720, 760, 740), number('seatHeight', 'Seat height', 420, 470, 450),
    number('seatDepth', 'Seat depth', 280, 380, 300), number('space', 'Between table edge and seat', 0, 120, 60, { hint: 'more: easier to step in; less: closer to your plate' }),
    sizeChoice('topSection', 'Boards of table and benches', '45x145', ['34x145', '45x145']),
    { id: 'gap', label: 'Gap between boards', group: 'Material', type: 'number', unit: 'mm', min: 5, max: 10, step: 1, defaultValue: 6, hint: 'rain drains between the boards' },
    speciesParameter(WOOD_OUTSIDE), fixMatParameter('stainless_a2'), finishParameter('woodOil'),
  ],
  groups: (p) => WOOD_OUTSIDE[p.material].groups,
  build(p, b) {
    const R = p.diameter / 2, { t: tt, w: wt } = parseSize(p.topSection), zs = p.seatHeight - tt, zr = zs - HR, zT = p.height - tt;
    const a0 = R + p.space, a1 = a0 + p.seatDepth, c = Math.round(0.33 * R), ci = c - T / 2;       // rails with their centre at ± c, posts inside
    const end = a1 - 25, uL = end - 20 - 95, D = [0, 1, 2, 3].map((i) => axes(b, { u: [[1, 0, 0], [0, 1, 0], [-1, 0, 0], [0, -1, 0]][i], v: [[0, 1, 0], [-1, 0, 0], [0, -1, 0], [1, 0, 0]][i] }));

    // ---- base: rails, posts and legs
    const rails = [0, 1].map((k) => [-1, 1].map((s) => D[k].part(k ? 'Rail, notched from below' : 'Rail, notched from above', `${T}x${HR}`,
      [[-end + 60, s * c - T / 2, zr], [end - 60, s * c - T / 2, zr], [end, s * c - T / 2, zr + 60], [end, s * c - T / 2, zs], [-end, s * c - T / 2, zs], [-end, s * c - T / 2, zr + 60]], [0, 1, 0], [1, 0, 0],
      { length: 2 * end, remark: 'two half laps; lower corners bevelled 45°' })));
    // rail i along x lies at y = ∓ c, rail j along y at x = ± c (its v axis points to −x)
    for (const i of [0, 1]) for (const j of [0, 1]) halfLap(b, rails[0][i], rails[1][j], [j ? -c : c, i ? c : -c, zr]);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      const x = [sx * ci, sx * (ci - POST)].sort((q, r) => q - r), y = [sy * ci, sy * (ci - POST)].sort((q, r) => q - r);
      b.block({ name: 'Table post', section: '70x70', min: [x[0], y[0], zr], max: [x[1], y[1], zT], remark: 'inside the crossing of two rails' });
      // bolts: the rails along x at their own heights, the rails along y in between
      for (const [q, k] of [[42, -13], [92, 13]]) b.bolt({ pos: [sx * (ci - POST / 2) + k, sy * (ci + T), zr + q], dir: [0, -sy, 0], clamp: T + POST, d: 10, label: 'rail–post' });
      for (const [q, k] of [[67, -13], [117, 13]]) b.bolt({ pos: [sx * (ci + T), sy * (ci - POST / 2) + k, zr + q], dir: [-sx, 0, 0], clamp: T + POST, d: 10, label: 'rail–post' });
    }

    // ---- benches
    const seat = distribution(a0, a1, wt, p.gap, 'equal'), half = (/** @type {number} */ a) => a * TAN;
    for (const A of D) {
      for (const s of [-1, 1]) {
        const v0 = s > 0 ? c - T / 2 - T : -c + T / 2;
        A.part('Leg', LEG, [[uL, v0, 0], [uL + 95, v0, 0], [uL + 95, v0, zs], [uL, v0, zs]], [0, 1, 0], [0, 0, 1], { length: zs, remark: 'inside the rail; bevel the lower end all round against splinters' });
        for (const [du, z] of [[67, zs - 42], [28, zr + 32]]) b.bolt({ pos: A.p(uL + du, s * (c + T / 2), z), dir: A.d(0, -s, 0), clamp: 2 * T, d: 10, label: 'rail–leg' });
        const cl = cornerCleat(A, { u0: a0 + 8, u1: end, v: s * (c + T / 2), side: s, z: zs });
        for (const q of seat) for (const f of [0.25, 0.75]) cl.lower(Math.min(end - 18, Math.max(a0 + 26, q.a0 + f * (q.a1 - q.a0))), { receive: tt, label: 'seat board–corner cleat (from below)' });
      }
      b.begin('Bench', 'boards with sloping ends, screwed on from below');
      for (const q of seat) A.part('Seat board', p.topSection, [[q.a0, -half(q.a0), zs], [q.a1, -half(q.a1), zs], [q.a1, half(q.a1), zs], [q.a0, half(q.a0), zs]], [0, 0, 1], [0, 1, 0],
        { visible: 'upper', rip: q.rip, ripCuts: q.rip ? 1 : 0, length: 2 * half(q.a1), angleA: 33, angleB: 33, remark: 'both ends 33°; round over all edges' });
      b.end();
    }

    // ---- table top on two bearers against the posts
    const wB = parseSize(BEARER).w, yE = Math.floor(Math.sqrt((R - 12) ** 2 - (ci + 2 * T) ** 2));
    const battens = [-1, 1].map((s) => {
      const B = axes(b, { u: [0, 1, 0], v: [1, 0, 0] }), x0 = s > 0 ? ci : -ci - T;
      b.block({ name: 'Table bearer', section: BEARER, min: [x0, -yE, zT - wB], max: [x0 + T, yE, zT], chamfer: { direction: [0, 0, -1], size: 45 }, remark: 'across the boards, against the posts' });
      for (const sy of [-1, 1]) for (const [q, k] of [[42, -13], [70, 13]]) b.bolt({ pos: [s * (ci + T), sy * (ci - POST / 2) + k, zT - q], dir: [-s, 0, 0], clamp: T + POST, d: 10, label: 'bearer–post' });
      return cornerCleat(B, { u0: -yE, u1: yE, v: s * (ci + T), side: s, z: zT });
    });
    const top = roundTop(b, { R, z: zT, section: p.topSection, glued: false, gap: p.gap, reach: yE - 16 });
    for (const { y0, y1 } of top.boards) for (const l of battens) {
      const lo = Math.max(y0 + 14, -yE + 16), hi = Math.min(y1 - 14, yE - 16);
      if (hi < lo) continue;
      for (const y of hi - lo < 24 ? [(lo + hi) / 2] : [lo + 0.03 * (hi - lo), hi - 0.03 * (hi - lo)]) l.lower(y, { receive: tt, label: 'top board–corner cleat (from below)' });
    }

    const person = 'person of 100 kg';
    b.bending({ name: `Seat board (${person})`, L: Math.max(50, half(a1) - c), t: tt, w: wt, n: 2, P: 1000, kind: 'cantilever' });
    b.bending({ name: 'Rail (4 people and the table)', L: 2 * uL, t: HR, w: T, n: 2, P: 3000 });
    b.bending({ name: 'Top board (leaning on the edge)', L: R - c - T / 2, t: tt, w: wt, n: 2, P: 1000, kind: 'cantilever' });
    b.bending({ name: 'Table bearer (leaning on the edge)', L: Math.max(50, yE - ci), t: wB, w: T, n: 1, P: 1000, kind: 'cantilever' });
    b.tilt({ name: 'two people on the outer edge of one bench', P: 1600, armLoad: Math.max(1, a1 - 60 - (uL + 95)), armWeight: uL + 95 });
    b.infoLine('Seats', '8 people, 2 on each bench');
    b.infoLine('Opening between two benches', `${Math.round((a0 - half(a0)) * Math.SQRT2)} mm at the table, ${Math.round((a1 - half(a1)) * Math.SQRT2)} mm at the outside: step over the corner`);
    b.infoLine('Space needed', `${Math.round(2 * a1)} mm across the benches, plus 600 mm all round to walk past`);
    b.message('info', 'Set the eight legs on paving slabs or gravel, not in wet grass: the end grain soaks up water. Brush the ends with end grain sealer.');
    b.message('info', 'Heavy: assemble it where it is going to stand.');
    b.size('upper', [-a1, 0, p.seatHeight], [a1, 0, p.seatHeight], 'h', 'lower', 0);
    b.size('upper', [-R, 0, p.height], [R, 0, p.height], 'h', 'upper', 0);
    b.size('front', [-a1, 0, 0], [-a1, 0, p.seatHeight], 'v', 'left', 0);
    b.size('front', [a1, 0, 0], [a1, 0, p.height], 'v', 'right', 0);
    b.step('Saw the four rails and mark the half laps: two rails are notched from above and two from below, half the height and exactly as wide as a rail is thick.');
    b.step('Lay the rails into each other and check the diagonals. Bolt a table post in the inner corner of every crossing and two legs on every end pair, inside the rails.');
    b.step('Glue and screw the corner cleats on the outside of the rails, top flush.');
    b.step('Saw the seat boards with both ends at 33°. Lay them with spacers and screw them on from below through the corner cleats.');
    b.step('Bolt the two table bearers to the posts and screw their corner cleats on.');
    b.step('Screw the boards of the top on from below, then saw the circle: a router or jigsaw on a lath that turns on a screw in the middle. Round over both edges.');
  },
};
