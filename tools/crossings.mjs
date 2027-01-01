// Screws that run into each other (analysis/spread.js) and found no free place, at the defaults of every design.
//   node tools/crossings.mjs [id …] [--variants]      --variants: with 6 random settings per design as well
import { designs, random, rng, runDesign } from './lib.mjs';
import { screwClashes } from '../configurator/js/analysis/spread.js';

const args = process.argv.slice(2), ids = args.filter((a) => !a.startsWith('--')), more = args.includes('--variants') ? 6 : 0;
let total = 0, moved = 0;
for (const o of designs.filter((x) => !ids.length || ids.includes(x.id))) {
  const r = rng(7), per = new Map();
  for (const p of [{}, ...Array.from({ length: more }, () => random(o, r))]) {
    const { model } = runDesign(o, p);
    if (!model || model.aborted) continue;
    moved += model.fastening.filter((f) => f.spread).length;
    for (const [f, g] of screwClashes(model)) { const k = [f.label, g.label].sort().join(' × '), e = per.get(k); if (e) e.n++; else per.set(k, { n: 1, at: f.pos.map(Math.round).join(', ') }); }
  }
  for (const e of per.values()) total += e.n;
  if (per.size) console.log(`${o.id}: ${[...per].map(([k, e]) => `${e.n}× ${k} (at ${e.at})`).join('; ')}`);
}
console.log(`\n${total} pairs of screws that meet; ${moved} screws moved aside.`);
