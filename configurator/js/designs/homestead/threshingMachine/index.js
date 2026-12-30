// Electric threshing machine with winnower for a smallholding (± 1000 kg of grain a year). Axial flow: the crop goes in at one
// end, turns round with a peg drum over a concave of steel bars and leaves as straw at the other end. Grain and chaff fall
// through the bars, over two pans, into the wind of two fans. Calculations, wiring and first test: docs/threshing-machine.md.
import { axes } from '../../../blocks/basis.js';
import { finishParameter, number } from '../../../blocks/parameters.js';
import { roundShape } from '../../../blocks/roundShape.js';
import { template } from '../../../language.js';
import { chutes } from './chutes.js';
import { drive } from './drive.js';
import { drum, drumWeight } from './drum.js';
import { concave, endWalls, frame, walls } from './frame.js';
import { guidePanels, top } from './hood.js';
import { rpmFor, sizes, tipSpeed, YI, BOARD, RAIL } from './sizes.js';
import { channel, fans, grainBox, pans } from './winnowing.js';

const FAN = 1400, BAND = 2500;                             // m³/h of one fan in the channel; working load of a band clamp (N)

/** Cylinder from point c along any direction n (pegs): eight sides. */
const cylinderOn = (b) => (/** @type {string} */ name, /** @type {number[]} */ c, /** @type {number[]} */ n, /** @type {number} */ r, /** @type {number} */ L, /** @type {string} */ colour) => {
  const u = [1, 0, 0], v = [0, -n[2], n[1]];
  return b.cladding({ name, poly: Array.from({ length: 8 }, (_, i) => c.map((q, j) => q + r * (Math.cos((i * Math.PI) / 4) * u[j] + Math.sin((i * Math.PI) / 4) * v[j]))), n, as: u, t: L, colour, kg: 0.03 });
};

export default {
  id: 'threshingMachine', name: 'Electric threshing machine with winnower', sv: 'Eldrivet tröskverk med rensfläkt', category: 'Kitchen garden', outside: false,
  description: 'Threshes and cleans the harvest of a small field, ± 1000 kg of grain a year: sheaves in at the front, straw out at the rear, chaff blown away and the grain in a box. Peg drum with a 1.5 kW motor on an ordinary 230 V socket.',
  parameters: [
    { id: 'crop', label: 'What you thresh', group: 'Layout', type: 'choice', defaultValue: 'grain', options: [{ value: 'grain', label: 'grain only: wheat, spelt, rye, barley, oats' }, { value: 'beans', label: 'grain and also beans and peas' }], hint: 'decides the gap between the bars, the sieve and the speed' },
    { id: 'drive', label: 'Drive', group: 'Layout', type: 'choice', defaultValue: 'inverter', options: [{ value: 'inverter', label: 'three-phase motor with a frequency inverter: any speed, soft start, brakes' }, { value: 'single', label: 'single-phase motor: fixed speed, simpler' }] },
    number('length', 'Length of the threshing chamber', 600, 750, 600, { hint: 'longer: less grain left in the straw, but less wind per slot' }),
    finishParameter('none'),
  ],
  groups: () => ['structural', 'planed', 'panel'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const s = sizes(p), k = { p, b, s, A: axes(b), round: (...a) => roundShape(b, .../** @type {[any, any, any, any, any, any, any]} */ (a)), cylinder: cylinderOn(b) };
    frame(k);
    endWalls(k);
    channel(k);
    pans(k);
    concave(k);
    walls(k);
    fans(k);
    // the panels leave too little room between them for the drum: they go in after it
    const D = drum(k);
    guidePanels(k);
    const box = grainBox(k), C = chutes(k), v = drive(k);
    top(k);
    guardHoops(b, D.hoop);
    checks(k, D);
    facts(k, { D, box, C, v });
    advice(b, p, v);
    steps(b, p);
  },
};

