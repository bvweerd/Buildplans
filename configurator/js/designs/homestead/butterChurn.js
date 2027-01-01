// Butter churn: a food-grade barrel in a cradle that turns end over end in a stand. No dasher in the cream, so there is nothing
// to clean but the barrel. Speed below the point where the cream sticks to the wall.
import { axes } from '../../blocks/basis.js';
import { LEG, legFrame, RAIL } from '../../blocks/legFrame.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { roundShape } from '../../blocks/roundShape.js';

const STEEL = '#c3c8cc', T = 45, W = 95, FOOT = 100, KNOB = 32;       // KNOB: star knob with the end of its bolt; FOOT: how far a foot sticks out past the frame
const BARREL = { small: { r: 120, h: 300, l: 10, kg: 0.9 }, large: { r: 150, h: 400, l: 20, kg: 1.4 } };

export default {
  id: 'butterChurn', name: 'Butter churn that turns end over end', sv: 'Smörkärna som vänder runt', category: 'Kitchen & dining', outside: false,
  description: 'Turns cream into butter in about twenty minutes: a food-grade barrel tumbles end over end in a heavy stand, with nothing inside it to clean. Also tumbles cheese curd and herbs.',
  parameters: [
    { id: 'barrel', label: 'Barrel', group: 'Dimensions', type: 'choice', defaultValue: 'large', options: [{ value: 'small', label: '10 litres (4 litres of cream)' }, { value: 'large', label: '20 litres (8 litres of cream)' }] },
    number('axle', 'Height of the shaft', 700, 950, 800, { hint: 'elbow height turns best' }),
    finishParameter('furnitureOil'),
  ],
  groups: () => ['structural', 'planed'],
  fixMat: () => 'stainless_a2',
  build(p, b) {
    const V = BARREL[p.barrel], A = axes(b), half = V.h / 2 + 3, xs = V.r + 6, reach = Math.max(Math.hypot(half + T, W / 2), Math.hypot(half + T + KNOB, 20)), za = p.axle;
    const X = xs + T + 40 + RAIL, Y = reach + 20 + RAIL, top = za + 47;
    b.begin('Stand', 'four legs with bolted rails on two long feet; the barrel swings free between them');
    legFrame(A, { X, Y, top, rails: [{ name: 'Top', z: top - 95, h: 95 }, { name: 'Low', z: 90, h: 70 }] });
    // feet inside the legs, longer than the stand is deep: the crank would pull it over otherwise
    for (const s of [-1, 1]) {
      const u = X - RAIL - LEG;
      A.block('Foot', '45x70', [s * u, -Y - FOOT, 0], [s * (u - 45), Y + FOOT, 70], { chamfer: [{ direction: [0, 1, 0], size: 20 }, { direction: [0, -1, 0], size: 20 }] });
      for (const d of [-1, 1]) b.bolt({ pos: [s * (u + LEG), d * (Y - RAIL - LEG / 2), 35], dir: [-s, 0, 0], clamp: LEG + 45, d: 8, label: 'leg–foot' });
    }
    for (const s of [-1, 1]) {
      A.hole([s * X, 0, za], [-s, 0, 0], { d: 28, L: RAIL, label: 'shaft hole Ø28' });
      b.hardware({ id: 'flangeBearing25iron', pos: [s * X, 0, za], n: [s, 0, 0], as: [0, 1, 0], size: [130, 60, 25], label: 'flange bearing', explanation: 'on the outside of the end rail, 2 screws' });
    }
    b.end();
    cradle(b, A, { V, half, xs, za });
    roundShape(b, 'Barrel (food-grade, wide lid)', [0, 0, za - V.h / 2], 2, V.r, V.h - 30, '#e8ebee', { seeThrough: 0.3, kg: V.kg });
    roundShape(b, 'Barrel lid', [0, 0, za + V.h / 2 - 30], 2, V.r - 8, 30, '#2f5d8a');
    for (const s of [-1, 1]) roundShape(b, 'Shaft Ø25', [s > 0 ? xs + 4 : -X - 32, 0, za], 0, 12.5, X + (s > 0 ? 60 : 32) - xs - 4, STEEL);
    b.cladding({ name: 'Crank', poly: [[X + 50, -15, za], [X + 50, 15, za], [X + 50, 12, za + 220], [X + 50, -12, za + 220]], n: [1, 0, 0], as: [0, 0, 1], t: 8, colour: STEEL, kg: 0.8 });
    roundShape(b, 'Crank', [X + 58, 0, za + 205], 0, 15, 110, '#8a5a35');
    b.article(p.barrel === 'large' ? 'foodBarrel20' : 'foodBarrel10', 1, 'in the cradle, lid upwards');
    b.article('shaft25Long', 1, 'two stubs: one for each side of the cradle; none runs through the barrel');
    b.article('crankHandle', 1, 'on the end of the longer stub');
    const cream = V.l * 0.4, kg = cream + V.kg + 8, crit = 42.3 / Math.sqrt(V.h / 1000), rpm = Math.round((crit * 0.65) / 5) * 5;
    b.bending({ name: 'End top rail (barrel turning)', L: 2 * Y, t: 95, w: 45, P: kg * 9.81 * 0.7 * 1.5 });
    b.tilt({ name: 'turning the crank', P: 80, armLoad: za + 100, armWeight: Y + FOOT - 20, extraKg: cream });
    b.infoLine('Outside dimension (W × D × H)', `${Math.round(2 * X + 110)} × ${Math.round(2 * (Y + FOOT))} × ${Math.round(top)} mm`);
    b.infoLine('One filling', `${cream} litres of cream, ± ${(cream * 0.43).toFixed(1)} kg of butter`);
    b.infoLine('Speed', `± ${rpm} turns per minute; at ${Math.round(crit)} the cream sticks to the wall`);
    b.message('info', 'Fill the barrel less than half: the cream needs room to fall. Let it stand at 12–14 °C first; warmer gives soft, greasy butter and colder takes much longer.');
    b.message('info', 'Open the lid after the first ten turns to let the pressure out. Stop when the thud changes to a splash and the grains are as large as wheat; pour off the buttermilk and rinse with cold water until it runs clear.');
    b.message('info', 'Tighten the star knobs and check the lid before every batch, and keep your head and long hair away from the turning barrel.');
    b.message('info', 'Only the barrel touches the cream: choose one that is marked for food and scald it after use. Knead the butter until no more water comes out; it keeps longer with 1–2 % salt.');
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, za], 'v', 'left', 0);
    b.size('side', [0, -Y - FOOT, 0], [0, Y + FOOT, 0], 'h', 'lower', 0);
    b.step('Bolt the long rails to the legs, screw the end rails on and bolt the feet inside the legs. Drill the shaft holes in both end rails at once.');
    b.step('Glue and screw the cradle round the barrel you bought: measure it first. The top rail stays loose, on two bolts with star knobs.');
    b.step('Screw a hub in the exact middle of each cradle side, with a shaft stub in it, and hang the cradle in the bearings.');
    b.step('Turn it with water in the barrel: the lid has to stay dry and the cradle clear of the stand all round.');
  },
};

