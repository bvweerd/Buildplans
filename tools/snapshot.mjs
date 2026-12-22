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

const SCENARIOS = 7;        // standaard + 6 willekeurige instellingen per ontwerp
const SEED = 20261202;
const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'snapshot.json');

// ---------- normaliseren en hashen ----------

/**
 * Boekhoudvelden die niets aan het ontwerp veranderen: de samenstelling-id's op delen en bevestigingen (fase 2). Wat
 * ervan afhangt (deeltekeningen, bouwGroepen, handleiding) wordt wel gehasht.
 */
const NOT_HASHED = new Set(['assembly']);

/** Maakt een waarde vergelijkbaar: getallen afgerond op 1e-6, geen functies, geen catalogus, cycli afgekapt. */
export function normalise(v, pad = new WeakSet()) {
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) return String(v);
    const r = Math.round(v * 1e6) / 1e6;
    return Object.is(r, -0) ? 0 : r;
  }
  if (v === null || typeof v !== 'object') return typeof v === 'function' ? undefined : v;
  if (pad.has(v)) return '[cyclus]';
  pad.add(v);
  let out;
  if (Array.isArray(v)) out = v.map((x) => normalise(x, pad) ?? null);
  else {
    out = {};
    for (const k of Object.keys(v).sort()) {
      if (k === 'cat' || k === 'design' || NOT_HASHED.has(k)) continue;
      const x = normalise(v[k], pad);
      if (x !== undefined) out[k] = x;
    }
  }
  pad.delete(v);
  return out;
}

/**
 * Vaste uitvoeropties (fase 4.2): met een vaste valuta, datum en id-voorvoegsel zijn werktekeningen en handleiding
 * reproduceerbaar en wordt de SVG ongewijzigd gehasht (geen normalisatie van datum of id's meer nodig).
 */
export const OUTPUT = Object.freeze({ currency: Object.freeze({ currency: 'SEK', rate: 11 }), date: '2026-01-01', idPrefix: 'dc' });

const hash = (x) => crypto.createHash('sha1').update(typeof x === 'string' ? x : JSON.stringify(x)).digest('hex').slice(0, 8);

/** Secties per groep: een verschil zegt dan waar je moet kijken, zonder een hash per veld op te slaan. */
const GROUPS = {
  parts: ['model.parts', 'model.hardwareShapes', 'model.othersShapes', 'model.groups', 'limits', 'weight'],
  fastening: ['model.fastening', 'model.holes', 'model.hardwareItems', 'model.chains', 'model.doubled', 'model.hidden', 'model.fixMat'],
  glueLine: ['model.glueLine', 'model.glueSeams', 'model.glueLineLines'],
  assemblies: ['model.assemblies', 'model.buildGroups', 'model.steps'],
  annotations: ['model.sizes', 'model.texts', 'model.info'],
  messages: ['model.messages', 'model.adjustments', 'model.aborted', 'verify'],
  strength: ['model.strength', 'model.tilt'],
  lists: ['params', 'partsList', 'cutPlan', 'fastening', 'finish', 'costs', 'model.other', 'model.extraTime'],
  sales: ['sales'],
  drawings: ['drawings'],
  manual: ['manual'],
};
/** Velden die alleen van naam veranderden (fase 2): onder de oude naam gehasht, zodat de snapshot gelijk blijft. */
const OLD_ONES_NAME = { tiltCases: 'tilt' };
const groupFrom = (k) => Object.keys(GROUPS).find((g) => GROUPS[g].includes(k)) ?? 'other';

/**
 * Per ontwerp: per groep één hash over alle gevallen, en per geval één hash over alle secties.
 * Samen laten ze zien wélk deel en bij wélke instelling er iets veranderde.
 */
function summary(scenarios) {
  const perGroup = {}, perScenario = [];
  for (const g of scenarios) {
    const groups = {};
    for (const [k, v] of Object.entries(g.sections)) (groups[groupFrom(k)] ??= {})[k] = v;
    for (const [name, content] of Object.entries(groups)) (perGroup[name] ??= []).push(content);
    perScenario.push(hash(g.sections));
  }
  const groups = Object.fromEntries(Object.keys(perGroup).sort().map((n) => [n, hash(perGroup[n])]));
  return { groups, scenarios: perScenario.join(' ') };
}

/** Diep bevriezen (de catalogus niet): na de analyse is het model alleen nog om te lezen. */
function freezeAll(v, seen = new WeakSet()) {
  if (v === null || typeof v !== 'object' || seen.has(v) || v.constructor?.name === 'Catalogus') return;
  seen.add(v);
  for (const k of Object.keys(v)) freezeAll(v[k], seen);
  Object.freeze(v);
}

/** Alle secties van één doorrekening, genormaliseerd. */
function sections(x, drawAll) {
  if (x.exception) return { exception: String(x.exception.message) };
  const { r } = x, s = {};
  for (const k of Object.keys(r.model).sort()) {
    if (k === 'cat' || k.startsWith('_')) continue;
    const v = normalise(r.model[k]);
    if (v !== undefined) s[`model.${OLD_ONES_NAME[k] ?? k}`] = v;
  }
  for (const k of ['params', 'partsList', 'cutPlan', 'fastening', 'finish', 'costs', 'limits', 'weight', 'verify', 'sales']) {
    if (r[k] !== undefined) s[k] = normalise(r[k]);
  }
  if (drawAll) {
    freezeAll(r.model);                           // de uitvoer leest het model alleen (docs/architectuur.md): een schrijfpoging werpt
    s.drawings = drawAll.makeDrawings(r, OUTPUT);
    s.manual = drawAll.makeManual(r, OUTPUT);
  }
  return s;
}

