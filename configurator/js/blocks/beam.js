// Beams and structural screws: shared rules for the large designs (carport, greenhouse, garden house).

import { bendingStrength, creep, elasticity, GAMMA_D, ROUND, shopGrade } from '../core/strength.js';

/** Longest length for sale (5400) minus sawing loss. */
export const MAXL = 5390;
// FMD: C24 under snow in service class 3 (24 × 0.65 / 1.3 = 12); a shelf passes its own value
const FMD = 12;

/** Options of fits() for furniture (load factor × 0.83): grade from the shop, kmod and creep for the duration; outdoors in the rain. */
export const furniture = (t, w, { duration = 'short', outdoor = false } = {}) => {
  const serviceClass = outdoor ? 3 : 1, creepF = creep(duration, serviceClass);
  return { grade: shopGrade(t, w, outdoor), fmd: bendingStrength({ t, w, duration, serviceClass, outdoor }) / GAMMA_D.low, creepF, deflLimit: creepF > 1 ? 150 : 200 };
};

/** Options of fits() for a permanent load indoors (books, boxes). */
export const lasting = (t, w) => furniture(t, w, { duration: 'long' });

/** Structural screw for a length: 5 mm up to 120, 6 mm up to 200, 8 mm above. */
export const kskr = (L) => (L <= 120 ? 'structuralScrew5' : L <= 200 ? 'structuralScrew6' : 'structuralScrew8');

/** Does a beam (t high, w wide) carry line load q (N/mm) over L? Same rule as b.bending (point load equivalent); g = γ on the load. */
export function fits(t, w, L, q, g = 1.5, { grade = 'C24', fmd = FMD, creepF = 1, deflLimit = 200, round = false } = {}) {
  const Pq = 0.625 * q * L, M = (Pq * L) / 4, shape = round ? ROUND : 1, sig = (g * M) / ((shape * w * t * t) / 6);
  const d = (Pq * L ** 3) / (48 * elasticity({ t, w, grade }) * ((shape * w * t ** 3) / 12)) * creepF;
  return sig <= fmd && d <= Math.max(2, L / deflLimit);
}

/** Largest span of a beam (t high, w wide) under line load q (N/mm), in steps of 50 mm. */
export function maxField(t, w, q) {
  let L = 600;
  while (L < 8000 && fits(t, w, L + 50, q)) L += 50;
  return L;
}
