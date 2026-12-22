// Lagencheck: importeert elke module alleen uit dezelfde of een lagere laag, en zijn er geen cycli? Gebruiken
// bouwstenen en ontwerpen de Bouwer-API (b.kantel, b.afbreken, b.lijmen, b.artikel) in plaats van velden te zetten?
// En blijft elke functie onder MAX_REGELS (monolieten opbreken in deelfuncties per bouwdeel)?
// Zie docs/architectuur.md (lagen met één richting).
//
//   node tools/lagen.mjs        exitcode 1 bij een import tegen de richting in of een cyclus
//
// Een nieuw bestand komt automatisch in de laag van zijn map; een los bestand in configurator/js/ moet hieronder
// in LAGEN staan, anders meldt de check het.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './lib.mjs';

const JS = path.join(ROOT, 'configurator', 'js');

/** Laag per map of bestand (relatief aan configurator/js). Lager getal = dieper. */
const LAYERS = [
  // eerst de losse bestanden in kern/, dan de rest van de map (de eerste treffer telt)
  ['core/catalogue.js', 1, 'catalogue'],
  ['currency.js', 1, 'catalogue'],
  ['language.js', 1, 'catalogue'],
  ['core/model.js', 2, 'model'],
  ['core/hardwareShape.js', 2, 'model'],
  ['core/', 0, 'core'],
  ['blocks/', 3, 'blocks'],
  ['designs/', 4, 'designs'],
  ['analysis/', 5, 'analysis'],
  ['calculate.js', 6, 'pipeline'],
  ['output/', 7, 'output'],
  ['app.js', 8, 'app'],
  ['app/', 8, 'app'],
];
const layerFrom = (rel) => LAYERS.find(([p]) => (p.endsWith('/') ? rel.startsWith(p) : rel === p));

const files = [];
(function loop(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) loop(p);
    else if (e.name.endsWith('.js')) files.push(p);
  }
})(JS);

/** Oude ad-hoc vormen die via de Bouwer-API moeten (fase 2): patroon → vervanging. */
const OUTDATED = [
  [/\.tilt\s*\?\?=|\.tilt\.push\(/, 'b.tilt({...})'],
  [/\.aborted\s*=(?!=)/, 'b.abort()'],
  [/\.glueLine\s*(\+=|=(?!=)|\+\+)/, 'b.glue(n)'],
  [/\bb\.(other|parts|fastening)\.(push|splice)\(/, 'b.article / b.part / b.screw / b.removeItem'],
];

/** Functies op het hoogste niveau (en methodes/pijlfuncties van een ontwerpobject) mogen hooguit MAX_REGELS lang zijn. */
const MAX_LINES = 150;
const START = [
  [/^(?:export )?(?:async )?function\*? ?(\w+)/, /^\}/],
  [/^(?:export )?const (\w+) = (?:\([^)]*\)|\w+) => \{$/, /^\};?$/],
  [/^  (?:async )?(\w+)\([^)]*\) \{$/, /^  \},?$/],
  [/^  (\w+): (?:\([^)]*\)|\w+) => \{$/, /^  \},?$/],
];
/** Lengte van de functies in een bestand (op inspringing: de code gebruikt overal 2 spaties). */
function funcLengths(source) {
  const out = []; let open = null;
  source.split('\n').forEach((l, i) => {
    if (!open) { for (const [re, end] of START) { const m = l.match(re); if (m && (l.match(/\{/g) ?? []).length > (l.match(/\}/g) ?? []).length) { open = { name: m[1], i, end }; break; } } return; }
    if (open.end.test(l)) { out.push({ name: open.name, line: open.i + 1, n: i - open.i + 1 }); open = null; }
  });
  return out;
}

const rel = (p) => path.relative(JS, p).split(path.sep).join('/');
const errors = [], dig = new Map();
for (const f of files) {
  const r = rel(f), from = layerFrom(r);
  if (!from) { errors.push(`${r}: is in no layer (add it to LAYERS in tools/layers.mjs)`); continue; }
  const source = fs.readFileSync(f, 'utf8');
  const targets = [...source.matchAll(/^\s*(?:import|export)\s[^'"]*?from\s*['"](\.{1,2}\/[^'"]+)['"]/gm), ...source.matchAll(/^\s*import\s*['"](\.{1,2}\/[^'"]+)['"]/gm)].map((m) => m[1]);
  dig.set(r, []);
  if (from[1] === 3 || from[1] === 4) source.split('\n').forEach((line, i) => {
    for (const [re, fresh] of OUTDATED) if (re.test(line)) errors.push(`${r}:${i + 1}: use ${fresh} instead of setting a field`);
  });
  for (const fn of funcLengths(source)) {
    if (fn.n > MAX_LINES) errors.push(`${r}:${fn.line}: function ${fn.name} is ${fn.n} lines (max. ${MAX_LINES}): split it into functions per building part`);
  }
  for (const d of targets) {
    const target = rel(path.resolve(path.dirname(f), d));
    dig.get(r).push(target);
    const toward = layerFrom(target);
    if (!toward) continue;   // gemeld bij het doelbestand zelf
    if (toward[1] > from[1]) errors.push(`${r} (${from[2]}) imports ${target} (${toward[2]}): against the direction of the layers`);
  }
}

// cycli (diepte-eerst)
const colour = new Map(), stack = [];
function visit(n) {
  colour.set(n, 1); stack.push(n);
  for (const m of dig.get(n) ?? []) {
    if (colour.get(m) === 1) errors.push(`cyclus: ${[...stack.slice(stack.indexOf(m)), m].join(' → ')}`);
    else if (!colour.get(m)) visit(m);
  }
  stack.pop(); colour.set(n, 2);
}
for (const n of dig.keys()) if (!colour.get(n)) visit(n);

for (const f of errors) console.log(`✗ ${f}`);
console.log(`${files.length} modules: ${errors.length ? `${errors.length} error (and)` : 'layers and import direction in order, no cycles'}.`);
process.exit(errors.length ? 1 : 0);
