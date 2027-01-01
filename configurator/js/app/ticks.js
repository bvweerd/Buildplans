// The ticks on the shopping list, per project (or per design as long as it is not saved as a project). A tick remembers what
// was bought: it only counts while the list asks for exactly that. No DOM.
import { m, short, section, t } from './markup.js';

const PLACE = 'buildplans.ticks.';

/**
 * @typedef {{ key: string, group: string, title: string, note: string, buy: string, price: number }} Item
 *   key = article and size, without the quantity; buy = English source text of the quantity; title and note are translated; price in SEK
 * @typedef {Record<string, { buy: string, title: string }>} Marks
 */

/** The shopping list as separate items to tick, in the order of the shopping tab. @param {any} res @param {any} cat @returns {Item[]} */
export function shoppingItems(res, cat) {
  const out = [], seen = new Map();
  const add = (key, item) => {
    const n = (seen.get(key) ?? 0) + 1; seen.set(key, n);
    out.push({ key: n > 1 ? `${key}#${n}` : key, ...item, note: item.note.filter(Boolean).join(' · ') });
  };
  for (const s of res.cutPlan.sections) for (const i of s.purchase)
    add(`timber|${s.group}|${s.section}|${i.length}|${i.short ? 1 : 0}`, { group: cat.isSteel(s.group) ? 'Steel' : 'Timber', title: `${section(s.section)} · ${m(i.length)}`, note: [short(t(cat.nameGroup(s.group))), cat.group(s.group)?.name_sv, i.short ? t('short length') : ''], buy: `${i.count} ×`, price: i.count * i.length / 1000 * i.pricePerM });
  for (const p of res.cutPlan.sheets.filter((x) => !x.error && x.count))
    add(`sheet|${p.kind}|${p.thickness}|${p.format.b}|${p.format.l}`, { group: 'Timber', title: `${t(cat.sheet(p.kind)?.name ?? p.kind)} · ${p.thickness} × ${p.format.b} × ${p.format.l} mm`, note: [cat.sheet(p.kind)?.name_sv], buy: `${p.count} ×`, price: p.price });
  for (const b of res.fastening) add(`fastener|${b.name}|${b.mat}`, { group: 'Fasteners', title: t(b.name), note: [b.sv, short(t(b.mat))], buy: String(b.buying), price: b.price });
  for (const a of res.finish.lines) add(`finish|${a.name}`, { group: 'Finish', title: t(a.name), note: [], buy: String(a.buying), price: a.price });
  return out;
}

export class Ticks {
  /** @param {Storage | null} store */
  constructor(store) {
    this.store = store;
    /** ticks that could not be saved: they count until the page closes @type {Map<string, Marks>} */
    this.unsaved = new Map();
    this.slot = '';
    /** something was ticked here */ this.changed = () => {};
  }

  /** @param {string} [slot] @returns {Marks} */
  read(slot = this.slot) {
    if (this.unsaved.has(slot)) return this.unsaved.get(slot);
    try { const v = JSON.parse(this.store.getItem(PLACE + slot) ?? '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch { return {}; }
  }

  /** @param {Marks} marks @param {string} [slot] @returns {boolean} false: they are only kept until the page closes */
  write(marks, slot = this.slot) {
    queueMicrotask(() => this.changed());
    try {
      if (Object.keys(marks).length) this.store.setItem(PLACE + slot, JSON.stringify(marks)); else this.store.removeItem(PLACE + slot);
      this.unsaved.delete(slot); return true;
    } catch { this.unsaved.set(slot, marks); return false; }
  }

  /** Reads first, so ticks made in another tab stay. @param {Item} item @param {boolean} on @returns {boolean} saved? */
  set(item, on) {
    const { [item.key]: _, ...marks } = this.read();
    return this.write(on ? { ...marks, [item.key]: { buy: item.buy, title: item.title } } : marks);
  }

  /** Is a change of this key in another tab about the ticks shown here? @param {string | null} key */
  mine(key) { return key === null || key === PLACE + this.slot; }
}

/**
 * What the ticks say about the list of today.
 * @param {Item[]} items @param {Marks} marks
 * @returns {{ rows: (Item & { done: boolean, before: string | null })[], gone: { key: string, title: string, buy: string }[], done: number }}
 *   before: ticked with another quantity than the list asks now; gone: ticked, but no longer on the list
 */
export function compare(items, marks) {
  const rows = items.map((i) => {
    const mark = Object.hasOwn(marks, i.key) ? marks[i.key] : null, done = mark?.buy === i.buy;
    return { ...i, done, before: mark && !done ? String(mark.buy) : null };
  });
  const now = new Set(items.map((i) => i.key));
  const gone = Object.entries(marks).filter(([k]) => !now.has(k)).map(([key, x]) => ({ key, title: String(x?.title ?? key), buy: String(x?.buy ?? '') }));
  return { rows, gone, done: rows.filter((r) => r.done).length };
}
