// Standaardkussens bij banken: een rij zitkussens (+ rugkussens) in 3D en in de bestellijst.
// Werkt met een afbeelding van lokale coördinaten naar de wereld, zodat ook gedraaide zitvlakken
// (hoekbank) en schuine ruggen (tuinbank, schommelbank) kunnen.
import { norm } from '../core/geo.js';

export const MARKS = {
  ikea: { name: 'IKEA FRÖSÖN/DUVHOLMEN', seat: [620, 620, 100], back: [620, 440, 140], idSeat: 'ikea_seatCushion', idBack: 'ikea_backCushion' },
};

export const cushionParameter = (defaultValue = 'none') => ({
  id: 'cushions', label: 'Cushions', group: 'Dimensions', type: 'choice', defaultValue,
  options: [{ value: 'none', label: 'none' }, ...Object.entries(MARKS).map(([value, m]) => ({ value, label: `${m.name} ${m.seat[0] / 10} × ${m.seat[1] / 10} (+ back ${m.back[0] / 10} × ${m.back[1] / 10})` }))],
});

/**
 * Rij kussens langs een zitting.
 *   lengte: beschikbare lengte (mm) langs u · diepte: beschikbare zitdiepte vanaf de voorkant
 *   zit(u, v): wereldpunt op de bovenkant zitting (u langs de bank vanaf het begin, v vanaf de voorkant naar achter)
 *   rug(u, s): wereldpunt op de voorkant van de rug, s langs de rug omhoog vanaf de zitting (optioneel)
 *   nRug: normaal van de rug naar voren (wereld) · as: lengterichting (wereld)
 * Geeft het aantal kussens terug.
 */
export function cushionRow(b, { mark = 'ikea', length, depth, seat, back = null, nBack = null, as, label = '' }) {
  const m = MARKS[mark];
  if (!m) return 0;
  // kussens mogen samen 40 mm breder zijn dan de zitting (ze drukken iets in); dan worden ze 1–2 cm smaller getekend
  const [kb0, kd, kh] = m.seat, n = Math.floor((length + 40) / kb0);
  if (n < 1) return 0;
  const kb = Math.min(kb0, (length - 4) / n);
  if (depth < kd - 40) b.message('warning', `Seat ${Math.round(depth)} mm deep: the ${kd / 10} cm cushions stick out ${Math.round(kd - depth)} mm at the front.`);
  const u0 = (length - n * kb) / 2, d = Math.min(kd, Math.max(depth, kd - 40));
  for (let i = 0; i < n; i++) {
    const a = u0 + i * kb + 3, c = a + kb - 6;
    b.cladding({ name: 'Seat cushion', poly: [seat(a, 0), seat(c, 0), seat(c, d), seat(a, d)], n: [0, 0, 1], as, t: kh, colour: '#c9c1ad', kg: 1.5 });
    if (back) {
      const s0 = kh + 20, s1 = s0 + m.back[1];
      b.cladding({ name: 'Back cushion', poly: [back(a, s0), back(c, s0), back(c, s1), back(a, s1)], n: norm(nBack), as, t: m.back[2], colour: '#bfb7a2', kg: 1.0 });
    }
  }
  b.article(m.idSeat, n, `${m.name}${label ? ' – ' + label : ''}`);
  if (back) b.article(m.idBack, n, `${m.name}${label ? ' – ' + label : ''}`);
  return n;
}
