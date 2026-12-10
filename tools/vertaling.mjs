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
import { ROOT, ontwerpen } from './lib.mjs';

const { CATEGORIEEN } = await import(pathToFileURL(path.join(ROOT, 'configurator/js/ontwerpen/index.js')).href);
const lees = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');   // ook met CRLF (Windows)
const ontsnap = (s) => s.replace(/\\'/g, "'").replace(/&amp;/g, '&');

/** @type {Map<string, string>} sleutel → waar gevonden */
const sleutels = new Map();
const voeg = (s, waar) => { if (s && /\p{L}/u.test(s) && !sleutels.has(s)) sleutels.set(s, waar); };

// HTML
const html = lees('configurator/index.html');
for (const m of html.matchAll(/<(\w+)[^>]*\sdata-t(?:-html)?(?:\s[^>]*)?>([\s\S]*?)<\/\1>/g)) voeg(ontsnap(m[2].trim()), 'index.html');
for (const m of html.matchAll(/data-t-(title|content|placeholder|alt)\s[^>]*?\b\1="([^"]+)"/g)) voeg(ontsnap(m[2]), 'index.html');

// app-modules en galerij
const bestanden = [];
(function loop(d) { for (const e of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) { const p = `${d}/${e.name}`; if (e.isDirectory()) loop(p); else if (p.endsWith('.js')) bestanden.push(p); } })('configurator/js/app');
bestanden.push('tools/galerij.mjs');
for (const e of fs.readdirSync(path.join(ROOT, 'configurator/js/uitvoer'))) if (e.endsWith('.js')) {
  for (const m of lees(`configurator/js/uitvoer/${e}`).matchAll(/\bv?t\('((?:[^'\\]|\\.)+)'/g)) voeg(ontsnap(m[1]), `uitvoer/${e}`);
}
for (const f of bestanden) {
  const s = lees(f);
  for (const m of s.matchAll(/\bt[l]?\('((?:[^'\\]|\\.)+)'/g)) voeg(ontsnap(m[1]), f);
  for (const m of s.matchAll(/\[\s*'([^']+)'(?:, 1)?\]/g)) voeg(ontsnap(m[1]), f);
  for (const m of s.matchAll(/\b(?:som|rij|klein)\(\d*,?\s*'([^']+)'/g)) voeg(ontsnap(m[1]), f);
  for (const blok of s.matchAll(/^const [A-Z][A-Z_]+ = \[\n([\s\S]*?)\n\];/gm)) for (const m of blok[1].matchAll(/'((?:[^'\\]|\\.)+)'/g)) voeg(ontsnap(m[1]), f);
  for (const blok of s.matchAll(/\[([^\]]*)\]\.map\(\(k\) => t\(k\)\)/g)) for (const m of blok[1].matchAll(/'([^']+)'/g)) voeg(m[1], f);
  for (const blok of s.matchAll(/^const KOP = \{([^}]*)\}/gm)) for (const m of blok[1].matchAll(/: '([^']+)'/g)) voeg(m[1], f);
  for (const m of s.matchAll(/<(\w+)[^>]*\sdata-t(?:\s[^>]*)?>([^<$]+)<\/\1>/g)) voeg(ontsnap(m[2].trim()), f);
}
voeg('Info', 'app/tabs/info.js');

// ontwerpen
for (const c of [...CATEGORIEEN, 'Overig']) voeg(c, 'ontwerpen/index.js');
for (const o of ontwerpen) voeg(o.naam, `ontwerp ${o.id}`);

/** @param {Record<string, any>} w @returns {Record<string, string>} */
const plat = (w) => Object.entries(w).reduce((u, [k, v]) => (k.startsWith('//') ? u : typeof v === 'object' ? { ...u, ...plat(v) } : { ...u, [k]: v }), {});
const plaatshouders = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');

let fout = 0;
for (const taal of ['en', 'sv']) {
  const { model = {}, ...rest } = JSON.parse(lees(`configurator/i18n/${taal}.json`));
  const boek = { ...plat(model), ...plat(rest) };
  const mist = [...sleutels].filter(([k]) => !boek[k]);
  const ph = Object.entries(boek).filter(([k, v]) => plaatshouders(k) !== plaatshouders(v));
  const ongebruikt = Object.keys(plat(rest)).filter((k) => !sleutels.has(k));
  console.log(`${taal}: ${sleutels.size - mist.length}/${sleutels.size} vaste teksten vertaald, ${Object.keys(model).length} modelteksten`);
  for (const [k, waar] of mist) console.log(`  ontbreekt (${waar}): ${JSON.stringify(k)}`);
  for (const [k, v] of ph) console.log(`  plaatshouders verschillen: ${JSON.stringify(k)} → ${JSON.stringify(v)}`);
  if (ongebruikt.length) console.log(`  ${ongebruikt.length} sleutel(s) niet in de vaste teksten (verouderd?): ${ongebruikt.slice(0, 8).map((k) => JSON.stringify(k)).join(', ')}${ongebruikt.length > 8 ? ' …' : ''}`);
  fout += mist.length + ph.length;
}
process.exit(fout ? 1 : 0);
