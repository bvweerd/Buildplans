// "Matching furniture": choose one style, use it on the design on the screen, or save a whole set of furniture in it as projects.
import { PARTS, LEGS, APRONS, PIECES, cleanStyle, dress, styleOf } from './style.js';
import { openDialog } from '../stock/dialog.js';
import { calculate } from '../../calculate.js';
import { entryOf, loadDesign } from '../../designs/load.js';
import { writeLink } from '../migrate.js';
import { writeParams } from '../params.js';
import { picture } from '../host.js';
import { esc, t } from '../markup.js';

/** @typedef {import('./style.js').Style} Style */
const size = (/** @type {string} */ v) => `${v.replace('x', ' × ')} mm`;
const pause = () => new Promise((ok) => setTimeout(ok));

export class StylePanel {
  /**
   * @param {any} state
   * @param {{ change: (params: Record<string, any>) => void, storage: { read: (k: string, std: any) => any, write: (k: string, v: any) => boolean },
   *   projects: import('../projectPanel.js').ProjectPanel, notice: import('../notice.js').Notice }} app
   */
  constructor(state, app) {
    this.state = state; this.app = app; /** @type {Style} */ this.style = {};
    document.querySelector('#matching').addEventListener('click', () => this.open());
  }

  labels() { return { leg: t('Legs'), apron: t('Apron'), pulls: t('Handles'), finish: t('Finish') }; }

  /** @param {keyof Style} id @returns {[string, string][]} value and words */
  options(id) {
    const { cat, design } = this.state;
    if (id === 'leg' || id === 'apron') return (id === 'leg' ? LEGS : APRONS).map((v) => [v, size(v)]);
    if (id === 'pulls') return [['steel', t('Metal')], ['wood', t('Wooden bar')], ['knob', t('Wooden knob')]];
    const all = new Map([false, !!design.outside].flatMap((out) => cat.finishes(out).map((f) => [f.value, t(f.label)])));
    if (this.style.finish && !all.has(this.style.finish)) { const f = cat.finishes(true).find((x) => x.value === this.style.finish); if (f) all.set(f.value, t(f.label)); }
    return [...all];
  }

  compute(design, params) { return calculate(design, params, this.state.cat, { sales: this.state.sales }); }

  open() {
    const { state, app } = this, { dialog, body } = openDialog('styleDialog', t('Matching furniture')), labels = this.labels();
    const kept = app.storage.read('style', null);
    this.style = kept ? cleanStyle(kept, state.cat) : styleOf(state.design, state.params, state.cat);
    this.dialog = dialog; this.body = body;
    body.innerHTML = `<p>${t('One style for the whole room. Furniture without such a setting keeps its own.')}</p>
      <div class="styleForm">${PARTS.map((id) => `<div class="field"><label for="style_${id}">${labels[id]}</label><select id="style_${id}" data-part="${id}">
        <option value="">${t('As each design has it')}</option>${this.options(id).map(([v, text]) => `<option value="${esc(v)}">${esc(text)}</option>`).join('')}</select></div>`).join('')}</div>
      <div class="actions"><button type="button" class="button silent" data-do="take">${esc(t('Take over from: {name}', { name: t(state.design.name) }))}</button>
        <button type="button" class="button" data-do="use">${esc(t('Use on: {name}', { name: t(state.design.name) }))}</button></div>
      <h3>${t('Make a set')}</h3><p class="hint">${t('Every ticked piece is saved as a project in this style, at its default sizes.')}</p>
      <ul class="items pieces">${PIECES.map((id) => `<li><label><input type="checkbox" value="${id}"><img loading="lazy" width="72" height="50" alt="" src="${esc(picture(`gallery/img/${id}.jpg`))}"><span>${esc(t(entryOf(id).name))}</span></label></li>`).join('')}</ul>
      <div class="actions"><button type="button" class="button" data-do="set" disabled></button></div>`;
    body.onchange = (e) => this.changed(/** @type {any} */ (e.target));
    body.onclick = (e) => { const what = /** @type {HTMLElement} */ (e.target).closest('[data-do]')?.getAttribute('data-do'); if (what === 'take') this.take(); else if (what === 'use') this.use(); else if (what === 'set') this.makeSet(); };
    this.show();
  }

  show() {
    for (const id of PARTS) /** @type {HTMLSelectElement} */ (this.body.querySelector(`#style_${id}`)).value = this.style[id] ?? '';
    const n = this.ticked().length, b = /** @type {HTMLButtonElement} */ (this.body.querySelector('[data-do=set]'));
    b.disabled = !n; b.textContent = n ? t('Save {n} as projects', { n }) : t('Save as projects');
  }

  ticked() { return [...this.body.querySelectorAll('.pieces input:checked')].map((x) => /** @type {HTMLInputElement} */ (x).value); }

  changed(el) {
    const id = /** @type {keyof Style | undefined} */ (el.dataset.part);
    if (id) { if (el.value) this.style[id] = el.value; else delete this.style[id]; this.app.storage.write('style', this.style); }
    this.show();
  }

  /** What this design has of the style goes in; the rest of the style stays. */
  take() {
    const { design, params, cat } = this.state;
    this.style = { ...this.style, ...styleOf(design, params, cat) };
    this.app.storage.write('style', this.style); this.show();
  }

  /** @param {import('./style.js').Swap[]} swaps @param {string} [name] */
  words(swaps, name) {
    const labels = this.labels(), text = swaps.map((s) => t('{part} {got} instead of {wanted}', { part: labels[s.id], got: size(s.got), wanted: size(s.wanted) })).join(', ');
    return name ? `${name}: ${text}` : text;
  }

  /** On the design on the screen: one step for undo. */
  use() {
    const { design, params, cat } = this.state, { notice } = this.app, r = dress(design, params, this.style, cat, (p) => this.compute(design, p));
    this.app.storage.write('style', this.style);
    this.dialog.close();
    this.app.change(r.params);
    const labels = this.labels();
    notice.show('done', !r.used.length ? t('This design has none of these settings, so nothing changed.')
      : t('Style used: {parts}.', { parts: r.used.map((id) => labels[id]).join(', ') }) + (r.swaps.length ? ` ${t('The nearest size that fits and is strong enough:')} ${this.words(r.swaps)}.` : ''));
  }

  async makeSet() {
    const { projects, notice, storage } = this.app, ids = this.ticked(), button = /** @type {HTMLButtonElement} */ (this.body.querySelector('[data-do=set]'));
    button.disabled = true; button.textContent = t('Working on it …');
    storage.write('style', this.style);
    const style = { ...this.style }, swapped = []; let made = 0, designs;
    try { designs = await Promise.all(ids.map(loadDesign)); } catch {
      this.show(); notice.show('done', t('The design could not be loaded. Check the connection and try again.'), [], true); return;
    }
    for (const o of designs) {
      await pause();
      const r = dress(o, {}, style, this.state.cat, (p) => this.compute(o, p));
      if (!projects.projects.add(t(o.name), writeLink(o.id, writeParams(r.params, {})))) { this.show(); projects.full(); return; }
      made++; if (r.swaps.length) swapped.push(this.words(r.swaps, t(o.name)));
    }
    this.dialog.close(); projects.show();
    notice.show('done', t('{n} projects saved in this style.', { n: made }) + (swapped.length ? ` ${t('The nearest size that fits and is strong enough:')} ${swapped.join('; ')}.` : ''));
  }
}
