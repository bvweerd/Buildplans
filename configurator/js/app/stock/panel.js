// The stock on the screen: what is there, change a count, add by hand, the history with undo, and a file to keep or move it.
import { clean } from './items.js';
import { kinds, articles, detail, title } from './names.js';
import { openDialog } from './dialog.js';
import { download } from '../downloads.js';
import { esc, short, t } from '../markup.js';
import { locale } from '../../language.js';

/** @typedef {import('./items.js').Item} Item */
const what = () => ({ text: t('Timber typed in'), add: t('Added'), receipt: t('Receipt'), edit: t('Changed'), built: t('Made'), undo: t('Undone'), import: t('From a file') });
const SHOWN = 30;   // rows of the history

export class StockPanel {
  /** @param {{ store: import('./store.js').StockStore, cat: () => any, notice: import('../notice.js').Notice, made: () => void, find: () => void, scan: (() => void) | null }} app */
  constructor(app) { this.app = app; this.adding = 'timber'; /** @type {{ name: string, item: Omit<Item, 'count'> }[]} */ this.articles = []; }

  open() {
    const { dialog, body } = openDialog('stockDialog', t('My stock')), { app } = this;
    this.body = body;
    body.innerHTML = `
      <div class="actions"><button type="button" class="button" data-do="find">${t('What can I make from this?')}</button><button type="button" class="button silent" data-do="made">${t('I made this design')}</button>
        ${app.scan ? `<button type="button" class="button silent" data-do="scan">${t('Scan receipt')}</button>` : ''}</div>
      <div id="stockList"></div>
      <details class="extra" id="stockAdd"><summary>${t('Add by hand')}</summary><form class="stockForm"></form></details>
      <details class="extra" id="stockLog"><summary>${t('History')}</summary><ul class="items"></ul></details>
      <div class="actions"><button type="button" class="button silent" data-do="save">${t('Save as file')}</button>
        <label class="button silent file">${t('Open a file')}<input type="file" accept=".json,application/json"></label></div>
      <p class="hint">${t('The stock is kept in this browser. A file takes it to another one: opening it there adds what is new, nothing counts twice.')}</p>`;
    if (!dialog.dataset.ready) {
      dialog.dataset.ready = 'yes';
      dialog.addEventListener('click', (e) => { const b = /** @type {HTMLElement} */ (e.target).closest('[data-do]'); if (b) this.act(/** @type {HTMLElement} */ (b).dataset); });
      dialog.addEventListener('input', (e) => { if (/** @type {any} */ (e.target).name === 'name') this.countField(); });
      dialog.addEventListener('change', (e) => this.changed(/** @type {any} */ (e.target)));
      dialog.addEventListener('submit', (e) => { e.preventDefault(); this.add(/** @type {HTMLFormElement} */ (e.target)); });
      dialog.addEventListener('close', () => app.notice.draw());
    }
    this.form(); this.draw(); app.notice.draw();
  }

  /** After every change of the stock. */
  draw() {
    if (!this.body?.isConnected || !this.body.closest('dialog[open]')) return;
    const { store } = this.app, cat = this.app.cat(), list = this.body.querySelector('#stockList');
    this.items = store.items.map((i) => ({ i, name: title(i, cat) })).sort((a, b) => a.name.localeCompare(b.name, locale(), { numeric: true })).map((x) => x.i);
    const row = (i, n) => { const name = title(i, cat); return `<li><span class="what"><strong>${esc(name)}</strong><small>${esc(detail(i, cat))}</small></span>
      <input type="number" min="0" step="${i.unit === 'pcs' ? 1 : 0.05}" value="${i.count}" data-n="${n}" aria-label="${esc(`${t('Number in stock')}: ${name}`)}"><span class="unit">${i.unit === 'pcs' ? '×' : i.unit === 'm2' ? 'm²' : i.unit}</span>
      <button type="button" class="button silent" data-do="remove" data-n="${n}" aria-label="${esc(`${t('Remove')}: ${name}`)}">✕</button></li>`; };
    list.innerHTML = (store.over.length ? `<div class="message warning">${esc(t('More was taken than there was, probably on two devices: {list}. Count it once.', { list: store.over.map((i) => `${i.count} × ${title(i, cat)}`).join(', ') }))}</div>` : '')
      + (this.items.length ? kinds().filter(([k]) => this.items.some((i) => i.kind === k)).map(([k, head]) => `<h3>${head}</h3><ul class="items">${this.items.map((i, n) => (i.kind === k ? row(i, n) : '')).join('')}</ul>`).join('')
        : `<p class="hint">${t('Nothing in stock yet. Add boards, sheets, screws or oil; the cutting plan uses them first.')}</p>`);
    this.drawLog();
  }

