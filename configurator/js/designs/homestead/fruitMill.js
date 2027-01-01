// Fruit mill: a hopper box with a turning drum full of stainless screws that tears apples to pulp, on two rails over a tub.
import { axes } from '../../blocks/basis.js';
import { boardBox } from '../../blocks/boardBox.js';
import { finishParameter } from '../../blocks/parameters.js';
import { roundShape } from '../../blocks/roundShape.js';

const XI = 125, YI = 125, T = 21, D = 95, R = D / 2, ZR = 45, H = 354;   // inside of the box; drum 95 × 95; rails; wall height
const TEETH = 6, FACE = YI - 45 - T;                        // how far the screw heads stick out; face of the breast boards (5.5 mm from the teeth)
const STEEL = '#c3c8cc';

export default {
  id: 'fruitMill', name: 'Fruit mill for apples and pears', sv: 'Fruktkross för äpplen', category: 'Kitchen & dining', outside: false,
  description: 'Tears apples and pears to the fine pulp a press needs: a wooden drum with rows of stainless screws in a hopper, turned by hand and set on any tub.',
  parameters: [
    { id: 'tub', label: 'Length of the tub under it', group: 'Dimensions', type: 'number', unit: 'mm', min: 400, max: 800, step: 10, defaultValue: 600, hint: 'the rails rest on the rim' },
    { id: 'lid', label: 'Pusher', group: 'Layout', type: 'tick', defaultValue: true, hint: 'pushes the fruit down, so your hand stays out' },
    finishParameter('none'),
  ],
  groups: () => ['planed', 'structural'],
  fixMat: () => 'stainless_a2',
  build(p, b) {
    const A = axes(b), X = XI + T, Y = YI + T, z = ZR, za = z + 95, xr = p.tub / 2 + 60;
    b.begin('Hopper', 'two sides screwed from the inside through the corner posts, two from outside under wood plugs; breast boards between the posts');
    const B = boardBox(A, { X, Y, z0: z, H, bottom: false, name: 'Hopper' });
    // the space beside the drum is filled between the posts: the fruit is torn against these boards
    // a packing board behind each breast board brings it up to the teeth: whatever passes the gap is pulp
    for (const s of [-1, 1]) {
      A.block('Breast packing', '21x69', [-XI + 45, s * YI, za - 34.5], [XI - 45, s * (YI - T), za + 34.5], { remark: 'behind the breast board; its thickness sets the gap to the teeth' });
      A.block('Breast board', '45x145', [-XI + 45, s * (YI - T), za - 72], [XI - 45, s * FACE, za + 73], { remark: 'bevel the upper edge towards the drum; ± 6 mm of play beside the screw heads' });
      for (const u of [-55, 55]) for (const dz of [-20, 20]) A.screw([u, s * Y, za + dz], [0, -s, 0], { through: 2 * T, receive: 45, insertion: 28, type: 'structuralScrew5', label: 'hopper side–breast board (from outside, countersunk + wood plug)' });
    }
    b.article('woodDowel', 8, 'wood plugs Ø10 over the countersunk screws of the breast boards');
    b.end();
    b.begin('Rails', 'two flat rails that rest on the tub');
    for (const s of [-1, 1]) {
      A.block('Tub rail', '45x70', [-xr, s * (Y - 70), 0], [xr, s * Y, ZR], { chamfer: [{ direction: [1, 0, 0], size: 15 }, { direction: [-1, 0, 0], size: 15 }], remark: 'the ends are the handles: round them well' });
      for (const u of [-110, -40, 40, 110]) A.screw([u, s * (Y - T / 2), 0], [0, 0, 1], { through: ZR, receive: 118, insertion: 45, type: 'structuralScrew5', label: 'tub rail–hopper (from below)' });
    }
    b.end();
    drum(b, A, za);
    if (p.lid) pusher(b, A, B.top);
    b.infoLine('Outside dimension (W × D × H)', `${2 * xr} × ${2 * Y} × ${Math.round(B.top)} mm`);
    b.infoLine('Work', '± 40 kg of apples per hour by hand');
    b.message('info', 'The drum tears fingers as easily as apples: never reach into the hopper, use the pusher, and take the crank off before you clean it. Children turn only with an adult beside them.');
    b.message('info', 'Cut apples larger than a fist in half. Press the pulp the same day: it turns brown and ferments quickly.');
    b.message('info', 'Use only stainless screws in the drum: iron colours the juice black and gives it a taste. Pre-drill and let the heads stick out 6 mm, in rows that are shifted by half a pitch.');
    b.message('info', 'Rinse with the garden hose, turn the drum in clean water and let everything dry in the wind before you store it.');
    b.size('front', [-xr, 0, 0], [xr, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, B.top], 'v', 'left', 0);
    b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
    b.step('Screw two opposite sides of the hopper on two posts each from the inside, flat on the bench. The last two go on from outside, with sunk screws under wood plugs: inside there is no room for a screwdriver.');
    b.step('Screw the breast boards with their packing between the posts, ± 6 mm from the screw heads of the drum. Want coarser pulp? Plane the packing 2 to 4 mm thinner.');
    b.step('Plane the drum round (Ø95) or to sixteen sides, drill the centre hole on a drill press and put in the screws in shifted rows. Let the hub in at one end and drill the access hole to its set screw.');
    b.step('Slide the shaft through both ends and the drum, tighten the set screw of the hub through its access hole and screw the bearings on the outside. The drum has to turn freely with 4 mm of play at both ends.');
    b.step('Screw the hopper on the rails from below and put the crank on.');
  },
};

