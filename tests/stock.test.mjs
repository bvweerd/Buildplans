// The stock: nothing disappears or goes below zero without a word, and bookings of two devices join into the same stock.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { add, bookBuilt, clean, fromText, merge, take, textOf, toBuy } from '../configurator/js/app/stock/items.js';
import { StockStore } from '../configurator/js/app/stock/store.js';
import { calculate, cat, search } from '../tools/lib.mjs';
import { matchDesign, sortMatches, timberNeed } from '../configurator/js/analysis/leftover.js';

const board = (length, count = 1, size = '45x95', group) => clean({ kind: 'timber', size, length, count, group });
const memory = (start = {}) => { const m = new Map(Object.entries(start).map(([k, v]) => [k, JSON.stringify(v)])); return { read: (k, std) => (m.has(k) ? JSON.parse(m.get(k)) : std), write: (k, v) => { m.set(k, JSON.stringify(v)); return true; }, m }; };
const store = (start) => { let n = 1000; return new StockStore(memory(start), () => n++); };
const total = (items, kind = 'timber') => items.filter((i) => i.kind === kind).reduce((s, i) => s + i.count * (i.length ?? 1), 0);

test('only real items come in', () => {
  assert.equal(clean({ kind: 'timber', size: '45x95', count: 2 }), null, 'no length');
  assert.equal(clean({ kind: 'timber', size: '45x95', length: 2400, count: -1 }), null);
  assert.equal(clean({ kind: 'car', count: 1 }), null);
  assert.deepEqual(clean({ kind: 'sheet', group: 'plywood', size: 12, width: 2500, length: 1200, count: '2' }), { kind: 'sheet', id: 'plywood', size: '12', width: 1200, length: 2500, count: 2, unit: 'pcs' });
});

test('add joins the same thing, take says what was short and keeps the price per piece', () => {
  const s = add([{ ...board(2400, 4), price: 400 }], [board(2400, 1), board(1200)]);
  assert.deepEqual(s.map((i) => i.count), [5, 1]);
  const r = take([{ ...board(2400, 4), price: 400 }], [board(2400, 3), board(900, 2)]);
  assert.deepEqual([r.stock[0].count, r.stock[0].price, r.taken[0].price], [1, 100, 300]);
  assert.deepEqual(r.short, [board(900, 2)]);
  assert.equal(take([board(2400, 1, '45x95', 'pressureTreated')], [board(2400, 1, '45x95', 'structural')]).short.length, 1, 'other wood does not count');
});

test('the text box: unknown lines and lines that are still right stay', () => {
  const text = 'from the old barn\n45x95 1200, 800\n45x145: 2000';
  const s = fromText([], text);
  assert.equal(textOf(s, text), text);
  const treated = fromText([board(3600, 2, '45x95', 'pressureTreated')], '45x95 3600, 3600, 900');
  assert.deepEqual(treated.map((i) => [i.length, i.count, i.group]), [[3600, 2, 'pressureTreated'], [900, 1, undefined]]);
  assert.equal(textOf(take(s, [board(800)]).stock, text), 'from the old barn\n45x145: 2000\n45x95 1200');
});

test('the offcuts of the version before come along, once', () => {
  const st = store({ stock: '45x95 1200, 800\nold door' });
  assert.equal(total(st.items), 2000); assert.equal(st.text, '45x95 1200, 800\nold door');
  const again = new StockStore(st.storage);
  assert.equal(total(again.items), 2000); assert.equal(again.bookings.length, 1);
  again.book('add', { in: [board(3000)] });
  assert.equal(again.text, '45x95 1200, 800, 3000\nold door');
  assert.deepEqual(store().plan(), []);
});

test('typing is one booking', () => {
  const st = store();
  for (const t of ['45x95 1', '45x95 12', '45x95 1200']) st.type(t);
  assert.equal(st.bookings.length, 1); assert.deepEqual(st.items, [board(1200)]);
  st.endTyping(); st.type('45x95 1200, 900');
  assert.equal(st.bookings.length, 2);
  st.type(''); assert.deepEqual(st.items, []); assert.deepEqual(st.over, []);
});

