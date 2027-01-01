// Matching furniture: the style lands on every piece that has the setting, and never makes one weaker or impossible.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PIECES, LEGS, APRONS, cleanStyle, dress, styleOf } from '../configurator/js/app/style/style.js';
import { calculate, cat, designs } from '../tools/lib.mjs';

const get = (id) => designs.find((d) => d.id === id);
const on = (id, style, params = {}) => dress(get(id), params, style, cat, (p) => calculate(get(id), p, cat));
const errors = (o, p) => calculate(o, p, cat).model.messages.filter((m) => m.type === 'error').map((m) => m.text);

test('every piece exists and takes the finish', () => {
  for (const id of PIECES) { assert.ok(get(id), id); assert.equal(on(id, { finish: 'lacquer' }).params.finish, 'lacquer', id); }
});

test('the sizes of the style are sizes of the designs', () => {
  const p = (id) => get('diningTable').parameters.find((x) => x.id === id).options.map((o) => o.value);
  assert.deepEqual([p('leg'), p('apron')], [LEGS, APRONS]);
});

test('thin legs and a low apron: thicker where the piece needs it, no new errors', () => {
  const style = { leg: '45x45', apron: '21x43' };
  assert.deepEqual(on('sideTable', style).swaps, []);
  for (const id of ['diningTable', 'diningBench', 'hallBench', 'desk', 'stool']) {
    const r = on(id, style);
    assert.deepEqual(errors(get(id), r.params), [], id);
    if (['diningTable', 'diningBench'].includes(id)) assert.ok(r.swaps.length, id);
  }
  assert.deepEqual(errors(get('stool'), on('stool', { leg: '95x95' }).params), []);
});

test('handles only where there are doors or drawers, everything else stays', () => {
  const r = on('sideboard', { leg: '70x70', pulls: 'wood' }, { width: 1400 });
  assert.deepEqual([r.params.pulls, r.params.width, r.used], ['wood', 1400, ['pulls']]);
  assert.deepEqual(on('bookcase', { pulls: 'wood' }).used, []);
  assert.equal(on('gardenTable', { finish: 'furnitureOil' }).params.finish, get('gardenTable').parameters.find((p) => p.id === 'finish').defaultValue, 'an indoor finish does not go outdoors');
});

test('the style of a design, and only known values from storage', () => {
  assert.deepEqual(styleOf(get('sideTable'), { leg: '70x70' }, cat), { leg: '70x70', apron: '21x69', finish: 'furnitureOil' });
  assert.deepEqual(cleanStyle({ leg: '1x1', pulls: 'knob', x: 1 }, cat), { pulls: 'knob' });
  assert.deepEqual(cleanStyle(null, cat), {});
});
