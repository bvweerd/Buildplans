// Bedragen tonen in kronen of euro. Alle prijzen in de catalogus zijn in SEK (incl. moms);
// euro wordt omgerekend met een instelbare, indicatieve wisselkoers. Cijfergroepen volgen de taal (taal.js).
import { huidigeTaal } from './taal.js';

export const STANDAARD_KOERS = 11.0;          // SEK per EUR (indicatief, december 2026 – pas aan in de UI)
let valuta = 'SEK', koers = STANDAARD_KOERS;

export function zetValuta(v, k) { valuta = v === 'EUR' ? 'EUR' : 'SEK'; if (k > 0) koers = k; }
export const huidigeValuta = () => ({ valuta, koers });

/**
 * Bedrag (in SEK) als tekst in de gekozen valuta; met `instelling` een vaste valuta en koers in plaats van de keuze
 * in de configurator (reproduceerbare tekeningen).
 * @param {number} sek @param {{ valuta: string, koers: number }} [instelling]
 */
export function geld(sek, instelling = { valuta, koers }) {
  if (instelling.valuta === 'EUR') {
    const e = sek / instelling.koers;
    return `€ ${e.toLocaleString(({ en: 'en-GB', sv: 'sv-SE' })[huidigeTaal()] ?? 'nl-NL', { minimumFractionDigits: Math.abs(e) < 100 ? 2 : 0, maximumFractionDigits: Math.abs(e) < 100 ? 2 : 0 })}`;
  }
  return `${Math.round(sek).toLocaleString(huidigeTaal() === 'en' ? 'en-GB' : 'sv-SE')} kr`;
}
