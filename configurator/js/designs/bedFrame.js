// Beds: bed frame with slatted base, and a separate headboard (sänggavel). Bed frame: four corner posts with the rails
// 45×145 between them (ends dowelled, sides bolted with barrel nuts so the bed comes apart), middle beam on its own legs,
// slats 34×70 on slat rails, optional headboard of vertical boards under a capping board.
import { dowelJoint } from '../blocks/dowel.js';
import { equalBoards, ripSize } from '../blocks/distribute.js';
import { parseSize } from '../core/catalogue.js';
import { axes, cornerBlock } from '../blocks/basis.js';
import { finishParameter, number, sizeChoice } from '../blocks/parameters.js';

export const bedFrame = {
  id: 'bedFrame', name: 'Bed frame with slatted base', sv: 'Sängram med ribbotten', category: 'Bedroom & kids\' room', outside: false,
  description: 'Sturdy bed frame in structural timber for a 90–180 × 200 cm mattress, with four corner posts, slatted base and optional headboard; comes apart for a move.',
  parameters: [
    { id: 'mattressB', label: 'Mattress width', group: 'Dimensions', type: 'choice', defaultValue: '1600', options: ['900', '1200', '1400', '1600', '1800'].map((m) => ({ value: m, label: `${Number(m) / 10} cm` })) },
    { id: 'mattressL', label: 'Mattress length', group: 'Dimensions', type: 'choice', defaultValue: '2000', options: ['2000', '2100'].map((m) => ({ value: m, label: `${Number(m) / 10} cm` })) },
    { id: 'height', label: 'Height of top of slats', group: 'Dimensions', type: 'number', unit: 'mm', min: 200, max: 450, step: 10, defaultValue: 300, hint: 'with a 20 cm mattress: seat height ± 500' },
    { id: 'headboard', label: 'Headboard', group: 'Dimensions', type: 'tick', defaultValue: true },
    { id: 'headHeight', label: 'Headboard height', group: 'Dimensions', type: 'number', unit: 'mm', min: 700, max: 1300, step: 10, defaultValue: 1000, isVisible: (p) => p.headboard },
    { id: 'leg', label: 'Legs', group: 'Material', type: 'choice', defaultValue: '70x70', options: [{ value: '70x70', label: '70 × 70' }, { value: '95x95', label: '95 × 95' }] },
    finishParameter('furnitureOil'),
  ],
  groups: () => ['structural', 'planed', 'panel'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const leg = parseSize(p.leg).t, Xi = +p.mattressL / 2 + PLAY, Yi = +p.mattressB / 2 + PLAY, zs = p.height;
    const zTop = zs + 40, zBot = zTop - RAIL.w;            // the rails stand 40 mm above the slats and keep the mattress in place
    if (zBot < 60) { b.message('error', 'Bed too low for beams of 145 mm.'); b.abort(); return; }
    /** @type {any} */
    const k = { p, b, A: axes(b, {}), leg, Xi, Yi, zs, zTop, zBot, zr: zs - SLAT.t, zFoot: zTop + 15, middle: +p.mattressB >= 1200 };
    for (const e of [-1, 1]) endFrame(k, e);
    sideRails(k);
    if (k.middle) middleBeam(k);
    slats(k);
    strengthAndSizes(k);
    texts(k);
  },
};

const PLAY = 10;                                           // round the mattress
const RAIL = { size: '45x145', t: 45, w: 145 }, SLAT = { size: '34x70', t: 34, w: 70 }, BOARD = { size: '21x95', t: 21, w: 95 };

