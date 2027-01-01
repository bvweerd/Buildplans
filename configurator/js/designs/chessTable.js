// Chess and game table: the playing field lies deeper than the rim, so dice and pieces stay on the table.
//  - legs and aprons with dowels; corner cleats inside the aprons carry the field;
//  - the field (glued boards) lies loose between the cleats and the mitred rim, like a panel in a frame: it can shrink and swell;
//  - the rim is dowelled onto legs and aprons and is as thick as the recess is deep, so a loose cover lies flush in it.
import { axes, distribution } from '../blocks/basis.js';
import { dowelJoint } from '../blocks/dowel.js';
import { finishParameter, KNEE, number } from '../blocks/parameters.js';
import { template } from '../language.js';

const LEG = 45, T = 21, APRON = 95, RIM = 95, OV = 15, CL = 43; // OV: rim outside the legs; CL: width of the cleats
const PLAY = 4;                                             // between the field and the legs: 600 mm of pine moves ± 3 mm a side
const DARK = '#5b3c26';

export default {
  id: 'chessTable', name: 'Chess and game table', sv: 'Schack- och spelbord', category: 'Living room', outside: false,
  description: 'Square games table with a chessboard in a recessed top: the rim keeps dice and pieces on the table. With a loose cover it is an ordinary table again.',
  parameters: [
    number('size', 'Width and depth', 650, 850, 750),
    number('height', 'Height', 450, 760, 740, { hint: '740 to sit at on a chair, 450–500 beside the sofa' }),
    { id: 'square', label: 'Squares of the chessboard', group: 'Layout', type: 'choice', defaultValue: '50', options: [40, 45, 50, 55].map((v) => ({ value: String(v), label: `${v} mm` })), hint: '50–55 mm for a king with a base of 38–42 mm' },
    { id: 'cover', label: 'Loose cover on the recess', group: 'Options', type: 'tick', defaultValue: false },
    finishParameter('lacquer'),
  ],
  groups: () => ['planed', 'structural'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const xo = p.size / 2 - OV, hp = p.height - T, xa = xo - 5 - T;      // outside of the legs; top of the field; inside of the aprons
    const c = { p, b, A: axes(b), xo, hp, xa, half: xo - LEG - PLAY, open: p.size / 2 - RIM };
    frame(c);
    field(c);
    rim(c);
    if (p.cover) cover(c);
    finish(c);
  },
};

/** Legs and aprons with dowels, cleats inside the aprons. */
function frame(c) {
  const { b, A, xo, hp, xa } = c, xi = xo - LEG, za = hp - APRON, zs = [za + 18, za + 47, hp - 18];
  b.begin('Frame', 'four legs and four aprons with 3 dowels and glue per end');
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) A.block('Leg', '45x45', [sx > 0 ? xi : -xo, sy > 0 ? xi : -xo, 0], [sx > 0 ? xo : -xi, sy > 0 ? xo : -xi, hp], { chamfer: { direction: [0, 0, -1], size: 3 } });
  for (const B of [A, A.sub({ u: [0, 1, 0], v: [-1, 0, 0] })]) for (const s of [-1, 1]) {
    const [v0, v1] = s > 0 ? [xa, xa + T] : [-xa - T, -xa], vm = s * (xa + T / 2), [c0, c1] = s > 0 ? [xa - CL, xa] : [-xa, -xa + CL];
    B.block('Apron', '21x95', [-xi, v0, za], [xi, v1, hp], { visible: 'front', remark: '5 mm back from the outside of the legs' });
    for (const e of [-1, 1]) dowelJoint(b, { at: zs.map((z) => B.p(e * xi, vm, z)), dir: B.d(e, 0, 0), seam: [B.p(e * xi, vm, za + 3), B.p(e * xi, vm, hp - 3)], label: 'apron–leg' });
    // the cleats along y stop against those along x
    const u = B === A ? xi - 2 : xa - CL - 2, n = Math.max(3, Math.round((2 * u) / 180));
    B.block('Field cleat', '21x43', [-u, c0, hp - 2 * T], [u, c1, hp - T], { remark: 'top 21 mm below the top of the apron; carries the field' });
    for (let i = 0; i < n; i++) B.screw([-u + 40 + (i * (2 * u - 80)) / (n - 1), s * (xa - CL), hp - 1.5 * T], [0, s, 0], { through: CL, receive: T, insertion: 15, type: 'woodScrew', label: 'field cleat–apron (from inside, + glue)' });
    b.glue(1);
  }
  b.end();
}

