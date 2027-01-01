// Wardrobe: the solid carcass of the cabinet family with bays for hanging clothes (rod under a hat shelf) and bays with shelves,
// behind tall ledged and braced doors.
import { buildSolid } from './cabinet.js';
import { cornerBlock, panel } from '../blocks/basis.js';
import { brace } from '../blocks/brace.js';
import { finishParameter, number, sizeChoice } from '../blocks/parameters.js';
import { handleParameter, pull } from '../blocks/pull.js';

const RECESS = 25;                                          // shelves behind the ledges and braces of the doors (21)
const HAT = 300;                                            // clear height above the hat shelf
const ROD = 33, ROD_DROP = 60;                              // rod; its middle under the batten under the shelf
const MAX_BAY = 700, MIN_BAY = 350;                         // rod and shelves carry up to 700; narrower doors make no sense
const CLOTHES = 0.35;                                       // N/mm: 35 kg of clothes per metre

export default {
  id: 'wardrobe', name: 'Wardrobe with doors', sv: 'Garderob med dörrar', category: 'Bedroom & kids\' room', outside: false,
  description: 'Free-standing solid wardrobe: bays for hanging clothes with a hat shelf, and bays with shelves, behind ledged doors with braces.',
  parameters: [
    number('width', 'Width', 600, 2400, 1200),
    number('height', 'Height', 1700, 2400, 2100, { hint: 'leave ± 100 mm below the ceiling to stand it up' }),
    number('depth', 'Depth', 560, 650, 600, { hint: 'a clothes hanger needs 500–550 inside' }),
    { id: 'columns', label: 'Columns', group: 'Layout', type: 'number', min: 1, max: 5, step: 1, defaultValue: 2 },
    { id: 'hangingBays', label: 'Bays for hanging clothes', group: 'Layout', type: 'number', min: 0, max: 5, step: 1, defaultValue: 1, hint: 'from the left; the other bays get shelves' },
    { id: 'shelves', label: 'Shelves per shelf bay', group: 'Layout', type: 'number', min: 1, max: 8, step: 1, defaultValue: 5 },
    sizeChoice('shelf', 'Shelves', '21x118', ['21x95', '21x118']),
    { id: 'glued', label: 'Glue shelves', group: 'Material', type: 'tick', defaultValue: false, hint: 'from: loose boards with 3 mm gap' },
    { id: 'underside', label: 'Bottom', group: 'Material', type: 'choice', defaultValue: 'plinth', options: [{ value: 'plinth', label: 'Plinth' }, { value: 'legs', label: 'Legs 45×45' }] },
    { id: 'legHeight', label: 'Leg length', group: 'Material', type: 'number', unit: 'mm', min: 60, max: 200, step: 10, defaultValue: 100, isVisible: (p) => p.underside === 'legs' },
    finishParameter('furnitureOil'),
    handleParameter(),
  ],
  groups: () => ['structural', 'planed', 'dowelRod'],
  fixMat: () => 'galvanised',
  build(p0, b) {
    const p = { ...p0 }, bay = (k) => (p.width - 90 - (k - 1) * 45) / k;
    while (bay(p.columns) > MAX_BAY) p.columns++;
    while (p.columns > 1 && bay(p.columns) < MIN_BAY) p.columns--;
    if (p.columns !== p0.columns) b.adjusted(`Columns ${p0.columns} → ${p.columns}: a wardrobe bay is between ${MIN_BAY} and ${MAX_BAY} mm wide, otherwise the clothes rod sags or the door is too narrow.`);
    const hanging = Math.min(p.hangingBays, p.columns);
    if (hanging < p.hangingBays && p0.hangingBays > p0.columns) b.adjusted(`Bays for hanging clothes limited to ${hanging}: there are no more columns.`);
    buildSolid({ ...p, upright: '45x70', rows: 1, doors: true, backWall: true, sidePanel: 'closed', connection: 'cleats' }, b, {
      recess: RECESS,
      levels: (c, j) => {
        if (j < hanging) return [c.zTop - HAT - c.tp];
        const free = c.zTop - c.zbot - c.tp, n = p.shelves, h = (free - n * c.tp) / (n + 1);
        return Array.from({ length: n }, (_, i) => c.zbot + c.tp + (i + 1) * h + i * c.tp);
      },
      contents: (c) => { for (let j = 0; j < hanging; j++) clothesRail(c, j); },
      fronts: braceDoors,
      finish: (c) => finishWardrobe(p, c, hanging),
    });
  },
};

