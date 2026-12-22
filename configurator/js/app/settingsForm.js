// The settings of the design: one field per parameter. The fields are made once per design and then placed: for the whole
// design in steps, or, with a part picked, only those that belong to that part. So there is always one field per setting.
import { defaultParams } from '../calculate.js';
import { bySteps, isPictureChoice, subHeading } from './steps.js';
import { esc, t } from './markup.js';

/** @typedef {import('../types').ParameterDef} ParameterDef */
/** @typedef {{ el: HTMLElement, def: ParameterDef, show: () => void }} Field  show() puts the current value in the field */
/** @typedef {{ title: string, main: ParameterDef[], more?: ParameterDef[], moreTitle?: string, closed?: boolean, groups?: boolean }} Section */

/** @type {Map<string, Field>} */
let fields = new Map();
let placed = '';
const form = () => document.querySelector('#form');
const all = (/** @type {Element} */ el, /** @type {string} */ sel) => /** @type {HTMLElement[]} */ ([...el.querySelectorAll(sel)]);

/**
 * Makes the fields for state.design again.
 * @param {any} state @param {(id: string, value: any, run: string | null) => void} change  run = name of an action that is still going on
 */
export function buildSettingsForm(state, change) {
  document.querySelector('#description').textContent = t(state.design.description);
  fields = new Map(state.design.parameters.map((def) => [def.id, field(def, state, change)]));
  placed = '';
  placeSteps(state);
}

/** All settings, in steps. */
export function placeSteps(state) {
  const title = { size: t('Dimensions'), layout: t('Shape and layout'), timber: t('Timber and finish'), load: t('Snow, wind and ground') };
  place(state, bySteps(state.design.parameters).map((s) => ({ title: title[s.id], main: s.main, more: s.more, groups: true })));
}

/** Puts the fields in these sections; fields in no section are out of sight. @param {any} state @param {Section[]} sections */
export function place(state, sections) {
  const key = JSON.stringify(sections.map((s) => [s.title, s.closed, s.main.map((p) => p.id), (s.more ?? []).map((p) => p.id)]));
  if (key !== placed) {
    placed = key;
    const focus = /** @type {HTMLElement | null} */ (document.activeElement), had = form().contains(focus);
    const open = new Set([...form().querySelectorAll('details[open]')].map((/** @type {any} */ d) => d.dataset.key));
    form().replaceChildren(...sections.filter((s) => s.main.length || s.more?.length).map((s) => sectionElement(s, open)));
    if (had && focus.isConnected) focus.focus({ preventScroll: true });
  }
  syncFields(state);
}

/** @param {Section} s @param {Set<string>} open titles of the parts that were unfolded */
function sectionElement(s, open) {
  const box = /** @type {any} */ (document.createElement(s.closed ? 'details' : 'fieldset'));
  box.className = 'step';
  box.innerHTML = s.closed ? `<summary>${esc(s.title)}</summary>` : `<legend>${esc(s.title)}</legend>`;
  if (s.closed) { box.dataset.key = s.title; box.open = open.has(s.title); }
  let last = '';
  for (const p of s.main) {
    const h = s.groups ? subHeading(p) : '';
    if (h !== last && h) box.insertAdjacentHTML('beforeend', `<p class="sub">${esc(t(h))}</p>`);
    last = h;
    box.append(fields.get(p.id).el);
  }
  if (s.more?.length) {
    const more = document.createElement('details'), key = `${s.title}+`;
    more.className = 'more'; more.dataset.key = key; more.open = open.has(key);
    more.innerHTML = `<summary>${esc(s.moreTitle ?? t('More options'))} <small></small></summary>`;
    more.append(...s.more.map((p) => fields.get(p.id).el));
    box.append(more);
  }
  return box;
}

/** After any change: values in the fields, fields that do not apply out of sight, and what differs from the standard. */
export function syncFields({ design, params }) {
  const std = defaultParams(design), pp = { ...std, ...params };
  for (const { el, def, show } of fields.values()) {
    el.hidden = def.isVisible ? !def.isVisible(pp) : false;
    show();
    const back = /** @type {HTMLButtonElement} */ (el.querySelector('.standard'));
    back.hidden = pp[def.id] === std[def.id];
  }
  for (const box of all(form(), '.step, .more')) box.hidden = !all(box, '.field').some((f) => !f.hidden);
  for (const more of all(form(), '.more')) {
    const n = all(more, '.field').filter((f) => !f.hidden && !all(f, '.standard')[0].hidden).length;
    more.querySelector('small').textContent = n ? t('{n} changed', { n }) : t('all standard');
  }
}

/** Field that shows this setting, to move the focus to. @param {string} id @returns {HTMLElement | null} */
export const inputOf = (id) => fields.get(id)?.el.querySelector(`#p_${id}`) ?? null;

