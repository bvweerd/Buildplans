// Projects and ticks in the browser storage: nothing is lost, nothing is overwritten silently, and a tick only counts for
// exactly what was bought.
import test from 'node:test';
import assert from 'node:assert/strict';
import { designs, runDesign, search, cat } from '../tools/lib.mjs';
import { Projects, PLACE, MAX_NAME } from '../configurator/js/app/projects.js';
import { Ticks, compare, shoppingItems } from '../configurator/js/app/ticks.js';
import { readLink, writeLink } from '../configurator/js/app/migrate.js';
import { readParams, writeParams } from '../configurator/js/app/params.js';
import { defaultParams } from '../configurator/js/calculate.js';

/** Like localStorage; `full` = no room for anything new. */
function fakeStorage(start = {}) {
  const map = new Map(Object.entries(start));
  return {
    full: false, get length() { return map.size; }, key: (i) => [...map.keys()][i] ?? null, getItem: (k) => map.get(k) ?? null,
    setItem(k, v) { if (this.full) throw new Error('QuotaExceededError'); map.set(k, String(v)); }, removeItem: (k) => { map.delete(k); },
  };
}
const clock = () => { let n = 1000; return () => ++n; };

test('save, list, rename, copy and delete', () => {
  const s = fakeStorage({ 'buildplans.stock': '"45x95 1200"' }), p = new Projects(s, clock());
  const a = p.add(' Bench ', '#gardenBench?v=2&length=1500'), b = p.add('Bench', '#gardenBench?v=2&length=1800');
  assert.deepEqual(p.list().map((r) => r.name), ['Bench (2)', 'Bench'], 'the newest first, no double names');
  assert.equal(p.save(a, '#gardenBench?v=2&length=1600', '#gardenBench?v=2&length=1500'), 'saved');
  assert.equal(p.list()[0].id, a, 'the one changed last comes first');
  assert.ok(p.rename(a, 'Bench')); assert.equal(p.get(a).name, 'Bench', 'its own name is free');
  assert.ok(p.rename(a, 'Bench (2)')); assert.equal(p.get(a).name, 'Bench (3)');
  const kept = p.get(b); p.remove(b);
  assert.equal(p.get(b), null); assert.equal(p.save(b, '#x', kept.link), 'gone');
  assert.ok(p.put(b, kept)); assert.deepEqual(p.get(b), kept, 'undo of a delete');
  assert.equal(s.getItem('buildplans.stock'), '"45x95 1200"', 'other settings stay');
  assert.equal(p.get(p.add('x'.repeat(200), '#stool')).name.length, MAX_NAME);
});

test('two tabs with the same project: the second does not overwrite the first', () => {
  const s = fakeStorage(), one = new Projects(s), two = new Projects(s), id = one.add('Shed', '#shed?v=2&width=1500');
  const base = two.get(id).link;
  assert.equal(one.save(id, '#shed?v=2&width=1600', base), 'saved');
  assert.equal(two.save(id, '#shed?v=2&width=1700', base), 'changed');
  assert.equal(two.get(id).link, '#shed?v=2&width=1600');
  assert.ok(one.rename(id, 'Big shed'));
  assert.equal(two.save(id, '#shed?v=2&width=1800', '#shed?v=2&width=1600'), 'saved');
  assert.equal(two.get(id).name, 'Big shed', 'a new name from the other tab stays');
});

test('full, blocked and damaged storage', () => {
  const s = fakeStorage(), p = new Projects(s), id = p.add('Stool', '#stool?v=2&height=450'), before = p.get(id);
  s.full = true;
  assert.equal(p.add('Another', '#stool'), null); assert.equal(p.save(id, '#stool?v=2&height=460', before.link), 'full'); assert.equal(p.rename(id, 'New'), false);
  assert.deepEqual(p.get(id), before, 'the saved project stays as it was');
  const blocked = new Projects(null);
  assert.deepEqual(blocked.list(), []); assert.equal(blocked.add('x', '#stool'), null); assert.equal(blocked.get('x'), null); blocked.remove('x');
  const odd = new Projects(fakeStorage({ [`${PLACE}a`]: '{oops', [`${PLACE}b`]: 'null', [`${PLACE}c`]: '{"name":1}', [`${PLACE}d`]: '{"name":"ok","link":"#stool"}' }));
  assert.deepEqual(odd.list().map((r) => r.name), ['ok']);
});

