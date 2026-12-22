// Runs one design and shows all messages: node tools/one.mjs <id> ['{"param":value}'] [--screws]
import { search, runDesign } from './lib.mjs';
const [id, json] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const x = runDesign(search(id), json ? JSON.parse(json) : {});
if (x.exception) console.log('EXCEPTION', x.exception.stack);
for (const m of x.messages ?? []) console.log(m.type.padEnd(7), m.text);
// details: screws that are not right (position, direction, label)
if (process.argv.includes('--screws') && x.model) {
  const { inside } = await import('../configurator/js/core/geo.js');
  const parts = x.model.parts;
  const r = (v) => v.map((c) => Math.round(c)).join(',');
  for (const f of x.model.fastening.filter((f) => f.kind !== 'bolt')) {
    const at = (k) => f.pos.map((c, i) => c + f.dir[i] * k);
    const head = parts.find((d) => inside(d, at(1))), ont = parts.find((d) => d !== head && inside(d, at(f.L - 1)));
    let air = 0; for (let k = 1; k < f.L - 1; k += 2) if (!parts.some((d) => inside(d, at(k)))) air++;
    if (!head || !ont || air >= 3) console.log(`  ${f.label} @${r(f.pos)} dir ${r(f.dir)} L${f.L} head:${head?.name ?? '-'} recv:${ont?.name ?? '-'} air:${air * 2}`);
  }
}
