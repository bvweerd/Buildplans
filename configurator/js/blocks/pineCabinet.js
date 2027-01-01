// Block: floor-standing or hanging furniture of planed pine against a wall, with a clean outside: glued board panels, dowels
// between them, back boards screwed on from behind, glued board doors on concealed cup hinges, loose shelves on pins.
// Axes: x along the width (middle 0), y = 0 at the wall (−: to the front), z up. The carcass runs from yF (front) to yB,
// the back boards from yB to the wall; overlay doors lie in front of yF.
import { axes, distribution, fasten, panel } from './basis.js';
import { dowelJoint } from './dowel.js';
import { countHinges } from './kitchenCabinet.js';
import { parseSize } from '../core/catalogue.js';
import { orderHouseFixings } from './houseFixings.js';
import { screwType } from './parameters.js';
import { WALLS } from './wallHanging.js';
import { template } from '../language.js';
import { pull } from './pull.js';

export const T = 21, TB = 15;                                // boards of the carcass and doors; back boards
export const PLINTH = 69;                                    // underside of the bottom above the floor
const CHILD = 250;                                           // N: a child of 25 kg hanging on an open door

/** Sizes of the carcass: width W, height H, outside depth D including the back boards (without doors). */
export function pineFrame(b, W, H, D) {
  const X = W / 2;
  return { b, A: axes(b), W, H, D, X, xi: X - T, yF: -D, yB: -TB };
}

/** Panel of glued boards: `along` = the grain ('x' | 'y' | 'z'); the boards lie side by side over the other long axis. thick × board: their section. */
export function glued(b, { name, min, max, along, board = 118, thick = T, extra = {} }) {
  const thin = [0, 1, 2].find((i) => Math.abs(max[i] - min[i] - thick) < 0.01 || Math.abs(max[i] - min[i] - TB) < 0.01);
  const t = Math.round(max[thin] - min[thin]), len = 'xyz'.indexOf(along), across = [0, 1, 2].find((i) => i !== thin && i !== len);
  const list = distribution(min[across], max[across], t === TB ? 95 : board, 0, 'equal'), w = t === TB ? 95 : board;
  const parts = list.map((q) => {
    const lo = [...min], hi = [...max];
    lo[across] = q.a0; hi[across] = q.a1;
    return b.block({ name, section: `${t}x${w}`, rip: q.rip, ripCuts: q.rip ? 1 : 0, min: lo, max: hi, ...(list.length > 1 ? { glued: true } : {}), ...extra });
  });
  if (list.length > 1) b.glue(list.length - 1);
  return parts;
}

/** Horizontal panel between the sides with dowels into them: bottom, top or fixed shelf. */
export function fixedBoard(c, { name, z, x0 = -c.xi, x1 = c.xi, y0 = c.yF, y1 = c.yB, extra = {} }) {
  glued(c.b, { name, min: [x0, y0, z], max: [x1, y1, z + T], along: 'x', extra });
  const n = y1 - y0 > 250 ? 4 : 3, ys = Array.from({ length: n }, (_, i) => y0 + 25 + (i * (y1 - y0 - 50)) / (n - 1));
  for (const [x, s] of [[x0, -1], [x1, 1]]) dowelJoint(c.b, { at: ys.map((y) => [x, y, z + T / 2]), dir: [s, 0, 0], L: 40, into: 13, seam: [[x, y0 + 3, z + T / 2], [x, y1 - 3, z + T / 2]], label: `${name.toLowerCase()}–side` });
}

/** Front board under the bottom, set back: closes the plinth. */
export function plinthBoard(c) {
  const { b, xi, yF } = c;
  b.block({ name: 'Plinth', section: '21x69', min: [-xi, yF + 40, 0], max: [xi, yF + 40 + T, PLINTH], visible: 'front', remark: 'set back 40 mm' });
  for (const s of [-1, 1]) dowelJoint(b, { at: [18, 50].map((z) => [s * xi, yF + 40 + T / 2, z]), dir: [s, 0, 0], L: 40, into: 13, seam: [[s * xi, yF + 40 + T / 2, 4], [s * xi, yF + 40 + T / 2, PLINTH - 4]], label: 'plinth–side' });
  b.glueSeamLine([-xi + 30, yF + 40 + T / 2, PLINTH], [xi - 30, yF + 40 + T / 2, PLINTH]); b.glue(1);
}

/** Sides of the carcass, glued from upright boards; sides: one at a time, when dowelled boards go between them (the last side goes on at the end). */
export function sidePanels(c, z0 = 0, sides = [-1, 1]) {
  const { b, X, xi, H, yF, yB } = c;
  for (const s of sides) glued(b, { name: 'Side panel', min: [s > 0 ? xi : -X, yF, z0], max: [s > 0 ? X : -xi, yB, H], along: 'z', extra: { visible: 'front' } });
}

