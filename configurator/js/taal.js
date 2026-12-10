// Taal van de UI (Engels, Nederlands, Zweeds). Code, model en ontwerpen blijven Nederlands: de Nederlandse tekst is
// de sleutel in het woordenboek (configurator/i18n/<taal>.json), zoals bij gettext. Vertalen gebeurt pas bij het tonen
// (uitvoer/, app/, galerij); zo blijven de logica op namen, de controle en de snapshot onaangeroerd.
//
//   t('Zaaglijst')                         → 'Cut list'
//   t('{n} onderdelen', { n: 12 })         → '12 parts'        (sjabloon met benoemde plaatshouders)
//   t('Plankrijen (145 mm per rij)')       → 'Plank rows (145 mm per row)'  via de sleutel 'Plankrijen ({0} mm per rij)'
//
// Zonder vertaling komt de Nederlandse tekst terug en wordt hij genoteerd (ontbrekend()). Standaard staat de taal op
// 'nl' met een leeg woordenboek, zodat de tools (snapshot, check) precies de Nederlandse uitvoer zien.

/** De talen van de UI, met hun naam in de eigen taal. */
export const TALEN = { en: 'English', nl: 'Nederlands', sv: 'Svenska' };
/** Taal als de browser geen van de talen hierboven vraagt. */
export const STANDAARD_TAAL = 'en';

let taal = 'nl';
/** @type {Record<string, string>} */
let boek = {};
const ontbreekt = new Set();

/**
 * Zet de taal en het woordenboek. Het woordenboek mag in secties staan ({ ui: {...}, ontwerpen: {...} }).
 * @param {string} code @param {Record<string, any>} [woordenboek]
 */
export function zetTaal(code, woordenboek = {}) {
  taal = code in TALEN ? code : 'nl';
  boek = plat(woordenboek);
  ontbreekt.clear();
}
export const huidigeTaal = () => taal;
/** Teksten die bij het tonen geen vertaling hadden (voor tools/vertaling.mjs en de console). */
export const ontbrekend = () => [...ontbreekt];

/** @param {Record<string, any>} w @returns {Record<string, string>} */
function plat(w) {
  const uit = {};
  for (const [k, v] of Object.entries(w ?? {})) {
    if (k.startsWith('//')) continue;
    if (v && typeof v === 'object') Object.assign(uit, plat(v));
    else if (typeof v === 'string' && v) uit[k] = v;
  }
  return uit;
}

/**
 * Kiest de taal: ?taal= in de adresbalk, dan de eerder gekozen taal, dan de talen van de browser, anders Engels.
 * @param {string | null | undefined} gevraagd @param {string | null | undefined} opgeslagen @param {readonly string[]} [browser]
 */
export function kiesTaal(gevraagd, opgeslagen, browser = []) {
  for (const c of [gevraagd, opgeslagen, ...browser]) {
    const k = String(c ?? '').toLowerCase().slice(0, 2);
    if (k in TALEN) return k;
  }
  return STANDAARD_TAAL;
}

/**
 * Vertaalt een Nederlandse tekst; met vars worden {naam} in het resultaat ingevuld.
 * @param {any} tekst @param {Record<string, any>} [vars]
 * @returns {string}
 */
export function t(tekst, vars) {
  if (tekst == null || tekst === '') return '';
  const s = String(tekst);
  const uit = taal === 'nl' || !/\p{L}/u.test(s) ? s : opzoeken(s);
  return vars ? uit.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : uit;
}

const GETAL = /\d+(?:[.,]\d+)?/g;

/** @param {string} s */
function opzoeken(s) {
  const hit = boek[s];
  if (hit) return hit;
  // getallen als {0}, {1}, … (maten en aantallen in teksten uit het model)
  const getallen = [];
  const sleutel = s.replace(GETAL, (g) => `{${getallen.push(g) - 1}}`);
  if (getallen.length && boek[sleutel]) return boek[sleutel].replace(/\{(\d+)\}/g, (m, i) => (getallen[i] != null ? getalTekst(getallen[i]) : m));
  ontbreekt.add(s);
  return s;
}

/** Decimaalteken van een getal in een (Nederlandse) tekst naar de huidige taal. @param {string} g */
const getalTekst = (g) => (taal === 'en' ? g.replace(/(\d),(\d)/, '$1.$2') : g);

/** Decimaalteken van de taal (komma in het Nederlands en Zweeds). @param {number|string} x */
export const dec = (x) => (taal === 'en' ? String(x) : String(x).replace('.', ','));

/** Locale voor toLocaleString en localeCompare. */
export const locale = () => ({ en: 'en-GB', nl: 'nl-NL', sv: 'sv-SE' })[taal];
