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
  ontbreekt.clear(); cache.clear(); klaar.clear();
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
  let uit = s;
  if (taal !== 'nl' && /\p{L}/u.test(s)) {
    uit = cache.get(s) ?? vertaalDeel(s);
    cache.set(s, uit);
  }
  if (vars) uit = uit.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
  if (taal !== 'nl') klaar.add(uit);
  return uit;
}

/**
 * Als t(), maar een tekst die al uit t() kwam blijft zoals hij is (de SVG-laag vertaalt zelf, ook teksten die de
 * aanroeper al vertaalde of afbrak met ombreek).
 * @param {any} tekst
 */
export const eenmaal = (tekst) => (taal === 'nl' || klaar.has(String(tekst ?? '')) ? String(tekst ?? '') : t(tekst));
/** Markeert regels als vertaald (afgebroken stukken van een vertaalde tekst). @param {string[]} regels */
export const markeer = (regels) => { if (taal !== 'nl') for (const r of regels) klaar.add(r); return regels; };

/** @type {Map<string, string>} */
const cache = new Map();
/** Uitvoer van t(): niet nog eens vertalen. */
const klaar = new Set();

const GETAL = /\d{1,3}(?:[\u00a0\u202f]\d{3})+(?:[.,]\d+)?|\d+(?:[.,]\d+)?/g;   // ook 12 345 (met een harde spatie)
/** Eenheden en codes die in elke taal hetzelfde zijn (een tekst met alleen deze letters wordt niet vertaald). */
const EENHEID = /(?<!\p{L})(?:mm|cm|m|m²|m³|kg|kr|ml|N|kN|V|W|Ø|x|M\d+|[A-Z]\d|N\/mm²|kr\/m|kr\/u|SEK|EUR|€)(?!\p{L})/gu;
const groot = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const klein = (s) => s.charAt(0).toLowerCase() + s.slice(1);

/**
 * Zoekt een tekst als geheel: letterlijk, met hoofdletter (labels als 'hoekbalkje lang' bij de naam 'Hoekbalkje lang'),
 * en met de getallen als {0}, {1}. null als hij er niet in staat.
 * @param {string} s @returns {string | null}
 */
function zoek(s) {
  for (const [k, terug] of [[s, (x) => x], [groot(s), klein]]) {
    if (boek[k]) return terug(boek[k]);
    const getallen = [];
    const sleutel = k.replace(GETAL, (g) => `{${getallen.push(g) - 1}}`);
    if (getallen.length && boek[sleutel]) return terug(boek[sleutel].replace(/\{(\d+)\}/g, (m, i) => (getallen[i] != null ? getalTekst(getallen[i]) : m)));
  }
  return null;
}

/** Scheidingen waarop een samengestelde tekst in delen wordt vertaald, van grof naar fijn. */
const SCHEIDING = [
  /((?<=[.!?])\s+(?=[\p{Lu}\d"(]))/u,    // zinnen
  /(\s+·\s+)/, /(\s+[–—]\s+)/, /(;\s+)/, /(\s*\n\s*)/, /(\s+\+\s+)/, /(\s+\/\s+)/, /(\s+\|\s+)/,
];
/**
 * Splitst op een scheiding (met vangende groep) alleen buiten haakjes: ['deel', 'scheiding', 'deel', …].
 * @param {string} s @param {RegExp} re
 */
function splits(s, re) {
  const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g');
  const uit = []; let van = 0;
  for (const m of s.matchAll(g)) {
    const voor = s.slice(0, m.index);
    if ((voor.match(/\(/g) ?? []).length !== (voor.match(/\)/g) ?? []).length) continue;
    uit.push(s.slice(van, m.index), m[0]); van = m.index + m[0].length;
  }
  if (!uit.length) return [s];
  uit.push(s.slice(van));
  return uit;
}

/** Een maat of aantal vooraan ('45 × 95 constructiehout', '2× schroef', '1 × fp 50'): alleen de rest vertalen. */
const MAAT_VOOR = /^((?:[±~]\s*)?\d+(?:[.,]\d+)?(?:\s*[×x]\s*\d+(?:[.,]\d+)?)*\s*(?:×|mm|m)?\s+)(\S[\s\S]*)$/u;

/**
 * Vertaalt een tekst; lukt dat niet als geheel, dan in delen (zinnen, ' · ', ' – ', '; ', een haakje aan het eind,
 * 'kop: rest', korte opsommingen met komma's, 'a–b'). Wat dan nog ontbreekt, wordt genoteerd (getallen als {0}).
 * @param {string} s @returns {string}
 */
function vertaalDeel(s) {
  if (!/\p{L}/u.test(s.replace(EENHEID, ''))) return s;
  const heel = zoek(s);
  if (heel != null) return heel;
  const r = s.match(/^(\s*)([\s\S]*?)(\s*)$/);
  if (r[1] || r[3]) return r[1] + vertaalDeel(r[2]) + r[3];
  const mv = s.match(MAAT_VOOR);
  if (mv && /\p{L}/u.test(mv[2])) return mv[1] + vertaalDeel(mv[2]);
  for (const sep of SCHEIDING) {
    const delen = splits(s, sep);
    if (delen.length > 1) return delen.map((d, i) => (i % 2 ? d : vertaalDeel(d))).join('');
  }
  if (/[.:]$/.test(s) && zoek(s.slice(0, -1)) != null) return zoek(s.slice(0, -1)) + s.slice(-1);
  let m = s.match(/^([\s\S]*\S)\s*\(([^()]+)\)([.:]?)$/);
  if (m) return `${vertaalDeel(m[1])} (${vertaalDeel(m[2])})${m[3]}`;
  m = s.match(/^\(([^()]+)\)$/);
  if (m) return `(${vertaalDeel(m[1])})`;
  m = s.match(/^([^:]{1,40}):\s+([\s\S]+)$/);
  if (m) return `${vertaalDeel(m[1])}: ${vertaalDeel(m[2])}`;
  for (const [ok, sep] of /** @type {[boolean, RegExp][]} */ ([[s.length <= 80 && !/[.!?]$/.test(s), /(,\s+)/], [!/\s–\s/.test(s), /((?<=\p{L})–(?=\p{L}))/u]])) {
    const delen = ok ? splits(s, sep) : [];
    if (delen.length > 1) return delen.map((d, i) => (i % 2 ? d : vertaalDeel(d))).join('');
  }
  ontbreekt.add(s.replace(GETAL, (() => { let n = 0; return () => `{${n++}}`; })()));
  return s;
}

/** Decimaalteken van een getal in een (Nederlandse) tekst naar de huidige taal. @param {string} g */
const getalTekst = (g) => (taal === 'en' ? g.replace(/(\d),(\d)/, '$1.$2') : g);

/** Decimaalteken van de taal (komma in het Nederlands en Zweeds). @param {number|string} x */
export const dec = (x) => (taal === 'en' ? String(x) : String(x).replace('.', ','));

/** Locale voor toLocaleString en localeCompare. */
export const locale = () => ({ en: 'en-GB', nl: 'nl-NL', sv: 'sv-SE' })[taal];
