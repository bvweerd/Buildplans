// Panelled ceiling (innertak): tongue-and-groove boards on battens under joists that are there already. The battens (glespanel
// 28 × 70, 300 mm apart) go across the joists, the boards along them, screwed out of sight through the tongue. 10 mm stays free at
// every wall for swelling; a cover strip nailed to the wall hides that gap.
import { orderHouseFixings } from './fixings.js';
import { axes } from '../../blocks/basis.js';
import { tongueBoards } from '../../blocks/boarded.js';
import { finishParameter, number } from '../../blocks/parameters.js';

const BT = 28, BW = 70, T = 12, GAP = 10, PITCH = 300, DENSITY = 480, FAX = 3, LONG = 80;

export default {
  id: 'ceilingBoards', name: 'Panelled ceiling (tongue and groove)', sv: 'Innertak av pärlspont', category: 'Stairs, walls & floors', outside: false,
  description: 'Ceiling of tongue-and-groove boards on battens under the joists you have, screwed out of sight, with room to swell at the walls and a cover strip all round.',
  parameters: [
    number('width', 'Room across the boards', 1200, 6000, 3000),
    number('length', 'Room along the boards', 1200, 5000, 3600, { hint: 'boards in one length, parallel to the joists' }),
    { id: 'joists', label: 'Joists above', group: 'Construction', type: 'choice', defaultValue: '600', options: [{ value: '400', label: '400 mm apart' }, { value: '600', label: '600 mm apart' }], hint: 'measure from centre to centre' },
    { id: 'above', label: 'Above the ceiling', group: 'Construction', type: 'choice', defaultValue: 'heated', options: [{ value: 'heated', label: 'a heated room' }, { value: 'cold', label: 'a cold attic or roof' }] },
    finishParameter('lacquer'),
  ],
  groups: () => ['planed', 'tongueGroove', 'batten', 'joinery'],
  fixMat: () => 'galvanised',
  build(p, b) {
    // u across the boards, v down from the underside of the joists, w along the boards
    const W = p.width, L = p.length, cc = +p.joists, A = axes(b, { o: [-W / 2, -L / 2, 0], v: [0, 0, -1], w: [0, 1, 0] });
    const nJ = Math.max(2, Math.floor((W - 90) / cc) + 1), us = Array.from({ length: nJ }, (_, i) => (W - (nJ - 1) * cc) / 2 + i * cc);
    const nB = Math.ceil((L - 2 * GAP - BW) / PITCH) + 1, ws = Array.from({ length: nB }, (_, i) => GAP + BW / 2 + (i * (L - 2 * GAP - BW)) / (nB - 1));
    const c = { p, b, A, W, L, cc, us, ws };
    battens(c); boards(c); strips(c); orderHouseFixings(b); info(c);
  },
};

function battens({ b, A, W, us, ws }) {
  b.begin('Ceiling', 'battens across the joists, boards through their tongue, strips to the wall');
  // longer than a shop length: joint under a joist
  const cut = W > 5300 ? us[Math.round(us.length / 2) - 1] : null, joints = cut === null ? [[GAP, W - GAP]] : [[GAP, cut - 1], [cut + 1, W - GAP]];
  for (const w of ws) {
    for (const [a, e] of joints) A.block('Batten', '28x70', [a, 0, w - BW / 2], [e, BT, w + BW / 2], { groups: ['batten'], remark: 'level: pack out under a joist that hangs higher' });
    for (const u of us) for (const [d, x] of u === cut ? [[-17, -14], [17, -14], [-17, 14], [17, 14]] : [[-17, -10], [17, 10]]) b.hole({ pos: A.p(u + x, BT, w + d), dir: A.d(0, -1, 0), d: 5, L: BT, label: `structural screw 5 × ${LONG} into the joist` });
  }
}

function boards({ b, A, W, L, ws }) {
  tongueBoards(A, { name: 'Ceiling board', size: '12x85', u: [GAP, W - GAP], s: [GAP, L - GAP], v: BT, supports: ws, depth: BT, L: 30, edgeLabel: 'under the cover strip', remark: 'let the boards lie in the room for a week first; finish them before fitting, tongues too' });
}

