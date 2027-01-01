// Slim shoe cabinet with tilting fronts: two sides of glued boards, boards between them on dowels, and per compartment a
// front with a shallow tray behind it that tips out on a pair of bought tilt fittings. Only dowels and glue show nothing;
// the screws are inside the trays. Always fixed to the wall: with the fronts open it tips.
import { axes, distribution } from '../blocks/basis.js';
import { dowelJoint } from '../blocks/dowel.js';
import { finishParameter, number } from '../blocks/parameters.js';
import { handleParameter, pull } from '../blocks/pull.js';

const T = 21, FOOT = 70, OV = 10, GAP = 3, PIVOT = 28, ANGLE = 40, PAIR = 220;

export default {
  id: 'tiltShoeCabinet', name: 'Shoe cabinet with tilting fronts', sv: 'Skoskåp med tippfack', category: 'Storage', outside: false,
  description: 'Closed shoe cabinet only 17–24 cm deep: the shoes stand almost upright in trays that tip out with the front. Always fixed to the wall.',
  parameters: [
    number('width', 'Width', 500, 1000, 700),
    number('depth', 'Depth', 170, 240, 210, { hint: 'sizes up to 45 want 200 mm or more' }),
    number('compartment', 'Height of a compartment', 330, 450, 390),
    { id: 'compartments', label: 'Compartments above each other', group: 'Layout', type: 'number', min: 1, max: 3, step: 1, defaultValue: 2 },
    finishParameter('furnitureOil'),
    handleParameter(),
  ],
  groups: () => ['planed', 'structural'],
  fixMat: () => 'galvanised',
  build,
};

function build(p, b) {
  const X = p.width / 2, D = p.depth, h = p.compartment, n = p.compartments;
  const zu = FOOT + n * (T + h), H = zu + T, yf = -D / 2 + OV, yb = D / 2, xi = X - OV - T;
  const k = { p, b, A: axes(b), X, D, h, n, zu, H, yf, yb, xi, floor: (i) => FOOT + i * (T + h) + T };
  carcass(k);
  for (let i = 0; i < n; i++) { b.newUnit(); front(k, i); }
  finish(k);
}

/** Boards glued edge to edge into one panel. along 'x': boards run along x, side by side in y; 'z': upright sides. */
function panelBoards(k, name, a, c, along, extra = {}) {
  const { b, A } = k, rows = distribution(a[1], c[1], 118, 0, 'equal');
  for (const q of rows) A.block(name, '21x118', [a[0], q.a0, a[2]], [c[0], q.a1, c[2]], { rip: q.rip, ripCuts: q.rip ? 2 : 0, ...extra }).glued = true;
  b.glue((rows.length - 1) * (along === 'z' ? 3 : 2));
}

function carcass(k) {
  const { b, A, X, yf, yb, xi, zu, H, n, h } = k;
  b.begin('Carcass', 'two sides of glued boards, bottom, shelves and back rails between them on dowels, the top on top');
  for (let i = 0; i < n; i++) {
    const z = FOOT + i * (T + h);
    panelBoards(k, i ? 'Shelf between the compartments' : 'Bottom board', [-xi, yf, z], [xi, yb, z + T], 'x', { visible: 'upper' });
    for (const s of [-1, 1]) dowelJoint(b, { at: [yf + 30, yb - 30].map((y) => A.p(s * xi, y, z + T / 2)), dir: [s, 0, 0], d: 8, L: 30, into: 12, seam: [A.p(s * xi, yf + 4, z + T / 2), A.p(s * xi, yb - 4, z + T / 2)], label: 'board–side' });
    // back rail at the top of the compartment: keeps the carcass square and takes the wall brackets
    const zr = z + T + h;
    A.block('Back rail', '21x69', [-xi, yb - T, zr - 69], [xi, yb, zr]);
    for (const s of [-1, 1]) dowelJoint(b, { at: [zr - 50, zr - 20].map((zz) => A.p(s * xi, yb - T / 2, zz)), dir: [s, 0, 0], d: 8, L: 30, into: 12, seam: [A.p(s * xi, yb - T / 2, zr - 66), A.p(s * xi, yb - T / 2, zr - 3)], label: 'back rail–side' });
  }
  // after the boards between them: the sides go onto their dowels from both ends
  for (const s of [-1, 1]) panelBoards(k, 'Side', [s * xi, yf, 0], [s * (xi + T), yb, zu], 'z', { visible: 'front', remark: 'round over the front edge' });
  panelBoards(k, 'Top board', [-X, -k.D / 2, zu], [X, yb, H], 'x', { visible: 'upper', remark: 'round over the edges' });
  for (const s of [-1, 1]) dowelJoint(b, { at: [yf + 30, yb - 30].map((y) => A.p(s * (xi + T / 2), y, zu)), dir: [0, 0, 1], d: 8, L: 30, into: 14, seam: [A.p(s * (xi + T / 2), yf + 4, zu), A.p(s * (xi + T / 2), yb - 4, zu)], label: 'side–top' });
  b.wallAnchor({ side: 1, explanation: 'fix the cabinet to the wall (the brackets are not optional)' });
  b.end();
}

