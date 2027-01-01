// Flour mill: a pair of ceramic stones of 100 mm straight on the shaft of a small motor, in a housing of solid boards that you glue
// yourself. The upper stone hangs in the lid on three star knobs with springs: they set fine or coarse.
import { axes, distribution } from '../../blocks/basis.js';
import { finishParameter } from '../../blocks/parameters.js';
import { roundShape } from '../../blocks/roundShape.js';

const T = 21, XI = 120, X = XI + T, FOOT = 25, MOTOR = 265, DECK = 45, CH = 45, R = 58;   // inside; height for the motor; deck; stone chamber
const STONE = '#c9c2b4', STEEL = '#8d9095';

export default {
  id: 'grainMill', name: 'Electric flour mill with ceramic stones', sv: 'Elektrisk kvarn med keramiska stenar', category: 'Kitchen & dining', outside: false,
  description: 'Grinds your own grain to fine flour or coarse feed: ceramic stones on a small motor in a housing of solid wood, with a hopper on top and a bowl under the spout.',
  parameters: [
    { id: 'hopper', label: 'Hopper', group: 'Dimensions', type: 'choice', defaultValue: 'large', options: [{ value: 'small', label: 'small, 1.2 kg' }, { value: 'large', label: 'large, 2.7 kg' }] },
    finishParameter('furnitureOil'),
  ],
  groups: () => ['planed', 'structural'],
  fixMat: () => 'stainless_a2',
  build(p, b) {
    const A = axes(b), zd = FOOT + MOTOR, zc = zd + DECK, zl = zc + CH;
    housing(b, A, zl);
    deck(b, A, zd);
    const zt = zl + DECK, H = p.hopper === 'large' ? 270 : 118;
    lidPlate(b, A, zl);
    const top = hopper(b, A, zt, H);
    const g = { fine: 125, coarse: 275 };
    b.infoLine('Outside dimension (W × D × H)', `${2 * X} × ${2 * X + 45} × ${Math.round(top)} mm`);
    b.infoLine('Output', `fine flour ± ${g.fine} g per minute, coarse ± ${g.coarse} g per minute`);
    b.infoLine('Hopper', `± ${((114 ** 2 * H * 0.78) / 1e6).toFixed(1)} kg of wheat`);
    b.message('info', 'Only grind dry, clean grain, below 14 %: damp grain glazes the stones within a minute. Look for stones and ergot, which is poisonous: black, horn-like grains larger than the rest.');
    b.message('info', 'Start the motor first and only then screw the upper stone down, until you just hear the stones touch; back off a hair. Never start with the stones pressed together or with grain between them.');
    b.message('info', 'Pull the plug before you open the lid, also to clean it. Vacuum the chamber and brush the stones; never use water. Flour dust burns: keep flames away and clean up.');
    b.message('info', 'The motor stands in a wooden box: buy one with a thermal cut-out, keep the openings in the bottom and the rear free and let it cool after 15 minutes of grinding.');
    b.message('info', 'Have an electrician or someone who knows how connect the motor: earth its housing, use a switch that stays off after a power cut, and an outlet with a residual-current device.');
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, zl + DECK], 'v', 'left', 0);
    b.size('side', [0, -X, 0], [0, X, 0], 'h', 'lower', 0);
    b.step('Buy the motor and the stones first: the holes and the height of the housing follow from their sizes.');
    b.step('Glue the sides from two or three boards, plane them flat and screw front and rear on two corner posts each, flat on the bench, from the inside. The two sides come last and go on from outside, with sunk screws under wood plugs: inside there is no room for a screwdriver.');
    b.step('Glue the deck and the chamber block, saw the round chamber with a router on a trammel and seal both with flour-safe oil or shellac.');
    b.step('Bolt the motor under the deck with its shaft in the centre and lower the deck on its cleats. Fix the lower stone with its sweep on the shaft.');
    b.step('Fix the upper stone under the lid plate, set it on the springs and star knobs and check that the stones run parallel.');
    b.step('Build the hopper the same way and screw it on the lid plate from below and connect the switch. Grind two handfuls of wheat first and throw that flour away.');
  },
};

