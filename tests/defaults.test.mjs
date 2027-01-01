// A design opens without a technical warning: at its default settings nothing bends too far, tips over too easily or is refused
// by the checks. Safety advice (code 'design') and limits that other settings run into are fine.
//   node --test tests/defaults.test.mjs     (one design: ONLY=shed node --test …)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { designs, runDesign } from '../tools/lib.mjs';

test('no design has a strength, tipping or check warning at its default settings', () => {
  const found = [], only = process.env.ONLY?.split(',');
  for (const d of designs) {
    if (only && !only.includes(d.id)) continue;
    const { messages, exception } = runDesign(d, {});
    if (exception) continue;   // reported by tools/check.mjs
    for (const m of messages) if (m.type !== 'info' && /^(strength|stability|verify)\./.test(m.code ?? '')) found.push(`${d.id}: ${m.text}`);
  }
  assert.deepEqual(found, []);
});
