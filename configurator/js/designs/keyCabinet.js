// Key cabinet: a shallow dowelled box of planed pine with hooks on rails, behind a door that is a frame for a picture or a
// mirror. Picture: a clear sheet held by beads over the picture; mirror: glued on the panel. The panel is screwed on from
// behind the door, so no screw shows.
import { axes, panel } from '../blocks/basis.js';
import { dowelJoint } from '../blocks/dowel.js';
import { orderHouseFixings } from '../blocks/houseFixings.js';
import { finishParameter, number } from '../blocks/parameters.js';
import { screwIntoRails } from '../blocks/pineCabinet.js';
import { wallParameter, WALLS } from '../blocks/wallHanging.js';

const T = 21, D = 69, TB = 15, ST = 69, PT = 9, LAP = 10;   // boards; depth of the box; back; door frame width; panel and its overlap

export default {
  id: 'keyCabinet', name: 'Key cabinet behind a picture or mirror', sv: 'Nyckelskåp bakom tavla eller spegel', category: 'Storage', outside: false,
  description: 'Small wall cabinet of pine for the hall: hooks for keys inside, and a door that is a frame for a picture or a mirror.',
  parameters: [
    number('width', 'Width', 280, 500, 350, { hint: '350 × 450 takes an A4 print; the beads cover 21 mm of its edge' }),
    number('height', 'Height', 300, 600, 450),
    { id: 'front', label: 'In the door', group: 'Layout', type: 'choice', defaultValue: 'picture', options: [{ value: 'picture', label: 'Picture behind a clear sheet' }, { value: 'mirror', label: 'Mirror' }] },
    { id: 'rows', label: 'Rows of hooks', group: 'Layout', type: 'number', min: 1, max: 3, step: 1, defaultValue: 2 },
    wallParameter,
    finishParameter('furnitureOil'),
  ],
  groups: () => ['planed', 'joinery'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const A = axes(b), X = p.width / 2, H = p.height, yB = -TB, yF = yB - D;
    const c = { p, b, A, X, H, xi: X - T, yB, yF };
    box(c);
    const boards = back(c);
    hooks(c);
    screwIntoRails(c, boards, TB);
    door(c);
    finish(c);
  },
};

function box(c) {
  const { b, A, X, xi, H, yB, yF } = c, ys = [yF + 16, yB - 16];
  // the sides last: they go onto the dowels of top and bottom from both ends
  b.begin('Carcass', 'sides, top and bottom with 2 dowels per corner, back boards screwed on from behind');
  for (const [name, z] of /** @type {[string, number][]} */ ([['Bottom', 0], ['Top', H - T]])) {
    A.block(name, '21x69', [-xi, yF, z], [xi, yB, z + T], { visible: 'upper' });
    for (const s of [-1, 1]) dowelJoint(b, { at: ys.map((y) => [s * xi, y, z + T / 2]), dir: [s, 0, 0], L: 40, into: 13, seam: [[s * xi, yF + 3, z + T / 2], [s * xi, yB - 3, z + T / 2]], label: 'top/bottom–side' });
  }
  for (const s of [-1, 1]) A.block('Side panel', '21x69', [s > 0 ? xi : -X, yF, 0], [s > 0 ? X : -xi, yB, H], { visible: 'front' });
  b.end();
}

/** Back boards over the box; the hook rails follow and are screwed through them. */
function back(c) {
  const { b, A, X, H, yB } = c;
  b.begin('Back panel', 'upright boards 15 × 95, screwed on from behind into the box and the hook rails');
  const boards = panel(A, { name: 'Back panel board', size: '15x95', s: [0, H], r: [-X, X], surface: yB, side: 1, direction: 'standing', distribution: 'equal', gap: 2, fastening: 'rear', label: 'back panel–carcass', filter: /Side panel|^Top|^Bottom/ });
  b.end();
  return boards;
}

