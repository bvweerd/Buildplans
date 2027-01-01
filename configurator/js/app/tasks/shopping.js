// What still has to be bought for a design, as lines to tick off in a shop: the rows of the checklist (ticks.js) less what is in
// stock. The cutting plan used own boards and sheets already; toBuy() takes off the rest. Pure.
import { compare, shoppingItems } from '../ticks.js';
import { toBuy } from '../stock/items.js';
import { detail, title } from '../stock/names.js';
import { dec, kr, t } from '../markup.js';

/**
 * @typedef {import('../stock/items.js').Item} Item
 * @typedef {{ key: string, buy: string, facts: string, title: string, text: string, done: boolean, item: Item, name: string }} Line
 *   key and buy: the row of the checklist and its quantity there; facts: what has to be bought, the same in every language; title and text: of the task; item: what comes into the stock when it was bought
 */

/** "4 × 45 × 95, 3.6 m" or "Deck screw 5×60: 2 × 200 pcs" */
function lineTitle(i, name) {
  const what = name.replace(' · ', ', ');
  if (i.pack) return `${what}: ${i.packs} × ${dec(i.pack)} ${i.unit === 'l' ? 'l' : t('pcs')}`;
  return i.unit === 'pcs' ? `${dec(i.count)} × ${what}` : `${what}: ${dec(i.count)} ${i.unit}`;
}

/**
 * @param {any} res result of calculate() with this stock @param {any} cat @param {Item[]} stock @param {import('../ticks.js').Marks} marks ticks of the project
 * @returns {Line[]} timber, sheets, fasteners and hardware, finish
 */
export function shoppingLines(res, cat, stock, marks) {
  const { rows } = compare(shoppingItems(res, cat), marks), whole = toBuy(res, []), taken = new Set();
  return toBuy(res, stock).flatMap((i) => {
    const name = t(title(i, cat)), of = detail({ ...i, note: undefined }, cat);
    const row = rows.find((r) => !taken.has(r.key) && r.title === name && (!of || r.note.split(' · ').includes(of)));
    if (!row) return [];
    taken.add(row.key);
    // the price of the row is for everything; a part of it may be in stock
    const all = i.kind === 'hardware' || i.kind === 'finish' ? whole.find((x) => x.kind === i.kind && title(x, cat) === title(i, cat) && x.group === i.group) : null;
    const price = row.price * (all ? Math.min(1, (i.pack && all.pack ? i.pack * i.packs : i.count) / (all.pack ? all.pack * all.packs : all.count)) : 1);
    const { pack, packs, ...item } = i, count = pack && packs ? pack * packs : i.count;
    return [{ key: row.key, buy: row.buy, facts: `${count} ${Math.round(price)}`, name: row.title, title: lineTitle(i, name), done: row.done,
      text: [row.note, price ? t('About {price}', { price: kr(price) }) : ''].filter(Boolean).join('\n'), item: { ...item, count, ...(price ? { price: Math.round(price) } : {}) } }];
  });
}
