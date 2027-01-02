// Which modules does a file need? Follows the imports in configurator/. Used for the preloads (register.mjs) and to find the
// designs that a change touches (changed.mjs).
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, designs } from './lib.mjs';

export const WEB = path.join(ROOT, 'configurator'), DESIGNS = path.join(WEB, 'js/designs');
/** Path as the page uses it, relative to configurator/. */
export const web = (f) => path.relative(WEB, f).split(path.sep).join('/');
export const html = fs.readFileSync(path.join(WEB, 'index.html'), 'utf8').replace(/\r\n/g, '\n');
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

/** The file itself and everything it imports, in the order of finding. @param {string} f @returns {Set<string>} */
export function closure(f) {
  const all = new Set([f]);
  for (const x of all) for (const y of importsOf(x)) all.add(y);
  return all;
}

/** Per design the file that exports it and needs the fewest modules (a family can be split over files). */
export async function filesOfDesigns() {
  const best = new Map();
  const files = fs.readdirSync(DESIGNS, { recursive: true, encoding: 'utf8' }).map((f) => f.split(path.sep).join('/')).filter((f) => f.endsWith('.js') && !['index.js', 'list.js', 'load.js'].includes(f)).sort();   // with /: one order on every computer
  for (const f of files.map((x) => path.join(DESIGNS, x))) {
    const size = closure(f).size;
    for (const o of Object.values(await import(pathToFileURL(f).href)).flat()) {
      if (designs.includes(o) && !(best.get(o)?.size <= size)) best.set(o, { f, size });
    }
  }
  for (const o of designs) if (!best.has(o)) throw new Error(`${o.id}: no file in designs/ exports this design`);
  return best;
}
