// What the configurator has to know about the designs before it loads one, made from designs/index.js and the imports:
//   configurator/js/designs/list.js   id, name, category and file per design, and the modules each file needs
//   configurator/index.html           the modules of the page itself as modulepreload (the browser fetches them at once,
//                                     instead of finding them import by import)
//
//   node tools/register.mjs            write both
//   node tools/register.mjs --check    exit code 1 when one is out of date (also in npm test)
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, designs } from './lib.mjs';

const WEB = path.join(ROOT, 'configurator'), DESIGNS = path.join(WEB, 'js/designs');
const web = (f) => path.relative(WEB, f).split(path.sep).join('/');
const html = fs.readFileSync(path.join(WEB, 'index.html'), 'utf8').replace(/\r\n/g, '\n');
/** @type {Record<string, string>} */
const importMap = JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)?.[1] ?? '{}').imports;

/** File of an import: relative, or through the import map. */
function resolve(from, to) {
  if (to.startsWith('.')) return path.resolve(path.dirname(from), to);
  const key = Object.keys(importMap).find((k) => (k.endsWith('/') ? to.startsWith(k) : to === k));
  if (!key) throw new Error(`${web(from)}: import '${to}' is not in the import map`);
  return path.resolve(WEB, importMap[key] + to.slice(key.length));
}

const known = new Map();
function importsOf(f) {
  if (!known.has(f)) {
    // the vendored libraries are minified: "}from'./x.js'" anywhere; own files: at the start of a line
    const re = web(f).startsWith('vendor/') ? /\bfrom\s*["']([^"']+)["']/g : /^\s*(?:import|export)\s(?:[^'"]*?from\s*)?['"]([^'"]+)['"]/gm;
    known.set(f, [...fs.readFileSync(f, 'utf8').matchAll(re)].map((m) => resolve(f, m[1])).filter((x) => fs.existsSync(x)));
  }
  return known.get(f);
}
/** The file itself and everything it imports, in the order of finding. */
function closure(f) {
  const all = new Set([f]);
  for (const x of all) for (const y of importsOf(x)) all.add(y);
  return all;
}

/** Per design the file that exports it and needs the fewest modules (a family can be split over files). */
async function filesOfDesigns() {
  const best = new Map();
  const files = fs.readdirSync(DESIGNS, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.js') && !['index.js', 'list.js', 'load.js'].includes(f)).sort();
  for (const f of files.map((x) => path.join(DESIGNS, x))) {
    const size = closure(f).size;
    for (const o of Object.values(await import(pathToFileURL(f).href)).flat()) {
      if (designs.includes(o) && !(best.get(o)?.size <= size)) best.set(o, { f, size });
    }
  }
  for (const o of designs) if (!best.has(o)) throw new Error(`${o.id}: no file in designs/ exports this design`);
  return best;
}

const page = closure(path.join(WEB, 'js/app/start.js')), files = await filesOfDesigns();
const inDesigns = (f) => path.relative(DESIGNS, f).split(path.sep).join('/');
const sources = [...new Set(designs.map((o) => files.get(o).f))].sort();
const extra = new Map(sources.map((f) => [f, [...closure(f)].filter((x) => x !== f && !page.has(x))]));
const modules = [...new Set([...extra.values()].flat())].sort();
const list = `// Made by tools/register.mjs (npm run register) from index.js: do not edit.
/** @typedef {{ id: string, name: string, sv?: string, category: string, file: string }} Entry */

/** Every design in the order of the register, without its code. @type {Entry[]} */
export const LIST = [
${designs.map((o) => `  ${JSON.stringify({ id: o.id, name: o.name, sv: o.sv, category: o.category, file: inDesigns(files.get(o).f) })},`).join('\n')}
];

/** Modules that designs share and the page itself does not load. */
export const MODULES = [
${modules.map((f) => `  ${JSON.stringify(inDesigns(f))},`).join('\n')}
];

/** Per file of a design the modules it needs (numbers in MODULES). @type {Record<string, number[]>} */
export const NEEDS = {
${sources.map((f) => `  ${JSON.stringify(inDesigns(f))}: ${JSON.stringify(extra.get(f).map((x) => modules.indexOf(x)))},`).join('\n')}
};
`;

const START = '  <!-- modules: made by tools/register.mjs -->\n', END = '  <!-- /modules -->\n';
if (!html.includes(START) || !html.includes(END)) throw new Error('configurator/index.html: the marks around the modules are gone');
const fresh = html.slice(0, html.indexOf(START) + START.length)
  + [...page].map((f) => `  <link rel="modulepreload" href="${web(f)}">\n`).join('') + html.slice(html.indexOf(END));

const check = process.argv.includes('--check');
let old = 0;
for (const [f, text] of [[path.join(DESIGNS, 'list.js'), list], [path.join(WEB, 'index.html'), fresh]]) {
  if (fs.existsSync(f) && fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n') === text) continue;
  old++;
  if (check) console.log(`✗ configurator/${web(f)} is out of date: npm run register`); else fs.writeFileSync(f, text);
}
console.log(`register: ${designs.length} designs, ${page.size} modules for the page${check ? '' : `, ${old} file(s) written`}`);
process.exit(check && old ? 1 : 0);
