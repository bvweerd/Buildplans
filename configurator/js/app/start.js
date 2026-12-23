// Configurator: loads, connects, and calculates and shows again on every change. The parts: state.js (state, storage, address
// bar), settingsForm.js, tabs/*.js (res → html), downloads.js, derived.js (pure: value of offcuts, CSV).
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
import { writeParams } from './params.js';
import { Notice } from './notice.js';
import { Checklist } from './checklist.js';
import { ProjectPanel } from './projectPanel.js';
import { buildSettingsForm, syncFields } from './settingsForm.js';
import { History } from './history.js';
import { Picking, partCount } from './picking.js';
import { coupleDownloads } from './downloads.js';
import { esc, kr, t as tl } from './markup.js';
import { loadLanguage, coupleLanguageChoice, translateDom } from './translate.js';
import { locale, missing } from '../language.js';
import { infoHtml, verifyHtml, messagesHtml, statusOf, rejected } from './tabs/info.js';
import { sawHtml } from './tabs/saw.js';
import { purchaseHtml } from './tabs/purchase.js';
import { salesHtml } from './tabs/sales.js';
import { mountingHtml } from './tabs/mounting.js';
import { drawingHtml, manualHtml } from './tabs/pages.js';

const $ = (s) => document.querySelector(s);
const t = state;

// ---------- loading ----------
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
    } catch { /* try the next folder */ }
  }
  throw new Error(tl('Catalogue not found. Start a web server in the root of the repository (e.g. python3 -m http.server) and open /configurator/.'));
}

// ---------- calculate + show ----------
const past = new History();
/** @type {Picking} */ let picking;
/** @type {ProjectPanel} */ let projects;
/** @type {Checklist} */ let checklist;
const notice = new Notice(() => $('#projectDialog').open ? $('#noticeDialog') : $('#notice'), () => ($('#projectDialog').open ? $('#projectDialog h2') : $('.tabs [aria-selected=true]')));
let timer = 0, linkTimer = 0;
/** After a change: update the fields and calculate again. While dragging it keeps calculating, at the pace the design allows. */
function plan() { delete document.body.dataset.ready; syncFields(t); if (!timer) timer = window.setTimeout(update, 30); }

/** One setting gets another value. `run` = name of an action that is still going on (drag, held key): together one undo step. */
function change(id, value, run = null) {
  t.params[id] = value;
  past.commit(t.params, run);
  if (!run) past.end();
  notice.hide('left'); notice.hide('done');
  showUndo();
  plan();
}

function showUndo() { $('#undo').disabled = !past.past.length; $('#redo').disabled = !past.future.length; }

/** @param {Record<string, any> | null} params settings of an earlier or later moment */
function restore(params) {
  if (!params) return;
  t.params = params; showUndo(); plan();
}

/** The address bar and the open project follow with a delay: browsers allow only so many changes per second. */
function flushLink() { clearTimeout(linkTimer); linkTimer = 0; if (t.design) { projects.keep(); writeHash(t, projects.id); } }

function update() {
  clearTimeout(timer); timer = 0;
  t.res = calculate(t.design, t.params, t.cat, { stock: t.stock, sales: t.sales });
  const { res } = t, ctx = { cat: t.cat, design: t.design };
  if (!linkTimer) linkTimer = window.setTimeout(flushLink, 150);
  $('#info').innerHTML = infoHtml(res);
  $('#verify').innerHTML = verifyHtml(res);
  $('#messages').innerHTML = messagesHtml(res);
  t.viewer.show(res);
  showRejected();
  showStatus();
  t.drawingOutdated = true; t.manualOutdated = true;
  if (t.tab === 'drawing') showDrawings();
  if (t.tab === 'manual') showManual();
  $('#saw').innerHTML = sawHtml(res, ctx);
  $('#purchase').innerHTML = purchaseHtml(res, ctx);
  checklist.update();
  $('#mounting').innerHTML = mountingHtml(res, ctx);
  $('#sales').innerHTML = salesHtml(res);
  $('#total').innerHTML = `${kr(res.costs.total)} <small>${tl('indicative')}</small>`;
  if (res.model.parts.length) $('#partsCount').textContent = `(${partCount(res.model)})`;
  picking.changed();
}

/** One line above every tab: does the design pass the check? Leads to the messages. */
function showStatus() {
  const { grade, text } = statusOf(t.res);
  $('#status').className = `status ${grade}`; $('#status').textContent = text; $('#status').title = text;
}

