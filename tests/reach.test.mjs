// What a builder runs into on the spot: a screw head behind a part that is already there, a bin that does not pass the sill, a machine
// that the jockey wheel cannot wind off its feet, nuts ordered twice.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { coveredScrews } from '../configurator/js/output/reach.js';
import { makeFasteningList } from '../configurator/js/analysis/lists.js';
import { windUp } from '../configurator/js/blocks/moving.js';
import { cat, designs, runDesign, search } from '../tools/lib.mjs';

// categories that are clean; `node tools/reach.mjs` shows what is left in the others
const CLEAN = ['Yard & outdoor living', 'Seasonal & decoration', 'Kitchen & dining', 'Bathroom & sauna', "Bedroom & kids' room", 'Living room', 'Decks, fences & paths', 'Doors & windows', 'Stairs, walls & floors', 'Kitchen garden', 'Outbuildings', 'Animals', 'Workshop', 'Garden furniture', 'Play', 'Storage'];

test('every screw can be reached in the order of the picture manual', () => {
  const wrong = designs.filter((o) => CLEAN.includes(o.category) || CLEAN_IDS.includes(o.id)).flatMap((o) => coveredScrews(runDesign(o, {}).r).map((c) => `${o.id}: ${c.screw.label} behind ${c.part.name}`));
  assert.deepEqual([...new Set(wrong)], []);
});

test('the bin rolls in under the front sill', () => {
  const heights = { 140: 1070, 190: 1075, 240: 1075, 370: 1100, fourBay: 1110 };
  const run = (/** @type {any} */ p, /** @type {number} */ h) => {
    const sill = runDesign(search('binStore'), p).r.model.parts.find((/** @type {any} */ d) => d.name === 'Front sill');
    assert.ok(sill._bb[2][0] >= h + 20, `${JSON.stringify(p)}: sill at ${sill._bb[2][0]}, bin ${h}`);
  };
  for (const [type, h] of Object.entries(heights)) run({ type }, h);
  for (const ownH of [900, 1000, 1200]) run({ type: 'own', ownH }, ownH);
});

test('the jockey wheel winds the log splitter off its rear feet', () => {
  assert.ok(windUp({ gap: 15, back: 25, reach: 1200, wind: 200 }).free < 0);          // as it was: the axle right behind the feet
  for (const force of ['7', '10']) for (const log of ['400', '500', '600']) {
    const { model } = runDesign(search('logSplitter'), { force, log });
    assert.deepEqual(model.messages.filter((/** @type {any} */ m) => m.code === 'moving.wind'), [], `${force} t, ${log} mm`);
    assert.ok(model.info.some((/** @type {any} */ q) => q.label === 'Winding it up'));
  }
});

test('a bolt with its own nut (handle nut, knob) gets no second nut in the list', () => {
  const bolt = { kind: 'bolt', d: 8, L: 100, mat: 'galvanised', hole: 9, label: 'test' };
  const nuts = (/** @type {any[]} */ f) => makeFasteningList(f, cat).filter((/** @type {any} */ l) => /^Nut /.test(l.name)).reduce((/** @type {number} */ n, /** @type {any} */ l) => n + l.count, 0);
  assert.equal(nuts([bolt, { ...bolt, nut: false }]), 1);
});
