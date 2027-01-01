// Keeps the stock of this browser as bookings (items.js). Every change reads the stored bookings first and joins them with its own, so
// another tab or another device (app/sync/) never loses one. The text box of the settings is the timber of the same stock;
// its old key `stock` is still written, so the offcuts of an older version came along and that version can still read them.
import { add, balance, cleanBooking, difference, forPlan, fromText, merge, take, textOf } from './items.js';

const KEY = 'bookings', TEXT = 'stock', VERSION = 1;

/** @typedef {import('./items.js').Item} Item @typedef {import('./items.js').Booking} Booking */

export class StockStore {
  /** @param {{ read: (k: string, std: any) => any, write: (k: string, v: any) => boolean }} storage @param {() => number} [now] */
  constructor(storage, now = Date.now) {
    this.storage = storage; this.now = now;
    /** @type {Booking[]} */ this.bookings = [];
    /** the booking that the text box is filling */ this.typing = /** @type {string | null} */ (null);
    /** the last change could not be saved */ this.unsaved = false;
    /** @type {Set<(how: 'own' | 'typed' | 'other') => void>} */ this.listeners = new Set();
    this.load();
  }

  /** Reads what is stored, also by another tab. */
  load() {
    this.join(this.storage.read(KEY, null)?.bookings);
    const text = this.storage.read(TEXT, ''), known = textOf(this.items, text);
    this.text = typeof text === 'string' ? text : '';
    if (this.text.trim() && known !== this.text.split('\n').filter((l) => l.trim()).join('\n')) this.type(this.text, 'text');   // of a version without bookings
    this.typing = null;
  }

  /** @param {any} list */
  join(list) {
    this.bookings = merge(this.bookings, (Array.isArray(list) ? list : []).map(cleanBooking).filter((b) => b !== null));
    Object.assign(this, balance(this.bookings));
  }
  /** What is there now. @type {Item[]} */ items = [];
  /** Taken more often than it was there. @type {Item[]} */ over = [];

  /** @param {'own' | 'typed' | 'other'} how */
  save(how) {
    this.join(this.storage.read(KEY, null)?.bookings);
    if (how !== 'typed') { this.typing = null; this.text = textOf(this.items, this.text); }
    this.unsaved = ![this.storage.write(KEY, { version: VERSION, bookings: this.bookings }), this.storage.write(TEXT, this.text)].every(Boolean);
    for (const fn of this.listeners) fn(how);
  }

  newId() { return `${this.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`; }

  /**
   * Books items in and out. @param {import('./items.js').What} what @param {{ in?: Item[], out?: Item[] }} move
   * @param {{ key?: string, name?: string, of?: string, id?: string }} [extra] @returns {string} the id of the booking, for undo
   */
  book(what, move, { id = this.newId(), ...extra } = {}) {
    const b = cleanBooking({ id, at: this.now(), what, in: move.in, out: move.out, ...extra });
    this.join([b]); this.save('own');
    return id;
  }

  undone(id) { return this.bookings.some((b) => b.id === `undo:${id}`); }

  /** Takes a booking back. The id follows from that booking: undone on two devices is undone once.
   * @param {string} id @returns {Item[]} what should have gone back off the stock but is not there any more */
  undo(id) {
    const b = this.bookings.find((x) => x.id === id);
    if (!b || this.undone(id) || b.what === 'undo') return [];
    const { taken, short } = take(add(this.items, b.out), b.in);
    this.book('undo', { in: b.out, out: taken }, { id: `undo:${id}`, of: id, name: b.name });
    return short;
  }

  /** The booking of something that was made and is not undone. @param {string} key */
  built(key) { return this.bookings.findLast((b) => b.what === 'built' && b.key === key && !this.undone(b.id)); }

  /** The text box changed: one booking as long as somebody goes on typing. @param {string} text @param {'typed' | 'text'} [how] */
  type(text, how = 'typed') {
    this.typing ??= this.newId();
    const base = balance(this.bookings.filter((b) => b.id !== this.typing)).items, { typing: id } = this;
    const at = Math.max(this.now(), (this.bookings.find((b) => b.id === id)?.at ?? 0) + 1);   // newer than the one it replaces
    this.text = text;
    this.join([{ id, at, what: 'text', ...difference(base, fromText(base, text)) }]);
    if (how === 'typed') this.save('typed');
    else { this.storage.write(KEY, { version: VERSION, bookings: this.bookings }); }
  }
  endTyping() { this.typing = null; }

  /** For calculate(): what the cutting plan may use. */
  plan() { return forPlan(this.items); }

  // ---------- other devices ----------
  exportData() { return { kind: 'buildplans.stock', version: VERSION, bookings: this.bookings }; }

  /** Joins the bookings of another device or a file. @param {any} data from exportData() @returns {number} how many were new or newer; -1: not a stock file */
  importData(data) {
    if (data?.kind !== 'buildplans.stock' || data.version !== VERSION || !Array.isArray(data.bookings)) return -1;
    const before = new Map(this.bookings.map((b) => [b.id, b.at]));
    this.join(data.bookings);
    const fresh = this.bookings.filter((b) => before.get(b.id) !== b.at).length;
    if (fresh) this.save('other');
    return fresh;
  }

  /** @param {(how: 'own' | 'typed' | 'other') => void} fn after every change; 'other' = from another tab or device @returns {() => void} stops it */
  onChange(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }

  /** Another tab wrote something. @param {string | null} key */
  changed(key) {
    if (key !== null && !key.endsWith(KEY)) return;
    if (key === null) this.bookings = [];   // everything was cleared
    this.load();
    for (const fn of this.listeners) fn('other');
  }
}
