// Which designs still lean on the corrections after building (doubleUpScrews / hideScrews / clearBolts)? The goal is 0 everywhere: the
// corrections are only a safety net.
//   node tools/corrections.mjs
import { designs, runDesign } from './lib.mjs';
const rows = [];
for (const o of designs) {
  const x = runDesign(o, {});
  if (x.exception) continue;
  const v = x.model.hidden ?? {}, d = x.model.doubled ?? 0, m = x.model.moved ?? 0;
  const to = (v.flipped ?? 0) + (v.cleats ?? 0) + (v.pockets ?? 0) + d + m;
  if (to) rows.push([o.id, d, v.flipped ?? 0, v.cleats ?? 0, v.pockets ?? 0, m, to]);
}
rows.sort((a, c) => c[6] - a[6]);
console.log('design'.padEnd(22), 'doubled flipped cleats pockets moved');
for (const r of rows) console.log(r[0].padEnd(22), String(r[1]).padStart(10), String(r[2]).padStart(10), String(r[3]).padStart(7), String(r[4]).padStart(7), String(r[5]).padStart(5));
console.log(`
${rows.length} of ${designs.length} designs still use the correction afterwards.`);
if (process.argv[2] === '--labels') for (const o of designs) {
  const x = runDesign(o, {}); if (x.exception) continue;
  const tally = {};
  for (const f of x.model.fastening) { const k = f.doubled ? `doubled: ${f.label}` : f.hidden ? `hidden: ${f.label}` : f.moved ? `moved: ${f.label}` : null; if (k) tally[k] = (tally[k] ?? 0) + 1; }
  if (Object.keys(tally).length) console.log(o.id, JSON.stringify(tally));
}