/** To the messages in the side panel; on a phone that is under the model. */
function toChecks() {
  if (!$('#panel').offsetParent) chooseTab($('#tab_3d'));
  $('#checks').scrollIntoView({ block: 'start' }); $('#checks').focus({ preventScroll: true });
}

/** Message over the 3D view (adjusted / cannot be built). */
function showRejected() {
  const host = $('#viewer');
  let el = host.querySelector('.rejected');
  const a = rejected(t.res, !!t.viewer.final);
  if (!a) { el?.remove(); return; }
  if (!el) { el = document.createElement('div'); host.appendChild(el); }
  el.className = a.grade;
  el.innerHTML = a.html;
}

// drawings and manual are expensive: made only when their tab is open (or for printing and downloads)
function showDrawings() {
  if (!t.drawingOutdated) return;
  const sheets = makeDrawings(t.res, { pick: true });
  t.svgs = sheets.map((s) => s.replace(/ data-part='\d+'/g, ''));   // for printing and downloads
  $('#pages').innerHTML = drawingHtml(sheets);
  t.drawingOutdated = false;
}

function showManual() {
  if (!t.manualOutdated) return;
  t.hlSvgs = makeManual(t.res);
  $('#manual').innerHTML = manualHtml(t.hlSvgs);
  t.manualOutdated = false;
}

// ---------- start ----------
// The price calculation is only for the administrator. This is a static site without login, so it only hides the function
// (no real security). Turn on: open the configurator with ?admin=on (remembered in this browser), off with ?admin=off.
function adminMode() {
  const { admin } = readSearch(location.search);
  if (admin !== null) storage.write('admin', admin);
  const on = !!storage.read('admin', false);
  for (const el of [document.querySelector('[role=tab][data-tab=sales]'), $('#salesBlock')]) if (el) el.hidden = !on;
  return on;
}

// currency: kr or € (rate adjustable, remembered in the browser)
function currencyAdjusting() {
  const sel = $('#currency'), kIn = $('#rate');
  sel.value = storage.read('currency', 'SEK'); kIn.value = storage.read('rate', DEFAULT_VALUE_RATE);
  const set = () => { setCurrency(sel.value, Number(kIn.value)); kIn.parentElement.hidden = sel.value !== 'EUR'; };
  set();
  sel.addEventListener('change', () => { storage.write('currency', sel.value); set(); plan(); });
  kIn.addEventListener('change', () => { storage.write('rate', Number(kIn.value) || DEFAULT_VALUE_RATE); set(); plan(); });
}

/** Select list with designs, sorted by name per category. */
function designChoiceHtml() {
  const cats = [...CATEGORIES, ...new Set(designs.map((o) => o.category))].filter((c, i, a) => a.indexOf(c) === i);
  return cats.map((c) => {
    const list = designs.filter((o) => (o.category ?? 'Other') === c).map((o) => ({ id: o.id, name: tl(o.name) })).sort((a, b) => a.name.localeCompare(b.name, locale()));
    return list.length ? `<optgroup label="${esc(tl(c))}">${list.map((o) => `<option value="${o.id}">${esc(o.name)}</option>`).join('')}</optgroup>` : '';
  }).join('');
}

function chooseTab(button) {
  notice.hide('done');
  t.tab = document.body.dataset.tab = button.dataset.tab;
  document.querySelectorAll('.tabs button').forEach((/** @type {HTMLElement} */ x) => { x.setAttribute('aria-selected', String(x === button)); x.tabIndex = x === button ? 0 : -1; });
  document.querySelectorAll('.tab').forEach((/** @type {HTMLElement} */ x) => (x.hidden = x.dataset.tab !== t.tab));
  if (t.tab === 'drawing') { showDrawings(); picking.show(); }
  if (t.tab === 'manual') showManual();
  if (t.tab === '3d') t.viewer.resize();
}

/** Tabs with the keyboard: arrows, Home and End. */
function coupleTabs() {
  const row = $('.tabs');
  row.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => chooseTab(b)));
  row.addEventListener('keydown', (e) => {
    const list = [...row.querySelectorAll('button')].filter((b) => !b.hidden), i = list.indexOf(document.activeElement);
    const to = { ArrowRight: list[(i + 1) % list.length], ArrowLeft: list[(i - 1 + list.length) % list.length], Home: list[0], End: list[list.length - 1] }[e.key];
    if (to) { e.preventDefault(); chooseTab(to); to.focus(); }
  });
  chooseTab(row.querySelector('button'));
}

