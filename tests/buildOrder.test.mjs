// The picture manual (makeSteps) gives an order in which every screw can still be driven: nothing that is already there lies
// in front of its head. Designs join this list once their order has been worked out.
import test from 'node:test';
import assert from 'node:assert/strict';
import { designs, runDesign } from '../tools/lib.mjs';
import { makeSteps } from '../configurator/js/output/manual.js';
import { coveredScrews } from '../configurator/js/output/reach.js';

const DESIGNS = ['owlBox', 'swallowLedge', 'squirrelFeeder', 'raisedDogFeeder', 'drawerDivider', 'knifeBlock', 'dishRack', 'bikeRepairStand', 'panelClampTable', 'drillingJig'];
test('every screw can be reached at the moment of its step', () => {
  const wrong = DESIGNS.flatMap((id) => coveredScrews(runDesign(designs.find((d) => d.id === id), {}).r).map((c) => `${id}: ${c.screw.label} behind ${c.part.name}`));
  assert.deepEqual(wrong, []);
});

/** Kinds of parts that have to be there before others: [design, first, then]. */
const ORDER = [
  ['drawerDivider', 'Partition', 'Side slat'], ['dishRack', 'Slat', 'End board'],            // dowels in two directions: the sides close the frame
  ['owlBox', 'Hanging batten', 'Side board'], ['owlBox', 'Ladder lath', 'Side board'], ['owlBox', 'Floor board', 'Corner post'],
  ['panelClampTable', 'Stop', 'Upper beam'], ['panelClampTable', 'Long rail', 'Lower beam'],
  ['raisedDogFeeder', 'Short apron', 'Long apron'], ['raisedDogFeeder', 'Corner cleat', 'Top board'],
];
test('parts that close something off come after what goes inside', () => {
  for (const [id, first, then] of ORDER) {
    const steps = makeSteps(runDesign(designs.find((d) => d.id === id), {}).r).filter((s) => s.kind !== 'place' && s.kind !== 'hardware');
    const at = (/** @type {string} */ name) => steps.map((s, i) => (s.parts.some((d) => d.name === name) ? i : -1)).filter((i) => i >= 0);
    assert.ok(at(first).length && at(then).length, `${id}: ${first} or ${then} is not in the steps`);
    assert.ok(Math.max(...at(first)) < Math.min(...at(then)), `${id}: ${first} has to come before ${then}`);
  }
});

test('the repair stand opens wide enough for a seat post and the clamping table reaches every panel width', () => {
  const parts = (/** @type {string} */ id) => runDesign(designs.find((d) => d.id === id), {}).r.model;
  const span = (d, i) => { const v = [...d.lower, ...d.upper].map((p) => p[i]); return [Math.min(...v), Math.max(...v)]; };
  const arm = (/** @type {string} */ name) => span(parts('bikeRepairStand').parts.find((d) => d.name === name), 1);
  assert.ok(arm('Fixed arm')[0] - arm('Loose arm')[1] >= 40, 'the arms do not open 40 mm');
  const m = parts('panelClampTable'), pins = m.holes.filter((h) => /pin/.test(h.label)), xs = pins[0].pos[0], row = pins.filter((h) => h.pos[0] === xs).map((h) => h.pos[1]).sort((a, c) => a - c);
  // each pair of wedges may slide 100 mm along each other, either way: 80 mm of contact stays
  const one = m.parts.find((d) => d.name === 'Wedge'), [x0, x1] = span(one, 0), [y0, y1] = span(one, 1), pack = span(m.parts.find((d) => d.name === 'Packing strip'), 1);
  const range = (2 * 100 * (y1 - y0 - 11)) / (x1 - x0), reach = range + pack[1] - pack[0];   // 11 mm = the thin end
  assert.ok(reach >= row[1] - row[0], `wedges and packing strip bridge ${reach} mm, the holes are ${row[1] - row[0]} mm apart`);
  for (const h of pins) assert.ok(h.L < 70, 'a hole for a pin goes through the beam');
});
