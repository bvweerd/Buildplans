// The pages for search engines, as plain HTML (the configurator itself is one page behind a #, which they do not read):
//   index.html (English), nl/index.html, sv/index.html      home: the designs with a page, the categories
//   <language>/<category>/index.html                         every design of a category
//   <language>/<design>/index.html + drawing.webp            the designs of pageNames.mjs at their defaults
//   sitemap.xml
//
//   node tools/pages.mjs             write them; a drawing only when it changed (needs the browser)
//   node tools/pages.mjs --check     exit code 1 when one is out of date (also in npm test)
//
// Texts go through the dictionaries like everywhere else (section "pages", which the configurator does not load).
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { ROOT, cat, designs, search, runDesign } from './lib.mjs';
import { PAGE_NAMES } from './pageNames.mjs';
import { CATEGORIES } from '../configurator/js/designs/categories.js';
import { LANGUAGES, setLanguage, currentLanguage, missing, locale, t } from '../configurator/js/language.js';
import { DEFAULT_VALUE_RATE, money } from '../configurator/js/currency.js';
import { slug } from '../configurator/js/app/search.js';
import { esc } from '../configurator/js/app/markup.js';
import { partsList } from '../configurator/js/app/tabs/saw.js';
import { purchaseHtml } from '../configurator/js/app/tabs/purchase.js';
import { makeDrawings } from '../configurator/js/output/drawing2d.js';

export const SITE = 'https://bvweerd.github.io/Buildplans/';
export const KOFI = 'https://ko-fi.com/bvweerd';
const CODES = Object.keys(LANGUAGES);
const SEK = { currency: 'SEK', rate: DEFAULT_VALUE_RATE };
const upper = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const book = (l) => (l === 'en' ? {} : JSON.parse(fs.readFileSync(path.join(ROOT, `configurator/i18n/${l}.json`), 'utf8')));
/** Folder of a page, relative to the root. The English home is the root itself: the address everybody has. */
const homeOf = (l) => (l === 'en' ? '' : `${l}/`);
const designFolder = (l, id) => `${l}/${slug(PAGE_NAMES[id][l])}/`;
/** @type {Record<string, Record<string, string>>} language → category → folder */
const categoryFolders = {};

const drawingHash = (svg) => createHash('sha256').update(svg).digest('hex').slice(0, 12);
/** In euros too for who does not count in kronor, whole ones: it is an estimate. */
export const prices = (sek) => (currentLanguage() === 'sv' ? money(sek, SEK) : `${money(sek, SEK)} (≈\u00a0€\u00a0${Math.round(sek / DEFAULT_VALUE_RATE).toLocaleString(locale())})`);
const nameOf = (id) => PAGE_NAMES[id][currentLanguage()];

/** A page round its content. `folders`: this page in every language; `up`: the way to the root. */
function layout({ folders, title, description, image, crumbs = [], body, script = '' }) {
  const l = currentLanguage(), here = folders[l], up = '../'.repeat(here.split('/').length - 1);
  const trail = crumbs.map(([name, folder], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + folder }));
  return `<!doctype html>
<html lang="${l}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
${script}<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${SITE}${here}">
${CODES.map((c) => `<link rel="alternate" hreflang="${c}" href="${SITE}${folders[c]}">`).join('\n')}
<link rel="alternate" hreflang="x-default" href="${SITE}${folders.en}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Buildplans"><meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${SITE}${here}"><meta property="og:image" content="${SITE}${image}">
<meta name="twitter:card" content="summary_large_image">
${trail.length ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: trail }).replace(/</g, '\\u003c')}</script>\n` : ''}<link rel="stylesheet" href="${up}site/pages.css">
</head><body>
<header><a class="mark" href="${up}${homeOf(l) || './'}">Buildplans</a>
<nav aria-label="${esc(t('Site'))}"><a href="${up}gallery/?lang=${l}">${t('Gallery')}</a><a href="${up}configurator/?lang=${l}">${t('Configurator')}</a><a href="${KOFI}" target="_blank" rel="noopener">${t('Support on Ko-fi')}</a></nav>
<nav class="languages" aria-label="${esc(t('Language'))}">${CODES.map((c) => (c === l ? `<span aria-current="true">${LANGUAGES[c]}</span>` : `<a href="${up}${folders[c] || './'}" hreflang="${c}" lang="${c}">${LANGUAGES[c]}</a>`)).join('')}</nav></header>
<main>
${crumbs.length > 1 ? `<nav class="crumbs" aria-label="${esc(t('You are here'))}">${crumbs.map(([name, folder], i) => (i < crumbs.length - 1 ? `<a href="${up}${folder || './'}">${esc(name)}</a> › ` : `<span aria-current="page">${esc(name)}</span>`)).join('')}</nav>\n` : ''}${body(up)}
<aside class="support"><h2>${t('Free to use')}</h2><p>${t('The plans are free for your own use, without ads or an account. Did they help you? A coffee keeps new designs coming.')}</p>
<p><a class="button" href="${KOFI}" target="_blank" rel="noopener">${t('Buy me a coffee on Ko-fi')}</a></p></aside>
</main>
<footer><p>${t('Strength checks and prices are indicative: check sizes, strength and safety yourself before you build.')}</p><p>© 2026 bvweerd</p></footer>
</body></html>
`;
}

/** A design as a card: to its own page, or else straight to the configurator. */
function card(o, up, level = 'h2') {
  const l = currentLanguage(), own = PAGE_NAMES[o.id];
  const href = own ? `${up}${designFolder(l, o.id)}` : `${up}configurator/?lang=${l}#${o.id}`;
  return `<li class="card"><a href="${href}"><img src="${up}gallery/img/${o.id}.jpg" alt="" loading="lazy" width="760" height="507"><${level}>${esc(own ? upper(nameOf(o.id)) : t(o.name))}</${level}></a><p>${esc(t(o.description))}</p></li>`;
}