/** End frame: two corner posts with the end rail dowelled between them; at the head also the headboard. */
function endFrame(k, e) {
  const { p, b, A, leg, Xi, Yi, zBot, zTop, zFoot } = k, head = e < 0 && p.headboard, xm = e * (Xi + 22.5);
  const cap = leg > 80 ? { size: '21x118', t: 21, w: 118 } : { size: '21x95', t: 21, w: 95 }, H = head ? p.headHeight - cap.t : zFoot;
  b.begin(e < 0 ? 'Head end frame' : 'Foot end frame', `two posts with the end rail dowelled and glued between them${head ? ', and the headboard' : ''}`, { together: ['Head post', 'End rail', 'Headboard rail'] });
  for (const s of [-1, 1]) A.block(head ? 'Head post' : 'Corner post', p.leg, [e * Xi, s * Yi, 0], [e * (Xi + leg), s * (Yi + leg), H], { remark: head ? 'round over the long edges' : 'round over the long edges and the top' });
  A.block('End rail', RAIL.size, [e * Xi, -Yi, zBot], [e * (Xi + 45), Yi, zTop], { remark: 'round over the top edges' });
  for (const s of [-1, 1]) dowelJoint(b, { at: [zBot + 20, zBot + 72.5, zTop - 20].map((z) => [xm, s * Yi, z]), dir: [0, s, 0], d: 10, L: 80, into: 40, seam: [[xm, s * Yi, zBot + 5], [xm, s * Yi, zTop - 5]], label: 'end rail–post' });
  if (head) headboardPanel(k, cap, H);
  b.end();
}

/** Headboard: vertical boards on the side of the mattress, screwed from behind through two rails; a capping board over everything. */
function headboardPanel(k, cap, H) {
  const { b, A, leg, Xi, Yi, zTop } = k, x0 = -Xi - 4, x1 = x0 - BOARD.t, xr = x1 - 22.5;
  const zr = H - 70 > zTop + 15 + 70 + 60 ? [zTop + 15, H - 70] : [H - 70];       // low headboard: one rail
  for (const z of zr) {
    A.block('Headboard rail', '45x70', [x1 - 45, -Yi, z], [x1, Yi, z + 70]);
    for (const s of [-1, 1]) dowelJoint(b, { at: [z + 17, z + 53].map((h) => [xr, s * Yi, h]), dir: [0, s, 0], d: 10, L: 80, into: 40, seam: [[xr, s * Yi, z + 4], [xr, s * Yi, z + 66]], label: 'headboard rail–post' });
  }
  for (const [y0, y1] of equalBoards(-Yi, Yi, BOARD.w, 3)) {
    A.block('Headboard board', BOARD.size, [x1, y0, zTop + 3], [x0, y1, H], { visible: 'front', rip: ripSize(y1 - y0, BOARD.w), ripCuts: 1, remark: 'edges lightly chamfered' });
    for (const z of zr) for (const dz of [-8, 8]) A.screw([x1 - 45, (y0 + y1) / 2, z + 35 + dz], [1, 0, 0], { through: 45, receive: BOARD.t, insertion: 15, type: 'woodScrew', label: 'headboard rail–board (from behind)' });
  }
  const xc = -Xi - leg / 2, Yo = Yi + leg;
  A.block('Capping board', cap.size, [xc - cap.w / 2, -Yo - 12, H], [xc + cap.w / 2, Yo + 12, H + cap.t], { visible: 'upper', remark: 'round over all edges' });
  for (const s of [-1, 1]) dowelJoint(b, { at: [-15, 15].map((d) => [xc + d, s * (Yi + leg / 2), H]), dir: [0, 0, 1], d: 8, L: 40, into: 14, seam: [[xc - 25, s * (Yi + leg / 2), H], [xc + 25, s * (Yi + leg / 2), H]], label: 'capping board–post' });
  const n = Math.max(2, Math.round((2 * Yi) / 400));
  dowelJoint(b, { at: Array.from({ length: n }, (_, i) => [xr, -Yi + ((i + 0.5) * 2 * Yi) / n, H]), dir: [0, 0, 1], d: 8, L: 40, into: 14, seam: [[xr, -Yi + 5, H], [xr, Yi - 5, H]], label: 'capping board–headboard rail' });
}

