// Play ladders (EN 71-8): no opening between 89 and 230 mm where a head sticks, rungs at most 310 mm apart, at every platform height.
import test from 'node:test';
import assert from 'node:assert/strict';
import { runDesign, search } from '../tools/lib.mjs';

/** Every height on offer: the steps of a number, or the options of a choice. */
const heights = (/** @type {any} */ q) => q.options ? q.options.map((/** @type {any} */ o) => o.value) : Array.from({ length: Math.round((q.max - q.min) / 10) + 1 }, (_, i) => q.min + 10 * i);

for (const id of ['climbingTower', 'treeHouse']) test(`${id}: safe rungs at every height, and the text says what is drawn`, () => {
  const d = search(id), asked = heights(d.parameters.find((/** @type {any} */ q) => q.id === 'platform'));
  assert.ok(asked.length > 1);
  for (const platform of asked) {
    const { model: m } = runDesign(d, { platform });
    const z = m.parts.filter((/** @type {any} */ p) => p.name === 'Rung').map((/** @type {any} */ p) => p._bb[2]).sort((/** @type {number[]} */ a, /** @type {number[]} */ b) => a[0] - b[0]);
    const deck = Math.max(...m.parts.filter((/** @type {any} */ p) => p.name === 'Deck board').map((/** @type {any} */ p) => p._bb[2][1]));
    const gaps = z.map((/** @type {number[]} */ [lo], /** @type {number} */ i) => lo - (i ? z[i - 1][1] : 0)), steps = [...z.map((/** @type {number[]} */ q) => q[1]), deck].map((top, i, all) => top - (i ? all[i - 1] : 0));
    assert.ok(z.length >= 2 && gaps.every((/** @type {number} */ g) => g > 230), `${platform}: clear ${gaps.map(Math.round)}`);
    assert.ok(steps.every((s) => s <= 310.5), `${platform}: steps ${steps.map(Math.round)}`);
    const text = m.info.find((/** @type {any} */ q) => q.label === 'Ladder').value;
    assert.match(String(text), new RegExp(`^${z.length} rungs, ${Math.round(steps[1])} mm apart .* ${Math.round(steps[1] - 45)} mm clear`));
  }
});
