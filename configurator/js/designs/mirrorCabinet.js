// Mirror cabinet for the bathroom: a shallow wall cabinet of planed pine with mirror doors.
//  - sides from top to bottom, top and bottom between them with dowels; back panel of upright boards screwed on from behind;
//  - two rails inside against the back: through these the cabinet is screwed to the wall;
//  - doors of glued boards with two ledges inside; the mirror is glued on the front; concealed hinges; grip hole at the lower edge.
import { axes, distribution, fasten, panel } from '../blocks/basis.js';
import { dowelJoint } from '../blocks/dowel.js';
import { orderHouseFixings } from '../blocks/houseFixings.js';
import { finishParameter, number } from '../blocks/parameters.js';

const T = 21, D = 118, TB = 15, MIRROR = 4, KG_SHELF = 5;     // depth of the carcass = one board 21 × 118

export default {
  id: 'mirrorCabinet', name: 'Bathroom mirror cabinet', sv: 'Spegelskåp till badrum', category: 'Bathroom & sauna', outside: false,
  description: 'Shallow wall cabinet with mirror doors above the washbasin: solid pine carcass with dowels, adjustable shelves, concealed soft-close hinges.',
  parameters: [
    number('width', 'Width', 400, 1000, 600, { hint: 'no wider than the washbasin below it' }),
    number('height', 'Height', 450, 850, 700),
    { id: 'shelves', label: 'Shelves', group: 'Layout', type: 'number', min: 1, max: 4, step: 1, defaultValue: 2 },
    number('underside', 'Underside above the floor', 1050, 1500, 1200, { hint: 'the middle of the mirror at eye level, clear of the tap' }),
    finishParameter('lacquer'),
  ],
  groups: () => ['planed', 'structural'],
  fixMat: () => 'stainless_a2',
  build(p, b) {
    const W = p.width, H = p.height, A = axes(b), X = W / 2, n = W > 450 ? 2 : 1, yB = -TB, yF = yB - D;   // wall at y = 0
    const c = { p, b, A, W, H, X, xi: X - T, n, yB, yF };
    carcass(c);
    shelves(c);
    doors(c);
    finish(c);
  },
};

/** Sides, top and bottom with dowels; wall rails; back panel. */
function carcass(c) {
  const { b, A, H, X, xi, yB, yF } = c, ys = [yF + 20, (yF + yB) / 2, yB - 20];
  b.begin('Carcass', 'sides, top and bottom with 3 dowels and glue per corner; two wall rails against the back');
  for (const [name, z] of /** @type {[string, number][]} */ ([['Bottom', 0], ['Top', H - T]])) {
    A.block(name, '21x118', [-xi, yF, z], [xi, yB, z + T]);
    for (const s of [-1, 1]) dowelJoint(b, { at: ys.map((y) => [s * xi, y, z + T / 2]), dir: [s, 0, 0], L: 40, into: 14, seam: [[s * xi, yF + 3, z + T / 2], [s * xi, yB - 3, z + T / 2]], label: 'top/bottom–side' });
  }
  // the sides after top and bottom: each goes onto all its dowels at once
  for (const s of [-1, 1]) A.block('Side panel', '21x118', [s > 0 ? xi : -X, yF, 0], [s > 0 ? X : -xi, yB, H], { visible: 'front', remark: 'drill the holes for the shelf supports first' });
  for (const z of [T, H - T - 69]) A.block('Wall rail', '21x69', [-xi, yB - T, z], [xi, yB, z + 69], { remark: 'glued against the back; carries the cabinet on the wall' });
  b.end();
  b.begin('Back panel', 'upright boards 15 × 95, screwed on from behind');
  panel(A, { name: 'Back panel board', size: '15x95', s: [0, H], r: [-X, X], surface: yB, side: 1, direction: 'standing', distribution: 'equal', gap: 2, fastening: 'rear', label: 'back panel–carcass', filter: /Side panel|Wall rail|^Top|^Bottom/ });
  b.end();
  // wall screws through the rails: two per rail, two more when the cabinet is wide
  c.xw = X > 350 ? [-(xi - 60), 0, xi - 60] : [-(xi - 60), xi - 60];
  for (const z of [T + 34.5, H - T - 34.5]) for (const x of c.xw) A.hole([x, yB - T, z], [0, 1, 0], { d: 6, L: T + TB, label: 'wall: screw 6 × 80 in a stud, nogging or plug, with sealant in the hole' });
  orderHouseFixings(b);
}

