// Visuele review en UI-test van een ontwerp in de echte configurator (Playwright + eigen webserver).
//
//   node tools/beeld.mjs dressoir                    3D (4 hoeken), werktekeningen, UI-test
//   node tools/beeld.mjs dressoir "kolommen=4"       zelfde met afwijkende instellingen (URL-parameters)
//   node tools/beeld.mjs dressoir --zonder-ui        alleen beelden
//
// Uitvoer in tools/out/<id>[-variant]/: 3d.png (2×2 montage), tekening-1.png …, en op de console
// de UI-bevindingen (meldingen per veld, lege tabs, mislukte downloads, console-fouten en 404's).
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, startServer, startBrowser } from './server.mjs';

const args = process.argv.slice(2);
const withoutUi = args.includes('--without-ui');
const [id, query = ''] = args.filter((a) => !a.startsWith('--'));
if (!id) { console.error('gebruik: node tools/beeld.mjs <ontwerp-id> ["param=waarde&…"]'); process.exit(2); }

{
  const { basis, close } = await startServer();
  const map = path.join(ROOT, 'tools', 'out', id + (query ? '-' + query.replace(/[^a-z0-9]+/gi, '_') : ''));
  fs.mkdirSync(map, { recursive: true });
  const b = await startBrowser();
  const errors = [];
  // Elke fase in een verse pagina: na de schermafdrukken van grote werktekeningen (kas, berghok) kan Chromium
  // soms niet meer van de pagina weg navigeren. beheer=aan toont ook de tab Verkoop.
  let p;
  const open = async (admin = 'out') => {
    p?.close().catch(() => {});
    p = await b.newPage({ viewport: { width: 1200, height: 860 } });
    p.on('pageerror', (e) => errors.push(e.message));
    // 'Failed to load resource' zegt niet welke URL: die komt via de response
    p.on('console', (m) => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) errors.push(m.text()); });
    p.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
    await p.goto(`${basis}?admin=${admin}#${id}${query ? '?' + query : ''}`, { waitUntil: 'load', timeout: 60000 });
    await p.waitForSelector('#viewer canvas', { timeout: 60000 }).catch(() => {});
    await p.waitForTimeout(1200);
  };

  // ---- 3D vanuit vier hoeken ----
  await open();
  const banner = await p.evaluate(() => document.querySelector('#viewer .rejected')?.innerText ?? null);
  const v = await p.$('#viewer'), bb = await v.boundingBox();
  const cx = bb.x + bb.width / 2, cy = bb.y + bb.height / 2;
  const runDesign = async (dx, dy) => { await p.mouse.move(cx, cy); await p.mouse.down(); await p.mouse.move(cx + dx, cy + dy, { steps: 12 }); await p.mouse.up(); await p.waitForTimeout(350); };
  const shots = [];
  shots.push(await v.screenshot());
  await runDesign(260, 0); shots.push(await v.screenshot());
  await runDesign(260, 0); shots.push(await v.screenshot());
  await runDesign(-260, -220); shots.push(await v.screenshot());
  // montage in de browser (geen extra afhankelijkheden); eerst de 3D-pagina dicht, want met WebGL in software (CI)
  // kan Chromium anders de tweede pagina soms niet vastleggen
  await p.close();
  const m = await b.newPage({ viewport: { width: 1200, height: 900 } });
  await m.setContent(`<body style="margin:0;display:grid;grid-template-columns:1fr 1fr;background:#fff">${shots.map((s, i) => `<div style="position:relative"><img style="width:600px;height:450px;object-fit:cover" src="data:image/png;base64,${s.toString('base64')}"><span style="position:absolute;left:6px;top:4px;font:12px sans-serif;color:#c00">${['front', 'sideways', 'rear', 'onder/boven'][i]}</span></div>`).join('')}</body>`);
  await m.screenshot({ path: path.join(map, '3d.png') });
  await m.close();

  // ---- werktekeningen ----
  await open();
  await p.click('button[data-tab="drawing"]'); await p.waitForTimeout(1300);
  const pages = await p.$$('#pages .page');
  for (let i = 0; i < pages.length; i++) await pages[i].screenshot({ path: path.join(map, `drawing-${i + 1}.png`) });
  const sizes = await p.$$eval('#pages .page', (els) => els.map((e) => { const r = e.getBoundingClientRect(), s = e.querySelector('svg')?.getBoundingClientRect(); return s && s.height < r.height * 0.5 ? 'squashed' : 'ok'; }));

  // ---- tabs en downloads: elke tab heeft inhoud, elke download levert een niet-leeg bestand ----
  const tabs = [], downloads = [];
  if (!withoutUi) {
    await open('on');
    const names = await p.$$eval('.tabs button', (els) => els.filter((e) => !e.hidden).map((e) => e.dataset.tab));
    for (const tab of names) {
      await p.click(`.tabs button[data-tab="${tab}"]`); await p.waitForTimeout(250);
      const content = await p.$eval(`.tab[data-tab="${tab}"]`, (e) => e.hidden ? -1 : e.querySelectorAll('svg, canvas, table, li').length + e.innerText.trim().length);
      if (content <= 0) tabs.push(`${tab}: ${content < 0 ? 'not visible' : 'empty'}`);
      for (const button of await p.$$(`.tab[data-tab="${tab}"] button[id^="dl"]`)) {
        const kid = await button.getAttribute('id');
        try {
          const [d] = await Promise.all([p.waitForEvent('download', { timeout: 15000 }), button.click()]);
          const sizeOf = fs.statSync(await d.path()).size;
          downloads.push(`${d.suggestedFilename()} (${sizeOf} B)`);
          if (!sizeOf) tabs.push(`${kid}: empty file`);
        } catch { tabs.push(`${kid}: no download`); }
      }
    }
  }

  // ---- UI-test: elke keuzelijst, uitersten van elk getal, elke vink ----
  const ui = [];
  if (!withoutUi) {
    await open();
    const fields = await p.$$eval('[id^="p_"]', (els) => els.map((e) => ({ id: e.id, tag: e.tagName, type: e.type, min: e.min, max: e.max, old: e.type === 'checkbox' ? e.checked : e.value, opts: e.tagName === 'SELECT' ? [...e.options].map((o) => o.value) : [] })));
    for (const field of fields) {
      const values = field.tag === 'SELECT' ? field.opts : field.type === 'number' ? [field.min, field.max] : field.type === 'checkbox' ? ['x'] : [];
      for (const w of values) {
        await p.$eval('#' + field.id, (e, w) => {
          if (e.type === 'checkbox') { e.checked = !e.checked; e.dispatchEvent(new Event('change', { bubbles: true })); return; }
          e.value = w; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true }));
        }, w).catch(() => {});
        await p.waitForTimeout(140);
        const t = await p.evaluate(() => { const el = document.querySelector('#viewer .rejected'); return el ? `${el.classList.contains('adjusted') ? 'yellow' : 'RED'}: ${el.innerText.split('\n').slice(1).join(' ')}` : null; });
        const empty = await p.evaluate(() => !document.querySelector('#viewer canvas'));
        if (t || empty) ui.push(`${field.id.slice(2)}=${w}: ${empty ? 'PREVIEW EMPTY ' : ''}${t ?? ''}`);
      }
      // veld terugzetten (sneller dan de pagina herladen)
      await p.$eval('#' + field.id, (e, old) => {
        if (e.type === 'checkbox') { if (e.checked !== old) { e.checked = old; e.dispatchEvent(new Event('change', { bubbles: true })); } return; }
        e.value = old; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true }));
      }, field.old).catch(() => {});
      await p.waitForTimeout(100);
    }
  }
  await b.close(); close();

  console.log(`images: ${path.relative(ROOT, map)}/ (3d.png, ${pages.length} drawing(s))`);
  if (banner) console.log(`message with this setting: ${banner.replace(/\n/g, ' ')}`);
  if (sizes.some((x) => x !== 'ok')) console.log(`DRAWING: ${sizes.filter((x) => x !== 'ok').length} page(s) squashed`);
  if (!withoutUi) console.log(ui.length ? `UI:
  ${ui.join('\n  ')}` : 'UI: every field without a message');
  if (!withoutUi) console.log(tabs.length ? `TABS/DOWNLOADS:
  ${tabs.join('\n  ')}` : `tabs and downloads: all filled (${downloads.length} downloads)`);
  console.log(`console-errors: ${errors.length ? errors.join(' | ') : 'none'}`);
  process.exit(errors.length || tabs.length || ui.some((x) => x.includes('EMPTY')) ? 1 : 0);
}
