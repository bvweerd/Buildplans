// Configurator: laden, koppelen en bij elke wijziging opnieuw rekenen en tonen.
// De onderdelen: staat.js (toestand, opslag, adresbalk), formulier.js, tabs/*.js (res → html),
// downloads.js, afgeleid.js (zuivere afleidingen: restwaarde, CSV).
import { load } from 'js-yaml';
import { Catalogue } from '../core/catalogue.js';
import { designs, CATEGORIES } from '../designs/index.js';
import { calculate, defaultParams } from '../calculate.js';
import { makeDrawings } from '../output/drawing2d.js';
import { makeManual } from '../output/manual.js';
import { Viewer } from '../output/viewer3d.js';
import { DEFAULT_VALUE_SALES } from '../analysis/sales.js';
import { setCurrency, DEFAULT_VALUE_RATE } from '../currency.js';
import { state, storage, readHash, writeHash } from './state.js';
import { readSearch } from './migrate.js';
import { buildSettingsForm, visibility } from './settingsForm.js';
import { coupleDownloads } from './downloads.js';
import { esc, kr, t as tl } from './markup.js';
import { loadLanguage, coupleLanguageChoice, translateDom } from './translate.js';
import { locale, missing } from '../language.js';
import { infoHtml, verifyHtml, messagesHtml, rejected } from './tabs/info.js';
import { sawHtml } from './tabs/saw.js';
import { purchaseHtml } from './tabs/purchase.js';
import { salesHtml } from './tabs/sales.js';
import { mountingHtml } from './tabs/mounting.js';
import { drawingHtml, manualHtml } from './tabs/pages.js';

const $ = (s) => document.querySelector(s);
const t = state;

// ---------- laden ----------
async function loadCatalogue() {
  const files = ['timber_se.yaml', 'fastening_se.yaml', 'finish_se.yaml'];
  for (const basis of ['../catalogue/', './catalogue/']) {
    try {
      const texts = await Promise.all(files.map(async (f) => {
        const r = await fetch(basis + f, { cache: 'no-cache' });
        if (!r.ok) throw new Error(`${f}: ${r.status}`);
        return r.text();
      }));
      return new Catalogue(...texts.map((x) => load(x)));
    } catch { /* probeer volgende map */ }
  }
  throw new Error(tl('Catalogue not found. Start a web server in the root of the repository (e.g. python3 -m http.server) and open /configurator/.'));
}

// ---------- berekenen + tonen ----------
let timer = null;
/** Na een wijziging: velden bijwerken en (kort uitgesteld) opnieuw rekenen. */
function plan() { visibility(t); clearTimeout(timer); timer = setTimeout(update, 60); }

function update() {
  t.res = calculate(t.design, t.params, t.cat, { stock: t.stock, sales: t.sales });
  const { res } = t, ctx = { cat: t.cat, design: t.design };
  writeHash(t);
  $('#info').innerHTML = infoHtml(res);
  $('#verify').innerHTML = verifyHtml(res);
  $('#messages').innerHTML = messagesHtml(res);
  t.viewer.show(res);
  showRejected();
  t.drawingOutdated = true; t.manualOutdated = true;
  if (t.tab === 'drawing') showDrawings();
  if (t.tab === 'manual') showManual();
  $('#saw').innerHTML = sawHtml(res, ctx);
  $('#purchase').innerHTML = purchaseHtml(res, ctx);
  $('#mounting').innerHTML = mountingHtml(res, ctx);
  $('#sales').innerHTML = salesHtml(res);
  $('#total').innerHTML = `${kr(res.costs.total)} <small>${tl('indicative')}</small>`;
}

/** Melding over de 3D-weergave (aangepast / niet te bouwen). */
function showRejected() {
  const host = $('#viewer');
  let el = host.querySelector('.rejected');
  const a = rejected(t.res);
  if (!a) { el?.remove(); return; }
  if (!el) { el = document.createElement('div'); host.appendChild(el); }
  el.className = a.grade;
  el.innerHTML = a.html;
}

// werktekeningen en handleiding zijn duur: alleen maken als de tab open is (of bij afdrukken/download)
function showDrawings() {
  if (!t.drawingOutdated) return;
  t.svgs = makeDrawings(t.res);
  $('#pages').innerHTML = drawingHtml(t.svgs);
  t.drawingOutdated = false;
}

function showManual() {
  if (!t.manualOutdated) return;
  t.hlSvgs = makeManual(t.res);
  $('#manual').innerHTML = manualHtml(t.hlSvgs);
  t.manualOutdated = false;
}

// ---------- start ----------
// Verkoopprijs-berekening alleen voor de beheerder. Let op: dit is een statische site zonder login,
// dus dit verbergt de functie alleen (geen echte beveiliging). Aanzetten: open de configurator met
// ?beheer=aan in de adresbalk (wordt onthouden in deze browser), uitzetten met ?beheer=uit.
function adminMode() {
  const { admin } = readSearch(location.search);
  if (admin !== null) storage.write('admin', admin);
  const on = !!storage.read('admin', false);
  for (const el of [document.querySelector('[role=tab][data-tab=sales]'), $('#salesBlock')]) if (el) el.hidden = !on;
  return on;
}

