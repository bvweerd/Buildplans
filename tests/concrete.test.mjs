// The concrete on the shopping list against the footings on the drawing.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { designs, runDesign, search } from '../tools/lib.mjs';

/** Ordered as ready sets of a tube ø200 × 600 with two bags; anything else goes through footings() or postConcrete(). */
const SETS = {
  swingSet: 'ground anchor cast in, the tilt check counts 60 kg per footing', swingPergola: 'ground anchor cast in, the tilt check counts 60 kg per footing',
  playhouse: 'ground anchor cast in', trellis: 'ground anchor cast in, low screen', rainTower: 'set plus the bags of its foot', birdFeeder: 'one light post',
  garageDoors: 'sleeves of the drop bolts', chickenRun: 'light mesh roof, weight checked against the wind', dogRun: 'light mesh roof, weight checked against the wind',
};
const LITRES = { concreteBag: 11.5, concreteFooting: 23, concreteFooting300: 46 };

/** Ordered and drawn concrete in litres; the drawn footings are the round ones of blocks/groundPost.js, their posts taken off. */
function concrete(/** @type {any} */ o, /** @type {any} */ p) {
  const { model } = runDesign(o, p).r;
  const ordered = model.other.reduce((/** @type {number} */ s, /** @type {any} */ a) => s + a.count * (LITRES[/** @type {keyof typeof LITRES} */ (a.id)] ?? 0), 0);
  const drawn = model.otherShapes.filter((/** @type {any} */ c) => c.name === 'Concrete footing' && Math.abs(c.w - c.length) < 1)
    .reduce((/** @type {number} */ s, /** @type {any} */ c) => s + (((Math.PI / 4) * c.w * c.w - 145 * 145) * c.t) / 1e6, 0);
  return { ordered, drawn, sets: model.other.some((/** @type {any} */ a) => a.id === 'concreteFooting') };
}

const all = designs.map((o) => ({ id: o.id, ...concrete(o, {}) }));

test('the concrete ordered fills the holes drawn', () => {
  const short = all.filter((c) => c.ordered < c.drawn).map((c) => `${c.id}: ${Math.round(c.ordered)} of ${Math.round(c.drawn)} l`);
  assert.deepEqual(short, []);
  const windy = concrete(search('outdoorKitchen'), { wind: 'coast' });
  assert.ok(windy.ordered >= windy.drawn);
});

test('ready sets of a tube of 600 mm only where they are enough', () => {
  assert.deepEqual(all.filter((o) => !(o.id in SETS) && o.sets).map((o) => o.id), []);
});

test('wedges for a building are counted together', () => {
  const row = runDesign(search('guestHouse'), {}).r.model.other.find((/** @type {any} */ a) => a.id === 'wedges');
  assert.ok(Number.isInteger(row.count) && !/\d/.test(row.explanation));
});
