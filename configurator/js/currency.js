// Shows amounts in kronor or euros. All prices in the catalogue are in SEK (incl. VAT); euros use an adjustable, indicative
// rate. Digit grouping follows the language (language.js).
import { currentLanguage } from './language.js';

export const DEFAULT_VALUE_RATE = 11.0;          // SEK per EUR (indicative, December 2026 – adjustable in the UI)
let currency = 'SEK', rate = DEFAULT_VALUE_RATE;

export function setCurrency(v, k) { currency = v === 'EUR' ? 'EUR' : 'SEK'; if (k > 0) rate = k; }
export const currentCurrency = () => ({ currency, rate });

/**
 * Amount (in SEK) as text in the chosen currency; with `setting` a fixed currency and rate instead of the choice in the
 * configurator (reproducible drawings).
 * @param {number} sek @param {{ currency: string, rate: number }} [setting]
 */
export function money(sek, setting = { currency, rate }) {
  if (setting.currency === 'EUR') {
    const e = sek / setting.rate;
    return `€ ${e.toLocaleString(({ en: 'en-GB', sv: 'sv-SE' })[currentLanguage()] ?? 'nl-NL', { minimumFractionDigits: Math.abs(e) < 100 ? 2 : 0, maximumFractionDigits: Math.abs(e) < 100 ? 2 : 0 })}`;
  }
  return `${Math.round(sek).toLocaleString(currentLanguage() === 'en' ? 'en-GB' : 'sv-SE')} kr`;
}
