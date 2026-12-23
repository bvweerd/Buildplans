// Design strength of timber in bending, after EN 1995-1-1 with the partial factors of BFS 2024:6 (Boverket).
// Sources and hand calculations: tests/strength.test.mjs. Indicative: a structural engineer decides.

/** Characteristic bending strength fm,k (N/mm²), EN 338. Ungraded and unknown timber counts as C14. */
export const FMK = { C14: 14, C18: 18, C24: 24 };
/** Mean modulus of elasticity E0,mean (N/mm²), EN 338: for the deflection. */
export const E_MEAN = { C14: 7000, C18: 9000, C24: 11000 };
/** Partial factor for solid timber. */
const GAMMA_M = 1.3;
/** kmod for solid timber (EN 1995-1-1 table 3.1), by service class (1 and 2 are equal) and load duration. */
const KMOD = {
  2: { permanent: 0.6, long: 0.7, medium: 0.8, short: 0.9 },
  3: { permanent: 0.5, long: 0.55, medium: 0.65, short: 0.7 },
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

/**
 * E in N/mm² of the strength class: the given grade, otherwise the one to expect in the shop for this section.
 * @param {{t: number, w: number, grade?: string, outdoor?: boolean}} o
 */
export const elasticity = ({ t, w, grade, outdoor = false }) => E_MEAN[grade ?? shopGrade(t, w, outdoor)];

/** Factor on the deflection for creep; only for loads that stay (long and permanent). */
export const creep = (duration, serviceClass) => (duration === 'long' || duration === 'permanent' ? 1 + KDEF[serviceClass] : 1);