test('a project keeps every setting of every design, and one with Dutch names still opens', () => {
  for (const o of designs) {
    const all = defaultParams(o), { id, query } = readLink(writeLink(o.id, writeParams(all, {})));
    assert.equal(id, o.id);
    assert.deepEqual({ ...defaultParams(o), ...readParams(o, query) }, all, o.id);
    assert.equal(query.size, Object.values(all).filter((v) => v !== undefined).length, `${o.id}: also the defaults are in the link`);
  }
  const p = new Projects(fakeStorage({ [`${PLACE}old`]: JSON.stringify({ name: 'Tafel', made: 1, saved: 1, link: '#salontafel?lengte=1400' }) }));
  const { id, query } = readLink(p.get('old').link);
  assert.equal(id, 'coffeeTable'); assert.equal(query.get('length'), '1400');
});

const items = (id, p) => shoppingItems(runDesign(search(id), p).r, cat);

test('every line of the shopping list can be ticked, each with a key of its own', () => {
  for (const o of designs) {
    const { r } = runDesign(o), list = shoppingItems(r, cat);
    const lines = r.cutPlan.sections.reduce((n, s) => n + s.purchase.length, 0) + r.cutPlan.sheets.filter((x) => !x.error).length + r.fastening.length + r.finish.lines.length;
    assert.equal(list.length, lines, o.id); assert.equal(new Set(list.map((i) => i.key)).size, lines, o.id);
    for (const i of list) assert.ok(i.title && i.buy && !/\b(undefined|null)\b/.test(`${i.title} ${i.note} ${i.buy}`), `${o.id}: ${JSON.stringify(i)}`);
  }
});

test('a tick counts only for the quantity and size that was ticked', () => {
  const ticks = new Ticks(fakeStorage()); ticks.slot = 'project.a';
  const item = (key, buy) => ({ key, group: 'Timber', title: key, note: '', buy });
  const before = [item('45x95|3000', '2 ×'), item('45x95|4200', '1 ×'), item('screw', '1 × fp 200')];
  for (const i of before) assert.ok(ticks.set(i, true));
  assert.equal(compare(before, ticks.read()).done, 3);
  const r = compare([item('45x95|3000', '3 ×'), item('45x95|4800', '1 ×'), item('screw', '1 × fp 200')], ticks.read());
  assert.deepEqual(r.rows.map((x) => [x.done, x.before]), [[false, '2 ×'], [false, null], [true, null]]);
  assert.deepEqual(r.gone.map((x) => x.title), ['45x95|4200']);
  assert.equal(compare(before, ticks.read()).done, 3, 'back to the old settings: ticked again');
  ticks.set(before[0], false); assert.equal(compare(before, ticks.read()).done, 2);
});

test('a real design: longer means other timber, and none of it stays ticked silently', () => {
  const ticks = new Ticks(fakeStorage()), old = items('coffeeTable', {}); ticks.slot = 'design.coffeeTable';
  for (const i of old) ticks.set(i, true);
  const now = items('coffeeTable', { length: 1800 }), r = compare(now, ticks.read());
  assert.ok(r.done < now.length);
  for (const row of r.rows) assert.equal(row.done, old.some((i) => i.key === row.key && i.buy === row.buy), row.key);
});

test('ticks per project, from two tabs, and with a full or blocked storage', () => {
  const s = fakeStorage(), one = new Ticks(s), two = new Ticks(s), item = (key) => ({ key, group: '', title: key, note: '', buy: '1 ×' });
  one.slot = two.slot = 'project.a';
  one.set(item('x'), true); two.set(item('y'), true);
  assert.deepEqual(Object.keys(one.read()), ['x', 'y'], 'both ticks stay');
  assert.deepEqual(one.read('project.b'), {});
  s.full = true;
  assert.equal(one.set(item('z'), true), false); assert.deepEqual(Object.keys(one.read()), ['x', 'y', 'z'], 'still there until the page closes');
  s.full = false; assert.equal(one.set(item('q'), true), true); assert.deepEqual(Object.keys(two.read()), ['x', 'y', 'z', 'q']);
  assert.ok(one.write({})); assert.deepEqual(two.read(), {});
  const blocked = new Ticks(null); assert.equal(blocked.set(item('x'), true), false); assert.deepEqual(Object.keys(blocked.read()), ['x']);
});
