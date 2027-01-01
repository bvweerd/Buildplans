// The projects and the stock of this browser as the document that is joined with the file, and back. No DOM.
import { emptyDoc, writeFile, readFile } from './file.js';

const KEY = 'buildplans.sync';

/**
 * @typedef {import('./file.js').Doc} Doc
 * @typedef {{ exportData: () => { bookings: any[] }, importData: (data: any) => number, onChange: (fn: (how: string) => void) => void, unsaved: boolean }} Stock   app/stock/store.js
 */

export class LocalCopy {
  /** @param {import('../projects.js').Projects} projects @param {Stock | null} stock @param {(ids: string[]) => void} [changed] projects that came from the file */
  constructor(projects, stock, changed = () => {}) { this.projects = projects; this.stock = stock; this.changed = changed; this.applying = false; }

  /** @returns {Doc} */
  read() {
    const doc = emptyDoc();
    for (const { id, ...p } of this.projects.list()) doc.projects[id] = p;
    doc.bookings = this.stock?.exportData().bookings ?? [];
    return doc;
  }

  /** @param {Doc} to @param {Doc} from what is here now @returns {boolean} false: no room for everything */
  apply(to, from) {
    const ids = []; let room = true;
    this.applying = true;
    for (const id of new Set([...Object.keys(from.projects), ...Object.keys(to.projects)])) {
      const a = from.projects[id], b = to.projects[id];
      if (a && b && a.name === b.name && a.link === b.link && a.saved === b.saved && a.tasks === b.tasks) continue;
      if (b) room = this.projects.put(id, b) && room; else this.projects.remove(id);
      ids.push(id);
    }
    if (to.bookings.length && this.stock) { this.stock.importData({ kind: 'buildplans.stock', version: 1, bookings: to.bookings }); room = !this.stock.unsaved && room; }
    if (ids.length) this.changed(ids);
    this.applying = false;
    return room;
  }
}

/** What this browser and the file had in common the last time. @param {Storage | null} store */
export const memoryIn = (store) => ({
  read() { try { const { rev, text } = JSON.parse(store?.getItem(KEY) ?? 'null'); return { rev: /** @type {string | null} */ (rev), base: readFile(text) }; } catch { return null; } },
  /** @param {{ rev: string | null, base: Doc }} x */
  write({ rev, base }) { const text = writeFile(base); try { store?.setItem(KEY, JSON.stringify({ rev: rev === text ? null : rev, text })); } catch { /* no room: then everything is compared as if for the first time */ } },
  forget() { try { store?.removeItem(KEY); } catch { /* blocked */ } },
});
