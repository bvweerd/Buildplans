// Visual review and UI test of a design in the real configurator (Playwright + its own web server).
//   node tools/images.mjs sideboard                3D (4 corners), working drawings, UI test
//   node tools/images.mjs sideboard "columns=4"    the same with other settings (URL parameters)
//   node tools/images.mjs sideboard --without-ui   images only
// Output in tools/out/<id>[-variant]/: 3d.png (2×2), drawing-1.png …, and on the console the findings of the UI test
// (messages per field, empty tabs, failed downloads, console errors and 404s).
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, startServer, startBrowser } from './server.mjs';

const args = process.argv.slice(2);
const withoutUi = args.includes('--without-ui');
const [id, query = ''] = args.filter((a) => !a.startsWith('--'));
if (!id) { console.error('usage: node tools/images.mjs <design> ["param=value&…"]'); process.exit(2); }

{
  const { basis, close } = await startServer();
  const map = path.join(ROOT, 'tools', 'out', id + (query ? '-' + query.replace(/[^a-z0-9]+/gi, '_') : ''));
  fs.mkdirSync(map, { recursive: true });
  const b = await startBrowser();
  const errors = [];
  // Every phase in a fresh page: after screenshots of large drawings (greenhouse, shed) Chromium sometimes cannot navigate
  // away from the page. admin=on also shows the Sales tab.
  let p;
  const open = async (admin = 'off') => {
    p?.close().catch(() => {});
    p = await b.newPage({ viewport: { width: 1200, height: 860 } });
    p.setDefaultTimeout(120000);   // large buildings draw slowly in software (CI)
    p.on('pageerror', (e) => errors.push(e.message));
    // 'Failed to load resource' does not say which URL: that comes from the response
    p.on('console', (m) => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) errors.push(m.text()); });
    p.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
    await p.goto(`${basis}?admin=${admin}#${id}${query ? '?v=2&' + query : ''}`, { waitUntil: 'load', timeout: 60000 });
    await p.waitForSelector('#viewer canvas', { timeout: 60000 }).catch(() => {});
    await p.waitForTimeout(1200);
  };

  // ---- 3D from four corners ----
  await open();
  const banner = await p.evaluate(() => document.querySelector('#viewer .rejected')?.innerText ?? null);
  const v = await p.$('#viewer'), bb = await v.boundingBox();
  const cx = bb.x + bb.width / 2, cy = bb.y + bb.height / 2;
  const runDesign = async (dx, dy) => { await p.mouse.move(cx, cy); await p.mouse.down(); await p.mouse.move(cx + dx, cy + dy, { steps: 12 }); await p.mouse.up(); await p.waitForTimeout(350); };
  const shots = [];
  await p.addStyleTag({ content: '#arOpen, .undoHere { visibility: hidden !important; }' });
  shots.push(await v.screenshot());
  await runDesign(260, 0); shots.push(await v.screenshot());
  await runDesign(260, 0); shots.push(await v.screenshot());
  await runDesign(-260, -220); shots.push(await v.screenshot());
  // join the images in a browser of its own (no extra dependencies): with software WebGL (CI) Chromium sometimes cannot
  // capture a page next to or after the one with the 3D view
  await p.close();
  const b2 = await startBrowser(), m = await b2.newPage({ viewport: { width: 1200, height: 900 } });
  await m.setContent(`<body style="margin:0;display:grid;grid-template-columns:1fr 1fr;background:#fff">${shots.map((s, i) => `<div style="position:relative"><img style="width:600px;height:450px;object-fit:cover" src="data:image/png;base64,${s.toString('base64')}"><span style="position:absolute;left:6px;top:4px;font:12px sans-serif;color:#c00">${['front', 'side', 'rear', 'below/above'][i]}</span></div>`).join('')}</body>`);
  await m.screenshot({ path: path.join(map, '3d.png') });
  await b2.close();

  // ---- working drawings ----
  await open();
  await p.click('button[data-tab="drawing"]'); await p.waitForTimeout(1300);
  const pages = await p.$$('#pages .page');
  for (let i = 0; i < pages.length; i++) await pages[i].screenshot({ path: path.join(map, `drawing-${i + 1}.png`) });
  const sizes = await p.$$eval('#pages .page', (els) => els.map((e) => { const r = e.getBoundingClientRect(), s = e.querySelector('svg')?.getBoundingClientRect(); return s && s.height < r.height * 0.5 ? 'squashed' : 'ok'; }));

  // ---- tabs and downloads: every tab has content, every download gives a file that is not empty ----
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

  // ---- UI test: every select list, both ends of every number, every tick box ----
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
      // put the field back (faster than loading the page again)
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
