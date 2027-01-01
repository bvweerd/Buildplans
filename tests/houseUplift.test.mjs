// A timber house in a storm: uplift on its footings, the links from truss to stud, and everything that holds it on the shopping list.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BRACKET, houseUplift, STUD_END } from '../configurator/js/core/loads.js';
import { runDesign, search } from '../tools/lib.mjs';

const near = (a, b, e = 0.01) => assert.ok(Math.abs(a - b) < e, `${a} ≈ ${b}`);
const info = (m, label) => String(m.info.find((i) => i.label === label).value);
const brackets = (m, re) => m.hardwareItems.filter((h) => re.test(h.explanation ?? '')).length / 2;   // both legs are drawn
const lifted = (m) => +(info(m, 'Footings').match(/lifts up to ([\d.]+)/)?.[1] ?? 0);

test('uplift on the windward row, by hand', () => {
  // q = 1.5 · 1 · 4 = 6; tipping 6 (1.3 · 2.5²/2 + 0.5 · 0.5 · 2.75) = 28.5; up 6 (0.7 · 3 · 2/2 + 0.6 · 0.25 · 2.125) = 14.51
  near(houseUplift({ qp: 1, L: 4, D: 2.5, ov: 0.25, lever: 2, zTop: 2.5, rise: 0.5, G: 10 }), (28.5 + 14.5125) / 2 - 4.5);
  assert.equal(houseUplift({ qp: 0.4, L: 4, D: 2.5, ov: 0.25, lever: 2, zTop: 2.5, rise: 0.5, G: 100 }), 0);
});

test('the footings of a house are cast with a foot and bolted for the lift', () => {
  for (const id of ['gardenHouse', 'saunaHouse', 'guestHouse']) {
    let last = -1, calm = 0;
    for (const wind of ['sheltered', 'garden', 'open', 'coast']) {
      const { model: m } = runDesign(search(id), { wind }), U = lifted(m);
      assert.ok(U >= last, `${id} ${wind}`); last = U;
      const count = (x) => m.other.find((o) => o.id === x)?.count ?? 0, plates = brackets(m, /concrete footing/);
      assert.equal(count('concreteScrew'), plates, `${id} ${wind}: a concrete screw per bracket`);
      if (U > 0) assert.match(info(m, 'Footings'), /cast in one with the tube/);
      calm ||= plates;
      if (U > BRACKET) assert.ok(plates > calm, `${id} ${wind}: two per footing`);
      assert.ok(!m.messages.some((x) => x.code === 'wind.uplift'), `${id} ${wind}: ${m.messages.find((x) => x.code === 'wind.uplift')?.text}`);
    }
    assert.ok(last > BRACKET, `${id}: ${last} kN at the coast`);
  }
});

test('above the strength of its screws in end grain every stud under a truss gets brackets', () => {
  const on = (/** @type {any} */ p) => { const { model: m } = runDesign(search('guestHouse'), p); return { U: +info(m, 'Storm anchors').match(/up to ([\d.]+)/)[1], n: brackets(m, /stud on the rail/) }; };
  const calm = on({}), coast = on({ wind: 'coast', depth: 5400, overhang: 600 });
  assert.ok(calm.U < STUD_END && calm.n === 0);
  assert.ok(coast.U > STUD_END && coast.n >= 2 * 12, JSON.stringify(coast));
});
