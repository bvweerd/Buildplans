// Homes and food for wild animals: nest box for owls, nesting ledge for swallows and a feeder for squirrels.
import { orderHouseFixings } from '../blocks/houseFixings.js';
import { axes, bevelledSurface, distribution } from '../blocks/basis.js';
import { dripEdge, roofBoarding, roofCovering } from '../blocks/roof.js';
import { finishParameter, fixMatParameter, number } from '../blocks/parameters.js';
import { rad } from '../core/geo.js';

const T = 20, W = 120, POST = 45;                          // tongue-and-groove board; corner posts
// inside width and depth, diameter of the hole, whole boards below the top one, height and remark per bird
const OWLS = {
  tawny: { label: 'Tawny owl (hole ø120)', inside: 280, hole: 120, n: 5, place: 'Tawny owl: 4–6 m up in a large tree with a free way in, before December. She defends her young: wear a helmet and glasses when you have to be near in spring.' },
  boreal: { label: 'Boreal owl (hole ø80)', inside: 210, hole: 80, n: 4, place: 'Boreal owl: 3–6 m up in old spruce forest, before February. Hang two boxes a few hundred metres apart; the marten learns where a box hangs, so move it every few years.' },
  stockDove: { label: 'Stock dove or jackdaw (hole ø85)', inside: 250, hole: 85, n: 4, place: 'Stock dove and jackdaw: 3–6 m up at the edge of a wood or on a barn, before March.' },
};

// ===================================================================== owl nest box
export const owlBox = {
  id: 'owlBox', name: 'Owl nest box', sv: 'Uggleholk', category: 'Animals', outside: true,
  description: 'Deep nest box of whole boards for the tawny owl, the boreal owl or the stock dove, with a ladder inside, a raised floor that stays dry and a hatch in the side to clean it.',
  parameters: [
    { id: 'kind', label: 'Bird', group: 'Dimensions', type: 'choice', defaultValue: 'tawny', options: Object.entries(OWLS).map(([value, o]) => ({ value, label: o.label })) },
    number('roofPitch', 'Roof pitch', 5, 12, 8, { unit: '°', step: 1 }),
    fixMatParameter('hotDipGalvanised'), finishParameter('none'),
  ],
  groups: () => ['panel', 'structural', 'planed'],
  build(p, b) {
    const o = OWLS[p.kind], D = o.inside, yF = -D / 2 - T, yB = D / 2 + T, a = rad(p.roofPitch), tan = Math.tan(a), HR = (o.n + 1) * W;
    const k = { b, o, D, yF, yB, a, HR, X: D / 2 + T, r: (/** @type {number} */ y) => HR - (yB - y) * tan };
    floor(k); face(k, 1); face(k, -1); sides(k); hatch(k); owlRoof(k); owlNotes(k);
  },
};

const FLOOR = POST + T;
/** Heights of the screws in a row; in the lowest row they stay above the floor (there the side is also fixed to the cleat). */
const heights = (i, h, f) => (i === 0 ? (f < 0.3 ? [80, 108] : [94]) : [f, 1 - f].map((v) => i * W + v * h));

