// Mantelpiece round an electric or ethanol fire or a mirror: two hollow legs, a frieze and a shelf, built as one piece that is screwed to the
// wall. Not for a stove or an open fire: wood has to stay far away from those.
import { axes } from '../../blocks/basis.js';
import { dowelJoint } from '../../blocks/dowel.js';
import { finishParameter, number } from '../../blocks/parameters.js';

const T = 21, B = 118, P = 45, D = 95;                       // boards; battens of the legs

export default {
  id: 'fireplaceSurround', name: 'Mantelpiece for an electric fire', sv: 'Spiselkrans till elkamin', category: 'Living room', outside: false,
  description: 'Classic mantelpiece of pine round an electric fire, a mirror or a row of candles in glass. Hollow legs hide the cable.',
  parameters: [
    number('opening', 'Width of the opening', 600, 1100, 800), number('openingH', 'Height of the opening', 600, 900, 750),
    finishParameter('lacquer'),
  ],
  groups: () => ['planed', 'structural'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const A = axes(b), xo = p.opening / 2, X = xo + B, zo = p.openingH, zt = zo + 2 * B, yb = -D, yf = -D - T, H = zt + T;
    for (const s of [-1, 1]) {
      b.begin(s < 0 ? 'Left leg' : 'Right leg', 'two battens on edge with a front board dowelled and glued on');
      for (const [a, e] of [[xo, xo + P], [X - P, X]]) {
        A.block('Leg batten', '45x95', [s * a, -D, 0], [s * e, 0, zt]);
        dowelJoint(b, { at: Array.from({ length: 5 }, (_, i) => [s * (a + P / 2), yb, 80 + (i * (zt - 160)) / 4]), dir: [0, -1, 0], L: 30, into: 12, seam: [[s * (a + P / 2), yb, 10], [s * (a + P / 2), yb, zt - 10]], label: 'front board–batten' });
      }
      A.block('Leg front board', '21x118', [s * xo, yf, 0], [s * X, yb, zt], { visible: 'front', remark: 'mill three flutes or leave it plain; round over the edges' });
      b.glue(2);
      b.end();
    }
    b.begin('Frieze', 'two boards glued to one panel between the legs, on two rails');
    for (const i of [0, 1]) A.block('Frieze board', '21x118', [-xo, yf, zo + i * B], [xo, yb, zo + (i + 1) * B], { visible: 'front', glued: true });
    b.glue(1);
    for (const z of [zo, zt - P]) {
      A.block('Frieze rail', '45x95', [-xo, -D, z], [xo, 0, z + P], { remark: z > zo ? 'the wall brackets are screwed on it' : 'also the top of the opening' });
      dowelJoint(b, { at: Array.from({ length: 4 }, (_, i) => [-xo + 90 + (i * (2 * xo - 180)) / 3, yb, z + P / 2]), dir: [0, -1, 0], L: 30, into: 12, seam: [[-xo + 10, yb, z + P / 2], [xo - 10, yb, z + P / 2]], label: 'frieze–rail' });
      for (const s of [-1, 1]) for (const y of [-25, -70]) A.screw([s * (xo + P), y, z + P / 2], [-s, 0, 0], { through: P, receive: 400, insertion: 65, type: 'structuralScrew5', label: 'leg batten–frieze rail (inside the leg)' });
    }
    b.end();
    shelf(b, A, { X, xo, zt, yf });
    b.wallAnchor({ side: 1, xs: [-xo / 2, xo / 2], explanation: 'from the top rail to the wall, under the shelf' });
    // the shelf lies on the frieze and on the top rail over its whole length; the rail carries it
    b.bending({ name: 'Top rail (20 kg of ornaments and a leaning arm)', L: 2 * xo, t: P, w: P, P: 300, duration: 'medium' });
    b.message('warning', 'For an electric fire, candles in glass or a mirror only. A wood stove or an open fire needs a surround of stone and the distances of the stove maker and the chimney sweep. An ethanol burner: only one with a safety certificate, and its own clearances.');
    b.message('info', 'Leave the back open behind the fire, and do not cover the air inlets and outlets of an electric fire. The cable runs through the hollow leg.');
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 1);
    b.size('front', [-xo, 0, 0], [xo, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
    b.size('front', [X, 0, 0], [X, 0, zo], 'v', 'right', 0);
    b.size('side', [0, yf - 49, H], [0, 0, H], 'h', 'upper', 0);
    b.infoLine('Outside dimension (W × D × H)', `${2 * X + 70} × ${-yf + 49} × ${H} mm`);
    b.infoLine('Opening (W × H)', `${p.opening} × ${zo} mm, ${D + T} mm deep`);
    b.step('Cut everything to length. Glue the two frieze boards to one panel and the boards of the shelf to another.');
    b.step('Legs: dowel and glue each front board on its two battens, with the edges flush. Plane or sand the sides flush.');
    b.step('Screw the two rails between the legs from inside the legs, lying on its back on a flat floor. Check the diagonals, then dowel and glue the frieze on.');
    b.step('Dowel and glue the shelf on the legs and screw it on from below through the top rail. Glue the cornice under its front edge.');
    b.step('Sand, fill and paint. Notch the legs over the skirting board and screw the mantelpiece to the wall with the two brackets.');
  },
};

/** Shelf of two glued boards with a cornice lath under its front edge. */
function shelf(b, A, { X, xo, zt, yf }) {
  const over = 35, y0 = yf - 49, x = X + over, w = -y0 / 2;
  b.begin('Shelf', 'two boards glued to one panel, screwed on from below, with a cornice under the front');
  for (const i of [0, 1]) A.block('Shelf board', '21x95', [-x, y0 + i * w, zt], [x, y0 + (i + 1) * w, zt + T], { rip: w, ripCuts: 1, glued: true, visible: 'upper', remark: 'round over the front and the ends' });
  b.glue(1);
  A.block('Cornice', '21x43', [-X, yf - T, zt - 43], [X, yf, zt], { visible: 'front', remark: 'mill a hollow or a round in the lower edge' });
  b.glueSeamLine([-X + 10, yf, zt - 21], [X - 10, yf, zt - 21]); b.glue(1);
  // from below through the top rail, and dowels in the battens of the legs
  const n = Math.ceil((2 * xo - 120) / 300) + 1;
  for (let i = 0; i < n; i++) for (const y of [-22, -62]) A.screw([-xo + 60 + (i * (2 * xo - 120)) / (n - 1), y, zt - P], [0, 0, 1], { through: P, receive: T, insertion: 15, type: 'structuralScrew5', label: 'top rail–shelf (from below, + glue)' });
  for (const s of [-1, 1]) for (const q of [xo + P / 2, X - P / 2]) dowelJoint(b, { at: [[s * q, -25, zt], [s * q, -70, zt]], dir: [0, 0, 1], L: 30, into: 12, seam: [[s * q, -5, zt], [s * q, -D + 5, zt]], label: 'leg–shelf' });
  b.end();
}
