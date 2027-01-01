// Low cabinet that hides one or two bought litter trays. The cat goes in through an arched hole, walks over a loose grate that
// takes the litter off its paws, and through a second arch, further back, to the tray. Every compartment has its own door for cleaning.
// Carcass of glued pine (blocks/pineCabinet.js) with a top that overhangs the doors, screwed to the wall.
import { anchorToWall, backBoards, fixedBoard, glued, pineDoor, pineFrame, PLINTH, plinthBoard, sidePanels, T, TB, wallRail } from '../../blocks/pineCabinet.js';
import { dowelJoint } from '../../blocks/dowel.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { boxShape } from '../../blocks/roundShape.js';
import { ownWeight, wallParameter } from '../../blocks/wallHanging.js';
import { handleParameter } from '../../blocks/pull.js';

const RISE = 60, STEP = 60, SILL = 100;                    // an arch is this much higher than wide; threshold outside and at the tray
const OVER = 12, LATH = 15, LH = 27;                       // overhang of the top; laths of the grate on edge
/** Bought trays without a hood: length × depth × height. */
const TRAYS = { m: [510, 385, 130], l: [580, 390, 150], xl: [660, 480, 170] };

export default {
  id: 'litterBoxCabinet', name: 'Cat litter box cabinet', sv: 'Skåp för kattlåda', category: 'Animals', outside: false,
  description: 'Low cabinet of solid pine that hides the litter tray: an arched cat door, an entry with a grate that catches the litter, doors for cleaning and a washable lining.',
  parameters: [
    { id: 'trays', label: 'Litter trays', group: 'Layout', type: 'choice', defaultValue: 'one', options: [{ value: 'one', label: 'One tray' }, { value: 'two', label: 'Two trays, entry in the middle' }] },
    { id: 'tray', label: 'Size of the tray', group: 'Dimensions', type: 'choice', defaultValue: 'l', options: Object.entries(TRAYS).map(([value, m]) => ({ value, label: `${m[0] / 10} × ${m[1] / 10} cm (${{ m: 'small cats', l: 'most cats', xl: 'large cats' }[value]})` })) },
    { id: 'entrance', label: 'Entrance', group: 'Layout', type: 'choice', defaultValue: 'right', isVisible: (p) => p.trays === 'one', options: [{ value: 'left', label: 'In the left side' }, { value: 'right', label: 'In the right side' }, { value: 'front', label: 'In the front' }] },
    number('opening', 'Width of the cat door', 160, 240, 200, { hint: '180 for a small cat, 220–240 for a Maine Coon or Norwegian forest cat' }),
    number('entry', 'Width of the entry', 260, 400, 300, { hint: 'the longer the walk over the grate, the less litter in the room' }),
    number('height', 'Height', 550, 850, 600, { hint: '450–500 as a bench is too low for a cat that digs standing up' }),
    { id: 'lining', label: 'Washable lining (PVC wall sheet)', group: 'Options', type: 'tick', defaultValue: true },
    wallParameter,
    finishParameter('lacquer'),
    handleParameter(),
  ],
  groups: () => ['planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const k = layout(b, p);
    carcass(k);
    backBoards(k);
    top(k);
    grate(k);
    linings(k);
    const kg = ownWeight(b), door = doors(k);
    finish(k, kg, door);
  },
};

function layout(b, p) {
  const tray = TRAYS[p.tray] ?? TRAYS.l, two = p.trays === 'two', WT = tray[0] + 40, front = two || p.entrance === 'front';
  const kinds = two ? ['tray', 'entry', 'tray'] : p.entrance === 'right' ? ['tray', 'entry'] : ['entry', 'tray'];
  const widths = kinds.map((s) => (s === 'tray' ? WT : p.entry)), W = widths.reduce((s, w) => s + w, 0) + (kinds.length + 1) * T;
  const c = pineFrame(b, W, p.height - T, tray[1] + 60 + TB);
  let x = -c.xi;
  const bays = kinds.map((kind, i) => { const q = { kind, x0: x, x1: x + widths[i] }; x += widths[i] + T; return q; });
  return { ...c, p, tray, front, bays, walls: bays.slice(1).map((q) => q.x0 - T / 2), z0: PLINTH + T, top: p.height };
}

/** Arched opening, as wide as `opening` and 60 mm higher: two circles above each other. dir: through the panel. */
function arch({ b, p }, at, z, dir, label) {
  const r = p.opening / 2;
  b.hole({ pos: at(z + r), dir, d: p.opening, L: T, to: at(z + r + RISE), label: `${label} ${p.opening} × ${p.opening + RISE} (jigsaw; round both edges to R8 and sand them smooth)` });
}

