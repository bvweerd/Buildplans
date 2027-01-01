// Cheese turner: a cabinet with a rotor in which every cheese lies between two loose planks. One slow motor swings the rotor
// half a turn, so all cheeses are turned at once and lie on a dry plank; next time it swings back. Program and wiring:
// docs/cheese-turner.md and docs/cheese-turner.yaml.
import { finishParameter, number } from '../../../blocks/parameters.js';
import { uLayers, LAMBDA } from '../../../blocks/insulation.js';
import { template } from '../../../language.js';
import { FOOD_WOOD } from '../shared.js';
import { cabinet } from './cabinet.js';
import { doors } from './doors.js';
import { drive } from './drive.js';
import { rotor } from './rotor.js';
import { PIR, sizes, TB } from './sizes.js';

const ROOM = 22, RIPEN = 12;                               // °C in the room and in the cabinet
const U_GLASS = 2.6;                                       // W/m²K: two clear sheets with 27 mm of air

export default {
  id: 'cheeseTurner', name: 'Automatic cheese turning cabinet', sv: 'Automatiskt ostvändarskåp', category: 'Storage', outside: false,
  description: 'Ripening cabinet that turns every cheese by itself: the cheeses lie between loose planks in a rotor, and a slow motor swings it half a turn as often as the age of the cheese asks. With mist, cooling and a safety switch on the door.',
  parameters: [
    number('cheeseDiameter', 'Cheese diameter', 120, 260, 200, { hint: 'your largest mould; smaller cheeses down to 80 % of it work too' }), number('cheeseHeight', 'Cheese height', 60, 130, 90),
    { id: 'perTier', label: 'Cheeses beside each other', group: 'Dimensions', type: 'number', min: 1, max: 4, step: 1, defaultValue: 3 },
    { id: 'tiers', label: 'Tiers above each other', group: 'Dimensions', type: 'number', min: 2, max: 6, step: 1, defaultValue: 4 },
    number('standHeight', 'Height of the stand', 300, 600, 350),
    { id: 'climate', label: 'Where it stands', group: 'Layout', type: 'choice', defaultValue: 'cooled', options: [{ value: 'cooled', label: 'in a warm room: insulated and cooled' }, { value: 'cellar', label: 'in a cool cellar: boards with air gaps' }] },
    { id: 'window', label: 'Window in the doors', group: 'Layout', type: 'tick', defaultValue: true, hint: 'see the cheeses and the turning without opening' },
    finishParameter('linseedPaint'),
  ],
  groups: () => ['structural', 'planed', 'panel'],
  fixMat: () => 'stainless_a2',
  build(p, b) {
    const s = sizes(p), cooled = p.climate === 'cooled', k = { p, b, s, cooled, gap: cooled ? 2 : 8, leaves: 1, coolerX: 0, glass: 0, floor: [], sideBoards: [] };
    if (s.per < p.perTier) b.adjusted(template('Cheeses beside each other set to {n}: longer planks would sag under this cheese.', { n: s.per }));
    // the cooler sits between the first two studs
    const n = Math.max(1, Math.ceil((2 * s.Xi) / 600) - 1);
    k.coolerX = -s.Xi + s.Xi / (n + 1);
    cabinet(k);
    rotor(k);
    doors(k);
    drive(k);
    strength(k);
    texts(k);
  },
};

function strength({ b, s }) {
  b.bending({ name: 'Cheese plank', L: s.Lr - 42, t: TB, w: s.D + 2, P: 0.625 * s.per * s.kg * 9.81, duration: 'long', serviceClass: 2 });
  // turned through 90° all cheeses lean on the battens, which pass it on to the two rear long rails
  b.bending({ name: 'Rotor long rail (a quarter turn)', L: s.Lr, t: 45, w: 45, n: 2, P: 0.625 * s.load * 9.81, serviceClass: 2 });
  b.bending({ name: 'Bearing rail', L: s.y1 - s.y0 - 140, t: 145, w: 45, P: ((s.load + 30) / 2) * 9.81, duration: 'permanent', serviceClass: 2 });
  b.tilt({ name: 'a push against the top', P: 200, armLoad: s.Zt, armWeight: (s.y1 - s.y0) / 2 - 20, extraKg: 0.5 * s.load });
}