// ---------- hoofdproces ----------

if (isMainThread) {
  const args = process.argv.slice(2);
  const update = args.includes('--update');
  const iShow = args.indexOf('--show');
  const ids0 = args.filter((a, i) => !a.startsWith('--') && (iShow < 0 || i < iShow || i > iShow + 2));
  const { designs } = await import('./lib.mjs');
  const unknown = [...ids0, ...(iShow >= 0 ? [args[iShow + 1]] : [])].filter((id) => !designs.some((o) => o.id === id));
  if (unknown.length) { console.error(`Unknown design: ${unknown.join(', ')}`); process.exit(2); }

  if (iShow >= 0) {
    const [id, nr] = [args[iShow + 1], Number(args[iShow + 2] ?? 0)];
    const [out] = await rotateScenarios([id], nr);
    process.stdout.write(JSON.stringify(out.scenarios[0].sections, null, 1) + '\n');
    process.exit(0);
  }

  const ids = ids0.length ? ids0 : designs.map((o) => o.id);
  const t0 = Date.now();
  const cores = Math.max(1, Math.min(os.cpus().length, ids.length));
  const chunks = Array.from({ length: cores }, (_, i) => ids.filter((_, j) => j % cores === i));
  const res = (await Promise.all(chunks.map((b) => new Promise((ok, ridge) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: { ids: b } });
    w.on('message', ok); w.on('error', ridge);
  })))).flat();
  const fresh = Object.fromEntries(res.map((r) => [r.id, r.hashes]));
  const old = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')).designs : {};
  const time = `${((Date.now() - t0) / 1000).toFixed(1)} s`;

  if (update) {
    const all = { ...old, ...fresh };
    for (const id of Object.keys(all)) if (!designs.some((o) => o.id === id)) delete all[id];
    write(all);
    console.log(`Snapshot recorded: ${ids.length} design(s) × ${SCENARIOS} cases in ${time} → tools/snapshot.json`);
    process.exit(0);
  }

  let diff = 0;
  for (const id of ids) {
    const a = old[id], b = fresh[id];
    if (!a) { diff++; console.log(`✗ ${id}: new design, not in the snapshot yet`); continue; }
    const groups = [...new Set([...Object.keys(a.groups), ...Object.keys(b.groups)])].filter((k) => a.groups[k] !== b.groups[k]);
    const ga = a.scenarios.split(' '), gb = b.scenarios.split(' ');
    const scenarios = gb.map((h, i) => (h !== ga[i] ? (i === 0 ? 'defaultValue' : `case ${i}`) : null)).filter(Boolean);
    if (groups.length || scenarios.length) { diff++; console.log(`✗ ${id}: ${groups.join(', ') || '?'} – at ${scenarios.join(', ')}`); }
  }
  if (!ids0.length) for (const id of Object.keys(old)) if (!fresh[id]) { diff++; console.log(`✗ ${id}: is in the snapshot but no longer exists`); }
  console.log(`
${ids.length} design(s) × ${SCENARIOS} cases in ${time}: ${diff ? `${diff} met verschillen (details: node tools/snapshot.mjs --show <id> <geval>)` : 'equal to the snapshot'}.`);
  process.exit(diff ? 1 : 0);
} else {
  const out = await rotateScenarios(workerData.ids);
  parentPort.postMessage(out.map((u) => ({ id: u.id, hashes: summary(u.scenarios) })));
}

/** Rekent de gevallen van de gegeven ontwerpen door (alleen geval `alleen` als dat is opgegeven). */
async function rotateScenarios(ids, only) {
  const { search, runDesign, rng, random, ROOT } = await import('./lib.mjs');
  const imp = (p) => import(pathToFileURL(path.join(ROOT, p)).href);
  const drawAll = { ...(await imp('configurator/js/output/drawing2d.js')), ...(await imp('configurator/js/output/manual.js')) };
  const ce = console.error;
  return ids.map((id) => {
    const o = search(id), r = rng(SEED + [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7));
    const settings = [{}];
    for (let g = 1; g < SCENARIOS; g++) settings.push(random(o, r));
    const scenarios = [];
    for (let g = 0; g < SCENARIOS; g++) {
      if (only !== undefined && g !== only) continue;
      const x = runDesign(o, settings[g]);
      // werktekeningen en handleiding alleen bij de standaardinstelling (de rest is te traag en voegt weinig toe)
      console.error = () => {};
      let s;
      try { s = sections(x, g === 0 ? drawAll : null); } catch (e) { s = { exception: `while drawing: ${e.message}` }; } finally { console.error = ce; }
      scenarios.push({ setting: settings[g], sections: s });
    }
    return { id, scenarios };
  });
}

/** Eén regel per ontwerp, zodat een verschil in git direct laat zien welk ontwerp veranderde. */
function write(all) {
  const ids = Object.keys(all).sort();
  const lines = ids.map((id, i) => `  ${JSON.stringify(id)}: ${JSON.stringify(all[id])}${i < ids.length - 1 ? ',' : ''}`);
  fs.writeFileSync(FILE, `{\n "scenarios": ${SCENARIOS},\n "seed": ${SEED},\n "designs": {\n${lines.join('\n')}\n }\n}\n`);
}
