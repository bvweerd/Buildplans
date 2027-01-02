// The checks that matter for what you are working on: only the designs the change touches (tools/changed.mjs), the rest of the
// checks as always. CI still checks everything.
//   npm run quick
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, designs } from './lib.mjs';
import { changedDesigns } from './changed.mjs';

const { files, ids, shared } = await changedDesigns(), all = ids.length === designs.length;
console.log(`${files.length} files changed since main: ${all ? `every design (through ${shared.slice(0, 3).join(', ') || 'their own files'})` : ids.length ? `${ids.length} design(s): ${ids.join(' ')}` : 'no design'}\n`);

const failed = [];
/** Runs a command; its output only shows when it fails. */
const run = (what, args, env = {}) => new Promise((ok) => {
  const t0 = Date.now(), p = spawn(process.execPath, args, { cwd: ROOT, env: { ...process.env, ...env } });
  let text = '';
  for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { text += d; });
  p.on('close', (code) => {
    if (code) failed.push(what);
    console.log(`${code ? '✗' : '✓'} ${what} (${((Date.now() - t0) / 1000).toFixed(1)} s)${code ? `\n${text.trim().split('\n').slice(-60).join('\n')}` : ''}`);
    ok(null);
  });
});

const tests = fs.readdirSync(path.join(ROOT, 'tests')).filter((f) => f.endsWith('.test.mjs')).map((f) => `tests/${f}`);
/** These go through every design and listen to ONLY. */
const perDesign = tests.filter((f) => fs.readFileSync(path.join(ROOT, f), 'utf8').includes('process.env.ONLY'));
await Promise.all([
  run('types', ['node_modules/typescript/bin/tsc', '-p', 'tsconfig.types.json']),
  run('lint', ['node_modules/eslint/bin/eslint.js', '.']),
  run('layers', ['tools/layers.mjs']),
  run('translation', ['tools/translation.mjs']),
]);
await run('unit tests', ['--test', ...tests.filter((f) => !perDesign.includes(f))]);
if (ids.length) {
  const some = all ? [] : ids;
  await run('unit tests per design', ['--test', ...perDesign], all ? {} : { ONLY: ids.join(',') });
  await run('check', ['tools/check.mjs', ...some]);
  await run('snapshot', ['tools/snapshot.mjs', ...some]);
  await run('manual fits the page', ['tools/manualcheck.mjs', ...some]);
  for (const l of ['nl', 'sv']) await run(`texts of the designs in ${l}`, ['tools/translationgaps.mjs', l, '-n', '10', '--strict', ...some]);
}
if (files.some((f) => /^configurator\/(js\/(app|output)\/|css\/|index\.html|i18n\/)|^gallery\//.test(f))) console.log('\nThe page itself changed too: npm run uitest');
console.log(failed.length ? `\nWrong: ${failed.join(', ')}` : '\nAll clean.');
process.exit(failed.length ? 1 : 0);