  drawLog() {
    const { store } = this.app, date = new Intl.DateTimeFormat(locale(), { dateStyle: 'medium', timeStyle: 'short' });
    const names = what(), count = (list) => list.reduce((s, i) => s + (i.unit === 'pcs' ? i.count : 1), 0);
    const log = store.bookings.filter((b) => b.what !== 'undo' && b.in.length + b.out.length).reverse().slice(0, SHOWN);
    this.body.querySelector('#stockLog ul').innerHTML = log.map((b) => { const undone = store.undone(b.id), text = [names[b.what], b.name].filter(Boolean).join(': ');
      return `<li${undone ? ' class="done"' : ''}><span class="what"><strong>${esc(text)}</strong><small>${esc(date.format(b.at))} · ${t('{n} in, {m} out', { n: count(b.in), m: count(b.out) })}</small></span>
        ${undone ? `<small>${t('Undone')}</small>` : `<button type="button" class="button silent" data-do="undo" data-id="${esc(b.id)}" aria-label="${esc(`${t('Undo')}: ${text}`)}">${t('Undo')}</button>`}</li>`; }).join('') || `<li class="hint">${t('Nothing booked yet.')}</li>`;
  }

  /** The fields that the kind of thing needs. */
  form() {
    const cat = this.app.cat(), k = this.adding, f = this.body.querySelector('.stockForm');
    const field = (name, label, attributes) => `<label>${label}<input name="${name}" required ${attributes}></label>`, mm = 'type="number" min="1" max="20000" step="1" inputmode="numeric"';
    const choose = (name, label, options) => `<label>${label}<select name="${name}">${options.map(([v, text]) => `<option value="${esc(v)}">${esc(text)}</option>`).join('')}</select></label>`;
    const some = (id, list) => `<datalist id="${id}">${[...new Set(list)].map((x) => `<option value="${esc(x)}"></option>`).join('')}</datalist>`, { groups, sheets } = cat.timber, { finishes, sandpaper } = cat.fin;
    const own = {
      timber: () => field('size', t('Section'), 'list="stockSizes" placeholder="45x95" autocomplete="off"') + some('stockSizes', cat.sectionList(Object.keys(groups)).filter((s) => s.includes('x')))
        + choose('group', t('Wood'), [['', t('Any or unknown')], ...Object.keys(groups).map((g) => [g, short(t(cat.nameGroup(g)))])]) + field('length', t('Length (mm)'), mm),
      sheet: () => choose('id', t('Sheet'), Object.entries(sheets).map(([id, s]) => [id, t(s.name)])) + field('size', t('Thickness (mm)'), 'type="number" min="1" max="100" step="0.5"') + field('width', t('Width (mm)'), mm) + field('length', t('Length (mm)'), mm),
      hardware: () => { if (!this.articles.length) this.articles = articles(cat); return field('name', t('What is it?'), `list="stockArticles" autocomplete="off" maxlength="120"`) + some('stockArticles', this.articles.map((a) => a.name)); },
      finish: () => choose('id', t('Finish'), [...Object.entries(finishes).filter(([id]) => id !== 'none').map(([id, a]) => [id, t(a.name)]), ['sandpaper', t(sandpaper.name)]]),
    }[k]();
    f.innerHTML = `<label>${t('Kind')}<select name="kind">${kinds().map(([id, name]) => `<option value="${id}"${id === k ? ' selected' : ''}>${name}</option>`).join('')}</select></label>${own}
      <label><span></span><input name="count" required type="number" value="1"></label><button class="button">${t('Add to the stock')}</button>`;
    this.countField();
  }

  /** The article typed in the form, when the catalogue knows it. @param {string} name */
  known(name) { return this.articles.find((a) => a.name.toLowerCase() === name.trim().toLowerCase()); }

