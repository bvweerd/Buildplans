// Gallery: a 3D image per design (defaults) + the overview page gallery/index.html.
//   node tools/gallery.mjs              all designs
//   node tools/gallery.mjs diningTable  renew only this image (the page is always made again)
//   node tools/gallery.mjs --page       only the page (no images)
// The page translates itself in the browser (browser language or ?lang=en|nl|sv) with the dictionaries of the
// configurator (configurator/i18n/); the HTML itself is English.
import fs from 'node:fs';
import path from 'node:path';
import { designs, runDesign, ROOT } from './lib.mjs';
import { startServer, startBrowser } from './server.mjs';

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
  (groups.get(o.category ?? 'Other') ?? groups.set(o.category ?? 'Other', []).get(o.category ?? 'Other')).push({ o, costs, kg });
}
const card = ({ o, costs, kg }) => `<a class="card" href="../configurator/#${o.id}">
  <img src="img/${o.id}.jpg" alt="${esc(o.name)}" data-t-alt loading="lazy" width="550" height="380">
  <span class="name" data-t>${esc(o.name)}</span><span class="sv">${esc(o.sv)}</span>
  <span class="fact" data-kr="${costs ? Math.round(costs) : ''}" data-kg="${kg ? Math.round(kg) : ''}"${o.outside ? ' data-outside' : ''}>${costs ? `± ${Math.round(costs).toLocaleString('en-GB')} kr materials` : ''}${kg ? ` · approx. ${Math.round(kg)} kg` : ''}${o.outside ? ' · outdoor' : ''}</span></a>`;
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title data-t>Gallery · Furniture configurator</title>
<style>
  :root { --bg:#f6f4ef; --card:#fff; --text:#222; --muted:#6b665c; --accent:#8a5a2b; }
  @media (prefers-color-scheme: dark) { :root { --bg:#1d1b18; --card:#2a2723; --text:#eee; --muted:#aaa39a; --accent:#d9a066; } }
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
</style></head><body>
<header><h1 data-t>Gallery</h1><p id="intro" data-n="${designs.length}">${designs.length} designs in spruce, in Swedish standard sizes. Click a design to adjust it in the <a href="../configurator/">configurator</a>. Prices are indicative (materials, default settings).</p></header>
<main>${[...groups].map(([g, l]) => `<h2 data-t>${esc(g)}</h2><div class="grid">${l.map(card).join('\n')}</div>`).join('\n')}</main>
<script type="module">
  import { loadLanguage, translateDom } from '../configurator/js/app/translate.js';
  import { t, currentLanguage, locale } from '../configurator/js/language.js';
  await loadLanguage('../configurator/i18n/');
  translateDom();
  const intro = document.querySelector('#intro');
  intro.innerHTML = t('{n} designs in spruce, in Swedish standard sizes. Click a design to adjust it in the <a href="../configurator/">configurator</a>. Prices are indicative (materials, default settings).', { n: intro.dataset.n });
  for (const el of document.querySelectorAll('.fact')) {
    const { kr, kg } = el.dataset;
    el.textContent = [kr && t('± {kr} materials', { kr: Number(kr).toLocaleString(locale()) + ' kr' }), kg && t('approx. {n} kg', { n: kg }), el.hasAttribute('data-outside') && t('outdoor')].filter(Boolean).join(' · ');
  }
  // the Swedish name is already the title
  if (currentLanguage() === 'sv') for (const el of document.querySelectorAll('.sv')) el.hidden = true;
</script>
</body></html>`;
fs.writeFileSync(path.join(OUT, 'index.html'), html);
console.log(`
gallery/index.html: ${designs.length} designs`);
