// Versioned migration of what people keep outside this site: share links and settings in the browser.
//
//   version 1: Dutch names, link without v     #berghok?breedte=1500&dekking=…
//   version 2: English names, link with v=2    #shed?v=2&width=1500
//
// A new version gets its own table (names-v2.js), its own step below and a fixture of links made with the version
// before it (tests/fixtures/). No DOM: also used by the tests.
import { DESIGNS_V1, PARAMETERS_V1, VALUES_V1, STORAGE_V1, SALES_V1 } from './names-v1.js';

/** Version of the names in share links and stored settings. */
export const VERSION = 2;

/** @param {Record<string, string>} table @param {string} name */
const renamed = (table, name) => (Object.hasOwn(table, name) ? table[name] : name);

/**
 * Reads the hash of a share link of any version.
 * @param {string} hash '#id?a=1&b=2', with or without '#'
 * @returns {{ id: string, query: URLSearchParams }} with today's names
 */
export function readLink(hash) {
  const [, rawId, rawQuery = ''] = /** @type {string[]} */ (hash.match(/^#?([^?]*)\??([\s\S]*)$/));
  const query = new URLSearchParams(rawQuery);
  if (Number(query.get('v') ?? 1) >= 2) { query.delete('v'); return { id: rawId, query }; }
  query.delete('v');
  return { id: renamed(DESIGNS_V1, rawId), query: new URLSearchParams([...query].map(([k, v]) => [renamed(PARAMETERS_V1, k), renamed(VALUES_V1, v)])) };
}

/** Hash of a share link. @param {string} id @param {string} query from writeParams() */
export const writeLink = (id, query) => `#${id}${query ? `?v=${VERSION}&${query}` : ''}`;

/**
 * Copies the settings of version 1 to today's keys, once. The old keys stay, so nothing is lost.
 * @param {Pick<Storage, 'getItem' | 'setItem'>} store
 */
export function migrateStorage(store) {
  if (Number(store.getItem('buildplans.version')) >= VERSION) return;
  for (const [old, key] of Object.entries(STORAGE_V1)) {
    const value = store.getItem(`meubelconf.${old}`);
    if (value == null || store.getItem(`buildplans.${key}`) != null) continue;
    try {
      const parsed = JSON.parse(value);
      const today = key === 'sales' && parsed && typeof parsed === 'object' ? Object.fromEntries(Object.entries(parsed).map(([k, v]) => [renamed(SALES_V1, k), v])) : parsed;
      store.setItem(`buildplans.${key}`, JSON.stringify(today));
    } catch { /* unreadable: the default applies */ }
  }
  store.setItem('buildplans.version', String(VERSION));
}

/** Language and administrator mode in the address: ?lang=nl, ?admin=on|off; version 1 had ?taal= and ?beheer=aan|uit. */
export function readSearch(search) {
  const q = new URLSearchParams(search);
  const admin = q.get('admin') ?? { aan: 'on', uit: 'off' }[q.get('beheer') ?? ''];
  return { language: q.get('lang') ?? q.get('taal'), admin: admin === 'on' ? true : admin === 'off' ? false : null };
}
