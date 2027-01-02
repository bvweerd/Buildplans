// The projects and the stock of this browser as the document that is joined with the file, and back. No DOM.
import { emptyDoc, fits, writeFile, readFile } from './file.js';

const KEY = 'buildplans.sync';

/**
 * @typedef {import('./file.js').Doc} Doc
 * @typedef {{ exportData: () => { bookings: any[] }, importData: (data: any) => number, onChange: (fn: (how: string) => void) => void, unsaved: boolean }} Stock   app/stock/store.js
 */

export class LocalCopy {
  /** @param {import('../projects.js').Projects | null} projects null: only the stock @param {Stock | null} stock @param {(ids: string[]) => void} [changed] projects that came from the file */
  constructor(projects, stock, changed = () => {}) { this.projects = projects; this.stock = stock; this.changed = changed; this.applying = false; }

  /** What the file can hold; something odd that an older version kept stays here. @returns {Doc} */
  read() {
    const doc = emptyDoc();
    for (const { id, ...p } of this.projects?.list() ?? []) if (fits(id, p)) doc.projects[id] = p;
    doc.bookings = this.stock?.exportData().bookings ?? [];
    return doc;
  }

  /** @param {Doc} to @param {Doc} from what is here now @returns {boolean} false: no room for everything */
  apply(to, from) {
    const ids = []; let room = true;
    this.applying = true;
    try {
      for (const id of this.projects ? new Set([...Object.keys(from.projects), ...Object.keys(to.projects)]) : []) {
        const a = from.projects[id], b = to.projects[id];
        if (a && b && a.name === b.name && a.link === b.link && a.saved === b.saved && a.tasks === b.tasks) continue;
        if (b) room = this.projects.put(id, b) && room; else this.projects.remove(id);
        ids.push(id);
      }
      if (to.bookings.length && this.stock) { this.stock.importData({ kind: 'buildplans.stock', version: 1, bookings: to.bookings }); room = !this.stock.unsaved && room; }
      if (ids.length) this.changed(ids);
    } finally { this.applying = false; }
    return room;
  }
}

/**
 * What this browser and the file had in common the last time. When there is no room for it, this page remembers it as long as it is open and
 * nothing old stays behind: comparing with something old makes a copy of every change.
 * @param {Storage | null} store @returns {import('./sync.js').Memory & { forget: () => void }}
 */
export function memoryIn(store) {
  /** @type {import('./sync.js').Common | null} */ let spare = null;
  const forget = () => { spare = null; try { store?.removeItem(KEY); } catch { /* blocked */ } };
  return {
    read() { try { const { rev, text, sent = [] } = JSON.parse(store?.getItem(KEY) ?? 'null'); return { rev: rev ?? null, base: readFile(text), sent }; } catch { return spare; } },
    write(x) {
      const text = writeFile(x.base);
      try { store?.setItem(KEY, JSON.stringify({ rev: x.rev === text ? null : x.rev, text, ...(x.sent.length ? { sent: x.sent } : {}) })); spare = null; return true; } catch { forget(); spare = x; return false; }
    },
    forget,
  };
}
