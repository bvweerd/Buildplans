// Where the page runs. On its own site host is null; inside Nextcloud the page brings a <meta name="nextcloud"> with
// { uid, dav, data, web, files, share, lang } (nextcloud/lib/Controller/PageController.php). Everything that differs between
// the two places comes from here: addresses of files, the link to share, and the browser storage, which two people who use the
// same Nextcloud in one browser must not share.
const meta = /** @type {HTMLMetaElement | null | undefined} */ (globalThis.document?.querySelector('meta[name=nextcloud]'));

/** @type {{ uid: string, dav: string, data: string, web: string, files: string, share: string, lang: string } | null} */
export const host = meta ? JSON.parse(meta.content) : null;

/** Address of a text or a catalogue file, from the root of the site. Nextcloud gives them through the app: not every web server hands out .json and .yaml. @param {string} path */
export const dataFile = (path) => `${host?.data ?? '../'}${path}`;
/** Address of a picture, from the root of the site. @param {string} path */
export const picture = (path) => `${host?.web ?? '../'}${path}`;
/** The link to share: from Nextcloud to the public site, because the other has no account here. */
export const shareLink = () => (host ? host.share + page().location.hash : location.href);
/** The window with the address bar: inside Nextcloud the one around this frame. So loading again and a bookmark keep the design. */
export const page = () => (host ? window.parent : window);
/** Somebody followed a link or went back. @param {() => void} fn */
export function onAddress(fn) {
  page().addEventListener('hashchange', fn);
  if (host) window.addEventListener('pagehide', () => page().removeEventListener('hashchange', fn));   // the window around the frame stays
}

/** The storage of one person: the same as localStorage, with a word in front of every key. */
export class OwnStorage {
  /** @param {Storage} store @param {string} before */
  constructor(store, before) { this.store = store; this.before = before; }
  keys() { return Array.from({ length: this.store.length }, (_, i) => this.store.key(i) ?? '').filter((k) => k.startsWith(this.before)).map((k) => k.slice(this.before.length)); }
  get length() { return this.keys().length; }
  /** @param {number} i */ key(i) { return this.keys()[i] ?? null; }
  /** @param {string} k */ getItem(k) { return this.store.getItem(this.before + k); }
  /** @param {string} k @param {string} v */ setItem(k, v) { this.store.setItem(this.before + k, v); }
  /** @param {string} k */ removeItem(k) { this.store.removeItem(this.before + k); }
  clear() { for (const k of this.keys()) this.removeItem(k); }
}
const before = host ? `${encodeURIComponent(host.uid)}/` : '';

/** The storage of this browser, or null when it blocks it. @returns {Storage | null} */
export function browserStorage() {
  try { return host ? /** @type {any} */ (new OwnStorage(window.localStorage, before)) : window.localStorage; } catch { return null; }
}
/** Another tab changed something. @param {(key: string | null) => void} fn key null: everything was cleared */
export function onOtherTab(fn) {
  window.addEventListener('storage', (e) => { if (e.key === null) fn(null); else if (e.key.startsWith(before)) fn(e.key.slice(before.length)); });
}
