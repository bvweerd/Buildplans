// "I made this": shows what goes off the stock, which offcuts come back and what was not in the stock, and books it after a yes.
import { bookBuilt } from './items.js';
import { detail, quantity, title } from './names.js';
import { openDialog } from './dialog.js';
import { esc, t } from '../markup.js';
import { locale } from '../../language.js';

/** @typedef {import('./items.js').Item} Item */

/** @param {{ res: any, store: import('./store.js').StockStore, key: string, name: string, done: (id: string) => void }} what */
export function openBuilt({ res, store, key, name, done }) {
  const { cat } = res, { out, back, short } = bookBuilt(store.items, res), before = store.built(key);
  const words = (/** @type {Item} */ i) => `<span class="what"><strong>${esc(title(i, cat))}</strong><small>${esc(detail(i, cat))}</small></span><span class="buy">${esc(quantity(i))}</span>`;
  const choice = (head, list, which) => (list.length ? `<h3>${head}</h3><ul class="items">${list.map((i, n) => `<li><label><input type="checkbox" checked data-${which}="${n}">${words(i)}</label></li>`).join('')}</ul>` : '');
  const { body, dialog } = openDialog('builtDialog', t('Made: {name}', { name }));
  const date = before && new Intl.DateTimeFormat(locale(), { dateStyle: 'medium' }).format(before.at);
  body.innerHTML = `
    ${before ? `<div class="message warning">${esc(t('This was already taken from the stock on {date}. Only go on if you made it once more.', { date }))}</div>` : ''}
    ${out.length ? '' : `<p>${t('Nothing this design needs is in your stock, so nothing goes off.')}</p>`}
    ${choice(t('Goes off the stock'), out, 'out')}
    ${choice(t('Offcuts that come back'), back, 'back')}
    ${short.length ? `<details class="extra"><summary>${t('Not in your stock')} (${short.length})</summary><p class="hint">${t('The design needs this too. It was not in your stock, so nothing is taken off for it.')}</p>
      <ul class="items short">${short.map((i) => `<li>${words(i)}</li>`).join('')}</ul></details>` : ''}
    <div class="actions"><button type="button" class="button" id="bookBuilt"${out.length || back.length ? '' : ' disabled'}>${before ? t('Take it off once more') : t('Take it from the stock')}</button>
      <button type="button" class="button silent" data-do="close">${t('Cancel')}</button></div>`;
  body.querySelector('#bookBuilt').addEventListener('click', () => {
    const on = (list, which) => list.filter((_, n) => /** @type {HTMLInputElement} */ (body.querySelector(`[data-${which}="${n}"]`)).checked);
    const id = store.book('built', { out: on(out, 'out'), in: on(back, 'back') }, { key, name });
    dialog.close(); done(id);
  });
}
