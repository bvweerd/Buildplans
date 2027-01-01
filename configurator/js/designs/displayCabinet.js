// Display cabinet: a floor-standing cabinet of solid pine (block pineCabinet.js) with glass doors. Each door is a dowelled frame
// with a rebate at the rear; the toughened glass lies in it and is held by beads screwed on from inside, so a pane can be
// replaced. The top lies over the sides and sticks out all round.
import { distribution } from '../blocks/basis.js';
import { dowelJoint } from '../blocks/dowel.js';
import { countHinges } from '../blocks/kitchenCabinet.js';
import { anchorToWall, backBoards, fixedBoard, glued, pineFrame, pinShelf, PLINTH, plinthBoard, sidePanels, T, TB, wallRail } from '../blocks/pineCabinet.js';
import { finishParameter, number } from '../blocks/parameters.js';
import { ownWeight, wallParameter } from '../blocks/wallHanging.js';

const GAP = 3, STILE = 69, BAR = 43, OV = 15;              // between two doors; frame and glazing bars; top beyond sides and doors
const GLASS = 4, REBATE = 8, LAP = 20, KG_SHELF = 15;      // LAP: width of the bead on the frame

export default {
  id: 'displayCabinet', name: 'Display cabinet with glass doors', sv: 'Vitrinskåp med glasdörrar', category: 'Living room', outside: false,
  description: 'Tall cabinet of solid pine for glasses, crockery and collections, behind framed doors with toughened safety glass.',
  parameters: [
    number('width', 'Width', 400, 1000, 800, { hint: 'above 550 mm: two doors' }),
    number('height', 'Height', 1000, 2100, 1800),
    number('depth', 'Depth', 250, 450, 350),
    { id: 'shelves', label: 'Shelves', group: 'Layout', type: 'number', min: 1, max: 6, step: 1, defaultValue: 5 },
    { id: 'panes', label: 'Panes above each other in a door', group: 'Layout', type: 'number', min: 1, max: 4, step: 1, defaultValue: 3 },
    wallParameter,
    finishParameter('lacquer'),
  ],
  groups: () => ['planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const c = { ...pineFrame(b, p.width, p.height - T, p.depth), p, two: p.width > 550 };      // H: top of the sides
    carcass(c);
    backBoards(c);
    shelves(c);
    const kg = ownWeight(b);
    doors(c);
    finish(c, kg);
  },
};

function carcass(c) {
  const { b, H, X, xi, yF, yB } = c;
  b.begin('Carcass', 'glued side panels; bottom, wall rail and plinth between them with dowels, top dowelled over them');
  // what goes between the sides first, then the sides onto it, the top last: that is how it can be glued
  fixedBoard(c, { name: 'Bottom', z: PLINTH, extra: { visible: 'upper' } });
  plinthBoard(c);
  c.zRail = H - 69;
  wallRail(c, { z: c.zRail });
  sidePanels(c);
  glued(b, { name: 'Top', min: [-X - OV, yF - T - OV, H], max: [X + OV, 0, H + T], along: 'x', extra: { visible: 'upper', remark: 'round over the front and the ends' } });
  const ys = [0, 1, 2, 3].map((i) => yF + 25 + (i * (yB - yF - 50)) / 3);
  for (const s of [-1, 1]) dowelJoint(b, { at: ys.map((y) => [s * (xi + T / 2), y, H]), dir: [0, 0, 1], L: 40, into: 13, seam: [[s * (xi + T / 2), yF + 3, H], [s * (xi + T / 2), yB - 3, H]], label: 'side–top' });
  b.glueSeamLine([-xi + 20, yB - T / 2, H], [xi - 20, yB - T / 2, H]); b.glue(1);
  b.end();
}

/** Loose shelves on pins, clear of the glazing beads. */
function shelves(c) {
  const { p, b, H, xi, yF, yB } = c, z0 = PLINTH + T, n = p.shelves, clear = (H - z0 - n * T) / (n + 1);
  c.clear = clear;
  c.deep = yB - 1 - (yF + 25);
  for (let i = 0; i < n; i++) {
    const z = Math.round(z0 + (i + 1) * clear + i * T);
    pinShelf(c, { x0: -xi, x1: xi, z, y0: yF + 25, y1: z + T > c.zRail ? yB - T - 1 : yB - 1 });
  }
  b.bending({ name: `Shelf (${KG_SHELF} kg of crockery)`, L: 2 * xi, t: T, w: c.deep, P: 0.625 * KG_SHELF * 9.81, duration: 'long' });
}

