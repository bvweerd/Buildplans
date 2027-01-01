// The weight of the tiny house: what is drawn, what is not drawn but in the lists, and what you still put in.
import { volume } from '../../../core/geo.js';
import { everyShapes, isWood } from '../../../core/model.js';
import { GROSS, TOW } from './trailer.js';

const WOOL = 20;      // kg/m³

/** Groups of names for the table: the first that fits counts. */
const GROUPS = /** @type {[string, RegExp][]} */ ([
  ['floor', /^(Floor|Edge beam)/], ['roof', /^(Roof|Rafter|Tie beam|Hanger|Eaves|Fascia|Bargeboard|Drip|Standing|Shingles|Insect)/], ['loft', /^Loft/],
  ['cladding', /^(Cladding|Front corner|Side corner)/], ['bracing', /^Bracing/],
  ['walls', /^(Wall|Bottom rail|Top rail|Upper top|Stud|Corner stud|King|Jack|Header|Upper cripple|Lower cripple|Sill rail|Gable rail|Insulation \(mineral)/],
]);

export function weigh(c, { insulation, rafters, allowance, trailer }) {
  const { b, L, X } = c, kg = /** @type {Record<string, number>} */ ({ floor: 0, roof: 0, loft: 0, cladding: 0, bracing: 0, walls: 0, openings: 0 });
  let m = 0, mx = 0;
  for (const d of everyShapes(b)) {
    const w = isWood(d) ? volume(d) * 1e-9 * b.cat.density(d.group) : d.kg ?? 0;
    kg[GROUPS.find(([, r]) => r.test(d.name))?.[0] ?? 'openings'] += w; m += w; mx += w * d.middle[0];
  }
  const { plan, slope, gables } = insulation;
  const wool = (plan * c.hV + slope * rafters + gables * c.ws) * 1e-3 * WOOL, sheet = plan * 1.15 * 4, small = 40 + 0.9 * (plan + slope);
  const lining = (slope + gables) * 5;                     // boards or thin plywood under the roof, not in the lists
  const house = m + wool + sheet + small + lining, total = trailer.own + house + allowance;
  const rest = [['insulation of floor and roof', wool], ['steel sheet under the floor', sheet], ['screws, brackets, membranes', small], ['ceiling boards', lining]];
  for (const [label, v] of [['floor', kg.floor], ['walls with wool', kg.walls], ['cladding', kg.cladding], ['plywood', kg.bracing], ['door and windows', kg.openings], ['roof', kg.roof], ...(kg.loft ? [['loft', kg.loft]] : []), ...rest]) b.infoLine(`Weight: ${label}`, `${Math.round(/** @type {number} */ (v))} kg`);
  const room = GROSS - trailer.own, load = house + allowance, left = room - load;
  b.infoLine('Weight: house as drawn', `${Math.round(house)} kg, with ${allowance} kg for the interior and belongings ${Math.round(load)} kg`);
  b.infoLine('Weight: payload of the trailer', `${room} kg (${GROSS} − ${trailer.own} kg): ${left >= 0 ? `${Math.round(left)} kg to spare` : `${Math.round(-left)} kg too heavy`}`);
  b.infoLine('Weight: total on the road', `± ${Math.round(total)} kg of at most ${GROSS} kg`);
  // nose weight when everything you add lies evenly over the length; the middle of the axles lies 150 mm behind the middle
  const nose = ((house * (150 - mx / m) + allowance * 150) / (TOW + L / 2 + 150 + 90));
  b.infoLine('Weight on the tow ball', `± ${Math.round(nose)} kg for the house and an even interior; the trailer itself adds to it`);
  return { house, load, left, total, room, nose, X };
}
