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

/** Ground pressure we allow without a survey (kN/m²): firm sand, gravel or moraine; soft clay carries less. */
export const GROUND = 100;
/** Side (mm, rounded up to 50) of a square footing that spreads load N (kN, characteristic) over the ground. */
export const footingSide = (N) => Math.ceil((Math.sqrt(N / GROUND) * 1000) / 50) * 50;
/** Concrete (kg) that holds down a design uplift U (kN). */
export const ballast = (U) => Math.ceil((U / GAMMA.gFav / 9.81) * 100) * 10;

/** Design resistance (kN) of n bolts M10 in a row, single shear, 45 mm C24 (EN 1995-1-1 8.2.2, service class 2, snow). */
export const boltsM10 = (n, spacing = 100) => 2.96 * (n === 1 ? 1 : Math.min(n, n ** 0.9 * (spacing / 130) ** 0.25));

/** Design tension (kN) in the tie of a pair of rafters: q in kN/m on plan, span and rise in m. */
export const tieForce = ({ q, span, rise }) => (q * span * span) / (8 * rise);

/** Design load on the rafters (kN/m on plan): snow and own weight of the roof (kN/m²), spacing in m. */
export const rafterLoad = ({ sk, pitch, g, spacing }) => (GAMMA.q * snowShape(pitch) * sk + (GAMMA.g * g) / Math.cos(rad(pitch))) * spacing;
