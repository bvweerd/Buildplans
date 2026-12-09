// Debug: welke onderdelen zitten los, en welke schroeven/labels zijn er rond een naam.
//   node tools/dbg-los.mjs dressoir '{}' Bodem
import { zoek, draai } from './lib.mjs';
const [id, pj = '{}', naam = ''] = process.argv.slice(2);
const x = draai(zoek(id), JSON.parse(pj));
const { binnen, omhullende } = await import('../configurator/js/kern/geo.js');
const { houtDelen } = await import('../configurator/js/kern/model.js');
const delen = houtDelen(x.model);
const bb = (d) => omhullende(d).map(([a, c]) => [Math.round(a), Math.round(c)]);
for (const d of delen) if (!naam || d.naam.includes(naam)) {
  const n = x.model.bevestiging.filter((f) => f.pos && Array.from({ length: Math.ceil(f.L ?? f.klem ?? 0) }, (_, k) => f.pos.map((v, i) => v + f.dir[i] * (k + 0.5))).some((pt) => binnen(d, pt))).length;
  console.log(n ? '   ' : 'LOS', d.naam, JSON.stringify(bb(d)), n);
}
for (const f of x.model.bevestiging) if (naam && f.label?.toLowerCase().includes(naam.toLowerCase())) console.log(' ', f.label, f.pos.map(Math.round), f.dir.map((v) => +v.toFixed(2)), f.L);
