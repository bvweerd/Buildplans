// Wardrobe: the solid carcass of the cabinet family with bays for hanging clothes (rod under a hat shelf) and bays with shelves,
// behind tall doors of glued boards on concealed hinges.
import { backRail, buildSolid, DOOR_STEP, solidDoors, solidSteps } from './cabinet.js';
import { finishParameter, number, sizeChoice } from '../blocks/parameters.js';
import { handleParameter } from '../blocks/pull.js';

const RECESS = 25;                                          // shelves behind the ledges of the doors (21)
const HAT = 300;                                            // clear height above the hat shelf
const ROD = 33, ROD_DROP = 60;                              // rod; its middle under the batten under the shelf
const MAX_BAY = 700, MIN_BAY = 350;                         // rod and shelves carry up to 700; narrower doors make no sense
const CLOTHES = 0.35;                                       // N/mm: 35 kg of clothes per metre

export default {
  id: 'wardrobe', name: 'Wardrobe with doors', sv: 'Garderob med dörrar', category: 'Bedroom & kids\' room', outside: false,
  description: 'Free-standing solid wardrobe: bays for hanging clothes with a hat shelf, and bays with shelves, behind solid board doors on concealed hinges.',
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
      fronts: (c) => { c.longPulls = true; c.pairs = false; solidDoors(c); },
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
    for (const y of onPost ? [(y0 + yv + pd) / 2, (ya - pd + yA) / 2] : [y0 + 69 + s * 9, yA - 69 - s * 9]) for (const dz of [-25, 25])
      A.screw([s > 0 ? x : x + 21, y, zs - 47.5 + dz], [s, 0, 0], { through: 21, receive: 45, insertion: 25, type: 'woodScrew', label: onPost ? 'rod batten–upright' : 'rod batten–divider' });
  }
  b.glue(1);
  b.end();
  // the back boards need a rail halfway the tall bay
  backRail(c, j, (zbot + tp + zs) / 2);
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
  solidSteps(c, { between: () => {
    b.step(`The shelves and their battens stay ${RECESS} mm behind the front, so the ledges of the doors fit in front of them.`);
    if (hanging) b.step('Clothes rail: screw the rod between its two battens (pre-drill the end grain, with glue), push it up against the battens of the hat shelf and screw the battens to upright and divider.');
  } });
  b.step(DOOR_STEP);
  if (p.underside === 'plinth') b.step('Fit the plinth between the uprights (front and sides, 10 mm back), with corner blocks on the inside.');
  b.step('Put the wardrobe in its place and screw the two angle brackets under the top to the wall.');
}
