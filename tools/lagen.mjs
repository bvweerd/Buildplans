// Lagencheck: importeert elke module alleen uit dezelfde of een lagere laag, en zijn er geen cycli? Gebruiken
// bouwstenen en ontwerpen de Bouwer-API (b.kantel, b.afbreken, b.lijmen, b.artikel) in plaats van velden te zetten?
// En blijft elke functie onder MAX_REGELS (monolieten opbreken in deelfuncties per bouwdeel)?
// Zie docs/architectuur-herontwerp.md §3 (lagen met één richting).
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
const LAGEN = [
  // eerst de losse bestanden in kern/, dan de rest van de map (de eerste treffer telt)
  ['kern/catalogus.js', 1, 'catalogus'],
  ['valuta.js', 1, 'catalogus'],
  ['kern/model.js', 2, 'model'],
  ['kern/beslagvorm.js', 2, 'model'],
  ['kern/', 0, 'kern'],
  ['bouwstenen/', 3, 'bouwstenen'],
  ['ontwerpen/', 4, 'ontwerpen'],
  ['analyse/', 5, 'analyse'],
  ['bereken.js', 6, 'pijplijn'],
  ['uitvoer/', 7, 'uitvoer'],
  ['app.js', 8, 'app'],
  ['app/', 8, 'app'],
];
const laagVan = (rel) => LAGEN.find(([p]) => (p.endsWith('/') ? rel.startsWith(p) : rel === p));

const bestanden = [];
(function loop(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) loop(p);
    else if (e.name.endsWith('.js')) bestanden.push(p);
  }
})(JS);

/** Oude ad-hoc vormen die via de Bouwer-API moeten (fase 2): patroon → vervanging. */
const VEROUDERD = [
  [/\.kantel\s*\?\?=|\.kantel\.push\(/, 'b.kantel({...})'],
  [/\.afgebroken\s*=(?!=)/, 'b.afbreken()'],
  [/\.lijm\s*(\+=|=(?!=)|\+\+)/, 'b.lijmen(n)'],
  [/\bb\.(overig|delen|bevestiging)\.(push|splice)\(/, 'b.artikel / b.deel / b.schroef / b.verwijder'],
];

/** Functies op het hoogste niveau (en methodes/pijlfuncties van een ontwerpobject) mogen hooguit MAX_REGELS lang zijn. */
const MAX_REGELS = 150;
/** Bestaande uitzonderingen met hun huidige lengte: ze mogen niet groeien. Wordt er één opgebroken, haal hem dan weg. */
const TE_LANG = {
  'ontwerpen/hoekbank.js bouw': 389,
  'ontwerpen/tafel.js bouwTafel': 279,
  'ontwerpen/schommelbank.js bouw': 214,
  'ontwerpen/bank.js bouwBank': 213,
  'bouwstenen/keukenkast.js keukenkast': 209,
  'ontwerpen/plantenbak.js bouw': 209,
  'ontwerpen/picknicktafel.js bouw': 195,
  'ontwerpen/werkbank.js bouw': 191,
  'analyse/controle.js controleer': 181,
  'ontwerpen/stapelbed.js bouw': 177,
  'ontwerpen/boomrondbank.js bouw': 155,
};
const START = [
  [/^(?:export )?(?:async )?function\*? ?(\w+)/, /^\}/],
  [/^(?:export )?const (\w+) = (?:\([^)]*\)|\w+) => \{$/, /^\};?$/],
  [/^  (?:async )?(\w+)\([^)]*\) \{$/, /^  \},?$/],
  [/^  (\w+): (?:\([^)]*\)|\w+) => \{$/, /^  \},?$/],
];
/** Lengte van de functies in een bestand (op inspringing: de code gebruikt overal 2 spaties). */
function functieLengtes(bron) {
  const uit = []; let open = null;
  bron.split('\n').forEach((l, i) => {
    if (!open) { for (const [re, eind] of START) { const m = l.match(re); if (m && (l.match(/\{/g) ?? []).length > (l.match(/\}/g) ?? []).length) { open = { naam: m[1], i, eind }; break; } } return; }
    if (open.eind.test(l)) { uit.push({ naam: open.naam, regel: open.i + 1, n: i - open.i + 1 }); open = null; }
  });
  return uit;
}

const rel = (p) => path.relative(JS, p).split(path.sep).join('/');
const fouten = [], graaf = new Map();
for (const f of bestanden) {
  const r = rel(f), van = laagVan(r);
  if (!van) { fouten.push(`${r}: staat in geen laag (voeg het toe aan LAGEN in tools/lagen.mjs)`); continue; }
  const bron = fs.readFileSync(f, 'utf8');
  const doelen = [...bron.matchAll(/^\s*(?:import|export)\s[^'"]*?from\s*['"](\.{1,2}\/[^'"]+)['"]/gm), ...bron.matchAll(/^\s*import\s*['"](\.{1,2}\/[^'"]+)['"]/gm)].map((m) => m[1]);
  graaf.set(r, []);
  if (van[1] === 3 || van[1] === 4) bron.split('\n').forEach((regel, i) => {
    for (const [re, nieuw] of VEROUDERD) if (re.test(regel)) fouten.push(`${r}:${i + 1}: gebruik ${nieuw} in plaats van een veld te zetten`);
  });
  for (const fn of functieLengtes(bron)) {
    const max = TE_LANG[`${r} ${fn.naam}`] ?? MAX_REGELS;
    if (fn.n > max) fouten.push(`${r}:${fn.regel}: functie ${fn.naam} is ${fn.n} regels (max. ${max}): splits hem in deelfuncties per bouwdeel`);
    else if (max > MAX_REGELS && fn.n <= MAX_REGELS) console.log(`(${r} ${fn.naam} is nu ${fn.n} regels: haal hem uit TE_LANG)`);
  }
  for (const d of doelen) {
    const doel = rel(path.resolve(path.dirname(f), d));
    graaf.get(r).push(doel);
    const naar = laagVan(doel);
    if (!naar) continue;   // gemeld bij het doelbestand zelf
    if (naar[1] > van[1]) fouten.push(`${r} (${van[2]}) importeert ${doel} (${naar[2]}): tegen de laagrichting in`);
  }
}

// cycli (diepte-eerst)
const kleur = new Map(), stapel = [];
function bezoek(n) {
  kleur.set(n, 1); stapel.push(n);
  for (const m of graaf.get(n) ?? []) {
    if (kleur.get(m) === 1) fouten.push(`cyclus: ${[...stapel.slice(stapel.indexOf(m)), m].join(' → ')}`);
    else if (!kleur.get(m)) bezoek(m);
  }
  stapel.pop(); kleur.set(n, 2);
}
for (const n of graaf.keys()) if (!kleur.get(n)) bezoek(n);

for (const f of fouten) console.log(`✗ ${f}`);
console.log(`${bestanden.length} modules: ${fouten.length ? `${fouten.length} fout(en)` : 'lagen en importrichting in orde, geen cycli'}.`);
process.exit(fouten.length ? 1 : 0);
