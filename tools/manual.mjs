// Montagehandleiding van een ontwerp als PNG's (tools/out/<id>/handleiding-N.png) om te bekijken.
//   node tools/handleiding.mjs stapelbed ["param=waarde&…"]
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { search, runDesign, ROOT } from './lib.mjs';
import { startBrowser, readParams } from './server.mjs';
const { makeManual, makeSteps } = await import(pathToFileURL(path.join(ROOT, 'configurator/js/output/manual.js')).href);
const [id, q = ''] = process.argv.slice(2);
const o = search(id), p = readParams(o, q);
const x = runDesign(o, p);
if (x.exception) throw x.exception;
const steps = makeSteps(x.r);
console.log(steps.map((s, i) => `${i + 1}. ${s.kind === 'group' && s.count > 1 ? s.count + '× ' : ''}${s.name} (${s.parts.length} parts; ${[...s.fix.values()].map((e) => `${e.n}× ${e.k}`).join(', ')}${s.glueLine ? ', glue' : ''})`).join('\n'));
const svgs = makeManual(x.r), map = path.join(ROOT, 'tools/out', id);
fs.mkdirSync(map, { recursive: true });
const b = await startBrowser(), pg = await b.newPage({ viewport: { width: 794, height: 1123 } });
for (let i = 0; i < svgs.length; i++) {
  await pg.setContent(`<body style="margin:0">${svgs[i].replace("width='210mm' height='297mm'", "width='794' height='1123'")}</body>`);
  await pg.screenshot({ path: path.join(map, `manual-${i + 1}.png`) });
}
await b.close();
console.log(`${svgs.length} pages: tools/out/${id}/manual-*.png`);
