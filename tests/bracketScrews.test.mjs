// Angle brackets and footing anchors come without screws: analysis/bracketScrews.js puts these on the list, a design never does.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { ROOT, designs, runDesign } from '../tools/lib.mjs';

const SCREWS = { anchorBolt: 100, anchorBolt25: 25, bracketScrew16: 25 };

test('the screws of the brackets are on the shopping list', () => {
  for (const id of ['canoeRack', 'saunaBench', 'offcutRack', 'binStore', 'pergola', 'trellis', 'jetty']) {
    const { model } = runDesign(designs.find((d) => d.id === id), {}).r;
    const needed = (model.hardwareItems ?? []).filter((h) => !h.base).reduce((n, h) => n + (model.cat.fix.hardware[h.id]?.screws ?? 0), 0);
    const listed = model.other.reduce((n, x) => n + (SCREWS[x.id] ?? 0) * x.count, 0);
    assert.ok(needed > 0 && listed >= needed, `${id}: ${needed} screws, ${listed} on the list`);
  }
});

test('no design lists them itself', () => {
  const dirs = ['blocks', 'designs'].map((d) => `${ROOT}/configurator/js/${d}`);
  for (const dir of dirs) for (const f of fs.readdirSync(dir, { recursive: true })) {
    if (!String(f).endsWith('.js')) continue;
    assert.doesNotMatch(fs.readFileSync(`${dir}/${f}`, 'utf8'), /article\('(anchorBolt(25)?|bracketScrew16)'/, String(f));
  }
});
