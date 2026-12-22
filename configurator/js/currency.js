// Bedragen tonen in kronen of euro. Alle prijzen in de catalogus zijn in SEK (incl. moms);
// euro wordt omgerekend met een instelbare, indicatieve wisselkoers. Cijfergroepen volgen de taal (taal.js).
import { currentLanguage } from './language.js';

export const DEFAULT_VALUE_RATE = 11.0;          // SEK per EUR (indicatief, december 2026 – pas aan in de UI)
let currency = 'SEK', rate = DEFAULT_VALUE_RATE;

export function setCurrency(v, k) { currency = v === 'EUR' ? 'EUR' : 'SEK'; if (k > 0) rate = k; }
export const currentCurrency = () => ({ currency, rate });

/**
 * Bedrag (in SEK) als tekst in de gekozen valuta; met `instelling` een vaste valuta en koers in plaats van de keuze
 * in de configurator (reproduceerbare tekeningen).
 * @param {number} sek @param {{ currency: string, rate: number }} [setting]
 */
export function money(sek, setting = { currency, rate }) {
  if (setting.currency === 'EUR') {
    const e = sek / setting.rate;
    return `€ ${e.toLocaleString(({ en: 'en-GB', sv: 'sv-SE' })[currentLanguage()] ?? 'nl-NL', { minimumFractionDigits: Math.abs(e) < 100 ? 2 : 0, maximumFractionDigits: Math.abs(e) < 100 ? 2 : 0 })}`;
  }
  return `${Math.round(sek).toLocaleString(currentLanguage() === 'en' ? 'en-GB' : 'sv-SE')} kr`;
}