/** Front (d = 1) or back (d = -1), made lying flat: boards on two corner posts, with the ladder or the hanging batten. */
function face(k, d) {
  const { b, o, D, X, yF, yB, r, HR } = k, front = d > 0, Xi = D / 2, xp = Xi - POST / 2, zHole = (o.n - 1) * W, y = front ? yF : yB, yi = y + d * T;
  b.begin(front ? 'Front' : 'Back', front ? 'made lying flat: boards on two corner posts, with the ladder inside' : 'made lying flat: boards on two corner posts, with the hanging batten outside');
  for (let i = 0; i <= o.n; i++) {
    const z0 = i * W, top = i === o.n, zo = top ? r(y) : z0 + W, zi = top ? r(yi) : zo, h = Math.min(zo, zi) - z0;
    b.part({ name: front ? 'Front board' : 'Back board', section: '20x120', rip: top && zo - z0 < W - 0.5 ? Math.max(zo, zi) - z0 : undefined, works: true, n: [0, d, 0], as: [1, 0, 0], length: 2 * X,
      poly: [[-X, y, z0], [X, y, z0], [X, y, zo], [-X, y, zo]], translate: [[0, 0, 0], [0, 0, 0], [0, 0, zi - zo], [0, 0, zi - zo]],
      remark: top ? 'top edge planed to the slope of the roof' : front && Math.abs(z0 + W / 2 - zHole) < W ? 'the entrance hole runs over the seam of two boards' : undefined });
    for (const s of [-1, 1]) for (const z of heights(i, h, 0.2)) b.screw({ pos: [s * xp, yi + d * POST, z], dir: [0, -d, 0], through: POST, receive: T, insertion: 13, type: 'woodScrew', label: 'post–front/back (from inside)' });
  }
  const [y0, y1] = front ? [-Xi, POST - Xi] : [Xi - POST, Xi];
  for (const x of [-Xi, Xi - POST]) b.part({ name: 'Corner post', section: '45x45', poly: [[x, y0, FLOOR], [x, y1, FLOOR], [x, y1, r(y1)], [x, y0, r(y0)]], n: [1, 0, 0], as: [0, 0, 1], length: r(y1) - FLOOR, remark: `starts ${FLOOR} mm above the bottom edge: it stands on the floor; top bevelled to the slope of the roof` });
  if (front) {
    b.hole({ pos: [0, yF, zHole], dir: [0, 1, 0], d: o.hole, L: T, label: `entrance hole Ø${o.hole} (jigsaw, edges rounded)` });
    for (let z = zHole - o.hole / 2 - 40; z > FLOOR + 60; z -= 65) {
      b.block({ name: 'Ladder lath', section: '15x27', min: [-50, yi, z - 27], max: [50, yi + 15, z], remark: 'for the young to climb out' });
      for (const x of [-35, 35]) b.screw({ pos: [x, yi + 15, z - 13.5], dir: [0, -1, 0], through: 15, receive: T, insertion: 14, type: 'woodScrew', label: 'ladder lath–front (from inside)' });
    }
  } else {
    b.block({ name: 'Hanging batten', section: '45x95', min: [-47.5, yB, -130], max: [47.5, yB + 45, HR + 130], remark: 'holes ø11 at 60 mm from both ends, for the bolt or the strap round the tree' });
    for (let i = 0; i <= o.n; i++) for (const [x, f] of [[-28, 0.3], [28, 0.7]]) b.screw({ pos: [x, yi, (i + f) * W], dir: [0, 1, 0], through: T, receive: 45, insertion: 25, type: 'woodScrew', label: 'back–hanging batten (from inside)' });
    for (const z of [-70, HR + 70]) b.hole({ pos: [0, yB, z], dir: [0, 1, 0], d: 11, L: 45, label: 'hole for the bolt or strap on the tree' });
  }
  b.end();
  if (!front) return;
  b.size('front', [-X, 0, 0], [-X, 0, HR], 'v', 'left', 0);
  b.size('front', [X, 0, 0], [X, 0, zHole], 'v', 'right', 0);
}

function sides(k) {
  const { b, o } = k;
  b.begin('Side walls', 'boards between the front and the back; on one side the second and third board stay out for the hatch');
  for (let i = 0; i <= o.n; i++) for (const s of [-1, 1]) if (s < 0 || !isHatch(i)) sideBoard(k, i, s);
  b.end();
}