function carcass(k) {
  const { b, p, H, X, xi, yF, yB, bays, walls, z0, front } = k, r = p.opening / 2, back = yB - 60 - r;
  b.begin('Carcass', 'glued side panels, bottom, partitions and wall rails with dowels, and a plinth');
  // partitions with their rails first, then the bottom, and the sides last: so every dowel goes in from one side
  for (const x of walls) {
    glued(b, { name: 'Partition', min: [x - T / 2, yF, z0], max: [x + T / 2, yB, H], along: 'z', extra: { visible: 'front' } });
    const ys = [0.12, 0.5, 0.88].map((f) => yF + f * (yB - yF));
    dowelJoint(b, { at: ys.map((y) => [x, y, z0]), dir: [0, 0, -1], L: 40, into: 13, seam: [[x, yF + 5, z0], [x, yB - 5, z0]], label: 'partition–bottom' });
    // the inner arch sits at the back, so nobody looks straight through and the cat turns on the grate
    arch(k, (/** @type {number} */ z) => [x - T / 2, back, z], z0 + SILL, [1, 0, 0], 'inner arch');
  }
  for (const q of bays) wallRail(k, { x0: q.x0, x1: q.x1, z: H - 69 });
  fixedBoard(k, { name: 'Bottom', z: PLINTH, extra: { visible: 'upper' } });
  plinthBoard(k);
  sidePanels(k);
  if (!front) {
    const s = bays[0].kind === 'entry' ? -1 : 1;
    arch(k, (/** @type {number} */ z) => [s * X, yF + 60 + r, z], z0 + STEP, [-s, 0, 0], 'cat door');
  }
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) b.hole({ pos: [s * X, (yF + yB) / 2 + (i - 2) * 55, H - 50], dir: [-s, 0, 0], d: 25, L: T, label: 'ventilation hole Ø25' });
  b.end();
  b.bending({ name: 'Bottom (tray with 15 kg of litter)', L: bays.find((q) => q.kind === 'tray').x1 - bays.find((q) => q.kind === 'tray').x0, t: T, w: yB - yF, P: 100, duration: 'long' });
}

/** Glued top over sides and partitions, on dowels; it overhangs the doors. */
function top(k) {
  const { b, X, H, yF, yB, walls, top: z, bays } = k;
  b.begin('Top', 'boards glued into one panel, on dowels in the sides and partitions');
  glued(b, { name: 'Top board', min: [-X - OVER, yF - T - OVER, H], max: [X + OVER, 0, z], along: 'x', extra: { visible: 'upper', remark: 'round over the edges' } });
  b.end();
  for (const x of [-X + T / 2, ...walls, X - T / 2]) dowelJoint(b, { at: [0.12, 0.5, 0.88].map((f) => [x, yF + f * (yB - yF), H]), dir: [0, 0, 1], L: 40, into: 13, seam: [[x, yF + 5, H], [x, yB - 5, H]], label: 'side/partition–top' });
  b.bending({ name: 'Top (someone sits on it, 100 kg)', L: Math.max(...bays.map((q) => q.x1 - q.x0)), t: T, w: yB - yF, P: 1000 });
}

/** Loose grate over the whole entry: laths from front to back, across the way the cat walks, on two flat cleats. */
function grate(k) {
  const { b, A, yF, yB, z0, bays } = k, q = bays.find((s) => s.kind === 'entry'), x0 = q.x0 + 3, x1 = q.x1 - 3, y0 = yF + T + 4, y1 = yB - 4;
  const n = Math.round((x1 - x0 + LATH) / (2 * LATH)), step = (x1 - x0 - LATH) / (n - 1);
  b.begin('Grate', 'laths on edge on two cleats; it lies loose in the entry and lifts out for cleaning');
  const cleats = [y0 + 30, y1 - 30 - 43];
  for (const y of cleats) A.block('Grate cleat', '21x43', [x0, y, z0], [x1, y + 43, z0 + T], { remark: 'flat' });
  for (let i = 0; i < n; i++) {
    const x = x0 + i * step;
    A.block('Grate lath', '15x27', [x, y0, z0 + T], [x + LATH, y1, z0 + T + LH], { remark: 'round the upper edges for the paws' });
    for (const y of cleats) A.screw([x + LATH / 2, y + 21.5, z0], [0, 0, 1], { through: T, receive: LH, insertion: 19, type: 'woodScrew', label: 'grate cleat–lath (from below, pre-drill)' });
  }
  b.end();
  k.gap = step - LATH;
}

/** Bought tray and the PVC on the bottom and 150 mm up the walls. */
function linings({ b, p, bays, yF, yB, z0, tray }) {
  let m2 = 0;
  for (const q of bays) {
    if (p.lining) boxShape(b, 'PVC lining', [q.x0 + 1, yF + T + 1, z0], [q.x1 - 1, yB - 1, z0 + 0.8], '#f4f5f5');
    m2 += ((q.x1 - q.x0) * (yB - yF) + 2 * 150 * (q.x1 - q.x0 + yB - yF)) / 1e6;
    if (q.kind !== 'tray') continue;
    const mid = (q.x0 + q.x1) / 2, y1 = yB - 20;
    boxShape(b, 'Litter tray (not included)', [mid - tray[0] / 2, y1 - tray[1], z0 + 1], [mid + tray[0] / 2, y1, z0 + tray[2]], '#8d99a1');
  }
  if (!p.lining) return;
  b.article('pvcLining', Math.ceil(m2 * 1.1 * 10) / 10, 'on the bottom and 150 mm up the walls, glued with sealant');
  b.article('sealant', 1, 'corners and edges of the lining: use sanitary silicone');
}