/** Undo and redo; Ctrl+Z works everywhere except in the text box for offcuts. */
function coupleUndo() {
  $('#undo').addEventListener('click', () => restore(past.undo()));
  $('#redo').addEventListener('click', () => restore(past.redo()));
  document.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.target instanceof HTMLTextAreaElement) return;
    const k = e.key.toLowerCase(), back = k === 'z' && !e.shiftKey, on = k === 'y' || (k === 'z' && e.shiftKey);
    if (!back && !on) return;
    e.preventDefault();
    if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur();   // shows the old value again
    restore(back ? past.undo() : past.redo());
  });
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

async function copyLink() {
  flushLink();
  try { await navigator.clipboard.writeText(location.href); return true; } catch { return false; }
}

function coupleViewer() {
  $('#share').addEventListener('click', async () => {
    $('#share').textContent = await copyLink() ? tl('Copied ✓') : tl('Copy failed');
    setTimeout(() => ($('#share').textContent = tl('Copy link')), 1600);
  });
  $('#explode').addEventListener('input', (e) => t.viewer.setExplode(Number(e.target.value)));
  $('#showFix').addEventListener('change', (e) => t.viewer.setFastening(e.target.checked));
  $('#resetView').addEventListener('click', () => t.viewer.fitting(t.res));
}

// printing: the manual on its own tab (A4 portrait), otherwise the working drawings (A3 landscape)
function couplePrint() {
  const prepared = () => {
    const hl = t.tab === 'manual';
    if (!hl) showDrawings();
    $('#printPages').classList.toggle('a4', hl);
    $('#printPages').innerHTML = (hl ? makeManual(t.res, { idPrefix: 'print' }) : t.svgs).join('')   // own ids: the copy on the tab is hidden in print;
  };
  window.addEventListener('beforeprint', prepared);
  $('#print').addEventListener('click', () => { prepared(); window.print(); });
  $('#printManual').addEventListener('click', () => { prepared(); window.print(); });
}

/** Shows a design; `id` = the project it comes from. Settings that were not saved in a project stay one click away. */
function choose(o, p = {}, id = null) {
  const old = t.design && !projects.keep() && writeParams(t.params, defaultParams(t.design)) ? { o: t.design, p: t.params, id: projects.id } : null;
  delete document.body.dataset.ready;
  t.design = o; t.params = { ...defaultParams(o), ...p }; $('#design').value = o.id;
  notice.hide('left');
  projects.use(id);
  past.clear(t.params); showUndo(); picking.reset(); buildSettingsForm(t, change); update();
  if (old) notice.show('left', tl('The design before this one was not saved as a project.'), [{ label: tl('Back to it'), run: () => choose(old.o, old.p, old.id) }]);
}

async function start() {
  await loadLanguage('i18n/');
  translateDom();
  coupleLanguageChoice($('#language'));
  /** @type {any} */ (window).missing = missing; // in the console: missing() = texts without a translation
  adminMode();
  currencyAdjusting();
  try { t.cat = await loadCatalogue(); }
  catch (e) { document.body.innerHTML = `<div style="padding:24px;max-width:640px"><h2>${tl('Cannot start')}</h2><p>${esc(e.message)}</p></div>`; return; }
  const headHeight = () => document.documentElement.style.setProperty('--head', `${$('.head').getBoundingClientRect().height}px`);
  headHeight(); window.addEventListener('resize', headHeight);
  t.viewer = new Viewer($('#viewer'));
  const sel = $('#design');
  sel.innerHTML = designChoiceHtml();
  picking = new Picking(t, change);
  checklist = new Checklist(t, notice);
  const settings = (p) => { t.params = p; past.commit(p); past.end(); showUndo(); plan(); };
  projects = new ProjectPanel(t, { designs, choose, change: settings, flush: flushLink, copyLink, checklist, notice });
  coupleTabs(); coupleUndo();
  window.addEventListener('pagehide', flushLink);
  $('#status').addEventListener('click', toChecks);
  const h = readHash(designs); choose(h.o, h.p, history.state?.project);
  sel.addEventListener('change', () => choose(designs.find((o) => o.id === sel.value)));
  window.addEventListener('hashchange', () => { const x = readHash(designs); choose(x.o, x.p, history.state?.project); });   // writeHash() causes no hashchange
  $('#reset').addEventListener('click', () => { settings(defaultParams(t.design)); });
  coupleSettings();
  coupleViewer();
  coupleDownloads(t, { makeDrawings: showDrawings });
  couplePrint();
}

start();
