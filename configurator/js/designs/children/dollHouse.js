// Doll's house at scale 1:12: open front, two rooms on every floor and an attic under a gable roof, hand holes in the sides. Birch
// plywood 12 mm, because solid boards of that thickness are not sold in these widths and would cup and split; glued and pinned.
import { number, finishParameter } from '../../blocks/parameters.js';
import { sheetPart } from '../../blocks/sheetPart.js';

const T = 12, SHEET = 'birchPlywood';

export default {
  id: 'dollHouse', name: 'Doll\'s house (1:12)', sv: 'Dockskåp', category: 'Bedroom & kids\' room',
  description: 'Open-fronted doll\'s house for 1:12 furniture: two rooms on every floor, an attic under a pointed roof, windows in the back and hand holes in the sides. Birch plywood, glued and pinned.',
  parameters: [
    number('width', 'Width', 520, 800, 600),
    number('depth', 'Depth', 250, 350, 300),
    { id: 'floors', label: 'Floors (besides the attic)', group: 'Dimensions', type: 'number', min: 1, max: 3, step: 1, defaultValue: 2 },
    number('roomHeight', 'Room height', 240, 280, 250, { hint: '1:12: 250 mm stands for a ceiling of 3 m' }),
    finishParameter('lacquer'),
  ],
  groups: () => ['planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const W = p.width, D = p.depth, X = W / 2, xi = X - T, step = p.roomHeight + T;
    const Hw = p.floors * step + T;                                      // top of the attic floor
    const zr = Hw + X;                                                    // underside of the roof at the ridge (45°)
    const k = { b, p, W, D, X, xi, step, Hw, zr };
    box(k); back(k); roof(k); report(k);
  },
};

const board = (b, name, min, max, extra = {}) => b.sheet({ name, kind: SHEET, thickness: T, min, max, ...extra });
/** A glue line along a joint (with pins). */
const glue = (b, p1, p2) => { b.glueSeamLine(p1, p2); b.glue(1); };

function box(k) {
  const { b, p, D, X, xi, step, Hw } = k;
  b.begin('House', 'two sides, floors between them, a dividing wall on every floor and the attic floor on top');
  for (const s of [-1, 1]) {
    board(b, 'Side wall', [s * xi, 0, 0], [s * X, D, Hw - T], { visible: 'front', remark: 'round the front edge' });
    // hand hole to carry the house, under the attic floor
    const z = Hw - T - 65;
    b.hole({ pos: [s * X, D / 2 - 35, z], dir: [-s, 0, 0], d: 30, L: T, to: [s * X, D / 2 + 35, z], label: 'hand hole 30 × 100' });
  }
  for (let i = 0; i < p.floors; i++) {
    const z = i * step;
    board(b, i ? 'Floor' : 'Bottom', [-xi, 0, z], [xi, D, z + T], { visible: 'upper' });
    for (const s of [-1, 1]) glue(b, [s * xi, 10, z + T / 2], [s * xi, D - 10, z + T / 2]);
    board(b, 'Dividing wall', [-T / 2, Math.round(D * 0.4), z + T], [T / 2, D, z + step], { remark: 'the front part is the doorway' });
    glue(b, [0, Math.round(D * 0.4) + 10, z + T], [0, D - 10, z + T]);
    glue(b, [0, Math.round(D * 0.4) + 10, z + step], [0, D - 10, z + step]);
  }
  board(b, 'Attic floor', [-X, 0, Hw - T], [X, D, Hw], { visible: 'upper', remark: 'round the front edge' });
  for (const s of [-1, 1]) glue(b, [s * (X - T / 2), 10, Hw - T], [s * (X - T / 2), D - 10, Hw - T]);
  b.article('panelPin', 1, 'pins 1.6 × 40 every 100 mm through the outer part into the edge, while the glue sets');
  // under the attic floor, the upright leg against the back wall: the long screw goes through both into the wall of the room
  for (const s of [-1, 1]) b.angleBracket({ c: [s * (xi - 60), D, Hw - T], nA: [0, 0, -1], nB: [0, -1, 0], id: 'bracket40', leg: 40, wide: 20, explanation: 'fix the house to the wall (under the attic floor), so a child cannot pull it over' });
  b.end();
}

