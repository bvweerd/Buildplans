// Strength of the log splitter at the full relief pressure. Everything that carries the splitting force keeps a factor of 2:
// allowed is half the yield strength (S235), for welds half the design strength of EN 1993-1-8 (360 / 0.8 / 1.25 = 360 N/mm²).
import { E_STEEL, FY } from '../../../core/steel.js';
import { beamOf } from '../../../blocks/steelFrame.js';
import { volume } from '../../../core/geo.js';
import { everyShapes, isWood } from '../../../core/model.js';
import { AXIS, LUG, T, WEDGE, YL } from './sizes.js';

export const HIGH = 150;                       // the log presses on the wedge at most this high on average (± Ø300)
const STEEL = FY.S235 / 2, WELD = 180, PIN = 650 / 2;

/** Stress in the throat of two fillet welds of length l (or one, n = 1): pull across (σ, from M) and shear along (V). */
function weldStress({ M, V, l, a, n = 2 }) {
  const across = (6 * M) / (n * a * l * l) / Math.SQRT2, along = V / (n * a * l);
  return Math.sqrt(across ** 2 + 3 * (across ** 2 + along ** 2));
}

/** Weight (kg) of what is modelled and its middle along x. */
export function mass(b) {
  let m = 0, mx = 0;
  for (const d of everyShapes(b)) { const kg = isWood(d) ? volume(d) * 1e-9 * b.cat.density(d.group) : d.kg ?? 0; m += kg; mx += kg * d.middle[0]; }
  return { m: m + 15, x: (mx + 15 * 450) / (m + 15) };       // 15 kg of oil in the tank
}

export function strength(k) {
  const { b, s } = k, F = s.F, hw = s.h - 2 * s.tf;
  const I = (s.bf * s.h ** 3 - (s.bf - s.tw) * hw ** 3) / 12, W = (2 * I) / s.h, A = 2 * s.bf * s.tf + hw * s.tw;
  const show = (name, sigma, fmd, L = 0, deflection = 0, max = 1) => b.steelCase({ name, L, kind: 'middle', P: F, n: 1, deflection, max, sigma, fmd, ok: sigma <= fmd && deflection <= max });
  const L = s.xw - LUG.pin, M = F * (HIGH + s.h / 2);
  show('Beam between cylinder and wedge (factor 2)', M / W + F / A, STEEL, L, (M * L * L) / (8 * E_STEEL * I), L / 300);
  const Mw = F * HIGH, l = WEDGE.length;
  show('Weld of the wedge, 6 mm throat (factor 2)', weldStress({ M: Mw, V: F, l: l - 50, a: 6 }), WELD, l);
  show('Wedge above its weld (factor 2)', (6 * Mw) / (WEDGE.t * l * l), STEEL, l);
  show('Web of the beam under the front of the wedge (factor 2)', (6 * Mw) / (s.tw * l * l), STEEL, l);
  const lug = LUG.x1 - LUG.x0, Ml = F * AXIS;
  show('Weld of the cylinder lugs, 8 mm throat (factor 2)', weldStress({ M: Ml, V: F, l: lug, a: 8 }), WELD, lug);
  // the front half of the lugs pulls the flange up; the stiffener pair brings that into the web: two welds of 5 mm on each side
  const pull = (1.5 * Ml) / lug / 2;
  show('Weld of the stiffener under the lugs (factor 2)', (pull / (2 * 5 * ((s.bf - s.tw) / 2 - 16))) * Math.SQRT2, WELD, s.h);
  show('Cylinder lug at the pin (factor 2)', F / (2 * LUG.t * s.pin), STEEL, AXIS);
  // pin as a beam between the two lugs (EN 1993-1-8, 3.13)
  show('Pin of hardened steel (factor 2)', ((F / 8) * (32 + 2 * LUG.t + 8)) / ((Math.PI * s.pin ** 3) / 32), PIN, LUG.gap + 2 * LUG.t);
  // half of the log off centre: the sled wants to tip and hangs on three bolts M12 8.8 a side
  show('Bolts of the sled (factor 2)', (F * (HIGH - AXIS)) / 140 / 2 / 84, 640 / 2, 200);

  const { m, x } = mass(b), mv = k.moving, arm = mv.grip - s.axle, lift = (m * (x - s.axle)) / arm, tube = beamOf(b, '40x40x3');
  b.bending({ name: 'Steel axle Ø20 (moving over a bump)', L: mv.yw - 40 - YL - 5, t: 20, w: 20, round: true, P: (((m - lift) * 9.81) / 2) * 1.5, kind: 'cantilever', E: E_STEEL, fmd: FY.S235, limit: 50 });
  b.bending({ name: 'Handle', L: mv.handle, P: ((lift * 9.81) / 2) * 1.5, kind: 'cantilever', ...tube });
  b.bending({ name: 'Arm of the cradle (half a log of 40 kg dropped on it)', L: 290, P: 1200, kind: 'cantilever', ...tube });
  b.bending({ name: 'Long low tube (power unit)', L: s.front - s.rear - T, P: 600, ...beamOf(b, '50x50x3') });
  b.tilt({ name: 'pulling sideways on the console with 20 kg', P: 200, armLoad: k.console.top, armWeight: YL - 10, extraKg: 15, advice: 'Choose a lower machine.' });
  b.tilt({ name: 'log of 60 kg on the side guard', P: 600, armLoad: 290 - YL + 10, armWeight: YL - 10, extraKg: 15, advice: 'Choose a lower machine.' });
  return { lift, m };
}
