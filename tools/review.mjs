// Full review of one or more designs in a fixed order:
//   1. check: defaults + sweep (300 random settings)
//   2. images + UI test in the configurator (3D from 4 corners, working drawings, all fields)
//   node tools/review.mjs sideboard
//   node tools/review.mjs sideboard --variant "columns=4" --variant "underside=plinth"
// Then look at the images in tools/out/<id>*/ yourself, with a craftsman's eye (CLAUDE.md).
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2), ids = [], variants = [''];
for (let i = 0; i < args.length; i++) if (args[i] === '--variant') variants.push(args[++i]); else ids.push(args[i]);
if (!ids.length) { console.error('usage: node tools/review.mjs <design> [--variant "a=1&b=2"]'); process.exit(2); }

let ok = true;
const run = (title, cmd, a) => {
  console.log(`\n=== ${title} ===`);
  const r = spawnSync(cmd, a, { cwd: ROOT, stdio: 'inherit' });
  if (r.status !== 0) ok = false;
};
run('check + sweep', 'node', ['tools/check.mjs', ...ids, '-n', '300']);
for (const id of ids) for (const v of variants) run(`images + UI: ${id}${v ? ' ' + v : ''}`, 'node', ['tools/images.mjs', id, ...(v ? [v] : []), ...(v ? ['--without-ui'] : [])]);
console.log(ok ? '\nReview: automatic part all green – now look at the images.' : '\nReview: there are findings (see above).');
process.exit(ok ? 0 : 1);
