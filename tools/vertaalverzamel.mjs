// Teksten uit het model verzamelen die in de UI, de werktekeningen of de handleiding komen en (nog) geen vertaling
// hebben: elk ontwerp met de standaardinstelling en een paar willekeurige instellingen, door het formulier, de
// tabbladen, maakTekeningen en maakHandleiding, met de taal op en of sv. Getallen staan als {0}, {1} in de sleutels.
//
//   node tools/vertaalverzamel.mjs [en|sv] [-n 3] [ontwerp …]    dekking per taal (+ de meest voorkomende gaten)
//   node tools/vertaalverzamel.mjs sv --schrijf                  ontbrekende sleutels → tools/out/vertaling-sv.json
//   node tools/vertaalverzamel.mjs en --streng                   exitcode 1 als er een tekst ontbreekt (CI)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { ROOT, ontwerpen, cat, draai, rng, willekeurig } from './lib.mjs';

const imp = (p) => import(pathToFileURL(path.join(ROOT, p)).href);
const { zetTaal, t, ontbrekend } = await imp('configurator/js/taal.js');
const { maakTekeningen } = await imp('configurator/js/uitvoer/tekening2d.js');
const { maakHandleiding } = await imp('configurator/js/uitvoer/handleiding.js');
const tabs = await Promise.all(['info', 'zaag', 'inkoop', 'montage', 'verkoop'].map((n) => imp(`configurator/js/app/tabs/${n}.js`)));

const args = isMainThread ? process.argv.slice(2) : workerData.args;
const taal = args.find((a) => a === 'en' || a === 'sv') ?? 'en';
const n = Number(args[args.indexOf('-n') + 1]) || (args.includes('-n') ? 0 : 3);
const alleen = args.filter((a, i) => !a.startsWith('-') && a !== taal && args[i - 1] !== '-n');
const boek = JSON.parse(fs.readFileSync(path.join(ROOT, `configurator/i18n/${taal}.json`), 'utf8'));
zetTaal(taal, boek);

const UITVOER = { valuta: { valuta: 'SEK', koers: 11 }, datum: '2026-01-01', idPrefix: 'v' };
/** @type {Map<string, { n: number, waar: Set<string> }>} */
const gaten = new Map();
let gezien = new Set();
const t0 = Date.now();

// verdeeld over de processorkernen: elke worker een deel van de ontwerpen
const ids = ontwerpen.map((o) => o.id).filter((id) => !alleen.length || alleen.includes(id));
const kernen = Math.max(1, Math.min(os.cpus().length, 8, ids.length));
const perWorker = isMainThread ? await Promise.all(Array.from({ length: kernen }, (_, i) => new Promise((ok, nok) => {
  const w = new Worker(fileURLToPath(import.meta.url), { workerData: { args, ids: ids.filter((_, j) => j % kernen === i) } });
  w.on('message', ok); w.on('error', nok);
}))) : [];
for (const [k, v] of perWorker.flat()) { const g = gaten.get(k); if (g) g.n += v.n; else gaten.set(k, v); }
let fouten = 0;
for (const o of isMainThread ? [] : ontwerpen.filter((x) => workerData.ids.includes(x.id))) {
  // formulier
  t(o.beschrijving);
  for (const q of o.parameters) {
    t(q.label); t(q.groep); t(q.hint);
    for (const op of q.type === 'afwerking' ? cat.afwerkingen(o.buiten) : q.opties ?? []) t(op.label);
  }
  const r = rng(20261210);
  for (const p of [{}, ...Array.from({ length: n }, () => willekeurig(o, r))]) {
    const x = draai(o, p);
    if (!x.r) continue;
    const res = { ...x.r, cat };
    const ctx = { cat, ontwerp: o };
    tabs[0].infoHtml(res); tabs[0].controleHtml(res); tabs[0].meldingenHtml(res); tabs[0].afgekeurd(res);
    tabs[1].zaagHtml(res, ctx); tabs[2].inkoopHtml(res, ctx); tabs[3].montageHtml(res, ctx);
    if (res.verkoop) tabs[4].verkoopHtml(res);
    try { maakTekeningen(res, UITVOER); maakHandleiding(res, UITVOER); } catch (e) { fouten++; console.error(`${o.id}: ${e.message}`); }
  }
  for (const k of ontbrekend()) {
    if (gezien.has(k)) { gaten.get(k).n++; continue; }
    gaten.set(k, { n: 1, waar: new Set([o.id]) });
  }
  gezien = new Set(ontbrekend());
}
if (!isMainThread) {
  if (fouten) throw new Error(`${fouten} keer mislukt bij het tekenen (zie hierboven)`);
  parentPort.postMessage([...gaten]);
  parentPort.close();
} else {
// ontbrekend() is cumulatief: tel per ontwerp opnieuw zou dubbel tellen; we houden alleen de eerste plek bij
const lijst = [...gaten].sort((a, b) => b[1].n - a[1].n || a[0].localeCompare(b[0]));
const sleutels = Object.keys(boek).length;
console.log(`\n${taal}: ${lijst.length} teksten zonder vertaling (woordenboek ${sleutels} secties) in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
if (args.includes('--schrijf')) {
  fs.mkdirSync(path.join(ROOT, 'tools/out'), { recursive: true });
  const uit = path.join(ROOT, `tools/out/vertaling-${taal}.json`);
  fs.writeFileSync(uit, JSON.stringify(Object.fromEntries(lijst.map(([k, v]) => [k, [...v.waar][0]])), null, 1));
  console.log(`→ ${path.relative(ROOT, uit)}`);
} else for (const [k, v] of lijst.slice(0, 25)) console.log(`  ${JSON.stringify(k)}  (${[...v.waar][0]})`);
if (args.includes('--streng') && lijst.length) process.exit(1);
}
