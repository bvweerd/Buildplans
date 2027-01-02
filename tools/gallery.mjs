// Gallery: a 3D image per design (defaults) + the overview page gallery/index.html.
//   node tools/gallery.mjs              all designs
//   node tools/gallery.mjs diningTable  renew only this image (the page is always made again)
//   node tools/gallery.mjs --page       only the page (no images)
// The page holds every design under its category; with JavaScript it also searches and filters them
// (configurator/js/app/search.js), and the state is in the address. The configurator reads the prices from this page.
// The page translates itself in the browser (browser language or ?lang=en|nl|sv) with the dictionaries of the
// configurator (configurator/i18n/); the HTML itself is English.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { designs, runDesign, ROOT } from './lib.mjs';
import { startServer, startBrowser } from './server.mjs';

const { CATEGORIES } = await import(pathToFileURL(path.join(ROOT, 'configurator/js/designs/index.js')).href);
const { slug } = await import(pathToFileURL(path.join(ROOT, 'configurator/js/app/search.js')).href);
const OUT = path.join(ROOT, 'gallery'), IMG = path.join(OUT, 'img');
fs.mkdirSync(IMG, { recursive: true });
const onlyPage = process.argv.includes('--page');
const only = process.argv.slice(2).filter((a) => !a.startsWith('--'));

if (!onlyPage) {
const { basis, close } = await startServer();
const browser = await startBrowser();
const page = await browser.newPage({ viewport: { width: 1100, height: 760 } });
for (const o of designs) {
  if (only.length && !only.includes(o.id)) continue;
  await page.goto(`${basis}#${o.id}`, { waitUntil: 'networkidle' });
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  // only the model: no sizes to drag, hint or buttons over it
  await page.addStyleTag({ content: '#hint, #arOpen, .undoHere, #viewer > :not(canvas) { visibility: hidden !important; } #viewer > :not(canvas) * { visibility: hidden !important; }' });
  await (await page.$('#viewer')).screenshot({ path: path.join(IMG, `${o.id}.jpg`), type: 'jpeg', quality: 78 });
  process.stdout.write('.');
}
await browser.close(); close();
}

