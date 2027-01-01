// Screws that run into a dowel of a glued joint, per design (all designs without an id). tests/furniture.test.mjs guards the solved ones.
//   node tools/dowels.mjs [id …]
import { pathToFileURL } from 'node:url';
import { designs, runDesign, search } from './lib.mjs';
import { lineDistance } from '../configurator/js/core/geo.js';

/** Screws whose shaft overlaps a dowel by more than `play` mm: [{ label, dowel, overlap, at }]. */
export function screwsInDowels(m, play = 0.5) {
  const dowels = m.holes.filter((h) => /^dowel Ø/.test(h.label ?? '')), out = [];
  for (const f of m.fastening) if (f.kind === 'screw') for (const h of dowels) {
    const overlap = ((f.d ?? 5) + h.d) / 2 - lineDistance(f.pos, f.dir, f.L, h.pos, h.dir, h.L);
    if (overlap > play) out.push({ label: f.label, dowel: h.label, overlap, at: f.pos.map(Math.round) });
  }
  return out;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const ids = process.argv.slice(2);
  for (const o of ids.length ? ids.map(search) : designs) {
    const { model } = runDesign(o, {}), seen = new Map();
    for (const e of model ? screwsInDowels(model) : []) { const key = `${e.label} × ${e.dowel}`, t = seen.get(key) ?? { n: 0, at: e.at }; t.n++; seen.set(key, t); }
    for (const [key, t] of seen) console.log(`${o.id}: ${t.n}× ${key} (at ${t.at})`);
  }
}
