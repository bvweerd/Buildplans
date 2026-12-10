// Controle van de montagehandleidingen: valt er iets buiten de pagina of buiten het kader van een stap?
// Rendert alle bladen in de browser en meet elk element (tekst, vlak, lijn).
//   node tools/handleidingcheck.mjs [id …]              Nederlands
//   TAAL=en node tools/handleidingcheck.mjs [id …]      Engels of Zweeds (TAAL=sv): langere teksten
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ontwerpen, zoek, draai, ROOT } from './lib.mjs';
import { startBrowser } from './server.mjs';
const { maakHandleiding } = await import(pathToFileURL(path.join(ROOT, 'configurator/js/uitvoer/handleiding.js')).href);
const { zetTaal } = await import(pathToFileURL(path.join(ROOT, 'configurator/js/taal.js')).href);
const taal = ['en', 'sv'].includes(process.env.TAAL) ? process.env.TAAL : 'nl';
if (taal !== 'nl') zetTaal(taal, JSON.parse(fs.readFileSync(path.join(ROOT, `configurator/i18n/${taal}.json`), 'utf8')));
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ontwerpen.map((o) => o.id);
const b = await startBrowser(), pg = await b.newPage({ viewport: { width: 794, height: 1123 } });
let slecht = 0;
for (const id of ids) {
  const x = draai(zoek(id), {});
  if (x.exceptie) { console.log(`✗ ${id}: exceptie ${x.exceptie.message}`); slecht++; continue; }
  const svgs = maakHandleiding(x.r), fouten = [];
  for (let i = 0; i < svgs.length; i++) {
    await pg.setContent(`<body style="margin:0">${svgs[i]}</body>`);
    const r = await pg.evaluate(() => {
      const svg = document.querySelector('svg'), vb = svg.viewBox.baseVal, uit = [], tol = 0.6;
      const els = [...svg.querySelectorAll('text,polygon,rect,line,path,circle')].filter((e) => !e.closest('[clip-path]') && !e.closest('clipPath'));
      for (const e of els) {
        const bb = e.getBBox(), wat = e.tagName === 'text' ? `tekst "${e.textContent.slice(0, 40)}"` : e.tagName;
        if (bb.x < vb.x - tol || bb.y < vb.y - tol || bb.x + bb.width > vb.width + tol || bb.y + bb.height > vb.height + tol) { uit.push(`${wat} buiten de pagina`); continue; }
        const g = e.closest('[data-cel]');
        if (!g || e.parentElement === g && e.tagName === 'rect' && e.getAttribute('stroke') === '#ddd') continue;
        const [cx, cy, cw, ch] = g.dataset.cel.split(',').map(Number);
        if (bb.x < cx - tol || bb.y < cy - tol || bb.x + bb.width > cx + cw + tol || bb.y + bb.height > cy + ch + tol) uit.push(`${wat} buiten het kader van stap ${g.querySelector('text')?.textContent}`);
      }
      return [...new Set(uit)];
    });
    for (const t of r) fouten.push(`blad ${i + 1}: ${t}`);
  }
  if (fouten.length) { slecht++; console.log(`✗ ${id}\n  ${fouten.slice(0, 8).join('\n  ')}${fouten.length > 8 ? `\n  … en nog ${fouten.length - 8}` : ''}`); }
}
await b.close();
console.log(`\n${ids.length} handleiding(en) (${taal}): ${slecht ? `${slecht} met elementen buiten de pagina/het kader` : 'alles past'}.`);
process.exit(slecht ? 1 : 0);