/** Cradle round the barrel: two sides with a hub, a bottom rail, and a top rail that comes off for the lid. */
function cradle(b, A, { V, half, xs, za }) {
  const KV = { loose: true, remark: 'round over all edges' };
  b.newUnit();
  b.begin('Cradle', 'frame round the barrel; the top rail clamps the lid');
  for (const s of [-1, 1]) {
    A.block('Cradle side', '45x95', [s * xs, -W / 2, za - half], [s * (xs + T), W / 2, za + half], KV);
    b.hardware({ id: 'shaftHub25', pos: [s * (xs + T), 0, za], n: [s, 0, 0], as: [0, 1, 0], size: [60, 60, 3], label: 'hub', explanation: 'holds the shaft stub, exactly in the middle' });
    for (const v of [-24, 24]) A.screw([s * (xs + T / 2), v, za - half - T], [0, 0, 1], { through: T, receive: 2 * half, insertion: 55, type: 'structuralScrew5', label: 'cradle bottom rail–side (+ glue)' });
    A.block('Clamp block', '21x95', [s * (xs + T), -W / 2, za + half - 60], [s * (xs + T + 21), W / 2, za + half], { ...KV });
    for (const v of [-34, 34]) for (const dz of [-14, -44]) A.screw([s * (xs + T + 21), v, za + half + dz], [-s, 0, 0], { through: 21, receive: T, insertion: 34, type: 'woodScrew', label: 'clamp block–cradle side (+ glue)' });
    const pos = [s * (xs + T + 10.5), 0, za + half + T];
    A.hole(pos, [0, 0, -1], { d: 9, L: T + 60, label: 'bolt M8 for the star knob' });
    b.hardware({ id: 'starKnob', pos, n: [0, 0, 1], as: [1, 0, 0], size: [40, 40, 25], label: 'star knob M8', explanation: 'holds the top rail: off to open the lid' });
  }
  A.block('Cradle bottom rail', '45x95', [-xs - T, -W / 2, za - half - T], [xs + T, W / 2, za - half], KV);
  A.block('Cradle top rail', '45x95', [-xs - T - 21, -W / 2, za + half], [xs + T + 21, W / 2, za + half + T], KV);
  b.glue(4);
  b.article('knobBolt120', 2, 'up through the clamp blocks for the star knobs');
  b.end();
}
