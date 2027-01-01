// What every design needs at its default settings (timber and sheets), for "What can I make from this?" in the page:
// configurator/timber.json, one line per design. Run it after a change of a design; check.mjs fails when a line is old.
//   npm run timber                all designs
//   npm run timber -- bookcase    only these designs (and removes designs that no longer exist)
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, designs, runDesign } from './lib.mjs';
import { timberNeed } from '../configurator/js/analysis/leftover.js';

const FILE = path.join(ROOT, 'configurator/timber.json');
/** @returns {Record<string, import('../configurator/js/analysis/leftover.js').Need>} */
export const readTimber = () => (fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : {});

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const only = process.argv.slice(2), old = readTimber();
  const lines = designs.map((o) => {
    const need = old[o.id] && only.length && !only.includes(o.id) ? old[o.id] : timberNeed(runDesign(o).r.partsList);
    return `${JSON.stringify(o.id)}:${JSON.stringify(need)}`;
  });
  fs.writeFileSync(FILE, `{\n${lines.join(',\n')}\n}\n`);
  console.log(`configurator/timber.json: ${lines.length} designs`);
}