function guardHoops(b, force) {
  if (force > BAND) b.message('error', template('Drum: a band clamp carries {f} N at full speed, more than {m} N. Choose a shorter chamber.', { f: Math.round(force), m: BAND }));
}

function checks({ b, s }, D) {
  // half the drum and the pull of the belt on one rail; a jam doubles it
  const P = drumWeight(s, D.pegs) / 2 + 600;
  b.bending({ name: 'Bearing rail (drum, belt and a jam)', L: 2 * (YI - 35), t: 145, w: 45, P: 2 * P });
  b.bending({ name: 'Motor base boards', L: 2 * YI, t: 45, w: 145, n: 2, P: 25 * 9.81 * 2, duration: 'long' });
  b.tilt({ name: 'a push against the top', P: 200, armLoad: s.top, armWeight: YI });
}

function facts({ b, s, p }, { D, box, C, v }) {
  const wind = (2 * FAN) / 3600 / ((s.channel * 2 * s.XI) / 1e6), run = (crop) => template(p.drive === 'single' ? '{v} m/s = {n} rpm, belt on {a} : {d} mm' : '{v} m/s = {n} rpm, inverter at {f} Hz', { v: Math.round(tipSpeed(v[crop].rpm)), n: Math.round(v[crop].rpm / 10) * 10, f: Math.round(v[crop].hz), a: v[crop].m, d: v[crop].d });
  const depth = 305 + 1100 * Math.cos(Math.PI / 18) + 305 + 850 * Math.cos(Math.PI / 6);
  b.infoLine('Outside dimension (W × D × H)', `${Math.round(s.XF + s.xm)} × ${Math.round(depth)} × ${Math.round(s.top + 21)} mm (with both chutes)`);
  b.infoLine('Capacity', 'estimate: 40–60 kg of clean grain per hour with two people, so 1000 kg in 17 to 25 hours');
  b.infoLine('Drum speed for grain', run('grain'));
  if (p.crop === 'beans') b.infoLine('Drum speed for beans and peas', run('beans'));
  b.infoLine('Drum', `Ø340 mm over ${D.pegs} pegs, 25 mm clear of the concave`);
  b.infoLine('Concave', `${s.bars} bars Ø12 with ${s.gap.toFixed(0)} mm between them`);
  b.infoLine('Wind in the channel', `up to ± ${wind.toFixed(1)} m/s; chaff flies at 1–4 m/s, short straw at 5 m/s, wheat only at 7–8 m/s`);
  b.infoLine('Band clamps', `${Math.round(D.hoop)} N each at full speed, working load ± ${BAND} N`);
  b.infoLine('Grain box', `± ${Math.round(box.litres)} l, ${Math.round(box.litres * 0.75)} kg of wheat`);
  b.infoLine('Feed table', `front edge ${Math.round(C.feed.end)} mm above the floor`);
  b.size('front', [-s.XF, 0, 0], [s.xm, 0, 0], 'h', 'lower', 0);
  b.size('front', [-s.XF, 0, 0], [-s.XF, 0, s.top + 21], 'v', 'left', 0);
  b.size('front', [s.xm, 0, 0], [s.xm, 0, s.za], 'v', 'right', 0);
  b.size('side', [0, -YI - RAIL, 0], [0, YI + RAIL, 0], 'h', 'lower', 0);
  b.size('side', [0, YI + BOARD, 0], [0, YI + BOARD, s.top + 21], 'v', 'right', 0);
}