function drum(b, A, za) {
  const L = 2 * XI - 8;
  b.newUnit();
  b.begin('Drum', 'round block with rows of stainless screws on a shaft');
  b.block({ name: 'Mill drum', section: '95x95', min: [-L / 2, -R, za - R], max: [L / 2, R, za + R], loose: true, remark: 'plane to Ø95; hole Ø25 through the centre; 8 rows of 7 screws 5 × 40, heads 6 mm out' });
  b.hole({ pos: [-L / 2, 0, za], dir: [1, 0, 0], d: 25, L, label: 'shaft Ø25' });
  b.hole({ pos: [-L / 2 + 15, 0, za + R], dir: [0, 0, -1], d: 12, L: R - 12.5, label: 'access hole Ø12 for the key of the set screw in the hub' });
  b.hardware({ id: 'shaftHub25', pos: [-L / 2, 0, za], n: [-1, 0, 0], as: [0, 1, 0], size: [60, 60, 3], label: 'hub', explanation: 'let in flush at the end of the drum, fixes it to the shaft' });
  b.end();
  b.article('drumScrews', 1, 'the teeth of the drum');
  for (const s of [-1, 1]) {
    A.hole([s * (XI + T), 0, za], [-s, 0, 0], { d: 28, L: T, label: 'shaft hole Ø28' });
    b.hardware({ id: 'flangeBearing25', pos: [s * (XI + T), 0, za], n: [s, 0, 0], as: [0, 1, 0], size: [130, 60, 25], label: 'flange bearing', explanation: 'on the outside of the hopper, 2 screws' });
  }
  roundShape(b, 'Shaft Ø25', [-XI - T - 30, 0, za], 0, 12.5, 2 * (XI + T) + 100, STEEL);
  roundShape(b, 'Crank', [XI + T + 55, 0, za - 8], 0, 12, 12, STEEL);
  b.cladding({ name: 'Crank', poly: [[XI + T + 58, -15, za], [XI + T + 58, 15, za], [XI + T + 58, 12, za + 220], [XI + T + 58, -12, za + 220]], n: [1, 0, 0], as: [0, 0, 1], t: 8, colour: STEEL, kg: 0.8 });
  roundShape(b, 'Crank', [XI + T + 66, 0, za + 205], 0, 15, 110, '#8a5a35');
  b.article('shaft25Long', 1, 'through the drum and both bearings');
  b.article('crankHandle', 1, 'on the end of the shaft');
}

/** Pusher: a board that fits in the hopper, with a grip. */
function pusher(b, A, top) {
  const z = top - 180;                                      // in use: the stop lath rests on the rim, just above the drum
  b.newUnit();
  b.begin('Pusher', 'board with a grip; the cross lath stops it above the drum');
  A.block('Pusher board', '45x95', [-47.5, -40, z], [47.5, 55, z + 45], { loose: true });
  A.block('Pusher grip', '45x45', [-22.5, -15, z + 45], [22.5, 30, z + 245], { loose: true, remark: 'round over' });
  for (const [u, v] of [[-10, -4], [10, 18]]) A.screw([u, v, z], [0, 0, 1], { through: 45, receive: 200, insertion: 55, type: 'structuralScrew5', label: 'pusher board–grip (from below)' });
  A.block('Stop lath', '21x43', [-150, -36, z + 180], [150, -15, z + 223], { loose: true });
  for (const [u, dz] of [[-10, 10], [10, 33]]) A.screw([u, -36, z + 180 + dz], [0, 1, 0], { through: 21, receive: 45, insertion: 30, type: 'woodScrew', label: 'stop lath–grip (+ glue)' });
  b.glue(1);
  b.end();
}
