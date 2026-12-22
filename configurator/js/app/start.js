// Configurator: laden, koppelen en bij elke wijziging opnieuw rekenen en tonen.
// De onderdelen: staat.js (toestand, opslag, adresbalk), formulier.js, tabs/*.js (res → html),
// downloads.js, afgeleid.js (zuivere afleidingen: restwaarde, CSV).
import { load } from 'js-yaml';
import { Catalogus } from '../kern/catalogus.js';
import { ontwerpen, CATEGORIEEN } from '../ontwerpen/index.js';
import { bereken, standaardParams } from '../bereken.js';
import { maakTekeningen } from '../uitvoer/tekening2d.js';
import { maakHandleiding } from '../uitvoer/handleiding.js';
import { Viewer } from '../uitvoer/viewer3d.js';
import { STANDAARD_VERKOOP } from '../analyse/verkoop.js';
import { zetValuta, STANDAARD_KOERS } from '../valuta.js';
import { toestand, opslag, leesHash, schrijfHash } from './staat.js';
import { bouwFormulier, zichtbaarheid } from './formulier.js';
import { koppelDownloads } from './downloads.js';
import { esc, kr, t as tl } from './opmaak.js';
import { laadTaal, koppelTaalkeuze, vertaalDom } from './vertaal.js';
import { locale, ontbrekend } from '../taal.js';
import { infoHtml, controleHtml, meldingenHtml, afgekeurd } from './tabs/info.js';
import { zaagHtml } from './tabs/zaag.js';
import { inkoopHtml } from './tabs/inkoop.js';
import { verkoopHtml } from './tabs/verkoop.js';
import { montageHtml } from './tabs/montage.js';
import { tekeningHtml, handleidingHtml } from './tabs/bladen.js';

const $ = (s) => document.querySelector(s);
const t = toestand;

// ---------- laden ----------
async function laadCatalogus() {
  const bestanden = ['virke_se.yaml', 'bevestiging_se.yaml', 'afwerking_se.yaml'];
  for (const basis of ['../catalogus/', './catalogus/']) {
    try {
      const teksten = await Promise.all(bestanden.map(async (f) => {
        const r = await fetch(basis + f, { cache: 'no-cache' });
        if (!r.ok) throw new Error(`${f}: ${r.status}`);
        return r.text();
      }));
      return new Catalogus(...teksten.map((x) => load(x)));
    } catch { /* probeer volgende map */ }
  }
  throw new Error(tl('Catalogus niet gevonden. Start een webserver in de hoofdmap van de repository (bijv. python3 -m http.server) en open /configurator/.'));
}

// ---------- berekenen + tonen ----------
let timer = null;
/** Na een wijziging: velden bijwerken en (kort uitgesteld) opnieuw rekenen. */
function plan() { zichtbaarheid(t); clearTimeout(timer); timer = setTimeout(update, 60); }

function update() {
  t.res = bereken(t.ontwerp, t.params, t.cat, { voorraad: t.voorraad, verkoop: t.verkoop });
  const { res } = t, ctx = { cat: t.cat, ontwerp: t.ontwerp };
  schrijfHash(t);
  $('#info').innerHTML = infoHtml(res);
  $('#controle').innerHTML = controleHtml(res);
  $('#meldingen').innerHTML = meldingenHtml(res);
  t.viewer.toon(res);
  toonAfgekeurd();
  t.tekeningVerouderd = true; t.handleidingVerouderd = true;
  if (t.tab === 'tekening') toonTekeningen();
  if (t.tab === 'handleiding') toonHandleiding();
  $('#zaag').innerHTML = zaagHtml(res, ctx);
  $('#inkoop').innerHTML = inkoopHtml(res, ctx);
  $('#montage').innerHTML = montageHtml(res, ctx);
  $('#verkoop').innerHTML = verkoopHtml(res);
  $('#totaal').innerHTML = `${kr(res.kosten.totaal)} <small>${tl('indicatief')}</small>`;
}

/** Melding over de 3D-weergave (aangepast / niet te bouwen). */
function toonAfgekeurd() {
  const host = $('#viewer');
  let el = host.querySelector('.afgekeurd');
  const a = afgekeurd(t.res);
  if (!a) { el?.remove(); return; }
  if (!el) { el = document.createElement('div'); host.appendChild(el); }
  el.className = a.klasse;
  el.innerHTML = a.html;
}

// werktekeningen en handleiding zijn duur: alleen maken als de tab open is (of bij afdrukken/download)
function toonTekeningen() {
  if (!t.tekeningVerouderd) return;
  t.svgs = maakTekeningen(t.res);
  $('#bladen').innerHTML = tekeningHtml(t.svgs);
  t.tekeningVerouderd = false;
}

function toonHandleiding() {
  if (!t.handleidingVerouderd) return;
  t.hlSvgs = maakHandleiding(t.res);
  $('#handleiding').innerHTML = handleidingHtml(t.hlSvgs);
  t.handleidingVerouderd = false;
}

// ---------- start ----------
// Verkoopprijs-berekening alleen voor de beheerder. Let op: dit is een statische site zonder login,
// dus dit verbergt de functie alleen (geen echte beveiliging). Aanzetten: open de configurator met
// ?beheer=aan in de adresbalk (wordt onthouden in deze browser), uitzetten met ?beheer=uit.
function beheerModus() {
  const q = new URLSearchParams(location.search).get('beheer');
  if (q === 'aan') opslag.schrijf('beheer', true);
  if (q === 'uit') opslag.schrijf('beheer', false);
  const aan = !!opslag.lees('beheer', false);
  for (const el of [document.querySelector('[role=tab][data-tab=verkoop]'), $('#verkoopBlok')]) if (el) el.hidden = !aan;
  return aan;
}