/** Upright back boards over sides, top and bottom, screwed on from behind (no screw in sight). Returns the boards. */
export function backBoards(c, z0 = PLINTH) {
  const { b, A, X, H, yB } = c;
  b.begin('Back panel', 'upright boards 15 × 95, screwed on from behind');
  const boards = panel(A, { name: 'Back panel board', size: '15x95', s: [z0, H], r: [-X, X], surface: yB, side: 1, direction: 'standing', distribution: 'equal', gap: 2, fastening: 'rear', label: 'back panel–carcass', filter: /Side panel|Partition|[Rr]ail|^Top|^Bottom|[Ss]helf/ });
  b.end();
  return boards;
}

/**
 * Screws the back boards into rails that are put in after the back is on (from behind, like the rest of the back).
 * boards: as made by panel(); deep: thickness of the rails.
 */
export function screwIntoRails(c, boards, deep = T) {
  const { b, yB, H } = c, insertion = Math.max(9, Math.min(30, deep - 5));
  for (const d of boards) {
    const xs = [...d.lower, ...d.upper].map((v) => v[0]);
    fasten(b, { r0: Math.min(...xs), r1: Math.max(...xs), s0: 0, s1: H, rear: (s, x) => [x, yB - 6, s], rOf: (v) => v[0], except: boards, filter: /Hook rail/,
      place: (s, x) => b.screw({ pos: [x, yB + TB, s], dir: [0, -1, 0], through: TB, receive: deep, insertion, type: screwType(TB + insertion, false), label: 'back panel–carcass (from behind)' }) });
  }
}

/** Loose shelf on four pins between x0 and x1. */
export function pinShelf(c, { x0, x1, z, y0, y1 = c.yB - 1, name = 'Shelf' }) {
  const { b } = c;
  for (const q of glued(b, { name, min: [x0 + 1, y0, z], max: [x1 - 1, y1, z + T], along: 'x', extra: { visible: 'upper', remark: 'loose on 4 shelf supports' } })) q.loose = 'loose on shelf pins';
  for (const [x, s] of [[x0, 1], [x1, -1]]) for (const y of [y0 + 30, y1 - 30]) b.hardware({ id: 'shelfPin', pos: [x, y, z - 3], n: [s, 0, 0], as: [0, 1, 0], size: [16, 6, 6], label: 'shelf support Ø5' });
}

const HINGE_ROOM = 24;                                       // half the height of a cup hinge with its plate, and some play

/** Underside of a ledge 43 high, moved towards the middle of the door when a cup hinge (middle at one of zs) would sit on it. */
function clearOfHinge(z, zs, middle) {
  const q = zs.find((v) => z < v + HINGE_ROOM && z + 43 > v - HINGE_ROOM);
  return q === undefined ? z : z + 21.5 > middle ? q - HINGE_ROOM - 43 : q + HINGE_ROOM;
}

/**
 * Door of upright boards glued into one panel, kept flat by ledges inside, on concealed cup hinges, with a bar handle.
 * side: hinge side; zLedges: undersides of the ledges; xIn: the ledges stay between these; extra(): more on the door;
 * group: name of the door, needed when more than one door hinges on the same side; size: its boards; zHinges: heights of the
 * hinges (the ledges then stay beside them: xIn) and xPlate: face the mounting plates sit on, when the door hangs on something else than the side; handle: as in pull().
 * plateOn: what that face belongs to.
 * flat: hinges on the outside of the side panel instead, with the knuckle at the joint: the door opens 180°, beside the cabinet.
 */
