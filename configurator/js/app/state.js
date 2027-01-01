// State of the configurator, settings per user (localStorage) and the design + its settings in the address bar
// (#id?v=2&a=1&b=2).
import { DEFAULT_VALUE_SALES } from '../analysis/sales.js';
import { defaultParams } from '../calculate.js';
import { LIST } from '../designs/list.js';
import { entryOf } from '../designs/load.js';
import { StockStore } from './stock/store.js';
import { writeParams } from './params.js';
import { migrateStorage, readLink, writeLink } from './migrate.js';
import { browserStorage, page } from './host.js';

try { migrateStorage(browserStorage()); } catch { /* private mode */ }

/** Settings per user, remembered in this browser. */
export const storage = {
  read(k, std) { try { const v = browserStorage().getItem('buildplans.' + k); return v == null ? std : JSON.parse(v); } catch { return std; } },
  /** @returns {boolean} false: no room, or blocked (private mode) */
  write(k, v) { try { browserStorage().setItem('buildplans.' + k, JSON.stringify(v)); return true; } catch { return false; } },
};

export const state = {
  /** @type {any} */ cat: null,
  /** @type {any} */ viewer: null,
  /** @type {any} */ design: null,
  /** the code of another design is on its way */ loading: false,
  /** @type {Record<string, any>} */ params: {},
  /** result of calculate() @type {any} */ res: null,
  tab: '3d',
  /** working drawings and manual (SVG), made only when their tab opens @type {string[]} */ svgs: [],
  /** @type {string[]} */ hlSvgs: [],
  drawingOutdated: true,
  manualOutdated: true,
  sales: { ...DEFAULT_VALUE_SALES, ...storage.read('sales', {}) },
  /** boards, sheets, screws … somebody has; the cutting plan uses them first */ stock: new StockStore(storage),
};

/** Design and settings from the address bar; unknown design → the first one. @returns {{ id: string, query: URLSearchParams }} */
export function readHash() {
  const { id, query } = readLink(page().location.hash);
  return { id: (entryOf(id) ?? LIST[0]).id, query };
}

/** Id of the project that this page in the history of the tab shows. @returns {string | null} */
export const openProject = () => page().history.state?.project ?? null;

/** Puts the current design and its changed settings in the address bar (without history); the page remembers which project it shows.
 * @param {any} state @param {string | null} project id of the open project */
export function writeHash({ design, params }, project) {
  const h = writeLink(design.id, writeParams(params, defaultParams(design)));
  const { location: at, history } = page();
  if (at.hash !== h || openProject() !== project) history.replaceState(project ? { project } : null, '', h);
}