function homePage() {
  const l = currentLanguage(), folders = Object.fromEntries(CODES.map((c) => [c, homeOf(c)]));
  // the address was the way into the configurator: links with a design or setting in them still go there
  const script = l === 'en' ? "<script>if (location.hash.length > 1 || /[?&](lang|taal|admin|beheer)=/.test(location.search)) location.replace('configurator/' + location.search + location.hash);</script>\n" : '';
  return layout({
    folders, script, image: 'gallery/img/picnicTable.jpg',
    title: t('Free woodworking plans: drawings and cut lists in your own size'),
    description: t('{n} building plans for garden furniture, sheds, greenhouses and indoor furniture. Set your own sizes and get drawings, a cut list, a shopping list with prices and instructions.', { n: designs.length }),
    body: (up) => `<h1>${t('Free building plans in your own size')}</h1>
<p class="lead">${t('Choose one of {n} designs in wood, set the sizes, and get a 3D model, drawings, a cut list, a shopping list with prices and building instructions that fit. Everything uses the standard timber sizes of Swedish DIY stores.', { n: designs.length })}</p>
<p><a class="button" href="${up}configurator/?lang=${l}">${t('Open the configurator')}</a> <a class="button quiet" href="${up}gallery/?lang=${l}">${t('All {n} designs with pictures', { n: designs.length })}</a></p>
<h2>${t('Popular building plans')}</h2>
<ul class="cards">${Object.keys(PAGE_NAMES).map((id) => card(search(id), up, 'h3')).join('\n')}</ul>
<h2>${t('Plans by category')}</h2>
<ul class="links">${CATEGORIES.map((c) => `<li><a href="${up}${categoryFolders[l][c]}">${esc(t(c))}</a> (${designs.filter((o) => o.category === c).length})</li>`).join('')}</ul>`,
  });
}

function categoryPage(category) {
  const l = currentLanguage(), inside = designs.filter((o) => o.category === category), name = t(category);
  inside.sort((a, b) => Number(b.id in PAGE_NAMES) - Number(a.id in PAGE_NAMES));   // those with a page first
  const names = inside.slice(0, 5).map((o) => (PAGE_NAMES[o.id] ? nameOf(o.id) : t(o.name).replace(/\s*\(.*\)/, ''))).join(', ');
  return layout({
    folders: Object.fromEntries(CODES.map((c) => [c, categoryFolders[c][category]])), image: `gallery/img/${inside[0].id}.jpg`,
    title: `${t('{category}: building plans with cut list', { category: name })} | Buildplans`,
    description: t('{n} building plans, such as {names}. With drawings, a cut list and prices, in your own size.', { n: inside.length, names }),
    crumbs: [['Buildplans', homeOf(l)], [name, categoryFolders[l][category]]],
    body: (up) => `<h1>${esc(t('{category}: building plans', { category: name }))}</h1>
<p class="lead">${t('Every design can be changed to your own sizes; the drawings, the cut list and the shopping list change with it.')}</p>
<ul class="cards">${inside.map((o) => card(o, up)).join('\n')}</ul>`,
  });
}

