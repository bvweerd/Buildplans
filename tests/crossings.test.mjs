// Two screws never want the same spot: joints from two sides, crossing in a corner block, or through a rail where a board is screwed on.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { screwClashes, spreadScrews } from '../configurator/js/analysis/spread.js';
import { designs, random, rng, runDesign, search } from '../tools/lib.mjs';

test('no two screws meet, in any design', () => {
  const wrong = designs.flatMap((o) => { const { model } = runDesign(o, {}); return model ? screwClashes(model).map(([f, g]) => `${o.id}: ${f.label} × ${g.label}`) : []; });
  assert.deepEqual([...new Set(wrong)], []);
});

test('nor at the small and large sizes where that once happened', () => {
  const wrong = ['stool', 'bathroomStool', 'workshopStool', 'wardrobe', 'greenhouse', 'breakfastNook', 'duckHouse', 'homeBar', 'polytunnel', 'diningTable', 'skiWaxBench', 'understairsCupboard'].flatMap((id) => {
    const o = search(id);
    return [7, 23].flatMap((seed) => { const r = rng(seed); return Array.from({ length: 6 }, () => random(o, r)); }).flatMap((p) => { const { model } = runDesign(o, p); return model && !model.aborted ? screwClashes(model).map(([f, g]) => `${id}: ${f.label} × ${g.label}`) : []; });
  });
  assert.deepEqual([...new Set(wrong)], []);
});

test('a screw put through another one moves aside, and stays in its two parts', () => {
  const { model } = runDesign(search('stool'), {}), [f, g] = model.fastening.filter((x) => x.label.startsWith('block–leg'));
  assert.equal(screwClashes(model).length, 0);
  const place = [...g.pos], k = [0, 1, 2].find((i) => i !== 2 && Math.abs(g.dir[i]) < 0.1);
  g.pos = f.pos.map((x, i) => (i === k ? x + 2 : x));        // hardly beside the other one
  assert.deepEqual([f.dir, screwClashes(model).some((p) => p.includes(f) && p.includes(g))], [g.dir, true]);
  assert.ok(spreadScrews(model) >= 1);
  assert.equal(screwClashes(model).length, 0);
  assert.ok(Math.hypot(...g.pos.map((x, i) => x - place[i])) < 30);
});
