// Book rack at child height with the covers facing forward: ledges that step back like stairs, each with a lip in front, between
// two sides with a sloping front. Low (≤ 800 mm), widest and deepest at the floor, screwed to the wall.
import { axes, cornerCleat } from '../../blocks/basis.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { sheetPart } from '../../blocks/sheetPart.js';

const T = 18, BOARD = 21, STEP = 110, DEEP = 118, LIP = 69, TB = 9;
const SHEET = 'gluedPanel_pine';

export default {
  id: 'bookDisplay', name: 'Children\'s book rack (covers forward)', sv: 'Bokställ för barn', category: 'Bedroom & kids\' room',
  description: 'Low book rack that shows the covers: ledges that step back, each with a lip, between two sides with a sloping front. A child reaches every book; screwed to the wall.',
  parameters: [
    number('width', 'Width', 500, 800, 800, { hint: 'wider ledges would sag under a climbing child' }),
    { id: 'tiers', label: 'Number of ledges', group: 'Dimensions', type: 'number', min: 2, max: 3, step: 1, defaultValue: 3 },
    number('rise', 'Height from ledge to ledge', 180, 240, 210, { hint: 'the next ledge hides the lower part of the covers above it' }),
    finishParameter('lacquer'),
  ],
  groups: () => ['planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const W = p.width, n = p.tiers, rise = p.rise, X = W / 2, xi = X - T;
    const z0 = 60, D = (n - 1) * STEP + DEEP, H = z0 + (n - 1) * rise + BOARD + 250;   // lowest ledge; depth; height
    const k = { b, p, W, n, rise, X, xi, z0, D, H };
    sides(k); ledges(k); back(k); report(k);
  },
};

function sides(k) {
  const { b, X, xi, z0, D, H, n } = k;
  const front = -25, zk = z0 + 60, yt = (n - 1) * STEP - 40;            // foot, kink and front of the top
  for (const s of [-1, 1]) {
    const x = s < 0 ? -X : xi;
    sheetPart(b, {
      name: 'Side', kind: SHEET, thickness: T, n: [1, 0, 0], as: [0, 0, 1], visible: 'front', remark: 'saw the sloping front; round the front edge and the top corners well',
      poly: [[x, front, 0], [x, D, 0], [x, D, H], [x, yt, H], [x, front, zk]],
    });
  }
  k.front = front;
}

/** Ledges on corner cleats, each with a lip in front and (below the top one) a riser board that the books lean on. */
function ledges(k) {
  const { b, n, rise, xi, z0 } = k;
  b.begin('Ledges', 'ledge boards on corner cleats, with the lip and the board behind screwed from below');
  for (let i = 0; i < n; i++) {
    const y = i * STEP, z = z0 + i * rise;
    b.block({ name: 'Ledge board', section: `21x${DEEP}`, visible: 'upper', min: [-xi, y, z], max: [xi, y + DEEP, z + BOARD] });
    for (const s of [-1, 1]) {
      const cl = cornerCleat(axes(b, { u: [0, 1, 0], v: [1, 0, 0] }), { name: 'Ledge cleat', u0: y + 4, u1: y + DEEP - 4, v: s * xi, side: -s, z, outside: false, receive: 17, label: 'ledge cleat–side (+ glue)' });
      for (const v of [y + 30, y + DEEP - 30]) cl.lower(v, { receive: BOARD, label: 'ledge–cleat (from below)' });
    }
    const up = (name, yb, h) => {
      b.block({ name, section: '21x69', visible: 'front', min: [-xi, yb, z + BOARD], max: [xi, yb + 21, z + BOARD + h], remark: 'round the upper edge' });
      for (const x of [-xi + 45, -xi / 3, xi / 3, xi - 45]) b.screw({ pos: [x, yb + 10.5, z], dir: [0, 0, 1], through: BOARD, receive: h, insertion: 28, type: 'woodScrew', label: `ledge–${name.toLowerCase()} (from below, + glue)` });
      b.glue(1);
    };
    up('Lip', y, LIP);
    if (i + 1 < n) up('Back rest', y + DEEP - 21, LIP);
    b.bending({ name: 'Ledge (books, and a child of 25 kg climbing on it)', L: 2 * xi, t: BOARD, w: DEEP, n: 1, P: 250 });
  }
  b.end();
}

function back(k) {
  const { b, X, D, H, z0 } = k;
  b.begin('Back panel', 'plywood on the back edges of the sides');
  b.sheet({ name: 'Back panel', kind: 'plywood', thickness: TB, min: [-X, D, z0], max: [X, D + TB, H], remark: 'round the top corners' });
  for (const s of [-1, 1]) for (const z of [z0 + 30, (z0 + H) / 2, H - 30]) b.screw({ pos: [s * (X - T / 2), D + TB, z], dir: [0, -1, 0], through: TB, receive: 100, insertion: 26, type: 'woodScrew', label: 'back panel–side (from behind)' });
  // into the back edge of the top ledge
  const zt = z0 + (k.n - 1) * k.rise + BOARD / 2;
  for (const x of [-X / 2, 0, X / 2]) b.screw({ pos: [x, D + TB, zt], dir: [0, -1, 0], through: TB, receive: 100, insertion: 26, type: 'woodScrew', label: 'back panel–top ledge (from behind)' });
  b.end();
}

function report(k) {
  const { b, W, D, H, n, rise, X, xi, z0, front } = k;
  // under the top ledge, the upright leg against the back panel: the long screw goes through both into the wall
  for (const s of [-1, 1]) b.angleBracket({ c: [s * (xi - 90), D, z0 + (n - 1) * rise], nA: [0, 0, -1], nB: [0, -1, 0], baseB: 'wall', id: 'bracket40', leg: 40, wide: 20, explanation: 'screw the rack to the wall (under the top ledge): children pull themselves up on it' });
  // a child hanging on the lip of the top ledge pulls behind the front of the feet, so the rack stays put even without the anchor
  b.infoLine('Outside dimension (W × D × H)', `${W} × ${D + TB - front} × ${H} mm`);
  b.infoLine('Ledges', `${n}, floor of the ledge at ${Array.from({ length: n }, (_, i) => z0 + i * rise + BOARD).join(', ')} mm`);
  b.infoLine('Room for books', `${2 * xi} mm wide, ${DEEP - 21} mm deep on the top ledge`);
  b.message('info', 'For children from 1 year. It is screwed to the wall, always: a child climbs on the ledges.');
  b.message('info', 'Round every edge and corner; use a finish that is safe for toys (EN 71-3). The drawing was not checked against a standard and is not a certified product; it is meant for private use.');
  b.size('front', [-X, 0, H], [X, 0, H], 'h', 'upper', 0);
  b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
  b.size('front', [X, 0, z0 + BOARD], [X, 0, z0 + rise + BOARD], 'v', 'right', 0);
  b.size('side', [0, front, 0], [0, D + TB, 0], 'h', 'lower', 0);
  b.size('side', [0, 0, H], [0, D + TB, H], 'h', 'upper', 0);
  b.step('Saw the two sides from the panel, round the front edges and top corners generously and sand.');
  b.step('Screw and glue the cleats to the inside of the sides, at the heights of the drawing.');
  b.step('Screw and glue the lip and the back rest onto each ledge board from below, then screw the ledges from below through the cleats.');
  b.step('Screw the back panel on, check that the rack is square, finish it and screw it to the wall.');
}
