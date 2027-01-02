// Loads the language (address bar, earlier choice, browser) and translates the fixed texts in the HTML. Shared by the
// configurator and the gallery. See language.js for the dictionary and t().
// In the HTML: data-t (text of the element), data-t-html (content with markup), data-t-title, data-t-placeholder,
// data-t-aria (aria-label), data-t-content (meta), data-t-alt. The English text in the HTML is the key.
import { LANGUAGES, DEFAULT_LANGUAGE, chooseLanguage, setLanguage, addTexts, onMissing, currentLanguage, t } from '../language.js';
import { setLanguage as setCommon, otherwise } from './common/i18n.js';
import { migrateStorage, readSearch } from './migrate.js';
import { browserStorage, host } from './host.js';

try { migrateStorage(browserStorage()); } catch { /* private mode */ }

const STORAGE_KEY = 'buildplans.language';

let folder = '';
/** File with the texts of a design file. @param {string} file of the design, relative to designs/ */
export const textsFile = (file) => file.replace(/\//g, '-').replace(/\.js$/, '.json');
const fetchTexts = async (/** @type {string} */ f) => { const r = await fetch(folder + f, { cache: 'no-cache' }); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.json(); };

/** @type {Set<string>} design files whose texts are there */ const present = new Set();
let whole = false;
/** The texts of a design, before it is shown. When they cannot be fetched the first missing text asks for the whole dictionary. @param {string} file */
export async function loadTextsOf(file) {
  if (currentLanguage() === DEFAULT_LANGUAGE || whole || present.has(file)) return;
  try { addTexts(await fetchTexts(`${currentLanguage()}/${textsFile(file)}`)); present.add(file); } catch { /* see completeTexts */ }
}

/**
 * A text can be missing because it is in the part of another design (tools/texts.mjs): then the whole dictionary is loaded,
 * once, and `again` shows the page with it. @param {() => void} again
 */
export function completeTexts(again) {
  onMissing(() => {
    if (whole || currentLanguage() === DEFAULT_LANGUAGE) return;
    whole = true;
    fetchTexts(`${currentLanguage()}.json`).then((book) => { addTexts(book); again(); }, () => { /* then partly English */ });
  });
}

/**
 * Decides the language and loads the texts of the page from folder `map` (e.g. 'i18n/'), and those of a design. English needs none.
 * @param {string} map @param {string} [file] of a design, relative to designs/
 */
export async function loadLanguage(map, file) {
  folder = map;
  let saved = null;
  try { saved = JSON.parse(browserStorage().getItem(STORAGE_KEY) ?? 'null'); } catch { /* private mode */ }
  const requested = readSearch(location.search).language;
  const code = chooseLanguage(requested, saved, [...(host ? [host.lang] : []), ...(navigator.languages ?? [navigator.language])]);
  if (requested && requested.toLowerCase().slice(0, 2) === code) keepLanguage(code);
  let book = {}, own = {};
  if (code !== DEFAULT_LANGUAGE) {
    const texts = (/** @type {string} */ f) => fetchTexts(`${code}/${f}`).catch(() => ({}));   // then English, or completeTexts()
    [book, own] = await Promise.all([texts('common.json'), file ? texts(textsFile(file)) : {}]);
    if (file && Object.keys(own).length) present.add(file);
  }
  setLanguage(code, { book, own });
  setCommon(code); otherwise((s, vars) => t(s, vars));   // the modules in common/ look their texts up here
  document.documentElement.lang = code;
  return code;
}

/** @param {string} code */
export function keepLanguage(code) {
  try { browserStorage().setItem(STORAGE_KEY, JSON.stringify(code)); } catch { /* private mode */ }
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
