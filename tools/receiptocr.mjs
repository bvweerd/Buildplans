// How well does the scanner read a receipt? Draws the invented receipts of tests/fixtures/receipts as photos (straight, turned,
// with noise and shadow, on its side), reads them in a real browser with the page's own scanner, and compares the articles with
// those from the text itself. These are drawn receipts, not photos of real ones: real ones are harder.
//   node tools/receiptocr.mjs [word of a case …]
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, startServer, startBrowser } from './server.mjs';
import { cat } from './lib.mjs';
import { parseReceipt } from '../configurator/js/app/stock/receipt.js';

/** @typedef {{ angle?: number, noise?: number, blur?: number, shadow?: number, contrast?: number, width?: number, font?: string }} Look */
/** @type {Record<string, Look>} */
export const LOOKS = {
  straight: {},
  'turned 4°': { angle: 4 },
  'turned -8°, noise': { angle: -8, noise: 30 },
  'turned 3°, noise, shadow, blur': { angle: 3, noise: 24, shadow: 0.55, blur: 1 },
  'faded, turned 2°, noise': { angle: 2, noise: 18, contrast: 0.45 },
  'small (900 px), turned 2°': { angle: 2, width: 900, noise: 10 },
  'on its side': { angle: 90, noise: 10 },
  'upside down': { angle: 182, noise: 10 },
};
export const receipts = () => { const d = path.join(ROOT, 'tests/fixtures/receipts'); return fs.readdirSync(d).map((f) => ({ name: f.replace('.txt', ''), text: fs.readFileSync(path.join(d, f), 'utf8') })); };

/** A photo of a printed receipt on a table. Runs in the page. @param {any} page @param {string} text @param {Look} look @returns {Promise<Buffer>} JPEG */
export async function photo(page, text, look = {}) {
  const url = await page.evaluate(async ([text, { angle = 0, noise = 0, blur = 0, shadow = 0, contrast = 1, width = 1800, font = '"Liberation Mono", "DejaVu Sans Mono", monospace' }]) => {
    const make = (w, h) => { const c = Object.assign(document.createElement('canvas'), { width: Math.round(w), height: Math.round(h) }); return /** @type {const} */ ([c, c.getContext('2d')]); };
    const lines = text.split('\n'), px = 34, [paper, p] = make((Math.max(...lines.map((l) => l.length)) + 4) * px * 0.6, (lines.length + 3) * px * 1.25);
    p.fillStyle = '#f4f1ea'; p.fillRect(0, 0, paper.width, paper.height);
    const ink = Math.round(244 - 210 * contrast); p.fillStyle = `rgb(${ink},${ink},${ink})`; p.font = `${px}px ${font}`;
    lines.forEach((l, i) => p.fillText(l, px * 1.2, (i + 2) * px * 1.25));
    const a = angle * Math.PI / 180, bw = Math.abs(paper.width * Math.cos(a)) + Math.abs(paper.height * Math.sin(a)), bh = Math.abs(paper.width * Math.sin(a)) + Math.abs(paper.height * Math.cos(a));
    const s = width / (bw * 1.15), [c, g] = make(width, bh * 1.1 * s);
    g.fillStyle = '#6b5a48'; g.fillRect(0, 0, c.width, c.height);
    g.translate(c.width / 2, c.height / 2); g.rotate(a); g.scale(s, s); if (blur) g.filter = `blur(${blur}px)`;
    g.drawImage(paper, -paper.width / 2, -paper.height / 2); g.setTransform(1, 0, 0, 1, 0, 0); g.filter = 'none';
    if (shadow) { const f = g.createLinearGradient(0, 0, c.width, c.height); f.addColorStop(0.3, 'rgba(0,0,0,0)'); f.addColorStop(0.7, `rgba(0,0,0,${shadow})`); g.fillStyle = f; g.fillRect(0, 0, c.width, c.height); }
    if (noise) {
      const d = g.getImageData(0, 0, c.width, c.height); let seed = 7;
      for (let i = 0; i < d.data.length; i += 4) { seed = (seed * 48271) % 2147483647; const n = (seed / 2147483647 - 0.5) * 2 * noise; for (const k of [0, 1, 2]) d.data[i + k] += n; }
      g.putImageData(d, 0, 0);
    }
    return c.toDataURL('image/jpeg', 0.85);
  }, [text, look]);
  return Buffer.from(url.split(',')[1], 'base64');
}

/** Articles that the scan gives just as the text does, and those that are wrong but not marked as unsure. @param {string} read @param {string} text */
function compare(read, text) {
  const key = (/** @type {any} */ i) => JSON.stringify([i.kind, i.id, i.size, i.group, i.length, i.width, i.count, i.note ? 1 : 0]);
  const want = parseReceipt(text, cat).lines, got = parseReceipt(read, cat).lines, left = want.map((l) => key(l.items[0] ?? l.candidates[0]));
  let same = 0, price = 0, silent = 0;
  for (const l of got) {
    const i = l.items[0] ?? l.candidates[0], at = left.indexOf(key(i));
    if (at < 0) { if (l.sure) silent++; continue; }
    same++; left[at] = '';
    const w = want[at].items[0] ?? want[at].candidates[0];
    if (w.price === i.price) price++; else if (l.sure) silent++;
  }
  return { articles: want.length, same, price, silent };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const words = process.argv.slice(2), server = await startServer(), browser = await startBrowser(), page = await browser.newPage();
  await page.goto(`${server.basis}?lang=en`); await page.waitForFunction(() => document.body.dataset.ready);
  for (const [name, look] of Object.entries(LOOKS).filter(([n]) => words.every((w) => n.includes(w)))) {
    const sum = { articles: 0, same: 0, price: 0, silent: 0 }; let ms = 0, confidence = 0; const all = receipts();
    for (const r of all) {
      const jpg = await photo(page, r.text, look);
      if (process.env.OUT) fs.writeFileSync(path.join(process.env.OUT, `${r.name}-${name.replace(/\W+/g, '-')}.jpg`), jpg);
      const out = await page.evaluate(async (b64) => {
        const { readPhoto } = await import(/** @type {any} */ ('./js/app/stock/receiptScan.js'));
        const t0 = performance.now(), blob = new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], { type: 'image/jpeg' });
        return { ...await readPhoto(blob), ms: performance.now() - t0 };
      }, jpg.toString('base64'));
      if (process.env.OUT) fs.writeFileSync(path.join(process.env.OUT, `${r.name}-${name.replace(/\W+/g, '-')}.txt`), out.text);
      const c = compare(out.text, r.text); for (const k of Object.keys(sum)) sum[k] += c[k];
      ms += out.ms; confidence += out.confidence;
    }
    console.log(`${name.padEnd(32)} ${sum.same} of ${sum.articles} articles the same, ${sum.price} also the price; ${sum.silent} wrong without a mark; confidence ${Math.round(confidence / all.length)}, ${(ms / all.length / 1000).toFixed(1)} s each`);
  }
  await browser.close(); server.close();
}
