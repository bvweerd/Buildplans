// Toestand van de configurator (één object in plaats van losse globals), instellingen per gebruiker
// (localStorage) en het ontwerp + de instellingen in de adresbalk (#id?a=1&b=2).
import { DEFAULT_VALUE_SALES } from '../analysis/sales.js';
import { defaultParams } from '../calculate.js';
import { readParams, writeParams } from './params.js';
import { migrateStorage, readLink, writeLink } from './migrate.js';

try { migrateStorage(localStorage); } catch { /* private mode */ }

/** Instellingen per gebruiker, onthouden in deze browser. */
export const storage = {
  read(k, std) { try { const v = localStorage.getItem('buildplans.' + k); return v == null ? std : JSON.parse(v); } catch { return std; } },
  write(k, v) { try { localStorage.setItem('buildplans.' + k, JSON.stringify(v)); } catch { /* privémodus */ } },
};

export const state = {
  /** @type {any} */ cat: null,
  /** @type {any} */ viewer: null,
  /** @type {any} */ design: null,
  /** @type {Record<string, any>} */ params: {},
  /** resultaat van bereken() @type {any} */ res: null,
  tab: '3d',
  /** werktekeningen en handleiding (SVG), pas gemaakt als de tab open gaat @type {string[]} */ svgs: [],
  /** @type {string[]} */ hlSvgs: [],
  drawingOutdated: true,
  manualOutdated: true,
  sales: { ...DEFAULT_VALUE_SALES, ...storage.read('sales', {}) },
  /** eigen reststukken, één per regel @type {string} */ stock: storage.read('stock', ''),
};

/** Ontwerp en instellingen uit de adresbalk; onbekend ontwerp → het eerste. */
export function readHash(designs) {
  const { id, query } = readLink(location.hash);
  const o = designs.find((x) => x.id === id) ?? designs[0];
  return { o, p: readParams(o, query) };
}

/** Zet het huidige ontwerp en de afwijkende instellingen in de adresbalk (zonder geschiedenis). */
export function writeHash({ design, params }) {
  const h = writeLink(design.id, writeParams(params, defaultParams(design)));
  if (location.hash !== h) history.replaceState(null, '', h);
}