/** Side rails between the posts: two bolts with barrel nuts per corner and no glue, so the bed comes apart. */
function sideRails(k) {
  const { b, A, leg, Xi, Yi, zBot, zTop, zr } = k;
  for (const s of [-1, 1]) {
    b.begin('Side rail', 'rail with the slat rail glued and screwed on the inside', { perKind: true });
    A.block('Side rail', RAIL.size, [-Xi, s * Yi, zBot], [Xi, s * (Yi + 45), zTop], { visible: 'front', remark: 'round over the top edges' });
    A.block('Slat rail', '45x45', [-Xi, s * (Yi - 45), zr - 45], [Xi, s * Yi, zr]);
    const n = Math.round((2 * Xi) / 300);
    for (let i = 0; i < n; i++) A.screw([-Xi + 50 + (i * (2 * Xi - 100)) / (n - 1), s * (Yi - 45), zr - 22.5], [0, s, 0], { through: 45, receive: 45, insertion: 32, type: 'structuralScrew5', label: 'slat rail–side rail (+ glue)' });
    b.glue(2);
    b.end();
    // between the heights of the dowels in the same post
    for (const e of [-1, 1]) for (const z of [zBot + 46, zTop - 46]) A.hole([e * (Xi + leg), s * (Yi + 22.5), z], [-e, 0, 0], { d: 9, L: leg + 55, label: 'furniture bolt M8 with barrel nut, flat head sunk flush' });
  }
  b.article(leg > 80 ? 'joinBolt8x140' : 'joinBolt8x120', 8, 'side rails to the posts; barrel nut in from the inside');
}

/** Middle beam under the slats on its own legs, between corner blocks on the end rails. */
function middleBeam(k) {
  const { p, A, leg, Xi, zBot, zr } = k, z0 = zr - RAIL.w;
  A.block('Centre beam', RAIL.size, [-Xi, -22.5, z0], [Xi, 22.5, zr]);
  for (const e of [-1, 1]) for (const s of [-1, 1]) cornerBlock(A, { from: [e * (Xi - 45), s * 22.5, zBot], to: [e * Xi, s * 67.5, zr], targets: [{ dir: [e, 0, 0], thickness: 45, label: 'block–end rail', dry: true }, { dir: [0, -s, 0], thickness: 45, label: 'block–centre beam' }] });
  for (const x of [-Xi / 2, Xi / 2]) {
    A.block('Centre leg', p.leg, [x - leg / 2, 22.5, 0], [x + leg / 2, 22.5 + leg, zr]);
    for (const d of [-25, 25]) A.screw([x + d / 2, -22.5, zr - RAIL.w / 2 + d], [0, 1, 0], { through: 45, receive: leg, type: 'structuralScrew6', label: 'centre beam–centre leg' });
  }
}

/** Slats across on the slat rails (and the middle beam), 50 to 70 mm between them. */
function slats(k) {
  const { A, Xi, Yi, zr, zs, middle } = k, n = Math.floor((2 * Xi + 70) / (SLAT.w + 70)), gap = (2 * Xi - n * SLAT.w) / (n + 1);
  for (let i = 0; i < n; i++) {
    const x = -Xi + gap + i * (SLAT.w + gap);
    A.block('Slat', SLAT.size, [x, -Yi, zr], [x + SLAT.w, Yi, zs], { remark: 'round over the top edges' });
    for (const y of [-Yi + 22.5, Yi - 22.5, ...(middle ? [0] : [])]) for (const d of [-16, 16]) A.screw([x + SLAT.w / 2 + d, y, zs], [0, 0, -1], { through: SLAT.t, receive: 45, type: 'woodScrew', label: 'slat–rail' });
  }
  Object.assign(k, { n, gap });
}