// valuta: kr of € (koers instelbaar, onthouden in de browser)
function valutaInstellen() {
  const sel = $('#valuta'), kIn = $('#koers');
  sel.value = opslag.lees('valuta', 'SEK'); kIn.value = opslag.lees('koers', STANDAARD_KOERS);
  const zet = () => { zetValuta(sel.value, Number(kIn.value)); kIn.parentElement.hidden = sel.value !== 'EUR'; };
  zet();
  sel.addEventListener('change', () => { opslag.schrijf('valuta', sel.value); zet(); plan(); });
  kIn.addEventListener('change', () => { opslag.schrijf('koers', Number(kIn.value) || STANDAARD_KOERS); zet(); plan(); });
}

/** Keuzelijst met ontwerpen, per categorie op naam gesorteerd. */
function ontwerpKeuzeHtml() {
  const cats = [...CATEGORIEEN, ...new Set(ontwerpen.map((o) => o.categorie))].filter((c, i, a) => a.indexOf(c) === i);
  return cats.map((c) => {
    const lijst = ontwerpen.filter((o) => (o.categorie ?? 'Overig') === c).map((o) => ({ id: o.id, naam: tl(o.naam) })).sort((a, b) => a.naam.localeCompare(b.naam, locale()));
    return lijst.length ? `<optgroup label="${esc(tl(c))}">${lijst.map((o) => `<option value="${o.id}">${esc(o.naam)}</option>`).join('')}</optgroup>` : '';
  }).join('');
}

function kiesTab(knop) {
  t.tab = knop.dataset.tab;
  document.querySelectorAll('.tabs button').forEach((x) => x.setAttribute('aria-selected', String(x === knop)));
  document.querySelectorAll('.tab').forEach((/** @type {HTMLElement} */ x) => (x.hidden = x.dataset.tab !== t.tab));
  if (t.tab === 'tekening') toonTekeningen();
  if (t.tab === 'handleiding') toonHandleiding();
  if (t.tab === '3d') t.viewer.resize();
}

function koppelInstellingen() {
  const vt = $('#voorraad'); vt.value = t.voorraad;
  if (t.voorraad) $('#voorraadBlok').open = true;
  vt.addEventListener('input', () => { t.voorraad = vt.value; opslag.schrijf('voorraad', t.voorraad); plan(); });
  for (const k of Object.keys(STANDAARD_VERKOOP)) {
    const el = $('#v_' + k); el.value = t.verkoop[k];
    el.addEventListener('change', () => { t.verkoop[k] = Number(el.value) || STANDAARD_VERKOOP[k]; opslag.schrijf('verkoop', t.verkoop); plan(); });
  }
}

function koppelViewer() {
  $('#deel').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(location.href); $('#deel').textContent = tl('Gekopieerd ✓'); } catch { $('#deel').textContent = tl('Kopiëren mislukt'); }
    setTimeout(() => ($('#deel').textContent = tl('Link kopiëren')), 1600);
  });
  $('#explode').addEventListener('input', (e) => t.viewer.zetExplode(Number(e.target.value)));
  $('#toonBev').addEventListener('change', (e) => t.viewer.zetBevestiging(e.target.checked));
  $('#passend').addEventListener('click', () => t.viewer.passend(t.res));
}

// afdrukken: op de handleiding-tab de handleiding (A4 staand), anders de werktekeningen (A3 liggend)
function koppelAfdrukken() {
  const voorbereid = () => {
    const hl = t.tab === 'handleiding';
    if (hl) toonHandleiding(); else toonTekeningen();
    $('#printbladen').classList.toggle('a4', hl);
    $('#printbladen').innerHTML = (hl ? t.hlSvgs : t.svgs).join('');
  };
  window.addEventListener('beforeprint', voorbereid);
  $('#print').addEventListener('click', () => { voorbereid(); window.print(); });
  $('#printHl').addEventListener('click', () => { voorbereid(); window.print(); });
}

async function start() {
  await laadTaal('i18n/');
  vertaalDom();
  koppelTaalkeuze($('#taal'));
  /** @type {any} */ (window).ontbrekend = ontbrekend; // in de console: ontbrekend() = teksten zonder vertaling
  beheerModus();
  valutaInstellen();
  try { t.cat = await laadCatalogus(); }
  catch (e) { document.body.innerHTML = `<div style="padding:24px;max-width:640px"><h2>${tl('Kan niet starten')}</h2><p>${esc(e.message)}</p></div>`; return; }
  const kopHoogte = () => document.documentElement.style.setProperty('--kop', `${$('.kop').offsetHeight}px`);
  kopHoogte(); window.addEventListener('resize', kopHoogte);
  t.viewer = new Viewer($('#viewer'));
  const sel = $('#ontwerp');
  sel.innerHTML = ontwerpKeuzeHtml();
  const kies = (o, p = {}) => { t.ontwerp = o; t.params = { ...standaardParams(o), ...p }; sel.value = o.id; bouwFormulier(t, plan); update(); };
  const h = leesHash(ontwerpen); kies(h.o, h.p);
  sel.addEventListener('change', () => kies(ontwerpen.find((o) => o.id === sel.value)));
  window.addEventListener('hashchange', () => { const x = leesHash(ontwerpen); kies(x.o, x.p); });   // schrijfHash() geeft geen hashchange
  document.querySelectorAll('.tabs button').forEach((b) => b.addEventListener('click', () => kiesTab(b)));
  $('#reset').addEventListener('click', () => kies(t.ontwerp));
  koppelInstellingen();
  koppelViewer();
  koppelDownloads(t, { maakTekeningen: toonTekeningen });
  koppelAfdrukken();
}

start();
