// Window seat: a built-in bench under a window, with hinged lids or drawers. A radiator under the window stays free: a box
// on each side of it and a slatted seat over it, open in front.
import { axes, cornerCleat } from '../blocks/basis.js';
import { benchFeet } from '../blocks/benchFeet.js';
import { BOTTOM, PLINTH, SEAT, baysFor, benchBox, benchStrength } from '../blocks/benchBox.js';
import { finishParameter, number } from '../blocks/parameters.js';
import { buildDrawerCabinet } from './chestOfDrawers.js';

const CUSHION = 50, GAP_AIR = 80, BESIDE = 60;

export default {
  id: 'windowSeat', name: 'Window seat with storage', sv: 'Fönsterbänk att sitta i', category: 'Living room', outside: false,
  description: 'Built-in bench under a window: storage under hinged lids or in drawers on runners. Over a radiator the seat is slatted and the front stays open.',
  parameters: [
    number('length', 'Length', 800, 2800, 1600),
    number('depth', 'Depth', 420, 650, 500),
    number('seatHeight', 'Seat height, with cushion', 420, 520, 470),
    { id: 'storage', label: 'Storage', group: 'Layout', type: 'choice', defaultValue: 'lids', options: [{ value: 'lids', label: 'Hinged lids' }, { value: 'drawers', label: 'Drawers on runners' }] },
    { id: 'radiator', label: 'Radiator under the window', group: 'Layout', type: 'tick', defaultValue: false, hint: 'in the middle of the bench: it stays open and the seat over it is slatted' },
    number('radiatorWidth', 'Radiator width (with valve)', 400, 1600, 600, { isVisible: (p) => p.radiator }),
    number('radiatorTop', 'Top of the radiator above the floor', 150, 700, 240, { isVisible: (p) => p.radiator }),
    number('radiatorDepth', 'Front of the radiator from the wall', 60, 220, 110, { isVisible: (p) => p.radiator }),
    { id: 'cushion', label: 'Seat cushion', group: 'Options', type: 'tick', defaultValue: true },
    finishParameter('furnitureOil'),
  ],
  groups: () => ['structural', 'planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const H = p.seatHeight - (p.cushion ? CUSHION : 0);
    if (p.radiator) return overRadiator(p, b, H);
    if (p.storage === 'drawers') return drawers(p, b, H);
    const A = axes(b, { o: [-p.length / 2, -p.depth / 2, 0] }), n = baysFor(p.length);
    benchBox(A, { L: p.length, D: p.depth, H, ends: ['panel', 'panel'], bays: n });
    benchFeet(A, b.parts);
    benchStrength(b, p.length, n);
    finish(p, b, H, [[-p.length / 2, p.length / 2]]);
    b.infoLine('Storage', `${n} lids, inside ± ${Math.round(H - SEAT - PLINTH - BOTTOM)} mm high`);
    boxSteps(b);
  },
};

/** Drawers: the carcass of the chest of drawers, one drawer high, as long as the bench. */
function drawers(p, b, H) {
  const D = p.depth - 36, columns = Math.max(2, Math.ceil((p.length - 90) / 700));
  buildDrawerCabinet({ width: p.length - 30, height: H, depth: D, columns: Math.min(4, columns), drawers: 1, graduated: false, frontSize: '21x118', underside: 'plinth', legHeight: 70, finish: p.finish }, b, (c, d) => {
    b.bending({ name: 'Seat top (person of 100 kg sitting in the middle)', L: c.cw + c.tD, t: SEAT, w: D, n: 1, P: 1000 });
    const box = d.list[0];
    b.bending({ name: 'Drawer bottom (15 kg)', L: Math.min(box.inside, box.deep), t: 9, w: Math.max(box.inside, box.deep), P: 0.625 * 15 * 9.81, E: 6000, fmd: 12, duration: 'long' });
    b.wallAnchor({ side: 1, explanation: 'fix the bench to the wall under the window' });
    finish(p, b, H, [[-p.length / 2, p.length / 2]]);
    b.infoLine('Drawers', `${d.list.length}: inside ${Math.round(box.inside)} × ${Math.round(box.deep)} mm, runners ${d.NL} mm`);
    b.step('Cut uprights, rails, bearers and boards to length (cut-list). Glue top, bottom, partitions and drawer fronts from boards and sand them flat.');
    b.step('Build the carcass: bottom rails with corner blocks between the uprights, bottom on top, partitions, back panel, sides and top, all screwed from inside.');
    b.step('Screw the runner bearers and runners in, glue and screw the drawer boxes, and screw the fronts on from inside with 3 mm spacers.');
    b.step('Push the bench against the wall under the window and screw the two angle brackets to the wall.');
  });
}