function doors(c) {
  const { X, two } = c;
  c.panes = [];
  for (const [xa, xb, side] of /** @type {[number, number, string][]} */ (two ? [[-X, -GAP / 2, 'left'], [GAP / 2, X, 'right']] : [[-X, X, 'left']])) glassDoor(c, { xa, xb, left: side === 'left' });
}

/** Dowelled frame, glazing bars, panes with their beads, hinges and knob. */
function glassDoor(c, { xa, xb, left }) {
  const { p, b, A, H, yF } = c, za = PLINTH + 2, zb = H - 2, y0 = yF - T, ym = yF - T / 2, x0 = xa + STILE, x1 = xb - STILE;
  const id = b.begin(`Glass door ${Math.round(xb - xa)} × ${Math.round(zb - za)}`, 'frame with dowelled corners; panes in a rebate, held by beads from inside');
  const front = { visible: 'front', remark: 'mill a rebate 8 × 5 mm at the rear for the glass, chisel the corners square' };
  const bays = distribution(za + STILE, zb - STILE, (zb - za - 2 * STILE - (p.panes - 1) * BAR) / p.panes, BAR, 'equal');
  const rails = [[za, STILE], ...bays.slice(1).map((q) => [q.a0 - BAR, BAR]), [zb - STILE, STILE]];
  for (const [z, h] of rails) {
    A.block(h === STILE ? 'Door rail' : 'Glazing bar', `21x${h}`, [x0, y0, z], [x1, yF, z + h], front);
    for (const [x, s] of [[x0, -1], [x1, 1]]) dowelJoint(b, { at: (h === STILE ? [20, 49] : [11, 32]).map((d) => [x, ym, z + d]), dir: [s, 0, 0], L: 50, seam: [[x, ym, z + 3], [x, ym, z + h - 3]], label: 'door rail–stile' });
  }
  for (const x of [xa, xb - STILE]) A.block('Door stile', '21x69', [x, y0, za], [x + STILE, yF, zb], front);      // after all rails: these fit between them
  for (const { a0, a1 } of bays) pane(c, { x0, x1, z0: a0, z1: a1 });
  b.hardware({ id: 'woodKnob', pos: [left ? xb - STILE / 2 : xa + STILE / 2, y0, Math.min(1050, zb - 300)], n: [0, -1, 0], as: [0, 0, 1], size: [40, 40, 30], colour: '#c9a877', label: 'knob Ø40' });
  b.end();
  // concealed hinges: cup in the stile, mounting plate on the side panel, clear of the beads
  const h = zb - za, n = Math.max(2, countHinges(h));
  for (let i = 0; i < n; i++) {
    const z = za + 90 + (i * (h - 180)) / (n - 1);
    b.hole({ pos: [left ? xa + 22.5 : xb - 22.5, yF, z], dir: [0, -1, 0], d: 35, L: 13, label: 'cup hole Ø35 × 13 (hinge)' });
    b.hardware({ id: 'cupHinge', leafId: id, group: left ? 'left door' : 'right door', pos: [left ? -c.xi : c.xi, yF + 37, z], n: [left ? 1 : -1, 0, 0], as: [0, 1, 0], hingeAxis: [0, 0, 1], pin: [left ? xa : xb, yF, 0], size: [50, 40, 12], label: 'hinge CLIP top BLUMOTION', explanation: 'concealed soft-close hinge for a door that lies on the side' });
  }
  c.hinges = n;
}

