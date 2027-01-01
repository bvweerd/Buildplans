// Hedgehog house: a small box of untreated boards on two treated battens, with a long entrance tunnel or an inner wall that
// keeps cats' and badgers' paws away from the nest, a floor with gaps and a lid that lifts off for cleaning.
// Sizes: British Hedgehog Preservation Society, leaflet "Hedgehog homes" (box 40 × 30 × 30 cm, entrance 13 × 13 cm, tunnel
// 30 cm, "a base and a tunnel or internal baffle", lid not nailed down, no treated wood inside). Advice, no rule.
import { distributeBoards } from '../blocks/distribute.js';
import { carryInfo } from '../blocks/moving.js';
import { finishParameter, fixMatParameter, number } from '../blocks/parameters.js';
import { lid } from '../blocks/lid.js';
import { axes, distribution } from '../blocks/basis.js';

const T = 22, POST = 45, DOOR = 130, TUNNEL = 290, SKID = 45, FLOOR = 22, COURSE = 145, OVER = 30;

export default {
  id: 'hedgehogHouse', name: 'Hedgehog house', sv: 'Igelkottsholk', category: 'Animals', outside: true,
  description: 'House for hedgehogs with a nest chamber, an entrance tunnel or inner wall against cats and badgers, a dry floor above the ground, air holes and a lid that lifts off for cleaning.',
  parameters: [
    { id: 'protection', label: 'Protection of the entrance', group: 'Dimensions', type: 'choice', defaultValue: 'tunnel', options: [{ value: 'tunnel', label: 'tunnel in front of the entrance' }, { value: 'wall', label: 'inner wall, all in one box' }] },
    number('length', 'Length of the nest', 350, 500, 400),
    number('depth', 'Depth of the nest', 280, 400, 300),
    fixMatParameter('hotDipGalvanised'),
    finishParameter('linseedPaint'),
  ],
  groups: () => ['panel', 'structural', 'pressureTreated'],
  build(p, b) {
    const wall = p.protection === 'wall';
    const L = p.length + (wall ? DOOR + T : 0), D = p.depth, X = L / 2 + T, Y = D / 2 + T;
    const z0 = SKID, zF = z0 + FLOOR, H = DOOR + COURSE, zT = zF + H;
    const xe0 = -L / 2 + POST + 10, xe1 = xe0 + DOOR;              // entrance, at the left in the front
    const k = { b, p, wall, L, D, X, Y, z0, zF, H, zT, xe0, xe1 };
    floor(k); walls(k); if (wall) baffle(k); else tunnel(k); cover(k); report(k);
  },
};

function floor(k) {
  const { b, X, Y, z0, zF, xe0, wall } = k;
  b.begin('Floor', 'boards with 2 mm gaps on two treated battens');
  const skids = [wall ? -X : xe0 - T, X - SKID], front = wall ? -Y : -Y - TUNNEL;
  skids.forEach((x, i) => b.block({ name: 'Batten', section: '45x45', groups: ['pressureTreated'], min: [x, i ? -Y : front, 0], max: [x + SKID, Y, z0], remark: 'treated; keeps the floor dry and clear of the ground' }));
  const rows = distributeBoards(-Y, Y, 120, 2, 50);
  for (const r of rows) {
    b.block({ name: 'Floor board', section: '22x120', rip: r.rip, ripCuts: r.rip ? 1 : 0, min: [-X, r.a0, z0], max: [X, r.a1, zF], remark: '2 mm gap for drainage; untreated' });
    for (const x of skids) for (const f of r.a1 - r.a0 >= 70 ? [0.25, 0.75] : [0.5]) b.screw({ pos: [x + (wall && x < 0 ? 34 : SKID / 2), r.a0 + f * (r.a1 - r.a0), zF], dir: [0, 0, -1], through: FLOOR, receive: SKID, insertion: 33, type: 'deckScrew', label: 'floor board–batten' });
  }
  b.end();
  k.skids = skids; k.rows = rows;
}