/** Rails with cup hooks; the back boards are screwed into them from behind. */
function hooks(c) {
  const { p, b, A, xi, H, yB } = c, rows = Math.min(p.rows, Math.max(1, Math.floor((H - 2 * T - 40) / 110)));
  if (rows < p.rows) b.adjusted(`Rows of hooks ${p.rows} → ${rows}: a bunch of keys needs ± 110 mm.`);
  const room = H - 2 * T, n = Math.floor((2 * xi - 40) / 50) + 1;
  for (let i = 0; i < rows; i++) {
    const z = Math.round(H - T - 30 - (i * (room - 60)) / rows);
    A.block('Hook rail', '15x27', [-xi, yB - TB, z - 13.5], [xi, yB, z + 13.5]);
    for (let k = 0; k < n; k++) b.hardware({ id: 'cupHook', pos: [-xi + 20 + (k * (2 * xi - 40)) / (n - 1), yB - TB, z - 4], n: [0, -1, 0], as: [0, 0, 1], size: [24, 8, 25], colour: '#b08d3c', label: 'key hook' });
  }
  c.rows = rows;
  c.hookCount = rows * n;
}

/** Frame of 21 × 69 with dowels; panel on the inside; picture with clear sheet and beads, or a mirror, in the recess. */
function door(c) {
  const { p, b, A, X, H, yF } = c, y0 = yF - T, w = 2 * (X - ST), h = H - 2 * ST;
  c.w = w; c.h = h;
  const id = b.begin('Door', 'frame of planed pine with dowels, panel of plywood on the back, picture or mirror in the recess');
  for (const s of [-1, 1]) A.block('Door stile', '21x69', [s > 0 ? X - ST : -X, y0, 0], [s > 0 ? X : -X + ST, yF, H], { visible: 'front' });
  for (const z of [0, H - ST]) {
    A.block('Door frame rail', '21x69', [-X + ST, y0, z], [X - ST, yF, z + ST], { visible: 'front' });
    for (const s of [-1, 1]) dowelJoint(b, { at: [17, 52].map((dz) => [s * (X - ST), y0 + T / 2, z + dz]), dir: [s, 0, 0], L: 40, into: 20, seam: [[s * (X - ST), y0, z + 3], [s * (X - ST), y0, z + ST - 3]], label: 'door rail–stile' });
  }
  const hp = h + 2 * LAP, wp = w + 2 * LAP;
  b.sheet({ name: 'Door panel (plywood)', kind: 'plywood', thickness: PT, min: [-wp / 2, yF, ST - LAP], max: [wp / 2, yF + PT, ST - LAP + hp], visible: 'front', remark: 'on the back of the frame' });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) A.screw([s * (w / 2 + LAP / 2), yF + PT, ST + 20 + (i * (h - 40)) / 2], [0, -1, 0], { through: PT, receive: T, insertion: 11, type: 'woodScrew', label: 'door panel–frame (from inside)' });
  for (const z of [ST - LAP / 2, ST + h + LAP / 2]) for (const x of [-w / 4, w / 4]) A.screw([x, yF + PT, z], [0, -1, 0], { through: PT, receive: T, insertion: 11, type: 'woodScrew', label: 'door panel–frame (from inside)' });
  const face = (name, t, ya, colour, kg = 0) => b.cladding({ name, poly: [[-w / 2 + 1, ya, ST + 1], [w / 2 - 1, ya, ST + 1], [w / 2 - 1, ya, ST + h - 1], [-w / 2 + 1, ya, ST + h - 1]], n: [0, -1, 0], as: [0, 0, 1], t, colour, kg });
  if (p.front === 'mirror') {
    b.hardware({ id: 'mirrorSheet', count: +((w * h) / 1e6).toFixed(2), pos: [0, yF, ST + h / 2], n: [0, -1, 0], as: [0, 0, 1], size: [h - 2, w - 2, 4], colour: '#c6d7dc', label: 'mirror', explanation: `cut to ${Math.round(w - 2)} × ${Math.round(h - 2)} mm with safety film, glued on the panel with mirror adhesive` });
  } else {
    face('Picture', 0.5, yF, '#8fa89a');
    b.article('clearSheet4', +((w * h) / 1e6).toFixed(2), `cut to ${Math.round(w - 2)} × ${Math.round(h - 2)} mm, in front of the picture`);
    for (const s of [-1, 1]) A.block('Glazing bead', '12x21', [s > 0 ? w / 2 - 21 : -w / 2, yF - 4.5 - 12, ST], [s > 0 ? w / 2 : -w / 2 + 21, yF - 4.5, ST + h], { groups: ['joinery'], visible: 'front', loose: 'held by finishing nails' });
    for (const z of [ST, ST + h - 21]) A.block('Glazing bead', '12x21', [-w / 2 + 21, yF - 4.5 - 12, z], [w / 2 - 21, yF - 4.5, z + 21], { groups: ['joinery'], visible: 'front', loose: 'held by finishing nails' });
    b.article('panelPin', 1, 'pins through the beads into the frame, at an angle');
  }
  const zk = Math.max(ST + 20, Math.min(H - ST - 20, H * 0.5));
  b.hardware({ id: 'woodKnob', pos: [X - ST / 2, y0, zk], n: [0, -1, 0], as: [0, 0, 1], size: [40, 40, 2], colour: '#c9a267', label: 'knob' });
  b.hardware({ id: 'magnetCatch', pos: [X - T - 25, yF + 24, H - T], n: [0, 0, -1], as: [0, 1, 0], size: [45, 15, 14], label: 'magnetic catch' });
  b.end();
  for (const z of [Math.min(90, H / 4), H - Math.min(90, H / 4)]) {
    b.hole({ pos: [-X + 22.5, yF, z], dir: [0, -1, 0], d: 35, L: 13, label: 'cup hole Ø35 × 13 (hinge)' });
    b.hardware({ id: 'cupHinge', leafId: id, pos: [-c.xi, yF + 37, z], n: [1, 0, 0], as: [0, 1, 0], hingeAxis: [0, 0, 1], pin: [-X, yF, 0], size: [50, 40, 12], label: 'hinge CLIP top BLUMOTION', explanation: 'mounting plate on the side, 37 mm from the front' });
  }
}

