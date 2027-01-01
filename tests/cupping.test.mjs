// A board of 70 mm or wider gets two screws where it crosses a support, so it cannot cup (analysis/cupping.js), at the defaults.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { designs, runDesign } from '../tools/lib.mjs';
import { singleScrews } from '../configurator/js/analysis/cupping.js';

/** One screw is right here, and why. */
const FINE = [
  ['loungeChair', /^arm support–armrest/],                   // the support is a brace: the leg beside it holds the armrest flat
  ['walkInCloset', /^corner rail–board/],                     // the other edge lies on the cross rail, where the diagonal leaves the board
];

test('a wide board has two screws per crossing', () => {
  const only = process.env.ONLY?.split(','), found = new Set();
  for (const d of designs) {
    if (only && !only.includes(d.id)) continue;
    const { model, exception } = runDesign(d, {});
    if (exception) continue;                                  // reported by tools/check.mjs
    for (const { board, support, screw } of singleScrews(model)) {
      if (!FINE.some(([id, label]) => id === d.id && /** @type {RegExp} */ (label).test(screw.label))) found.add(`${d.id}: ${board.name} on ${support.name} (${screw.label})`);
    }
  }
  assert.deepEqual([...found], []);
});