/** A door for every compartment; wider than 660 mm becomes a pair. With the entrance in the front, the arch is in the door. */
function doors(k) {
  const { b, X, H, yF, p, bays, z0, front } = k, za = PLINTH + 2, zb = H - 3, list = [];
  for (const [i, q] of bays.entries()) {
    const xa = i ? q.x0 - T / 2 + 1.5 : -X, xb = i < bays.length - 1 ? q.x1 + T / 2 - 1.5 : X, mid = (xa + xb) / 2;
    const at = (/** @type {number} */ a, /** @type {number} */ c, /** @type {string} */ side) => list.push({ q, xa: a, xb: c, side, xIn: [Math.max(q.x0 + 4, a + 20), Math.min(q.x1 - 4, c - 20)] });
    if (xb - xa > 660) { at(xa, mid - 1.5, 'left'); at(mid + 1.5, xb, 'right'); } else at(xa, xb, i === bays.length - 1 ? 'right' : 'left');
  }
  for (const { q, xa, xb, side, xIn } of list) {
    const hole = front && q.kind === 'entry', c = { ...k, xi: side === 'left' ? -q.x0 : q.x1 };
    pineDoor(c, { xa, xb, za, zb, side, xIn, group: `door at ${Math.round(xa)}`, zLedges: [za + 24, zb - 50], zHandle: hole ? zb - 95 : zb - 130,
      extra: hole ? () => arch(k, (/** @type {number} */ z) => [(xa + xb) / 2, yF - T, z], z0 + STEP, [0, 1, 0], 'cat door') : null });
  }
  return Math.max(...list.map((d) => d.xb - d.xa));
}

function finish(k, kg, door) {
  const { b, p, W, H, D, X, yF, z0, bays, tray, top: z, gap } = k, deep = D + T + OVER, entry = bays.find((q) => q.kind === 'entry');
  anchorToWall(k, { wall: p.wall, z: H - 34.5, xs: bays.length > 2 || bays[0].kind === 'tray' ? [bays[0], bays[bays.length - 1]].map((q) => (q.x0 + q.x1) / 2) : bays.map((q) => (q.x0 + q.x1) / 2), kg, arm: door });
  b.infoLine('Outside dimension (W × D × H)', `${Math.round(W + 2 * OVER)} × ${Math.round(deep)} × ${z} mm`);
  b.infoLine('Cat door', `${p.opening} × ${p.opening + RISE} mm, ${z0 + STEP} mm above the floor`);
  b.infoLine('Room for a tray', `${tray[0] + 40} × ${tray[1] + 60} mm, ${Math.round(H - z0)} mm high; the drawing shows a tray of ${tray.join(' × ')} mm`);
  b.infoLine('Entry with the grate', `${Math.round(entry.x1 - entry.x0)} mm long, gaps of ${Math.round(gap)} mm`);
  b.message('info', 'Vets advise one tray per cat plus one extra, in different places. Two trays beside each other count as one place for cats that do not get along.');
  b.message('info', 'Use a tray without a hood: the cabinet is the hood. Let the cat get used to it: leave the doors open for the first week and keep the old tray until it uses the new one.');
  b.message('info', 'Air goes in through the cat door and out through the holes at the top, so leave 20 mm free beside the cabinet. Scoop every day: a closed cabinet hides the sight, not the smell.');
  b.message('info', 'For kittens and old cats the step may be too high: put a small step in front, or saw the opening 40 mm lower and accept more litter in the room.');
  b.size('front', [-X - OVER, 0, z], [X + OVER, 0, z], 'h', 'upper', 0);
  b.size('front', [-X, 0, 0], [-X, 0, z], 'v', 'left', 0);
  b.size('front', [entry.x0, 0, z0], [entry.x1, 0, z0], 'h', 'lower', 0);
  b.size('side', [0, yF - T - OVER, z], [0, 0, z], 'h', 'upper', 0);
  b.size('side', [0, 0, 0], [0, 0, z0 + STEP], 'v', 'right', 0);
  b.step('Glue the sides, bottom, partition, top and doors from boards; let them dry overnight, sand flat and cut to size.');
  b.step('Draw the arches with a compass: two half circles with a straight piece between. Drill a starting hole, saw them out with a jigsaw and round both edges, so no fur or paw catches.');
  b.step('Drill the ventilation holes and the dowel holes. Glue the wall rails to the partition and the partition on the bottom, the plinth under it and the sides on last; clamp and check the diagonals.');
  b.step('Screw the back boards on from behind and glue the top on with dowels.');
  b.step('Varnish everything three times, also the edges of the arches: urine must not reach bare wood.');
  if (p.lining) b.step('Cut the lining, glue it on the bottom and up the walls, and seal all corners with sanitary silicone.');
  b.step('Screw the grate together and lay it in the entry. Shake it out and vacuum under it once a week.');
  b.step('Screw the ledges inside the doors, drill the cup holes Ø35 and hang the doors. Screw the cabinet to the wall and put the tray in.');
}