/** Four walls of two courses of boards, screwed to corner posts from outside; the entrance is left out of the lower front course. */
function walls(k) {
  const { b, X, Y, D, L, zF, zT, H, xe0, xe1 } = k;
  b.begin('Walls', 'two courses of boards round four corner posts, the entrance left open in the front');
  const courses = [[zF, zF + DOOR, DOOR], [zF + DOOR, zT, COURSE]];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const x0 = sx < 0 ? -L / 2 : L / 2 - POST, y0 = sy < 0 ? -D / 2 : D / 2 - POST;
    b.block({ name: 'Corner post', section: '45x45', min: [x0, y0, zF], max: [x0 + POST, y0 + POST, zT], remark: 'inside the corner' });
    // over a batten both screws go through that too, side by side in the part of the post above it
    const q = k.skids.find((s) => Math.min(s + SKID, x0 + POST) - Math.max(s, x0) >= 24), on = q === undefined ? 0 : SKID;
    // beside a batten: in the middle of what is left of the post
    const free = k.skids.reduce(([a, c], s) => (s + SKID <= a || s >= c ? [a, c] : s <= a ? [s + SKID, c] : [a, s]), [x0, x0 + POST]);
    for (const d of [-10, 10]) {
      const x = q === undefined ? (free[0] + free[1]) / 2 + d * Math.min(1, (free[1] - free[0] - 24) / 20) : (Math.min(q + SKID, x0 + POST) + Math.max(q, x0)) / 2;
      b.screw({ pos: [x, y0 + POST / 2 - sx * sy * d, zF - FLOOR - on], dir: [0, 0, 1], through: FLOOR + on, receive: H, insertion: 38, type: on ? 'structuralScrew5' : 'deckScrew', label: 'floor–corner post (from below)' });
    }
  }
  const screws = (pos, dir, za, h, label) => { for (const f of [0.25, 0.75]) b.screw({ pos: [pos[0], pos[1], za + f * h], dir, through: T, receive: POST, insertion: 33, type: 'deckScrew', label }); };
  for (const [za, zc, h] of courses) {
    const rip = h < COURSE ? h : undefined, board = (name, min, max) => b.block({ name, section: '22x145', rip, ripCuts: rip ? 1 : 0, min, max, remark: 'sawn face inwards' });
    // front: the lower course has the entrance
    for (const [xa, xc] of za === zF ? [[-X, xe0], [xe1, X]] : [[-X, X]]) {
      board('Front wall board', [xa, -Y, za], [xc, -D / 2, zc]);
      for (const sx of [-1, 1]) if (sx < 0 ? xa <= -X : xc >= X) screws([sx * (L / 2 - POST / 2), -Y], [0, 1, 0], za, h, 'wall board–corner post');
    }
    board('Back wall board', [-X, D / 2, za], [X, Y, zc]);
    for (const sx of [-1, 1]) screws([sx * (L / 2 - POST / 2), Y], [0, -1, 0], za, h, 'wall board–corner post');
    for (const sx of [-1, 1]) {
      board('Side wall board', [sx > 0 ? L / 2 : -X, -D / 2, za], [sx > 0 ? X : -L / 2, D / 2, zc]);
      for (const sy of [-1, 1]) screws([sx * X, sy * (D / 2 - POST / 2)], [-sx, 0, 0], za, h, 'wall board–corner post');
    }
  }
  // air holes high in the back wall, under the edge of the lid
  for (const x of [-60, 0, 60]) b.hole({ pos: [x, D / 2, zT - 35], dir: [0, 1, 0], d: 20, L: T, label: 'air hole Ø20' });
  b.end();
}