function finish(c) {
  const { p, b, X, xi, H, yB, yF, w, h } = c, wall = WALLS[p.wall];
  for (const x of [-(xi - 30), xi - 30]) b.hole({ pos: [x, yB, H - T - 70], dir: [0, 1, 0], d: 5, L: TB, label: `wall: screw 5 × 60 ${p.wall === 'studs' ? 'in a stud or nogging' : 'in a plug'}` });
  orderHouseFixings(b);
  b.infoLine('Wall fixing', `2 screws near the top; the cabinet weighs a few kilos, each screw holds ${wall.pull} N`);
  b.message('info', 'Keep the house keys out of sight of a window or a letterbox: hang it away from the front door.');
  b.size('front', [-X, 0, H], [X, 0, H], 'h', 'upper', 0);
  b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
  b.size('front', [-w / 2, 0, ST], [w / 2, 0, ST], 'h', 'lower', 0);
  b.size('side', [0, yF - T, H], [0, 0, H], 'h', 'upper', 0);
  b.infoLine('Outside dimension (W × D × H)', `${p.width} × ${D + TB + T} × ${H} mm`);
  b.infoLine('Sight size of the picture or mirror', `${Math.round(p.front === 'mirror' ? w : w - 42)} × ${Math.round(p.front === 'mirror' ? h : h - 42)} mm`);
  b.infoLine('Hooks', `${c.hookCount} in ${c.rows} rows`);
  b.step('Cut the boards, frame pieces and the panel to size; sand them before assembly.');
  b.step('Drill the dowel holes with a jig. Glue bottom and top into one side, then put the other side on. Check the diagonals and screw the back boards on from behind, then the hook rails from behind.');
  b.step('Door: glue the frame with dowels on a flat surface. Drill the cup holes Ø35, 13 mm deep, and screw the panel on the back.');
  b.step(p.front === 'mirror' ? 'Glue the mirror into the recess with mirror adhesive and lay the door flat until it is dry.' : 'Lay the picture and the clear sheet in the recess and fix the mitred beads with finishing nails; push the nails in at an angle, without hammering on the sheet.');
  b.step('Screw in the hooks, fit the knob, catch and hinges, and hang the cabinet level with two screws through the back.');
}
