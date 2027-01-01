// Firewood rack for the living room: four posts with all rails between them, so nothing sticks out. Every shelf lies on two long rails;
// bars in the sides and at the rear keep the wood in. Rails with dowels, top glued.
import { axes, cornerCleat, distribution, layer } from '../blocks/basis.js';
import { dowelJoint } from '../blocks/dowel.js';
import { finishParameter, number, sizeChoice } from '../blocks/parameters.js';
import { parseSize } from '../core/catalogue.js';

const P = 45, TOP = 21, OV = 15;                           // posts 45 × 45; top with its overhang
const RAIL = { t: 45, w: 70 }, APRON = { t: 21, w: 69 }, BAR = { t: 21, w: 43 }, CLEAR = 190;   // bearing rail; under the top; bar; opening between two bars

export const firewoodRack = { // #28
  id: 'firewoodRack', name: 'Indoor firewood rack', sv: 'Vedställ', category: 'Living room', outside: false,
  description: 'Firewood rack next to the stove: bars in the sides and at the rear so nothing falls out, and a top for kindling and matches.',
  parameters: [
    number('width', 'Width', 400, 1200, 600), number('height', 'Height', 500, 1400, 900), number('depth', 'Depth', 250, 450, 350),
    number('shelfBoards', 'Number of shelves', 2, 3, 2, { unit: undefined, step: 1, hint: 'with the top' }),
    number('lowest', 'Bottom shelf height', 90, 400, 130),
    sizeChoice('board', 'Shelf boards', '21x95', ['21x95', '21x118', '20x120', '22x120', '22x145', '45x95']),
    finishParameter('furnitureOil'),
  ],
  groups: () => ['structural', 'planed', 'panel'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const A = axes(b), X = p.width / 2, Y = p.depth / 2, xi = X - P, yi = Y - P, hp = p.height - TOP, { t, w } = parseSize(p.board);
    const top = hp - APRON.w, low = Math.min(p.lowest, top - t - 200);   // underside of the lowest floor
    if (low < p.lowest) b.adjusted(`Bottom shelf lowered to ${Math.round(low)} mm: otherwise hardly any firewood fits above it.`);
    const middle = Math.round((low + t + top + RAIL.w) / 2), two = p.shelfBoards > 2 && top - middle - t >= 150;
    if (p.shelfBoards > 2 && !two) b.adjusted('Too low for a shelf in the middle: left out.');
    const k = { b, A, X, Y, xi, yi, t, w, hp, top, floors: two ? [low, middle] : [low], p };
    for (const s of [-1, 1]) side(k, s);
    long(k);
    for (const [i, z] of k.floors.entries()) floor(k, z, i);
    topBoard(k);
    finish(k);
  },
};

/** Rail between two posts with two dowels per end. along: 'x' or 'y'; c: middle of its thickness. */
function rail(k, name, size, along, c, z0, half, extra = {}) {
  const { b, A } = k, { t, w } = parseSize(size), at = (/** @type {number} */ u, /** @type {number} */ v, /** @type {number} */ z) => (along === 'x' ? [u, v, z] : [v, u, z]);
  A.block(name, size, at(-half, c - t / 2, z0), at(half, c + t / 2, z0 + w), extra);
  const m = w > 50 ? 20 : 12, d = t > 30 ? 10 : 8;
  for (const e of [-1, 1]) dowelJoint(b, { at: [z0 + m, z0 + w - m].map((z) => A.p(...at(e * half, c, z))), dir: along === 'x' ? [e, 0, 0] : [0, e, 0], d, L: d === 10 ? 60 : 50, into: along === 'x' ? 28 : 20, seam: [A.p(...at(e * half, c, z0 + 3)), A.p(...at(e * half, c, z0 + w - 3))], label: 'rail–post' });
}

/** Heights of the bars between z0 and z1, evenly spaced. */
function bars(z0, z1) {
  const n = Math.max(0, Math.ceil((z1 - z0 - CLEAR) / (BAR.w + CLEAR))), g = (z1 - z0 - n * BAR.w) / (n + 1);
  return Array.from({ length: n }, (_, i) => z0 + g + i * (BAR.w + g));
}

/** Compartments: from the top of a floor to the underside of the rail above it. */
const compartments = (k) => k.floors.map((/** @type {number} */ z, /** @type {number} */ i) => [z + k.t, i + 1 < k.floors.length ? k.floors[i + 1] - RAIL.w : k.top]);

function side(k, s) {
  const { b, A, X, xi, Y, yi, hp, top, floors } = k, c = s * (X - P / 2);
  b.begin('Side frame', 'two posts with rails and bars between them, dowels and glue', { together: true });
  for (const e of [-1, 1]) A.block('Post', '45x45', [s * xi, e * yi, 0], [s * X, e * Y, hp]);
  for (const z of floors) rail(k, 'Side rail', '45x70', 'y', c, z - RAIL.w + k.t, yi);
  rail(k, 'Side apron', '21x69', 'y', c, top, yi);
  for (const [z0, z1] of compartments(k)) for (const z of bars(z0, z1)) rail(k, 'Side bar', '21x43', 'y', c, z, yi, { remark: 'round the edges' });
  b.end();
}

