// Screws bite at least 4·d in the timber behind the part under their head, 3·d in a board (analysis/screwBite.js), at the
// defaults of every design. The fixture lists the designs that still have such screws: a new one fails, and so does one that
// has been mended but is still on the list, so the list only shrinks.
//   node --test tests/screwBite.test.mjs     (which screws: node tools/shortbites.mjs)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { designs, runDesign } from '../tools/lib.mjs';
import { biteNeeded, shortBites } from '../configurator/js/analysis/screwBite.js';

const known = JSON.parse(fs.readFileSync(new URL('./fixtures/short-bites.json', import.meta.url), 'utf8'));

test('bite by diameter and thickness', () => {
  assert.equal(biteNeeded(5, 45), 20);
  assert.equal(biteNeeded(4, 22), 12);
  assert.equal(biteNeeded(5, 18), 12);   // no deeper than 6 mm below the other face
});

test('screws that hold too little: only the known designs', () => {
  const only = process.env.ONLY?.split(','), found = [];
  for (const d of designs) {
    if (only && !only.includes(d.id)) continue;
    const { model, exception } = runDesign(d, {});
    if (!exception && shortBites(model).length) found.push(d.id);   // an exception is reported by tools/check.mjs
  }
  assert.deepEqual(found.sort(), known.filter((/** @type {string} */ id) => !only || only.includes(id)).sort());
});
