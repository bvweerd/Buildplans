// Settings in steps, which settings belong to which part, picking and undo: the logic of the side panel without a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cat, designs, runDesign, search } from '../tools/lib.mjs';
import { defaultParams } from '../configurator/js/calculate.js';
import { bySteps } from '../configurator/js/app/steps.js';
import { Influence } from '../configurator/js/app/influence.js';
import { indexOf, neighbour, partNamesOf, pickedAt, pickThrough } from '../configurator/js/app/selection.js';
import { History } from '../configurator/js/app/history.js';
import { partSections } from '../configurator/js/app/partPanel.js';
import { statusOf } from '../configurator/js/app/tabs/info.js';
import { makeDrawings } from '../configurator/js/output/drawing2d.js';

const measured = (id, params = {}) => {
  const design = search(id), I = new Influence(design, { ...defaultParams(design), ...params }, cat);
  while (I.next());
  return I;
};
const ids = (list) => list.map((p) => p.id);

test('every setting of every design has exactly one place in the steps, with something to see in each step', () => {
  for (const d of designs) {
    const steps = bySteps(d.parameters);
    assert.deepEqual(steps.flatMap((s) => [...ids(s.main), ...ids(s.more)]).sort(), ids(d.parameters).sort(), d.id);
    assert.ok(steps.every((s) => s.main.length), d.id);
  }
});

test('a part gets the settings that change it, the one named after it first', () => {
  const I = measured('coffeeTable');
  assert.equal(I.settingsOf('Leg').own[0].id, 'leg');
  assert.ok(ids(I.settingsOf('Leg').own).includes('height'));
  assert.equal(I.settingsOf('Apron').own[0].id, 'apron');
  assert.ok(ids(I.settingsOf('Top board').own).slice(0, 2).includes('topSection'));
  assert.ok(ids(I.settingsOf('Top board').other).includes('height'), 'the height only moves the top');
  assert.ok(!ids(I.settingsOf('Top board').own).includes('height'));
});

test('length, width and height have a handle that says how far a side moves', () => {
  const h = Object.fromEntries(measured('coffeeTable').handles().map((x) => [x.id, x]));
  assert.deepEqual(Object.keys(h).sort(), ['height', 'length', 'width']);
  assert.ok(Math.abs(h.height.atMax - 1) < 0.01 && Math.abs(h.height.atMin) < 0.01, 'the table stands on the floor');
  assert.ok(Math.abs(h.length.atMin - 0.5) < 0.01 && Math.abs(h.length.atMax - 0.5) < 0.01, 'the table grows on both sides');
});

test('a picked part keeps its name after a change, and is let go when it disappears', () => {
  const o = search('coffeeTable'), a = runDesign(o, {}).model, b = runDesign(o, { length: 1500 }).model, c = runDesign(o, { lowerBoard: false }).model;
  const slat = { name: 'Lower shelf slat', nth: 3 };
  assert.deepEqual(pickedAt(a, indexOf(a, slat)), slat);
  assert.deepEqual(pickedAt(b, indexOf(b, slat)), slat);
  assert.equal(indexOf(c, slat), -1);
});

test('next and previous go round all kinds of parts; pressing again takes the part behind', () => {
  const { model } = runDesign(search('coffeeTable'), {}), n = partNamesOf(model).length, seen = new Set();
  let p = null;
  for (let i = 0; i < n; i++) { p = neighbour(model, p, 1); seen.add(p.name); }
  assert.equal(seen.size, n);
  assert.equal(neighbour(model, neighbour(model, p, 1), -1).name, p.name);
  const first = pickThrough(model, [4, 9], null);
  assert.equal(indexOf(model, first), 4);
  assert.equal(indexOf(model, pickThrough(model, [4, 9], first)), 9);
  assert.equal(pickThrough(model, [], first), null);
});

test('one drag is one undo step', () => {
  const h = new History(); h.clear({ a: 1 });
  for (const a of [2, 3, 4]) h.commit({ a }, 'drag a');
  h.end(); h.commit({ a: 9 });
  assert.deepEqual(h.undo(), { a: 4 }); assert.deepEqual(h.undo(), { a: 1 }); assert.equal(h.undo(), null);
  assert.deepEqual(h.redo(), { a: 4 });
  h.commit({ a: 7 }); assert.equal(h.redo(), null);
});

test('the panel of a part shows every setting once', () => {
  const o = search('coffeeTable'), I = measured('coffeeTable'), { model } = runDesign(o, {});
  for (const { name } of partNamesOf(model)) {
    const all = partSections(I.settingsOf(name), o, model, name).flatMap((s) => [...s.main, ...(s.more ?? [])].map((p) => p.id));
    assert.equal(new Set(all).size, all.length, name);
  }
});

test('the line above the tabs shows the worst news first', () => {
  const at = (id, p) => statusOf(runDesign(search(id), p).r);
  assert.equal(at('coffeeTable', {}).grade, 'ok');
  assert.equal(at('sideTable', { apron: '45x95' }).grade, 'warning');
  assert.equal(at('picnicTable', { length: 1200 }).grade, 'error');
  assert.match(at('cornerLoungeBench', { seatHeight: 450 }).text, /cannot be built: .+/);
});

test('sheets for the screen name their parts; sheets for printing do not', () => {
  const { r, model } = runDesign(search('coffeeTable'), {}), fixed = { currency: { currency: 'SEK', rate: 11 }, date: '2026-01-01' };
  const plain = makeDrawings(r, fixed), pick = makeDrawings(r, { ...fixed, pick: true });
  assert.ok(!plain.join('').includes('data-part'));
  assert.deepEqual(pick.map((s) => s.replace(/ data-part='\d+'/g, '')), plain);
  const found = new Set([...pick[0].matchAll(/data-part='(\d+)'/g)].map((m) => pickedAt(model, Number(m[1])).name));
  assert.ok(found.has('Leg') && found.has('Top board'));
});