/** Loose shelves on shelf supports. */
function shelves(c) {
  const { p, b, A, H, xi, yB } = c, h = H - 2 * T, m = p.shelves, hr = (h - m * TB) / (m + 1);
  c.hr = hr;
  if (hr < 90) b.message('warning', `Only ${Math.round(hr)} mm between the shelves: too low for most bottles. Choose fewer shelves.`);
  for (let i = 1; i <= m; i++) {
    const z = T + i * hr + (i - 1) * TB;
    // the wall rails: a shelf at that height stops in front of them
    const back = z < T + 69 || z + TB > H - T - 69 ? yB - T - 1 : yB - 1, rip = Math.min(95, back - (yB - 95));
    A.block('Shelf', '15x95', [-xi + 1, back - rip, z], [xi - 1, back, z + TB], { visible: 'upper', loose: 'loose on shelf supports', ...(rip < 95 ? { rip, ripCuts: 1 } : {}), remark: 'loose on 4 shelf supports' });
    for (const s of [-1, 1]) for (const y of [back - rip + 15, back - 15]) b.hardware({ id: 'shelfPin', pos: [s * xi, y, z - 3], n: [-s, 0, 0], as: [0, 1, 0], size: [16, 6, 6], label: 'shelf support Ø5' });
  }
  b.bending({ name: `Shelf (${KG_SHELF} kg of bottles)`, L: 2 * xi, t: TB, w: 90, P: 0.625 * KG_SHELF * 9.81, duration: 'long' });
}

/** Doors over the front of the carcass, with the mirror on the front. */
function doors(c) {
  const { b, A, H, X, xi, n, yF } = c, y1 = yF, y0 = y1 - T;
  c.door = [];
  for (let j = 0; j < n; j++) {
    const xa = n === 1 || j === 0 ? -X : 1.5, xb = n === 1 || j === 1 ? X : -1.5, left = j === 0;
    const id = b.begin(`Door (${Math.round(xb - xa)} × ${H})`, 'upright boards glued into one panel, two ledges inside, mirror glued on the front');
    const ka = xa === -X ? -xi + 4 : xa + 20, kb = xb === X ? xi - 4 : xb - 20;
    for (const z of [T + 45, H - T - 45 - 43]) A.block('Door ledge', '21x43', [ka, y1, z], [kb, y1 + T, z + 43], { remark: 'inside the cabinet; keeps the door flat. Slotted holes, no glue' });
    const q = distribution(xa, xb, 118, 0, 'equal').map((r) => ({ r, d: A.block('Door board', '21x118', [r.a0, y0, 0], [r.a1, y1, H], { visible: 'front', glued: true, rip: r.rip, ripCuts: r.rip ? 1 : 0 }) }));
    for (const { r, d } of q) fasten(b, { r0: r.a0, r1: r.a1, s0: 0, s1: H, rear: (s, x) => [x, y1 + 6, s], rOf: (v) => v[0], except: [d], filter: /Door ledge/,
      place: (s, x) => b.screw({ pos: [x, y1 + T, s], dir: [0, -1, 0], through: T, receive: T, insertion: 14, type: 'woodScrew', label: 'ledge–door (from inside)' }) });
    if (q.length > 1) b.glue(q.length - 1);
    const w = xb - xa - 20, h = H - 70;                      // free wood at the bottom for the grip hole
    b.hardware({ id: 'mirrorSheet', count: +((w * h) / 1e6).toFixed(2), pos: [(xa + xb) / 2, y0, 60 + h / 2], n: [0, -1, 0], as: [0, 0, 1], size: [h, w, MIRROR], colour: '#c6d7dc', label: `mirror ${Math.round(w)} × ${Math.round(h)}`, explanation: 'cut to size with polished edges and safety film; glue with mirror adhesive' });
    const xg = left ? xb - 45 : xa + 45;
    b.hole({ pos: [xg - 0, y0, 30], dir: [0, 1, 0], d: 25, L: T, label: 'hand hole Ø25 to open the door, edges rounded over' });
    b.end();
    // concealed hinge: arm on the side panel, cup in the door
    const xs = left ? -xi : xi;
    for (const z of [T + 115, H - T - 115]) b.hole({ pos: [left ? xa + 22.5 : xb - 22.5, y1, z], dir: [0, -1, 0], d: 35, L: 13, label: 'cup hole Ø35 × 13 (hinge)' });
    for (const z of [T + 115, H - T - 115]) b.hardware({ id: 'cupHinge', leafId: id, pos: [xs, yF + 37, z], n: [left ? 1 : -1, 0, 0], as: [0, 1, 0], hingeAxis: [0, 0, 1], pin: [left ? xa : xb, y1, 0], size: [50, 40, 12], label: 'hinge CLIP top BLUMOTION', explanation: `door ${j + 1}: mounting plate on the side panel, 37 mm from the front` });
    c.door.push({ w, h });
  }
}