/** Tunnel in front of the entrance: floor boards and roof boards across, two side walls between them. */
function tunnel(k) {
  const { b, Y, z0, zF, xe0, xe1 } = k;
  b.begin('Tunnel', 'a passage in front of the entrance: floor, two sides and a roof');
  const y0 = -Y - TUNNEL, x0 = xe0 - T, x1 = xe1 + T, zr = zF + DOOR;
  const skid = xe1 + T - SKID;
  b.block({ name: 'Batten', section: '45x45', groups: ['pressureTreated'], min: [skid, y0, 0], max: [skid + SKID, -Y, z0], remark: 'under the right side of the tunnel' });
  for (const i of [0, 1]) {
    const ya = y0 + i * (COURSE + 0), yc = ya + COURSE;
    b.block({ name: 'Tunnel floor board', section: '22x145', min: [x0, ya, z0], max: [x1, yc, zF], remark: 'across the tunnel' });
    for (const x of [k.skids[0] + 30, skid + 25]) for (const f of [0.3, 0.7]) b.screw({ pos: [x, ya + f * COURSE, zF], dir: [0, 0, -1], through: FLOOR, receive: SKID, insertion: 33, type: 'deckScrew', label: 'tunnel floor–batten' });
  }
  for (const [xa, xs] of [[x0, x0 + T / 2], [xe1, xe1 + T / 2]]) {
    b.block({ name: 'Tunnel side', section: '22x145', rip: DOOR, ripCuts: 1, min: [xa, y0, zF], max: [xa + T, -Y, zr] });
    for (const y of [y0 + 40, y0 + 110, y0 + 180, y0 + 250]) b.screw({ pos: [xs, y, 0], dir: [0, 0, 1], through: SKID + FLOOR, receive: DOOR, insertion: 33, type: 'structuralScrew5', label: 'batten and tunnel floor–tunnel side (from below)' });
  }
  for (const i of [0, 1]) {
    const ya = y0 + i * COURSE, yc = ya + COURSE;
    b.block({ name: 'Tunnel roof board', section: '22x145', min: [x0, ya, zr], max: [x1, yc, zr + T], remark: 'across the tunnel' });
    for (const x of [x0 + T / 2, x1 - T / 2]) for (const f of [0.25, 0.75]) b.screw({ pos: [x, ya + f * COURSE, zr + T], dir: [0, 0, -1], through: T, receive: DOOR, insertion: 33, type: 'deckScrew', label: 'tunnel roof–tunnel side' });
  }
  b.end();
}

/** Inner wall behind the entrance: the hedgehog walks round it, a paw cannot follow. */
function baffle(k) {
  const { b, D, Y, zF, zT, xe1, z0 } = k;
  b.begin('Inner wall', 'from the front wall to a gap of 13 cm before the back wall');
  const x0 = xe1 + 2, y1 = D / 2 - DOOR;
  for (const [za, zc, h] of [[zF, zF + DOOR, DOOR], [zF + DOOR, zT - 30, COURSE - 30]]) {
    b.block({ name: 'Inner wall board', section: '22x145', rip: h, ripCuts: 1, min: [x0, -D / 2, za], max: [x0 + T, y1, zc] });
    for (const f of [0.3, 0.7]) b.screw({ pos: [x0 + T / 2, -Y, za + f * h], dir: [0, 1, 0], through: T, receive: 100, insertion: 35, type: 'deckScrew', label: 'front wall–inner wall' });
  }
  for (const r of k.rows) {
    const a = Math.max(r.a0, -D / 2) + 12, c = Math.min(r.a1, y1) - 12;
    if (c - a >= 20) for (const y of [a, c]) b.screw({ pos: [x0 + T / 2, y, z0], dir: [0, 0, 1], through: FLOOR, receive: DOOR, insertion: 33, type: 'deckScrew', label: 'floor–inner wall (from below)' });
  }
  b.end();
}

