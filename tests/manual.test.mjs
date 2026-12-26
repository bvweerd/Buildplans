// The assembly manual counts hardware as the shopping list does: a bracket with two leaves is one bracket.
import test from 'node:test';
import assert from 'node:assert/strict';
import { designs, runDesign } from '../tools/lib.mjs';
import { hardwareTally, makeSteps } from '../configurator/js/output/manual.js';

test('the steps of the manual count as many angle brackets as the shopping list', () => {
  let seen = 0;
  for (const d of designs) {
    const { r } = runDesign(d, {}), m = r.model;
    const labels = new Set((m.hardwareItems ?? []).filter((e) => /^bracket\d+$/.test(e.id)).map((e) => e.label));
    if (!labels.size) continue;
    const list = m.other.filter((o) => /^bracket\d+$/.test(o.id)).reduce((s, o) => s + o.count, 0);
    let manual = 0;
    for (const s of makeSteps(r)) for (const [label, n] of hardwareTally(m, s.hardware)) if (labels.has(label)) manual += n;
    assert.equal(manual, list, `${d.id}: the manual counts ${manual} angle brackets, the shopping list ${list}`);
    seen++;
  }
  assert.ok(seen > 0, 'no design with an angle bracket');
});
