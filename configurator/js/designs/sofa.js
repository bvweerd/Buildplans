// Sofa and armchair: a timber frame for standard loose cushions. Arm boxes and sloping back: block armBox.js. The seat between them: a front
// and a rear rail with slats on corner cleats.
import { parseSize } from '../core/catalogue.js';
import { rad } from '../core/geo.js';
import { axes, cornerBlock, cornerCleat } from '../blocks/basis.js';
import { BACK, CAP, armBox, backPlane, backRails, slopingBack } from '../blocks/armBox.js';
import { cushionParameter, cushionRow, MARKS } from '../blocks/cushions.js';
import { finishParameter, number } from '../blocks/parameters.js';

const PLACE = MARKS.ikea.seat[0], CUSHION = MARKS.ikea.seat[2];   // one seat = one cushion 62 cm wide, 10 cm thick
const T = 21, SLAT = 69;

/** Parameters of both; `seats`: [min, max, default] or null for one seat. */
const parameters = (seats, depth) => [
  ...(seats ? [{ id: 'seats', label: 'Seats', group: 'Dimensions', type: 'number', min: seats[0], max: seats[1], step: 1, defaultValue: seats[2], hint: 'one cushion of 62 cm each' }] : []),
  number('seatHeight', 'Seat height, with cushion', 380, 480, 430, { hint: 'low 400 to lounge; 440–460 to stand up easily' }),
  number('seatDepth', 'Seat depth of the frame', 600, 760, depth, { hint: 'the back cushion takes 14 cm of it' }),
  { id: 'backAngle', label: 'Back angle', group: 'Dimensions', type: 'number', unit: '°', min: 98, max: 112, step: 1, defaultValue: 105, hint: 'angle between seat and back' },
  number('backHeight', 'Backrest height', 440, 720, 560, { hint: 'measured along the back, from the slats' }),
  number('armHeight', 'Armrest above the cushion', 140, 240, 190),
  { ...cushionParameter('ikea'), group: 'Options' },
  finishParameter('furnitureOil'),
];

/** Seat, back and arm boxes for n seats. */
function buildSofa(p, b, n) {
  const A = axes(b), xi = (n * PLACE + 10) / 2, zs = p.seatHeight - CUSHION, rail = n > 3 ? '45x120' : '45x95', hR = parseSize(rail).w, zS = zs - hR;
  const yF = -p.seatDepth / 2 - 80, yB = yF + p.seatDepth, zArm = p.seatHeight + p.armHeight - T;
  const V = backPlane({ yB, z0: zs, beta: rad(p.backAngle - 90), L: p.backHeight - T }), yR = Math.ceil(V.yAt(zArm - 10, BACK.board + BACK.rail + BACK.stile) + 6);
  if (V.top < zArm + 60) { b.message('error', 'The back is hardly higher than the armrests: choose a higher back or lower armrests.'); b.abort(); return; }
  for (const s of [-1, 1]) armBox(A, { s, xi, yF, yR, railY: yF + 45, zS, seatRail: rail, zArm });
  const ys = seat({ b, A, xi, yF, zs, zS, rail, hR, yRear: V.yAt(zS, BACK.board + BACK.rail) - 2, n });
  slopingBack(A, V, { xi, zS, zSeat: zs, zArm });
  if (p.cushions !== 'none') cushionRow(b, { mark: p.cushions, length: 2 * xi, depth: p.seatDepth, seat: (u, v) => [-xi + u, yF + v, zs], back: (u, s) => V.Q(s, -xi + u, 0), nBack: V.nF, as: [1, 0, 0] });
  finish(p, b, { n, xi, zs, zArm, yF, yB, yR, V, ys });
}

/** Front and rear rail with corner blocks between the side rails, slats from front to rear on corner cleats. */
function seat({ b, A, xi, yF, zs, zS, rail, hR, yRear, n }) {
  const y0 = yF + 45, y1 = yRear - 45;                       // clear depth between front and rear rail
  A.block('Front seat rail', rail, [-(xi + 45), yF, zS], [xi + 45, y0, zs], { visible: 'front', remark: 'in front of the side rails; round over the edges' });
  A.block('Rear seat rail', rail, [-xi, y1, zS], [xi, yRear, zs]);
  for (const s of [-1, 1]) for (const [y, e] of [[y0, -1], [y1 - 45, 1]])
    cornerBlock(A, { from: [s * (xi - 45), y, zS], to: [s * xi, y + 45, zs - T - 33], targets: [{ dir: [s, 0, 0], thickness: 45, label: 'block–seat side rail' }, { dir: [0, e, 0], thickness: 45, label: 'block–seat rail' }] });
  // slats on their cleats as one mat, screwed on the bench: above the corner blocks there is no room for a drill
  b.begin('Seat slats', 'slats screwed onto two cleats from below; dropped in between the rails and screwed to them from inside');
  const remark = 'against the rail, 21 mm below its top: the slats lie flush with the rail; glue and screw';
  const front = cornerCleat(A, { name: 'Slat cleat', u0: -xi, u1: xi, v: y0, side: 1, z: zs - T, outside: false, receive: 45, label: 'slat cleat–seat rail (+ glue)', remark });
  const rear = cornerCleat(A, { name: 'Slat cleat', u0: -xi, u1: xi, v: y1, side: -1, z: zs - T, outside: false, receive: 45, label: 'slat cleat–seat rail (+ glue)', remark });
  const m = Math.ceil((2 * xi + 40) / (SLAT + 40)), gap = (2 * xi - m * SLAT) / (m - 1);
  for (let i = 0; i < m; i++) {
    const x = -xi + i * (SLAT + gap);
    A.block('Seat slat', '21x69', [x, y0, zs - T], [x + SLAT, y1, zs], { remark: 'edges rounded, so they do not wear the cushions' });
    for (const c of [front, rear]) for (const dx of [-14, 14]) c.lower(x + SLAT / 2 + dx, { receive: T, label: 'slat cleat–seat slat (from below)' });
  }
  b.end();
  b.bending({ name: 'Seat slat (person of 100 kg, spread by the cushion over 4 slats)', L: y1 - y0, t: T, w: SLAT, n: 4, P: 1000 });
  b.bending({ name: `Seat rails (${n} × 100 kg)`, L: 2 * xi, t: hR, w: 45, n: 2, P: n === 1 ? 1000 : 625 * n });
  return { y0, y1, m, gap };
}

