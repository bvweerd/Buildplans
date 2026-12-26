// Dresser with changing top: a chest of drawers (chestOfDrawers.js) with a raised frame for a changing pad on the top. The frame is screwed on
// from below, from inside the top drawers: later it comes off and a plain chest of drawers is left.
import { buildDrawerCabinet } from './chestOfDrawers.js';
import { cornerBlock } from '../blocks/basis.js';
import { finishParameter, number, sizeChoice } from '../blocks/parameters.js';

const T = 21, EDGE = 118, LIP = 69;                          // edge on both sides and at the back; lower one at the front
const CHILD = 15;                                            // kg: up to about 12 months

export default {
  id: 'changingDresser', name: 'Dresser with changing top', sv: 'Byrå med skötbord', category: 'Bedroom & kids\' room', outside: false,
  description: 'Wide chest of drawers with a raised frame for a changing pad on top. The frame is screwed on from inside the drawers and comes off when the nappies are over.',
  parameters: [
    number('width', 'Width', 960, 1500, 1000),
    number('height', 'Height of the top', 800, 950, 880, { hint: 'elbow height minus the pad: 850–900 for most people' }),
    number('depth', 'Depth', 480, 600, 520),
    number('padWidth', 'Length of the changing pad', 700, 850, 750, { hint: 'inside the frame; pads are sold as 70, 74 and 80 cm' }),
    { id: 'drawers', label: 'Drawers above each other', group: 'Layout', type: 'number', min: 2, max: 5, step: 1, defaultValue: 4 },
    { id: 'graduated', label: 'Drawers deeper towards the bottom', group: 'Layout', type: 'tick', defaultValue: true, hint: 'small things at the top, jumpers at the bottom' },
    { id: 'frame', label: 'Changing frame on the top', group: 'Layout', type: 'tick', defaultValue: true, hint: 'untick to see the chest without it' },
    sizeChoice('frontSize', 'Boards of the fronts', '21x118', ['21x95', '21x118']),
    { id: 'underside', label: 'Bottom', group: 'Material', type: 'choice', defaultValue: 'legs', options: [{ value: 'plinth', label: 'Plinth' }, { value: 'legs', label: 'Legs 45×45' }] },
    { id: 'legHeight', label: 'Leg length', group: 'Material', type: 'number', unit: 'mm', min: 60, max: 200, step: 10, defaultValue: 100, isVisible: (p) => p.underside === 'legs' },
    finishParameter('furnitureOil'),
  ],
  groups: () => ['structural', 'planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    // two columns: the divider stands under the middle of the frame, the screws of the frame on both sides of it
    buildDrawerCabinet({ ...p, columns: 2 }, b, (c, d) => {
      b.wallAnchor({ side: 1, explanation: 'anchor the dresser to the wall' });
      const f = p.frame ? changingFrame(p, c) : null;
      finish(p, c, d, f);
    });
  },
};

/** Frame on the top: sides, back and a lower front lip with corner blocks; screwed on from below through the top. */
function changingFrame(p, c) {
  const { b, A, X, H, yv, ya, yTa, ov } = c;
  // the screws through the top have to stay inside the bay: clear of the uprights and their support battens
  const room = 2 * (X - 45 - 21 - 14), wide = Math.min(p.padWidth, Math.floor((room - T) / 10) * 10), xi = wide / 2;
  if (wide < p.padWidth) b.adjusted(`Changing pad ${p.padWidth} → ${wide} mm long: the frame has to stay beside the uprights. Choose a wider dresser.`);
  const y0 = yv - T - ov + 5, y1 = yTa - 5;
  b.begin('Changing frame', 'sides, back and lower front lip with corner blocks; removable, screwed on from below through the top');
  for (const s of [-1, 1]) {
    A.block('Changing frame side', '21x118', [s > 0 ? xi : -xi - T, y0, H], [s > 0 ? xi + T : -xi, y1, H + EDGE], { visible: 'upper', chamfer: { direction: [0, -1, 1], size: 45 }, remark: 'round over all edges well' });
    for (const y of [yv + 90, (yv + ya) / 2 + 20, ya - 90]) A.screw([s * (xi + T / 2), y, H - T], [0, 0, 1], { through: T, receive: EDGE, insertion: 39, type: 'structuralScrew5', label: 'top–changing frame (from below, no glue: removable)' });
  }
  A.block('Changing frame back', '21x118', [-xi, y1 - T, H], [xi, y1, H + EDGE], { visible: 'upper', remark: 'round over all edges well' });
  A.block('Changing frame front lip', '21x69', [-xi, y0, H], [xi, y0 + T, H + LIP], { visible: 'upper', remark: 'round over all edges well' });
  for (const s of [-1, 1]) for (const [y, dy, h] of [[y1 - T - 43, 1, EDGE - 30], [y0 + T, -1, LIP - 15]])
    cornerBlock(A, { name: 'Frame corner block', size: '21x43', from: [s * (xi - 21), y, H], to: [s * xi, y + 43, H + h], targets: [{ dir: [s, 0, 0], thickness: T, label: 'block–frame side' }, { dir: [0, dy, 0], thickness: T, label: 'block–frame end' }] });
  b.end();
  return { wide, deep: y1 - y0 - 2 * T, out: wide + 2 * T, y0, y1 };
}

