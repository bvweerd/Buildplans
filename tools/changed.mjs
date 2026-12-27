// Which designs does the work since main touch? Compares the working tree (also what is not committed) with the point where the
// branch left origin/main, and follows the imports. A change in what every design goes through (core, analysis, drawing,
// catalogue, the tools) touches them all.
//   node tools/changed.mjs            the designs, and why
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, designs } from './lib.mjs';
import { WEB, closure, filesOfDesigns } from './imports.mjs';

const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean);
/** Tools whose change can change the answer for every design. */
const TOOLS = ['lib', 'pool', 'check', 'snapshot', 'manualcheck', 'translationgaps', 'server'].map((x) => `tools/${x}.mjs`);

/** @returns {Promise<{ files: string[], ids: string[], shared: string[] }>} shared: the files that touch every design */
export async function changedDesigns() {
  const base = git('merge-base', 'HEAD', 'origin/main')[0];
  const files = [...new Set([...git('diff', '--name-only', base), ...git('ls-files', '--others', '--exclude-standard')])].sort();
  const common = new Set(['js/calculate.js', 'js/output/drawing2d.js', 'js/output/manual.js'].flatMap((f) => [...closure(path.join(WEB, f))]));
  const shared = files.filter((f) => common.has(path.join(ROOT, f)) || f.startsWith('catalogue/') || f === 'package-lock.json' || TOOLS.includes(f));
  if (shared.length) return { files, ids: designs.map((o) => o.id), shared };
  const touched = new Set(files.map((f) => path.join(ROOT, f))), of = await filesOfDesigns();
  // the snapshot of a design was edited by hand or recorded again: compare that design too
  const recorded = files.includes('tools/snapshot.json') ? new Set(git('diff', '-U0', base, '--', 'tools/snapshot.json').map((l) => l.match(/^[+-]\s*"([^"]+)": \{"groups/)?.[1])) : new Set();
  return { files, shared, ids: designs.filter((o) => recorded.has(o.id) || [...closure(of.get(o).f)].some((f) => touched.has(f))).map((o) => o.id) };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { files, ids, shared } = await changedDesigns();
  console.log(`${files.length} files changed since main, ${ids.length} of ${designs.length} designs touched${shared.length ? ` (all, through ${shared.slice(0, 5).join(', ')}${shared.length > 5 ? ' …' : ''})` : `: ${ids.join(' ') || 'none'}`}`);
}