/** What you can set: the first sizes with their range, and the first choices. */
function settings(o, params) {
  const seen = o.parameters.filter((p) => p.isVisible?.(params) !== false && !/^(fixMat|finish)$/.test(p.id));
  const range = (p) => `${p.min}–${p.max}${p.unit ? ` ${t(p.unit)}` : ''}`;
  const options = (p) => { const x = p.options.map((q) => t(q.label ?? q.name ?? String(q.value ?? q))); return x.slice(0, 4).join(' · ') + (x.length > 4 ? ' · …' : ''); };
  return [...seen.filter((p) => p.type === 'number').slice(0, 8).map((p) => [t(p.label), range(p)]),
    ...seen.filter((p) => p.type === 'choice' && p.options?.length > 1).slice(0, 5).map((p) => [t(p.label), options(p)])];
}

const rows = (list) => `<dl>${list.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`;

function designPage(id, res, hash) {
  const l = currentLanguage(), o = res.design, name = nameOf(id), here = designFolder(l, id);
  const lower = (html) => html.replace(/<(\/?)h2/g, '<$1h3');
  const costs = prices(res.costs.total), n = res.partsList.reduce((s, r) => s + r.count, 0);
  const others = designs.filter((x) => x.category === o.category && x.id !== id).sort((a, b) => Number(b.id in PAGE_NAMES) - Number(a.id in PAGE_NAMES)).slice(0, 4);
  const configure = (up, text) => `<p><a class="button" href="${up}configurator/?lang=${l}#${id}">${text}</a></p>`;
  return layout({
    folders: Object.fromEntries(CODES.map((c) => [c, designFolder(c, id)])), image: `gallery/img/${id}.jpg`,
    title: upper(t('{name} plans: drawing, cut list and costs', { name })),
    description: upper(t('{name} to build yourself: free drawing, cut list, shopping list (about {price}) and {steps} building steps. Change the sizes to what you need.', { name, price: money(res.costs.total, SEK), steps: res.model.steps.length })),
    crumbs: [['Buildplans', homeOf(l)], [t(o.category), categoryFolders[l][o.category]], [upper(name), here]],
    body: (up) => `<h1>${esc(upper(t('Build your own {name}', { name })))}</h1>
<div class="top"><img src="${up}gallery/img/${id}.jpg" alt="${esc(upper(t('{name}: 3D model', { name })))}" width="760" height="507">
<div><p class="lead">${esc(t(o.description))}</p>
${rows([[t('Materials'), t('about {price}', { price: costs })], [t('Weight'), t('approx. {n} kg', { n: Math.round(res.weight) })], [t('Parts to saw'), String(n)]])}
${configure(up, t('Change the sizes in 3D'))}</div></div>
<h2>${t('What you can change')}</h2>
<p>${t('This page shows the default design. In the configurator you set it to your own sizes, and the drawings and lists follow:')}</p>
${rows(settings(o, res.params))}
<h2>${t('Drawing')}</h2>
<p>${t('The first sheet, sizes in mm. The configurator prints every sheet, with a drawing of each part.')}</p>
<a href="drawing.webp"><img class="drawing" src="drawing.webp" data-drawing="${hash}" alt="${esc(upper(t('{name}: drawing with sizes', { name })))}" loading="lazy" width="2000" height="1414"></a>
<h2>${t('Cut list')}</h2>
${partsList(res, cat).replace(/<h2>.*?<\/h2>/, '')}
<h2>${t('Shopping list and costs')}</h2>
<p>${t('Indicative prices of Swedish DIY stores, with the Swedish name of every article.')}</p>
${lower(purchaseHtml(res, { cat }))}
<h2>${t('How to build it')}</h2>
<ol>${res.model.steps.map((s) => `<li>${esc(t(s))}</li>`).join('\n')}</ol>
<h2>${t('Sizes and calculation')}</h2>
${rows(res.model.info.map((i) => [t(i.label), t(i.value)]))}
${configure(up, t('Make this design in your own size'))}
<h2>${t('More in {category}', { category: t(o.category) })}</h2>
<ul class="cards">${others.map((x) => card(x, up, 'h3')).join('\n')}</ul>`,
  });
}

