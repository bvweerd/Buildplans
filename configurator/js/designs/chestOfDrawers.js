// Chest of drawers: the solid carcass of the cabinet family (cabinet.js) with drawers on ball-bearing runners (blocks/drawer.js).
import { buildSolid } from './cabinet.js';
import { drawer, runnerLength, FRONT_MIN } from '../blocks/drawer.js';
import { finishParameter, number, sizeChoice } from '../blocks/parameters.js';
import { handleParameter } from '../blocks/pull.js';

const SEAM = 3;                                             // gap between fronts
const FULL_KG = 10;                                         // clothes in one drawer

/**
 * Fills every bay of a solid carcass with `n` drawers: bearers for the runners against posts and dividers, then the drawers.
 * graduated: every drawer up to 20 % (of the top one) higher than the one above it, as far as the top one stays high enough.
 */
export function drawersInBays(c, { n, graduated, frontSize }) {
  const { b, A, k, X, tD, cw, tp, pd, zbot, zTop, xL, yv, ya, yA } = c;
  const za = zbot, H = zTop - SEAM - za - (n - 1) * SEAM;
  const heights = (step) => { const w = Array.from({ length: n }, (_, i) => 1 + step * (n - 1 - i)), s = w.reduce((x, y) => x + y, 0); return w.map((x) => (H * x) / s); };   // from below
  const step = graduated ? [0.2, 0.15, 0.1, 0.05].find((q) => heights(q)[n - 1] >= FRONT_MIN) ?? 0 : 0, hs = heights(step);
  const NL = runnerLength(yA - yv - 2), out = [];
  for (let j = 0; j < k; j++) {
    const a = xL(j), e = a + cw;
    const x0 = (j === 0 ? -X : a - tD / 2) + SEAM / 2, x1 = (j === k - 1 ? X : e + tD / 2) - SEAM / 2;
    let z = za;
    for (const h of hs) {
      const d = drawer(A, { u0: a + 21, u1: e - 21, y0: yv, NL, front: { x0, x1, z0: z, z1: z + h }, low: zbot + tp + 6, high: k > 1 ? zTop - 50 : zTop - 5, frontSize });
      out.push({ ...d, h });
      z += h + SEAM;
      b.begin('Runner bearer', 'pine 21 × 69 from front to back, carries one runner');
      for (const [xb, s, onPost] of /** @type {[number, number, boolean][]} */ ([[a, -1, j === 0], [e - 21, 1, j === k - 1]])) {
        A.block('Runner bearer', '21x69', [xb, yv + 2, d.zRunner - 34.5], [xb + 21, yA, d.zRunner + 34.5], { remark: 'draw the centre line of the runner on it' });
        for (const y of onPost ? [yv + pd / 2, (ya - pd + yA) / 2] : [yv + 50, (yv + yA) / 2, yA - 50]) for (const dz of [-18, 18])
          A.screw([s > 0 ? xb : xb + 21, y, d.zRunner + dz], [s, 0, 0], { through: 21, receive: 45, insertion: 25, type: 'woodScrew', label: onPost ? 'runner bearer–upright (+ glue)' : 'runner bearer–divider (+ glue)' });
        b.glue(1);
      }
      b.end();
    }
  }
  return { list: out, NL, heights: hs };
}

/** Number of drawers above each other that fits (with a message when it is less than asked). */
export function drawersThatFit(b, asked, zbot, zTop) {
  const max = Math.max(1, Math.floor((zTop - zbot) / (FRONT_MIN + SEAM)));
  if (asked > max) b.adjusted(`Drawers above each other limited to ${max}: a front needs at least ${FRONT_MIN} mm for the runner behind it.`);
  return Math.min(asked, max);
}

/** Lower edge of the fronts and underside of the top, as solidLayout (cabinet.js) makes them. */
const frontEdges = (p, tp) => ({ zbot: (p.underside === 'legs' ? Math.max(60, p.legHeight) : p.underside === 'plinth' ? 70 : 0) + 69, zTop: p.height - tp });

/** Chest of drawers on the solid carcass; `finish(c, drawers)` closes it (sizes, info, steps); origin: its middle on the floor. */
export function buildDrawerCabinet(p, b, finish, origin = [0, 0, 0]) {
  const { zbot, zTop } = frontEdges(p, 21);
  const n = drawersThatFit(b, p.drawers, zbot, zTop);
  let made;
  buildSolid({ ...p, shelf: '21x118', upright: '45x45', rows: 1, doors: true, backWall: true, sidePanel: 'closed', glued: true, connection: 'cleats' }, b, {
    contents: (c) => { made = drawersInBays(c, { n, graduated: p.graduated, frontSize: p.frontSize }); },
    origin,
    fronts: () => {},
    finish: (c) => finish(c, made),
  });
}

/** Widest bay: above it the drawer bottom and the front sag. */
const MAX_BAY = 900, MIN_BAY = 300;

