// Tabs Werktekening en Handleiding: de SVG-bladen in een omhulsel. Zuiver: svg's → html.
import { t } from '../markup.js';

/** @param {string[]} svgs */
export const drawingHtml = (svgs) => svgs.map((s) => `<div class="page">${s}</div>`).join('');

/** @param {string[]} svgs */
export const manualHtml = (svgs) => svgs.length
  ? svgs.map((s) => `<div class="page a4">${s}</div>`).join('')
  : `<p class="hint">${t('No instructions: this configuration cannot be built.')}</p>`;
