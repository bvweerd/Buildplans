// What the configurator has to know about the designs before it loads one, made from designs/index.js and the imports:
//   configurator/js/designs/list.js   id, name, category and file per design, and the modules each file needs
//   configurator/index.html           the modules of the page itself as modulepreload (the browser fetches them at once,
//                                     instead of finding them import by import)
//   configurator/i18n/<language>/      the dictionaries divided over the page and the designs (texts.mjs)
//
//   node tools/register.mjs            write them
//   node tools/register.mjs --check    exit code 1 when one is out of date (also in npm test)
import fs from 'node:fs';
import path from 'node:path';
import { designs } from './lib.mjs';
import { dividedTexts, leftOver } from './texts.mjs';
import { WEB, DESIGNS, web, html, closure, filesOfDesigns } from './imports.mjs';

const page = closure(path.join(WEB, 'js/app/start.js')), files = await filesOfDesigns();
const inDesigns = (f) => path.relative(DESIGNS, f).split(path.sep).join('/');
/** In one order on every computer: sorted with /, not with the separator of this one. */
const sorted = (list) => [...new Set(list)].sort((a, b) => (web(a) < web(b) ? -1 : 1));
const sources = sorted(designs.map((o) => files.get(o).f));
const extra = new Map(sources.map((f) => [f, [...closure(f)].filter((x) => x !== f && !page.has(x))]));
const modules = sorted([...extra.values()].flat());
const list = `// Made by tools/register.mjs (npm run register) from index.js: do not edit.
/** @typedef {{ id: string, name: string, sv?: string, category: string, file: string, welded?: boolean }} Entry */

/** Every design in the order of the register, without its code. @type {Entry[]} */
export const LIST = [
${designs.map((o) => `  ${JSON.stringify({ id: o.id, name: o.name, sv: o.sv, category: o.category, file: inDesigns(files.get(o).f), ...(o.welded ? { welded: true } : {}) })},`).join('\n')}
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
// also the parts of the page that load later (the receipt dialog): their texts are the page's, whatever design has the same words
const app = path.join(WEB, 'js/app'), later = fs.readdirSync(app, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.js')).map((f) => path.join(app, f));
const texts = dividedTexts(new Set([...page, ...later]), sources);
for (const [f, text] of [[path.join(DESIGNS, 'list.js'), list], [path.join(WEB, 'index.html'), fresh], ...texts]) {
  if (fs.existsSync(f) && fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n') === text) continue;
  old++;
  if (check) console.log(`✗ configurator/${web(f)} is out of date: npm run register`); else { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); }
}
for (const f of leftOver(texts)) { old++; if (check) console.log(`✗ configurator/${web(f)} is no longer needed: npm run register`); else fs.unlinkSync(f); }
console.log(`register: ${designs.length} designs, ${page.size} modules for the page${check ? '' : `, ${old} file(s) written`}`);
process.exit(check && old ? 1 : 0);