/** Pictures under a choice: one per option, for the mouse and touch; the list itself stays the field for the keyboard. */
export function showPictures(id, pictures) {
  const f = fields.get(id); if (!f) return;
  f.el.querySelector('.pictures')?.remove();
  if (!pictures) return;
  const box = document.createElement('div'), sel = f.el.querySelector('select');
  box.className = 'pictures'; box.setAttribute('aria-hidden', 'true');
  pictures.forEach((src, i) => {
    const b = document.createElement('button'), text = sel.options[i].textContent;
    b.type = 'button'; b.tabIndex = -1; b.dataset.i = String(i); b.disabled = !src; b.title = text;
    b.innerHTML = `${src ? `<img alt="" src="${src}">` : '<span class="none">✕</span>'}<span>${esc(text)}</span>`;
    b.addEventListener('click', () => { sel.selectedIndex = i; sel.dispatchEvent(new Event('change', { bubbles: true })); });
    box.append(b);
  });
  sel.after(box);
  f.show();
}

/** Choices that can have a picture and are on screen now. @returns {ParameterDef[]} */
export const pictureFields = () => [...fields.values()].filter((f) => isPictureChoice(f.def) && !f.el.hidden).map((f) => f.def);

function numberField(p, id, d, value, change) {
  const name = esc(t(p.label)), unit = esc(p.unit ?? '');
  d.innerHTML = `<label for="${id}">${name}</label>
    <span><input type="number" id="${id}" min="${p.min}" max="${p.max}" step="${p.step}"${p.hint ? ` aria-describedby="${id}_hint"` : ''}><span class="unit">${unit}</span></span>
    <input class="range" type="range" aria-label="${name}" min="${p.min}" max="${p.max}" step="${p.step}">
    <span class="limit" role="status"></span>
    ${p.hint ? `<span class="hint" id="${id}_hint">${esc(t(p.hint))}</span>` : ''}`;
  const num = /** @type {HTMLInputElement} */ (d.querySelector('input[type=number]')), rng = /** @type {HTMLInputElement} */ (d.querySelector('input[type=range]'));
  const limit = d.querySelector('.limit');
  rng.addEventListener('input', () => { limit.textContent = ''; change(p.id, Number(rng.value), `field ${p.id}`); });
  rng.addEventListener('change', () => change(p.id, Number(rng.value), null));
  num.addEventListener('change', () => {
    const typed = num.valueAsNumber, v = Math.min(p.max, Math.max(p.min, typed));
    if (Number.isNaN(typed)) { limit.textContent = t('Not a number: the old value stays.'); num.value = String(value()); return; }
    limit.textContent = v === typed ? '' : v === p.max ? t('At most {n} {unit}.', { n: v, unit: p.unit ?? '' }) : t('At least {n} {unit}.', { n: v, unit: p.unit ?? '' });
    num.value = String(v);
    change(p.id, v, null);
  });
  return () => { const v = String(value()); if (num.value !== v && document.activeElement !== num) num.value = v; if (rng.value !== v) rng.value = v; };
}

function choiceField(p, id, d, value, change, options) {
  const wide = options.some((o) => t(o.label).length > 20);
  d.classList.toggle('wide', wide);
  d.innerHTML = `<label for="${id}">${esc(t(p.label))}</label><select id="${id}">${options.map((o) => `<option value="${esc(o.value)}">${esc(t(o.label))}</option>`).join('')}</select>${p.hint ? `<span class="hint">${esc(t(p.hint))}</span>` : ''}`;
  const sel = d.querySelector('select');
  sel.addEventListener('change', () => change(p.id, options.find((o) => String(o.value) === sel.value)?.value ?? sel.value, null));
  return () => {
    sel.value = String(value());
    for (const b of d.querySelectorAll('.pictures button')) b.classList.toggle('on', Number(b.dataset.i) === sel.selectedIndex);
  };
}

function tickField(p, id, d, value, change) {
  d.innerHTML = `<label for="${id}">${esc(t(p.label))}</label><input type="checkbox" id="${id}">${p.hint ? `<span class="hint">${esc(t(p.hint))}</span>` : ''}`;
  const tick = d.querySelector('input');
  tick.addEventListener('change', () => change(p.id, tick.checked, null));
  return () => { tick.checked = !!value(); };
}

/** @param {ParameterDef} p @returns {Field} */
function field(p, state, change) {
  const { cat, design } = state, d = document.createElement('div'), id = `p_${p.id}`, std = defaultParams(design)[p.id];
  d.className = 'field'; d.dataset.param = p.id;
  const value = () => state.params[p.id] ?? std;
  const options = /** @type {any[]} */ (p.type === 'finish' ? cat.finishes(design.outside) : p.options);
  const show = p.type === 'number' ? numberField(p, id, d, value, change)
    : p.type === 'tick' ? tickField(p, id, d, value, change) : choiceField(p, id, d, value, change, options);
  const text = p.type === 'number' ? `${std} ${p.unit ?? ''}`.trim() : p.type === 'tick' ? (std ? t('on') : t('off')) : t(options.find((o) => o.value === std)?.label ?? String(std));
  const back = document.createElement('button');
  back.type = 'button'; back.className = 'standard'; back.hidden = true;
  back.textContent = `↺ ${t('Standard: {value}', { value: text })}`;
  back.addEventListener('click', () => { const limit = d.querySelector('.limit'); if (limit) limit.textContent = ''; change(p.id, std, null); inputOf(p.id).focus(); });
  d.append(back);
  return { el: d, def: p, show };
}
