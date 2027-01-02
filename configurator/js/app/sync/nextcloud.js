// The server around the page, in the session of the person who is logged in: requests with the token of that session, and the
// file with the stock through WebDAV. The projects are files of their own (cloudProjects.js). Nothing is kept here: no password, no other server.
import { SourceError } from './sync.js';

const FOLDER = 'Buildplans', TIMEOUT = 60000;
/** A browser sends at most 64 kB on behalf of a page that closes. */
const CLOSING = 60000;
/** Where the file is, as a person reads it in Files. */
export const PLACE = `${FOLDER}/stock.json`;

export class Server {
  /** @param {{ uid: string, dav: string, page?: { token: () => string, renew: string } }} host page: for the token of the session */
  constructor(host) { this.host = host; this.token = ''; }

  /**
   * One request, with the whole answer: a connection that breaks off halfway is no connection. A session that was renewed in another
   * tab has another token: that is fetched once. Nextcloud says whose session it is: of somebody else, “not found” would mean nothing.
   * @param {string} method @param {string} path
   * @param {{ headers?: Record<string, string>, body?: string, fine?: number[], last?: boolean }} [options] fine: answers that are no error
   * @returns {Promise<{ ok: boolean, status: number, headers: Headers, text: string }>}
   */
  async call(method, path, { headers = {}, body, fine = [], last = false } = {}) {
    const send = () => fetch(path, { method, body, cache: 'no-store', keepalive: last, signal: last ? undefined : AbortSignal.timeout(TIMEOUT),
      headers: { requesttoken: this.token || (this.host.page?.token() ?? ''), 'X-Requested-With': 'XMLHttpRequest', ...headers } }).then(async (r) => ({ ok: r.ok, status: r.status, headers: r.headers, text: await r.text() })).catch(() => { throw new SourceError('offline'); });
    let r = await send();
    if (r.status === 401 && !last && await this.renew()) r = await send();
    const who = r.headers.get('X-User-Id');
    if (who !== null && who !== this.host.uid && inUtf8(who) !== this.host.uid) throw new SourceError('login');
    if (r.ok || fine.includes(r.status)) return r;
    throw Object.assign(new SourceError(r.status === 401 ? 'login' : r.status === 507 ? 'full' : r.status >= 500 || r.status === 423 || r.status === 429 ? 'busy' : 'refused'), { status: r.status });
  }

  /** @returns {Promise<boolean>} is there another token? */
  async renew() {
    try {
      const r = await fetch(this.host.page?.renew ?? '', { cache: 'no-store' }), { token } = await r.json();
      const other = !!token && token !== (this.token || this.host.page?.token());
      if (other) this.token = token;
      return other;
    } catch { return false; }
  }
}

/** The text of a header in which a server put UTF-8: a browser gives its bytes. @param {string} s */
const inUtf8 = (s) => new TextDecoder().decode(Uint8Array.from(s, (c) => c.charCodeAt(0)));

/** Version of a file in an answer. OC-ETag: a web server that packs the answer changes ETag. */
const revOf = (/** @type {{ headers: Headers }} */ r) => r.headers.get('OC-ETag') ?? r.headers.get('ETag') ?? '';

/** @implements {Source} @typedef {import('./sync.js').Source} Source */
export class NextcloudFile {
  /** @param {Server} server */
  constructor(server) {
    this.server = server;
    const own = `${server.host.dav}/files/${encodeURIComponent(server.host.uid)}/`;
    this.folder = own + FOLDER; this.path = own + PLACE;
  }

  /** @param {string | null} rev */
  async read(rev) {
    const r = await this.server.call('GET', this.path, { headers: rev ? { 'If-None-Match': rev } : {}, fine: [304, 404] });
    if (r.status === 404) return null;
    return r.status === 304 ? { rev: rev ?? '' } : { rev: revOf(r), text: r.text };
  }

  /** Can this still go out while the page closes? @param {string} text */
  closes(text) { return new TextEncoder().encode(text).length <= CLOSING; }

  /** @param {string} text @param {string | null} rev @param {boolean} [last] @returns {Promise<string | false>} */
  async write(text, rev, last) {
    if (!rev) await this.server.call('MKCOL', this.folder, { fine: [405] });   // 405: it is there already
    const r = await this.server.call('PUT', this.path, { body: text, last: last && this.closes(text), headers: { 'Content-Type': 'application/json', ...(rev ? { 'If-Match': rev } : { 'If-None-Match': '*' }) }, fine: [412] });
    return r.status === 412 ? false : revOf(r);
  }
}