/** The field with the chessboard: lies on the cleats, held in the middle of two sides only. */
function field(c) {
  const { p, b, A, xa, hp, half } = c, q = +p.square, r = 4 * q;
  b.begin('Field', 'boards glued into one panel; loose between cleats and rim, screwed in the middle only');
  const boards = distribution(-half, half, 118, 0, 'equal');
  for (const d of boards) A.block('Field board', '21x118', [-half, d.a0, hp - T], [half, d.a1, hp], { visible: 'upper', glued: true, rip: d.rip, ripCuts: d.rip ? 1 : 0, remark: `glue one panel; ${PLAY} mm play all round` });
  b.glue(boards.length - 1);
  for (const s of [-1, 1]) for (const y of [-30, 30]) A.screw([s * (xa - CL + 9), y, hp - 2 * T], [0, 0, 1], { through: T, receive: T, insertion: 14, type: 'woodScrew', label: 'cleat–field (from below, no glue)' });
  b.end();
  const tile = (x0, y0, x1, y1, name) => b.cladding({ name, poly: [[x0, y0, hp], [x1, y0, hp], [x1, y1, hp], [x0, y1, hp]], n: [0, 0, 1], as: [1, 0, 0], t: 0.4, colour: DARK, kg: 0 });
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2 === 0) tile(-r + i * q, -r + j * q, -r + (i + 1) * q, -r + (j + 1) * q, 'Stained square');
  const o = r + 6;
  for (const s of [-1, 1]) {
    tile(-o, s > 0 ? r : -o, o, s > 0 ? o : -r, 'Stained border');
    tile(s > 0 ? r : -o, -r, s > 0 ? o : -r, r, 'Stained border');
  }
  b.article('woodStain', 1, 'for the dark squares; a small tin is enough');
}

/** Mitred rim, dowelled onto legs and aprons. */
function rim(c) {
  const { p, b, A, xo, xa, hp, open } = c, X = p.size / 2, vm = xa + T / 2;
  b.begin('Rim', 'four boards with mitred corners, dowelled onto legs and aprons');
  for (const B of [A, A.sub({ u: [0, 1, 0], v: [-1, 0, 0] })]) for (const s of [-1, 1]) {
    const pts = [[-X, s * X], [X, s * X], [open, s * open], [-open, s * open]].map(([u, v]) => B.p(u, v, hp));
    b.part({ name: 'Rim board', section: '21x95', poly: s > 0 ? [...pts].reverse() : pts, n: [0, 0, 1], as: B.d(1, 0, 0), length: 2 * X, angleA: 45, angleB: 45, visible: 'upper', remark: 'mitre 45°; round over the edges 2 mm' });
    const n = Math.round((2 * (xo - LEG)) / 180) + 1, u = xo - LEG - 40;
    dowelJoint(b, { at: [-xo + 32, ...Array.from({ length: n }, (_, i) => -u + (i * 2 * u) / (n - 1)), xo - 32].map((a) => B.p(a, s * (Math.abs(a) > xo - LEG ? xo - 12 : vm), hp)), dir: [0, 0, 1], L: 30, into: 13, seam: [B.p(-xo + LEG, s * vm, hp), B.p(xo - LEG, s * vm, hp)], label: 'rim–frame' });
    b.glueSeamLine(B.p(X - 5, s * (X - 5), hp + T), B.p(open + 5, s * (open + 5), hp + T)); b.glue(1);
  }
  b.end();
}

