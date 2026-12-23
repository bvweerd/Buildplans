// Loads the language (address bar, earlier choice, browser) and translates the fixed texts in the HTML. Shared by the
// configurator and the gallery. See language.js for the dictionary and t().
// In the HTML: data-t (text of the element), data-t-html (content with markup), data-t-title, data-t-placeholder,
// data-t-aria (aria-label), data-t-content (meta), data-t-alt. The English text in the HTML is the key.
import { LANGUAGES, DEFAULT_LANGUAGE, chooseLanguage, setLanguage, currentLanguage, t } from '../language.js';
import { migrateStorage, readSearch } from './migrate.js';

try { migrateStorage(localStorage); } catch { /* private mode */ }

const STORAGE_KEY = 'buildplans.language';

/**
 * Decides the language and loads its dictionary from folder `map` (e.g. 'i18n/'). English needs no dictionary.
 * @param {string} map
 */
export async function loadLanguage(map) {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null'); } catch { /* private mode */ }
  const requested = readSearch(location.search).language;
  const code = chooseLanguage(requested, saved, navigator.languages ?? [navigator.language]);
  if (requested && requested.toLowerCase().slice(0, 2) === code) keepLanguage(code);
  let book = {};
  if (code !== DEFAULT_LANGUAGE) {
    try { const r = await fetch(`${map}${code}.json`, { cache: 'no-cache' }); if (r.ok) book = await r.json(); } catch { /* then English */ }
  }
  setLanguage(code, book);
  document.documentElement.lang = code;
  return code;
}

/** @param {string} code */
export function keepLanguage(code) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(code)); } catch { /* private mode */ }
}

/**
 * Select list with the languages; another choice loads the page again (address and hash stay).
 * @param {HTMLSelectElement} sel
 */
export function coupleLanguageChoice(sel) {
  sel.innerHTML = Object.entries(LANGUAGES).map(([k, name]) => `<option value="${k}">${name}</option>`).join('');
  sel.value = currentLanguage();
  sel.addEventListener('change', () => {
    keepLanguage(sel.value);
    const u = new URL(location.href);
    if (readSearch(u.search).language) { u.searchParams.delete('lang'); u.searchParams.delete('taal'); history.replaceState(history.state, '', u); }
    location.reload();   // keeps history.state: the project that is open
  });
}

/** Translates the fixed texts under root (the English text is kept, so it can be repeated). @param {ParentNode} root */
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