// ---- overview page ----
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const groups = new Map();
for (const o of designs) {
  const x = runDesign(o, {});
  const costs = x.r?.costs?.total, kg = x.r?.weight;
  (groups.get(o.category) ?? groups.set(o.category, []).get(o.category)).push({ o, costs, kg });
}
const sections = CATEGORIES.filter((c) => groups.has(c));
const card = ({ o, costs, kg }) => `<a class="card" href="../configurator/#${o.id}" data-id="${o.id}">
  <img src="img/${o.id}.jpg" alt="${esc(o.name)}" data-t-alt loading="lazy" width="550" height="380">
  <span class="name" data-t>${esc(o.name)}</span><span class="sv">${esc(o.sv)}</span>
  <span class="fact" data-kr="${costs ? Math.round(costs) : ''}" data-kg="${kg ? Math.round(kg) : ''}"${o.outside ? ' data-outside' : ''}${o.welded ? ' data-welded' : ''}>${costs ? `± ${Math.round(costs).toLocaleString('en-GB')} kr materials` : ''}${kg ? ` · approx. ${Math.round(kg)} kg` : ''}${o.outside ? ' · outdoor' : ''}${o.welded ? ' · welding needed' : ''}</span></a>`;
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title data-t>Gallery: building plans for furniture and outbuildings</title>
<meta name="description" data-t-content content="Configure simple wooden furniture in Swedish standard timber sizes and get a 3D model, working drawings, a cut list, fasteners and costs.">
<link rel="canonical" href="https://bvweerd.github.io/Buildplans/gallery/">
<style>
  :root { --bg:#f6f4ef; --card:#fff; --text:#222; --muted:#6b665c; --accent:#8a5a2b; --line:#d8d1c5; color-scheme:light; }
  @media (prefers-color-scheme: dark) { :root { --bg:#1d1b18; --card:#2a2723; --text:#eee; --muted:#aaa39a; --accent:#d9a066; --line:#48423a; color-scheme:dark; } }
  body { margin:0; background:var(--bg); color:var(--text); font:15px/1.4 system-ui, sans-serif; }
  header { padding:20px 16px 4px; max-width:1200px; margin:auto; }
  header a { color:var(--accent); }
  main { max-width:1200px; margin:auto; padding:0 16px 40px; }
  h2 { font-size:18px; margin:28px 0 10px; }
  .grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(230px, 1fr)); gap:14px; }
  .card { display:flex; flex-direction:column; background:var(--card); border-radius:10px; overflow:hidden; text-decoration:none; color:inherit; box-shadow:0 1px 3px #0002; }
  .card:hover { outline:2px solid var(--accent); }
  .card img { width:100%; height:auto; aspect-ratio:550/380; object-fit:cover; background:#e9e6df; }
  .name { font-weight:600; padding:8px 10px 0; } .sv { color:var(--muted); font-size:13px; padding:0 10px; }
  .fact { color:var(--muted); font-size:12px; padding:4px 10px 10px; }
  .card[hidden], section[hidden], .grid[hidden], #empty[hidden] { display:none; }
  .card:focus-visible, .filters :focus-visible, #empty button:focus-visible { outline:2px solid var(--accent); outline-offset:2px; }
  .filters { display:flex; flex-wrap:wrap; gap:8px 12px; align-items:flex-end; max-width:1200px; margin:auto; padding:8px 16px 0; }
  .filters label { display:flex; flex-direction:column; gap:2px; flex:1 1 140px; min-width:0; font-size:13px; color:var(--muted); }
  .filters label.find { flex:3 1 240px; }
  .filters label.where { flex-basis:160px; }
  .filters input, .filters select, .filters button, #empty button { box-sizing:border-box; width:100%; min-height:38px; font:16px system-ui, sans-serif; color:var(--text); background:var(--card); border:1px solid var(--line); border-radius:8px; padding:6px 10px; }
  .filters button, #empty button { width:auto; cursor:pointer; }
  .filters button:disabled { opacity:.45; cursor:default; }
  .filters p { flex:1 0 100%; margin:0; color:var(--muted); font-size:13px; min-height:1.4em; }
  #results { margin-top:14px; }
  #empty { margin-top:20px; overflow-wrap:anywhere; }
  @media (max-width:560px) { .filters label, .filters label.where { flex-basis:40%; } .filters label.find, .filters label.kind { flex-basis:100%; } .filters button { margin-left:auto; } }
</style>
<noscript><style>.filters { display:none; }</style></noscript>
</head><body>
<header><h1 data-t>Gallery</h1><p id="intro" data-n="${designs.length}">${designs.length} designs in spruce, in Swedish standard sizes. Click a design to adjust it in the <a href="../configurator/">configurator</a>. Prices are indicative (materials, default settings).</p>
<p><a id="plans" href="../" data-t>Building plans with cut list and prices</a> · <a href="https://ko-fi.com/bvweerd" target="_blank" rel="noopener" data-t>Support on Ko-fi</a></p></header>
<form class="filters" role="search" autocomplete="off">
  <label class="find"><span data-t>Search</span><input type="search" id="q" spellcheck="false" enterkeyhint="search" data-t-placeholder placeholder="Search: bench, shed, sauna…"></label>
  <label class="kind"><span data-t>Category</span><select id="cat"><option value="" data-t>All categories</option>${sections.map((c) => `<option value="${slug(c)}" data-t>${esc(c)}</option>`).join('')}</select></label>
  <label><span data-t>Price</span><select id="price"><option value="" data-t>Any price</option></select></label>
  <label class="where"><span data-t>Where</span><select id="place"><option value="" data-t>Anywhere</option><option value="in" data-t>Indoors</option><option value="out" data-t>Outdoors</option></select></label>
  <label><span data-t>Welding</span><select id="weld"><option value="" data-t>With or without</option><option value="no" data-t>No welding</option><option value="yes" data-t>Welding needed</option></select></label>
  <button type="button" id="clear" data-t>Clear</button>
  <p id="count" role="status"></p>
</form>
<main>
<div id="empty" hidden><p></p><p data-t>Try another or a shorter word, for example: bench, shed, sauna.</p><button type="button" id="unfilter"></button></div>
<div class="grid" id="results" hidden></div>
${sections.map((c) => `<section data-category="${esc(c)}"><h2 data-t>${esc(c)}</h2><div class="grid">${groups.get(c).map(card).join('\n')}</div></section>`).join('\n')}</main>
<script type="module">
  import { loadLanguage, translateDom } from '../configurator/js/app/translate.js';
  import { makeSearch, slug } from '../configurator/js/app/search.js';
  import { t, currentLanguage, locale } from '../configurator/js/language.js';

  const \$ = (s) => document.querySelector(s);
  const q = \$('#q'), cat = \$('#cat'), price = \$('#price'), place = \$('#place'), weld = \$('#weld'), main = \$('main'), results = \$('#results'), empty = \$('#empty');
  const FIELDS = { q, cat, price, place, weld };
  const PRICES = [[0, 1000], [1000, 3000], [3000, 8000], [8000, 0]];   // kr, materials at the default settings
  // read before translating: the English name is what the search words belong to
  const items = [...document.querySelectorAll('.card')].map((el) => {
    const fact = el.querySelector('.fact');
    return { el, grid: el.parentElement, id: el.dataset.id, name: el.querySelector('.name').textContent, sv: el.querySelector('.sv').textContent,
      category: el.closest('section').dataset.category, kr: Number(fact.dataset.kr), outside: fact.hasAttribute('data-outside'), welded: fact.hasAttribute('data-welded'), local: '' };
  });
  // a filtered address: not first everything and then less
  const address = new URLSearchParams(location.search);
  if (Object.keys(FIELDS).some((k) => address.get(k))) main.style.visibility = 'hidden';

  await loadLanguage('../configurator/i18n/');
  translateDom();
  if (currentLanguage() !== 'en') \$('#plans').href = "../" + currentLanguage() + "/";
  const number = (n) => n.toLocaleString(locale());
  for (const [from, to] of PRICES) price.add(new Option(!from ? t('Up to {n} kr', { n: number(to) }) : to ? t('{a} – {b} kr', { a: number(from), b: number(to) }) : t('Over {n} kr', { n: number(from) }), from + '-' + (to || '')));
  \$('#intro').innerHTML = t('{n} designs in spruce, in Swedish standard sizes. Click a design to adjust it in the <a href="../configurator/">configurator</a>. Prices are indicative (materials, default settings).', { n: items.length });
  for (const el of document.querySelectorAll('.fact')) {
    const { kr, kg } = el.dataset;
    el.textContent = [kr && t('± {kr} materials', { kr: Number(kr).toLocaleString(locale()) + ' kr' }), kg && t('approx. {n} kg', { n: kg }), el.hasAttribute('data-outside') && t('outdoor'), el.hasAttribute('data-welded') && t('welding needed')].filter(Boolean).join(' · ');
  }
  // the Swedish name is already the title
  if (currentLanguage() === 'sv') for (const el of document.querySelectorAll('.sv')) el.hidden = true;
  for (const x of items) x.local = x.el.querySelector('.name').textContent;
  const search = makeSearch(items);

  const passes = (x) => {
    const [from, to] = price.value.split('-').map(Number);
    return (!cat.value || slug(x.category) === cat.value) && (!price.value || (x.kr > from && (!to || x.kr <= to)))
      && (!place.value || x.outside === (place.value === 'out')) && (!weld.value || x.welded === (weld.value === 'yes'));
  };

  function show() {
    const question = q.value.trim(), filtered = !!(cat.value || price.value || place.value || weld.value);
    const matches = question ? search(question) : items, shown = matches.filter(passes);
    // ranked in one list while searching, else every card back under its category
    for (const x of question ? shown : items) (question ? results : x.grid).append(x.el);
    for (const x of items) x.el.hidden = !shown.includes(x);
    results.hidden = !question || !shown.length;
    for (const s of document.querySelectorAll('section')) s.hidden = !!question || !s.querySelector('.card:not([hidden])');
    const n = shown.length;
    \$('#count').textContent = question || filtered ? t('{n} of {total} designs', { n, total: items.length }) : t('{n} designs', { n });
    \$('#clear').disabled = !question && !filtered;
    empty.hidden = !!n;
    if (!n) {
      const without = filtered ? matches.length : 0;
      empty.querySelector('p').textContent = without ? t('Nothing with these filters; without them: {n}.', { n: without })
        : question ? t('No design found for “{q}”.', { q: question }) : t('No design has all of this.');
      \$('#unfilter').textContent = without ? t('Clear the filters') : t('Show all designs');
      \$('#unfilter').dataset.keep = without ? 'q' : '';
    }
    main.style.visibility = '';
    const url = new URL(location.href);
    for (const [key, field] of Object.entries(FIELDS)) if (field.value.trim()) url.searchParams.set(key, field.value.trim()); else url.searchParams.delete(key);
    if (url.href !== location.href) history.replaceState(history.state, '', url);
  }

  const clear = (keep = '') => { for (const [key, field] of Object.entries(FIELDS)) if (key !== keep) field.value = ''; show(); q.focus(); };
  for (const [key, field] of Object.entries(FIELDS)) {
    field.value = address.get(key) ?? '';
    if (field.selectedIndex === -1) field.value = '';   // an unknown value in the address
    field.addEventListener(field === q ? 'input' : 'change', show);
  }
  \$('.filters').addEventListener('submit', (e) => e.preventDefault());
  \$('#clear').addEventListener('click', () => clear());
  \$('#unfilter').addEventListener('click', () => clear(\$('#unfilter').dataset.keep));
  show();
</script>
</body></html>`;
fs.writeFileSync(path.join(OUT, 'index.html'), html);
console.log(`
gallery/index.html: ${designs.length} designs`);
