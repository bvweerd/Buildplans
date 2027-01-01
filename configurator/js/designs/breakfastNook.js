// Breakfast nook: an L-shaped corner bench with backrest and storage under the lids. The long bench runs along the back
// wall and takes the corner; the short bench stands against its front, along the left wall (or mirrored).
import { axes } from '../blocks/basis.js';
import { benchFeet } from '../blocks/benchFeet.js';
import { BOTTOM, PLINTH, SEAT, baysFor, benchBox, benchStrength } from '../blocks/benchBox.js';
import { finishParameter, number } from '../blocks/parameters.js';

const CUSHION = 40, TABLE_H = 750, KNEE_UNDER = 80;

export default {
  id: 'breakfastNook', name: 'Breakfast nook corner bench', sv: 'Hörnsoffa för köket', category: 'Kitchen & dining', outside: false,
  description: 'Corner bench with backrest for a dining corner, with storage under hinged lids. The two legs have their own length, so it fits left or right.',
  parameters: [
    number('lengthBack', 'Length along the back wall (with the corner)', 1200, 2800, 1800),
    number('lengthSide', 'Length of the other bench, from the front of the long one', 500, 2000, 900),
    { id: 'side', label: 'The other bench stands', group: 'Layout', type: 'choice', defaultValue: 'left', options: [{ value: 'left', label: 'On the left' }, { value: 'right', label: 'On the right' }] },
    number('depth', 'Depth, with backrest', 450, 600, 500),
    number('seatHeight', 'Seat height, with cushion', 430, 480, 460),
    number('backHeight', 'Height of the backrest', 750, 1100, 900),
    { id: 'cushion', label: 'Seat cushion', group: 'Options', type: 'tick', defaultValue: true },
    finishParameter('furnitureOil'),
  ],
  groups: () => ['structural', 'planed'],
  fixMat: () => 'galvanised',
  build,
};

function build(p, b) {
  const D = p.depth, H = p.seatHeight - (p.cushion ? CUSHION : 0), La = p.lengthBack, Ls = p.lengthSide, back = p.backHeight;
  const s = p.side === 'left' ? 1 : -1, x0 = -s * La / 2, y1 = (D + Ls) / 2, y0 = y1 - D;
  // long bench: u from the corner outwards, the wall at +y
  const A = axes(b, { o: [x0, y0, 0], u: [s, 0, 0] });
  const fixed = D + 18, na = baysFor(La - fixed), ns = baysFor(Ls);
  if (La < fixed + 450) { b.message('error', `The long bench is too short for a lid beside the corner: make it at least ${fixed + 450} mm.`); b.abort(); return; }
  benchBox(A, { L: La, D, H, ends: ['wall', 'panel'], bays: na, fixed, back, backFrom: 66, capFrom: 80, extraRear: [66], anchor: () => b.wallAnchor({ side: 1, explanation: 'fix the long bench to the back wall' }) });
  benchFeet(A, b.parts);
  const long = b.parts.length;
  // short bench: u away from the long bench, the wall at the outer side; its boards run on into the corner
  const S = axes(b, { o: [x0 + s * D, y0, 0], u: [0, -1, 0], v: [-s, 0, 0] });
  benchBox(S, { L: Ls, D, H, ends: ['wall', 'panel'], bays: ns, back, backFrom: -D, capFrom: -D });
  benchFeet(S, b.parts.slice(long));
  // the boards of the short backrest also go into the corner post of the long bench
  for (const q of b.parts.filter((d) => d.name === 'Back board')) {
    const pts = [...q.lower, ...q.upper], ys = pts.map((v) => v[1]), zs = pts.map((v) => v[2]);
    if (Math.max(...ys) < y1 - 1) continue;
    if (Math.abs(q.U[1]) < 0.5) continue;
    const za = Math.min(...zs), zc = Math.max(...zs);
    for (const f of [0.25, 0.75]) b.screw({ pos: [x0, y1 - 22.5, za + f * (zc - za)], dir: [s, 0, 0], through: 45, receive: SEAT, insertion: 15, type: 'woodScrew', label: 'corner post–back board (from behind, before it goes against the wall)' });
  }
  benchStrength(b, La - fixed, na);
  benchStrength(b, Ls, ns);
  if (p.cushion) cushions(b, { s, x0, y0, y1, La, Ls, D, H });
  info(p, b, { s, x0, y0, y1, H, fixed, na, ns });
}

