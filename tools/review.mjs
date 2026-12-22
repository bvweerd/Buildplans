// Volledige review van één of meer ontwerpen in de vaste volgorde:
//   1. controle: standaard + gerichte sweep (300 willekeurige instellingen)
//   2. beelden + UI-test in de configurator (3D 4 hoeken, werktekeningen, alle velden)
//
//   node tools/review.mjs dressoir
//   node tools/review.mjs dressoir --variant "kolommen=4" --variant "onderkant=plint"
//
// Daarna zelf kijken naar tools/out/<id>*/3d.png en tekening-*.png (vakmansblik, CLAUDE.md).
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2), ids = [], variants = [''];
for (let i = 0; i < args.length; i++) if (args[i] === '--variant') variants.push(args[++i]); else ids.push(args[i]);
if (!ids.length) { console.error('gebruik: node tools/review.mjs <ontwerp-id> [--variant "a=1&b=2"]'); process.exit(2); }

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