export function pineDoor(c, { xa, xb, za, zb, side, zLedges, xIn, zHandle, extra = null, group = undefined, size = '21x118', zHinges = null, xPlate = null, handle = {}, flat = false, plateOn = 'side panel' }) {
  const { b, A, yF } = c, left = side === 'left', { t, w } = parseSize(size), y0 = yF - t;
  const id = b.begin(`Door ${Math.round(xb - xa)} × ${Math.round(zb - za)}`, 'upright boards glued into one panel, ledges inside, ' + (flat ? 'hinges on the outside' : 'concealed hinges'));
  // a low door: the hinges further apart, less pull on the top one
  const h = zb - za, n = zHinges?.length ?? Math.max(2, countHinges(h)), end = h < 600 ? 70 : 90;
  const hinges = zHinges ?? Array.from({ length: n }, (_, i) => za + end + (i * (h - 2 * end)) / (n - 1));
  for (const z of (zHinges || flat ? zLedges : zLedges.map((q) => clearOfHinge(q, hinges, (za + zb) / 2)))) A.block('Door ledge', '21x43', [xIn[0], yF, z], [xIn[1], yF + T, z + 43], { remark: 'inside the cabinet; keeps the door flat. Slotted holes, no glue' });
  const list = distribution(xa, xb, w, 0, 'equal').map((r) => ({ r, d: A.block('Door board', size, [r.a0, y0, za], [r.a1, yF, zb], { visible: 'front', glued: true, rip: r.rip, ripCuts: r.rip ? 1 : 0 }) }));
  for (const { r, d } of list) fasten(b, { r0: r.a0, r1: r.a1, s0: za, s1: zb, rear: (s, x) => [x, yF + 6, s], rOf: (v) => v[0], except: [d], filter: /Door ledge/,
    place: (s, x) => b.screw({ pos: [x, yF + T, s], dir: [0, -1, 0], through: T, receive: T, insertion: 14, type: 'woodScrew', label: 'ledge–door (from inside)' }) });
  if (list.length > 1) b.glue(list.length - 1);
  pull(b, { pos: [left ? xb - 40 : xa + 40, y0, zHandle], n: [0, -1, 0], as: [0, 0, 1], ...handle });
  extra?.();
  b.end();
  const X = left ? -c.X : c.X, zs = [za + 90, zb - 90];
  if (flat) {
    for (const z of zs) b.hardware({ id: 'hinge75', leafId: id, group: group ?? `${side} door`, pos: [X, yF, z], n: [left ? -1 : 1, 0, 0], as: [0, 0, 1], pin: [X, yF, z], hingeAxis: [0, 0, 1], size: [75, 35, 2], label: 'hinge 75', explanation: 'outside on the side panel and the edge of the door, knuckle at the joint: the door opens 180°' });
    return { id, n: 2 };
  }
  // cup hinges: cup Ø35 in the door, mounting plate on the side panel
  const xs = xPlate ?? (left ? -c.xi : c.xi);
  for (const z of hinges) {
    b.hole({ pos: [left ? xa + 22.5 : xb - 22.5, yF, z], dir: [0, -1, 0], d: 35, L: 13, label: 'cup hole Ø35 × 13 (hinge)' });
    b.hardware({ id: 'cupHinge', leafId: id, ...(group ? { group } : {}), pos: [xs, yF + 37, z], n: [left ? 1 : -1, 0, 0], as: [0, 1, 0], hingeAxis: [0, 0, 1], pin: [left ? xa : xb, yF, 0], size: [50, 40, 12], label: 'hinge CLIP top BLUMOTION', explanation: `door ${side}: mounting plate on the ${plateOn}, 37 mm from the front` });
  }
  return { id, n };
}

/** Rail at the top against the back, dowelled between the sides, or under the top (hung): through it the cabinet is screwed to the wall. */
export function wallRail(c, { x0 = -c.xi, x1 = c.xi, z, name = 'Wall rail', hung = false }) {
  const { b, yB } = c;
  b.block({ name, section: '21x69', min: [x0, yB - T, z], max: [x1, yB, z + 69], remark: 'glued against the back; carries the wall screws' });
  if (hung) {
    const n = Math.max(2, Math.ceil((x1 - x0) / 150)), y = yB - T / 2;
    dowelJoint(b, { at: Array.from({ length: n }, (_, i) => [x0 + 25 + (i * (x1 - x0 - 50)) / (n - 1), y, z + 69]), dir: [0, 0, 1], L: 40, into: 13, seam: [[x0 + 5, y, z + 69], [x1 - 5, y, z + 69]], label: 'wall rail–top' });
    return;
  }
  for (const [x, s] of [[x0, -1], [x1, 1]]) dowelJoint(b, { at: [18, 50].map((dz) => [x, yB - T / 2, z + dz]), dir: [s, 0, 0], L: 40, into: 13, seam: [[x, yB - T / 2, z + 4], [x, yB - T / 2, z + 65]], label: 'wall rail–side' });
}

/**
 * Screws the cabinet to the wall through the wall rail and checks what a child hanging on an open door does: the tipping
 * line is the front of the sides, the load hangs `arm` mm in front of it. The wall screws have to take what the own weight
 * (of the empty cabinet) does not.
 */
export function anchorToWall(c, { wall, z, xs, kg, arm, what = 'a child of 25 kg hanging on an open door' }) {
  const { b, D, yB } = c, w = WALLS[wall];
  for (const x of xs) b.hole({ pos: [x, yB - T, z], dir: [0, 1, 0], d: 6, L: T + TB, label: wall === 'studs' ? 'wall: screw 6 × 90 in a stud' : 'wall: screw 6 × 80 in a plug' });
  orderHouseFixings(b);
  const G = kg * 9.81, over = 1.5 * CHILD * arm - G * (D / 2), pull = Math.max(0, over) / (z * xs.length);
  b.infoLine('Tipping', template(over > 0 ? '{what}: free-standing it would tip; each of the {n} wall screws then takes {pull} N (it holds {max} N)' : '{what}: the empty cabinet stays put; the {n} wall screws are extra ({pull} N, they hold {max} N)', { what, n: xs.length, pull: Math.round(pull), max: w.pull }));
  if (pull > w.pull) b.message('error', template('Wall fixing: {what} pulls {pull} N on each wall screw, more than the {max} N it holds. Choose a narrower door or a deeper cabinet.', { what, pull: Math.round(pull), max: w.pull }), 'stability.tipping');
  b.message('info', wall === 'studs' ? 'Always screw it to the wall before you put anything in it: find the studs and move the two holes to them, or first fix a 45 × 95 across two studs. Plasterboard alone holds nothing.' : 'Always screw it to the wall before you put anything in it. Test one plug first: crumbling plaster or hollow blocks need a longer plug or an injection anchor.');
}