/** Two boxes with the radiator between them and a slatted seat over it. */
function overRadiator(p, b, H) {
  const L = p.length, D = p.depth, gap = p.radiatorWidth + 2 * BESIDE, side = (L - gap) / 2;
  if (p.storage === 'drawers') b.adjusted('Over a radiator the side boxes get hinged lids: drawers are not possible here.');
  const rail = gap > 1200 ? 95 : 70, under = H - SEAT - rail;
  if (p.radiatorTop + GAP_AIR > under) b.message('error', `The radiator does not fit under this seat: it reaches ${p.radiatorTop} mm and needs ${GAP_AIR} mm of air above it, the rails of the seat start at ${Math.round(under)} mm. Choose a higher seat, or a free-standing radiator cover.`);
  if (p.radiatorDepth + 60 > D) b.message('error', `The radiator (${p.radiatorDepth} mm from the wall) needs a bench at least ${p.radiatorDepth + 60} mm deep.`);
  if (side < 350) { b.message('error', `No room for storage beside the radiator: each box would be ${Math.round(side)} mm. Make the bench at least ${gap + 700} mm long.`); b.abort(); return; }
  const n = baysFor(side);
  for (const s of [-1, 1]) {
    if (s > 0) b.newUnit();
    const A = axes(b, { o: [s < 0 ? -L / 2 : gap / 2, -D / 2, 0] }), made = b.parts.length;
    benchBox(A, { L: side, D, H, ends: ['panel', 'panel'], bays: n });
    benchFeet(A, b.parts.slice(made));
  }
  benchStrength(b, side, n);
  bridge(b, { L: gap, D, H, rail });
  finish(p, b, H, [[-L / 2, -gap / 2], [-gap / 2, gap / 2], [gap / 2, L / 2]]);
  b.cladding({ name: 'Radiator', poly: [[-p.radiatorWidth / 2, D / 2 - p.radiatorDepth, 80], [p.radiatorWidth / 2, D / 2 - p.radiatorDepth, 80], [p.radiatorWidth / 2, D / 2 - p.radiatorDepth, p.radiatorTop], [-p.radiatorWidth / 2, D / 2 - p.radiatorDepth, p.radiatorTop]], n: [0, 1, 0], as: [1, 0, 0], t: 20, colour: '#e8e8e8', kg: 0 });
  b.infoLine('Radiator', `open in front, ${BESIDE} mm free on both sides, ${Math.round(under - p.radiatorTop)} mm of air above it`);
  b.info.push({ label: 'Storage', value: `${2 * n} lids, inside ± ${Math.round(H - SEAT - PLINTH - BOTTOM)} mm high` });
  b.message('info', 'A thermostat under a seat measures warm air and closes too early: fit a thermostat with a remote sensor. Electric radiators: only under a seat when the manufacturer allows it.');
  boxSteps(b);
  b.step('Put both boxes in place, screw the two rails between them on cleats and screw the slats on from below: the air rises through the gaps.');
}

