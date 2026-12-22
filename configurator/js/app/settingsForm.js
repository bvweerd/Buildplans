// Het formulier met de instellingen van het ontwerp: één veld per parameter, gegroepeerd in fieldsets.
import { defaultParams } from '../calculate.js';
import { esc, t } from './markup.js';

/**
 * Bouwt het formulier voor toestand.ontwerp opnieuw op. Elke wijziging komt in toestand.params,
 * daarna wordt opWijziging() aangeroepen.
 */
export function buildSettingsForm(state, atChangeSet) {
  const { design } = state;
  const form = document.querySelector('#form');
  form.innerHTML = '';
  document.querySelector('#description').textContent = t(design.description);
  const groups = new Map();
  for (const p of design.parameters) {
    if (!groups.has(p.group)) groups.set(p.group, []);
    groups.get(p.group).push(p);
  }
  for (const [name, list] of groups) {
    const fs = document.createElement('fieldset');
    fs.innerHTML = `<legend>${esc(t(name))}</legend>`;
    for (const p of list) { const el = field(p, state, atChangeSet); el.dataset.param = p.id; fs.appendChild(el); }
    form.appendChild(fs);
  }
  visibility(state);
}

/** Velden die bij de huidige keuzes niet van toepassing zijn, verbergen. */
export function visibility({ design, params }) {
  const pp = { ...defaultParams(design), ...params };
  for (const def of design.parameters) {
    const el = /** @type {HTMLElement|null} */ (document.querySelector(`.field[data-param="${def.id}"]`));
    if (el) el.hidden = def.isVisible ? !def.isVisible(pp) : false;
  }
}

function field(p, state, atChangeSet) {
  const { params, cat, design } = state;
  const d = document.createElement('div');
  d.className = 'field';
  const id = `p_${p.id}`;
  const value = params[p.id] ?? p.defaultValue;
  if (p.type === 'number') {
    d.innerHTML = `<label for="${id}">${esc(t(p.label))}</label>
      <span><input type="number" id="${id}" min="${p.min}" max="${p.max}" step="${p.step}" value="${value}"><span class="unit">${esc(p.unit ?? '')}</span></span>
      <input class="range" type="range" aria-label="${esc(t(p.label))}" min="${p.min}" max="${p.max}" step="${p.step}" value="${value}">
      ${p.hint ? `<span class="hint">${esc(t(p.hint))}</span>` : ''}`;
    const num = /** @type {HTMLInputElement} */ (d.querySelector('input[type=number]'));
    const rng = /** @type {HTMLInputElement} */ (d.querySelector('input[type=range]'));
    const set = (text, source) => {
      const v = Math.min(p.max, Math.max(p.min, Number(text)));
      if (Number.isNaN(v)) return;
      if (source !== num) num.value = String(v);
      if (source !== rng) rng.value = String(v);
      params[p.id] = v; atChangeSet();
    };
    rng.addEventListener('input', () => set(rng.value, rng));
    num.addEventListener('change', () => set(num.value, num));
  } else if (p.type === 'choice' || p.type === 'finish') {
    const options = p.type === 'finish' ? cat.finishes(design.outside) : p.options;
    d.innerHTML = `<label for="${id}">${esc(t(p.label))}</label><select id="${id}">${options.map((o) => `<option value="${esc(o.value)}"${o.value === value ? ' selected' : ''}>${esc(t(o.label))}</option>`).join('')}</select>`;
    const sel = d.querySelector('select');
    sel.addEventListener('change', () => { params[p.id] = options.find((o) => String(o.value) === sel.value)?.value ?? sel.value; atChangeSet(); });
  } else if (p.type === 'tick') {
    d.innerHTML = `<label for="${id}">${esc(t(p.label))}</label><input type="checkbox" id="${id}"${value ? ' checked' : ''}>`;
    const tick = d.querySelector('input');
    tick.addEventListener('change', () => { params[p.id] = tick.checked; atChangeSet(); });
  }
  return d;
}
