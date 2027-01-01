// Screws whose head lies behind a part that an earlier step of the picture manual has already fitted (output/reach.js).
//   node tools/reach.mjs [<id> …] [--variant "a=1&b=2"]
import { coveredScrews } from '../configurator/js/output/reach.js';
import { designs, runDesign, search } from './lib.mjs';
const args = process.argv.slice(2), v = args.indexOf('--variant'), variant = v < 0 ? '' : args.splice(v, 2)[1];
const params = Object.fromEntries([...new URLSearchParams(variant)].map(([k, x]) => [k, x === 'true' ? true : x === 'false' ? false : x !== '' && !isNaN(+x) ? +x : x]));
let n = 0;
for (const o of args.length ? args.map(search) : designs) {
  const { r, exception } = runDesign(o, params);
  if (exception) continue;   // reported by tools/check.mjs
  const list = coveredScrews(r), seen = new Map();
  if (!list.length) continue;
  n++;
  for (const c of list) { const k = `${c.screw.label}|${c.part.name}`; if (!seen.has(k)) seen.set(k, { ...c, times: 0 }); seen.get(k).times++; }
  console.log(`${o.id}: ${list.length}`);
  for (const c of seen.values()) console.log(`  ${c.times}× ${c.screw.label} (step ${c.step}) behind ${c.part.name} (step ${c.earlier}), ${c.back} mm behind the head at ${c.screw.pos.map(Math.round).join(', ')}`);
}
console.log(`${n} design(s) with a screw you cannot reach in the order of the picture manual.`);
