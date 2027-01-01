// Screws that go too little into the part that holds them (analysis/screwBite.js), at the defaults of every design.
//   node tools/shortbites.mjs [id …]
import { designs, runDesign } from './lib.mjs';
import { shortBites } from '../configurator/js/analysis/screwBite.js';

const ids = process.argv.slice(2);
let total = 0;
for (const o of designs.filter((x) => !ids.length || ids.includes(x.id))) {
  const r = runDesign(o);
  if (r.exception) continue;
  const per = new Map();
  for (const { screw, bite, need } of shortBites(r.model)) {
    const k = `${screw.label} ${screw.d} × ${screw.L}`, e = per.get(k) ?? { n: 0, bite: Infinity, need: 0 };
    per.set(k, { n: e.n + 1, bite: Math.min(e.bite, bite), need: Math.max(e.need, need) });
  }
  for (const e of per.values()) total += e.n;
  if (per.size) console.log(`${o.id}: ${[...per].map(([k, e]) => `${e.n}× ${k} (${Math.round(e.bite)} of ${Math.round(e.need)} mm)`).join('; ')}`);
}
console.log(`\n${total} screws with too little bite.`);