function housing(b, A, top) {
  const P = 45, zp = FOOT + MOTOR - 45, rows = distribution(FOOT, top, 118, 0, 'equal');
  b.begin('Housing', 'four glued sides on corner posts: front and rear screwed from the inside, the two sides from outside under wood plugs');
  for (const e of [-1, 1]) for (const d of [-1, 1]) A.block('Corner post', '45x45', [e * XI, d * XI, 0], [e * (XI - P), d * (XI - P), zp], { remark: 'stands 25 mm lower than the sides: air for the motor' });
  for (const q of rows) {
    const R2 = { rip: q.rip, ripCuts: q.rip ? 1 : 0, glued: true, visible: 'front' };
    for (const d of [-1, 1]) A.block(d < 0 ? 'Front' : 'Rear', '21x118', [-X, d * X, q.a0], [X, d * XI, q.a1], R2);
    for (const e of [-1, 1]) A.block('Side', '21x118', [e * X, -XI, q.a0], [e * XI, XI, q.a1], R2);
    for (const f of [0.25, 0.7]) {
      const z = q.a0 + f * (q.a1 - q.a0);
      if (z > zp - 20) continue;
      for (const e of [-1, 1]) for (const d of [-1, 1]) {
        A.screw([e * (XI - 14), d * (XI - P), z], [0, d, 0], { through: P, receive: T, insertion: 15, type: 'structuralScrew5', label: 'post–front or rear (from inside)' });
        A.screw([e * X, d * (XI - 31), z + 9], [-e, 0, 0], { through: T, receive: P, insertion: 28, type: 'woodScrew', label: 'side–post (from outside, countersunk + wood plug, + glue)' });
      }
    }
  }
  b.glue(4 * rows.length);
  b.article('woodDowel', 8 * rows.length, 'wood plugs Ø10 over the countersunk screws in the sides: between the posts there is no room for a screwdriver');
  // cleats carry the deck
  for (const d of [-1, 1]) {
    A.block('Deck cleat', '21x43', [-XI, d * XI, FOOT + MOTOR - 43], [XI, d * (XI - T), FOOT + MOTOR]);
    for (const u of [-95, -35, 35, 95]) A.screw([u, d * (XI - T), FOOT + MOTOR - 21.5 + (Math.abs(u) > 50 ? 8 : -8)], [0, d, 0], { through: T, receive: T, insertion: 14, type: 'woodScrew', label: 'deck cleat–front or rear (from inside, + glue)' });
    b.glue(1);
  }
  for (const u of [-60, -20, 20, 60]) A.hole([u, X, FOOT + 40], [0, -1, 0], { d: 25, L: T, label: 'air hole Ø25' });
  b.end();
  b.hardware({ id: 'noVoltSwitch', pos: [X, 0, FOOT + 150], n: [1, 0, 0], as: [0, 0, 1], size: [90, 70, 40], label: 'switch', explanation: 'stays off after a power cut' });
}

/** Deck with the motor under it and the chamber block with the stones on it. */
function deck(b, A, zd) {
  const D = XI - 1, zc = zd + DECK, rows = distribution(-D, D, 145, 0, 'equal');
  b.begin('Deck with the chamber', 'deck and chamber block glued together; the motor hangs under it');
  for (const q of rows) A.block('Deck', '45x145', [-D, q.a0, zd], [D, q.a1, zc], { rip: q.rip, ripCuts: q.rip ? 1 : 0, glued: true });
  for (const q of rows) A.block('Chamber block', '45x145', [q.a0, -D, zc], [q.a1, D, zc + CH], { rip: q.rip, ripCuts: q.rip ? 1 : 0, glued: true, remark: `round chamber Ø${2 * R + 14} in the middle, channel 40 mm wide to the front` });
  b.glue(6);
  A.hole([0, 0, zd], [0, 0, 1], { d: 30, L: DECK, label: 'motor shaft Ø30' });
  A.hole([0, 0, zc + CH], [0, 0, -1], { d: 2 * R + 14, L: CH, label: `stone chamber Ø${2 * R + 14}` });
  for (const e of [-1, 1]) for (const d of [-1, 1]) A.screw([e * 70, d * (XI - T / 2), zd - 43], [0, 0, 1], { through: 43, receive: DECK, insertion: 35, type: 'structuralScrew5', label: 'cleat–deck (from below): comes loose for the motor' });
  b.end();
  A.hole([0, -X, zc + 22], [0, 1, 0], { d: 40, L: T, label: 'flour spout Ø40' });
  b.hardware({ id: 'flourSpout', pos: [0, -X, zc + 22], n: [0, -1, 0], as: [1, 0, 0], size: [46, 46, 4], label: 'spout', explanation: 'food-grade tube bend Ø40, pushed into the channel' });
  roundShape(b, 'Spout', [0, -X - 45, zc + 22], 1, 20, 45, '#e8ebee'); roundShape(b, 'Spout', [0, -X - 45, zc - 25], 2, 20, 50, '#e8ebee');
  b.article('millMotor', 1, 'under the deck, four bolts M5 in its flange');
  b.article('millStones', 1, 'lower stone with sweep on the motor shaft, upper stone under the lid plate');
  roundShape(b, 'Motor 360 W', [0, 0, zd - 195], 2, 62, 195, '#3f6a86', { kg: 6 });
  roundShape(b, 'Lower stone', [0, 0, zc + 5], 2, 50, 20, STONE, { kg: 0.4 }); roundShape(b, 'Motor shaft', [0, 0, zd], 2, 7, DECK + 10, STEEL);
}

