// Checks the translations: does every fixed text of the UI have a Dutch and a Swedish translation, are the placeholders
// right, and which keys are no longer used? Key = the English text (configurator/js/language.js).
//
//   node tools/translation.mjs          exit code 1 on a missing translation or wrong placeholders
//
// Fixed texts: data-t* in configurator/index.html, t('…')/tl('…') and the text lists ([['Head', 1], …] and CONSTANTS =
// ['…']) in configurator/js/app/, the texts of the gallery (tools/gallery.mjs), the names and categories of the designs,
// and t('…')/vt('…') in configurator/js/output/. Texts from the model (parts, messages, manual) are in the section
// "model"; tools/translationgaps.mjs checks those by building every design. Here only their placeholders.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, designs } from './lib.mjs';

const { CATEGORIES } = await import(pathToFileURL(path.join(ROOT, 'configurator/js/designs/index.js')).href);
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');   // also with CRLF (Windows)
const escape = (s) => s.replace(/\\'/g, "'").replace(/&amp;/g, '&');

/** @type {Map<string, string>} key → where found */
const keys = new Map();
const addTo = (s, where) => { if (s && /\p{L}/u.test(s) && !keys.has(s)) keys.set(s, where); };

// HTML
const html = read('configurator/index.html');
for (const m of html.matchAll(/<(\w+)[^>]*\sdata-t(?:-html)?(?:\s[^>]*)?>([\s\S]*?)<\/\1>/g)) addTo(escape(m[2].trim()), 'index.html');
for (const m of html.matchAll(/data-t-aria\s[^>]*?\baria-label="([^"]+)"/g)) addTo(escape(m[1]), 'index.html');
for (const m of html.matchAll(/data-t-(title|content|placeholder|alt)\s[^>]*?\b\1="([^"]+)"/g)) addTo(escape(m[2]), 'index.html');

// app modules and gallery
const files = [];
(function loop(d) { for (const e of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) { const p = `${d}/${e.name}`; if (e.isDirectory()) loop(p); else if (p.endsWith('.js')) files.push(p); } })('configurator/js/app');
files.push('tools/gallery.mjs', 'tools/pages.mjs');
for (const e of fs.readdirSync(path.join(ROOT, 'configurator/js/output'))) if (e.endsWith('.js')) {
  for (const m of read(`configurator/js/output/${e}`).matchAll(/\bv?t\('((?:[^'\\]|\\.)+)'/g)) addTo(escape(m[1]), `output/${e}`);
}
for (const f of files) {
  const s = read(f);
  for (const m of s.matchAll(/\bt[l]?\('((?:[^'\\]|\\.)+)'/g)) addTo(escape(m[1]), f);
  for (const m of s.matchAll(/\[\s*'([^']+)'(?:, 1)?\]/g)) addTo(escape(m[1]), f);
  for (const m of s.matchAll(/\b(?:sum|row|small)\(\d*,?\s*'([^']+)'/g)) addTo(escape(m[1]), f);
  for (const block of s.matchAll(/^const [A-Z][A-Z_]+ = \[\n([\s\S]*?)\n\];/gm)) for (const m of block[1].matchAll(/'((?:[^'\\]|\\.)+)'/g)) addTo(escape(m[1]), f);
  for (const block of s.matchAll(/\[([^\]]*)\]\.map\(\(k\) => t\(k\)\)/g)) for (const m of block[1].matchAll(/'([^']+)'/g)) addTo(m[1], f);
  for (const block of s.matchAll(/^const HEAD = \{([^}]*)\}/gm)) for (const m of block[1].matchAll(/: '([^']+)'/g)) addTo(m[1], f);
  for (const m of s.matchAll(/<(\w+)[^>]*\sdata-t(?:\s[^>]*)?>([^<$]+)<\/\1>/g)) addTo(escape(m[2].trim()), f);
}
addTo('Info', 'app/tabs/info.js');

// attributes in the gallery page
for (const m of read('tools/gallery.mjs').matchAll(/data-t-placeholder\s[^>]*?\bplaceholder="([^"$]+)"/g)) addTo(escape(m[1]), 'tools/gallery.mjs');

// designs
for (const c of [...CATEGORIES, 'Other']) addTo(c, 'designs/index.js');
for (const o of designs) addTo(o.name, `design ${o.id}`);

/** @param {Record<string, any>} w @returns {Record<string, string>} */
const flat = (w) => Object.fromEntries(Object.entries(w).flatMap(([k, v]) => (k.startsWith('//') ? [] : typeof v === 'object' ? Object.entries(flat(v)) : [[k, v]])));
const placeholders = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');

let error = 0;
for (const language of ['nl', 'sv']) {
  const { model = {}, ...rest } = JSON.parse(read(`configurator/i18n/${language}.json`));
  const book = { ...flat(model), ...flat(rest) };
  const lacking = [...keys].filter(([k]) => !book[k]);
  const ph = Object.entries(book).filter(([k, v]) => placeholders(k) !== placeholders(v));
  const unused = Object.keys(flat(rest)).filter((k) => !keys.has(k));
  console.log(`${language}: ${keys.size - lacking.length}/${keys.size} fixed texts translated, ${Object.keys(model).length} model texts`);
  for (const [k, where] of lacking) console.log(`  missing (${where}): ${JSON.stringify(k)}`);
  for (const [k, v] of ph) console.log(`  placeholders differ: ${JSON.stringify(k)} → ${JSON.stringify(v)}`);
  if (unused.length) console.log(`  ${unused.length} key(s) not in the fixed texts (outdated?): ${unused.slice(0, 8).map((k) => JSON.stringify(k)).join(', ')}${unused.length > 8 ? ' …' : ''}`);
  error += lacking.length + ph.length;
}
process.exit(error ? 1 : 0);