/** Rod between two battens (screwed on from behind the battens), the whole hung in the bay; back rail halfway. */
function clothesRail(c, j) {
  const { b, A, k, pd, cw, xL, zTop, tp, zbot, yv, ya, yA } = c;
  const a = xL(j), e = a + cw, zs = zTop - HAT - tp - 43, y0 = yv + RECESS + 8, zr = zs - ROD_DROP, ym = (y0 + yA) / 2;
  b.begin('Clothes rail', 'round rod between two battens; screw the rod on first, then the battens in the wardrobe');
  A.block('Rod (round rod ø33)', `${ROD}x${ROD}`, [a + 21, ym - ROD / 2, zr - ROD / 2], [e - 21, ym + ROD / 2, zr + ROD / 2], { groups: ['dowelRod'] });
  for (const [x, s, onPost] of /** @type {[number, number, boolean][]} */ ([[a, -1, j === 0], [e - 21, 1, j === k - 1]])) {
    A.block('Rod batten', '21x95', [x, y0, zs - 95], [x + 21, yA, zs]);
    for (const dy of [-8, 8]) A.screw([s < 0 ? x : x + 21, ym + dy, zr], [-s, 0, 0], { through: 21, receive: 200, insertion: 39, type: 'woodScrew', label: 'rod batten–rod (from behind, + glue)' });
    for (const y of onPost ? [(y0 + yv + pd) / 2, (ya - pd + yA) / 2] : [y0 + 60, yA - 60]) for (const dz of [-25, 25])
      A.screw([s > 0 ? x : x + 21, y, zs - 47.5 + dz], [s, 0, 0], { through: 21, receive: 45, insertion: 25, type: 'woodScrew', label: onPost ? 'rod batten–upright' : 'rod batten–divider' });
  }
  b.glue(1);
  b.end();
  // the back boards need a rail halfway the tall bay
  const zm = (zbot + tp + zs) / 2;
  A.block('Back rail', '21x69', [a, ya - 21, zm - 34.5], [e, ya, zm + 34.5]);
  for (const [x, s, t] of /** @type {[number, number, number][]} */ ([[a, -1, 45], [e - 43, 1, 45]]))
    cornerBlock(A, { from: [x, ya - 42, zm - 34.5], to: [x + 43, ya - 21, zm + 34.5], size: '21x43', targets: [{ dir: [s, 0, 0], thickness: t, label: 'back rail–upright' }, { dir: [0, 1, 0], thickness: 21, label: 'block–back rail' }] });
}

/** Tall ledged doors: three ledges with a hinge each and a brace between each pair, rising from the hinge side. */
function braceDoors(c) {
  const { b, A, X, k, tD, tp, cw, zbot, zTop, xL, yv } = c;
  const zd0 = zbot, zd1 = zTop - 3;
  c.doorWidth = 0;
  for (let j = 0; j < k; j++) {
    const xa = (j === 0 ? -X : xL(j) - tD / 2) + 1.5, xb = (j === k - 1 ? X : xL(j) + cw + tD / 2) - 1.5, left = j % 2 === 0;
    const ka = xL(j) + 3, kb = xL(j) + cw - 3;
    const asm = b.begin(`Door ${Math.round(xb - xa)} × ${Math.round(zd1 - zd0)}`, 'vertical boards on three ledges with braces, screwed from inside');
    const lo = zbot + tp + 20, hi = zTop - 55 - 69, zs = [lo, (lo + hi) / 2, hi];
    for (const z of zs) A.block('Door ledge', '21x69', [ka, yv, z], [kb, yv + 21, z + 69], { remark: 'inside of the door, clear of the shelves' });
    const Ab = A.sub({ o: [0, yv, 0] });
    for (const i of [0, 1]) brace(Ab, { name: 'Door brace', size: '21x69', u0: left ? ka : kb, v0: zs[i] + 69, u1: left ? kb : ka, v1: zs[i + 1] });
    panel(A.sub({ o: [0, yv, 0], u: [1, 0, 0], v: [0, -1, 0] }), { name: 'Door board', size: '21x95', s: [zd0, zd1], r: [xa, xb], surface: 0, side: 1, direction: 'standing', distribution: 'equal', gap: 2, label: 'ledge–door board', filter: /Door (ledge|brace)/, extra: { remark: 'lightly chamfer the edges (V-groove)' }, visible: 'front' });
    pull(b, { pos: A.p(left ? xb - 45 : xa + 45, yv - 21, 1050), n: A.d(0, -1, 0), as: [0, 0, 1], long: true });
    b.end();
    for (const z of zs) b.hardware({ id: 'hinge75', leafId: asm, group: `door ${j + 1}`, pos: A.p(left ? xa + 20 : xb - 20, yv, z + 34.5), n: A.d(0, 1, 0), as: [0, 0, 1], size: [75, 35, 2], label: 'hinge 75', explanation: `door ${j + 1}: hinge ${left ? 'left' : 'right'}` });
    c.doorWidth = Math.max(c.doorWidth, xb - xa);
  }
  b.message('info', 'Ledged doors: the ledges keep the boards straight and sit inside the bay. A magnetic catch at the top keeps the door closed.');
}