/** Lid of boards on two battens that drop inside the walls, with roofing felt and two stays. */
function cover(k) {
  const { b, L, D, X, Y, zT } = k;
  const A = axes(b);
  b.begin('Lid', 'boards on two battens that drop inside the walls, with roofing felt');
  const boards = distribution(-Y - OVER, Y + OVER, 145, 0, 'equal'), xs = [-L / 2 + POST + 3, L / 2 - POST - 3 - 45];
  lid(A, { name: 'Lid board', size: '22x145', s: [-X - OVER, X + OVER], boards, surface: zT, ledges: xs, kv: [-D / 2 + 3, D / 2 - 3], ledgeName: 'Lid batten', ledgeSize: '28x45', flat: true, outside: true, ledgeExtra: { groups: ['batten'] }, extra: { remark: 'push the joints tight; the felt covers them' } });
  const top = zT + T, W = 2 * (X + OVER) + 30, B = 2 * (Y + OVER) + 30;
  b.cladding({ name: 'Roofing felt', poly: [[-W / 2 + 10, -B / 2 + 10, top], [W / 2 - 10, -B / 2 + 10, top], [W / 2 - 10, B / 2 - 10, top], [-W / 2 + 10, B / 2 - 10, top]], n: [0, 0, 1], as: [1, 0, 0], t: 2, colour: '#2f3033', kg: (W * B * 4) / 1e6 });
  b.article('roofingFeltStrip', 1, 'on the lid, folded down round the edges');
  b.article('roofingNail', 1, 'in the folded edges of the roofing felt');
  for (const s of [-1, 1]) b.hardware({ id: 'pullHandle', pos: [0, s * (Y + OVER), zT + T / 2], n: [0, s, 0], as: [1, 0, 0], size: [140, 18, 4], label: 'handle', explanation: 'front and back edge of the lid: lift it straight off' });
  for (const s of [-1, 1]) b.hardware({ id: 'cabinHook', pos: [s * X, 0, zT - 45], n: [s, 0, 0], as: [0, 0, 1], size: [90, 20, 3], label: 'casement stay (holds the lid)', explanation: 'hook on the side wall, eye in the edge of the lid: a badger or a dog cannot push the lid off' });
  b.end();
}

function report(k) {
  const { b, p, wall, X, Y, L, D, H, zF, zT, xe0, xe1 } = k;
  b.bending({ name: 'Lid boards (a dog or a child of 30 kg)', L: L - 2 * POST, t: T, w: 145, n: 1, P: 300 });
  const front = wall ? -Y - OVER : -Y - TUNNEL;
  b.infoLine('Outside dimension (W × D × H)', `${2 * (X + OVER)} × ${Math.round(Y + OVER - front)} × ${zT + T + 2} mm`);
  carryInfo(b);
  b.infoLine('Nest (L × D × H)', `${p.length} × ${D} × ${H} mm`);
  b.infoLine('Entrance (W × H)', `${DOOR} × ${DOOR} mm`);
  b.message('info', 'Put it in a quiet, shady and dry corner, against a hedge, wall or wood pile, with the entrance away from north and north-east. Heap leaves and twigs over the tunnel and the sides, but keep the air holes and the entrance free.');
  b.message('info', 'Put a handful of dry leaves or straw inside. No food in the house: feed elsewhere, and offer water.');
  b.message('info', 'Do not disturb it while somebody lives there. Clean it in late March or April, after checking that it is empty: put a light twig in the entrance and see whether it is moved in the next days. Make sure there is a gap of 13 × 13 cm in your garden fence.');
  b.message('info', 'No treated wood, creosote or solvent paint: untreated boards inside; outside bare, or a water-based paint that has dried out well.');
  b.size('front', [-X - OVER, 0, zT + T], [X + OVER, 0, zT + T], 'h', 'upper', 0);
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [xe0, -Y, zF], [xe1, -Y, zF], 'h', 'lower', 1);
  b.size('front', [X, 0, 0], [X, 0, zT + T], 'v', 'right', 0);
  b.size('front', [-X, 0, zF], [-X, 0, zT], 'v', 'left', 0);
  b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
  if (!wall) b.size('side', [0, -Y - TUNNEL, 0], [0, -Y, 0], 'h', 'lower', 0);
  b.step('Cut the boards. Screw the floor boards on the two battens with 2 mm gaps.');
  b.step('Screw the corner posts to the floor from below, then the walls to the posts: first the lower course with the entrance in the front, then the upper course. Drill the air holes in the upper back board.');
  if (wall) b.step('Screw the inner wall on: through the front wall into its end and from below through the floor.');
  else b.step('Tunnel: screw the floor boards on the battens, the two sides from below through the battens and the roof boards on top. Round the edges of the entrance.');
  b.step('Screw the lid boards on the two battens from below, nail the roofing felt round them, set the lid on and close the two stays.');
}
