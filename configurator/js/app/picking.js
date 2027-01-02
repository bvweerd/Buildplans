// Picking a part: in the 3D model, on the drawings, in the parts list or with the keyboard. The side panel then shows only the
// settings of that part. Also measures in quiet moments which setting belongs to which part (influence.js), for the panel, the
// handles and the pictures of the choices.
import { Influence, shapesFor } from './influence.js';
import { Handles } from './handles.js';
import { indexOf, indexesOf, neighbour, pickedAt, pickThrough } from './selection.js';
import { partFactsHtml, partSections, partSentence, partsHtml } from './partPanel.js';
import { place, placeSteps, pictureFields, showPictures } from './settingsForm.js';
import { partName } from './partNames.js';
import { everyShapes } from '../core/model.js';
import { t } from './markup.js';

const $ = (s) => document.querySelector(s);
const QUIET = 350;   // ms without a change before measuring

export class Picking {
  /** @param {any} state @param {(id: string, value: any, run: string | null) => void} change */
  constructor(state, change) {
    this.s = state;
    /** @type {import('./selection.js').Picked | null} */
    this.picked = null;
    /** @type {Influence | null} */
    this.influence = null;
    /** measurement that is still running @type {Influence | null} */
    this.running = null;
    this.timer = 0;
    this.pictured = new Set();
    this.handles = new Handles($('#viewer'), state, change);
    this.coupleViewer(); this.coupleDrawing();
    $('#partsList').addEventListener('click', (e) => { const b = e.target.closest('button[data-name]'); if (b) { this.from = b.dataset.name; this.pick({ name: b.dataset.name, nth: 0 }, true); } });
    $('#back').addEventListener('click', () => this.back());
    $('#partView').addEventListener('keydown', (e) => { if (e.key === 'Escape') this.back(); });
    $('#form').addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.picked) this.back(); });
  }

  // ---------- pointer and keyboard ----------
  coupleViewer() {
    const { viewer } = this.s, canvas = viewer.renderer.domElement, host = $('#viewer');
    let down = null;
    canvas.addEventListener('pointerdown', (e) => { down = e.isPrimary ? [e.clientX, e.clientY] : null; });
    canvas.addEventListener('pointerup', (e) => {
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;   // that was turning the view
      down = null;
      this.pick(pickThrough(this.shown().model, viewer.pick(e.clientX, e.clientY), this.picked));
    });
    let busy = false;
    canvas.addEventListener('pointermove', (e) => {
      if (busy || e.buttons || e.pointerType === 'touch') return;
      busy = true;
      requestAnimationFrame(() => { busy = false; canvas.style.cursor = viewer.pick(e.clientX, e.clientY).length ? 'pointer' : 'grab'; });
    });
    host.addEventListener('keydown', (e) => {
      if (e.target !== host) return;
      const turn = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, 0.12], ArrowDown: [0, -0.12], '+': [0, 0, 1.1], '=': [0, 0, 1.1], '-': [0, 0, 1 / 1.1] }[e.key];
      if (turn) { e.preventDefault(); viewer.turn(...turn); } else this.key(e);
    });
  }

  coupleDrawing() {
    const pages = $('#pages');
    pages.addEventListener('click', (e) => { const p = e.target.closest('#pages [data-part]'); if (p) this.pick(pickedAt(this.s.res.model, Number(p.dataset.part))); });
    pages.addEventListener('keydown', (e) => { if (e.target === pages) this.key(e); });
  }

  /** Keys that work on the model and on the drawings. */
  key(e) {
    if (e.key === 'PageDown' || e.key === 'PageUp') this.pick(neighbour(this.shown().model, this.picked, e.key === 'PageDown' ? 1 : -1));
    else if (e.key === 'Enter' && this.picked) { this.from = e.currentTarget; $('#partTitle').focus(); } else if (e.key === 'Escape' && this.picked) this.pick(null);
    else return;
    e.preventDefault();
  }

  /** Result that belongs to the model on screen: with settings that cannot be built that is the last good one. */
  shown() { return this.s.viewer.final ?? this.s.res; }

  // ---------- picked part ----------
  /** @param {import('./selection.js').Picked | null} picked @param {boolean} [focus] move the focus to the panel */
  pick(picked, focus = false) {
    this.picked = picked;
    if (picked) { $('#hint').hidden = true; this.s.viewer.resize(); }
    $('#say').textContent = picked ? partSentence(this.shown(), picked.name) : t('No part picked');
    if (picked && !this.influence) this.measure(0);
    this.show();
    $('#panel').scrollTop = 0;
    if (focus) $('#partTitle').focus();
  }

  /** Back to the whole design, with the focus where the person came from. */
  back() {
    const { from } = this; this.from = null;
    this.pick(null);
    const row = typeof from === 'string' ? [...$('#partsList').querySelectorAll('button')].find((b) => b.dataset.name === from) : null;
    if (row) $('#partsBlock').open = true;
    // what the person came from can be in another part of the page by now (a phone shows one at a time)
    const to = [row, from, $('#viewer'), $('#pages'), $('.parts [aria-pressed=true]')].find((e) => e instanceof HTMLElement && e.getClientRects().length);
    if (to === row) row?.focus(); else /** @type {HTMLElement | undefined} */ (to)?.focus({ preventScroll: true });
  }

  /** Shows the picked part in the model, on the sheets, in the list and in the panel. */
  show() {
    const { s } = this, res = this.shown(), { model } = res;
    if (this.picked && indexOf(model, this.picked) < 0) {
      $('#say').textContent = t('{name} is no longer in the design', { name: partName(this.picked.name) });
      this.picked = null;
    }
    const { picked } = this, one = indexOf(model, picked), same = picked ? indexesOf(model, picked.name) : [];
    s.viewer.highlight(one, same);
    this.markSheets(one, same);
    document.body.classList.toggle('hasPart', !!picked);
    $('#partView').hidden = !picked;
    $('#partsList').innerHTML = partsHtml(res, picked);
    if (!picked) { placeSteps(s); this.handles.place(); return; }
    $('#partTitle').textContent = partName(picked.name);
    $('#partFacts').innerHTML = partFactsHtml(res, picked.name, s.cat);
    const known = this.influence, set = known?.settingsOf(picked.name) ?? { own: [], other: [] };
    $('#partNote').textContent = !known ? t('Looking up which settings belong to this part …')
      : set.own.length ? '' : t('This part follows from the rest of the design; it has no settings of its own.');
    place(s, partSections(set, s.design, model, picked.name));
    this.handles.place();
  }

  markSheets(one, same) {
    for (const p of $('#pages').querySelectorAll('.picked, .alike')) p.classList.remove('picked', 'alike');
    for (const i of same) for (const p of $('#pages').querySelectorAll(`[data-part="${i}"]`)) p.classList.add(i === one ? 'picked' : 'alike');
  }

  // ---------- measuring ----------
  /** Another design: nothing picked, nothing known. */
  reset() {
    this.picked = null; this.influence = null; this.pictured.clear(); this.handles.set([]);
  }

  /** After a change: show the part again and measure again when it has been quiet for a while. */
  changed() { this.show(); this.measure(QUIET); }

  measure(delay) {
    clearTimeout(this.timer);
    const { s } = this;
    this.running = null;
    this.timer = window.setTimeout(() => { this.running = new Influence(s.design, s.params, s.cat); this.step(); }, delay);
  }

  step() {
    const m = this.running;
    if (this.handles.dragging) { this.timer = window.setTimeout(() => this.step(), QUIET); return; }
    if (m.next()) {
      if (!this.influence) this.handles.set(m.handles());   // the first time: show them as soon as they are known
      this.timer = window.setTimeout(() => this.step(), 0);
      return;
    }
    if (m.found.size || !this.influence) this.influence = m;   // settings that cannot be built teach nothing: keep what was known
    this.handles.set(this.influence.handles());
    if (this.picked) this.show();
    this.timer = window.setTimeout(() => this.pictures(), 0);
  }

  /** Pictures for the choices between shapes, one choice at a time. */
  pictures() {
    const { s } = this, p = pictureFields().find((x) => !this.pictured.has(x.id));
    if (!p) { s.viewer.flush(); if (!s.loading) document.body.dataset.ready = s.design.id; return; }
    this.pictured.add(p.id);
    const models = p.options.map((/** @type {any} */ o) => shapesFor(s.design, { ...s.params, [p.id]: o.value }, s.cat).filter((d) => !d.hole));
    const form = models.map((m) => m.map((d) => d.middle.map(Math.round).join()).join(';'));
    if (new Set(form).size === models.length) {
      const src = s.viewer.pictures(models.filter((m) => m.length), s.cat);
      showPictures(p.id, models.map((m) => (m.length ? src.shift() : '')));
    }
    this.timer = window.setTimeout(() => this.pictures(), 0);
  }
}

/** Number of parts, for the heading of the list. */
export const partCount = (model) => everyShapes(model).filter((d) => !d.hole && !d.continuationFrom && d.kind !== 'cladding').length;
