// Balken en constructieschroeven: gedeelde rekenregels voor de grote ontwerpen (overkapping, kas, tuinhuis).

import { bendingStrength, creep, GAMMA_D } from '../core/strength.js';

/** Langste koopbare lengte (5400) min afkortverlies. */
export const MAXL = 5390;
// FMD: C24 onder sneeuw in klimaatklasse 3 (24 × 0,65 / 1,3 = 12); een legplank geeft zijn eigen waarde mee
const E = 9000, FMD = 12;

/** Opties van past() voor een blijvende last binnen (boeken, dozen): kmod en kruip van lange duur. */
export const lasting = (t, w) => ({ fmd: bendingStrength({ t, w, duration: 'long' }) / GAMMA_D.low, creepF: creep('long', 1), deflLimit: 150 });

/** Constructieschroef bij een lengte: 5 mm tot 120, 6 mm tot 200, daarboven 8 mm. */
export const kskr = (L) => (L <= 120 ? 'structuralScrew5' : L <= 200 ? 'structuralScrew6' : 'structuralScrew8');

/** Past een balk (t hoog, w breed) bij lijnlast q (N/mm) over L? Zelfde rekenregel als b.buiging (puntlast-equivalent); g = γ op de last. */
export function fits(t, w, L, q, g = 1.5, { fmd = FMD, creepF = 1, deflLimit = 200 } = {}) {
  const Pq = 0.625 * q * L, M = (Pq * L) / 4, sig = (g * M) / ((w * t * t) / 6);
  const d = (Pq * L ** 3) / (48 * E * ((w * t ** 3) / 12)) * creepF;
  return sig <= fmd && d <= Math.max(2, L / deflLimit);
}

/** Grootste veld voor een balk (t hoog, w breed) bij lijnlast q (N/mm), in stappen van 50 mm. */
export function maxField(t, w, q) {
  let L = 600;
  while (L < 8000 && fits(t, w, L + 50, q)) L += 50;
  return L;
}