/** Glass in the rebate with four beads over its edge. x0…z1: the opening in the frame. */
function pane(c, { x0, x1, z0, z1 }) {
  const { b, A, yF } = c, e = REBATE - 1, w = 27 - LAP;
  b.cladding({ name: 'Glass pane', poly: [[x0 - e, yF - 1, z0 - e], [x1 + e, yF - 1, z0 - e], [x1 + e, yF - 1, z1 + e], [x0 - e, yF - 1, z1 + e]], n: [0, -1, 0], as: [0, 0, 1], t: GLASS, colour: '#cfe3e8', seeThrough: 0.25, kg: ((x1 - x0 + 2 * e) * (z1 - z0 + 2 * e) * GLASS * 2.5) / 1e6 });
  const bead = (from, to, pts) => {
    A.block('Glazing bead', '15x27', from, to, { remark: 'round over the edge on the glass; no glue, so a pane can be replaced' });
    for (const [x, z] of pts) A.screw([x, yF + TB, z], [0, -1, 0], { through: TB, receive: T, insertion: 14, type: 'woodScrew', label: 'glazing bead–door frame (from inside)' });
  };
  const spread = (a, o) => { const n = Math.max(2, Math.ceil((o - a - 108) / 250) + 1); return Array.from({ length: n }, (_, i) => a + 54 + (i * (o - a - 108)) / (n - 1)); };   // past the dowels of the door rails
  for (const [z, s] of [[z0, -1], [z1, 1]]) bead([x0 - LAP, yF, s < 0 ? z - LAP : z - w], [x1 + LAP, yF + TB, s < 0 ? z + w : z + LAP], spread(x0 - LAP, x1 + LAP).map((x) => [x, z + s * 14]));
  for (const [x, s] of [[x0, -1], [x1, 1]]) bead([s < 0 ? x - LAP : x - w, yF, z0 + w], [s < 0 ? x + w : x + LAP, yF + TB, z1 - w], spread(z0 + w, z1 - w).map((z) => [x + s * 14, z]));
  c.panes.push([Math.round(x1 - x0 + 2 * e), Math.round(z1 - z0 + 2 * e)]);
  b.article('singleGlazing', +(((x1 - x0 + 2 * e) * (z1 - z0 + 2 * e)) / 1e6).toFixed(3), 'toughened (stamp EN 12150 in the corner), cut to size and with ground edges');
}

function finish(c, kg) {
  const { p, b, W, D, yF, xi, two, panes } = c, z0 = PLINTH + T;
  b.article('glazingTape', Math.ceil(panes.reduce((t, [w, h]) => t + 2 * (w + h), 0) / 1000), 'in the rebate under the glass');
  anchorToWall(c, { wall: p.wall, z: c.zRail + 34.5, xs: [-(xi - 70), xi - 70], kg, arm: two ? W / 2 : W });
  b.size('front', [-W / 2 - OV, 0, p.height], [W / 2 + OV, 0, p.height], 'h', 'upper', 0);
  b.size('front', [-W / 2, 0, 0], [-W / 2, 0, p.height], 'v', 'left', 0);
  b.size('side', [0, yF - T - OV, p.height], [0, 0, p.height], 'h', 'upper', 0);
  b.size('side', [0, yF, 0], [0, 0, 0], 'h', 'lower', 0);
  b.infoLine('Outside dimension (W × D × H)', `${W + 2 * OV} × ${D + T + OV} × ${p.height} mm`);
  b.infoLine('Glass', `${panes.length} panes of ${panes[0][0]} × ${panes[0][1]} mm, ${GLASS} mm toughened`);
  b.infoLine('Shelves', `${p.shelves} loose, ${Math.round(c.clear)} mm apart, ${Math.round(c.deep)} mm deep; at most ${KG_SHELF} kg each`);
  b.message('info', 'Use toughened safety glass only: it breaks into small blunt crumbs, ordinary window glass into knives. It cannot be cut afterwards, so order it after the door frames are made, 2 mm smaller than the rebate in both directions.');
  if (c.clear < 180) b.message('info', `Only ${Math.round(c.clear)} mm between the shelves: enough for cups and low glasses, not for wine glasses.`);
  b.step('Glue the side panels, bottom, top and shelves from boards; let them dry overnight, sand flat and cut to size.');
  b.step('Drill the rows of Ø5 holes for the shelf supports in the sides with a strip of hardboard as a template, then the dowel holes.');
  b.step('Glue the plinth under the bottom. Set bottom, plinth and wall rail on one side, the other side onto them and the top over both; clamp and check the diagonals. Screw the back boards on from behind (2 mm gap).');
  b.step('Door frames: drill the dowel holes, set all rails and glazing bars in one stile, put the other stile on and check the diagonals on a flat floor. When dry, mill the rebate 8 × 5 mm round every opening at the rear, chisel the corners square and drill the cup holes Ø35, 13 mm deep.');
  b.step('Measure the rebates and order the glass 2 mm smaller. Finish doors, beads and cabinet before the glass goes in.');
  b.step('Lay the panes in the rebate on thin foam tape and screw the beads over the edges from inside. Drill first, and keep the screws on the side of the frame: one that touches the glass breaks it.');
  b.step(`Fit ${c.hinges} hinges per door and the knobs. Stand the cabinet in place, screw it to the wall through the wall rail, lay the shelves on their supports and hang the doors.`);
}
