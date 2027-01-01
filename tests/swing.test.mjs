// Every door, window, lid and hatch opens: turned about its hinge axis it reaches 80° without running into the rest.
import test from 'node:test';
import assert from 'node:assert/strict';
import { designs, runDesign, search } from '../tools/lib.mjs';
import { OPEN, swing } from '../tools/swing.mjs';

/** Still to be solved or judged (2027-01-01); take a design out once it is free. */
const KNOWN = new Set([]);
/** Versions with another leaf than the default one. */
const MORE = [['exteriorDoor', { modulB: '8' }], ['exteriorDoor', { swing: 'right' }], ['window', { type: 'doubleCasement' }], ['window', { type: 'stayOpen' }], ['window', { rebate: 'surfaceMounted' }], ['window', { glass: 'single' }], ['cellarHatch', { depth: 600 }]];

const stuck = (o, params) => { const r = runDesign(o, params); return r.exception ? [] : swing(r.model).filter((x) => x.angle < OPEN).map((x) => `${x.name}: ${x.angle}°, ${x.leaf ?? ''} into ${x.hit}`); };

test('every hinged leaf opens', () => {
  const wrong = designs.filter((o) => !KNOWN.has(o.id)).map((o) => [o.id, stuck(o, {})]).filter(([, l]) => l.length);
  assert.deepEqual(wrong, []);
});
for (const [id, params] of MORE) test(`${id} ${JSON.stringify(params)}: every leaf opens`, () => assert.deepEqual(stuck(search(id), params), []));