/** Lid plate that carries the upper stone; three star knobs against springs set the distance between the stones. */
function lidPlate(b, A, z) {
  const rows = distribution(-X, X, 145, 0, 'equal');
  b.newUnit();
  b.begin('Lid plate', 'glued plate with the upper stone under it; three star knobs with springs set the fineness');
  for (const q of rows) A.block('Lid plate', '45x145', [-X, q.a0, z], [X, q.a1, z + DECK], { rip: q.rip, ripCuts: q.rip ? 1 : 0, glued: true, visible: 'upper' });
  b.glue(1);
  A.hole([0, 0, z + DECK], [0, 0, -1], { d: 35, L: DECK, label: 'grain hole Ø35, widened to a funnel' });
  for (const [u, v] of [[-99, -99], [99, -99], [0, 99]]) {
    A.hole([u, v, z + DECK], [0, 0, -1], { d: 9, L: DECK, label: 'hanger bolt M8 with a spring' });
    b.hardware({ id: 'starKnob', pos: [u, v, z + DECK], n: [0, 0, 1], as: [1, 0, 0], size: [40, 40, 25], label: 'star knob M8', explanation: 'on a hanger bolt in the chamber block, spring between block and lid plate' });
  }
  b.article('hangerBolt120', 3, 'in the chamber block');
  b.article('pressureSpring', 3, 'round the hanger bolts, let into the lid plate');
  roundShape(b, 'Upper stone', [0, 0, z - 19], 2, 50, 19, STONE, { kg: 0.4 });
}

/** Hopper on the lid plate, screwed on from below, with a loose lid. */
function hopper(b, A, z, H) {
  const o = 78, i = o - T, rows = distribution(z, z + H, 118, 0, 'equal'), top = z + H;
  b.begin('Hopper', 'front and rear screwed on corner laths from the inside, the two sides from outside under wood plugs; the whole screwed on from below');
  for (const e of [-1, 1]) for (const d of [-1, 1]) A.block('Hopper corner lath', '21x33', [e * i, d * i, z], [e * (i - T), d * (i - T), top - 25], { rip: 21, ripCuts: 1, remark: 'bevel the inner corner' });
  for (const q of rows) {
    const R2 = { rip: q.rip, ripCuts: q.rip ? 1 : 0, glued: true, visible: 'front' };
    for (const d of [-1, 1]) A.block('Hopper front or rear', '21x118', [-o, d * o, q.a0], [o, d * i, q.a1], R2);
    for (const e of [-1, 1]) A.block('Hopper side', '21x118', [e * o, -i, q.a0], [e * i, i, q.a1], R2);
    for (const f of [0.25, 0.65]) for (const e of [-1, 1]) for (const d of [-1, 1]) {
      const zs = Math.min(q.a0 + f * (q.a1 - q.a0), top - 50);
      A.screw([e * (i - 8), d * (i - T), zs], [0, d, 0], { through: T, receive: T, insertion: 14, type: 'woodScrew', label: 'corner lath–hopper (from inside, + glue)' });
      A.screw([e * o, d * (i - 13), zs + 12], [-e, 0, 0], { through: T, receive: T, insertion: 14, type: 'woodScrew', label: 'hopper side–corner lath (from outside, countersunk + wood plug, + glue)' });
    }
  }
  b.glue(4 * rows.length);
  for (const e of [-1, 1]) for (const u of [-40, 40]) A.screw([u, e * (o - T / 2), z - DECK], [0, 0, 1], { through: DECK, receive: 100, insertion: 35, type: 'structuralScrew5', label: 'lid plate–hopper (from below)' });
  b.end();
  b.end();
  b.newUnit();
  b.begin('Hopper lid', 'glued board on one batten that drops into the hopper');
  for (const q of distribution(-o - 10, o + 10, 95, 0, 'equal')) A.block('Hopper lid', '21x95', [-o - 10, q.a0, top], [o + 10, q.a1, top + T], { rip: q.rip, ripCuts: q.rip ? 1 : 0, glued: true, visible: 'upper' });
  A.block('Lid batten', '21x43', [-21.5, -i + 3, top - T], [21.5, i - 3, top]);
  for (const v of [-42, -14, 14, 42]) A.screw([v % 4 ? -8 : 8, v, top - T], [0, 0, 1], { through: T, receive: T, insertion: 14, type: 'woodScrew', label: 'batten–hopper lid (from below, + glue)' });
  b.glue(2);
  b.hardware({ id: 'woodKnob', pos: [0, 0, top + T], n: [0, 0, 1], as: [1, 0, 0], size: [40, 40, 2], colour: '#c9a26b', label: 'knob' });
  b.end();
  return top + T;
}
