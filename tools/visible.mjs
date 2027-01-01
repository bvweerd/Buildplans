// Report: screws whose head is on the outside of the furniture (side, front, rear or top of the bounding box): candidates for
// corner blocks or screwing from the inside.
//   node tools/visible.mjs [id …]
import { designs, search, runDesign } from './lib.mjs';
const { everyShapes } = await import('../configurator/js/core/model.js');
// deliberately allowed (with the reason): wall side, top above eye level, workshop tools, the frame of a deck
const PERMITTED = [
  [/from behind|behind\)|hanging batten–back|wall piece/, 'wall side: invisible after hanging'],
  [/joist–beam|capping rail–post|ridge beam–leg/, 'top above eye level (pergola, trellis, canoe rack)'],
  [/fascia–(rafter|truss)/, 'fascia: commonly nailed/screwed from the front'],
  [/against the wall/, 'frame: outside of the frame is against the wall after fitting'],
  [/beam–head rail|leg–cross rail|leg–long rail/, 'workshop tool (sawhorse, mitre saw table)'],
  // blocks/deck.js: the frame of a deck is screwed through the rim into the end of every joist, as on any deck (the heads stay in
  // sight). From inside it would take toe screws, which hold less and can split the joist end.
  [/^rim–joist$/, 'deck: the rim is screwed through its face into the joist ends'],
];
// judged one by one (2027-01-01): allowed in these designs only, so the same label elsewhere is still reported
const ACCEPTED = [
  [/^(swingBench|swingSet|swingPergola|pergola|footballGoal)$/, /top beam–A-frame|rafter–beam|bearer–beam|crossbar–post/, 'top of a beam above eye level; the goal gets a plug'],
  [/^horseStable$/, /^partition tie–/, 'top of a wall above eye level'],
  [/^walkInCloset$/, /rear post–wall rail|from the wall side/, 'wall side, or above eye level at the back of the end post'],
  [/^(harvestWashTable|cheeseDrainTable|oilPress|milkingStand|poultryTable|uncappingTable|honeyExtractor|preservingStation)$/, /^end rail–leg$|^long rail–|^slab lath–bay rail$/, 'working table: the carriage bolts of the long rails are in sight too'],
  [/^(sawhorse|soilSieve|palletRack|bikeRack|greenhouseBench|winnower|steelCart)$/, /./, 'tool or rack for the workshop or yard: strength from outside, nothing leans or sits on it'],
  [/^(feedTrough|sheepHandling)$/, /./, 'animals: heads countersunk on the outside, the side of the animal stays smooth'],
  [/^(fruitCage|compostBin|binStore|rootCellar)$/, /./, 'cladding, clamping or retaining board: screwed from outside as on any shed'],
  [/^(polytunnel|trailerCover)$/, /^clamping /, 'a lath that clamps film or tarpaulin can only be screwed from outside'],
  [/^(solarDryer|solarCollector)$/, /./, 'narrow side of a technical box; glass or insulation inside'],
  [/^cajon$/, /^front–/, 'the thin front of a cajon is screwed from outside: the top screws tune it, and it comes off for a new one'],
  [/^camperConversion$/, /./, 'under the mattress, or against the van'],
  [/^midsummerPole$/, /./, 'rear of the pole, covered with leaves'],
  [/^foldingPicnicTable$/, /^stop block–leg/, 'set last, with the top hanging: the seat rail is in the way on the inside'],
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
    if (!f.pos || f.kind === 'bolt' || /hinge/i.test(f.label ?? '') || PERMITTED.some(([r]) => r.test(f.label ?? '')) || ACCEPTED.some(([d, r]) => d.test(id) && r.test(f.label ?? ''))) continue;
    const side = [0, 1].flatMap((i) => [[i, lo[i], -1], [i, hi[i], 1]]).concat([[2, hi[2], 1]])
      .find(([i, v, s]) => Math.abs(f.pos[i] - v) < 1.5 && f.dir[i] * s < -0.5);
    if (side) per[f.label] = (per[f.label] ?? 0) + 1;
  }
  const n = Object.values(per).reduce((a, c) => a + c, 0);
  if (n) { to++; console.log(`${id}: ${Object.entries(per).map(([l, c]) => `${c}× ${l}`).join(', ')}`); }
}
console.log(`
${to} of ${ids.length} designs have screw heads on the outer outline.`);
