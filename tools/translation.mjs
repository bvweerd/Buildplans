// Vertalingen nalopen: heeft elke vaste tekst van de UI een Engelse en Zweedse vertaling, kloppen de plaatshouders,
// en welke sleutels worden niet meer gebruikt? Sleutel = de Nederlandse tekst (configurator/js/taal.js).
//
//   node tools/vertaling.mjs          exitcode 1 bij een ontbrekende vertaling of verkeerde plaatshouders
//
// Wat telt als vaste tekst: data-t* in configurator/index.html, t('…')/tl('…') en de tekstlijsten
// ([['Kop', 1], …] en CONSTANTEN = ['…']) in configurator/js/app/, de teksten van de galerij (tools/galerij.mjs) en de
// namen en categorieën van de ontwerpen, en t('…')/vt('…') in configurator/js/uitvoer/. Teksten uit het model
// (onderdelen, meldingen, handleiding) staan in de sectie "model"; die controleert tools/vertaalverzamel.mjs door alle
// ontwerpen te bouwen. Hier alleen hun plaatshouders.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, designs } from './lib.mjs';

const { CATEGORIES } = await import(pathToFileURL(path.join(ROOT, 'configurator/js/designs/index.js')).href);
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');   // ook met CRLF (Windows)
const escape = (s) => s.replace(/\\'/g, "'").replace(/&amp;/g, '&');

/** @type {Map<string, string>} sleutel → waar gevonden */
const keys = new Map();
const addTo = (s, where) => { if (s && /\p{L}/u.test(s) && !keys.has(s)) keys.set(s, where); };

// HTML
const html = read('configurator/index.html');
for (const m of html.matchAll(/<(\w+)[^>]*\sdata-t(?:-html)?(?:\s[^>]*)?>([\s\S]*?)<\/\1>/g)) addTo(escape(m[2].trim()), 'index.html');
for (const m of html.matchAll(/data-t-(title|content|placeholder|alt)\s[^>]*?\b\1="([^"]+)"/g)) addTo(escape(m[2]), 'index.html');

// app-modules en galerij
const files = [];
(function loop(d) { for (const e of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) { const p = `${d}/${e.name}`; if (e.isDirectory()) loop(p); else if (p.endsWith('.js')) files.push(p); } })('configurator/js/app');
files.push('tools/gallery.mjs');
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

// ontwerpen
for (const c of [...CATEGORIES, 'Other']) addTo(c, 'designs/index.js');
for (const o of designs) addTo(o.name, `design ${o.id}`);

/** @param {Record<string, any>} w @returns {Record<string, string>} */
const flat = (w) => Object.entries(w).reduce((u, [k, v]) => (k.startsWith('//') ? u : typeof v === 'object' ? { ...u, ...flat(v) } : { ...u, [k]: v }), {});
const placeholders = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');

let error = 0;
for (const language of ['en', 'sv']) {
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
