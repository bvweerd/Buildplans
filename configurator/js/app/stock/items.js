// What somebody has in stock, as plain data: items go in and out, and a booking remembers what went in and what went out. The
// present stock is the sum of the bookings, so bookings of two devices can be joined in any order. Pure, no DOM, no storage.
import { parseStock } from '../../analysis/lists.js';

/**
 * @typedef {{ kind: 'timber' | 'sheet' | 'hardware' | 'finish', id?: string, size?: string, group?: string, length?: number, width?: number,
 *   count: number, price?: number, unit: 'pcs' | 'l' | 'm2' | 'm', note?: string }} Item
 *   id: key in the catalogue (a kind of sheet, a screw, hardware, a finish); size: section ("45x95"), thickness of a sheet, or M10;
 *   group: kind of wood or material of a screw (left out: unknown, goes for every one); price: for the whole count, in SEK
 * @typedef {'text' | 'add' | 'receipt' | 'edit' | 'built' | 'undo' | 'import'} What
 * @typedef {{ id: string, at: number, what: What, in: Item[], out: Item[], of?: string, key?: string, name?: string }} Booking
 *   of: the booking this one takes back; key: what was built (project or design with its settings); name: how it was called
 */

const KINDS = ['timber', 'sheet', 'hardware', 'finish'], UNITS = ['pcs', 'l', 'm2', 'm'];
const WHAT = ['text', 'add', 'receipt', 'edit', 'built', 'undo', 'import'];
/** Sheets and boards narrower or shorter than this are not worth keeping (mm). */
const SHEET_REST = 200;
const round = (x) => Math.round(x * 1000) / 1000;
const text = (x) => (x == null || String(x).trim() === '' ? undefined : String(x).trim().slice(0, 120).trim());
const size = (x) => { const n = Math.round(Number(x)); return n > 0 && n < 100000 ? n : undefined; };

/** The same thing, whatever the count and the price. @param {Item} i */
export const keyOf = (i) => JSON.stringify([i.kind, i.id, i.size, i.group, i.length, i.width, i.unit, i.note]);

/** An item from outside (typed, a file, a receipt) in its own form; null when it cannot be one. @param {any} x @returns {Item | null} */
export function clean(x) {
  const count = round(Number(x?.count));
  if (!x || !KINDS.includes(x.kind) || !(count > 0) || count > 1e6) return null;
  const item = { kind: x.kind, id: text(x.id), size: text(x.size)?.toLowerCase().replaceAll('×', 'x').replaceAll(' ', ''), group: text(x.group), length: size(x.length), width: size(x.width),
    count, price: round(Number(x.price)) > 0 && Number.isFinite(Number(x.price)) ? round(Number(x.price)) : undefined, unit: UNITS.includes(x.unit) ? x.unit : x.kind === 'finish' ? 'l' : 'pcs', note: text(x.note) };
  if (item.kind === 'timber' && (!/^\d+(x\d+)*(\.\d+)?$/.test(item.size ?? '') || !item.length)) return null;
  if (item.kind === 'sheet') {
    item.id ??= item.group; item.group = undefined;
    if (!item.id || !(Number(item.size) > 0) || !item.width || !item.length) return null;
    [item.width, item.length] = [Math.min(item.width, item.length), Math.max(item.width, item.length)];
  }
  if (item.kind === 'hardware' && item.size) item.size = item.size.toUpperCase();   // M10
  if (!item.id && !item.size && !item.note) return null;
  return /** @type {Item} */ (Object.fromEntries(Object.entries(item).filter(([, v]) => v !== undefined)));
}
/** @param {any} list @returns {Item[]} */
export const cleanAll = (list) => (Array.isArray(list) ? list.map(clean).filter((x) => x !== null) : []);

const part = (item, count) => ({ ...item, count: round(count), ...(item.price ? { price: round(item.price * count / item.count) } : {}) });

/** Puts items into the stock; the same thing twice becomes one line. @param {Item[]} stock @param {Item[]} items @returns {Item[]} */
export function add(stock, items) {
  const out = new Map(stock.map((i) => [keyOf(i), i]));
  for (const i of items) {
    const k = keyOf(i), old = out.get(k), price = (old?.price ?? 0) + (i.price ?? 0);
    out.set(k, old ? { ...old, count: round(old.count + i.count), ...(price ? { price: round(price) } : {}) } : i);
  }
  return [...out.values()];
}

