// The lists of tasks of the user in Nextcloud, through CalDAV. Any app that reads CalDAV sees them, also on a phone.
import { SourceError } from '../sync/sync.js';
import { prefix } from './ical.js';

const NS = 'xmlns:d="DAV:" xmlns:c="urn:ietf:params:xml:ns:caldav" xmlns:cs="http://calendarserver.org/ns/"', OWN = 'buildplans';
export const OWN_NAME = 'Buildplans';
const xml = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const last = (/** @type {string} */ href) => decodeURIComponent(href.replace(/\/$/, '').split('/').pop() ?? '');
const TYPE = { 'Content-Type': 'application/xml; charset=utf-8' };

/** A server that is busy for a moment (“database is locked”) is asked again; only for what may safely be asked twice. @template T @param {() => Promise<T>} fn */
async function patient(fn) {
  for (const wait of [500, 1500, 4000]) {
    try { return await fn(); } catch (e) { if (!(e instanceof SourceError && e.kind === 'busy')) throw e; }
    await new Promise((ok) => setTimeout(ok, wait));
  }
  return fn();
}

export class TaskLists {
  /** @param {import('../sync/nextcloud.js').Server} server */
  constructor(server) { this.server = server; this.home = `${server.host.dav}/calendars/${encodeURIComponent(server.host.uid)}/`; }
  path(id, name = '') { return `${this.home}${encodeURIComponent(id)}/${encodeURIComponent(name)}`; }

  async ask(method, path, body, depth) {
    const r = await patient(() => this.server.call(method, path, { body: `<?xml version="1.0"?>${body}`, headers: { Depth: depth, ...TYPE } }));
    return [...new DOMParser().parseFromString(await r.text(), 'text/xml').getElementsByTagNameNS('DAV:', 'response')].map((el) => ({ el, name: last(el.getElementsByTagNameNS('DAV:', 'href')[0]?.textContent ?? ''),
      get: (/** @type {string} */ n) => el.getElementsByTagNameNS('*', n)[0]?.textContent ?? '', has: (/** @type {string} */ n) => el.getElementsByTagNameNS('*', n).length > 0 }));
  }

  /** Those that take tasks and in which this user may write. @returns {Promise<{ id: string, name: string }[]>} */
  async all() {
    const list = await this.ask('PROPFIND', this.home, `<d:propfind ${NS}><d:prop><d:resourcetype/><d:displayname/><c:supported-calendar-component-set/><d:current-user-privilege-set/></d:prop></d:propfind>`, '1');
    return list.filter((r) => r.has('calendar') && (r.has('write') || r.has('bind')) && [...r.el.getElementsByTagNameNS('*', 'comp')].some((c) => c.getAttribute('name') === 'VTODO'))
      .map((r) => ({ id: r.name, name: r.get('displayname') || r.name }));
  }

  /** A new list; when it is there already, that one. @returns {Promise<string>} */
  async create() {
    const have = (await this.all()).map((l) => l.id);
    for (let n = 1; ; n++) {
      const id = n === 1 ? OWN : `${OWN}-${n}`;
      if (have.includes(id)) return id;
      const body = `<?xml version="1.0"?><c:mkcalendar ${NS}><d:set><d:prop><d:displayname>${OWN_NAME}</d:displayname><x:calendar-color xmlns:x="http://apple.com/ns/ical/">#8a5a2b</x:calendar-color><c:supported-calendar-component-set><c:comp name="VTODO"/></c:supported-calendar-component-set></d:prop></d:set></c:mkcalendar>`;
      if ((await this.server.call('MKCALENDAR', this.home + id, { body, headers: TYPE, fine: [405] })).ok) return id;   // 405: in the trash of the calendars
      if (n > 50) throw new SourceError('refused');
    }
  }

  /** Changes with every change in the list; null when the list is gone. @param {string} id */
  async version(id) {
    try { return (await this.ask('PROPFIND', this.path(id), `<d:propfind ${NS}><d:prop><cs:getctag/></d:prop></d:propfind>`, '0'))[0]?.get('getctag') ?? ''; }
    catch (e) { if (/** @type {any} */ (e).status === 404) return null; throw e; }
  }

  /** Our tasks of a project. @param {string} id @param {string} project @returns {Promise<import('./ical.js').There>} */
  async tasks(id, project) {
    const names = (await this.ask('PROPFIND', this.path(id), `<d:propfind ${NS}><d:prop><d:getetag/></d:prop></d:propfind>`, '1')).map((r) => r.name).filter((n) => n.startsWith(prefix(project)));
    const out = new Map();
    for (let i = 0; i < names.length; i += 100) {
      const body = `<c:calendar-multiget ${NS}><d:prop><d:getetag/><c:calendar-data/></d:prop>${names.slice(i, i + 100).map((n) => `<d:href>${xml(this.path(id, n))}</d:href>`).join('')}</c:calendar-multiget>`;
      for (const r of await this.ask('REPORT', this.path(id), body, '1')) if (r.has('calendar-data')) out.set(r.name, { text: r.get('calendar-data'), etag: r.get('getetag') });
    }
    return out;
  }

  /** One at a time: SQLite refuses what is written side by side. @param {string} id @param {{ name: string, text: string, etag: string | null }[]} list
   * @returns {Promise<boolean>} false: somebody else changed one of them in the meantime; that one stays as it is */
  async put(id, list) {
    let all = true;
    for (const { name, text, etag } of list) {
      const headers = { 'Content-Type': 'text/calendar; charset=utf-8', ...(etag ? { 'If-Match': etag } : { 'If-None-Match': '*' }) };
      all = (await patient(() => this.server.call('PUT', this.path(id, name), { body: text, headers, fine: [412] }))).status !== 412 && all;
    }
    return all;
  }
  /** @param {string} id @param {{ name: string, etag: string }[]} list */
  async remove(id, list) { for (const { name, etag } of list) await patient(() => this.server.call('DELETE', this.path(id, name), { headers: { 'If-Match': etag }, fine: [404, 412] })); }
}
