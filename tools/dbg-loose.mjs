// Debug: welke onderdelen zitten los, en welke schroeven/labels zijn er rond een naam.
//   node tools/dbg-los.mjs dressoir '{}' Bodem
import { search, runDesign } from './lib.mjs';
const [id, pj = '{}', name = ''] = process.argv.slice(2);
const x = runDesign(search(id), JSON.parse(pj));
const { inside, bounds } = await import('../configurator/js/core/geo.js');
const { woodParts } = await import('../configurator/js/core/model.js');
const parts = woodParts(x.model);
const bb = (d) => bounds(d).map(([a, c]) => [Math.round(a), Math.round(c)]);
for (const d of parts) if (!name || d.name.includes(name)) {
  const n = x.model.fastening.filter((f) => f.pos && Array.from({ length: Math.ceil(f.L ?? f.clamp ?? 0) }, (_, k) => f.pos.map((v, i) => v + f.dir[i] * (k + 0.5))).some((pt) => inside(d, pt))).length;
  console.log(n ? '   ' : 'LOOSE', d.name, JSON.stringify(bb(d)), n);
}
for (const f of x.model.fastening) if (name && f.label?.toLowerCase().includes(name.toLowerCase())) console.log(' ', f.label, f.pos.map(Math.round), f.dir.map((v) => +v.toFixed(2)), f.L);