/** One tilting front with its tray. */
function front(k, i) {
  const { b, A, yf, yb, xi, h } = k, z0 = k.floor(i) + GAP, z1 = k.floor(i) + h - GAP, x = xi - 2;
  const vr = yb - 12, ct = x - 1, ci = ct - 9;                        // rear of the tray, outer and inner face of its cheeks
  const zc = z0 + Math.min(240, h - 90);
  b.begin('Tilting front', 'front of glued boards with a tray behind it: bottom, two cheeks and a shoe rail, screwed from inside');
  const rows = distribution(z0, z1, 118, 0, 'equal');
  for (const q of rows) A.block('Front board', '21x118', [-x, yf, q.a0], [x, yf + T, q.a1], { rip: q.rip, ripCuts: q.rip ? 2 : 0, visible: 'front', remark: 'round over the edges' }).glued = true;
  b.glue(2 * (rows.length - 1));
  // tray bottom, held to the front by a cleat on top of it
  const bottom = distribution(yf + T, vr, 95, 0, 'equal');
  for (const q of bottom) A.block('Tray bottom', '15x95', [-ci, q.a0, z0], [ci, q.a1, z0 + 15], { rip: q.rip, ripCuts: q.rip ? 2 : 0 }).glued = true;
  if (bottom.length > 1) b.glue(bottom.length - 1);
  A.block('Tray cleat', '21x33', [-ci, yf + T, z0 + 15], [ci, yf + T + 33, z0 + 36], { remark: 'in the corner of front and bottom' });
  const m = Math.max(2, Math.ceil((2 * ci - 60) / 200) + 1);
  for (let j = 0; j < m; j++) {
    const u = -ci + 30 + (j * (2 * ci - 60)) / (m - 1);
    A.screw([u, yf + T + 33, z0 + 26], [0, -1, 0], { through: 33, receive: T, insertion: 14, type: 'woodScrew', label: 'tray cleat–front (+ glue)' });
    A.screw([u, yf + T + 18, z0], [0, 0, 1], { through: 15, receive: 21, insertion: 15, type: 'woodScrew', label: 'tray bottom–cleat (from below)' });
  }
  for (const s of [-1, 1]) {
    const u0 = s > 0 ? ci : -ct;
    const p0 = A.p(u0, yf + T, z0), p1 = A.p(u0 + 9, vr, zc);
    b.sheet({ name: 'Tray cheek', kind: 'plywood', thickness: 9, min: p0.map((q, j) => Math.min(q, p1[j])), max: p0.map((q, j) => Math.max(q, p1[j])) });
    // upright cleat in the corner of front and cheek
    A.block('Cheek cleat', '21x33', [s * ci, yf + T, z0 + 36], [s * (ci - 21), yf + T + 33, zc], { remark: 'in the corner of front and cheek' });
    for (const z of [z0 + 60, zc - 25]) {
      A.screw([s * (ci - 10.5), yf + T + 33, z], [0, -1, 0], { through: 33, receive: T, insertion: 14, type: 'woodScrew', label: 'cheek cleat–front (+ glue)' });
      A.screw([s * ct, yf + T + 16, z + 6], [-s, 0, 0], { through: 9, receive: 21, insertion: 16, type: 'woodScrew', label: 'cheek–cleat' });
    }
    for (const y of [yf + T + 50, vr - 20]) A.screw([s * ct, y, z0 + 7.5], [-s, 0, 0], { through: 9, receive: 95, insertion: 21, type: 'woodScrew', label: 'cheek–tray bottom' });
  }
  A.block('Shoe rail', '21x43', [-ci, vr - T, zc - 43], [ci, vr, zc], { remark: 'the heels rest against it' });
  for (const s of [-1, 1]) for (const dz of [12, 31]) A.screw([s * ct, vr - T / 2, zc - dz], [-s, 0, 0], { through: 9, receive: 40, insertion: 21, type: 'woodScrew', label: 'cheek–shoe rail (+ glue)' });
  b.glue(6);
  for (const s of [-1, 1]) b.hardware({ id: 'tiltFitting', count: s < 0 ? 1 : 0, pos: [s * xi, yf + 14, z0 - GAP + PIVOT + 25], n: [-s, 0, 0], as: [0, 0, 1], size: [90, 26, 2], colour: '#8a8d91', label: 'tilt fitting', explanation: `pair per front, with a stop at about ${ANGLE}°` });
  pull(b, { pos: [0, yf, z1 - 40], n: [0, -1, 0], as: [1, 0, 0] });
  b.end();
  b.hardware({ id: 'magnetCatch', pos: [0, yf + T + 22, k.floor(i) + h], n: [0, 0, -1], as: [0, 1, 0], size: [40, 18, 14], label: 'magnetic catch', explanation: 'under the board above, strike plate on the front' });
}

