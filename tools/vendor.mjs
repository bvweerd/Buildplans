// The browser libraries served from this site itself (no CDN): exact copies out of node_modules, so the version in
// package-lock.json is the version that runs.
//
//   node tools/vendor.mjs            copy them to configurator/vendor/
//   node tools/vendor.mjs --check    exit code 1 when a copy differs from node_modules (CI)
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
/** @type {[string, string][]} from node_modules → configurator/vendor */
const FILES = [
  ['js-yaml/dist/browser/js-yaml.esm.min.mjs', 'js-yaml/js-yaml.js'],
  ['js-yaml/LICENSE', 'js-yaml/LICENSE'],
  ['three/build/three.module.js', 'three/three.module.js'],
  ['three/build/three.core.js', 'three/three.core.js'],
  ['three/LICENSE', 'three/LICENSE'],
  ...['controls/OrbitControls.js', 'exporters/GLTFExporter.js', 'exporters/OBJExporter.js'].map((f) => /** @type {[string, string]} */ ([`three/examples/jsm/${f}`, `three/addons/${f}`])),
];
// text compared without line-end differences (git on Windows) and without the source map comment
const read = (p) => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n').replace(/\n?\/\/# sourceMappingURL=.*\n?$/, '\n');

const check = process.argv.includes('--check');
let wrong = 0;
for (const [from, to] of FILES) {
  const text = read(path.join(ROOT, 'node_modules', from)), target = path.join(ROOT, 'configurator/vendor', to);
  if (check) {
    if (!fs.existsSync(target) || read(target) !== text) { wrong++; console.log(`✗ configurator/vendor/${to} differs from node_modules/${from}`); }
  } else {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, text);
  }
}
if (check) {
  // the inline import map is allowed by its hash in the Content-Security-Policy
  const html = read(path.join(ROOT, 'configurator/index.html'));
  const map = html.match(/<script type="importmap">([\s\S]*?)<\/script>/)?.[1] ?? '';
  const hash = `sha256-${crypto.createHash('sha256').update(map).digest('base64')}`;
  if (!html.includes(`'${hash}'`)) { wrong++; console.log(`✗ configurator/index.html: the Content-Security-Policy must contain '${hash}' (hash of the import map)`); }
}
console.log(check ? `vendor: ${wrong ? `${wrong} difference(s) – run npm run vendor` : 'equal to node_modules'}` : `vendor: ${FILES.length} files copied`);
process.exit(wrong ? 1 : 0);