/** Back wall with a window in every room. */
function back(k) {
  const { b, p, D, X, xi, step, Hw, zr } = k;
  b.begin('Back wall', 'one panel over the back edges, with a window in every room, and the gable above it');
  board(b, 'Back wall', [-X, D, 0], [X, D + T, Hw], { remark: 'saw out the windows before it goes on' });
  const win = (x, z, label) => b.hole({ pos: [x - 25, D, z], dir: [0, 1, 0], d: 70, L: T, to: [x + 25, D, z], label });
  for (let i = 0; i < p.floors; i++) for (const s of [-1, 1]) win(s * (xi / 2 + T / 4), i * step + T + p.roomHeight * 0.6, 'window');
  sheetPart(b, { name: 'Gable', kind: SHEET, thickness: T, poly: [[-X, D, Hw], [X, D, Hw], [0, D, zr]], n: [0, 1, 0], as: [1, 0, 0], remark: 'saw the two slopes at 45°' });
  b.hole({ pos: [0, D, Hw + X * 0.38], dir: [0, 1, 0], d: 80, L: T, label: 'attic window' });
  for (let i = 0; i <= p.floors; i++) glue(b, [-xi + 10, D, i * step + T / 2], [xi - 10, D, i * step + T / 2]);
  for (const s of [-1, 1]) glue(b, [s * (X - T / 2), D, 10], [s * (X - T / 2), D, Hw - T - 10]);
  glue(b, [-X + 30, D + T / 2, Hw], [X - 30, D + T / 2, Hw]);
  b.end();
}

/** Two roof panels at 45°: they meet square at the ridge, the left one running over the right one. */
function roof(k) {
  const { b, D, X, Hw, zr } = k, c = Math.SQRT1_2, L = X * Math.SQRT2, ov = 30, y1 = D + T;
  b.begin('Roof', 'two panels at 45°, square cuts; the left one runs over the right one at the ridge');
  for (const s of [-1, 1]) {
    const u = [-s * c, 0, c], n = [s * c, 0, c];                        // up the slope and outwards
    const E = [s * X, 0, Hw], end = s < 0 ? L + T : L;
    const P = (a, y) => [E[0] + a * u[0], y, E[2] + a * u[2]];
    sheetPart(b, { name: 'Roof panel', kind: SHEET, thickness: T, poly: [P(-ov, 0), P(end, 0), P(end, y1), P(-ov, y1)], n, as: [0, 1, 0], visible: 'upper', remark: s < 0 ? 'runs over the other panel at the ridge' : 'ends under the other panel at the ridge' });
    glue(b, [E[0] - s * 5, D + T / 2, Hw + 5], [-0 + s * 5, D + T / 2, zr - 5]);
    glue(b, [E[0], 20, Hw], [E[0], D - 20, Hw]);
  }
  glue(b, [0, 20, zr], [0, D - 20, zr]);
  b.end();
}

function report(k) {
  const { b, p, W, D, X, xi, Hw, zr } = k, top = zr + T * Math.SQRT2;
  b.bending({ name: 'Attic floor (a hand leaning on it, 10 kg)', L: xi, t: T, w: D, n: 1, P: 100 });
  b.infoLine('Outside dimension (W × D × H)', `${Math.round(W + 2 * 30 * Math.SQRT1_2)} × ${D + T} × ${Math.round(top)} mm`);
  b.infoLine('Rooms (W × H × D)', `${xi - T / 2} × ${p.roomHeight} × ${D} mm`);
  b.infoLine('Scale', '1:12');
  b.message('info', 'For children from 3 years: the house has no small parts, but most 1:12 furniture and dolls do – choose those that suit the age.');
  b.message('info', 'Round all edges, punch the pins below the surface and fill them; finish with paint or varnish that is safe for toys (EN 71-3). This drawing is not a certified toy and is meant for private use.');
  b.message('info', 'Stand it on the floor or on a low, wide piece of furniture against the wall, and keep it screwed to the wall: a child pulls on the floors.');
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [-X, 0, 0], [-X, 0, Hw], 'v', 'left', 0);
  b.size('front', [-X, 0, 0], [-X, 0, top], 'v', 'left', 1);
  b.size('front', [T / 2, 0, T], [xi, 0, T], 'h', 'upper', 0);
  b.size('front', [X, 0, T], [X, 0, T + p.roomHeight], 'v', 'right', 0);
  b.size('side', [0, 0, 0], [0, D + T, 0], 'h', 'lower', 0);
  b.step('Cut all panels on the table saw or with a circular saw and a guide; saw the windows and hand holes with a hole saw and jigsaw, then round and sand every edge.');
  b.step('Glue and pin the bottom, floors and attic floor between the sides; check that the box is square. Set the dividing walls.');
  b.step('Glue and pin the back wall on: it keeps the house square. Glue the gable above it.');
  b.step('Lay the roof panels on the gable and the edges of the attic floor, the left one over the right one; glue and pin. Fill the pin holes and paint.');
}