/** Strength, tipping, wall anchors, sizes, info and steps. */
function finishWardrobe(p, c, hanging) {
  const { b, X, D, H, k, tb, tp, cw, bw, xT, yTa, yv, ov, xL, zbot, zTop, doorWidth } = c;
  if (hanging) b.bending({ name: 'Clothes rod (35 kg/m)', L: cw - 42, t: ROD, w: ROD, round: true, P: 0.625 * CLOTHES * (cw - 42), duration: 'long' });
  b.bending({ name: 'Shelf full of folded clothes (20 kg/m)', L: cw, t: tp, w: p.glued ? D : bw, n: 1, P: 0.625 * 0.2 * cw * ((p.glued ? D : bw) / (D - RECESS)), duration: 'long' });
  b.tilt({ name: 'all doors open and 10 kg on a handle', P: 98 + k * 10 * 9.81 * 0.5, armLoad: doorWidth, armWeight: D / 2, advice: 'Deeper wardrobe or narrower doors.' });
  b.message('warning', 'Fix the wardrobe to the wall with 2 angle brackets (tipping hazard, especially with children).');
  b.wallAnchor({ side: 1, explanation: 'anchor the cabinet to the wall' });

  const Do = yTa - (yv - ov - 21), up = Math.hypot(H, Do);
  b.size('front', [-xT, 0, H], [xT, 0, H], 'h', 'upper', 0);
  b.size('front', [xL(0), 0, zbot], [xL(0) + cw, 0, zbot], 'h', 'lower', 0);
  b.size('front', [-X - tb, 0, 0], [-X - tb, 0, H], 'v', 'left', 0);
  b.size('side', [0, yv - ov - 21, H], [0, yTa, H], 'h', 'upper', 0);
  if (hanging) b.size('side', [0, yv, zbot + tp], [0, yv, zTop - HAT - tp - 43 - ROD_DROP], 'v', 'left', 1);
  b.infoLine('Outside dimension (W × D × H)', `${Math.round(2 * xT)} × ${Math.round(Do)} × ${H} mm`);
  if (hanging) b.infoLine('Hanging space', `${hanging} × ${Math.round(cw - 42)} mm wide, ± ${hanging * Math.floor((cw - 42) / 45)} clothes hangers; ${Math.round(zTop - HAT - tp - 43 - ROD_DROP - zbot - tp)} mm below the rod`);
  b.infoLine('Standing it up', `needs ${Math.ceil(up / 10) * 10} mm of room height when you build it lying down; lower ceiling: build it upright`);

  b.step('Cut uprights, rails, battens and boards to length (cut-list). Rip to width where needed, sand everything before assembly (P120 → P180) and lightly round over visible edges.');
  if (p.glued) b.step('Glue the bottom, shelves and top each into a panel (rip the edges straight), let dry 24 hours and sand flat.');
  b.step('Carcass: set the bottom rails (front/back) with corner blocks between the corner uprights, and the cross rails under the bottom with corner blocks against the bottom rails.');
  b.step('Lay the bottom on the rails and screw it on from below.' + (k > 1 ? ' Set the partitions (glued boards) on the bottom; screw them on from below through cross rail and bottom and at the top with corner cleats under the top.' : ''));
  b.step(`Screw the support battens (+ glue) ${RECESS + 8} mm behind the front and lay the shelves on them; screw them on from below. The shelves stay ${RECESS} mm behind the front, so the ledges and braces of the doors fit in front of them.`);
  if (hanging) b.step('Clothes rail: screw the rod between its two battens (pre-drill the end grain, with glue), push it up against the battens of the hat shelf and screw the battens to upright and divider.');
  b.step('Back panel: fix vertical boards (3 mm gap) from behind onto the back rails and uprights; check first that the diagonals are equal. Then fix the sides from inside, and the top from below.');
  b.step('Doors: lay the boards face down with 2 mm spacers, screw on the three ledges and then the braces, which rise from the hinge side. Hang each door on three hinges.');
  if (p.underside === 'plinth') b.step('Fit the plinth between the uprights (front and sides, 10 mm back), with corner blocks on the inside.');
  b.step('Put the wardrobe in its place and screw the two angle brackets under the top to the wall.');
}