function cushions(b, { s, x0, y0, y1, La, Ls, D, H }) {
  const inner = D - 66;
  const pad = (x2, y2, xa, ya) => b.cladding({ name: 'Seat cushion', poly: [[xa, ya, H], [x2, ya, H], [x2, y2, H], [xa, y2, H]], n: [0, 0, 1], as: [1, 0, 0], t: CUSHION, colour: '#b9b3a3', kg: Math.abs((x2 - xa) * (y2 - ya)) * CUSHION * 3.5e-8 });
  const xc = x0 + s * 68;
  pad(x0 + s * (La - 5), y0 + inner - 3, xc, y0 - 10);
  pad(x0 + s * (D + 10), y0 - 13, xc, y0 - Ls + 5);
  const m = +((La + Ls) / 1000).toFixed(1);
  b.article('benchCushion', m, `${La - 70} × ${inner} and ${Ls - 10} × ${inner} mm, ${CUSHION} mm foam with a cover`);
  void y1;
}

function info(p, b, { s, x0, y0, y1, H, fixed, na, ns }) {
  const { depth: D, lengthBack: La, lengthSide: Ls, backHeight: back } = p, sit = D - 66, x1 = x0 + s * La;
  // table: its edge 50–100 mm over the seat front, 60 cm of bench per person
  const tl = Math.round((La - D - 150) / 50) * 50, tw = 800, seats = Math.floor((La - D) / 600) + Math.floor(Ls / 600);
  const top = TABLE_H, gap = top - 45 - (H + (p.cushion ? CUSHION : 0));
  b.message('info', 'Screw the short bench to the long one through its first post, and both to the wall: a child climbing on the backrest must not move it.');
  if (gap < 180 + KNEE_UNDER / 2) b.message('warning', `Only ${Math.round(gap)} mm between seat and the underside of a table of ${top} mm: choose a lower seat.`);
  b.size('front', [Math.min(x0, x1), 0, back], [Math.max(x0, x1), 0, back], 'h', 'upper', 0);
  b.size('front', [Math.min(x0, x1), 0, 0], [Math.min(x0, x1), 0, H], 'v', 'left', 0);
  b.size('front', [Math.min(x0, x1), 0, 0], [Math.min(x0, x1), 0, back], 'v', 'left', 1);
  b.size('side', [0, y0 - Ls, H], [0, y1, H], 'h', 'upper', 0);
  b.size('upper', [x0, y0, H], [x0 + s * D, y0, H], 'h', 'lower', 0);
  b.infoLine('Outside dimension (L × L × H)', `${La} × ${Ls + D} × ${back} mm`);
  b.infoLine('Seat', `${sit} mm deep in front of the backrest, ${H + (p.cushion ? CUSHION : 0)} mm high${p.cushion ? ' with the cushion' : ''}`);
  b.infoLine('Storage', `${na + ns} lids, inside ± ${Math.round(H - SEAT - PLINTH - BOTTOM)} mm high; the corner is reached from the lid beside it`);
  b.infoLine('Matching table', `± ${tl} × ${tw} mm, ${top} mm high, with its edge 50–100 mm over the front of the benches; ± ${seats} people on the benches`);
  b.infoLine('Room for the table', `from the back wall ${D - 80 + tw} mm, and ± 600 mm beside it for a chair or to get up`);
  void fixed;
  b.step('Cut posts, rails, bearers and boards to length (cut-list). Sand everything before assembly; chamfer the edges of the front boards.');
  b.step('Build each bench apart: plinth and bottom, the bearers on the rear rail, the posts (two screws from below through the plinth into each, the rear ones from behind into the rail as well), then front and end boards from inside.');
  b.step('Screw the backrest boards from behind to the back posts and dowel the capping board on top. At the corner the boards of the short side go onto the corner post of the long bench.');
  b.step('Lay the fixed top in the corner and screw it from below, fit the seat strips on their cleats and hang the lids with two hinges each, let into the joint with the knuckle on top, and a soft-close lid stay.');
  b.step('Set the benches in the corner, screw the short one to the long one and fix the long one to the wall with the angle brackets.');
}
