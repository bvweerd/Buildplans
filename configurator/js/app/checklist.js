// The shopping list to tick in the store: the same items as the shopping tab, large rows, progress and the ticks (ticks.js).
import { Ticks, compare, shoppingItems } from './ticks.js';
import { browserStorage } from './projects.js';
import { storage } from './state.js';
import { esc, t } from './markup.js';

const $ = (s) => document.querySelector(s);
/** A quantity is English source text ("1 × fp 200", "4 pcs"). */
const amount = (s) => (/\p{L}/u.test(s) ? t(s) : s);

const rowHtml = (r, i) => `<li><label><input type="checkbox" data-i="${i}"><span class="what"><strong>${esc(r.title)}</strong>${r.note ? `<small>${esc(r.note)}</small>` : ''}<span class="before"></span></span><span class="buy">${esc(amount(r.buy))}</span></label></li>`;

export class Checklist {
  /** @param {any} state @param {import('./notice.js').Notice} notice */
  constructor(state, notice) {
    this.state = state; this.notice = notice;
    this.ticks = new Ticks(browserStorage());
    /** @type {import('./ticks.js').Item[]} */ this.items = [];
    this.el = $('#checklist');
    this.on = storage.read('checklist', false) === true;
    $('#showChecklist').addEventListener('click', () => { this.on = !this.on; storage.write('checklist', this.on); this.show(); });
    this.el.addEventListener('change', (e) => {
      const item = this.items[e.target.dataset.i];
      if (item) { this.kept(this.ticks.set(item, e.target.checked)); this.paint(); }
    });
    this.el.addEventListener('click', (e) => {
      if (e.target.id === 'clearTicks') this.drop(() => true, t('All ticks cleared.'));
      if (e.target.id === 'clearGone') { const now = new Set(this.items.map((i) => i.key)); this.drop((k) => !now.has(k), t('Removed from the checklist.')); }
    });
    window.addEventListener('storage', (e) => { if (this.ticks.mine(e)) this.paint(); });
  }

  /** Takes ticks away, with a way back. @param {(key: string) => boolean} which @param {string} text */
  drop(which, text) {
    const { slot } = this.ticks, all = Object.entries(this.ticks.read()), away = all.filter(([k]) => which(k));
    this.kept(this.ticks.write(Object.fromEntries(all.filter(([k]) => !which(k)))));
    this.paint();
    $('#progress').focus();   // the button used may be gone
    this.notice.show('ticks', text, [{ label: t('Undo'), run: () => { this.kept(this.ticks.write({ ...Object.fromEntries(away), ...this.ticks.read(slot) }, slot)); this.paint(); } }]);
  }

  /** @param {boolean} saved */
  kept(saved) {
    if (saved) this.notice.hide('ticksLost');
    else this.notice.show('ticksLost', t('The ticks are not saved: this browser has no room left or does not allow storage. They are gone when you close this page.'), [], true);
  }

  /** The ticks of a project, or of a design that is not a project. @param {string} slot */
  use(slot) { this.ticks.slot = slot; }

  show() {
    $('#showChecklist').setAttribute('aria-pressed', String(this.on));
    $('#purchase').hidden = this.on; this.el.hidden = !this.on; $('#priceHint').hidden = this.on;
  }

  /** After every calculation. */
  update() {
    this.items = shoppingItems(this.state.res, this.state.cat);
    const groups = [...new Set(this.items.map((i) => i.group))];
    this.el.innerHTML = `<div class="progress"><p id="progress" role="status" tabindex="-1"></p><progress aria-labelledby="progress" max="${this.items.length || 1}"></progress></div>
      <div id="gone"></div>
      ${groups.map((g) => `<h2>${t(g)}</h2><ul class="items">${this.items.map((r, i) => (r.group === g ? rowHtml(r, i) : '')).join('')}</ul>`).join('')}
      <button type="button" class="button silent" id="clearTicks">${t('Clear all ticks')}</button>`;
    this.show(); this.paint();
  }

  /** Puts the ticks on the rows that are there, so the focus and the scroll position stay. */
  paint() {
    const marks = this.ticks.read(), { rows, gone, done } = compare(this.items, marks);
    for (const box of this.el.querySelectorAll('input')) {
      const r = rows[box.dataset.i], li = box.closest('li');
      box.checked = r.done; li.className = r.done ? 'done' : r.before ? 'changed' : '';
      li.querySelector('.before').textContent = r.before ? t('Changed in the design. You ticked: {n}', { n: amount(r.before) }) : '';
    }
    const other = gone.length + rows.filter((r) => r.before).length;
    const text = `${t('{n} of {total}', { n: done, total: rows.length })}${other ? ` · ${t('{n} changed', { n: other })}` : ''}`, p = this.el.querySelector('#progress');
    if (p.textContent !== text) p.textContent = text;
    this.el.querySelector('progress').value = done;
    this.el.querySelector('#clearTicks').disabled = !Object.keys(marks).length;
    this.el.querySelector('#gone').innerHTML = gone.length ? `<h2>${t('Ticked before, no longer on the list')}</h2>
      <ul class="items">${gone.map((r) => `<li class="changed"><span class="what">${esc(r.title)}</span><span class="buy">${esc(amount(r.buy))}</span></li>`).join('')}</ul>
      <button type="button" class="button silent" id="clearGone">${t('Remove these')}</button>` : '';
  }
}
