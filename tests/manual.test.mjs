// The assembly manual counts hardware as the shopping list does: a bracket with two leaves is one, drawer runners go per pair.
import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import { designs, runDesign } from '../tools/lib.mjs';
import { GROUND_FIXINGS } from '../configurator/js/core/model.js';
import { add, inside, mul } from '../configurator/js/core/geo.js';
import { hardwareTally, makeSteps } from '../configurator/js/output/manual.js';

/** Hardware that the shopping list counts in another unit than the places on the drawing. */
const EXCEPTIONS = {
  tableRunner: 'one runner per side: the fixed member and both moving members each have their own place',
  feltPads: 'strips cut from a sheet: the list counts sheets',
  bracing: 'strips cut from a roll: the list counts rolls',
  rollTube: 'the list counts metres',
  mirrorSheet: 'the list counts m²',
  mortiseLock: 'one lock set: case, faceplate, two handles and strike plate each have their own place',
  rimLock: 'one lock set: case, faceplate, two handles and strike plate each have their own place',
};
/** Settings with hardware that the defaults do not have. */
const MORE = { polytunnel: [{ width: 6000 }], 'polytunnel-gothic': [{ width: 6000 }] };
const PAIRED = ['drawerRunner', 'windowHinge', 'lidStay'];

const count = { wrong: [], used: new Set(), pairs: new Set(), seen: 0 }, ground = { wrong: new Set(), seen: 0 };

/** Hardware per article: places in the manual against the shopping list. */
function counts(d, r, steps) {
  const m = r.model, labels = new Map(), manual = new Map();
  for (const e of m.hardwareItems ?? []) (labels.get(e.id) ?? labels.set(e.id, new Set()).get(e.id)).add(e.label);
  for (const s of steps) for (const [label, { n, pair }] of hardwareTally(m, s.hardware)) {
    manual.set(label, (manual.get(label) ?? 0) + n);
    if (pair) count.pairs.add([...labels].find(([, l]) => l.has(label))[0]);
  }
  for (const [id, ls] of labels) {
    const list = m.other.find((o) => o.id === id)?.count ?? 0, n = [...ls].reduce((t, l) => t + (manual.get(l) ?? 0), 0);
    count.seen++;
    if (EXCEPTIONS[id]) { if (n !== list) count.used.add(id); if (!n) count.wrong.push(`${d.id}: ${id} is not in the manual`); }
    else if (m.cat.fix.hardware[id]?.unit === 'pair' && m.hardwareItems.filter((e) => e.id === id).length !== 2 * list) count.wrong.push(`${d.id}: ${id} is sold per pair: ${list} on the shopping list for ${m.hardwareItems.filter((e) => e.id === id).length} places`);
    else if (n !== list) count.wrong.push(`${d.id}: ${id}: ${n} in the manual, ${list} on the shopping list`);
  }
}

/** Fixings to the ground: in the step of the part they hold. */
function fixings(d, r, steps) {
  for (const e of r.model.hardwareItems ?? []) {
    if (!GROUND_FIXINGS.has(e.id)) continue;
    const held = r.model.parts.find((q) => inside(q, add(e.pos, mul(e.n, -4)), 0)), step = steps.find((s) => s.hardware?.includes(e.part));
    ground.seen++;
    if (!held) ground.wrong.add(`${d.id}: ${e.label} holds no part`);
    else if (!step?.parts.includes(held)) ground.wrong.add(`${d.id}: ${e.label} under ${held.name} is fitted in the step "${step?.name}"`);
  }
}

before(() => {
  for (const d of designs) for (const p of [{}, ...(MORE[d.id] ?? [])]) {
    const { r } = runDesign(d, p);
    if (!r.model.hardwareItems?.length) continue;
    const steps = makeSteps(r);
    counts(d, r, steps); fixings(d, r, steps);
  }
});

test('the steps of the manual count as much hardware as the shopping list', () => {
  assert.ok(count.seen > 100, 'hardly any hardware found');
  assert.deepEqual(count.wrong, []);
  assert.deepEqual(Object.keys(EXCEPTIONS).filter((id) => !count.used.has(id)), [], 'exceptions that are no longer needed');
  assert.deepEqual(PAIRED.filter((id) => !count.pairs.has(id)), [], 'sold per pair, but not named a pair in the manual');
});

test('a ground anchor or post base is fitted in the step of the part it holds', () => {
  assert.ok(ground.seen > 20, 'hardly any fixing to the ground found');
  assert.deepEqual([...ground.wrong], []);
});