/** Front and rear: bearing rails under the floors, aprons under the top, bars at the rear. */
function long(k) {
  const { b, xi, Y, top, floors } = k, c = Y - P / 2;
  b.begin('Long rails', 'rails, aprons and bars between the two side frames, dowelled and glued in one go', { together: true });
  for (const e of [-1, 1]) {
    for (const z of floors) rail(k, 'Long rail', '45x70', 'x', e * c, z - RAIL.w, xi);
    rail(k, e < 0 ? 'Front apron' : 'Rear apron', '21x69', 'x', e * c, top, xi);
  }
  for (const [z0, z1] of compartments(k)) for (const z of bars(z0, z1)) rail(k, 'Rear bar', '21x43', 'x', c, z, xi, { remark: 'round the edges' });
  b.end();
}

/** Floor: boards from front to rear on the long rails, 5 mm apart, screwed on from below. */
function floor(k, z, i) {
  const { b, A, xi, Y, w, t, p } = k, v = Y - P / 2;
  for (const q of distribution(-xi + 2, xi - 2, w, 5, 'equal')) {
    A.block('Floor board', p.board, [q.a0, -Y, z], [q.a1, Y, z + t], { visible: 'upper', rip: q.rip, ripCuts: q.rip ? 1 : 0, remark: 'round the front edge' });
    const m = (q.a0 + q.a1) / 2, d = (q.a1 - q.a0) * 0.27;
    for (const e of [-1, 1]) for (const dx of [-d, d]) A.screw([Math.max(-xi + 62, Math.min(xi - 62, m + dx)), e * v, z - RAIL.w], [0, 0, 1], { through: RAIL.w, receive: t, insertion: 13, type: 'structuralScrew5', label: 'long rail–floor board (from below)' });
  }
  const load = (p.width / 1000) * 1000 / k.floors.length;
  if (i === 0) b.bending({ name: 'Long rail (firewood 100 kg/m)', L: 2 * xi, t: RAIL.w, w: RAIL.t, n: 2, P: 0.625 * load, duration: 'long' });
}

/** Top: boards glued to one panel, screwed on from below through corner cleats against the aprons. */
function topBoard(k) {
  const { b, A, X, Y, xi, hp } = k, x1 = X + OV, y1 = Y + OV;
  const boards = distribution(-y1, y1, 95, 0, 'equal'), n = Math.max(2, Math.ceil((2 * xi) / 400));
  const faces = [-1, 1].map((e) => {
    const face = Y - P / 2 - APRON.t / 2;
    return { e, face, cleat: cornerCleat(A, { u0: -xi + 5, u1: xi - 5, v: e * face, side: -e, z: hp, outside: false, receive: APRON.t, label: 'corner cleat–apron (+ glue)' }) };
  });
  b.begin('Top', 'boards glued to one panel, screwed on from below through corner cleats');
  layer(A, { name: 'Top', visible: 'upper', size: '21x95', s: [-x1, x1], r: [-y1, y1], surface: hp, glued: true, distribution: 'equal', fastening: '', label: 'top', extra: { remark: 'round the edges' } });
  b.glue(4);
  b.end();
  for (const { e, face, cleat } of faces) {
    const mid = e * (face - cleat.b / 2), near = boards.reduce((m, q) => { const c = Math.min(q.a1 - 12, Math.max(q.a0 + 12, mid)); return Math.abs(c - mid) < Math.abs(m - mid) ? c : m; }, Infinity);
    for (let i = 0; i < n; i++) cleat.lower(-xi + 40 + (i * (2 * xi - 80)) / (n - 1), { receive: TOP, label: 'corner cleat–top (from below)', dv: Math.max(-5, Math.min(5, near - mid)) });
  }
}

function finish(k) {
  const { b, p, X, Y, top, floors, t } = k, H = p.height;
  const litres = (2 * (X - P) * 2 * (Y - P) * (top - floors[0] - t) * 0.6) / 1e6;
  if (H > 1000) { b.message('warning', 'Tall shelving: anchor to the wall with 2 angle brackets.'); b.wallAnchor({ side: 1, explanation: 'shelving against the wall' }); }
  b.message('info', 'Keep the distance to the stove that its manual gives for timber (usually 500 to 1000 mm in front and beside it).');
  b.size('front', [-X - OV, 0, H], [X + OV, 0, H], 'h', 'upper', 0);
  b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
  b.size('front', [-X, 0, 0], [-X, 0, floors[0] + t], 'v', 'left', 1);
  b.size('side', [0, -Y - OV, H], [0, Y + OV, H], 'h', 'upper', 0);
  b.infoLine('Outside dimension (W × D × H)', `${p.width + 2 * OV} × ${p.depth + 2 * OV} × ${H} mm`);
  b.infoLine('Firewood', `± ${Math.round(litres / 5) * 5} litres of split wood`);
  b.step('Cut posts, rails, bars and boards to length. Mark the heights on all four posts together, clamped side by side.');
  b.step('Drill the dowel holes with a dowel jig, two in every rail end, Ø10 in the rails of 45 × 70 and Ø8 in the others. Dry-fit everything once.');
  b.step('Glue the two side frames, posts with rails and bars, and check the diagonals. Let them dry, then glue the long rails, aprons and rear bars between them in one go.');
  b.step('Lay the floor boards on the long rails with 5 mm between them and screw them on from below.');
  b.step('Glue the top from boards and sand it. Glue and screw the corner cleats to the aprons, flush at the top, and screw the top on from below.');
  if (H > 1000) b.step('Anchor the shelving to the wall.');
}

export const designs = [firewoodRack];