function strengthAndSizes(k) {
  const { p, b, leg, Xi, Yi, zs, zTop, zFoot, middle, n, gap } = k, Xo = Xi + leg, Yo = Yi + leg, hMain = p.headboard ? p.headHeight : zFoot;
  b.bending({ name: 'Slat (2 people, 200 kg distributed)', L: middle ? Yi : 2 * Yi, t: SLAT.t, w: SLAT.w, n: 1, P: (2000 / n) * 2, duration: 'medium' });
  b.bending({ name: 'Side beam (upright, person on the edge)', L: 2 * Xi, t: RAIL.w, w: RAIL.t, n: 1, P: 1000, duration: 'medium' });
  if (middle) b.bending({ name: 'Centre beam', L: Xi, t: RAIL.w, w: RAIL.t, n: 1, P: 2000 * 0.625, duration: 'medium' });
  b.size('front', [-Xo, 0, zTop], [Xo, 0, zTop], 'h', 'upper', 0);
  b.size('front', [-Xo, 0, 0], [-Xo, 0, hMain], 'v', 'left', 0);
  b.size('front', [Xo, 0, 0], [Xo, 0, zs], 'v', 'right', 0);
  b.size('side', [0, -Yo, zTop], [0, Yo, zTop], 'h', 'upper', 0);
  b.infoLine('Outside dimension (L × W)', `${Math.round(2 * Xo)} × ${Math.round(2 * Yo)} mm`);
  b.infoLine('Mattress', `${+p.mattressB / 10} × ${+p.mattressL / 10} cm, edge stands 40 mm above the slats`);
  b.infoLine('Slats', `${n} pieces 34 × 70, spacing ${Math.round(gap)} mm`);
}

function texts(k) {
  const { p, b, middle } = k;
  b.step('Cut posts, rails, boards and slats to length (cut list). Round over every edge you can touch and sand everything now: later you cannot reach the corners.');
  b.step('Drill the dowel holes Ø10 with a dowel jig: three in each end of the end rails, 42 mm deep, and the same in the posts.' + (p.headboard ? ' Each end of a headboard rail gets two.' : ''));
  b.step('Glue the two end frames, all rails between the posts in one go, and clamp them square until the glue is dry.');
  if (p.headboard) b.step('Lay the head end on a flat floor and screw the boards onto the headboard rails from behind with 3 mm between them. Then dowel and glue the capping board on top.');
  b.step('Glue and screw the slat rails to the inside of the side rails.');
  b.step('Clamp each side rail between the posts, drill the bolt holes Ø9 through the post into the end of the rail, and the holes for the barrel nuts from the inside. Sink the heads and tighten the bolts. Use no glue here: eight bolts out, and the bed goes through the door.');
  if (middle) b.step('Screw the centre legs to the centre beam and set the beam between the blocks on the end rails, without glue.');
  b.step('Measure the diagonals, lay the slats with equal spacing (spacer block) and screw them down.');
}

// ===================================================================== headboard
export const headboard = { // #72
  id: 'headboard', name: 'Headboard', sv: 'Sänggavel', category: 'Bedroom & kids\' room', outside: false,
  description: 'Free-standing headboard against the wall behind the bed: two uprights, vertical panels and a capping board.',
  parameters: [number('width', 'Bed width', 800, 2000, 1600, { hint: 'headboard becomes 100 mm wider' }), number('height', 'Height', 900, 1400, 1100), sizeChoice('panel', 'Panels', '21x95', ['21x95', '21x118']), finishParameter('furnitureOil')],
  groups: () => ['planed', 'structural'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const B = p.width + 100, H = p.height, X = B / 2, { w: wp } = parseSize(p.panel);
    for (const s of [1, -1]) b.block({ name: 'Upright', section: '45x70', min: [s > 0 ? X - 45 : -X, -70, 0], max: [s > 0 ? X : -X + 45, 0, H - 21] });
    const zr = [250, H - 21 - 70];
    for (const z of zr) {
      b.block({ name: 'Rail', section: '45x70', min: [-X + 45, -45, z], max: [X - 45, 0, z + 70] });
      for (const s of [1, -1]) dowelJoint(b, { at: [17, 53].map((dz) => [s * (X - 45), -22.5, z + dz]), dir: [s, 0, 0], d: 10, L: 80, into: 30, seam: [[s * (X - 45), -22.5, z + 4], [s * (X - 45), -22.5, z + 66]], label: 'rail–upright' });
    }
    for (const [x0, x1] of equalBoards(-X + 45, X - 45, wp, 3)) {
      b.block({ name: 'Panel', visible: 'front', section: p.panel, min: [x0, -45 - 21, 200], max: [x1, -45, H - 21], rip: ripSize(x1 - x0, wp), ripCuts: 1, remark: 'edges lightly chamfered' });
      for (const z of zr) b.screw({ pair: true, fromRear: true, pos: [(x0 + x1) / 2, -66, z + 35], dir: [0, 1, 0], through: 21, receive: 45, insertion: 25, type: 'woodScrew', label: 'panel–rail (countersink, fill)' });
    }
    b.block({ name: 'Capping board', visible: 'upper', section: '21x118', min: [-X - 15, -97, H - 21], max: [X + 15, 21, H], remark: 'round the front and corners' });
    { const n = Math.max(2, Math.ceil((2 * X - 90) / 400) + 1); for (let i = 0; i < n; i++) b.screw({ pair: true, fromRear: true, pos: [-X + 45 + 78 + (i * (2 * X - 246)) / (n - 1), -22.5, H], dir: [0, 0, -1], through: 21, receive: 70, insertion: 15, type: 'woodScrew', label: 'capping board–rail' }); }
    hangingCleats(b, X - 130, zr[1]);
    b.size('front', [-X - 15, 0, H], [X + 15, 0, H], 'h', 'upper', 0);
    b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
    b.infoLine('Outside dimension', `${B + 30} × 118 × ${H} mm`);
    b.step('Cut uprights, rails, panels and capping board. Lightly chamfer the edges of the panels (block plane or sanding block) for a V-groove.');
    b.step('Drill two dowel holes Ø10 in each end of the rails, 52 mm deep, and 32 mm deep in the uprights. Glue the rails between the uprights and clamp the frame square until the glue is dry.');
    b.step('Screw the panels onto the rails from behind (3 mm gap).');
    b.step('Rip two boards 21 × 95 lengthwise at 45°: the two sloping edges fit on each other. Glue and screw the rail cleat to the back of the top rail, with its sloping edge down and the point against the wall.');
    b.step('Screw the capping board on from below and finish the headboard. Screw the wall cleat level to the wall, lift the headboard over it and let it down: it stands on the floor and the cleats hold it against the wall. Nothing of the fixing is in sight.');
  },
};

