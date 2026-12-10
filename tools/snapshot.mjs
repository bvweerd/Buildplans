// Snapshot van alle ontwerpen: bewijst dat een refactor niets verandert.
//
// Per ontwerp worden de standaardinstelling en een vaste reeks willekeurige instellingen doorgerekend. Het hele
// resultaat (model, stuklijst, zaagplan, kosten, controle; bij de standaardinstelling ook de werktekeningen en de
// handleiding, met vaste uitvoeropties UITVOER) wordt genormaliseerd en gehasht, per groep (delen, bevestiging, lijsten, …) en per geval, en
// vergeleken met tools/snapshot.json. Het verschil zelf zie je met --toon, hier en op main.
//
//   node tools/snapshot.mjs                 vergelijken met tools/snapshot.json (exitcode 1 bij verschil)
//   node tools/snapshot.mjs kast dressoir   alleen deze ontwerpen vergelijken
//   node tools/snapshot.mjs --bijwerken     snapshot opnieuw vastleggen (na een bewuste gedragsverandering)
//   node tools/snapshot.mjs --toon kast 2   genormaliseerde JSON van één geval (0 = standaard) naar stdout
//
// Een ombouwcommit hoort de snapshot ongewijzigd te laten. Verandert hij bewust, leg hem dan opnieuw vast in een
// eigen commit en zet de lijst van veranderde ontwerpen in het commitbericht.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath, pathToFileURL } from 'node:url';

const GEVALLEN = 7;        // standaard + 6 willekeurige instellingen per ontwerp
const SEED = 20261202;
const BESTAND = path.join(path.dirname(fileURLToPath(import.meta.url)), 'snapshot.json');

// ---------- normaliseren en hashen ----------

/**
 * Boekhoudvelden die niets aan het ontwerp veranderen: de samenstelling-id's op delen en bevestigingen (fase 2). Wat
 * ervan afhangt (deeltekeningen, bouwGroepen, handleiding) wordt wel gehasht.
 */
const NIET_GEHASHT = new Set(['samenstelling']);

/** Maakt een waarde vergelijkbaar: getallen afgerond op 1e-6, geen functies, geen catalogus, cycli afgekapt. */
export function normaliseer(v, pad = new WeakSet()) {
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) return String(v);
    const r = Math.round(v * 1e6) / 1e6;
    return Object.is(r, -0) ? 0 : r;
  }
  if (v === null || typeof v !== 'object') return typeof v === 'function' ? undefined : v;
  if (pad.has(v)) return '[cyclus]';
  pad.add(v);
  let uit;
  if (Array.isArray(v)) uit = v.map((x) => normaliseer(x, pad) ?? null);
  else {
    uit = {};
    for (const k of Object.keys(v).sort()) {
      if (k === 'cat' || k === 'ontwerp' || NIET_GEHASHT.has(k)) continue;
      const x = normaliseer(v[k], pad);
      if (x !== undefined) uit[k] = x;
    }
  }
  pad.delete(v);
  return uit;
}

/**
 * Vaste uitvoeropties (fase 4.2): met een vaste valuta, datum en id-voorvoegsel zijn werktekeningen en handleiding
 * reproduceerbaar en wordt de SVG ongewijzigd gehasht (geen normalisatie van datum of id's meer nodig).
 */
export const UITVOER = Object.freeze({ valuta: Object.freeze({ valuta: 'SEK', koers: 11 }), datum: '2026-01-01', idPrefix: 'dc' });

const hash = (x) => crypto.createHash('sha1').update(typeof x === 'string' ? x : JSON.stringify(x)).digest('hex').slice(0, 8);

/** Secties per groep: een verschil zegt dan waar je moet kijken, zonder een hash per veld op te slaan. */
const GROEPEN = {
  delen: ['model.delen', 'model.beslagVormen', 'model.overigeVormen', 'model.groepen', 'grenzen', 'gewicht'],
  bevestiging: ['model.bevestiging', 'model.gaten', 'model.beslagen', 'model.kettingen', 'model.verdubbeld', 'model.verborgen', 'model.bevMat'],
  lijm: ['model.lijm', 'model.lijmnaden', 'model.lijmLijnen'],
  samenstellingen: ['model.samenstellingen', 'model.bouwGroepen', 'model.stappen'],
  annotaties: ['model.maten', 'model.teksten', 'model.info'],
  meldingen: ['model.meldingen', 'model.aanpassingen', 'model.afgebroken', 'controle'],
  sterkte: ['model.sterkte', 'model.kantel'],
  lijsten: ['params', 'stuklijst', 'zaagplan', 'bevestiging', 'afwerking', 'kosten', 'model.overig', 'model.extraTijd'],
  verkoop: ['verkoop'],
  tekeningen: ['tekeningen'],
  handleiding: ['handleiding'],
};
/** Velden die alleen van naam veranderden (fase 2): onder de oude naam gehasht, zodat de snapshot gelijk blijft. */
const OUDE_NAAM = { kantelgevallen: 'kantel' };
const groepVan = (k) => Object.keys(GROEPEN).find((g) => GROEPEN[g].includes(k)) ?? 'overig';

