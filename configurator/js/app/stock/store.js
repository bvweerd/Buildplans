// Keeps the stock of this browser as bookings (items.js). Every change reads the stored bookings first and joins them with its own, so
// another tab or another device (app/sync/) never loses one. The text box of the settings is the timber of the same stock;
// its old key `stock` is still written, for the lines that are not timber and for an older version; it is read as timber only when there
// are no bookings yet.
import { add, balance, cleanBooking, forPlan, merge, retype, takeSame, textOf } from './items.js';

const KEY = 'bookings', TEXT = 'stock', VERSION = 1;

/** @typedef {import('./items.js').Item} Item @typedef {import('./items.js').Booking} Booking */

export class StockStore {
  /** @param {{ read: (k: string, std: any) => any, write: (k: string, v: any) => boolean }} storage @param {() => number} [now] */
  constructor(storage, now = Date.now) {
    this.storage = storage; this.now = now;
    /** @type {Booking[]} */ this.bookings = [];
    /** the booking that the text box is filling, and the text before it */ this.typing = /** @type {{ id: string, before: string } | null} */ (null);
    /** the last change could not be saved */ this.unsaved = false;
    /** @type {Set<(how: 'own' | 'typed' | 'other') => void>} */ this.listeners = new Set();
    this.load();
    if (!this.storage.read(KEY, null)) this.takeOld();
  }

  /** Reads what is stored, also by another tab. Books nothing. */
  load() {
    this.join(this.storage.read(KEY, null)?.bookings);
    const text = this.storage.read(TEXT, '');
    this.text = textOf(this.items, typeof text === 'string' ? text : '');
    this.typing = null;
  }

  /** The offcuts of a version without bookings. */
  takeOld() {
    const text = this.storage.read(TEXT, ''), old = retype([], '', typeof text === 'string' ? text : '');
    if (!old.in.length) return;
    this.text = text;
    this.join([{ id: this.newId(), at: this.now(), what: 'text', ...old }]);
    this.storage.write(KEY, { version: VERSION, bookings: this.bookings });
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
    if (how !== 'typed') this.typing = null;
    this.text = textOf(this.items, this.text);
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
    // what this used may come from a purchase that was taken back afterwards: that has nowhere to go back to
    const later = this.bookings.filter((u) => u.what === 'undo' && u.at > b.at), owed = balance([...later, ...this.bookings.filter((x) => later.some((u) => u.of === x.id))]).items;
    const back = takeSame(owed, b.out).short, { taken, short } = takeSame(add(this.items, back), b.in);
    this.book('undo', { in: back, out: taken }, { id: `undo:${id}`, of: id, name: b.name });
    return short;
  }

  /** The booking of something that was made and is not undone. @param {string} key */
  built(key) { return this.bookings.findLast((b) => b.what === 'built' && b.key === key && !this.undone(b.id)); }

  /** A text box changed: one booking as long as somebody goes on typing, of what differs from the text before.
   * @param {string} text @param {string} before what the box showed until now; the stock can have more by then */
  type(text, before) {
    this.typing ??= { id: this.newId(), before };
    const { id, before: first } = this.typing, old = this.bookings.find((b) => b.id === id);
    const move = retype(balance(this.bookings.filter((b) => b.id !== id)).items, first, text);
    this.text = text;
    if (old || move.in.length || move.out.length) this.join([{ id, at: Math.max(this.now(), (old?.at ?? 0) + 1), what: 'text', ...move }]);   // newer than the one it replaces
    this.save('typed');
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
    if (key !== null && ![KEY, TEXT].some((k) => key === `buildplans.${k}`)) return;
    if (key === null) this.bookings = [];   // everything was cleared
    this.load();
    for (const fn of this.listeners) fn('other');
  }
}