test('bought for a design: the plan uses it all, building books it off, undo brings it back', () => {
  const o = search('nightstand'), empty = calculate(o, {}, cat), st = store();
  const shop = bookBuilt([], empty);
  assert.deepEqual(shop.out, []); assert.ok(shop.short.length, 'nothing in stock: everything is named');
  st.book('receipt', { in: shop.short });
  const res = calculate(o, {}, cat, { stock: st.plan() });
  assert.equal(res.costs.wood, 0, 'nothing more to buy');
  const before = st.items, r = bookBuilt(st.items, res);
  assert.deepEqual(r.short, []);
  const id = st.book('built', { in: r.back, out: r.out }, { key: 'x' });
  assert.deepEqual(st.over, []); assert.ok(total(st.items) < total(before)); assert.equal(total(st.items), total(r.back));
  assert.equal(st.built('x').id, id);
  assert.deepEqual(st.undo(id), []);
  assert.equal(st.built('x'), undefined);
  const sorted = (l) => l.map((i) => JSON.stringify(i)).sort();
  assert.deepEqual(sorted(st.items), sorted(before));
});

test('to buy: what the plan and the stock leave open, timber never counted twice', () => {
  const o = search('nightstand'), empty = calculate(o, {}, cat), all = toBuy(empty, []), st = store();
  const screws = all.find((i) => cat.fix.screws[i.id]), boards = all.filter((i) => i.kind === 'timber');
  assert.ok(screws && screws.pack * screws.packs >= screws.count * 1.1 && cat.fix.screws[screws.id].packs.includes(screws.pack));
  assert.equal(boards.reduce((s, i) => s + i.count, 0), empty.cutPlan.sections.reduce((s, x) => s + x.boards.length, 0));
  for (const i of boards) assert.ok(cat.lengthOptions(i.group, i.size).some((x) => x.length === i.length));
  st.book('add', { in: [{ ...boards[0], count: 1 }, clean({ ...screws, count: 1 })] });
  const less = toBuy(calculate(o, {}, cat, { stock: st.plan() }), st.items);
  const count = (l, k) => l.filter((i) => i.kind === k).reduce((s, i) => s + i.count, 0);
  assert.equal(less.find((i) => i.id === screws.id && i.length === screws.length).count, screws.count - 1);
  assert.ok(count(less, 'timber') < count(all, 'timber'));
  st.book('add', { in: all.map(clean) });
  assert.deepEqual(toBuy(calculate(o, {}, cat, { stock: st.plan() }), st.items), []);
});

test('undo of something that was used meanwhile says what is missing', () => {
  const st = store(), id = st.book('add', { in: [board(2400, 2)] });
  st.book('built', { out: [board(2400)] });
  assert.deepEqual(st.undo(id), [board(2400)]); assert.deepEqual(st.items, []); assert.deepEqual(st.over, []);
});

test('two devices: joined in any order, never twice, and too much taken shows', () => {
  const a = store(); const first = a.book('add', { in: [board(2400, 1)] });
  const b = store(); b.importData(a.exportData());
  a.book('built', { out: [board(2400)] }); b.book('built', { out: [board(2400)] }); b.book('add', { in: [board(900)] });
  const ab = merge(a.bookings, b.bookings), ba = merge(b.bookings, a.bookings);
  assert.deepEqual(ab, ba);
  assert.equal(a.importData(b.exportData()), 2); assert.equal(a.importData(b.exportData()), 0);
  assert.deepEqual(a.items, [board(900)]); assert.deepEqual(a.over, [board(2400)]);
  assert.equal(a.importData({ kind: 'something' }), -1);
  a.undo(first); b.undo(first); b.importData(a.exportData());
  assert.equal(b.bookings.filter((x) => x.what === 'undo').length, 1);
});

test('what fits the stock: complete first, then the least to buy', () => {
  const need = (id) => timberNeed(calculate(search(id), {}, cat).partsList), shop = bookBuilt([], calculate(search('stool'), {}, cat)).short;
  const plan = calculate(search('stool'), {}, cat).cutPlan;
  const stock = plan.sections.flatMap((s) => s.boards.map((p) => ({ size: s.section, length: p.length })));
  const all = ['stool', 'nightstand', 'workbench'].map((id) => matchDesign(id, need(id), cat, stock)).filter(Boolean);
  const { whole } = sortMatches(all);
  assert.ok(shop.length && whole.some((m) => m.id === 'stool'));
  assert.equal(matchDesign('stool', need('stool'), cat, [{ size: '1x1', length: 9000 }]), null);
});