/** Slatted seat between the two boxes: a rail at the front and one at the back on cleats, slats from front to back. */
function bridge(b, { L, D, H, rail }) {
  const A = axes(b, { o: [-L / 2, -D / 2, 0] }), zl = H - SEAT, rails = [[0, 45], [D - 45, D]];
  b.begin('Slatted seat over the radiator', 'two rails on edge, slats screwed on from below');
  for (const [v0, v1] of rails) {
    A.block('Seat rail', `45x${rail}`, [0, v0, zl - rail], [L, v1, zl]);
    // carried by the end boards of the boxes: an angle bracket under each end
    for (const [u, s] of [[0, 1], [L, -1]]) b.angleBracket({ c: A.p(u, (v0 + v1) / 2, zl - rail), nA: [0, 0, -1], nB: A.d(s, 0, 0), id: 'bracket40', leg: 40, wide: 20, explanation: 'seat rail on the end board (screw into the post behind it)' });
  }
  const cleats = [[45, 1], [D - 45, -1]].map(([v, side]) => cornerCleat(A, { u0: 0, u1: L, v, side, z: zl, outside: false, receive: 45, label: 'corner cleat–seat rail (+ glue)' }));
  const w = 69, n = Math.floor((L + 15) / (w + 15)), g = (L - n * w) / (n + 1);
  for (let i = 0; i < n; i++) {
    const u = g + i * (w + g);
    A.block('Seat slat', '21x69', [u, 0, zl], [u + w, D, H], { visible: 'upper', remark: 'round over the edges' });
    for (const c of cleats) for (const du of [-18, 18]) c.lower(u + w / 2 + du, { receive: SEAT, label: 'corner cleat–seat slat (from below)' });
  }
  b.end();
  b.bending({ name: 'Seat rails over the radiator (two people of 100 kg)', L, t: rail, w: 45, n: 2, P: 2000 });
  b.bending({ name: 'Seat slat (person of 100 kg)', L: D - 90, t: SEAT, w: 69, n: 2, P: 1000 });
}

/** Cushion, sizes and the general notes. */
function finish(p, b, H, sections) {
  // front and back of the seat as it was built
  const ys = b.parts.filter((d) => Math.abs(Math.max(...[...d.lower, ...d.upper].map((q) => q[2])) - H) < 1).flatMap((d) => [...d.lower, ...d.upper].map((q) => q[1]));
  const L = p.length, y0 = Math.min(...ys), y1 = Math.max(...ys), depth = y1 - y0;
  if (p.cushion) {
    // over a radiator the cushions lie on the two boxes only, so the air keeps rising between the slats
    for (const [x0, x1] of p.radiator ? [sections[0], sections[2]] : sections) b.cladding({ name: 'Seat cushion', poly: [[x0 + 5, y0 + 5, H], [x1 - 5, y0 + 5, H], [x1 - 5, y1 - 5, H], [x0 + 5, y1 - 5, H]], n: [0, 0, 1], as: [1, 0, 0], t: CUSHION, colour: '#b9b3a3', kg: (x1 - x0) * depth * CUSHION * 3.5e-8 });
    const len = p.radiator ? L - (sections[1][1] - sections[1][0]) : L;
    b.article('benchCushion', +(len / 1000).toFixed(1), `${Math.round(len)} × ${Math.round(depth)} × ${CUSHION} mm, foam with a cover`);
  }
  b.message('info', 'Seat under a window: a child can climb from the seat into the window. Fit a window restrictor that limits the opening to 10 cm, and glass that is safe to lean against (Boverket BFS 2024:9).');
  b.size('front', [-L / 2, 0, H], [L / 2, 0, H], 'h', 'upper', 0);
  b.size('front', [-L / 2, 0, 0], [-L / 2, 0, H], 'v', 'left', 0);
  if (sections.length > 1) for (const [x0, x1] of sections) b.size('front', [x0, 0, 0], [x1, 0, 0], 'h', 'lower', 0);
  b.size('side', [0, y0, H], [0, y1, H], 'h', 'upper', 0);
  b.infoLine('Outside dimension (L × D × H)', `${L} × ${Math.round(depth)} × ${H} mm`);
  b.infoLine('Seat height', `${H + (p.cushion ? CUSHION : 0)} mm${p.cushion ? ` (${H} mm without the cushion)` : ''}`);
}

function boxSteps(b) {
  b.step('Cut posts, rails, bearers and boards to length (cut-list). Sand everything before assembly; chamfer the edges of the front boards.');
  b.step('Screw the plinth pieces to the underside of the plywood bottom, set back 30 mm at the front.');
  b.step('Screw the rear rail to the ends of the bearers, screw the posts on the bottom from below through the plinth, with the base on its side, and screw the rear posts to the rail from behind. Screw and glue every bearer down onto its front post.');
  b.step('Screw the front and end boards to the posts from inside; start flush with the underside of the bottom.');
  b.step('Glue the corner cleats to the rear rail and screw the seat strip on from below.');
  b.step('Screw each lid together on its two ledges, let two hinges into the joint with the seat strip, a leaf in each edge and the knuckle on top, and fit the soft-close lid stay.');
}
