// What came out of the safety review: seats that do not tip sideways, a tower that is not rebuilt with an opening to get stuck in,
// a lounger that holds someone on the top end, wall bars without a trap.
import test from 'node:test';
import assert from 'node:assert/strict';
import { designs, runDesign, search } from '../tools/lib.mjs';
import { BODY } from '../configurator/js/blocks/openings.js';

const SEATS = ['stool', 'outdoorStool', 'footstool', 'backlessGardenBench', 'diningBench', 'hallBench', 'scaffoldBench', 'bathroomStool', 'firePitBench', 'workshopStool', 'barStool'];
const limit = (o, id, end) => o.parameters.find((x) => x.id === id)[end];

for (const id of SEATS) test(`${id}: does not tip sideways, the smallest and highest one neither`, () => {
  const o = search(id);
  for (const overhang of [undefined, limit(o, 'overhang', 'max')]) for (const small of [false, true]) {
    const p = { ...(small ? { length: limit(o, 'length', 'min'), width: limit(o, 'width', 'min'), height: limit(o, 'height', 'max') } : {}), ...(overhang === undefined ? {} : { overhang }) };
    const { model } = runDesign(o, p);
    if (model.aborted && (small || overhang !== undefined)) continue;   // too small for these legs: an error, no drawing
    assert.ok(model.tiltCases.some((t) => /leaning over the edge/.test(t.name)));
    const wrong = model.messages.filter((m) => m.type !== 'info' && /tip/i.test(m.text) && m.code !== 'adjusted').map((m) => m.text);
    assert.deepEqual(wrong, [], JSON.stringify(p));
    if (!small && overhang === undefined) assert.ok(!model.messages.some((m) => /tips over too easily/.test(m.text)), 'the default stays as it is');
  }
});

test('learning tower: nobody is told to move the platform', () => {
  const o = search('learningTower'), { model } = runDesign(o, {});
  assert.ok(!/bolt the platform lower\.|lower it as/.test(JSON.stringify([model.messages, model.steps, o.parameters])));
});

test('sun lounger: the battens hold someone on the top end in every position', () => {
  const o = search('sunLounger');
  for (const backLength of [650, 700, 750, 800]) for (const backPosition of ['0', '20', '40', '60']) {
    const { model } = runDesign(o, { backLength, backPosition });
    assert.deepEqual(model.messages.filter((m) => m.type === 'error').map((m) => m.text), [], `${backLength} ${backPosition}`);
    assert.equal(model.parts.filter((d) => d.name === 'Position batten').length, 3);
  }
});

test('wall bars: no opening between the bars or under them in which a body passes', () => {
  for (const height of [1800, 2000, 2300, 2500]) {
    const { model } = runDesign(designs.find((d) => d.id === 'wallBars'), { height });
    const zs = model.parts.filter((d) => d.name === 'Bar').map((d) => d.middle[2]).sort((a, b) => a - b);
    for (const [i, z] of zs.entries()) assert.ok(z - 22.5 - (i ? zs[i - 1] + 22.5 : 0) < BODY, `${height}: ${z}`);
  }
});