/** Floor on two cleats, made first: the front and the back stand on it with their posts, the side boards are screwed to it. */
function floor({ b, D }) {
  const X = D / 2, c = X - 1.5;       // 1.5 mm play all round
  b.begin('Floor', 'lies 45 mm up between the walls, so the rain drips off below it');
  for (const s of [-1, 1]) b.block({ name: 'Floor cleat', section: '45x45', min: [s > 0 ? X - 45 : -X, -c, 0], max: [s > 0 ? X : 45 - X, c, 45] });
  for (const q of distribution(-c, c, W, 4, 'equal')) {
    b.block({ name: 'Floor board', section: '20x120', rip: q.rip, ripCuts: q.rip ? 1 : 0, min: [-c, q.a0, 45], max: [c, q.a1, FLOOR], remark: 'tongue planed off; the gaps let the water out' });
    for (const s of [-1, 1]) for (const f of [0.3, 0.7]) b.screw({ pos: [s * (X - 22), q.a0 + f * (q.a1 - q.a0), FLOOR], dir: [0, 0, -1], through: T, receive: 45, insertion: 25, type: 'woodScrew', label: 'floor–cleat' });
  }
  b.end();
}

function hatch(k) {
  const { b, D } = k, Xi = D / 2;
  b.begin('Hatch', 'two side boards on a cleat, held by eight screws');
  for (const i of [1, 2]) sideBoard(k, i, 1);
  b.part({ name: 'Hatch cleat', section: '21x43', poly: [[Xi, -21.5, W + 10], [Xi, 21.5, W + 10], [Xi, 21.5, 3 * W - 10], [Xi, -21.5, 3 * W - 10]], n: [-1, 0, 0], as: [0, 0, 1], length: 2 * W - 20, remark: 'joins the two boards of the hatch' });
  for (const z of [1.25, 1.75, 2.25, 2.75]) b.screw({ pos: [Xi - 21, z % 1 < 0.5 ? 8 : -8, z * W], dir: [1, 0, 0], through: 21, receive: T, insertion: 13, type: 'woodScrew', label: 'hatch cleat–boards (from inside)' });
  b.end();
}

const isHatch = (/** @type {number} */ i) => i === 1 || i === 2;

function sideBoard({ b, o, D, r }, i, s) {
  const Xi = D / 2, xp = Xi - POST / 2, x = s > 0 ? Xi : -Xi - T, top = i === o.n, z0 = i * W, z = (/** @type {number} */ y) => (top ? r(y) : z0 + W), own = s > 0 && isHatch(i);
  b.part({ name: own ? 'Side board (hatch)' : 'Side board', section: '20x120', works: true, poly: [[x, -Xi, z0], [x, Xi, z0], [x, Xi, z(Xi)], [x, -Xi, z(-Xi)]], n: [1, 0, 0], as: [0, 1, 0], length: 2 * Xi,
    remark: own ? 'plane off the tongue at the top and the bottom of the hatch, so it comes out' : top ? 'top sawn to the slope of the roof' : undefined });
  const label = own ? 'hatch–post (turn these out to clean the box)' : 'side–post';
  for (const e of [-1, 1]) for (const h of heights(i, z(e * xp) - z0, 0.4)) b.screw({ pos: [s * (Xi + T), e * xp, h], dir: [-s, 0, 0], through: T, receive: POST, insertion: 25, type: 'woodScrew', label });
  if (i === 0) for (const y of [-xp + 30, 0, xp - 30]) b.screw({ pos: [s * (Xi + T), y, 22], dir: [-s, 0, 0], through: T, receive: 45, insertion: 25, type: 'woodScrew', label: 'side–floor cleat' });
}

