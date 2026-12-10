// Galerij: per ontwerp een 3D-beeld (standaardinstelling) + overzichtspagina galerij/index.html.
//   node tools/galerij.mjs            alle ontwerpen
//   node tools/galerij.mjs eettafel   alleen dit beeld vernieuwen (pagina wordt altijd opnieuw gemaakt)
//   node tools/galerij.mjs --pagina   alleen de pagina (geen beelden)
// De pagina vertaalt zichzelf in de browser (taal van de browser of ?taal=en|nl|sv), met de woordenboeken van de
// configurator (configurator/i18n/); de HTML zelf is Nederlands.
import fs from 'node:fs';
import path from 'node:path';
import { ontwerpen, draai, ROOT } from './lib.mjs';
import { startServer, startBrowser } from './server.mjs';

const UIT = path.join(ROOT, 'galerij'), IMG = path.join(UIT, 'img');
fs.mkdirSync(IMG, { recursive: true });
const alleenPagina = process.argv.includes('--pagina');
const alleen = process.argv.slice(2).filter((a) => !a.startsWith('--'));

if (!alleenPagina) {
const { basis, sluit } = await startServer();
const browser = await startBrowser();
const page = await browser.newPage({ viewport: { width: 1100, height: 760 } });
for (const o of ontwerpen) {
  if (alleen.length && !alleen.includes(o.id)) continue;
  await page.goto(`${basis}#${o.id}`, { waitUntil: 'networkidle' });
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  await (await page.$('#viewer')).screenshot({ path: path.join(IMG, `${o.id}.jpg`), type: 'jpeg', quality: 78 });
  process.stdout.write('.');
}
await browser.close(); sluit();
}

// ---- overzichtspagina ----
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const groepen = new Map();
for (const o of ontwerpen) {
  const x = draai(o, {});
  const kosten = x.r?.kosten?.totaal, kg = x.r?.gewicht;
  (groepen.get(o.categorie ?? 'Overig') ?? groepen.set(o.categorie ?? 'Overig', []).get(o.categorie ?? 'Overig')).push({ o, kosten, kg });
}
const kaart = ({ o, kosten, kg }) => `<a class="kaart" href="../configurator/#${o.id}">
  <img src="img/${o.id}.jpg" alt="${esc(o.naam)}" data-t-alt loading="lazy" width="550" height="380">
  <span class="naam" data-t>${esc(o.naam)}</span><span class="sv">${esc(o.sv)}</span>
  <span class="feit" data-kr="${kosten ? Math.round(kosten) : ''}" data-kg="${kg ? Math.round(kg) : ''}"${o.buiten ? ' data-buiten' : ''}>${kosten ? `± ${Math.round(kosten).toLocaleString('nl-NL')} kr materiaal` : ''}${kg ? ` · ca. ${Math.round(kg)} kg` : ''}${o.buiten ? ' · buiten' : ''}</span></a>`;
const html = `<!doctype html>
<html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title data-t>Galerij · Meubelconfigurator</title>
<style>
  :root { --bg:#f6f4ef; --kaart:#fff; --tekst:#222; --zacht:#6b665c; --accent:#8a5a2b; }
  @media (prefers-color-scheme: dark) { :root { --bg:#1d1b18; --kaart:#2a2723; --tekst:#eee; --zacht:#aaa39a; --accent:#d9a066; } }
  body { margin:0; background:var(--bg); color:var(--tekst); font:15px/1.4 system-ui, sans-serif; }
  header { padding:20px 16px 4px; max-width:1200px; margin:auto; }
  header a { color:var(--accent); }
  main { max-width:1200px; margin:auto; padding:0 16px 40px; }
  h2 { font-size:18px; margin:28px 0 10px; }
  .rooster { display:grid; grid-template-columns:repeat(auto-fill, minmax(230px, 1fr)); gap:14px; }
  .kaart { display:flex; flex-direction:column; background:var(--kaart); border-radius:10px; overflow:hidden; text-decoration:none; color:inherit; box-shadow:0 1px 3px #0002; }
  .kaart:hover { outline:2px solid var(--accent); }
  .kaart img { width:100%; height:auto; aspect-ratio:550/380; object-fit:cover; background:#e9e6df; }
  .naam { font-weight:600; padding:8px 10px 0; } .sv { color:var(--zacht); font-size:13px; padding:0 10px; }
  .feit { color:var(--zacht); font-size:12px; padding:4px 10px 10px; }
</style></head><body>
<header><h1 data-t>Galerij</h1><p id="intro" data-n="${ontwerpen.length}">${ontwerpen.length} ontwerpen van vurenhout in Zweedse standaardmaten. Klik op een ontwerp om het in de <a href="../configurator/">configurator</a> aan te passen. Prijzen zijn indicatief (materiaal, standaardinstelling).</p></header>
<main>${[...groepen].map(([g, l]) => `<h2 data-t>${esc(g)}</h2><div class="rooster">${l.map(kaart).join('\n')}</div>`).join('\n')}</main>
<script type="module">
  import { laadTaal, vertaalDom } from '../configurator/js/app/vertaal.js';
  import { t, huidigeTaal, locale } from '../configurator/js/taal.js';
  await laadTaal('../configurator/i18n/');
  vertaalDom();
  const intro = document.querySelector('#intro');
  intro.innerHTML = t('{n} ontwerpen van vurenhout in Zweedse standaardmaten. Klik op een ontwerp om het in de <a href="../configurator/">configurator</a> aan te passen. Prijzen zijn indicatief (materiaal, standaardinstelling).', { n: intro.dataset.n });
  for (const el of document.querySelectorAll('.feit')) {
    const { kr, kg } = el.dataset;
    el.textContent = [kr && t('± {kr} materiaal', { kr: Number(kr).toLocaleString(locale()) + ' kr' }), kg && t('ca. {n} kg', { n: kg }), el.hasAttribute('data-buiten') && t('buiten')].filter(Boolean).join(' · ');
  }
  // de Zweedse naam staat er al als titel
  if (huidigeTaal() === 'sv') for (const el of document.querySelectorAll('.sv')) el.hidden = true;
</script>
</body></html>`;
fs.writeFileSync(path.join(UIT, 'index.html'), html);
console.log(`\ngalerij/index.html: ${ontwerpen.length} ontwerpen`);
