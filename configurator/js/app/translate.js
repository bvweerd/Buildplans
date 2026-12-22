// Taal laden (adresbalk, eerdere keuze, browser) en de vaste teksten in de HTML vertalen. Gedeeld door de
// configurator en de galerij. Zie taal.js voor het woordenboek en t().
//
// In de HTML: data-t (tekst van het element), data-t-html (inhoud met opmaak), data-t-title, data-t-placeholder,
// data-t-aria (aria-label), data-t-content (meta), data-t-alt. De Nederlandse tekst in de HTML is de sleutel.
import { LANGUAGES, DEFAULT_LANGUAGE, chooseLanguage, setLanguage, currentLanguage, t } from '../language.js';
import { migrateStorage, readSearch } from './migrate.js';

try { migrateStorage(localStorage); } catch { /* private mode */ }

const STORAGE_KEY = 'buildplans.language';

/**
 * Bepaalt de taal en laadt het woordenboek uit `map` (bv. 'i18n/'). Nederlands heeft geen woordenboek nodig.
 * @param {string} map
 */
export async function loadLanguage(map) {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null'); } catch { /* privémodus */ }
  const requested = readSearch(location.search).language;
  const code = chooseLanguage(requested, saved, navigator.languages ?? [navigator.language]);
  if (requested && requested.toLowerCase().slice(0, 2) === code) keepLanguage(code);
  let book = {};
  if (code !== DEFAULT_LANGUAGE) {
    try { const r = await fetch(`${map}${code}.json`, { cache: 'no-cache' }); if (r.ok) book = await r.json(); } catch { /* dan Nederlands als terugval */ }
  }
  setLanguage(code, book);
  document.documentElement.lang = code;
  return code;
}

/** @param {string} code */
export function keepLanguage(code) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(code)); } catch { /* privémodus */ }
}

/**
 * Keuzelijst met de talen; bij een andere keuze wordt de pagina opnieuw geladen (adres en hash blijven).
 * @param {HTMLSelectElement} sel
 */
export function coupleLanguageChoice(sel) {
  sel.innerHTML = Object.entries(LANGUAGES).map(([k, name]) => `<option value="${k}">${name}</option>`).join('');
  sel.value = currentLanguage();
  sel.addEventListener('change', () => {
    keepLanguage(sel.value);
    const u = new URL(location.href);
    if (readSearch(u.search).language) { u.searchParams.delete('lang'); u.searchParams.delete('taal'); location.replace(u.toString()); } else location.reload();
  });
}

/** Vertaalt de vaste teksten onder root (de Nederlandse tekst wordt bewaard, dus herhalen kan). @param {ParentNode} root */
export function translateDom(root = document) {
  for (const el of /** @type {NodeListOf<HTMLElement>} */ (root.querySelectorAll('[data-t]'))) {
    el.dataset.t ||= el.textContent.trim();
    el.textContent = t(el.dataset.t);
  }
  for (const el of /** @type {NodeListOf<HTMLElement>} */ (root.querySelectorAll('[data-t-html]'))) {
    el.dataset.tHtml ||= el.innerHTML.trim();
    el.innerHTML = t(el.dataset.tHtml);
  }
  for (const [attr, name] of [['tTitle', 'title'], ['tPlaceholder', 'placeholder'], ['tAria', 'aria-label'], ['tContent', 'content'], ['tAlt', 'alt']]) {
    const sel = `[data-${attr.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())}]`;
    for (const el of /** @type {NodeListOf<HTMLElement>} */ (root.querySelectorAll(sel))) {
      el.dataset[attr] ||= el.getAttribute(name) ?? '';
      el.setAttribute(name, t(el.dataset[attr]));
    }
  }
}
