// Design strength of timber in bending, after EN 1995-1-1 with the partial factors of BFS 2024:6 (Boverket).
// Sources and hand calculations: tests/strength.test.mjs. Indicative: a structural engineer decides.

/** Characteristic bending strength fm,k (N/mm²), EN 338. Ungraded and unknown timber counts as C14. */
export const FMK = { C14: 14, C18: 18, C24: 24 };
/** Characteristic strength along the grain in tension ft,0,k and compression fc,0,k (N/mm²), EN 338. */
export const FTK = { C14: 7.2, C18: 10, C24: 14.5 }, FCK = { C14: 16, C18: 18, C24: 21 };
/** Mean modulus of elasticity E0,mean (N/mm²), EN 338: for the deflection. */
export const E_MEAN = { C14: 7000, C18: 9000, C24: 11000 };
/** Partial factor for solid timber. */
const GAMMA_M = 1.3;
/** kmod for solid timber (EN 1995-1-1 table 3.1), by service class (1 and 2 are equal) and load duration. */
const KMOD = {
  2: { permanent: 0.6, long: 0.7, medium: 0.8, short: 0.9, instantaneous: 1.1 },
  3: { permanent: 0.5, long: 0.55, medium: 0.65, short: 0.7, instantaneous: 0.9 },
};
/** kdef for solid timber (EN 1995-1-1 table 3.2): creep under a lasting load. */
const KDEF = { 1: 0.6, 2: 0.8, 3: 2.0 };
/** Safety class factor on the load (BFS 2024:6 chapter 3 section 2): 1 = low (furniture near the ground), 3 = high. */
export const GAMMA_D = { low: 0.83, high: 1 };

/** Strength class to expect in the shop: graded structural timber from 45 × 95 (preserved: from 45 × 145), else C14. */
export function shopGrade(t, w, outdoor) {
  const small = Math.min(t, w), large = Math.max(t, w);
  return small >= 44 && large >= (outdoor ? 145 : 95) ? 'C24' : 'C14';
}

/**
 * fm,d in N/mm²: t = depth in the direction of bending (size factor kh below 150 mm).
 * @param {{t: number, w: number, grade?: string, duration?: string, serviceClass?: number, outdoor?: boolean}} o
 */
export function bendingStrength({ t, w, grade, duration = 'short', serviceClass = 1, outdoor = false }) {
  const kh = Math.min(1.3, Math.max(1, (150 / t) ** 0.2));
  return (FMK[grade ?? shopGrade(t, w, outdoor)] * kh * KMOD[serviceClass === 3 ? 3 : 2][duration]) / GAMMA_M;
}

/** ft,0,d and fc,0,d in N/mm² along the grain; w = the larger side of the section (kh in tension below 150 mm). */
export function axialStrength({ w, grade = 'C14', duration = 'short', serviceClass = 1 }) {
  const k = KMOD[serviceClass === 3 ? 3 : 2][duration] / GAMMA_M;
  return { tension: FTK[grade] * Math.min(1.3, Math.max(1, (150 / w) ** 0.2)) * k, compression: FCK[grade] * k };
}

/**
 * E in N/mm² of the strength class: the given grade, otherwise the one to expect in the shop for this section.
 * @param {{t: number, w: number, grade?: string, outdoor?: boolean}} o
 */
export const elasticity = ({ t, w, grade, outdoor = false }) => E_MEAN[grade ?? shopGrade(t, w, outdoor)];

/** Second moment of area and section modulus as a share of the square round it: a round rod 3π/16 (0.59). */
export const ROUND = (3 * Math.PI) / 16;

/** Factor on the deflection for creep; only for loads that stay (long and permanent). */
export const creep = (duration, serviceClass) => (duration === 'long' || duration === 'permanent' ? 1 + KDEF[serviceClass] : 1);

/**
 * Bite (mm) a screw of this diameter needs in a part of this thickness: 4·d in timber, 3·d in a board under 30 mm, whose other
 * face has to stay whole (point ≥ 6 mm below it).
 */
export const biteNeeded = (d, thick) => (thick >= 30 ? 4 * d : Math.min(3 * d, Math.max(0, thick - 6)));