function owlRoof({ b, X, yF, yB, a, r }) {
  const ya = yF - 80, ct = Math.cos(a), st = Math.sin(a), d = [0, ct, st], n = [0, -st, ct], x1 = X + 40, Ls = (yB - ya) / ct;
  const Q = bevelledSurface([0, ya, r(ya)], d, n), s = (/** @type {number} */ y) => (y - ya) / ct;
  b.begin('Roof', 'boards across the slope with roofing felt, 80 mm over the entrance');
  const rows = distribution(0, Ls, W, 0, 'equal');
  roofBoarding(b, Q, { rows, x0: -x1, x1, n, part: { name: 'Roof board', section: '20x120', as: [1, 0, 0], length: 2 * x1, works: true }, attach: (sm, q) => {
    const h = q.a1 - q.a0, down = { dir: n.map((v) => -v), through: T, receive: 60, insertion: 25, type: 'woodScrew' };
    if (q.a0 < 1) for (const x of [-X + 60, 0, X - 60]) b.screw({ ...down, pos: Q(s(yF + T / 2), x, T), label: 'roof–front' });
    for (const e of [-1, 1]) for (const f of [0.25, 0.75]) if (q.a0 + f * h > s(yF + T) + 12) b.screw({ ...down, pos: Q(q.a0 + f * h, e * (X - T / 2), T), label: 'roof–side' });
  } });
  const e = { s0: -5, s1: Ls, x0: -x1 - 5, x1: x1 + 5 };
  roofCovering(b, Q, { kind: 'roofingFelt', ...e, h: T, n });
  dripEdge(b, Q, { ...e, hTop: T + 2, flap: 17, edges: ['begin', 'end', 'left', 'right'], dir: d, article: false, label: 'Roofing felt (folded edge)' });
  b.article('roofingFeltStrip', 1, 'over the roof boards, folded over the edges and nailed');
  b.end();
  b.size('side', [0, ya, 0], [0, yB + 45, 0], 'h', 'lower', 0);
  b.size('front', [-x1, 0, 0], [x1, 0, 0], 'h', 'lower', 0);
}

function owlNotes({ b, o, D }) {
  const z = (o.n - 1) * W;
  b.message('info', o.place);
  b.message('info', 'Put 50 mm of dry wood shavings on the floor: owls and doves bring little or no nesting material of their own. No paint or preservative, inside or outside.');
  b.message('info', 'Clean it in late autumn, from a ladder that is tied to the tree, with two people. Never open the box in spring.');
  b.infoLine('Inside dimension', `${D} × ${D} mm, hole ø${o.hole} with its bottom edge ${Math.round(z - o.hole / 2 - FLOOR)} mm above the floor`);
  b.step('Screw the floor boards onto the two floor cleats.');
  b.step('Lay the boards of the front and the back face down and screw two corner posts on each from inside: then no screw shows at the front.');
  b.step(`Draw the entrance hole ø${o.hole} on the seam of two front boards, saw it with a jigsaw and round over the edges. Screw the ladder laths below it while the front still lies flat.`);
  b.step('Turn the back over on the hanging batten and screw it on from inside, also while it lies flat: later you cannot reach in with a drill.');
  b.step('Stand the front and the back with their posts on the floor and join them with the side boards, the lowest ones also to the floor cleats. Leave the second and third board of one side out: that is the hatch.');
  b.step('Screw the cleat on the two boards of the hatch and try it. Lay the roof boards and fold the roofing felt over all edges.');
  b.step('Hang the box with bolts or a wide strap. Use no wire round the tree: it grows in. Fill in the shavings and close the hatch.');
}