/**
 * Two bevelled cleats in the 21 mm that the capping board sticks out at the back: one on the top rail (underside at z), one on the wall.
 * Nobody reaches a wall screw behind the panels, so the headboard is lifted over the wall cleat.
 */
function hangingCleats(b, a, z) {
  const t = 21, h = 65, zw = z + t - h;
  const cleat = (name, poly, n, translate, remark) => b.part({ name, section: '21x95', w: h, rip: h, ripCuts: 2, poly, n, as: [1, 0, 0], translate, remark });
  b.begin('Cleats', 'one on the top rail, one on the wall: the headboard is lifted over it');
  cleat('Rail cleat', [[-a, 0, z + t], [a, 0, z + t], [a, 0, z + h], [-a, 0, z + h]], [0, 1, 0], [[0, 0, -t], [0, 0, -t], [0, 0, 0], [0, 0, 0]], 'lower edge sawn at 45°, the point against the wall');
  const n = Math.max(2, Math.ceil((2 * a - 80) / 300) + 1);
  for (let i = 0; i < n; i++) b.screw({ pos: [-a + 40 + (i * (2 * a - 80)) / (n - 1), t, z + 42 + (i % 2 ? 7 : -7)], dir: [0, -1, 0], through: t, receive: 45, insertion: 29, type: 'woodScrew', label: 'rail cleat–top rail (from behind, + glue)' });
  b.glue(1);
  cleat('Wall cleat', [[-a, t, zw], [a, t, zw], [a, t, z], [-a, t, z]], [0, -1, 0], [[0, 0, 0], [0, 0, 0], [0, 0, t], [0, 0, t]], 'upper edge sawn at 45°, the point away from the wall');
  const m = Math.max(2, Math.ceil((2 * a - 160) / 600) + 1);
  for (let i = 0; i < m; i++) b.hole({ pos: [-a + 80 + (i * (2 * a - 160)) / (m - 1), 0, z - 22], dir: [0, 1, 0], d: 8, L: t, label: 'wall: screw 8 × 100 through the cleat' });
  b.article('wallScrew8', m, 'wall cleat of the headboard');
  b.end();
}

export const designs = [bedFrame, headboard];
