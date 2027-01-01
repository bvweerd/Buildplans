// A bolt and what crosses it (rule 13 of analysis/verify.js) and the safety net that moves a screw aside.
//   node --test tests/clashes.test.mjs     (list for all designs: node tools/clashes.mjs)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boltClashes } from '../configurator/js/analysis/verify.js';
import { clearBolts } from '../configurator/js/analysis/corrections.js';
import { lineDistance } from '../configurator/js/core/geo.js';
import { runDesign, search } from '../tools/lib.mjs';

test('distance between two line pieces', () => {
  assert.equal(lineDistance([0, 0, 0], [1, 0, 0], 100, [50, -50, 7], [0, 1, 0], 100), 7);       // crossing
  assert.equal(lineDistance([0, 0, 0], [1, 0, 0], 100, [20, 5, 0], [1, 0, 0], 30), 5);          // parallel
  assert.equal(lineDistance([0, 0, 0], [1, 0, 0], 100, [110, 0, 0], [1, 0, 0], 30), 10);        // in line, 10 apart
});

test('a screw put through a bolt is found and moves aside', () => {
  const { model } = runDesign(search('tableTennisTable'), {});
  assert.equal(boltClashes(model).length, 0);
  const screw = model.fastening.find((f) => f.label === 'low cross rail–leg'), z = screw.pos[2];
  screw.pos = [screw.pos[0], screw.pos[1], z - 13];          // at the height of the lower bolt
  assert.ok(boltClashes(model).some((c) => c.other === screw));
  assert.equal(clearBolts(model), 1);
  assert.equal(boltClashes(model).length, 0);
});
