// The picture manual follows the order in which a design makes its parts. Here the pairs that only go together one way round: the
// first part has to be in an earlier step than the second, or a screw, a glue joint or a sliding part cannot be reached any more.
//   node --test tests/stepOrder.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { designs, runDesign } from '../tools/lib.mjs';
import { makeSteps } from '../configurator/js/output/manual.js';

/** design → [part, part that comes later] */
const FIRST = {
  speakerStand: [['Side board', 'Foot plate'], ['Foot plate', 'Top plate']],
  guitarRack: [['Top rail', 'Peg (round rod ø27)'], ['Peg (round rod ø27)', 'Side'], ['Body rail', 'Side']],
  keyboardStand: [['Top beam', 'Upper back board']],
  cajon: [['Corner lath', 'Bottom'], ['Corner lath', 'Seat'], ['Snare lath', 'Front (tapa)'], ['Back', 'Front (tapa)']],
  musicStand: [['Spacer', 'Slide'], ['Cheek', 'Carrier board'], ['Carrier board', 'Desk']],
  canopyDaybed: [['Long cleat', 'Slat'], ['End cleat', 'End slat'], ['Slat', 'Long plate']],
  extendingGardenTable: [['Guide rail', 'Long rail'], ['Batten', 'Top board'], ['Top board', 'Bearer'], ['Bearer', 'Stop block']],
  cinemaScreen: [['Post', 'Lower rail'], ['Lower rail', 'Top rail']],
  windscreenOnWheels: [['Planter bottom board', 'Bearer'], ['Bearer', 'Screen post'], ['Screen post', 'Capping rail']],
};

test('parts that go together one way round are in that order in the manual', () => {
  const wrong = [];
  for (const [id, pairs] of Object.entries(FIRST)) {
    const design = designs.find((d) => d.id === id);
    assert.ok(design, `${id}: no such design`);
    const steps = makeSteps(runDesign(design, {}).r).filter((s) => s.kind !== 'hardware'), of = (name) => steps.flatMap((s, i) => (s.parts.some((d) => d.name === name) ? [i] : []));
    for (const [a, c] of pairs) {
      const first = of(a), later = of(c);
      if (!first.length || !later.length) wrong.push(`${id}: no step with ${first.length ? c : a}`);
      else if (first.at(-1) >= later[0]) wrong.push(`${id}: ${a} (step ${first.at(-1) + 1}) has to come before ${c} (step ${later[0] + 1})`);
    }
  }
  assert.deepEqual(wrong, []);
});

test('a bolt with a wing nut, star knob or eye nut does not buy a hexagonal nut as well', () => {
  for (const id of ['cinemaScreen', 'musicStand']) {
    const { r } = runDesign(designs.find((d) => d.id === id), {});
    const names = r.fastening.map((e) => e.name);
    assert.ok(names.some((n) => /^Washer M8/.test(n)), `${id}: no washers`);
    assert.ok(!names.some((n) => /^Nut M8/.test(n)), `${id}: ordinary nuts beside its own`);
  }
});