/** Can this item in stock be used for what is needed? @param {Item} item @param {Item} need */
function fits(item, need) {
  if (item.kind !== need.kind || item.id !== need.id || item.size !== need.size || item.unit !== need.unit) return false;
  if (!item.id && item.kind !== 'timber' && item.note !== need.note) return false;
  if (item.group && need.group && item.group !== need.group) return false;
  return item.kind === 'sheet' ? (item.width ?? 0) >= (need.width ?? 0) && (item.length ?? 0) >= (need.length ?? 0) : item.length === need.length;
}

/**
 * Takes what is needed out of the stock, as far as it is there: the very same thing first, then what also goes for it.
 * @param {Item[]} stock @param {Item[]} need
 * @returns {{ stock: Item[], taken: Item[], short: Item[] }} taken: the items as they were in stock; short: what was not there
 */
export function take(stock, need) {
  let left = stock.slice(); const taken = [], short = [];
  for (const n of need) {
    let open = n.count; const same = (i) => (keyOf(i) === keyOf(n) ? 0 : i.group === n.group ? 1 : 2);
    for (const i of left.filter((x) => fits(x, n)).sort((a, b) => same(a) - same(b) || (a.width ?? 0) * (a.length ?? 0) - (b.width ?? 0) * (b.length ?? 0))) {
      if (open <= 0) break;
      const count = round(Math.min(open, i.count));
      taken.push(part(i, count)); open = round(open - count);
      left = count >= i.count ? left.filter((x) => x !== i) : left.map((x) => (x === i ? part(i, i.count - count) : x));
    }
    if (open > 0) short.push(part(n, open));
  }
  return { stock: left, taken: add([], taken), short: add([], short) };
}

/** Takes items back out of the stock: only the very same things, nothing that merely goes for them. @param {Item[]} stock @param {Item[]} items
 * @returns {{ taken: Item[], short: Item[] }} */
export function takeSame(stock, items) {
  const there = new Map(stock.map((i) => [keyOf(i), i.count])), taken = [], short = [];
  for (const i of add([], items)) {
    const n = Math.min(i.count, there.get(keyOf(i)) ?? 0);
    if (n > 0) taken.push(part(i, n));
    if (n < i.count) short.push(part(i, i.count - n));
  }
  return { taken, short };
}

// ---------- what a design uses ----------
/** What is left of a sheet when a corner of x × y is used: two pieces, cut so that the largest one is as large as possible.
 * @param {{ width: number, length: number }} sheet @returns {number[][]} */
function around({ width, length }, x, y) {
  const long = [[width - x, length], [x, length - y]], across = [[width, length - y], [width - x, y]], largest = (list) => Math.max(...list.map(([a, b]) => a * b));
  return largest(long) >= largest(across) ? long : across;
}


/** Boards and sheets of the cutting plan: from the stock, bought for it, and what is left of them. */
function materialOf({ cutPlan: plan, cat }) {
  const need = [], bought = [], back = [];
  for (const s of plan.sections) for (const p of s.boards) {
    const group = p.stock ? p.ownGroup : s.group, board = { kind: 'timber', size: s.section, group, length: p.length, count: 1 };
    (p.stock ? need : bought).push(board);
    if (p.restUsable) back.push({ ...board, length: Math.floor(p.rest) });
  }
  for (const p of plan.sheets.filter((x) => !x.error)) {
    const sheet = { kind: 'sheet', id: p.kind, size: p.thickness };
    for (const o of p.own ?? []) need.push({ ...sheet, ...o, count: 1 });
    if (p.count) bought.push({ ...sheet, width: p.format.b, length: p.format.l, count: p.count });
    const { b, l } = p.format, uses = p.sheetsLayout ? p.sheetsLayout.map((x) => [x.used, l]) : p.strips.map((x) => [b, x.used]);
    const rest = uses.flatMap(([x, y], n) => {   // your own sheet can be larger than the format of the shop: what is beyond it stays too
      const s = p.own?.[n] ?? { width: b, length: l }, width = Math.min(s.width, s.length), length = Math.max(s.width, s.length), kerf = cat.sawCut;
      return around({ width, length }, x === b && width > b ? b + kerf : x, y === l && length > l ? l + kerf : y);
    });
    for (const [width, length] of rest) if (Math.min(width, length) >= SHEET_REST) back.push({ ...sheet, width: Math.floor(width), length: Math.floor(length), count: 1 });
  }
  return { need: cleanAll(need), bought: cleanAll(bought), back: cleanAll(back) };
}

