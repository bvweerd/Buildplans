// A file on this computer, for example in the folder that Nextcloud synchronises: chosen once, then read and written by itself.
// Only browsers with the File System Access API can (Chrome and Edge on a computer); others save and open a copy by hand.
// The browser keeps the permission for the file, and asks for it again after a while: that needs a click.
import { SourceError } from './sync.js';
import { FILE_NAME } from './file.js';

const TYPES = [{ description: 'Buildplans', accept: { 'application/json': '.json' } }];
const w = /** @type {any} */ (globalThis);
export const canKeepFile = () => typeof w.showSaveFilePicker === 'function' && typeof w.showOpenFilePicker === 'function' && typeof indexedDB !== 'undefined';

/** @param {boolean} fresh a new file, or one that is there @returns {Promise<any | null>} null: no file was chosen */
export async function chooseFile(fresh) {
  try { return fresh ? await w.showSaveFilePicker({ suggestedName: FILE_NAME, types: TYPES }) : (await w.showOpenFilePicker({ types: TYPES }))[0]; }
  catch (e) { if (e?.name === 'AbortError') return null; throw e; }
}

// ---------- the chosen file is remembered (only IndexedDB can hold it) ----------
/** @param {IDBTransactionMode} mode @param {(s: IDBObjectStore) => IDBRequest} fn */
const database = (mode, fn) => new Promise((ok, no) => {
  const open = indexedDB.open('buildplans', 1);
  open.onupgradeneeded = () => open.result.createObjectStore('files');
  open.onerror = () => no(open.error);
  open.onsuccess = () => {
    const db = open.result, r = fn(db.transaction('files', mode).objectStore('files'));
    r.onsuccess = () => { ok(r.result ?? null); db.close(); }; r.onerror = () => { no(r.error); db.close(); };
  };
});
/** @returns {Promise<any | null>} */
export const rememberedFile = () => database('readonly', (s) => s.get('sync')).catch(() => null);
/** @param {any | null} handle */
export const rememberFile = (handle) => database('readwrite', (s) => (handle ? s.put(handle, 'sync') : s.delete('sync')));

/** @implements {Source} @typedef {import('./sync.js').Source} Source */
export class DiskFile {
  /** @param {any} handle */
  constructor(handle) { this.handle = handle; }
  get name() { return this.handle.name; }

  /** After a click: may the page go on with this file? */
  async allow() { return (await this.handle.requestPermission({ mode: 'readwrite' })) === 'granted'; }

  /** @returns {Promise<{ rev: string, text: string } | null>} the whole text is its version: Nextcloud may write in the same second */
  async read() {
    if (await this.handle.queryPermission({ mode: 'readwrite' }) !== 'granted') throw new SourceError('permission');
    try { const text = await (await this.handle.getFile()).text(); return text.trim() ? { rev: text, text } : null; }
    catch (e) { if (e?.name === 'NotFoundError') return null; throw new SourceError('busy'); }
  }

  /** @param {string} text @param {string | null} rev @returns {Promise<string | false>} */
  async write(text, rev) {
    if (((await this.read())?.text ?? null) !== rev) return false;
    try { const f = await this.handle.createWritable(); await f.write(text); await f.close(); return text; }
    catch (e) { throw new SourceError(e?.name === 'QuotaExceededError' ? 'full' : 'busy'); }
  }
}