/**
 * Per ontwerp: per groep één hash over alle gevallen, en per geval één hash over alle secties.
 * Samen laten ze zien wélk deel en bij wélke instelling er iets veranderde.
 */
function samenvatting(gevallen) {
  const perGroep = {}, perGeval = [];
  for (const g of gevallen) {
    const groepen = {};
    for (const [k, v] of Object.entries(g.secties)) (groepen[groepVan(k)] ??= {})[k] = v;
    for (const [naam, inhoud] of Object.entries(groepen)) (perGroep[naam] ??= []).push(inhoud);
    perGeval.push(hash(g.secties));
  }
  const groepen = Object.fromEntries(Object.keys(perGroep).sort().map((n) => [n, hash(perGroep[n])]));
  return { groepen, gevallen: perGeval.join(' ') };
}

/** Diep bevriezen (de catalogus niet): na de analyse is het model alleen nog om te lezen. */
function bevries(v, gezien = new WeakSet()) {
  if (v === null || typeof v !== 'object' || gezien.has(v) || v.constructor?.name === 'Catalogus') return;
  gezien.add(v);
  for (const k of Object.keys(v)) bevries(v[k], gezien);
  Object.freeze(v);
}

/** Alle secties van één doorrekening, genormaliseerd. */
function secties(x, tekenen) {
  if (x.exceptie) return { exceptie: String(x.exceptie.message) };
  const { r } = x, s = {};
  for (const k of Object.keys(r.model).sort()) {
    if (k === 'cat' || k.startsWith('_')) continue;
    const v = normaliseer(r.model[k]);
    if (v !== undefined) s[`model.${OUDE_NAAM[k] ?? k}`] = v;
  }
  for (const k of ['params', 'stuklijst', 'zaagplan', 'bevestiging', 'afwerking', 'kosten', 'grenzen', 'gewicht', 'controle', 'verkoop']) {
    if (r[k] !== undefined) s[k] = normaliseer(r[k]);
  }
  if (tekenen) {
    bevries(r.model);                           // de uitvoer leest het model alleen (docs/architectuur.md): een schrijfpoging werpt
    s.tekeningen = tekenen.maakTekeningen(r, UITVOER);
    s.handleiding = tekenen.maakHandleiding(r, UITVOER);
  }
  return s;
}

// ---------- hoofdproces ----------

