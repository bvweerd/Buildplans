// Toestand van de configurator (één object in plaats van losse globals), instellingen per gebruiker
// (localStorage) en het ontwerp + de instellingen in de adresbalk (#id?a=1&b=2).
import { STANDAARD_VERKOOP } from '../analyse/verkoop.js';
import { standaardParams } from '../bereken.js';
import { leesParams, schrijfParams } from './params.js';

/** Instellingen per gebruiker, onthouden in deze browser. */
export const opslag = {
  lees(k, std) { try { const v = localStorage.getItem('meubelconf.' + k); return v == null ? std : JSON.parse(v); } catch { return std; } },
  schrijf(k, v) { try { localStorage.setItem('meubelconf.' + k, JSON.stringify(v)); } catch { /* privémodus */ } },
};

export const toestand = {
  /** @type {any} */ cat: null,
  /** @type {any} */ viewer: null,
  /** @type {any} */ ontwerp: null,
  /** @type {Record<string, any>} */ params: {},
  /** resultaat van bereken() @type {any} */ res: null,
  tab: '3d',
  /** werktekeningen en handleiding (SVG), pas gemaakt als de tab open gaat @type {string[]} */ svgs: [],
  /** @type {string[]} */ hlSvgs: [],
  tekeningVerouderd: true,
  handleidingVerouderd: true,
  verkoop: { ...STANDAARD_VERKOOP, ...opslag.lees('verkoop', {}) },
  /** eigen reststukken, één per regel @type {string} */ voorraad: opslag.lees('voorraad', ''),
};

/** Ontwerp en instellingen uit de adresbalk; onbekend ontwerp → het eerste. */
export function leesHash(ontwerpen) {
  const [id, q] = location.hash.slice(1).split('?');
  const o = ontwerpen.find((x) => x.id === id) ?? ontwerpen[0];
  return { o, p: leesParams(o, q ?? '') };
}

/** Zet het huidige ontwerp en de afwijkende instellingen in de adresbalk (zonder geschiedenis). */
export function schrijfHash({ ontwerp, params }) {
  const q = schrijfParams(params, standaardParams(ontwerp));
  const h = `#${ontwerp.id}${q ? '?' + q : ''}`;
  if (location.hash !== h) history.replaceState(null, '', h);
}
