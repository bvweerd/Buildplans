// Two pneumatic wheels at the motor end and two lifting handles at the other: it moves like a wheelbarrow. In use the wheels hang
// free and the machine stands on its four legs, so it does not roll or bounce. The low rails have no legs under the motor then:
// lifting the handles brings that end down.
import { cartAxle, cartWheels, WHEEL_R } from '../../../blocks/cartWheels.js';
import { E_STEEL, FY } from '../../../core/steel.js';
import { volume } from '../../../core/geo.js';
import { everyShapes, isWood } from '../../../core/model.js';
import { GRAVITY, LEG, LOW, RAIL, YI } from './sizes.js';

const GAP = 15, D = 20, YW = YI + RAIL + 55, REACH = 400;   // wheel above the ground; axle; middle of a wheel; handle beyond the rails

/** Weight (kg) of what is modelled and its middle along x. */
function mass(b) {
  let m = 0, mx = 0;
  for (const d of everyShapes(b)) { const kg = isWood(d) ? volume(d) * 1e-9 * b.cat.density(d.group) : d.kg ?? 0; m += kg; mx += kg * d.middle[0]; }
  return { m, x: mx / m };
}

export function movable({ b, A, s }) {
  const xa = s.XF - RAIL / 2, za = WHEEL_R + GAP, z0 = LOW + 95, zh = s.midRail + 25;
  for (const d of [-1, 1]) {
    const [y0, y1] = d > 0 ? [YI - LEG, YI] : [-YI, -YI + LEG], y = (y0 + y1) / 2;
    A.block('Axle block', '45x70', [s.XF - RAIL, y0, z0], [s.XF, y1, z0 + 190], { remark: `hole Ø${D + 1} at ${za - z0} mm from the lower end; drill both blocks together` });
    A.hole([xa, d * YI, za], [0, -d, 0], { d: D + 1, L: LEG, label: `axle Ø${D}` });
    for (const z of [105, 150]) b.bolt({ pos: [s.XF, y, z0 + z], dir: [-1, 0, 0], clamp: RAIL + LEG, d: 8, label: 'axle block–leg' });
    A.block('Lifting handle', '45x45', [-s.XF - REACH, d * (YI + RAIL), zh], [-s.XF + 360, d * (YI + 2 * RAIL), zh + 45], { remark: 'round all edges of the grip, the last 150 mm' });
    for (const x of [150, 320]) b.bolt({ pos: [-s.XF + x, d * (YI + 2 * RAIL), zh + 22.5], dir: [0, -d, 0], clamp: 2 * RAIL, d: 8, label: 'lifting handle–long rail' });
  }
  cartWheels(b, { xa, yw: YW, id: 'cartWheel400', z: za });
  cartAxle(b, { xa, z: za, d: D, half: YW + 60 });
  b.article('cartAxle20', 1, `cut to ${2 * YW + 140} mm`);
  // fans, bearings and controls (15 kg) are not in the model: count them in the middle
  const { m, x } = mass(b), kg = m + 15, arm = s.XF + REACH - 75, lift = (kg * (xa - (x * m) / kg)) / (xa + arm), axle = (kg - lift) * GRAVITY;
  b.bending({ name: `Steel axle Ø${D} (moving over a bump)`, L: YW - 40 - YI, t: D, w: D, round: true, P: (axle / 2) * 1.5, kind: 'cantilever', E: E_STEEL, fmd: FY.S235, limit: 50 });
  b.bending({ name: 'Lifting handle', L: REACH - 75, t: 45, w: 45, P: (lift / 2) * GRAVITY * 1.5, kind: 'cantilever' });
  b.bending({ name: 'Low rails with the motor', L: s.xm - s.legX, t: 95, w: 45, n: 2, P: 40 * GRAVITY, kind: 'cantilever', duration: 'long' });
  return { lift, width: 2 * YW + 140, reach: REACH };
}
