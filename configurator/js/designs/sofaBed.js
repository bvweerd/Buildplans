// Sofa bed for the living room: low slats with a mattress in two halves. As a sofa the halves lie on top of each other (a soft,
// 20 cm thick seat) with loose cushions against the sloping back. The front board stands 25 mm above the slats: it keeps the mattress
// from sliding off and takes the lower half along when the slatted base is pulled out; the upper half then goes behind it.
// Frame, slats and pull-out part come from the kitchen bench (kitchenSofaBed.js), here with the beam straight on the castors.
import { armBox, slopingBack } from '../blocks/armBox.js';
import { finishParameter, number } from '../blocks/parameters.js';
import { beams, checks, layout, pullOut, slats } from './kitchenSofaBed.js';

const PAD = 100, ZT = 240, CUSHION = 100, T = 21, PLAY = 2; // mattress; top of the slats: castor 75 + beam 120 + slat 45

export default {
  id: 'sofaBed', name: 'Sofa bed with slatted pull-out', sv: 'Bäddsoffa med utdragbar ribbotten', category: 'Living room', outside: false,
  description: 'Deep lounge sofa that pulls out to a bed of 200 cm long in one movement: the two halves of the mattress lie on top of each other as a seat and side by side as a bed.',
  parameters: [
    { id: 'bedWidth', label: 'Bed width', group: 'Dimensions', type: 'choice', defaultValue: '1400', options: [{ value: '1200', label: '120 cm (two, close together)' }, { value: '1400', label: '140 cm (two people)' }, { value: '1600', label: '160 cm (two, roomy)' }] },
    { id: 'backAngle', label: 'Back angle', group: 'Dimensions', type: 'number', unit: '°', min: 98, max: 108, step: 1, defaultValue: 102 },
    number('backHeight', 'Backrest height', 480, 750, 600, { hint: 'measured along the back, from the slats' }),
    number('armHeight', 'Armrest above the seat', 120, 240, 170),
    { id: 'position', label: 'Show as', group: 'Options', type: 'choice', defaultValue: 'bench', options: [{ value: 'bench', label: 'Sofa' }, { value: 'bed', label: 'Bed (pulled out)' }] },
    { id: 'pads', label: 'Show mattress and cushions', group: 'Options', type: 'tick', defaultValue: true },
    finishParameter('furnitureOil'),
  ],
  groups: () => ['planed', 'structural'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const c = layout({ ...p, bedLength: '2000', seatHeight: ZT + PAD, armHeight: p.armHeight + PAD }, b, true);
    if (!c) return;
    const { A, V, xi, yF, yR, zS, zt, zArm } = c;
    for (const s of [-1, 1]) armBox(A, { s, xi, yF, yR, railY: yF + T + PLAY, zS, seatRail: '45x145', zArm });
    beams(c);
    slopingBack(A, V, { xi, zS, zSeat: zt, zArm });
    slats(c);
    pullOut(c);
    mattress(c, p.pads);
    finish(c);
  },
};

/** Two mattress halves and three loose back cushions. */
function mattress(c, show) {
  const { p, b, L, xi, yF, zt, V, off } = c, w = +p.bedWidth / 2, x = L / 2, n = 3, h = Math.min(600, V.L - 10);
  b.article('foamPad', +((2 * L * w) / 1e6).toFixed(2), `mattress in 2 halves of ${w} × ${L} × ${PAD} mm, with covers of your own`);
  b.article('foamPad', +((n * (L / n) * h) / 1e6).toFixed(2), `${n} back cushions of ${Math.round(L / n)} × ${Math.round(h)} × ${CUSHION} mm, with covers of your own`);
  if (!show) return;
  const flat = (y, z) => b.cladding({ name: 'Mattress half', poly: [[-x, y, z], [x, y, z], [x, y + w, z], [-x, y + w, z]], n: [0, 0, 1], as: [1, 0, 0], t: PAD, colour: z > zt ? '#c9c1ad' : '#bfb7a2', kg: L * w * PAD * 3.5e-8 });
  if (off) { flat(yF + T - off, zt); flat(yF + T - off + w, zt); return; }
  flat(yF + T + 1, zt); flat(yF + T + 1, zt + PAD);
  const q = (2 * xi) / n;
  for (let i = 0; i < n; i++) {
    const a = -xi + i * q + 4, e = a + q - 8;
    b.cladding({ name: 'Back cushion', poly: [V.Q(8, a), V.Q(8, e), V.Q(8 + h, e), V.Q(8 + h, a)], n: V.nF, as: [1, 0, 0], t: CUSHION, colour: '#8d9a8c', kg: 1.4 });
  }
}

function finish(c) {
  const { p, b, L, yF, zt, V, free } = c, w = +p.bedWidth / 2, z = zt + 2 * PAD;
  const seat = V.yAt(z) - CUSHION / V.cb - yF - T;
  checks(c, `${Math.round(seat)} mm deep in front of the back cushions, ${z} mm high`, `2 × ${w} × ${L} × ${PAD} mm, on top of each other as a seat; 3 loose back cushions`);
  b.step('Pick straight, dry 45 × 45 for the slats and sort out what is bent or twisted: the slats slide with only a few millimetres between them. Cut everything to length (cut list) and round over the edges.');
  b.step('Arm boxes (left and right mirrored): lay the legs flat, glue and screw the seat side rail and the upper arm rail onto them from inside, then the slats, and last the arm board from below.');
  b.step('Front and rear beam: fit the middle leg under each with two corner blocks. Set the beams between the side rails with corner blocks behind them. Check that the diagonals are equal and that both beams are level: the slats run over them.');
  b.step('Back: screw the boards onto the rails from behind and the capping board on from below. Glue and screw the two stiles onto the rails from behind. Set the back between the arm boxes, in front of the rear beam, and screw the stiles from inside to the side rails.');
  b.step(`Fixed slats: start at one side and use two spacers: one of 45 mm for a loose slat and one of ${(free * 2).toFixed(1)} mm for the play. Drill first and screw them onto both beams; the screws in the rear beam go in from behind, under the back.`);
  b.step('Pull-out part: glue and screw the front board to the beam and fit the three castors under it. Put it in front of the sofa, lay the loose slats between the fixed ones and screw them to the beam.');
  b.step('Push the part in, tie it to the front beam and lay the sofa on its back on a blanket with two people: there is no room for a drill under it. Glue and screw the batten under the loose slats, just in front of the rear beam, and put the sofa back on its legs. The batten holds the slats together and stops the part when it is out. Wax everything that slides and try it before you oil the wood.');
  b.step('To make the bed: put the back cushions aside and pull the front out to the stop: the raised front board takes the lower half of the mattress along. Set the brakes and lay the upper half behind it on the slats. A cover that joins the two halves along the rear edge keeps them from sliding over each other.');
}