/** Every page: file relative to the root → content, the drawings (file → svg) and the texts without a translation. */
export function makePages() {
  /** @type {Map<string, string>} */ const files = new Map();
  /** @type {Map<string, string>} */ const drawings = new Map();
  const lacking = [], results = new Map(Object.keys(PAGE_NAMES).map((id) => [id, runDesign(search(id)).r]));
  const add = (folder, html) => { const f = `${folder}index.html`; if (files.has(f)) throw new Error(`Two pages at ${f}`); files.set(f, html); };
  const books = Object.fromEntries(CODES.map((l) => [l, book(l)]));
  for (const l of CODES) { setLanguage(l, books[l]); categoryFolders[l] = Object.fromEntries(CATEGORIES.map((c) => [c, `${l}/${slug(t(c))}/`])); }
  for (const l of CODES) {
    setLanguage(l, books[l]);
    add(homeOf(l), homePage());
    for (const c of CATEGORIES) add(categoryFolders[l][c], categoryPage(c));
    for (const [id, res] of results) {
      const svg = makeDrawings(res, { date: '', currency: SEK })[0];
      drawings.set(`${designFolder(l, id)}drawing.webp`, svg);
      add(designFolder(l, id), designPage(id, res, drawingHash(svg)));
    }
    lacking.push(...missing().map((s) => `${l}: ${s}`));
  }
  setLanguage('en');
  const pages = [...files.keys()].map((f) => f.replace('index.html', ''));
  files.set('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...pages, 'gallery/', 'configurator/'].map((p) => `<url><loc>${SITE}${p}</loc></url>`).join('\n')}
</urlset>
`);
  // nobody should find an empty folder
  files.set('en/index.html', `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Buildplans</title><link rel="canonical" href="${SITE}"><meta http-equiv="refresh" content="0; url=../"></head><body><a href="../">Buildplans</a></body></html>
`);
  return { files, drawings, lacking };
}

/** Files in the language folders that no longer belong there. */
const leftOver = (wanted) => CODES.filter((l) => fs.existsSync(path.join(ROOT, l)))
  .flatMap((l) => fs.readdirSync(path.join(ROOT, l), { recursive: true, withFileTypes: true }))
  .filter((e) => e.isFile()).map((e) => path.relative(ROOT, path.join(e.parentPath, e.name)).split(path.sep).join('/')).filter((f) => !wanted.has(f));

/** The SVG as WebP: a fifth of the size, and search engines show it as a picture. @param {[string, string][]} list */
async function writeDrawings(list) {
  const { startBrowser } = await import('./server.mjs');
  const browser = await startBrowser(), page = await browser.newPage();
  for (const [file, svg] of list) {
    const data = await page.evaluate(async (source) => {
      const img = new Image();
      img.src = URL.createObjectURL(new Blob([source], { type: 'image/svg+xml' }));
      await img.decode();
      const c = document.createElement('canvas'); c.width = 2000; c.height = 1414;
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL('image/webp', 0.8).split(',')[1];
    }, svg);
    fs.writeFileSync(path.join(ROOT, file), Buffer.from(data, 'base64'));
    process.stdout.write('.');
  }
  await browser.close();
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const check = process.argv.includes('--check'), { files, drawings, lacking } = makePages();
  const read = (f) => (fs.existsSync(path.join(ROOT, f)) ? fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n') : '');
  // the page says from which drawing its picture was made
  const redraw = [...drawings].filter(([f, svg]) => !fs.existsSync(path.join(ROOT, f)) || !read(f.replace('drawing.webp', 'index.html')).includes(`data-drawing="${drawingHash(svg)}"`));
  const old = [...files].filter(([f, html]) => read(f) !== html), extra = leftOver(new Set([...files.keys(), ...drawings.keys()]));
  for (const s of lacking) console.log(`✗ no translation: ${s}`);
  if (check) for (const f of [...old.map(([f]) => f), ...redraw.map(([f]) => f), ...extra]) console.log(`✗ ${f} is out of date: npm run pages`);
  else {
    for (const f of [...files.keys()]) fs.mkdirSync(path.dirname(path.join(ROOT, f)), { recursive: true });
    if (redraw.length) await writeDrawings(redraw);   // before the pages: a drawing that fails is made again next time
    for (const [f, html] of old) fs.writeFileSync(path.join(ROOT, f), html);
    for (const f of extra) fs.unlinkSync(path.join(ROOT, f));
  }
  console.log(`pages: ${files.size} files, ${drawings.size} drawings${check ? '' : `; ${old.length} written, ${redraw.length} drawn, ${extra.length} removed`}`);
  process.exit(lacking.length || (check && old.length + redraw.length + extra.length) ? 1 : 0);
}
