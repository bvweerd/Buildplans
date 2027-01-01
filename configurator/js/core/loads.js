// Loads on small buildings, after SS-EN 1991 with the Swedish choices of BFS 2024:6 (Boverket): snow, wind, uplift,
// footings and the thrust of a gable roof. Characteristic values in kN, kN/m² and m unless a name says otherwise.
// Sources, worked examples and boundary cases: tests/strength.test.mjs. Indicative: a structural engineer decides.
import { rad } from './geo.js';

/** Partial factors: variable load, permanent load unfavourable and favourable (BFS 2024:6 table 3:1, safety class 3). */
export const GAMMA = { q: 1.5, g: 1.2, gFav: 0.9 };

/** Net pressure coefficients on a closed building: wall (cpe,10 +0.8, cpi −0.3) and roof (average −0.7, cpi +0.2). */
export const CP = { wall: 1.1, roof: 0.9, canopy: 1.3 };

/** Snow shape factor of a roof without snow guards (EN 1991-1-3 table 5.2). */
export const snowShape = (pitch) => (pitch <= 30 ? 0.8 : pitch >= 60 ? 0 : (0.8 * (60 - pitch)) / 30);

/**
 * Shape factor of a low roof against a higher building: drift by wind (EN 1991-1-3 5.3.6, without sliding), at most 4.
 * b1: depth of the higher building, b2: depth of the low roof, h: height difference (m), sk in kN/m².
 */
export const driftShape = ({ b1 = 10, b2, h, sk }) => Math.min(4, Math.max(0.8, Math.min((b1 + b2) / (2 * h), (2 * h) / sk)));

/** Design uplift (kN) on a roof area (m²) with its own weight g (kN/m²) working against it; never below 0. */
export const uplift = ({ qp, cp, area, g }) => Math.max(0, (GAMMA.q * qp * cp - GAMMA.gFav * g) * area);

/**
 * Design uplift (kN) of the wind on the row of footings on the windward side of a house with a gable roof, tipping about the other row
 * (EN 1991-1-4): 1.3 on both long walls together, 0.5 on the height of the roof, suction 0.7 on the roof and 0.6 under the overhang.
 * L, D, ov: length, depth, overhang; lever: between the outer rows; zTop: top of the walls; rise of the roof (all m); G: weight (kN)
 * that stands on the outer rows, carried half by each.
 */
export const houseUplift = ({ qp, L, D, ov, lever, zTop, rise, G }) => {
  const q = GAMMA.q * qp * L, tip = q * (1.3 * zTop ** 2 / 2 + 0.5 * rise * (zTop + rise / 2)), up = q * (0.7 * (D + 2 * ov) * lever / 2 + 0.6 * ov * (lever + ov / 2));
  return Math.max(0, (tip + up) / lever - GAMMA.gFav * G / 2);
};

/** Design resistance (kN) of the two screws 6 mm, 60 mm deep in the end grain of a stud (k_ax 0.3, wind: k_mod 0.9), and of the two of 8 mm, 50 mm deep, from a tie into a double top rail. */
export const STUD_END = 1.7, TIE_SCREWS = 4;

/** Design uplift (kN) one angle bracket 70 with all its anchor screws 5 × 35 takes: 4 screws in withdrawal, a third for the lever of the leg. */
export const BRACKET = 2;

/** Ground pressure we allow without a survey (kN/m²): firm sand, gravel or moraine; soft clay carries less. */
export const GROUND = 100;
/** Side (mm, rounded up to 50) of a square footing that spreads load N (kN, characteristic) over the ground. */
export const footingSide = (N) => Math.ceil((Math.sqrt(N / GROUND) * 1000) / 50) * 50;
/** Concrete (kg) that holds down a design uplift U (kN). */
export const ballast = (U) => Math.ceil((U / GAMMA.gFav / 9.81) * 100) * 10;

/**
 * A footing ø200 down to `depth` (m): side (mm) of its foot for the load N and the design uplift U (kN), what it has to weigh with
 * the soil on it (kg), and the bags of 25 kg it takes. Against uplift, or wider than a slab of 400 mm, the foot is cast as one piece
 * with the tube, 100 mm thick; otherwise the tube stands on a paving slab.
 */
export function footing({ N, U = 0, depth = 1.1, least = 300 }) {
  const tube = 0.0314, kg = ballast(U), m2 = (/** @type {number} */ s) => (s / 1000) ** 2;
  const holds = (/** @type {number} */ s) => 2300 * (tube * (depth - 0.1) + m2(s) * 0.1) + 1600 * (m2(s) - tube) * (depth - 0.1);
  let side = Math.max(least, footingSide(N));
  while (holds(side) < kg) side += 50;
  const cast = U > 0 || side > 400;
  return { side, kg, cast, bags: Math.ceil((tube * (depth + 0.05) + (cast ? m2(side) * 0.1 : 0)) * 87) };
}

/** Design resistance (kN) of n bolts M10 in a row, single shear, 45 mm C24 (EN 1995-1-1 8.2.2, service class 2, snow). */
export const boltsM10 = (n, spacing = 100) => 2.96 * (n === 1 ? 1 : Math.min(n, n ** 0.9 * (spacing / 130) ** 0.25));

/** Design tension (kN) in the tie of a pair of rafters: q in kN/m on plan, span and rise in m. */
export const tieForce = ({ q, span, rise }) => (q * span * span) / (8 * rise);

/** Design load on the rafters (kN/m on plan): snow and own weight of the roof (kN/m²), spacing in m. */
export const rafterLoad = ({ sk, pitch, g, spacing }) => (GAMMA.q * snowShape(pitch) * sk + (GAMMA.g * g) / Math.cos(rad(pitch))) * spacing;