/** Info, sizes and steps. */
function finish(c) {
  const { p, b, W, H, n, hr, yF, xw } = c, deep = D + TB + T + MIRROR, d = c.door[0];
  b.message('warning', 'Hang the cabinet on something that holds: screws into studs, noggings or solid wall, never in plasterboard or tiles alone. It weighs 30–40 kg when full.');
  b.message('info', 'Damp room: varnish all sides, also the end grain, the holes and behind the mirror. Every screw hole through the waterproof layer needs sealant. Hang the cabinet outside the shower zone.');
  b.message('info', 'Light or a socket in or near the cabinet: near a bath or shower there are zones with rules for what may be fitted, and a residual-current device is needed. This drawing has no electrical parts; let a registered electrician decide and do that work.');
  b.size('front', [-W / 2, 0, H], [W / 2, 0, H], 'h', 'upper', 0);
  b.size('front', [-W / 2, 0, 0], [-W / 2, 0, H], 'v', 'left', 0);
  b.size('side', [0, yF - T, H], [0, 0, H], 'h', 'upper', 0);
  b.infoLine('Outside dimension (W × D × H)', `${W} × ${deep} × ${H} mm`);
  b.infoLine('Height on the wall', `underside at ${p.underside} mm, middle of the mirror at ${Math.round(p.underside + 60 + d.h / 2)} mm above the floor`);
  b.infoLine('Mirror', `${n} × ${Math.round(d.w)} × ${Math.round(d.h)} mm, 4 mm with safety film`);
  b.infoLine('Shelves', `${p.shelves}, ${Math.round(hr)} mm apart, 95 mm deep; at most ${KG_SHELF} kg each`);
  b.infoLine('Wall screws', `${2 * xw.length}: through both wall rails`);
  b.step('Cut the boards to length (cut list). Drill the holes Ø5 for the shelf supports in both sides with a strip of hardboard as a template, and the dowel holes Ø8 (15 mm deep in the sides, 27 mm in the end grain).');
  b.step('Glue top and bottom with their dowels to one side, press the other side onto both, clamp and check the diagonals. Glue the wall rails against the back under the top and on the bottom.');
  b.step('Screw the back boards on from behind (2 mm gap).');
  b.step('Glue the door boards into panels and sand them flat. Screw the ledges on from inside through slotted holes. Drill the grip hole Ø25 and the hinge cups Ø35, 12 mm deep.');
  b.step('Varnish everything at least three times, all sides. Glue the mirrors on with mirror adhesive (ordinary glue eats the silver layer) and support them until it is dry.');
  b.step(`Find the studs or noggings, draw a level line at ${p.underside} mm and screw the empty cabinet to the wall through both rails, with sealant in the holes. Then hang and adjust the doors.`);
}
