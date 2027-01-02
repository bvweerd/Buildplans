// Screws and bolts that stand outdoors: stainless or hot-dip galvanised, never the electro-galvanised ones for indoors, whatever
// kind of screw it is; stainless in the hot room of a sauna.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cat, designs, runDesign, search } from '../tools/lib.mjs';

/** Stand in an unheated, damp building or in moist air: to be treated as outdoors. */
const DAMP = ['horseStable', 'poultryTable', 'threshingBox', 'winnower', 'threshingMachine', 'grainDryer', 'rootCutter', 'grainDehuller', 'brooder', 'incubator', 'saddleRack'];

test('outdoors every fastening is stainless or hot-dip galvanised', () => {
  const wrong = new Map();
  for (const d of designs.filter((o) => o.outside || DAMP.includes(o.id))) {
    const offered = d.parameters.find((/** @type {any} */ q) => q.id === 'fixMat')?.options ?? [];
    for (const o of offered) assert.ok(cat.fix.materials[o.value]?.outside, `${d.id} offers ${o.value}`);
    for (const f of runDesign(d, {}).model.fastening) if (!cat.fix.materials[f.mat]?.outside) wrong.set(d.id, `${f.type ?? f.kind} × ${f.L} ${f.mat}: ${f.label}`);
  }
  assert.deepEqual([...wrong], []);
});

test('stainless in the hot room of the sauna', () => {
  for (const d of designs.filter((o) => /sauna/i.test(o.id))) {
    const hot = runDesign(d, {}).model.fastening.filter((/** @type {any} */ f) => /panel–batten|reveal|wall batten|ceiling batten|slat|bench|joist–.*leg/.test(f.label));
    assert.deepEqual([...new Set(hot.filter((/** @type {any} */ f) => !f.mat.startsWith('stainless')).map((/** @type {any} */ f) => `${d.id}: ${f.label} ${f.mat}`))], []);
  }
  assert.ok(search('saunaHouse'));
});
