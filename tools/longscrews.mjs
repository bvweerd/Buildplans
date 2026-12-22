// Inventaris van controle 11 (analyse/controle.js, code 'controle.langeSchroef'): lange schroeven die dwars door
// een hoge regel een plank vastzetten (hoekbalkje-les in CLAUDE.md). Bij de standaardinstelling per ontwerp.
// Gebruik: node tools/langeschroeven.mjs [id …]
import { designs, runDesign } from './lib.mjs';
import { longScrews } from '../configurator/js/analysis/verify.js';

const ids = process.argv.slice(2);
let total = 0;
for (const o of designs.filter((x) => !ids.length || ids.includes(x.id))) {
  const r = runDesign(o);
  if (r.exception) continue;
  const l = longScrews(r.model);
  if (!l.length) continue;
  total += l.length;
  const per = new Map();
  for (const x of l) { const k = `${x.head.name} → ${x.point.name} (${x.screw.L} mm, ${Math.round(x.through)} mm through the rail)`; per.set(k, (per.get(k) ?? 0) + 1); }
  console.log(`${o.id}: ${[...per].map(([k, n]) => `${n}× ${k}`).join('; ')}`);
}
console.log(`
${total} long screws through a rail into a board.`);