// valuta: kr of € (koers instelbaar, onthouden in de browser)
function currencyAdjusting() {
  const sel = $('#currency'), kIn = $('#rate');
  sel.value = storage.read('currency', 'SEK'); kIn.value = storage.read('rate', DEFAULT_VALUE_RATE);
  const set = () => { setCurrency(sel.value, Number(kIn.value)); kIn.parentElement.hidden = sel.value !== 'EUR'; };
  set();
  sel.addEventListener('change', () => { storage.write('currency', sel.value); set(); plan(); });
  kIn.addEventListener('change', () => { storage.write('rate', Number(kIn.value) || DEFAULT_VALUE_RATE); set(); plan(); });
}

/** Keuzelijst met ontwerpen, per categorie op naam gesorteerd. */
function designChoiceHtml() {
  const cats = [...CATEGORIES, ...new Set(designs.map((o) => o.category))].filter((c, i, a) => a.indexOf(c) === i);
  return cats.map((c) => {
    const list = designs.filter((o) => (o.category ?? 'Other') === c).map((o) => ({ id: o.id, name: tl(o.name) })).sort((a, b) => a.name.localeCompare(b.name, locale()));
    return list.length ? `<optgroup label="${esc(tl(c))}">${list.map((o) => `<option value="${o.id}">${esc(o.name)}</option>`).join('')}</optgroup>` : '';
  }).join('');
}

function chooseTab(button) {
  t.tab = button.dataset.tab;
  document.querySelectorAll('.tabs button').forEach((x) => x.setAttribute('aria-selected', String(x === button)));
  document.querySelectorAll('.tab').forEach((/** @type {HTMLElement} */ x) => (x.hidden = x.dataset.tab !== t.tab));
  if (t.tab === 'drawing') showDrawings();
  if (t.tab === 'manual') showManual();
  if (t.tab === '3d') t.viewer.resize();
}

function coupleSettings() {
  const vt = $('#stock'); vt.value = t.stock;
  if (t.stock) $('#stockBlock').open = true;
  vt.addEventListener('input', () => { t.stock = vt.value; storage.write('stock', t.stock); plan(); });
  for (const k of Object.keys(DEFAULT_VALUE_SALES)) {
    const el = $('#v_' + k); el.value = t.sales[k];
    el.addEventListener('change', () => { t.sales[k] = Number(el.value) || DEFAULT_VALUE_SALES[k]; storage.write('sales', t.sales); plan(); });
  }
}

function coupleViewer() {
  $('#share').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(location.href); $('#share').textContent = tl('Copied ✓'); } catch { $('#share').textContent = tl('Copy failed'); }
    setTimeout(() => ($('#share').textContent = tl('Copy link')), 1600);
  });
  $('#explode').addEventListener('input', (e) => t.viewer.setExplode(Number(e.target.value)));
  $('#showFix').addEventListener('change', (e) => t.viewer.setFastening(e.target.checked));
  $('#resetView').addEventListener('click', () => t.viewer.fitting(t.res));
}

// afdrukken: op de handleiding-tab de handleiding (A4 staand), anders de werktekeningen (A3 liggend)
function couplePrint() {
  const prepared = () => {
    const hl = t.tab === 'manual';
    if (hl) showManual(); else showDrawings();
    $('#printPages').classList.toggle('a4', hl);
    $('#printPages').innerHTML = (hl ? t.hlSvgs : t.svgs).join('');
  };
  window.addEventListener('beforeprint', prepared);
  $('#print').addEventListener('click', () => { prepared(); window.print(); });
  $('#printManual').addEventListener('click', () => { prepared(); window.print(); });
}

async function start() {
  await loadLanguage('i18n/');
  translateDom();
  coupleLanguageChoice($('#language'));
  /** @type {any} */ (window).missing = missing; // in de console: ontbrekend() = teksten zonder vertaling
  adminMode();
  currencyAdjusting();
  try { t.cat = await loadCatalogue(); }
  catch (e) { document.body.innerHTML = `<div style="padding:24px;max-width:640px"><h2>${tl('Cannot start')}</h2><p>${esc(e.message)}</p></div>`; return; }
  const headHeight = () => document.documentElement.style.setProperty('--head', `${$('.head').offsetHeight}px`);
  headHeight(); window.addEventListener('resize', headHeight);
  t.viewer = new Viewer($('#viewer'));
  const sel = $('#design');
  sel.innerHTML = designChoiceHtml();
  const choose = (o, p = {}) => { t.design = o; t.params = { ...defaultParams(o), ...p }; sel.value = o.id; buildSettingsForm(t, plan); update(); };
  const h = readHash(designs); choose(h.o, h.p);
  sel.addEventListener('change', () => choose(designs.find((o) => o.id === sel.value)));
  window.addEventListener('hashchange', () => { const x = readHash(designs); choose(x.o, x.p); });   // schrijfHash() geeft geen hashchange
  document.querySelectorAll('.tabs button').forEach((b) => b.addEventListener('click', () => chooseTab(b)));
  $('#reset').addEventListener('click', () => choose(t.design));
  coupleSettings();
  coupleViewer();
  coupleDownloads(t, { makeDrawings: showDrawings });
  couplePrint();
}

start();
