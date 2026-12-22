// Welke ontwerpen leunen nog op de nacorrectie (verdubbelSchroeven / verbergSchroeven)?
// Doel na de migratie naar bouwstenen: overal 0 (de nacorrectie blijft alleen als vangnet).
//   node tools/nacorrectie.mjs
import { designs, runDesign } from './lib.mjs';
const rows = [];
for (const o of designs) {
  const x = runDesign(o, {});
  if (x.exception) continue;
  const v = x.model.hidden ?? {}, d = x.model.doubled ?? 0;
  const to = (v.flipped ?? 0) + (v.cleats ?? 0) + (v.pockets ?? 0) + d;
  if (to) rows.push([o.id, d, v.flipped ?? 0, v.cleats ?? 0, v.pockets ?? 0, to]);
}
rows.sort((a, c) => c[5] - a[5]);
console.log('design'.padEnd(22), 'doubled flipped cleats pockets');
for (const r of rows) console.log(r[0].padEnd(22), String(r[1]).padStart(10), String(r[2]).padStart(10), String(r[3]).padStart(7), String(r[4]).padStart(7));
console.log(`
${rows.length} of ${designs.length} designs still use the correction afterwards.`);
if (process.argv[2] === '--labels') for (const o of designs) {
  const x = runDesign(o, {}); if (x.exception) continue;
  const tally = {};
  for (const f of x.model.fastening) { const k = f.doubled ? `doubled: ${f.label}` : f.hidden ? `hidden: ${f.label}` : null; if (k) tally[k] = (tally[k] ?? 0) + 1; }
  if (Object.keys(tally).length) console.log(o.id, JSON.stringify(tally));
}
