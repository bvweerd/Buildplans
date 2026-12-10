// Tabs Werktekening en Handleiding: de SVG-bladen in een omhulsel. Zuiver: svg's → html.
import { t } from '../opmaak.js';

/** @param {string[]} svgs */
export const tekeningHtml = (svgs) => svgs.map((s) => `<div class="blad">${s}</div>`).join('');

/** @param {string[]} svgs */
export const handleidingHtml = (svgs) => svgs.length
  ? svgs.map((s) => `<div class="blad a4">${s}</div>`).join('')
  : `<p class="hint">${t('Geen handleiding: deze configuratie kan niet gebouwd worden.')}</p>`;
