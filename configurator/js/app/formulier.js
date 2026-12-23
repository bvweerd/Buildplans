// Het formulier met de instellingen van het ontwerp: één veld per parameter, gegroepeerd in fieldsets.
import { standaardParams } from '../bereken.js';
import { esc, t } from './opmaak.js';

/**
 * Bouwt het formulier voor toestand.ontwerp opnieuw op. Elke wijziging komt in toestand.params,
 * daarna wordt opWijziging() aangeroepen.
 */
export function bouwFormulier(toestand, opWijziging) {
  const { ontwerp } = toestand;
  const form = document.querySelector('#form');
  form.innerHTML = '';
  document.querySelector('#beschrijving').textContent = t(ontwerp.beschrijving);
  const groepen = new Map();
  for (const p of ontwerp.parameters) {
    if (!groepen.has(p.groep)) groepen.set(p.groep, []);
    groepen.get(p.groep).push(p);
  }
  for (const [naam, lijst] of groepen) {
    const fs = document.createElement('fieldset');
    fs.innerHTML = `<legend>${esc(t(naam))}</legend>`;
    for (const p of lijst) { const el = veld(p, toestand, opWijziging); el.dataset.param = p.id; fs.appendChild(el); }
    form.appendChild(fs);
  }
  zichtbaarheid(toestand);
}

/** Velden die bij de huidige keuzes niet van toepassing zijn, verbergen. */
export function zichtbaarheid({ ontwerp, params }) {
  const pp = { ...standaardParams(ontwerp), ...params };
  for (const def of ontwerp.parameters) {
    const el = /** @type {HTMLElement|null} */ (document.querySelector(`.veld[data-param="${def.id}"]`));
    if (el) el.hidden = def.zichtbaar ? !def.zichtbaar(pp) : false;
  }
}

function veld(p, toestand, opWijziging) {
  const { params, cat, ontwerp } = toestand;
  const d = document.createElement('div');
  d.className = 'veld';
  const id = `p_${p.id}`;
  const waarde = params[p.id] ?? p.standaard;
  if (p.type === 'getal') {
    d.innerHTML = `<label for="${id}">${esc(t(p.label))}</label>
      <span><input type="number" id="${id}" min="${p.min}" max="${p.max}" step="${p.stap}" value="${waarde}"><span class="eenheid">${esc(p.eenheid ?? '')}</span></span>
      <input class="bereik" type="range" aria-label="${esc(t(p.label))}" min="${p.min}" max="${p.max}" step="${p.stap}" value="${waarde}">
      ${p.hint ? `<span class="hint">${esc(t(p.hint))}</span>` : ''}`;
    const num = /** @type {HTMLInputElement} */ (d.querySelector('input[type=number]'));
    const rng = /** @type {HTMLInputElement} */ (d.querySelector('input[type=range]'));
    const zet = (tekst, bron) => {
      const v = Math.min(p.max, Math.max(p.min, Number(tekst)));
      if (Number.isNaN(v)) return;
      if (bron !== num) num.value = String(v);
      if (bron !== rng) rng.value = String(v);
      params[p.id] = v; opWijziging();
    };
    rng.addEventListener('input', () => zet(rng.value, rng));
    num.addEventListener('change', () => zet(num.value, num));
  } else if (p.type === 'keuze' || p.type === 'afwerking') {
    const opties = p.type === 'afwerking' ? cat.afwerkingen(ontwerp.buiten) : p.opties;
    d.innerHTML = `<label for="${id}">${esc(t(p.label))}</label><select id="${id}">${opties.map((o) => `<option value="${esc(o.waarde)}"${o.waarde === waarde ? ' selected' : ''}>${esc(t(o.label))}</option>`).join('')}</select>`;
    const sel = d.querySelector('select');
    sel.addEventListener('change', () => { params[p.id] = opties.find((o) => String(o.waarde) === sel.value)?.waarde ?? sel.value; opWijziging(); });
  } else if (p.type === 'vink') {
    d.innerHTML = `<label for="${id}">${esc(t(p.label))}</label><input type="checkbox" id="${id}"${waarde ? ' checked' : ''}>`;
    const vink = d.querySelector('input');
    vink.addEventListener('change', () => { params[p.id] = vink.checked; opWijziging(); });
  }
  return d;
}
