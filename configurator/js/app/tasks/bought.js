// What a project did to the stock: what was bought for it, and whether it was made. Ids follow from what they are about, so two devices
// that do the same without knowing of each other count once. No DOM.
import { print } from '../sync/merge.js';

/** @typedef {import('../stock/store.js').StockStore} StockStore */
const keyOf = (/** @type {string} */ project) => `project:${project}`;

/** Bought lines go into the stock. A line that was booked before and has to be bought again is a new purchase.
 * @param {StockStore} stock @param {string} project id @param {string} name @param {import('./shopping.js').Line[]} lines */
export function bookBought(stock, project, name, lines) {
  for (const l of lines) {
    const first = `bought:${project}:${print(`${l.key} ${l.facts}`)}`; let id = first;
    for (let n = 2; stock.bookings.some((b) => b.id === id); n++) id = `${first}.${n}`;
    stock.book('add', { in: [l.item] }, { id, key: keyOf(project), name });
  }
}

/** The booking of the time this project was made; undefined: not made, or it is going to be made once more. @param {StockStore} stock @param {string} project */
export function standing(stock, project) {
  const b = stock.built(keyOf(project));
  return b && !stock.bookings.some((x) => x.id === `again:${b.id}`) ? b : undefined;
}
/** From now on everything is for another one; an empty booking, so that every device knows. @param {StockStore} stock @param {string} project */
export function again(stock, project) {
  const b = standing(stock, project);
  if (b) stock.book('edit', {}, { id: `again:${b.id}`, key: keyOf(project) });
}