if (isMainThread) {
  const args = process.argv.slice(2);
  const bijwerken = args.includes('--bijwerken');
  const iToon = args.indexOf('--toon');
  const ids0 = args.filter((a, i) => !a.startsWith('--') && (iToon < 0 || i < iToon || i > iToon + 2));
  const { ontwerpen } = await import('./lib.mjs');
  const onbekend = [...ids0, ...(iToon >= 0 ? [args[iToon + 1]] : [])].filter((id) => !ontwerpen.some((o) => o.id === id));
  if (onbekend.length) { console.error(`Onbekend ontwerp: ${onbekend.join(', ')}`); process.exit(2); }

  if (iToon >= 0) {
    const [id, nr] = [args[iToon + 1], Number(args[iToon + 2] ?? 0)];
    const [uit] = await draaiGevallen([id], nr);
    process.stdout.write(JSON.stringify(uit.gevallen[0].secties, null, 1) + '\n');
    process.exit(0);
  }

  const ids = ids0.length ? ids0 : ontwerpen.map((o) => o.id);
  const t0 = Date.now();
  const kernen = Math.max(1, Math.min(os.cpus().length, ids.length));
  const brokken = Array.from({ length: kernen }, (_, i) => ids.filter((_, j) => j % kernen === i));
  const res = (await Promise.all(brokken.map((b) => new Promise((ok, nok) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: { ids: b } });
    w.on('message', ok); w.on('error', nok);
  })))).flat();
  const nieuw = Object.fromEntries(res.map((r) => [r.id, r.hashes]));
  const oud = fs.existsSync(BESTAND) ? JSON.parse(fs.readFileSync(BESTAND, 'utf8')).ontwerpen : {};
  const tijd = `${((Date.now() - t0) / 1000).toFixed(1)} s`;

  if (bijwerken) {
    const alles = { ...oud, ...nieuw };
    for (const id of Object.keys(alles)) if (!ontwerpen.some((o) => o.id === id)) delete alles[id];
    schrijf(alles);
    console.log(`Snapshot vastgelegd: ${ids.length} ontwerp(en) × ${GEVALLEN} gevallen in ${tijd} → tools/snapshot.json`);
    process.exit(0);
  }

  let verschil = 0;
  for (const id of ids) {
    const a = oud[id], b = nieuw[id];
    if (!a) { verschil++; console.log(`✗ ${id}: nieuw ontwerp, nog niet in de snapshot`); continue; }
    const groepen = [...new Set([...Object.keys(a.groepen), ...Object.keys(b.groepen)])].filter((k) => a.groepen[k] !== b.groepen[k]);
    const ga = a.gevallen.split(' '), gb = b.gevallen.split(' ');
    const gevallen = gb.map((h, i) => (h !== ga[i] ? (i === 0 ? 'standaard' : `geval ${i}`) : null)).filter(Boolean);
    if (groepen.length || gevallen.length) { verschil++; console.log(`✗ ${id}: ${groepen.join(', ') || '?'} – bij ${gevallen.join(', ')}`); }
  }
  if (!ids0.length) for (const id of Object.keys(oud)) if (!nieuw[id]) { verschil++; console.log(`✗ ${id}: staat in de snapshot maar bestaat niet meer`); }
  console.log(`\n${ids.length} ontwerp(en) × ${GEVALLEN} gevallen in ${tijd}: ${verschil ? `${verschil} met verschillen (details: node tools/snapshot.mjs --toon <id> <geval>)` : 'gelijk aan de snapshot'}.`);
  process.exit(verschil ? 1 : 0);
} else {
  const uit = await draaiGevallen(workerData.ids);
  parentPort.postMessage(uit.map((u) => ({ id: u.id, hashes: samenvatting(u.gevallen) })));
}

/** Rekent de gevallen van de gegeven ontwerpen door (alleen geval `alleen` als dat is opgegeven). */
async function draaiGevallen(ids, alleen) {
  const { zoek, draai, rng, willekeurig, ROOT } = await import('./lib.mjs');
  const imp = (p) => import(pathToFileURL(path.join(ROOT, p)).href);
  const tekenen = { ...(await imp('configurator/js/uitvoer/tekening2d.js')), ...(await imp('configurator/js/uitvoer/handleiding.js')) };
  const ce = console.error;
  return ids.map((id) => {
    const o = zoek(id), r = rng(SEED + [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7));
    const instellingen = [{}];
    for (let g = 1; g < GEVALLEN; g++) instellingen.push(willekeurig(o, r));
    const gevallen = [];
    for (let g = 0; g < GEVALLEN; g++) {
      if (alleen !== undefined && g !== alleen) continue;
      const x = draai(o, instellingen[g]);
      // werktekeningen en handleiding alleen bij de standaardinstelling (de rest is te traag en voegt weinig toe)
      console.error = () => {};
      let s;
      try { s = secties(x, g === 0 ? tekenen : null); } catch (e) { s = { exceptie: `bij tekenen: ${e.message}` }; } finally { console.error = ce; }
      gevallen.push({ instelling: instellingen[g], secties: s });
    }
    return { id, gevallen };
  });
}

/** Eén regel per ontwerp, zodat een verschil in git direct laat zien welk ontwerp veranderde. */
function schrijf(alles) {
  const ids = Object.keys(alles).sort();
  const regels = ids.map((id, i) => `  ${JSON.stringify(id)}: ${JSON.stringify(alles[id])}${i < ids.length - 1 ? ',' : ''}`);
  fs.writeFileSync(BESTAND, `{\n "gevallen": ${GEVALLEN},\n "seed": ${SEED},\n "ontwerpen": {\n${regels.join('\n')}\n }\n}\n`);
}