  /** Glue and oil go in litres, everything else in pieces. */
  countField() {
    const f = /** @type {HTMLFormElement} */ (this.body.querySelector('.stockForm')), value = (name) => /** @type {any} */ (f.elements.namedItem(name))?.value ?? '', input = /** @type {HTMLInputElement} */ (f.elements.namedItem('count'));
    const item = this.adding === 'hardware' ? this.known(value('name'))?.item : null, litres = item?.unit === 'l' || (this.adding === 'finish' && value('id') !== 'sandpaper');
    if (litres === (input.step === '0.05') && input.step) return;
    input.previousElementSibling.textContent = litres ? t('Litres') : t('Number');
    input.min = input.step = litres ? '0.05' : '1';
    input.value = String(item && litres ? this.app.cat().fix.other[item.id].content_ml / 1000 : 1);   // one bottle
  }

  /** @param {HTMLFormElement} f */
  add(f) {
    const v = /** @type {any} */ (Object.fromEntries(new FormData(f))), { store, notice } = this.app;
    const known = v.kind === 'hardware' && this.known(v.name);
    const item = clean({ ...v, unit: v.id === 'sandpaper' ? 'pcs' : undefined, ...(v.kind === 'hardware' ? known ? known.item : { note: v.name } : {}) });
    if (!item) { notice.show('done', t('This is not complete: a section looks like 45x95, and every size is in mm.'), [], true); return; }
    this.tell(t('Added: {what}', { what: title(item, this.app.cat()) }), store.book('add', { in: [item] }));
    const first = /** @type {HTMLInputElement} */ (f.elements.namedItem('length') ?? f.elements.namedItem('count')); first.focus(); first.select();
  }

  /** Says what was booked, with the way back. @param {string} text @param {string} id of the booking */
  tell(text, id) {
    const { notice, store } = this.app;
    if (store.unsaved) notice.show('done', t('Not saved: this browser has no room left or does not allow storage. Save the stock as a file.'), [], true);
    else notice.show('done', text, [{ label: t('Undo'), run: () => this.undo(id) }]);
  }

  /** @param {string} id */
  undo(id) {
    const { store, notice } = this.app, short = store.undo(id), cat = this.app.cat();
    if (short.length) notice.show('done', t('Undone. This was not in the stock any more: {list}.', { list: short.map((i) => `${i.count} × ${title(i, cat)}`).join(', ') }), [], true);
    else notice.show('done', t('Undone.'));
  }

  /** @param {any} el */
  changed(el) {
    if (el.name === 'kind') { this.adding = el.value; this.form(); /** @type {any} */ (this.body.querySelector('.stockForm select')).focus(); } else if (el.type === 'file') this.read(el);
    else if (el.name === 'name' || el.name === 'id') this.countField();
    else if (el.dataset.n) {
      const i = this.items[el.dataset.n], n = Number(el.value);
      if (!(n >= 0) || el.value === '') { el.value = i.count; return; }
      this.set(i, n); /** @type {HTMLElement | null} */ (this.body.querySelector(`input[data-n="${el.dataset.n}"]`))?.focus();
    }
  }

  /** Another count of something: the difference is booked. @param {Item} i @param {number} n */
  set(i, n) {
    const d = clean({ ...i, count: Math.abs(n - i.count), price: n < i.count ? (i.price ?? 0) * (i.count - n) / i.count : undefined });
    if (d) this.tell(t('Changed: {what}', { what: title(i, this.app.cat()) }), this.app.store.book('edit', n > i.count ? { in: [d] } : { out: [d] }));
  }

  /** @param {HTMLInputElement} el */
  async read(el) {
    const { store, notice } = this.app, file = el.files?.[0]; el.value = '';
    if (!file) return;
    let n = -1;
    try { n = store.importData(JSON.parse(await file.text())); } catch { /* not JSON */ }
    if (n < 0) notice.show('done', t('This is not a stock file of this site.'), [], true);
    else notice.show('done', n ? t('Added from the file: {n} bookings.', { n }) : t('Everything in the file was here already.'));
  }

  /** @param {DOMStringMap} d */
  act(d) {
    const { app } = this;
    if (d.do === 'find') app.find();
    else if (d.do === 'made') app.made();
    else if (d.do === 'scan') app.scan();
    else if (d.do === 'undo') this.undo(d.id);
    else if (d.do === 'remove') { this.set(this.items[d.n], 0); /** @type {HTMLElement} */ (this.body.closest('dialog').querySelector('h2')).focus(); }
    else if (d.do === 'save') download(new Blob([JSON.stringify(app.store.exportData(), null, 1)], { type: 'application/json' }), 'stock.json');
  }
}
