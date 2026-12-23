// Checks the assembly manuals: does anything fall outside the page or the frame of a step? Renders every page in the browser
// and measures every element (text, face, line).
//   node tools/manualcheck.mjs [id …]                English
//   UI_LANG=nl node tools/manualcheck.mjs [id …]     Dutch or Swedish (UI_LANG=sv): longer texts
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { designs, search, runDesign, ROOT } from './lib.mjs';
import { startBrowser } from './server.mjs';
const { makeManual } = await import(pathToFileURL(path.join(ROOT, 'configurator/js/output/manual.js')).href);
const { setLanguage } = await import(pathToFileURL(path.join(ROOT, 'configurator/js/language.js')).href);
const language = ['nl', 'sv'].includes(process.env.UI_LANG ?? '') ? process.env.UI_LANG : 'en';
if (language !== 'en') setLanguage(language, JSON.parse(fs.readFileSync(path.join(ROOT, `configurator/i18n/${language}.json`), 'utf8')));
const ids = process.argv.slice(2).length ? process.argv.slice(2) : designs.map((o) => o.id);
const b = await startBrowser(), pg = await b.newPage({ viewport: { width: 794, height: 1123 } });
let bad = 0;
for (const id of ids) {
  const x = runDesign(search(id), {});
  if (x.exception) { console.log(`✗ ${id}: exception ${x.exception.message}`); bad++; continue; }
  const svgs = makeManual(x.r), errors = [];
  let cells = 0;
  for (let i = 0; i < svgs.length; i++) {
    await pg.setContent(`<body style="margin:0">${svgs[i]}</body>`);
    const r = await pg.evaluate(() => {
      const svg = document.querySelector('svg'), vb = svg.viewBox.baseVal, out = [], tol = 0.6;
      const els = [...svg.querySelectorAll('text,polygon,rect,line,path,circle')].filter((e) => !e.closest('[clip-path]') && !e.closest('clipPath'));
      for (const e of els) {
        const bb = e.getBBox(), what = e.tagName === 'text' ? `text "${e.textContent.slice(0, 40)}"` : e.tagName;
        if (bb.x < vb.x - tol || bb.y < vb.y - tol || bb.x + bb.width > vb.width + tol || bb.y + bb.height > vb.height + tol) { out.push(`${what} outside the page`); continue; }
        const g = e.closest('[data-cel]');
        if (!g || e.parentElement === g && e.tagName === 'rect' && e.getAttribute('stroke') === '#ddd') continue;
        const [cx, cy, cw, ch] = g.dataset.cel.split(',').map(Number);
        if (bb.x < cx - tol || bb.y < cy - tol || bb.x + bb.width > cx + cw + tol || bb.y + bb.height > cy + ch + tol) out.push(`${what} outside the frame of step ${g.querySelector('text')?.textContent}`);
      }
      return { out: [...new Set(out)], cells: svg.querySelectorAll('[data-cel]').length };
    });
    cells += r.cells;
    for (const t of r.out) errors.push(`page ${i + 1}: ${t}`);
  }
  if (!cells) errors.push('no step with a frame (data-cel) found');
  if (errors.length) { bad++; console.log(`✗ ${id}\n  ${errors.slice(0, 8).join('\n  ')}${errors.length > 8 ? `
  … and ${errors.length - 8} more` : ''}`); }
}
await b.close();
console.log(`
${ids.length} manuals (${language}): ${bad ? `${bad} with elements outside the page or frame` : 'everything fits'}.`);
process.exit(bad ? 1 : 0);
