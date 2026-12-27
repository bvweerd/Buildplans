// Collects the texts from the model that reach the UI, the drawings or the manual and have no translation (yet): every
// design with its defaults and a few random settings, through the form, the tabs, makeDrawings and makeManual, with the
// language on nl or sv. Numbers are {0}, {1} in the keys.
//
//   node tools/translationgaps.mjs [nl|sv] [-n 3] [design …]    coverage per language (+ the most common gaps)
//   node tools/translationgaps.mjs sv --write                   missing keys → tools/out/translation-sv.json
//   node tools/translationgaps.mjs sv --shard 1/2                the first of two equal parts (CI)
//   node tools/translationgaps.mjs nl --divided -n 0           with only the texts the page loads for that design (texts.mjs)
//   node tools/translationgaps.mjs nl --strict                  exit code 1 when a text is missing (CI)
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { isMainThread, workerData } from 'node:worker_threads';
import { runPool, serve, takeShard } from './pool.mjs';
import { ROOT, designs, cat, search, runDesign, rng, random } from './lib.mjs';

const imp = (p) => import(pathToFileURL(path.join(ROOT, p)).href);
const { setLanguage, t, missing } = await imp('configurator/js/language.js');
const { makeDrawings } = await imp('configurator/js/output/drawing2d.js');
const { makeManual } = await imp('configurator/js/output/manual.js');
const tabs = await Promise.all(['info', 'saw', 'purchase', 'mounting', 'sales'].map((n) => imp(`configurator/js/app/tabs/${n}.js`)));

const { partsHtml } = await imp('configurator/js/app/partPanel.js');

const args = isMainThread ? process.argv.slice(2) : workerData.args, shard = takeShard(args);
const language = args.find((a) => a === 'nl' || a === 'sv') ?? 'nl';
const n = Number(args[args.indexOf('-n') + 1]) || (args.includes('-n') ? 0 : 3);
const only = args.filter((a, i) => !a.startsWith('-') && a !== language && args[i - 1] !== '-n');
const book = JSON.parse(fs.readFileSync(path.join(ROOT, `configurator/i18n/${language}.json`), 'utf8'));
setLanguage(language, book);
const divided = args.includes('--divided'), part = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, `configurator/i18n/${language}/${f}`), 'utf8'));
const { textsFile } = await imp('configurator/js/app/translate.js');
const { entryOf } = await imp('configurator/js/designs/load.js');

const OUTPUT = { currency: { currency: 'SEK', rate: 11 }, date: '2026-01-01', idPrefix: 'v' };
/** @type {Map<string, { n: number, where: Set<string> }>} */
const holes = new Map();
const t0 = Date.now();

/** The texts of one design at some of its settings (i % d === k); 0 = the defaults and the form. */
function look({ id, k, d }) {
  if (divided) setLanguage(language, { common: part('common.json'), own: part(textsFile(entryOf(id).file)) });
  const o = search(id), before = new Set(missing()), r = rng(20261210);
  if (k === 0) {
    t(o.description);
    for (const q of o.parameters) {
      t(q.label); t(q.group); t(q.hint);
      for (const at of q.type === 'finish' ? cat.finishes(o.outside) : q.options ?? []) t(at.label);
    }
  }
  for (const [i, p] of [{}, ...Array.from({ length: n }, () => random(o, r))].entries()) {
    if (i % d !== k) continue;
    const x = runDesign(o, p);
    if (!x.r) continue;
    const res = { ...x.r, cat };
    const ctx = { cat, design: o };
    tabs[0].infoHtml(res); tabs[0].verifyHtml(res); tabs[0].messagesHtml(res); tabs[0].rejected(res); tabs[0].statusOf(res);
    partsHtml(res, null);   // names of all parts, also hardware and covering: they can be picked
    tabs[1].sawHtml(res, ctx); tabs[2].purchaseHtml(res, ctx); tabs[3].mountingHtml(res, ctx);
    if (res.sales) tabs[4].salesHtml(res);
    try { makeDrawings(res, OUTPUT); makeManual(res, OUTPUT); } catch (e) { throw new Error(`${id} ${JSON.stringify(p)}: failed while drawing: ${e.message}`); }
  }
  return { id, texts: missing().filter((x) => !before.has(x)) };
}

if (!isMainThread) serve(look);
else {
const ids = only.length ? only : designs.map((o) => o.id), parts = Math.min(n + 1, 4);
for (const id of ids) search(id);   // a typing error stops here
for (const { id, texts } of await runPool(import.meta.url, ids.flatMap((id) => Array.from({ length: parts }, (_, k) => ({ id, k, d: parts }))), { args }, shard)) {
  for (const k of texts) { const g = holes.get(k); if (g) { g.n++; g.where.add(id); } else holes.set(k, { n: 1, where: new Set([id]) }); }
}
// a worker reports a text once: the number says in how many workers it was seen
const list = [...holes].sort((a, b) => b[1].n - a[1].n || a[0].localeCompare(b[0]));
const keys = Object.keys(book).length;
console.log(`
${language}: ${list.length} texts without translation (dictionary ${keys} sections) in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
if (args.includes('--write')) {
  fs.mkdirSync(path.join(ROOT, 'tools/out'), { recursive: true });
  const out = path.join(ROOT, `tools/out/translation-${language}.json`);
  fs.writeFileSync(out, JSON.stringify(Object.fromEntries(list.map(([k, v]) => [k, [...v.where][0]])), null, 1));
  console.log(`→ ${path.relative(ROOT, out)}`);
} else for (const [k, v] of list.slice(0, 25)) console.log(`  ${JSON.stringify(k)}  (${[...v.where][0]})`);
if (args.includes('--strict') && list.length) process.exit(1);
}
