// The pages for search engines (tools/pages.mjs) say the same as the designs, and lead somewhere.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT, designs } from '../tools/lib.mjs';
import { SITE, prices } from '../tools/pages.mjs';

const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
const pages = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].slice(SITE.length));
const fileOf = (folder) => path.join(ROOT, folder, 'index.html');
const read = (folder) => fs.readFileSync(fileOf(folder), 'utf8');
const made = pages.filter((p) => !/^(gallery|configurator)\/$/.test(p));

test('the pages are up to date and translated (npm run pages)', () => {
  try { execFileSync(process.execPath, [path.join(ROOT, 'tools/pages.mjs'), '--check'], { stdio: 'pipe' }); } catch (e) { assert.fail(String(e.stdout).slice(0, 2000) + e.stderr); }
});

test('every link, picture and design on a page exists', () => {
  const ids = new Set(designs.map((o) => o.id)), wrong = [];
  for (const p of made) for (const [, link] of read(p).matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (link.startsWith('http')) { if (link.startsWith(SITE) && !fs.existsSync(fileOf(link.slice(SITE.length)))) wrong.push(`${p}: ${link}`); continue; }
    const [file, id] = link.split('#'), f = path.join(ROOT, p, file.split('?')[0]);
    if (!fs.existsSync(f) || (id && !ids.has(id))) wrong.push(`${p}: ${link}`);
  }
  assert.deepEqual(wrong, []);
});

test('every page has its own title and description, itself as canonical, and languages that point back', () => {
  const titles = new Map(), alternates = (html) => [...html.matchAll(/hreflang="[^"]+" href="(http[^"]+)"/g)].map((m) => m[1]);
  for (const p of made) {
    const html = read(p), title = html.match(/<title>(.*?)<\/title>/)[1];
    assert.ok(!titles.has(title), `${p} and ${titles.get(title)}: ${title}`); titles.set(title, p);
    assert.match(html, /<meta name="description" content="[^"]{50,}"/, p);
    assert.ok(html.includes(`<link rel="canonical" href="${SITE}${p}">`), p);
    for (const other of alternates(html)) assert.ok(alternates(read(other.slice(SITE.length))).includes(SITE + p), `${other} does not point back to ${p}`);
  }
});

test('the amount in euros is right for small and large designs', () => {
  assert.equal(prices(318), '318 kr (≈\u00a0€\u00a029)');
  assert.equal(prices(62349), '62,349 kr (≈\u00a0€\u00a05,668)');
});