/** Screws, bolts, hardware and glue. */
function fasteningOf({ model, design, cat }) {
  const out = [], put = (x) => out.push({ kind: 'hardware', count: 1, ...x });
  for (const f of model.fastening) {
    if (f.kind !== 'bolt') { put({ id: f.type, length: f.L, group: f.mat }); continue; }
    put({ id: 'carriageBolt', size: `M${f.d}`, length: f.L, group: f.mat });
    put({ id: 'washer', size: `M${f.d}`, group: f.mat });
    if (f.nut !== false) put({ id: f.nut ?? 'nutHex', size: `M${f.d}`, group: f.mat, count: f.nuts ?? 1 });
  }
  for (const o of model.other) put(o.id ? { id: o.id, count: o.count } : { note: o.name, count: o.count });
  const id = model.glueName ?? (!model.wetGlue && (design.wetGlue ?? design.outside) === false ? 'glueLine_inside' : 'glueLine_outside');   // as makeFasteningList() does
  if (model.glueLine > 0) put({ id, count: model.glueLine * cat.fix.other[id].ml_per_connection / 1000, unit: 'l' });
  return cleanAll(out);
}

/** Oil, paint and sanding discs: the quantities of the finish list. */
function finishOf({ finish, params, cat }) {
  const { finishes, steel, sandpaper } = cat.fin;
  return cleanAll(finish.lines.map((a) => {
    if (a.name === sandpaper.name) return { kind: 'finish', id: 'sandpaper', count: Math.max(1, Math.ceil(finish.m2 * sandpaper.discs_per_m2)), unit: 'pcs' };
    const own = finishes[params.finish]?.name === a.name, i = (steel?.[params.steelFinish] ?? []).findIndex((x) => x.name === a.name);
    return { kind: 'finish', id: own ? params.finish : `${params.steelFinish}.${i}`, count: parseFloat(a.count), unit: 'l' };
  }));
}

/** Everything besides boards and sheets that a design uses. @param {any} res @returns {Item[]} */
export const suppliesOf = (res) => add([], [...fasteningOf(res), ...finishOf(res)]);

/**
 * Something was made: what goes off the stock, which offcuts come back, and what was not in the stock.
 * @param {Item[]} stock @param {any} res result of calculate() with this stock
 * @returns {{ stock: Item[], out: Item[], back: Item[], short: Item[] }}
 */
export function bookBuilt(stock, res) {
  const { need, bought, back } = materialOf(res), r = take(stock, [...need, ...suppliesOf(res)]);
  return { stock: add(r.stock, back), out: r.taken, back: add([], back), short: add([], [...bought, ...r.short]) };
}

/** Pack sizes in the shop, in the unit of the item (pieces or litres); [] when the catalogue does not know. @param {Item} i @param {any} cat */
function packsOf(i, cat) {
  const { finishes, steel, sandpaper } = cat.fin, id = i.id ?? '';
  if (i.kind === 'finish') {
    if (id === 'sandpaper') return sandpaper.packs.map((p) => p.discs);
    const [kind, at] = id.split('.'), a = finishes[id] ?? steel?.[kind]?.[at];
    return (a?.packs ?? []).map((p) => p.l);
  }
  if (i.kind !== 'hardware') return [];
  const glue = cat.fix.other[id];
  if (glue?.content_ml) return [glue, glue.small].filter(Boolean).map((p) => p.content_ml / 1000);
  return cat.fix.screws[id]?.packs ?? cat.fix.hardware[id]?.packs ?? [];
}

/**
 * What still has to be bought for a design. Boards and sheets are those of the cutting plan, which used the stock already; the rest is
 * what is needed less what is in stock.
 * @param {any} res result of calculate() with this stock (options.stock = forPlan(stock)) @param {Item[]} stock
 * @returns {(Item & { pack?: number, packs?: number })[]} count = what is needed, boards in a length for sale; where the catalogue knows
 *   packs: buy `packs` packs of `pack` (pieces or litres; for screws with 10% spare)
 */
export function toBuy(res, stock) {
  const { bought } = materialOf(res), { short } = take(stock, suppliesOf(res));
  return [...add([], bought), ...short.map((i) => {
    const sizes = packsOf(i, res.cat).sort((a, b) => a - b), want = Object.hasOwn(res.cat.fix.screws, i.id ?? '') ? Math.ceil(i.count * 1.1) : i.count;
    if (!sizes.length) return i;
    const pack = sizes.find((p) => p >= want) ?? sizes[sizes.length - 1];
    return { ...i, pack, packs: Math.ceil(round(want / pack)) };
  })];
}

// ---------- bookings ----------
/** @param {any} b @returns {Booking | null} */
export function cleanBooking(b) {
  if (!b || typeof b.id !== 'string' || !b.id || b.id.length > 80 || !WHAT.includes(b.what)) return null;
  const { id, what } = b, extra = Object.fromEntries(['of', 'key', 'name'].flatMap((k) => (typeof b[k] === 'string' ? [[k, b[k].slice(0, 2000)]] : [])));
  return { id, at: Number(b.at) > 0 && Number(b.at) <= 8.64e15 ? Number(b.at) : 0, what, in: cleanAll(b.in), out: cleanAll(b.out), ...extra };
}

