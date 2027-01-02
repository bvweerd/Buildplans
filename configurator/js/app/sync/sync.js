// Keeps the projects and the stock of this browser and one file the same. The copy in the browser is what somebody works with, so
// everything goes on without a network; a moment after a change both are joined (merge.js). A write names the version it
// replaces; when that is no longer the one in the file, it is read and joined again. No DOM.
import { emptyDoc, isEmpty, readFile, writeFile, FileError } from './file.js';
import { merge, print, same } from './merge.js';

const WAIT = 2000, LOOK = 30000, TRIES = 5, SENT = 20;
/** Which text was it? */
const mark = (/** @type {string} */ text) => `${text.length}-${print(text)}`;
/** To know it again: the text, and the projects in it that are not (like that) in this browser. @param {string} text @param {Doc} out @param {Doc} mine @returns {Sent} */
const sentAs = (text, out, mine) => ({ mark: mark(text), news: [...new Set([...Object.keys(out.projects), ...Object.keys(mine.projects)])].filter((id) => !same(out.projects[id], mine.projects[id])) });
/** Our own text, of which the answer got lost, is what both had in common, but for what was news to this browser: that did not get here yet.
 * @param {Doc} theirs @param {Doc} known @param {string[]} news @returns {Doc} */
function common(theirs, known, news) {
  const projects = { ...theirs.projects };
  for (const id of news) if (known.projects[id]) projects[id] = known.projects[id]; else delete projects[id];
  return { ...theirs, projects };
}

/**
 * @typedef {import('./file.js').Doc} Doc
 * @typedef {'saving' | 'saved' | 'offline' | 'login' | 'full' | 'refused' | 'busy' | 'permission' | 'damaged' | 'newer' | 'room'} Status
 *   room: this browser has no room for what is in the file
 * @typedef {{
 *   read: (rev: string | null) => Promise<{ rev: string, text?: string } | null>,
 *   write: (text: string, rev: string | null, last?: boolean) => Promise<string | false>,
 *   closes?: (text: string) => boolean,
 * }} Source   one file. read: without text when it still is version rev, null when it is not there. write: false when it is not version rev
 *   any more (rev null: when there is a file already); last: the page closes. closes: can it still be written then
 * @typedef {{ read: () => Doc, apply: (to: Doc, from: Doc) => boolean }} Local   apply: false when there was no room
 * @typedef {{ mark: string, news: string[] }} Sent
 * @typedef {{ rev: string | null, base: Doc, sent: (Sent | string)[] }} Common   sent: what went out since, but no answer came; the file may have it (a string: of an older version)
 * @typedef {{ read: () => Common | null, write: (x: Common) => boolean }} Memory   write: false when there was no room
 */

/** What went wrong at the file. */
export class SourceError extends Error {
  /** @param {Status} kind */
  constructor(kind) { super(kind); this.kind = kind; }
}

export class Sync {
  /** @param {{ source: Source, local: Local, memory: Memory, show: (s: Status, at: number | null) => void, stock?: boolean }} parts stock: the file holds only the stock */
  constructor({ source, local, memory, show, stock = false }) {
    this.text = (/** @type {Doc} */ doc) => writeFile(doc, stock);
    this.source = source; this.local = local; this.memory = memory; this.tell = show;
    /** @type {Status} */ this.status = 'saving';
    /** when both were the same for the last time @type {number | null} */ this.at = null;
    this.wait = WAIT; this.timer = /** @type {any} */ (0); this.stopped = false; this.busy = 0;
    /** @type {Promise<void>} one at a time, also with a slow server */ this.chain = Promise.resolve();
  }

  /** @param {Status} s */
  show(s) { this.status = s; this.tell(s, this.at); }

  /** Something changed here. */
  soon(ms = WAIT) { if (this.stopped) return; clearTimeout(this.timer); this.timer = setTimeout(() => this.run(), ms); }

  /** Joins both now. */
  run() {
    clearTimeout(this.timer); this.timer = 0;
    this.busy++;
    this.chain = this.chain.then(() => (this.stopped ? undefined : alone(() => this.once()))).catch((e) => this.failed(e)).then(() => { this.busy--; });   // never an end to the chain
    return this.chain;
  }

