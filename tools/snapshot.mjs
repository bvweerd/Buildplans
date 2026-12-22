// Snapshot of all designs: proves that a refactor changes nothing.
// Per design the defaults and a fixed series of random settings are calculated. The whole result (model, parts list,
// cutting plan, costs, checks; at the defaults also drawings and manual with fixed output options) is normalised, hashed
// per group and per case, and compared with tools/snapshot.json.
//   node tools/snapshot.mjs                     compare (exit code 1 when something differs)
//   node tools/snapshot.mjs bookcase sideboard  only these designs
//   node tools/snapshot.mjs --update            record again (after a deliberate change)
//   node tools/snapshot.mjs --show bookcase 2   normalised JSON of one case (0 = defaults) to stdout
// A refactor leaves the snapshot unchanged. After a deliberate change: record it in its own commit and name the changed
// designs in the message.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SCENARIOS = 7;        // defaults + 6 random settings per design
const SEED = 20261202;
const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'snapshot.json');

// ---------- normalise and hash ----------

/**
 * Bookkeeping that does not change the design: the assembly ids on parts and fastenings. What depends on them (part drawings,
 * building groups, manual) is hashed.
 */
const NOT_HASHED = new Set(['assembly']);

/** Makes a value comparable: numbers rounded to 1e-6, no functions, no catalogue, cycles cut off. */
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

/** Fixed currency, date and id prefix, so drawings and manual are reproducible. */
export const OUTPUT = Object.freeze({ currency: Object.freeze({ currency: 'SEK', rate: 11 }), date: '2026-01-01', idPrefix: 'dc' });

const hash = (x) => crypto.createHash('sha1').update(typeof x === 'string' ? x : JSON.stringify(x)).digest('hex').slice(0, 8);

/** Sections per group: a difference then says where to look, without storing a hash per field. */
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
/** Sections that are hashed under another name. */
const OLD_ONES_NAME = { tiltCases: 'tilt' };
const groupFrom = (k) => Object.keys(GROUPS).find((g) => GROUPS[g].includes(k)) ?? 'other';

/**
 * Per design: one hash per group over all cases, and one hash per case over all sections. Together they show which part
 * changed and at which setting.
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

/** Freezes deeply (not the catalogue): after the analysis the model is only read. */
function freezeAll(v, seen = new WeakSet()) {
  if (v === null || typeof v !== 'object' || seen.has(v) || v.constructor?.name === 'Catalogue') return;
  seen.add(v);
  for (const k of Object.keys(v)) freezeAll(v[k], seen);
  Object.freeze(v);
}

/** All sections of one calculation, normalised. */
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
    freezeAll(r.model);                           // the output only reads the model (docs/architecture.md): an attempt to write throws
    s.drawings = drawAll.makeDrawings(r, OUTPUT);
    s.manual = drawAll.makeManual(r, OUTPUT);
  }
  return s;
}

// ---------- main process ----------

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
    const scenarios = gb.map((h, i) => (h !== ga[i] ? (i === 0 ? 'defaults' : `case ${i}`) : null)).filter(Boolean);
    if (groups.length || scenarios.length) { diff++; console.log(`✗ ${id}: ${groups.join(', ') || '?'} – at ${scenarios.join(', ')}`); }
  }
  if (!ids0.length) for (const id of Object.keys(old)) if (!fresh[id]) { diff++; console.log(`✗ ${id}: is in the snapshot but no longer exists`); }
  console.log(`
${ids.length} design(s) × ${SCENARIOS} cases in ${time}: ${diff ? `${diff} with differences (details: node tools/snapshot.mjs --show <design> <case>)` : 'equal to the snapshot'}.`);
  process.exit(diff ? 1 : 0);
} else {
  const out = await rotateScenarios(workerData.ids);
  parentPort.postMessage(out.map((u) => ({ id: u.id, hashes: summary(u.scenarios) })));
}

/** Calculates the cases of the given designs (only one case when it is given). */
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
      // drawings and manual only at the defaults (the rest is too slow and adds little)
      console.error = () => {};
      let s;
      try { s = sections(x, g === 0 ? drawAll : null); } catch (e) { s = { exception: `while drawing: ${e.message}` }; } finally { console.error = ce; }
      scenarios.push({ setting: settings[g], sections: s });
    }
    return { id, scenarios };
  });
}

/** One line per design, so a difference in git shows at once which design changed. */
function write(all) {
  const ids = Object.keys(all).sort();
  const lines = ids.map((id, i) => `  ${JSON.stringify(id)}: ${JSON.stringify(all[id])}${i < ids.length - 1 ? ',' : ''}`);
  fs.writeFileSync(FILE, `{\n "scenarios": ${SCENARIOS},\n "seed": ${SEED},\n "designs": {\n${lines.join('\n')}\n }\n}\n`);
}
