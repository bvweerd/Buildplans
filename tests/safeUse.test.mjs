// What a user must be able to do alone: lift a full worm tray, get out of the parcel box.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runDesign, search } from '../tools/lib.mjs';

test('one person lifts a full tray of the worm bin', () => {
  for (const household of ['small', 'family']) for (const trays of [2, 5]) {
    const { model } = runDesign(search('wormBin'), { household, trays });
    const kg = Number(/± (\d+) kg/.exec(String(model.info.find((/** @type {any} */ q) => q.label === 'Full tray')?.value))?.[1]);
    assert.ok(kg <= 20, `${household}: ${kg} kg`);
  }
});

test('the parcel box opens from inside, and nothing locks it from outside only', () => {
  for (const width of [600, 700, 900]) {
    const { model } = runDesign(search('parcelBox'), { width });
    const ids = [...model.hardwareItems.map((/** @type {any} */ h) => h.id), ...model.other.map((/** @type {any} */ a) => a.id)];
    assert.ok(ids.includes('nightLatch'));
    assert.ok(!ids.some((/** @type {string} */ id) => ['hasp', 'padlock', 'towerBolt'].includes(id)));
  }
});