// ===================================================================== nesting ledge for swallows
export const swallowLedge = {
  id: 'swallowLedge', name: 'Nesting ledge for swallows', sv: 'Svalhylla', category: 'Animals', outside: true,
  description: 'Ledge of rough boards under the roof of a barn, stable or carport for barn swallows. Partitions give every pair its own corner and a board below catches the droppings.',
  parameters: [
    number('places', 'Number of nests', 1, 4, 2, { unit: undefined, step: 1 }),
    number('width', 'Width per nest', 200, 400, 300),
    { id: 'board', label: 'Board below for the droppings', group: 'Dimensions', type: 'tick', defaultValue: true },
    fixMatParameter('hotDipGalvanised'), finishParameter('none'),
  ],
  groups: () => ['panel', 'structural'],
  build(p, b) {
    const A = axes(b), t = 22, n = p.places, w = p.width, L = n * w + (n + 1) * t, zt = t + 145, zd = -330, yb = -POST, yf = yb - 145;
    const cx = n === 1 ? 92 : L / 2 - t - w / 2 + 22;            // uprights halfway the end places, clear of the partitions
    const screwed = (/** @type {any} */ o) => A.screw(o.pos, o.dir, { type: 'woodScrew', insertion: 28, ...o });
    b.begin('Ledge', 'shelf, back board and partitions, screwed together before it goes on the arms');
    b.block({ name: 'Shelf', section: '22x145', min: [-L / 2, yf, 0], max: [L / 2, yb, t], remark: 'rough side up: the mud has to stick' });
    b.block({ name: 'Back board', section: '22x145', min: [-L / 2, yb - t, t], max: [L / 2, yb, zt], remark: 'rough side to the front' });
    for (let i = 0; i <= n; i++) {
      const x = -L / 2 + i * (w + t), m = x + t / 2;
      b.block({ name: 'Partition', section: '22x145', min: [x, yf, t], max: [x + t, yb - t, zt], chamfer: { direction: [0, -1, 1], size: 60 } });
      for (const y of [yf + 30, yb - t - 25]) screwed({ pos: [m, y, 0], dir: [0, 0, 1], through: t, receive: 145, label: 'shelf–partition (from below)' });
      for (const z of [t + 35, zt - 35]) screwed({ pos: [m, yb, z], dir: [0, -1, 0], through: t, receive: 120, label: 'back board–partition (from behind)' });
    }
    b.end();
    b.begin('Uprights', 'two battens against the wall with arms at their side');
    for (const s of [-1, 1]) {
      A.block('Upright', '45x45', [s * cx, -POST, p.board ? zd - 110 : -130], [s * (cx - 45), 0, zt + 50], { remark: 'against the wall or a purlin' });
      /** @type {[number, number, string][]} */ const arms = [[0, yf + 15, 'Arm']];
      if (p.board) arms.push([zd, yb - 230, 'Arm of the droppings board']);
      for (const [z, y, name] of arms) {
        A.block(name, '45x70', [s * (cx - 45), y, z - 70], [s * (cx - 90), 0, z], { chamfer: { direction: [0, -1, -1], size: 34 } });
        for (const [v, h] of [[-32, -18], [-13, -52]]) A.screw([s * (cx - 90), v, z + h], [s, 0, 0], { through: 45, receive: 45, insertion: 35, type: 'structuralScrew5', label: 'arm–upright' });
      }
      for (const z of [p.board ? zd - 90 : -105, zt + 25]) A.hole([s * (cx - 22.5), -POST, z], [0, 1, 0], { d: 8, L: POST, label: 'screw 8 × 80 into the wall, a stud or a purlin' });
    }
    for (const s of [-1, 1]) {
      for (const y of [yf + 35, yb - 35]) screwed({ pos: [s * (cx - 67.5), y, t], dir: [0, 0, -1], through: t, receive: 70, label: 'shelf–arm' });
      for (const z of [t + 30, zt - 30]) screwed({ pos: [s * (cx - 22.5), 0, z], dir: [0, -1, 0], through: POST, receive: t, insertion: 14, label: 'upright–back board (from behind)' });
    }
    b.end();
    if (p.board) {
      b.begin('Droppings board', 'two boards, deeper than the ledge');
      for (const y of [yb - 242, yb - 120]) {
        b.block({ name: 'Droppings board', section: '22x120', min: [-L / 2 - 30, y, zd], max: [L / 2 + 30, y + 120, zd + t] });
        for (const s of [-1, 1]) for (const v of [30, 90]) screwed({ pos: [s * (cx - 67.5), y + v, zd + t], dir: [0, 0, -1], through: t, receive: 70, label: 'droppings board–arm' });
      }
      b.end();
    }
    orderHouseFixings(b);
    b.message('info', 'Hang it inside the barn or under a deep roof, at least 2.5 m up and with 60–100 mm between the partitions and the ceiling. A beam near it must not help a cat or a marten to get there.');
    b.message('info', 'Swallows need a window or door that stays open day and night from April to September, and wet clay or mud within 300 m. Scrape some clay on the back board to start a nest.');
    b.message('info', 'Let old nests hang: they are used again. Scrape the droppings board clean in autumn.');
    b.size('front', [-L / 2, 0, zt], [L / 2, 0, zt], 'h', 'upper', 0);
    b.size('side', [0, yf, zt], [0, 0, zt], 'h', 'upper', 0);
    if (p.board) b.size('side', [0, yf, zd + t], [0, yf, 0], 'v', 'left', 0);
    b.infoLine('Ledge', `${L} × 145 mm`);
    b.infoLine('Number of nests', `${n}`);
    b.infoLine('Width per nest', `${w} mm`);
    b.step('Cut the boards and leave them rough: the birds build on the rough face.');
    b.step('Screw the partitions onto the back board from behind and onto the shelf from below.');
    b.step(`Screw the arms to the side of the two uprights, square.${p.board ? ' Screw the droppings board onto the lower arms.' : ''}`);
    b.step('Lay the ledge on the arms. Screw the uprights to the back board from behind and the shelf onto the arms.');
    b.step('Lift the whole ledge to its place with two people and fix it level through the ends of the uprights.');
  },
};