function advice(b, p, v) {
  b.message('warning', 'The drum kills or maims whoever reaches it. Never shorten the chutes, never run it without lid and belt guard, never push the crop in with your hand: use a wooden stick. Pull the plug and wait until the drum stands still before you open anything. No loose sleeves, scarves, long hair or gloves near the feed table, and no children in the yard while it runs.', 'design.safety');
  b.message('info', 'Test the drum before the first harvest: balance it on two level rails, turn it by hand, then run it empty for ten minutes with everybody out of line with the pegs. Check nuts and band clamps after one hour, and then every day you thresh.');
  if (v.single) b.message('info', 'Single-phase: use a socket of its own with a 16 A slow fuse and a residual-current device of 30 mA. The switch must not start again by itself after a power cut. The drum runs on for a minute: wait for it.');
  else b.message('info', 'Frequency inverter: connect the motor in delta (3 × 230 V), wire the emergency stop and the lid switch to the safe torque off input, set a braking ramp of 10 s and switch automatic restart off. Stop with the ordinary button, which brakes: after the emergency stop the drum runs on. It needs an earthed socket with a residual-current device that suits inverters: ask an electrician.');
  b.message('info', 'Thresh dry: grain below 14 to 15 % moisture that cracks between your teeth, and straw that rustles. Damp straw winds round the drum. Feed a thin, even layer, ears first.');
  b.message('info', 'Broken grain: turn the drum slower. Ears that are not empty: turn it faster or feed less, and send what stays on the sieve through again. Barley, rye and spelt keep part of their husk or awns: a second round helps, but spelt still needs a dehuller.');
  b.message('info', 'Set the wind while the machine runs: grain behind the machine means less wind, chaff in the box means more. Empty box and sieve every quarter of an hour, with the drum stopped.');
  b.message('info', 'Work outside with the wind in your back, with a P3 dust mask, goggles and ear protection. Grain dust burns like powder: no smoking, no grinding sparks, and blow the machine clean after use.');
  b.message('info', 'Rye and wet summers: pick out the black ergot grains, they are poisonous. Dry the grain further to 13 % before you store it.');
  b.message('info', 'Built from known working ranges for small threshers, not yet proven on a finished machine. Wiring, settings, calculations and the first test are in docs/threshing-machine.md.');
  if (p.crop === 'beans') b.message('info', 'For grain in this version use the 6 × 6 mm mesh in the sieve tray; more short straw falls through the wider concave, so give it a little more wind.');
}

function steps(b, p) {
  b.step('Bolt the frame together: long rails outside the legs, end rails across them, diagonals equal. Leave the right bearing rail off until the bars are in. Screw the motor base on the low rails.');
  b.step('Clamp the two end walls together and drill the shaft hole and all bar holes in one go, on a drill press or with a guide. Screw them against the inside of the legs.');
  b.step('Screw the cleats on the end walls, then the channel floor with its threshold, the ceiling and the two pans. Seal every edge: grain finds each gap.');
  b.step('Slide the bars through both end walls, press the lock washers on and bolt the right bearing rail on.');
  b.step('Close front and rear with the boards, set the trimmers and headers of the two openings. The guide panels wait until the drum is in.');
  b.step('Saw the three discs to a true octagon and the staves to 22.5°. Drill the staves, put the pegs in with their heads inside and thread locker on the nuts, bolt the paddles on, and only then glue and screw the staves round the discs. Tighten the band clamps and screw in the pegs over the discs, with epoxy.');
  b.step('Balance the drum with its shaft on two level rails: screw washers on the light side until it stops anywhere.');
  b.step('Lower the drum in from above, push the shaft through the bearings and hubs, and tighten the set screws. Turn it by hand: 25 mm free over the bars, 8 mm at both ends. Then screw the guide panels in from outside; they come out again when the drum has to.');
  b.step('Glue the two chutes, bolt their posts on and screw them round the openings.');
  b.step('Mount the fans on their board, the pulleys and the motor. Line the pulleys up with a straight lath and check the direction: seen from the motor side the drum turns anticlockwise, down past the feed opening. Tension the belt until it gives 10 mm under your thumb and screw the guard on.');
  b.step(p.drive === 'single' ? 'Mount the switch beside the feed table, the lid switch and the fan controller; an electrician connects the motor.' : 'Mount the emergency stop beside the feed table, the lid switch, the inverter and the fan controller; an electrician connects them.');
  b.step('Hold a tissue behind the channel to see the wind, do the first test of docs/threshing-machine.md and only then feed one sheaf.');
}