export default {
  id: 'chestOfDrawers', name: 'Chest of drawers', sv: 'Byrå', category: 'Bedroom & kids\' room', outside: false,
  description: 'Solid pine chest of drawers with full-extension runners: drawers of planed pine with a glued front, on legs or a plinth.',
  parameters: [
    number('width', 'Width', 400, 1800, 1000),
    number('height', 'Height', 500, 1300, 850),
    number('depth', 'Depth', 380, 600, 460),
    { id: 'columns', label: 'Columns', group: 'Layout', type: 'number', min: 1, max: 4, step: 1, defaultValue: 2 },
    { id: 'drawers', label: 'Drawers above each other', group: 'Layout', type: 'number', min: 2, max: 7, step: 1, defaultValue: 4 },
    { id: 'graduated', label: 'Drawers deeper towards the bottom', group: 'Layout', type: 'tick', defaultValue: true, hint: 'small things at the top, jumpers at the bottom' },
    sizeChoice('frontSize', 'Boards of the fronts', '21x118', ['21x95', '21x118']),
    { id: 'underside', label: 'Bottom', group: 'Material', type: 'choice', defaultValue: 'legs', options: [{ value: 'plinth', label: 'Plinth' }, { value: 'legs', label: 'Legs 45×45' }] },
    { id: 'legHeight', label: 'Leg length', group: 'Material', type: 'number', unit: 'mm', min: 60, max: 200, step: 10, defaultValue: 100, isVisible: (p) => p.underside === 'legs' },
    finishParameter('furnitureOil'),
    handleParameter(),
  ],
  groups: () => ['structural', 'planed'],
  fixMat: () => 'galvanised',
  build(p0, b) {
    const p = { ...p0 }, bay = (k) => (p.width - 90 - (k - 1) * 45) / k;
    while (bay(p.columns) > MAX_BAY) p.columns++;
    while (p.columns > 1 && bay(p.columns) < MIN_BAY) p.columns--;
    if (p.columns !== p0.columns) b.adjusted(`Columns ${p0.columns} → ${p.columns}: a drawer bay is between ${MIN_BAY} and ${MAX_BAY} mm wide.`);
    buildDrawerCabinet(p, b, (c, d) => finishChest(p, c, d));
  },
};

/** Strength, tipping, wall anchors, sizes, info and steps. */
function finishChest(p, c, d) {
  const { b, X, D, H, k, cw, tb, xT, yTa, yv, ov, zbot, zTop } = c, n = d.heights.length;
  const big = d.list.reduce((x, y) => (y.inside > x.inside ? y : x));
  b.bending({ name: `Drawer bottom (${FULL_KG} kg of clothes)`, L: Math.min(big.inside, big.deep), t: 9, w: Math.max(big.inside, big.deep), P: 0.625 * FULL_KG * 9.81, E: 6000, fmd: 12, duration: 'long' });
  // one full drawer open: its weight half the runner length in front of the front posts
  b.tilt({ name: 'one full drawer pulled out', P: (FULL_KG + 5) * 9.81, armLoad: d.NL / 2 + 21, armWeight: D / 2, advice: 'Deeper cabinet, or fewer and lower drawers.' });
  // a child of 25 kg on the edge of an open drawer, the other drawers of that column open too: the anchors hold it
  const pull = (25 * 9.81 * (d.NL + 21) + n * FULL_KG * 9.81 * (d.NL / 2)) / (H - 90) / 2;
  b.wallAnchor({ side: 1, explanation: 'anchor the cabinet to the wall' });
  b.message('warning', 'Always fix a chest of drawers to the wall: with several drawers open, or a child climbing on a drawer, it tips over. Open one full drawer at a time until it is fixed.');
  b.infoLine('Wall anchors', `2 brackets, each for a pull of ± ${Math.ceil(pull / 50) * 50} N (child of 25 kg on an open drawer); choose plugs for your wall`);

  const Bo = 2 * xT;
  b.size('front', [-xT, 0, H], [xT, 0, H], 'h', 'upper', 0);
  b.size('front', [-X - tb, 0, 0], [-X - tb, 0, H], 'v', 'left', 0);
  let z = zbot;
  for (const h of d.heights) { b.size('front', [-X, 0, z], [-X, 0, z + h], 'v', 'left', 1); z += h + SEAM; }
  b.size('side', [0, yv - ov - 21, H], [0, yTa, H], 'h', 'upper', 0);
  b.infoLine('Outside dimension (W × D × H)', `${Math.round(Bo)} × ${Math.round(yTa - (yv - ov - 21))} × ${H} mm`);
  b.infoLine('Drawers', `${k * n}: inside ${Math.round(big.inside)} × ${Math.round(big.deep)} mm, runners ${d.NL} mm`);
  b.infoLine('Fronts', `${d.heights.map((h) => Math.round(h)).reverse().join(' / ')} mm (from the top)`);

  b.step('Cut uprights, rails, bearers and boards to length (cut-list). Glue top, bottom, partition and drawer fronts from boards: rip the edges straight, clamp, let dry 24 hours and sand flat.');
  b.step('Carcass: set the bottom rails (front/back) with corner blocks between the corner uprights, and the cross rails under the bottom with corner blocks against the bottom rails.');
  b.step('Lay the bottom on the rails and screw it on from below.' + (k > 1 ? ' Set the partitions (glued boards) on the bottom; screw them on from below through cross rail and bottom and at the top with corner cleats under the top.' : ''));
  b.step('Glue and screw the runner bearers level and square to the front, 2 mm behind the front of the uprights: use one spacer board per height, so left and right are the same.');
  b.step('Back panel: fix vertical boards (3 mm gap) from behind onto the back rails and uprights; check first that the diagonals are equal. Then fix the sides from inside, and the top from below.');
  b.step(`Drawer boxes: mill the groove 9 × 7 for the bottom, 12 mm above the lower edge. Glue and screw the sides onto inner front and back, with the bottom in the groove. Each box is ${2 * 13} mm narrower than the space between the bearers (${Math.round(cw - 42)} mm): measure your own cabinet before you cut.`);
  b.step(`Screw the runners (${d.NL} mm) onto bearers and drawer sides and hang the drawers. Put the fronts in place with ${SEAM} mm spacers (double-sided tape), and screw them on from inside the drawer.`);
  b.step('Put the chest in its place, push the back against the wall and screw the two angle brackets under the top to the wall.');
}