/** Strength, tipping, warnings, sizes, info and steps. */
function finish(p, c, d, f) {
  const { b, X, D, H, cw, tb, xT, yTa, yv, ov } = c, front = yv - ov - T, big = d.list.reduce((x, y) => (y.inside > x.inside ? y : x));
  b.bending({ name: 'Drawer bottom (10 kg of clothes)', L: Math.min(big.inside, big.deep), t: 9, w: Math.max(big.inside, big.deep), P: 0.625 * 98, E: 6000, fmd: 12, duration: 'long' });
  b.bending({ name: 'Top (child, and someone leaning on it)', L: cw, t: T, w: 300, P: 600 });
  b.tilt({ name: 'child on the front edge and someone leaning on it (30 kg), one drawer open', P: (CHILD + 15) * 9.81 + 15 * 9.81, armLoad: d.NL / 2 + 21, armWeight: D / 2, advice: 'Deeper dresser.' });
  b.message('warning', 'Never leave a child alone on the changing top, not even for a moment and not even with the raised edges: keep one hand on the child and everything you need within reach.');
  b.message('warning', 'Fix the dresser to the wall before you use it: with open drawers, or a child that climbs on a drawer, it tips over.');
  if (f) {
    b.message('info', `Changing surface for a child up to ${CHILD} kg (about 12 months). The raised edges follow the idea of EN 12221 for changing units, but this drawing is not tested or certified to that standard.`);
    if (f.deep < 500) b.message('warning', `The changing surface is ${Math.round(f.deep)} mm deep: too shallow for most pads (500–550 mm). Choose a deeper dresser.`);
    b.infoLine('Changing surface', `${f.wide} × ${Math.round(f.deep)} mm inside the frame; edges ${EDGE} mm at the sides and back, ${LIP} mm at the front`);
    b.infoLine('Changing pad', `at most 50 mm thick, so the side edges stand at least ${EDGE - 50} mm above it`);
    b.size('front', [-f.out / 2, 0, H + EDGE], [f.out / 2, 0, H + EDGE], 'h', 'upper', 0);
    b.size('front', [X + tb, 0, 0], [X + tb, 0, H + EDGE], 'v', 'right', 0);
    b.size('upper', [f.out / 2, f.y0, H], [f.out / 2, f.y1, H], 'v', 'right', 0);
  }
  b.size('front', [-xT, 0, H], [xT, 0, H], 'h', 'upper', f ? 1 : 0);
  b.size('front', [-X - tb, 0, 0], [-X - tb, 0, H], 'v', 'left', 0);
  b.size('side', [0, front, H], [0, yTa, H], 'h', 'upper', 0);
  b.infoLine('Outside dimension (W × D × H)', `${Math.round(2 * xT)} × ${Math.round(yTa - front)} × ${H + (f ? EDGE : 0)} mm`);
  b.infoLine('Drawers', `${d.list.length}: inside ${Math.round(big.inside)} × ${Math.round(big.deep)} mm, runners ${d.NL} mm`);
  b.step('Cut uprights, rails, bearers and boards to length (cut-list). Glue top, bottom, partition and drawer fronts from boards: rip the edges straight, clamp, let dry 24 hours and sand flat.');
  b.step('Carcass: set the bottom rails (front/back) with corner blocks between the corner uprights, and the cross rails under the bottom with corner blocks against the bottom rails.');
  b.step('Lay the bottom on the rails and screw it on from below. Set the partition (glued boards) on the bottom; screw it on from below through cross rail and bottom and at the top with corner cleats under the top.');
  b.step('Glue and screw the runner bearers level and square to the front, 2 mm behind the front of the uprights: use one spacer board per height, so left and right are the same.');
  b.step('Back panel: fix vertical boards (3 mm gap) from behind onto the back rails and uprights; check first that the diagonals are equal. Then fix the sides from inside, and the top from below.');
  b.step(`Make the drawer boxes, screw the runners (${d.NL} mm) onto bearers and drawer sides and hang the drawers. Put the fronts in place with 3 mm spacers and screw them on from inside the drawer.`);
  if (f) b.step('Changing frame: glue and screw the corner blocks into the corners and round over every edge. Finish it with an oil or varnish that is safe for toys (EN 71-3). Put it on the top and drive the six screws from below, from inside the space of the top drawers. To take it off later, remove these screws and fill the holes on the inside.');
  b.step('Put the dresser in its place, push the back against the wall and screw the two angle brackets under the top to the wall.');
}
