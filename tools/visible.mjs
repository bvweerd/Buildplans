// Rapport: schroeven waarvan de kop op de buitenomtrek van het meubel zit (zijkant, voor-, achter- of
// bovenkant van de omhullende doos) – kandidaten voor hoekklossen / van binnenuit schroeven.
//   node tools/zicht.mjs [id …]
import { designs, search, runDesign } from './lib.mjs';
const { everyShapes } = await import('../configurator/js/core/model.js');
// bewust toegestaan (met reden): muurkant, bovenkant boven ooghoogte, werkplaatsgereedschap
const PERMITTED = [
  [/from behind|behind\)|hanging batten–back|wall piece/, 'wall side: invisible after hanging'],
  [/joist–beam|capping rail–post|ridge beam–leg/, 'top above eye level (pergola, trellis, canoe rack)'],
  [/fascia–(rafter|truss)/, 'fascia: commonly nailed/screwed from the front'],
  [/against the wall/, 'frame: outside of the frame is against the wall after fitting'],
  [/beam–head rail|leg–cross rail|leg–long rail/, 'workshop tool (sawhorse, mitre saw table)'],
];
const ids = process.argv.slice(2).length ? process.argv.slice(2) : designs.map((o) => o.id);
let to = 0;
for (const id of ids) {
  const x = runDesign(search(id), {});
  if (x.exception) continue;
  const pts = everyShapes(x.model).flatMap((d) => [...d.lower, ...d.upper]);
  const lo = [0, 1, 2].map((i) => Math.min(...pts.map((q) => q[i]))), hi = [0, 1, 2].map((i) => Math.max(...pts.map((q) => q[i])));
  const per = {};
  for (const f of x.model.fastening) {
    if (!f.pos || f.kind === 'bolt' || /hinge/i.test(f.label ?? '') || PERMITTED.some(([r]) => r.test(f.label ?? ''))) continue;
    const side = [0, 1].flatMap((i) => [[i, lo[i], -1], [i, hi[i], 1]]).concat([[2, hi[2], 1]])
      .find(([i, v, s]) => Math.abs(f.pos[i] - v) < 1.5 && f.dir[i] * s < -0.5);
    if (side) per[f.label] = (per[f.label] ?? 0) + 1;
  }
  const n = Object.values(per).reduce((a, c) => a + c, 0);
  if (n) { to++; console.log(`${id}: ${Object.entries(per).map(([l, c]) => `${c}× ${l}`).join(', ')}`); }
}
console.log(`
${to} of ${ids.length} designs have screw heads on the outer outline.`);
