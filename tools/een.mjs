// Eén ontwerp draaien en alle meldingen tonen: node tools/een.mjs <id> ['{"param":waarde}']
import { zoek, draai } from './lib.mjs';
const [id, json] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const x = draai(zoek(id), json ? JSON.parse(json) : {});
if (x.exceptie) console.log('EXCEPTIE', x.exceptie.stack);
for (const m of x.meldingen ?? []) console.log(m.type.padEnd(7), m.tekst);
// details: schroeven die niet goed zitten (positie, richting, label)
if (process.argv.includes('--schroeven') && x.model) {
  const { binnen } = await import('../configurator/js/kern/geo.js');
  const delen = x.model.delen;
  const r = (v) => v.map((c) => Math.round(c)).join(',');
  for (const f of x.model.bevestiging.filter((f) => f.soort !== 'bout')) {
    const op = (k) => f.pos.map((c, i) => c + f.dir[i] * k);
    const kop = delen.find((d) => binnen(d, op(1))), ont = delen.find((d) => d !== kop && binnen(d, op(f.L - 1)));
    let lucht = 0; for (let k = 1; k < f.L - 1; k += 2) if (!delen.some((d) => binnen(d, op(k)))) lucht++;
    if (!kop || !ont || lucht >= 3) console.log(`  ${f.label} @${r(f.pos)} dir ${r(f.dir)} L${f.L} kop:${kop?.naam ?? '-'} ont:${ont?.naam ?? '-'} lucht:${lucht * 2}`);
  }
}
