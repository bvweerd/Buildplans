// Balken en constructieschroeven: gedeelde rekenregels voor de grote ontwerpen (overkapping, kas, tuinhuis).

/** Langste koopbare lengte (5400) min afkortverlies. */
export const MAXL = 5390;
const E = 9000, FMD = 12;

/** Constructieschroef bij een lengte: 5 mm tot 120, 6 mm tot 200, daarboven 8 mm. */
export const kskr = (L) => (L <= 120 ? 'konstruktionsskruv5' : L <= 200 ? 'konstruktionsskruv6' : 'konstruktionsskruv8');

/** Past een balk (t hoog, w breed) bij lijnlast q (N/mm) over L? Zelfde rekenregel als b.buiging (puntlast-equivalent); g = γ op de last. */
export function past(t, w, L, q, g = 1.5) {
  const Pq = 0.625 * q * L, M = (Pq * L) / 4, sig = (g * M) / ((w * t * t) / 6);
  const d = (Pq * L ** 3) / (48 * E * ((w * t ** 3) / 12));
  return sig <= FMD && d <= Math.max(2, L / 200);
}

/** Grootste veld voor een balk (t hoog, w breed) bij lijnlast q (N/mm), in stappen van 50 mm. */
export function maxVeld(t, w, q) {
  let L = 600;
  while (L < 8000 && past(t, w, L + 50, q)) L += 50;
  return L;
}