/** Joins two lists of bookings: everything once, of two versions the one changed last. The order does not matter.
 * @param {Booking[]} a @param {Booking[]} b @returns {Booking[]} */
export function merge(a, b) {
  const out = new Map();
  for (const x of [...a, ...b]) {
    const old = out.get(x.id);
    if (!old || x.at > old.at || (x.at === old.at && JSON.stringify(x) > JSON.stringify(old))) out.set(x.id, x);
  }
  return [...out.values()].sort((x, y) => x.at - y.at || (x.id < y.id ? -1 : 1));
}

/** The stock the bookings add up to. over: taken more often than it was there (on two devices at once).
 * @param {Booking[]} bookings @returns {{ items: Item[], over: Item[] }} */
export function balance(bookings) {
  const sums = new Map();
  for (const b of bookings) for (const [list, sign] of /** @type {[Item[], number][]} */ ([[b.in, 1], [b.out, -1]])) for (const i of list) {
    const k = keyOf(i), s = sums.get(k) ?? sums.set(k, { item: i, count: 0, price: 0 }).get(k);
    s.count += sign * i.count; s.price += sign * (i.price ?? 0);
  }
  const all = [...sums.values()].map(({ item: { price: _, ...item }, count, price }) => ({ ...item, count: round(count), ...(round(price) > 0 ? { price: round(price) } : {}) }));
  return { items: all.filter((i) => i.count > 0), over: all.filter((i) => i.count < 0).map((i) => ({ ...i, count: -i.count })) };
}

// ---------- the text box: timber as "45x95 1200, 800" ----------
const pieces = (line) => parseStock(line).map((p) => `${p.size} ${p.length}`);

/** The timber as text. Lines of the text before stay as they were typed as long as they are still right, and so do lines that
 * are not about timber. @param {Item[]} stock @param {string} [before] */
export function textOf(stock, before = '') {
  const left = new Map(); let free = 0;
  for (const i of stock) if (i.kind === 'timber' && /^\d+x/.test(i.size ?? '')) left.set(`${i.size} ${i.length}`, (left.get(`${i.size} ${i.length}`) ?? 0) + i.count);
  const lines = before.split('\n').filter((line) => {
    const want = pieces(line), after = new Map(left);
    for (const p of want) { const n = after.get(p) ?? 0; if (n < 1) return false; after.set(p, n - 1); }
    for (const [k, n] of after) left.set(k, n);
    return true;
  });
  const sizes = new Map();
  for (const [k, n] of left) { const [s, l] = k.split(' '); for (let i = 0; i < Math.floor(n) && free < 2000; i++, free++) sizes.set(s, [...(sizes.get(s) ?? []), Number(l)]); }
  const out = lines.filter((l) => l.trim());
  for (const [s, l] of sizes) {
    const more = l.sort((a, b) => b - a).join(', '), at = out.findIndex((line) => { const p = pieces(line); return p.length && p.every((x) => x.startsWith(`${s} `)); });
    if (at < 0) out.push(`${s} ${more}`); else out[at] += `, ${more}`;
  }
  return out.join('\n');
}

/** What somebody changed in the text: only that goes in or out, whatever else came into the stock meanwhile. What goes out is a board
 * of that size in stock, of any wood. @param {Item[]} stock @param {string} before the text as it was @param {string} typed
 * @returns {{ in: Item[], out: Item[] }} */
export function retype(stock, before, typed) {
  const [from, to] = [before, typed].map((x) => add([], cleanAll(parseStock(x).map((p) => ({ kind: 'timber', size: p.size, length: p.length, count: 1 })))));
  return { in: takeSame(from, to).short, out: take(stock, takeSame(to, from).short).taken };
}

/** For the cutting plan: every board by itself, and the sheets. @param {Item[]} stock
 * @returns {(import('../../analysis/lists.js').StockBoard | import('../../analysis/lists.js').StockSheet)[]} */
export function forPlan(stock) {
  return stock.flatMap(/** @returns {any[]} */ (i) => (i.kind === 'timber' ? Array.from({ length: Math.min(500, Math.floor(i.count)) }, () => ({ size: i.size, length: i.length, ...(i.group ? { group: i.group } : {}) }))
    : i.kind === 'sheet' ? [{ sheet: i.id, thickness: Number(i.size), width: i.width, length: i.length, count: Math.floor(i.count) }] : []));
}
