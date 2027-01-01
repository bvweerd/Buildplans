// Every design places its own screws: at its default settings analysis/corrections.js (second screw per crossing, no heads in
// visible faces, clear of the bolts) finds nothing left to do. Those corrections are only a safety net for other settings.
//   node --test tests/corrections.test.mjs     (which screws: node tools/corrections.mjs --labels)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { designs, runDesign } from '../tools/lib.mjs';

test('no design leans on the corrections at its default settings', () => {
  const leaning = [], only = process.env.ONLY?.split(',');
  for (const d of designs) {
    if (only && !only.includes(d.id)) continue;
    const { model, exception } = runDesign(d, {});
    if (exception) continue;   // reported by tools/check.mjs
    const n = (model.doubled ?? 0) + (model.moved ?? 0) + Object.values(model.hidden ?? {}).reduce((s, v) => s + v, 0);
    if (n) leaning.push(`${d.id}: ${model.doubled ?? 0} screws added, ${model.moved ?? 0} moved, ${JSON.stringify(model.hidden ?? {})}`);
  }
  assert.deepEqual(leaning, []);
});
