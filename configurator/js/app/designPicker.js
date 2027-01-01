// Choosing a design: a button in the head opens a dialog with a search box (combobox) and the designs with picture, name
// and price (listbox). Nothing typed: every design under its category; something typed: the best first. The words come from
// searchWords.js, the pictures and prices from the gallery (made by tools/gallery.mjs).
import { makeSearch } from './search.js';
import { esc, kr, t } from './markup.js';
import { locale } from '../language.js';
import { dataFile, picture } from './host.js';

const PAGE = 8;   // options per Page Up / Page Down

/** Price per design as the gallery shows it (materials at the default settings), read from its page. */
async function galleryPrices() {
  try {
    const r = await fetch(dataFile('gallery/index.html'), { cache: 'no-cache' });
    const html = r.ok ? await r.text() : '';
    return new Map([...html.matchAll(/href="\.\.\/configurator\/#([^"]+)"[\s\S]*?data-kr="(\d+)"/g)].map((m) => [m[1], Number(m[2])]));
  } catch { return new Map(); }   // no prices, the choice still works
}

export class DesignPicker {
  /** @param {{ designs: import('../designs/list.js').Entry[], categories: string[], current: () => any, choose: (id: string) => void }} app */
  constructor(app) {
    this.app = app;
    const $ = (s) => /** @type {any} */ (document.querySelector(s));
    this.button = $('#design'); this.dialog = $('#designDialog'); this.input = $('#designSearch'); this.category = $('#designCategory');
    this.list = $('#designList'); this.count = $('#designCount'); this.empty = $('#designEmpty');
    /** @type {Map<string, HTMLElement> | null} one option per design, made at the first opening */ this.options = null;
    /** @type {HTMLElement | null} the option that Enter takes */ this.active = null;
    /** @type {Map<string, number> | null} */ this.prices = null;
    this.button.addEventListener('click', () => this.open());
    this.button.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown') { e.preventDefault(); this.open(); } });
    $('#designClose').addEventListener('click', () => this.dialog.close());
    $('#designReset').addEventListener('click', () => { this.input.value = ''; this.category.value = ''; this.filter(); this.input.focus(); });
    this.dialog.addEventListener('close', () => this.button.focus());
    this.input.addEventListener('input', () => this.filter());
    this.category.addEventListener('change', () => this.filter());
    this.dialog.addEventListener('keydown', (e) => this.key(e));
    this.list.addEventListener('click', (e) => { const x = e.target.closest('[role=option]'); if (x) this.take(x); });
  }

  /** The name on the button: the design on the screen, or the one that is being loaded. @param {{ id: string, name: string }} [coming] */
  show(coming) {
    const o = coming ?? this.app.current();
    this.button.setAttribute('aria-busy', String(!!coming));
    this.button.dataset.id = o.id;
    this.button.querySelector('span').textContent = t(o.name);
  }

  build() {
    const { designs, categories } = this.app;
    this.items = designs.map((o) => ({ id: o.id, name: o.name, sv: o.sv, local: t(o.name), category: o.category, welded: o.welded }))
      .sort((a, b) => a.local.localeCompare(b.local, locale()));
    this.search = makeSearch(this.items);
    this.options = new Map(this.items.map((x) => {
      const el = document.createElement('div');
      el.id = `pick_${x.id}`; el.dataset.id = x.id; el.setAttribute('role', 'option'); el.setAttribute('aria-selected', 'false');
      el.innerHTML = `<img loading="lazy" width="96" height="66" alt="" src="${esc(picture('gallery/img/'))}${esc(x.id)}.jpg"><span class="what"><span class="name">${esc(x.local)}</span> <span class="fact"><span class="price"></span> <span class="in">${esc(t(x.category))}${x.welded ? ` · ${esc(t('welding needed'))}` : ''}</span></span></span>`;
      return [x.id, el];
    }));
    this.category.innerHTML = `<option value="">${esc(t('All categories'))}</option>${categories.map((c) => `<option value="${esc(c)}">${esc(t(c))}</option>`).join('')}`;
    galleryPrices().then((p) => { this.prices = p; this.showPrices(); });
  }

  showPrices() {
    for (const [id, el] of this.options) {
      const sek = this.prices?.get(id);
      el.querySelector('.price').textContent = sek ? t('± {kr} materials', { kr: kr(sek) }) : '';
    }
  }

  open() {
    if (!this.options) this.build(); else this.showPrices();   // the currency can have changed
    const id = this.app.current().id;
    for (const [key, el] of this.options) if (key === id) el.setAttribute('aria-current', 'true'); else el.removeAttribute('aria-current');
    this.input.value = ''; this.category.value = '';
    this.dialog.showModal();
    this.filter();
    this.input.focus();
    this.activate(this.options.get(id), 'center');
  }

  /** Puts the designs that fit into the list: under their category, or ranked when something is typed. */
  filter() {
    const question = this.input.value.trim(), category = this.category.value;
    const fitting = (question ? this.search(question) : this.items).filter((x) => !category || x.category === category);
    const option = (x) => this.options.get(x.id);
    this.list.classList.toggle('ranked', !!question);
    if (question) this.list.replaceChildren(...fitting.map(option));
    else {
      this.list.replaceChildren(...this.app.categories.map((c, i) => {
        const own = fitting.filter((x) => x.category === c);
        if (!own.length) return '';
        const group = document.createElement('div');
        group.setAttribute('role', 'group'); group.setAttribute('aria-labelledby', `pickGroup${i}`);
        group.innerHTML = `<div role="presentation" class="groupName" id="pickGroup${i}">${esc(t(c))}</div>`;
        group.append(...own.map(option));
        return group;
      }));
    }
    const none = !fitting.length;
    this.list.hidden = none; this.empty.hidden = !none;
    this.input.setAttribute('aria-expanded', String(!none));
    if (none) this.empty.querySelector('p').textContent = question ? t('No design found for “{q}”.', { q: question }) : t('No design found.');
    this.count.textContent = fitting.length === 1 ? t('1 design') : t('{n} designs', { n: fitting.length });
    this.activate(/** @type {HTMLElement | null} */ (this.list.querySelector('[role=option]')));
    this.list.scrollTop = 0;   // also the name of the first category
  }

  /** @param {HTMLElement | null | undefined} el @param {ScrollLogicalPosition} [block] */
  activate(el, block = 'nearest') {
    this.active?.setAttribute('aria-selected', 'false');
    this.active = el ?? null;
    if (!el) { this.input.removeAttribute('aria-activedescendant'); return; }
    el.setAttribute('aria-selected', 'true');
    this.input.setAttribute('aria-activedescendant', el.id);
    this.list.setAttribute('aria-activedescendant', el.id);
    el.scrollIntoView({ block });
  }

  /** @param {KeyboardEvent} e */
  key(e) {
    if (e.key === 'Escape' && this.input.value) { e.preventDefault(); this.input.value = ''; this.filter(); return; }
    if ((e.target !== this.input && e.target !== this.list) || e.isComposing) return;
    if (e.key === 'Enter') { e.preventDefault(); if (this.active) this.take(this.active); return; }
    const step = { ArrowDown: 1, ArrowUp: -1, PageDown: PAGE, PageUp: -PAGE }[e.key];
    if (!step) return;
    e.preventDefault();
    const all = /** @type {HTMLElement[]} */ ([...this.list.querySelectorAll('[role=option]')]);
    if (!all.length) return;
    const at = all.indexOf(this.active) + step;
    this.activate(all[Math.abs(step) === 1 ? (at + all.length) % all.length : Math.min(all.length - 1, Math.max(0, at))]);
    // the name of the first category stays in view
    if (all.indexOf(this.active) === 0) this.list.scrollTop = 0;
  }

  /** @param {Element} el */
  take(el) {
    const { id } = /** @type {HTMLElement} */ (el).dataset;
    this.dialog.close();
    if (id !== this.app.current().id) this.app.choose(id);
  }
}
