// Automatic check of designs: defaults + N random settings per design, parallel over all processor cores.
//   node tools/check.mjs                         all designs, 40 runs each
//   node tools/check.mjs bookcase sideboard -n 300   only these designs, 300 runs
//   node tools/check.mjs --seed 7                another series of random settings
//   node tools/check.mjs --shard 2/4             the second of four equal parts (CI)
// Output: per design the messages at the defaults and every kind of check error or exception (with an example setting to
// reproduce it). Exit code 1 when something is wrong.
import os from 'node:os';
import { isMainThread, workerData } from 'node:worker_threads';
import { runPool, serve, takeShard } from './pool.mjs';

const args = process.argv.slice(2);
const opt = (name, std) => { const i = args.indexOf(name); if (i < 0) return std; const v = args[i + 1]; args.splice(i, 2); return Number(v); };

if (isMainThread) {
  const n = opt('-n', 40), seed = opt('--seed', 1), shard = takeShard(args);
  const { designs } = await import('./lib.mjs');
  const ids = args.length ? args : designs.map((o) => o.id);
  // work in pieces: (design, part k of d), so a large building does not keep one core busy at the end
  const parts = Math.max(1, Math.min(n, Math.max(4, Math.ceil(3 * os.availableParallelism() / ids.length))));
  const tasks = ids.flatMap((id) => Array.from({ length: parts }, (_, k) => ({ id, k, d: parts })));
  const t0 = Date.now();
  const looseOnes = await runPool(import.meta.url, tasks, { n, seed }, shard);
  // join the parts of the same design
  const per = new Map();
  for (const r of looseOnes.sort((a, c) => a.k - c.k)) {
    const t = per.get(r.id) ?? per.set(r.id, { id: r.id, std: [], errors: {}, runs: 0 }).get(r.id);
    t.std.push(...r.std); t.runs += r.runs;
    for (const [k, v] of Object.entries(r.errors)) { if (t.errors[k]) t.errors[k].count += v.count; else t.errors[k] = v; }
  }
  const res = [...per.values()].sort((a, c) => ids.indexOf(a.id) - ids.indexOf(c.id));
  let bad = 0;
  for (const r of res) {
    const lines = [];
    if (r.std.length) lines.push(...r.std.map((m) => `  default: ${m}`));
    for (const [k, v] of Object.entries(r.errors)) lines.push(`  ${v.count}× ${k}
      e.g. ${JSON.stringify(v.example)}`);
    if (lines.length) { bad++; console.log(`✗ ${r.id}`); console.log(lines.join('\n')); }
  }
  const to = res.reduce((s, r) => s + r.runs, 0);
  console.log(`
${res.length} design(s), ${to} runs in ${((Date.now() - t0) / 1000).toFixed(1)} s: ${bad ? `${bad} with errors` : 'all clean'}.`);
  process.exit(bad ? 1 : 0);
} else {
  const { search, runDesign, rng, random, isVerifyError, key } = await import('./lib.mjs');
  const { timberNeed } = await import('../configurator/js/analysis/leftover.js');
  const timber = (await import('./timber.mjs')).readTimber();
  serve(({ id, k, d }) => {
    const o = search(id), r = rng(workerData.seed * 7919 + id.length * 31 + id.charCodeAt(0));
    // part 0 runs the defaults; every part runs run i with i % d === k (same series of settings)
    const std = k === 0 ? runDesign(o, {}) : { messages: [] };
    // at the defaults every red message counts (strength and tipping too), and so does a yellow "adjusted": the defaults have to
    // be right without adjustment
    const stdError = std.exception ? [`EXCEPTION ${std.exception.message}`] : std.messages.filter((m) => m.type === 'error' || m.code === 'adjusted').map((m) => (m.code === 'adjusted' ? 'adjusted: ' : '') + m.text.slice(0, 200));
    if (std.r && JSON.stringify(timberNeed(std.r.partsList)) !== JSON.stringify(timber[id])) stdError.push('configurator/timber.json is out of date: npm run timber');
    const errors = {};
    let runs = k === 0 ? 1 : 0;
    for (let i = 0; i < workerData.n; i++) {
      const p = random(o, r);
      if (i % d !== k) continue;
      runs++;
      const x = runDesign(o, p);
      const list = x.exception ? [`EXCEPTION ${x.exception.message}`] : x.messages.filter(isVerifyError).map((m) => m.text);
      for (const t of list) { const k = key(t); (errors[k] ??= { count: 0, example: p }).count++; }
    }
    return { id, k, std: stdError, errors, runs };
  });
}