  async once() {
    try {
      for (let i = 0; i < TRIES; i++) if (await this.join()) { this.wait = WAIT; return; }
      throw new SourceError('busy');
    } catch (e) {
      if (!(e instanceof FileError || e instanceof SourceError)) throw e;
      this.problem(e.kind);
    }
  }
  /** @param {Status} kind */
  problem(kind) {
    if (this.stopped) return;
    if (['offline', 'busy'].includes(kind)) { this.wait = Math.min(this.wait * 2, LOOK); this.soon(this.wait); }
    this.show(kind);
  }
  /** A mistake in this page: not saved, and tried again. @param {unknown} e */
  failed(e) { console.error(e); try { this.problem('busy'); } catch (x) { console.error(x); } }

  /** @returns {Promise<boolean>} false: somebody else wrote in the meantime */
  async join() {
    const { source, local, memory } = this, { rev: old, base: known, sent } = memory.read() ?? { rev: null, base: emptyDoc(), sent: [] };
    const mine = local.read(), there = await source.read(old);
    const theirs = !there ? emptyDoc() : there.text === undefined ? known : readFile(there.text);
    const own = there?.text === undefined ? undefined : sent.findLast((x) => (typeof x === 'string' ? x : x.mark) === mark(there.text ?? ''));
    const base = own ? common(theirs, known, typeof own === 'string' ? [] : own.news) : known;
    const out = merge(base, mine, theirs), text = this.text(out);
    let rev = there?.rev ?? null;
    if (there ? text !== this.text(theirs) : !isEmpty(out)) {
      this.show('saving');
      memory.write({ rev: old, base: known, sent: [...sent, sentAs(text, out, mine)].slice(-SENT) });
      const now = await source.write(text, rev);
      if (now === false) return false;
      rev = now;
    }
    if (this.stopped) return true;
    // somebody may have gone on working while the server answered: that is joined once more, and goes out the next time
    const now = local.read(), room = local.apply(merge(mine, now, out), now);
    if (!room) { this.show('room'); return true; }
    const remembered = memory.write({ rev, base: out, sent: [] });
    this.at = Date.now();
    if (this.text(now) !== this.text(mine)) { this.show('saving'); this.soon(); } else this.show(remembered ? 'saved' : 'room');
    return true;
  }

  /** What is here and not in the file yet, as far as this page knows; null: nothing. */
  unsaved() {
    if (this.stopped || (!this.timer && !this.busy && this.status === 'saved')) return null;
    const m = this.memory.read() ?? { rev: null, base: emptyDoc(), sent: [] }, mine = this.local.read(), out = merge(m.base, mine, m.base), text = this.text(out);
    return text === this.text(m.base) ? null : { m, mine, out, text };
  }

  /** Should the page ask before it closes? Only when waiting a moment helps: there is something to save, and it cannot go out while closing. */
  asks() {
    if (!['saving', 'saved', 'busy'].includes(this.status)) return false;   // no connection, no session …: that was said already, and it stays in this browser
    const x = this.unsaved();
    return !!x && !(x.m.rev && this.source.closes?.(x.text));
  }

  /** The page closes: what was not saved yet goes out without waiting for an answer. The next time finds it in the file. */
  last() {
    const x = this.status === 'login' ? null : this.unsaved();
    if (!x?.m.rev) return;
    const { m, mine, out, text } = x;
    this.memory.write({ ...m, sent: [...m.sent, sentAs(text, out, mine)].slice(-SENT) });
    this.source.write(text, m.rev, true).catch(() => {});
  }

  /** Looks for what others did, as long as the page is on the screen; when it leaves the screen it may be closed soon: what waits is saved now. */
  watch() {
    const look = () => { if (document.hidden ? this.timer : !this.timer) this.run(); };
    const every = setInterval(() => { if (!document.hidden) look(); }, LOOK);
    document.addEventListener('visibilitychange', look); window.addEventListener('online', look);
    this.unwatch = () => { clearInterval(every); document.removeEventListener('visibilitychange', look); window.removeEventListener('online', look); };
  }

  stop() { this.stopped = true; clearTimeout(this.timer); this.timer = 0; this.unwatch?.(); this.unwatch = () => {}; }
}

/** One tab at a time: they have the same memory. Without locks (http) the version of the file still protects it. @param {() => Promise<void>} fn */
async function alone(fn) {
  const locks = globalThis.navigator?.locks;
  return locks ? locks.request('buildplans.sync', fn) : fn();
}
