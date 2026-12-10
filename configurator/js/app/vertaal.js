// Taal laden (adresbalk, eerdere keuze, browser) en de vaste teksten in de HTML vertalen. Gedeeld door de
// configurator en de galerij. Zie taal.js voor het woordenboek en t().
//
// In de HTML: data-t (tekst van het element), data-t-html (inhoud met opmaak), data-t-title, data-t-placeholder,
// data-t-aria (aria-label), data-t-content (meta), data-t-alt. De Nederlandse tekst in de HTML is de sleutel.
import { TALEN, kiesTaal, zetTaal, huidigeTaal, t } from '../taal.js';

const OPSLAG = 'meubelconf.taal';

/**
 * Bepaalt de taal en laadt het woordenboek uit `map` (bv. 'i18n/'). Nederlands heeft geen woordenboek nodig.
 * @param {string} map
 */
export async function laadTaal(map) {
  let opgeslagen = null;
  try { opgeslagen = JSON.parse(localStorage.getItem(OPSLAG) ?? 'null'); } catch { /* privémodus */ }
  const gevraagd = new URLSearchParams(location.search).get('taal');
  const code = kiesTaal(gevraagd, opgeslagen, navigator.languages ?? [navigator.language]);
  if (gevraagd && gevraagd.toLowerCase().slice(0, 2) === code) bewaarTaal(code);
  let boek = {};
  if (code !== 'nl') {
    try { const r = await fetch(`${map}${code}.json`, { cache: 'no-cache' }); if (r.ok) boek = await r.json(); } catch { /* dan Nederlands als terugval */ }
  }
  zetTaal(code, boek);
  document.documentElement.lang = code;
  return code;
}

/** @param {string} code */
export function bewaarTaal(code) {
  try { localStorage.setItem(OPSLAG, JSON.stringify(code)); } catch { /* privémodus */ }
}

/**
 * Keuzelijst met de talen; bij een andere keuze wordt de pagina opnieuw geladen (adres en hash blijven).
 * @param {HTMLSelectElement} sel
 */
export function koppelTaalkeuze(sel) {
  sel.innerHTML = Object.entries(TALEN).map(([k, naam]) => `<option value="${k}">${naam}</option>`).join('');
  sel.value = huidigeTaal();
  sel.addEventListener('change', () => {
    bewaarTaal(sel.value);
    const u = new URL(location.href);
    if (u.searchParams.has('taal')) { u.searchParams.delete('taal'); location.replace(u.toString()); } else location.reload();
  });
}

/** Vertaalt de vaste teksten onder root (de Nederlandse tekst wordt bewaard, dus herhalen kan). @param {ParentNode} root */
export function vertaalDom(root = document) {
  for (const el of /** @type {NodeListOf<HTMLElement>} */ (root.querySelectorAll('[data-t]'))) {
    el.dataset.t ||= el.textContent.trim();
    el.textContent = t(el.dataset.t);
  }
  for (const el of /** @type {NodeListOf<HTMLElement>} */ (root.querySelectorAll('[data-t-html]'))) {
    el.dataset.tHtml ||= el.innerHTML.trim();
    el.innerHTML = t(el.dataset.tHtml);
  }
  for (const [attr, naam] of [['tTitle', 'title'], ['tPlaceholder', 'placeholder'], ['tAria', 'aria-label'], ['tContent', 'content'], ['tAlt', 'alt']]) {
    const sel = `[data-${attr.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())}]`;
    for (const el of /** @type {NodeListOf<HTMLElement>} */ (root.querySelectorAll(sel))) {
      el.dataset[attr] ||= el.getAttribute(naam) ?? '';
      el.setAttribute(naam, t(el.dataset[attr]));
    }
  }
}