function finish(k) {
  const { p, b, X, D, H, yb, xi, h, n } = k, inner = 2 * xi, pairs = Math.floor((inner - 30) / PAIR);
  b.bending({ name: 'Top (leaning with 30 kg)', L: inner, t: T, w: D, P: 300 });
  b.bending({ name: 'Tray bottom (shoes, 5 kg)', L: inner - 26, t: 15, w: D - 43, P: 50, duration: 'long' });
  b.message('info', `Always screw the cabinet to the wall with the two brackets before you use it: it is only ${D} mm deep and tips when a front is open.`);
  b.message('info', `Check the opening angle of your tilt fitting: this tray is drawn for about ${ANGLE}°. Mount one front, try it, then drill for the rest.`);
  b.size('front', [-X, 0, H], [X, 0, H], 'h', 'upper', 0);
  b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 1);
  b.size('front', [-X, 0, FOOT + T], [-X, 0, FOOT + T + h], 'v', 'left', 0);
  b.size('side', [0, -D / 2, H], [0, yb, H], 'h', 'upper', 0);
  b.infoLine('Outside dimension (W × D × H)', `${p.width} × ${D} × ${H} mm`);
  b.infoLine('Shoes', `± ${pairs * n} pairs (${pairs} per front), tray ${Math.round(D - OV - T - 12)} mm deep inside`);
  b.step('Cut the boards (cut-list). Glue sides, top, shelves and fronts from boards edge to edge, rip to width and sand flat after 24 hours.');
  b.step('Drill the dowel holes with a jig: sides, boards between them, back rails and top.');
  b.step('Screw one half of every tilt fitting to the sides while they still lie flat on the bench, all at the same height.');
  b.step('Glue bottom, shelves and back rails into one side, put the other side on, then the top. Clamp and check that the diagonals are equal.');
  b.step('Build each tray: cleat on the bottom, both to the front; cheeks, cheek cleats and the shoe rail, all screwed from inside.');
  b.step('Hang the fronts on the fittings, fit the handles and magnetic catches and adjust the 3 mm gap all round.');
  b.step('Put the cabinet against the wall, level it, and screw the angle brackets under the upper back rail to the wall.');
}