function strips({ b, A, W, L }) {
  const v0 = BT + T, S = 33, t = 21;
  const nails = (from, to, at) => { const n = Math.max(2, Math.ceil((to - from - 100) / 500) + 1); for (let i = 0; i < n; i++) at(from + 50 + (i * (to - from - 100)) / (n - 1)); };
  const nail = (pos, dir) => b.hole({ pos, dir, d: 1.6, L: S, label: 'finishing nail 1.6 × 60 (dyckert) into the wall, sunk and filled' });
  // longer than a shop length: two pieces, mitred where they meet
  const pieces = (from, to) => (to - from > 5000 ? [[from, (from + to) / 2], [(from + to) / 2, to]] : [[from, to]]);
  const lath = (lo, hi) => A.block('Cover strip', '21x33', lo, hi, { visible: 'front', loose: 'nailed to the wall', remark: 'mitre or cope the corners' });
  for (const [w0, s] of [[0, 1], [L, -1]]) for (const [a, e] of pieces(0, W)) {
    lath([a, v0, Math.min(w0, w0 + s * S)], [e, v0 + t, Math.max(w0, w0 + s * S)]);
    nails(a, e, (u) => nail(A.p(u, v0 + t / 2, w0 + s * S), A.d(0, 0, -s)));
  }
  for (const [u0, s] of [[0, 1], [W, -1]]) {
    lath([Math.min(u0, u0 + s * S), v0, S], [Math.max(u0, u0 + s * S), v0 + t, L - S]);
    nails(S, L - S, (w) => nail(A.p(u0 + s * S, v0 + t / 2, w), A.d(-s, 0, 0)));
  }
  b.article('panelPin', 1, 'cover strips and edge boards');
  b.end();
}

function info({ p, b, A, W, L, cc, us, ws }) {
  const cold = p.above === 'cold', plate = (poly, v, t, n, name, colour, kg = 0, see = undefined) => b.cladding({ name, poly: poly.map(([u, w]) => A.p(u, v, w)), n: A.d(0, n, 0), as: [0, 1, 0], t, colour, kg, seeThrough: see });
  for (const u of us) plate([[u - 22.5, 0], [u + 22.5, 0], [u + 22.5, L], [u - 22.5, L]], 0, 120, -1, 'Joist that is already there (for orientation)', '#cfcfcf', 0, 0.5);
  // weight and what hangs on one batten screw: EN 1995-1-1 withdrawal, permanent load
  const kg = T * 1e-3 * DENSITY + (BT * BW * 1e-6 * DENSITY * ws.length) / (L / 1000), each = (kg * (L / ws.length / 1000) * (cc / 1000)) / 2, holds = (FAX * 5 * (LONG - BT)) / 9.81;
  b.size('front', [-W / 2, 0, -BT - T - 60], [W / 2, 0, -BT - T - 60], 'h', 'lower', 0);
  b.size('side', [0, -L / 2, -BT - T - 60], [0, L / 2, -BT - T - 60], 'h', 'lower', 0);
  b.infoLine('Height it takes', `${BT + T} mm under the joists, ${BT + T + 21} mm at the cover strip`);
  b.infoLine('Weight', `${kg.toFixed(1)} kg/m², ${Math.round((kg * W * L) / 1e6)} kg in all`);
  b.infoLine('Load on a batten screw', `${each.toFixed(1)} kg; a screw 5 × ${LONG} holds about ${Math.floor(holds)} kg for good`);
  b.infoLine('Boards', `${Math.ceil((W - 2 * GAP) / 85)} boards of ${L - 2 * GAP} mm, battens ${Math.round(ws[1] - ws[0])} mm apart`);
  if (cold) b.message('warning', 'A cold attic or roof above: the vapour barrier has to be whole and taped, on the warm side of the insulation, above these battens. Repair it before you close the ceiling, and take lamps outside it: no hole in the barrier. Without a barrier, warm damp air condenses in the insulation and the roof rots. Ask a specialist first when an old house has none.');
  else b.message('info', 'Between two heated rooms no vapour barrier is needed. Under a cold attic it is: choose that setting for the advice.');
  b.message('info', 'Boards on the ceiling burn more easily than plasterboard. In a house for one family wood on battens is usual, but Boverket\'s rules ask for a lining behind it in many cases, and for more in flats and escape routes: ask the municipality, and leave the plasterboard that is there in place under the battens.');
  b.message('info', 'Have an electrician move the lamp points before the boards go up: every junction box has to stay reachable. Keep downlights in fireproof housings, away from the wood.');
  b.message('info', `Boards swell across their width: keep ${GAP} mm free at the walls, never glue the tongues, and nail the cover strip to the wall only. The battens and boards carry nothing: hang a swing or a heavy lamp on the joist itself.`);
  b.step('Find every joist and mark it on the walls. Do not saw, notch or drill the joists. Stretch a string or use a laser to find the lowest one.');
  b.step(`Screw the battens across the joists, ${Math.round(ws[1] - ws[0])} mm apart, two screws in every joist. Pack out the higher joists until the battens lie in one plane.`);
  b.step(`Work out the boards: rip the first one when the last would be narrower than 60 mm. Work with two people and a prop. Set the first board ${GAP} mm from the wall with its tongue to the room.`);
  b.step('Screw every board at 45° through the tongue into each batten and push the next one over it. Measure to the opposite wall every five boards.');
  b.step('Nail the cover strips to the wall, tight under the boards.');
}
