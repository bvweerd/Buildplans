// What a drawing does not show: can it be made and does it turn. Lids that lie level with the board beside them hang on a hinge at the
// top of the joint, and the picture manual keeps the order of the text steps (tests/glueUp.test.mjs: whether the glue-up is possible).
import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import { designs, runDesign } from '../tools/lib.mjs';
import { inside } from '../configurator/js/core/geo.js';
import { makeSteps } from '../configurator/js/output/manual.js';

/** Hinges below the top of a joint that are right. */
const LOW_PIN = {
  foldDownBench: 'the top folds down', sewingTable: 'the leaf folds down', dropLeafTable: 'the leaves fold down', wallFoldingTable: 'the top folds down',
  kamadoHut: 'hatch in an upright wall, hinged to the beam above it',
};

/** Depth of the pin under the top of a joint with timber on both sides; 0 when there is no such joint. */
function depthInJoint(model, e) {
  const [x, y, z] = e.pin, across = [-e.hingeAxis[1], e.hingeAxis[0], 0], woods = model.parts;
  const at = (s, h) => woods.some((d) => inside(d, [x + s * 6 * across[0], y + s * 6 * across[1], z + h], 0));
  let depth = 0;
  for (let h = 4; h <= 40 && at(-1, h) && at(1, h); h += 2) depth = h;
  return depth;
}

/** Order that the text steps give as well: part names, first to last. */
const ORDER = {
  dressUpWardrobe: ['Partition', 'Mirror panel', 'Bottom', 'Side', 'Top'],
  radiatorBench: ['Front rail', 'Side rail', 'Slat', 'Seat slat'],
  blanketChest: ['Post', 'Bottom', 'Bearer', 'Rear strip', 'Lid board'],
  loftHatch: ['Short wall', 'Long wall', 'Long rim', 'Lid underside', 'Long architrave'],
  growingDesk: ['Post', 'Stretcher', 'Side apron', 'Long apron', 'Top board'],
};

const found = { jams: new Set(), hinges: 0, steps: new Map() };
before(() => {
  for (const d of designs) {
    const { r, model } = runDesign(d);
    if (!model || model.aborted) continue;
    for (const e of model.hardwareItems ?? []) {
      if (!e.hingeAxis || Math.abs(e.hingeAxis[2]) > 0.1) continue;
      found.hinges++;
      const depth = depthInJoint(model, e);
      if (depth && !LOW_PIN[d.id]) found.jams.add(`${d.id}: ${e.explanation}: pin ${depth} mm under the top of the joint`);
    }
    if (ORDER[d.id]) found.steps.set(d.id, makeSteps(r));
  }
});

test('no lid hangs on a hinge under a level joint: it jams after a few degrees', () => {
  assert.ok(found.hinges > 20, `only ${found.hinges} horizontal hinges seen`);
  assert.deepEqual([...found.jams], []);
});

test('pictures and text steps have the same order', () => {
  for (const [id, names] of Object.entries(ORDER)) {
    const steps = found.steps.get(id), at = names.map((n) => steps.findIndex((s) => s.kind !== 'place' && s.parts.some((d) => d.name === n)));
    assert.ok(at.every((v, i) => v >= 0 && (i === 0 || v >= at[i - 1])), `${id}: ${names.map((n, i) => `${n} ${at[i]}`).join(', ')}`);
  }
});
