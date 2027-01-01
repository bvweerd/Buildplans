// Keeps the projects and the stock of this browser and one file the same. The copy in the browser is what somebody works with, so
// everything goes on without a network; a moment after a change both are joined (merge.js). A write names the version it
// replaces; when that is no longer the one in the file, it is read and joined again. No DOM.
import { emptyDoc, isEmpty, readFile, writeFile, FileError } from './file.js';
import { merge } from './merge.js';

const WAIT = 2000, LOOK = 30000, TRIES = 5;

/**
 * @typedef {import('./file.js').Doc} Doc
 * @typedef {'saving' | 'saved' | 'offline' | 'login' | 'full' | 'refused' | 'busy' | 'permission' | 'damaged' | 'newer' | 'room'} Status
 *   room: this browser has no room for what is in the file
 * @typedef {{
 *   read: (rev: string | null) => Promise<{ rev: string, text?: string } | null>,
 *   write: (text: string, rev: string | null, last?: boolean) => Promise<string | false>,
 * }} Source   one file. read: without text when it still is version rev, null when it is not there. write: false when it is not version rev
 *   any more (rev null: when there is a file already); last: the page closes
 * @typedef {{ read: () => Doc, apply: (to: Doc, from: Doc) => boolean }} Local   apply: false when there was no room
 * @typedef {{ read: () => { rev: string | null, base: Doc } | null, write: (x: { rev: string | null, base: Doc }) => void }} Memory
 */

/** What went wrong at the file. */
export class SourceError extends Error {
  /** @param {Status} kind */
  constructor(kind) { super(kind); this.kind = kind; }
}

export class Sync {
  /** @param {{ source: Source, local: Local, memory: Memory, show: (s: Status, at: number | null) => void }} parts */
  constructor({ source, local, memory, show }) {
    this.source = source; this.local = local; this.memory = memory; this.tell = show;
    /** @type {Status} */ this.status = 'saving';
    /** when both were the same for the last time @type {number | null} */ this.at = null;
    this.wait = WAIT; this.timer = /** @type {any} */ (0); this.stopped = false;
    /** @type {Promise<void>} one at a time, also with a slow server */ this.chain = Promise.resolve();
  }

  /** @param {Status} s */
  show(s) { this.status = s; this.tell(s, this.at); }

  /** Something changed here. */
  soon(ms = WAIT) { if (this.stopped) return; clearTimeout(this.timer); this.timer = setTimeout(() => this.run(), ms); }

  /** Joins both now. */
  run() {
    clearTimeout(this.timer); this.timer = 0;
    this.chain = this.chain.then(() => (this.stopped ? undefined : alone(() => this.once())));
    return this.chain;
  }

  async once() {
    try {
      for (let i = 0; i < TRIES; i++) if (await this.join()) { this.wait = WAIT; return; }
      throw new SourceError('busy');
    } catch (e) {
      if (!(e instanceof FileError || e instanceof SourceError)) throw e;
      if (this.stopped) return;
      this.show(e.kind);
      if (['offline', 'busy'].includes(e.kind)) { this.wait = Math.min(this.wait * 2, LOOK); this.soon(this.wait); }
    }
  }

  /** @returns {Promise<boolean>} false: somebody else wrote in the meantime */
  async join() {
    const { source, local, memory } = this, { rev: old, base } = memory.read() ?? { rev: null, base: emptyDoc() };
    const mine = local.read(), there = await source.read(old);
    const theirs = !there ? emptyDoc() : there.text === undefined ? base : readFile(there.text);
    const out = merge(base, mine, theirs), text = writeFile(out);
    let rev = there?.rev ?? null;
    if (there ? text !== writeFile(theirs) : !isEmpty(out)) {
      this.show('saving');
      const now = await source.write(text, rev);
      if (now === false) return false;
      rev = now;
    }
    if (this.stopped) return true;
    // somebody may have gone on working while the server answered: that is joined once more, and goes out the next time
    const now = local.read(), room = local.apply(merge(mine, now, out), now);
    if (!room) { this.show('room'); return true; }
    memory.write({ rev, base: out });
    this.at = Date.now();
    if (writeFile(now) !== writeFile(mine)) { this.show('saving'); this.soon(); } else this.show('saved');
    return true;
  }

  /** The page closes: what was not saved yet goes out without waiting for an answer. The next time finds it in the file. */
  last() {
    const m = this.memory.read();
    if (this.stopped || !this.timer || !m?.rev || this.status === 'login') return;
    const out = merge(m.base, this.local.read(), m.base), text = writeFile(out);
    if (text !== writeFile(m.base)) this.source.write(text, m.rev, true).catch(() => {});
  }

  /** Looks for what others did, as long as the page is on the screen. */
  watch() {
    const look = () => { if (!document.hidden && !this.timer) this.run(); };
    const every = setInterval(look, LOOK);
    document.addEventListener('visibilitychange', look); window.addEventListener('online', look);
    this.unwatch = () => { clearInterval(every); document.removeEventListener('visibilitychange', look); window.removeEventListener('online', look); };
  }

  stop() { this.stopped = true; clearTimeout(this.timer); this.timer = 0; this.unwatch?.(); }
}

/** One tab at a time: they have the same memory. Without locks (http) the version of the file still protects it. @param {() => Promise<void>} fn */
async function alone(fn) {
  const locks = globalThis.navigator?.locks;
  return locks ? locks.request('buildplans.sync', fn) : fn();
}