/** Strength of the back, tipping, sizes, info and steps. */
function finish(p, b, { n, xi, zs, zArm, yF, yB, yR, V, ys }) {
  const X = xi + CAP, top = V.top + T * V.cb, z = (v) => Math.round(v), back = p.cushions === 'none' ? 0 : MARKS[p.cushions].back[2];
  b.bending({ name: `Back rails (${n} × leaning with 30 kg)`, L: 2 * xi, t: 45, w: 70, n: backRails(xi), P: n === 1 ? 300 : 190 * n });
  b.tilt({ name: 'leaning back hard (25 kg against the top of the back, with a person of 80 kg)', P: 250, armLoad: V.top, armWeight: yR - (yF + p.seatDepth / 2), extraKg: 80, advice: 'Lower back or deeper seat.' });
  b.tilt({ name: 'someone of 100 kg sits on the front edge', P: 1000, armLoad: 1, armWeight: (yR - yF) / 2, advice: 'Deeper seat.' });
  b.article('feltPads', 1, 'under the legs');
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [-xi, 0, zArm + T], [xi, 0, zArm + T], 'h', 'upper', 0);
  b.size('front', [-X, 0, 0], [-X, 0, top], 'v', 'left', 1);
  b.size('front', [-X, 0, 0], [-X, 0, zArm + T], 'v', 'left', 0);
  b.size('side', [0, yF, 0], [0, yR, 0], 'h', 'lower', 0);
  b.size('side', [0, yF, 0], [0, yF, zs], 'v', 'left', 0);
  b.infoLine('Outside dimension (W × D × H)', `${2 * X} × ${z(V.Q(V.L, 0, 110)[1] - yF + 15)} × ${z(top)} mm`);
  b.infoLine('Seat', `${2 * xi} mm wide between the armrests; ${z(p.seatDepth - back)} mm deep in front of the back cushion, ${p.seatHeight} mm high with the cushion`);
  b.infoLine('Cushions', p.cushions === 'none' ? `own cushions: ${n} × 620 × ${Math.min(620, p.seatDepth)} × 100 mm for the seat, ${n} × 620 × 440 mm for the back` : `${n} seat cushions and ${n} back cushions, ${MARKS[p.cushions].name}`);
  b.infoLine('Slats', `${ys.m} of 21 × 69, ${z(ys.gap)} mm apart`);
  b.message('info', 'The cushions are outdoor cushions, because those are sold in fixed sizes with washable covers; foam cut to size with your own covers works just as well. Put a strip of anti-slip mat on the slats, so they stay in place.');
  b.step('Cut everything to length (cut list). Cut the lower end of the back stiles at the back angle. Sand all parts and round over the edges you touch before you assemble them.');
  b.step('Arm boxes (left and right mirrored): lay the legs flat, glue and screw the seat side rail and the upper arm rail onto them from inside, then the slats, and last the arm board from below. No screw shows outside.');
  b.step('Join the front and rear seat rail to the seat side rails with corner blocks and check that the diagonals are equal.');
  b.step('Make the seat slats on the bench: screw the slats from below onto the two cleats. Drop this mat between the rails, the slats flush with their top, and glue and screw the cleats to the rails from inside.');
  b.step('Back: put the rails face down, screw the boards on from behind with 3 mm between them, then the capping board from below through the top rail.');
  b.step('Screw the two back stiles to the rails of the back from behind (+ glue). Set the back between the arm boxes and screw the stiles from inside to the seat side rails and upper arm rails.');
  b.step('Fit felt pads under the legs. Oil the wood and let it cure for a week before the cushions go on.');
}

const common = { category: 'Living room', outside: false, groups: () => ['planed', 'structural'], fixMat: () => 'galvanised' };
export const sofa = {
  id: 'sofa', name: 'Sofa', sv: 'Soffa', ...common,
  description: 'Sofa with a frame of solid pine: slatted arm boxes with a wide arm board, angled back, slatted seat for loose cushions of a standard size.',
  parameters: parameters([2, 4, 3], 640),
  build: (p, b) => buildSofa(p, b, p.seats),
};
export const armchair = {
  id: 'armchair', name: 'Armchair', sv: 'Fåtölj', ...common,
  description: 'Armchair that goes with the sofa: slatted arm boxes with a wide arm board, angled back, slatted seat for one loose cushion of a standard size.',
  parameters: parameters(null, 640),
  build: (p, b) => buildSofa(p, b, 1),
};