// ===================================================================== squirrel feeder
export const squirrelFeeder = {
  id: 'squirrelFeeder', name: 'Squirrel feeder', sv: 'Ekorrmatare', category: 'Animals', outside: true,
  description: 'Feeder with a clear front and a lid that the squirrel pushes open itself. The nuts stay dry and the birds stay out. A good project to make with children.',
  parameters: [
    number('store', 'Height of the store at the front', 90, 180, 130),
    number('seat', 'Depth of the seat in front', 100, 200, 140),
    fixMatParameter('stainless_a2'), finishParameter('none'),
  ],
  groups: () => ['panel', 'planed'],
  build(p, b) {
    const t = 22, D = 145, X = 145 / 2, pitch = 18, a = rad(pitch), tan = Math.tan(a), ct = Math.cos(a), st = Math.sin(a), hf = t + p.store;
    const r = (/** @type {number} */ y) => hf + (y + D) * tan, top = r(-t) + 150;
    b.begin('Box', 'back, seat and two sides, screwed from the sides');
    b.block({ name: 'Back', section: '22x145', min: [-X, -t, -90], max: [X, 0, top], chamfer: { direction: [0, 0, 1], size: 35 }, remark: 'a hole ø8 at the top and one at the bottom for the screw into the tree' });
    b.block({ name: 'Seat and floor', section: '22x145', min: [-X, -D - p.seat, 0], max: [X, -t, t], visible: 'upper', chamfer: { direction: [0, -1, 0], size: 25 }, remark: 'four drainage holes ø6 in the store' });
    for (const s of [-1, 1]) {
      const x = s > 0 ? X : -X - t;
      b.part({ name: 'Side', section: '22x145', poly: [[x, -D, 0], [x, 0, 0], [x, 0, r(0)], [x, -D, hf]], n: [1, 0, 0], as: [0, 0, 1], length: r(0), angleB: pitch, remark: 'groove 6 × 6 mm for the clear front, 15 mm from the front edge; top along the slope' });
      for (const y of [-D + 35, -85, -45]) b.screw({ pos: [s * (X + t), y, t / 2], dir: [-s, 0, 0], through: t, receive: 100, insertion: 28, type: 'woodScrew', label: 'side–floor' });
      for (const z of [45, r(0) / 2 + 10, r(0) - 30]) b.screw({ pos: [s * (X + t), -t / 2, z], dir: [-s, 0, 0], through: t, receive: 100, insertion: 28, type: 'woodScrew', label: 'side–back' });
    }
    const yg = -D + 15;
    const hg = Math.round(r(yg) - 8 - t), glass = b.hardware({ id: 'acrylicSheet5', pos: [0, yg + 5, t + hg / 2], n: [0, -1, 0], as: [1, 0, 0], size: [145, hg, 5], colour: '#cfe3ea', label: 'clear front', explanation: `one piece ${145 + 10} × ${hg} mm, slides into the grooves of the sides` });
    glass.seeThrough = 0.35;
    b.end();
    const Q = bevelledSurface([0, -D - 30, r(-D - 30)], [0, ct, st], [0, -st, ct]), Ls = (D + 30 - t) / ct, n = [0, -st, ct];
    b.begin('Roof that lifts', 'two boards on a cleat that falls between the sides; falls shut by itself');
    const plate = (/** @type {number} */ s0, s1, x0, x1, h) => [Q(s0, x0, h), Q(s0, x1, h), Q(s1, x1, h), Q(s1, x0, h)];
    for (const x of [-W, 0]) b.part({ name: 'Lid board', section: '20x120', poly: plate(0, Ls - 1, x, x + W, 0), n, as: [0, ct, st], length: Ls - 1, angleB: pitch, remark: x ? 'glue the tongue in the groove' : undefined });
    b.part({ name: 'Lid cleat', section: '21x69', poly: plate(62, 131, -X + 5, X - 5, 0), n: n.map((v) => -v), as: [1, 0, 0], length: 135, remark: 'keeps the lid in its place' });
    for (const x of [-55, -15, 15, 55]) b.screw({ pos: Q(Math.abs(x) > 30 ? 80 : 113, x, -21), dir: n, through: 21, receive: T, insertion: 14, type: 'woodScrew', label: 'cleat–lid (from below)' });
    b.glue(1);
    roofCovering(b, Q, { kind: 'roofingFelt', s0: -4, s1: Ls - 1, x0: -W - 4, x1: W + 4, h: T, n });
    dripEdge(b, Q, { s0: -4, s1: Ls - 1, x0: -W - 4, x1: W + 4, hTop: T + 2, flap: 17, edges: ['begin', 'left', 'right'], dir: [0, ct, st], article: false, label: 'Roofing felt (folded edge)' });
    b.article('roofingFeltStrip', 1, 'on the lid, folded over three edges');
    b.hardware({ id: 'pianoHinge', pos: Q(Ls - 17, 0, T + 2), n, as: [1, 0, 0], hingeAxis: [1, 0, 0], group: 'lid', pin: Q(Ls, 0, T + 2), size: [140, 32, 2], label: 'piano hinge', explanation: 'one leaf on the lid, one on the back' });
    b.end();
    for (const z of [-50, top - 45]) b.hole({ pos: [0, -t, z], dir: [0, 1, 0], d: 8, L: t, label: 'screw into the tree, or a strap' });
    b.message('info', 'Hang it 2–3 m up in a tree the squirrel already uses, out of reach of cats. Prop the lid open a little with a twig for the first days, until they know how it works.');
    b.message('info', 'Give unsalted hazelnuts, walnuts and sunflower seeds, no almonds and few peanuts. Throw away what is damp and wash the box every month with hot water.');
    b.size('side', [0, -D - p.seat, 0], [0, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X - t, 0, 0], [X + t, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, -90], [-X, 0, top], 'v', 'left', 0);
    b.infoLine('Store', `145 × 100 × ${p.store} mm behind the clear front`);
    b.step('Saw the groove for the clear front along the long board first, with the guide fence on the saw: in short pieces that is dangerous. Then cut both sides from it, one turned end for end, so the grooves face each other.');
    b.step('Cut the other parts and drill the drainage holes.');
    b.step('Screw the floor and both sides to the back and slide the clear front into the grooves from above.');
    b.step('Glue the two lid boards, screw the cleat under them and fold the roofing felt over the edges. Fix the lid to the back with the piano hinge: it must fall shut by itself.');
    b.step('Round over the edge of the seat and hang the feeder with one screw at the top and one at the bottom.');
  },
};

export const designs = [owlBox, swallowLedge, squirrelFeeder];