function texts(k) {
  const { b, s, cooled, p } = k, N = s.per * s.n;
  b.infoLine('Room for', `${N} cheeses of ± ${s.kg.toFixed(1)} kg, together ${Math.round(s.load)} kg`);
  b.infoLine('One turn', `half a turn in ± ${Math.round(s.turnTime)} s, all cheeses at once`);
  b.infoLine('Turning force', `${Math.round(s.oneSided)} Nm with only the upper half filled; motor and chain give ± ${Math.round(s.drive)} Nm`);
  b.infoLine('Outside dimension (W × D × H)', `${Math.round(2 * s.Xo + 142)} × ${Math.round(s.y1 - s.y0 + 114)} × ${Math.round(s.Zt + 22)} mm (with the chain cover)`);
  b.infoLine('Turning by age', 'first 2 weeks every day, up to 6 weeks every 2 days, then once a week; the youngest cheese decides');
  if (cooled) {
    const [w, d, h] = [2 * s.Xo, s.y1 - s.y0 + 90, s.Zt - s.Zd].map((v) => v / 1000), area = 2 * (w * d + w * h + d * h);
    // foam between the studs; a sixth of the wall is timber
    const U = (5 * uLayers([[PIR, LAMBDA.pir], [22, LAMBDA.wood]]) + uLayers([[67, LAMBDA.wood]])) / 6, heat = area * U * (ROOM - RIPEN) * 1.25 + k.glass * U_GLASS * (ROOM - RIPEN);
    b.infoLine('Cooling power', `± ${Math.round(heat / 5) * 5} W to stay at ${RIPEN} °C in a room of ${ROOM} °C`);
    b.article('pir30', Math.ceil(area), 'between the studs, in the doors, under the roof and the floor; tape the joints');
    b.article('pvcLining', Math.ceil(area), 'inside: smooth, white and washable; seal the joints');
    b.article('sealant', 2, 'joints of the lining, food-safe silicone');
    if (heat > 60) b.message('warning', template('Cooling: this cabinet needs ± {w} W in a room of 22 °C, more than the one cooler in the list gives. Place it in a cooler room or fit a second cooler.', { w: Math.round(heat / 5) * 5 }));
  } else b.message('info', 'Without cooling the cellar has to stay between 10 and 14 °C by itself. The gaps between the boards are 8 mm: air passes, fingers do not reach the rotor.');
  if (s.oneSided > s.drive) b.message('warning', template('Load this rotor in balance: the same number of cheeses above and below the axle. Only the upper half filled asks {a} Nm, the motor gives {d} Nm and stops.', { a: Math.round(s.oneSided), d: Math.round(s.drive) }));
  else b.message('info', 'You may load the tiers in any order: even with only the upper half filled the motor is strong enough. In balance it runs lighter.');
  b.message('info', 'Load and unload only in the loading position, with the closed rear battens at the rear: the rotor always swings with that side down, so the cheeses never lean to the open front.');
  b.message('info', 'Safety: the door switch and the emergency stop cut the 24 V of the motor itself. Pull the plug before you reach into the rotor or take the chain cover off. Children do not operate it.');
  b.message('info', 'The wiring and a ready program for the ESP32 are in the repository: docs/cheese-turner.md and docs/cheese-turner.yaml. Motor and controls run on 24 V; have mains wiring done by an electrician.');
  b.message('info', FOOD_WOOD);
  b.size('front', [-s.Xo, 0, 0], [s.Xo, 0, 0], 'h', 'lower', 0);
  b.size('front', [-s.Xo, 0, 0], [-s.Xo, 0, s.Zt + 22], 'v', 'left', 0);
  b.size('front', [-s.Xo, 0, 0], [-s.Xo, 0, s.Za], 'v', 'left', 1);
  b.size('side', [0, s.y0, 0], [0, s.y1 + 22, 0], 'h', 'lower', 0);
  b.size('side', [0, 0, s.Za], [0, s.C, s.Za], 'h', 'upper', 0);
  steps(b, p, k);
}

function steps(b, p, { s, cooled, leaves }) {
  b.step('Build the stand: bolt the long rails outside the legs, screw the end rails on, check the diagonals and screw the floor boards on.');
  b.step('Make the two side walls flat on the floor. Screw the motor rail between its jacks first. The bearing rail stands on the jacks: no gap. Drill the shaft holes in both walls at the same height.');
  b.step('Screw the bearings on the inside of the bearing rails and the two stop blocks on the drive side. Stand the walls on the floor, set the rear plates, studs, sill and header between them, and screw on the rear boards. Screw on the roof boards from below, through the top plates, now that you can still reach them.');
  if (cooled) b.step('Fit the foam between the studs and under the roof and tape the joints, then the smooth lining with sealant in every corner. Saw the opening for the cooler between two studs.');
  b.step('Build the rotor: the end frames as a mirrored pair with a loose plank as the gauge for the runners, then the long rails, then the battens from behind. Both hubs sit exactly on the axis: spin the rotor on two trestles before it goes in.');
  b.step('Lift the rotor in from the front with two people and push the stub shafts from outside through the bearings into the hubs; tighten the set screws on the key.');
  b.step('Turn it by hand: half a turn from stop to stop, 15 mm free all round, the pin flat against both blocks. Then slide the planks in.');
  b.step(leaves > 1 ? 'Make the two doors, hang them on their hinges, set the bolts of the left leaf and fit the seal, the latch and the safety switch.' : 'Make the door, hang it on its hinges and fit the seal, the latch and the safety switch.');
  b.step('Fit motor, sprockets and chain (5 mm slack), then the control box, sensor, limit switches and the water tray.');
  b.step('Test without cheese: both end positions, the door switch and the emergency stop. Then test with cans of water of the weight of a cheese. Screw the chain cover on last.');
}
