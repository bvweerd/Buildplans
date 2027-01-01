// A dialog of the stock: made when it opens for the first time, in the look of the other dialogs of the page.
import { esc, t } from '../markup.js';

/** @param {string} id @param {string} title translated @returns {{ dialog: HTMLDialogElement, body: HTMLElement }} */
export function openDialog(id, title) {
  let dialog = /** @type {HTMLDialogElement | null} */ (document.getElementById(id));
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.id = id; dialog.className = 'stock'; dialog.setAttribute('aria-labelledby', `${id}Title`);
    dialog.addEventListener('click', (e) => { if (/** @type {HTMLElement} */ (e.target).closest('[data-do="close"]')) dialog.close(); });
    document.body.append(dialog);
  }
  dialog.innerHTML = `<div class="dialogHead"><h2 id="${id}Title" tabindex="-1" autofocus>${esc(title)}</h2><button type="button" class="button silent" data-do="close">${t('Close')}</button></div>
    <div class="notice" role="status"></div><div class="body"></div>`;
  for (const other of document.querySelectorAll('dialog[open]')) /** @type {HTMLDialogElement} */ (other).close();
  dialog.showModal();
  return { dialog, body: dialog.querySelector('.body') };
}
