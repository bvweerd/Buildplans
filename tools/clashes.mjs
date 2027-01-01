// Bolts that another bolt or a screw runs into (rule 13 of analysis/verify.js), with the places. The list stays empty.
//   node tools/clashes.mjs [<id> …] [--variant "a=1&b=2"] [--near]     --near: also pairs with less than 10 mm between the axes
import { boltClashes } from '../configurator/js/analysis/verify.js';
import { designs, runDesign, search } from './lib.mjs';
const args = process.argv.slice(2), v = args.indexOf('--variant'), variant = v < 0 ? '' : args.splice(v, 2)[1];
const near = args.includes('--near'), ids = args.filter((a) => !a.startsWith('--')), raw = new URLSearchParams(variant);
const params = Object.fromEntries([...raw].map(([k, x]) => [k, x === 'true' ? true : x === 'false' ? false : x !== '' && !isNaN(+x) ? +x : x]));
const at = (/** @type {any} */ f) => `${f.label} (${f.pos.map((/** @type {number} */ x) => Math.round(x * 10) / 10).join(', ')} → ${f.dir.map((/** @type {number} */ x) => Math.round(x * 100) / 100).join(', ')}; ${Math.round(f.clamp ?? f.L)} mm)`;
let n = 0;
for (const o of ids.length ? ids.map(search) : designs) {
  const { model, exception } = runDesign(o, params);
  if (exception) continue;   // reported by tools/check.mjs
  const list = boltClashes(model).concat(near ? boltClashes(model, -4).filter((c) => c.overlap <= 0.5) : []);
  if (!list.length) continue;
  n++;
  console.log(`${o.id}: ${list.length}`);
  const seen = new Map();
  for (const c of list) { const k = `${c.bolt.label}|${c.other.label}`; if (!seen.has(k)) seen.set(k, { ...c, times: 0 }); seen.get(k).times++; }
  for (const c of seen.values()) console.log(`  ${c.times}× ${c.overlap.toFixed(1)} mm  ${at(c.bolt)}\n        × ${at(c.other)}`);
}
console.log(`${n} design(s) with something running into a bolt.`);