/** Two loose panels that fill the recess, with a finger hole. */
function cover(c) {
  const { b, A, hp, open } = c, x = open - 1.5;
  for (const s of [-1, 1]) {
    const y0 = s < 0 ? -x : 1, y1 = s < 0 ? -1 : x;
    b.begin('Cover', 'boards glued into one panel, loose in the recess');
    const list = distribution(y0, y1, 118, 0, 'equal');
    for (const q of list) A.block('Cover board', '21x118', [-x, q.a0, hp], [x, q.a1, hp + T], { visible: 'upper', glued: true, rip: q.rip, ripCuts: q.rip ? 1 : 0, loose: 'loose in the recess', remark: 'finish both faces the same, so it stays flat' });
    b.glue(list.length - 1);
    A.hole([0, s * (x - 45), hp + T], [0, 0, -1], { d: 25, L: T, label: 'finger hole Ø25, edges rounded over' });
    b.end();
  }
}

function finish(c) {
  const { p, b, xo, hp, xa, open } = c, q = +p.square, free = Math.round(open - 4 * q - 6);
  b.bending({ name: 'Field (someone leaning on it with 75 kg)', L: 2 * (xa - CL), t: T, w: 300, P: 750 });
  b.tilt({ name: 'someone leaning on the edge (30 kg)', P: 300, armLoad: OV, armWeight: xo, advice: 'A larger table.' });
  b.size('front', [-p.size / 2, 0, p.height], [p.size / 2, 0, p.height], 'h', 'upper', 0);
  b.size('front', [-xo, 0, 0], [-xo, 0, p.height], 'v', 'left', 0);
  b.size('front', [xo, 0, 0], [xo, 0, hp - APRON], 'v', 'right', 0);
  b.size('upper', [-open, -p.size / 2, 0], [open, -p.size / 2, 0], 'h', 'lower', 0);
  b.infoLine('Outside dimension (W × D × H)', `${p.size} × ${p.size} × ${p.height} mm`);
  b.infoLine('Recess', `${Math.round(2 * open)} × ${Math.round(2 * open)} mm, ${T} mm deep`);
  b.infoLine('Chessboard', `8 × 8 squares of ${q} mm (${8 * q} × ${8 * q} mm) with a border of 6 mm; ${free} mm beside it for captured pieces`);
  b.infoLine('Knee room', `${Math.round(hp - APRON)} mm under the apron`);
  if (p.height >= 650 && hp - APRON < KNEE) b.message('warning', template('Only {n} mm under the apron: most adults need {min} mm for their knees. Choose a higher table.', { n: Math.round(hp - APRON), min: KNEE }));
  if (free < 30) b.message('info', 'Little room beside the chessboard for captured pieces: choose smaller squares or a larger table.');
  b.message('info', 'Small game pieces are a choking hazard for children under 3: put them away after playing.');
  b.step('Cut legs, aprons and cleats to length (cut list). Drill the dowel holes Ø8 in aprons and legs with a dowel jig. Glue two sides first, then the other two aprons between them; check the diagonals.');
  b.step('Glue and screw the cleats inside the aprons, 21 mm below the top edge: use a loose piece of board as a spacer.');
  b.step(`Glue the field from boards, let it dry overnight and sand it flat to 180 grit. Cut it to size: ${PLAY} mm play between the field and the legs all round.`);
  b.step(`Draw the chessboard in the middle with a light square at the right hand of each player: squares of ${q} mm. Cut the lines 0.5 mm deep with a sharp knife along a steel ruler, mask the light squares and stain the dark ones and the border: the cuts stop the stain. Let it dry and varnish it three times.`);
  b.step('Lay the field on the cleats, drill first and screw it on from below with two screws in the middle of the left and the right side only. The rest stays loose, so the wood can move.');
  b.step('Cut the four rim boards to fit with mitred corners, check them dry and glue them onto legs and aprons with dowels, not onto the field. Clamp the mitres with a band clamp.');
  if (p.cover) b.step('Glue the two halves of the cover, drill the finger holes and cut them to fit the recess with 1–2 mm play. Finish both faces.');
  b.step('Round over all edges and finish the frame and the rim.');
}
