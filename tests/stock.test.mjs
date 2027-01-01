// The stock: nothing disappears or goes below zero without a word, and bookings of two devices join into the same stock.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { add, bookBuilt, clean, merge, retype, take, textOf, toBuy } from '../configurator/js/app/stock/items.js';
import { StockStore } from '../configurator/js/app/stock/store.js';
import { calculate, cat, search } from '../tools/lib.mjs';
import { makeCutPlan, parseStock, tooShort } from '../configurator/js/analysis/lists.js';
import { dress } from '../configurator/js/app/style/style.js';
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
  const s = retype([], '', text).in;
  assert.equal(textOf(s, text), text);
  const treated = [board(3600, 2, '45x95', 'pressureTreated')];
  assert.deepEqual(retype(treated, '45x95 3600, 3600', '45x95 3600, 900'), { in: [board(900)], out: [board(3600, 1, '45x95', 'pressureTreated')] });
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
  for (const t of ['45x95 1', '45x95 12', '45x95 1200']) st.type(t, '');
  assert.equal(st.bookings.length, 1); assert.deepEqual(st.items, [board(1200)]);
  st.endTyping(); st.type('45x95 1200, 900', '45x95 1200');
  assert.equal(st.bookings.length, 2);
  st.type('', ''); assert.deepEqual(st.items, []); assert.deepEqual(st.over, []);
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

// ---------- found in the review ----------
test('one board goes into one section only, whatever the wood', () => {
  const part = (group) => ({ kind: 'beam', group, section: '45x95', length: 2000, count: 1, angleA: 0, angleB: 0, w: 95, name: 'x', pos: 1 });
  const used = (stock) => makeCutPlan([part('structural'), part('pressureTreated')], cat, stock).sections.map((s) => s.boards.filter((p) => p.stock).length);
  assert.deepEqual(used([{ size: '45x95', length: 3000 }]), [1, 0]);
  assert.deepEqual(used([{ size: '45x95', length: 3000 }, { size: '45x95', length: 4200, group: 'structural' }]), [1, 1], 'the board that only goes here comes first');
  for (const id of ['dogHouse', 'outhouse', 'playhouse', 'machineShed']) {
    const o = search(id), size = calculate(o, {}, cat).cutPlan.sections.map((s) => s.section).find((s, i, all) => all.indexOf(s) !== i);
    assert.ok(size, id);
    const res = calculate(o, {}, cat, { stock: [{ size, length: 5400 }] });
    assert.ok(res.cutPlan.stockUsed.length <= 1, id);
    const r = bookBuilt([board(5400, 1, size)], res);
    assert.equal(r.short.filter((i) => i.kind === 'timber' && !i.group).length, 0, `${id}: nothing of the stock is missing`);
  }
});

test('two tabs: what one books in, the other does not book out', () => {
  const shared = memory(), tabs = []; let n = 1000;
  const storage = { read: shared.read, write: (k, v) => { shared.write(k, v); for (const x of tabs) if (x !== writing) x.changed(`buildplans.${k}`); return true; } };
  let writing = null;
  const a = new StockStore(storage, () => n++), b = new StockStore(storage, () => n++); tabs.push(a, b);
  const as = (who, what) => { writing = who; what(); writing = null; };
  as(a, () => a.book('add', { in: [board(2400, 3)] }));
  as(b, () => b.book('add', { in: [board(900)] }));
  for (const x of [a, b, new StockStore(storage)]) { assert.deepEqual(x.items, [board(2400, 3), board(900)]); assert.equal(x.bookings.length, 2); assert.equal(x.text, '45x95 2400, 2400, 2400, 900'); }
});

test('loading books nothing: a length that is no length, and more boards than the text shows', () => {
  let s = memory({ stock: '45x95 2.4\n45x95 1200' });
  for (let i = 0; i < 3; i++) assert.equal(new StockStore(s).bookings.length, 1);
  assert.deepEqual(new StockStore(s).items, [board(1200)]); assert.equal(new StockStore(s).text, '45x95 2.4\n45x95 1200');
  s = memory({ stock: '45x95 2.4' });
  for (let i = 0; i < 3; i++) assert.equal(new StockStore(s).bookings.length, 0);
  s = memory();
  new StockStore(s).book('add', { in: [board(2400, 2500)] });
  const again = new StockStore(s), shown = again.text;
  assert.deepEqual(again.items, [board(2400, 2500)]); assert.equal(again.bookings.length, 1);
  again.type(`${shown}\n45x95 900`, shown);
  assert.deepEqual(again.items, [board(2400, 2500), board(900)]);
});

test('lengths in metres are not boards', () => {
  assert.deepEqual(parseStock('45x95 2.4, 1200, 49, 2400.6'), [{ size: '45x95', length: 1200 }, { size: '45x95', length: 2400 }]);
  assert.deepEqual(tooShort('45x95 2.4, 1200\n3 doors\n45x145: 3,6'), ['2.4', '3', '6']);
});

test('undo takes back the very same things, and says what is gone', () => {
  const sheet = (width, length) => clean({ kind: 'sheet', id: 'plywood', size: 12, width, length, count: 1 });
  let st = store({}), id;
  st.book('add', { in: [sheet(1220, 2440)] });
  id = st.book('built', { in: [sheet(300, 600)] }); st.book('built', { out: [sheet(300, 600)] });
  assert.deepEqual(st.undo(id), [sheet(300, 600)]); assert.deepEqual(st.items, [sheet(1220, 2440)]);
  st = store(); st.book('add', { in: [board(2400, 1, '45x95', 'pressureTreated')] });
  id = st.book('add', { in: [{ ...board(2400, 2), price: 200 }] }); st.book('built', { out: [board(2400)] });
  assert.deepEqual(st.undo(id).map((i) => [i.count, i.group]), [[1, undefined]]);
  assert.deepEqual(st.items, [board(2400, 1, '45x95', 'pressureTreated')]);
});

test('stock that arrives while somebody types stays', () => {
  const st = store(), other = store(); other.book('add', { in: [board(5400, 2), board(3000)] });
  st.type('45x95 1200', '');
  st.importData(other.exportData());
  st.type('45x95 1200, 900', '45x95 1200');   // the box still shows what it showed
  assert.equal(total(st.items), 1200 + 900 + 2 * 5400 + 3000);
  assert.deepEqual(st.over, []);
  st.type('45x95 900', '45x95 1200, 900');
  assert.equal(total(st.items), 900 + 2 * 5400 + 3000);
  const fresh = store(); fresh.importData(other.exportData()); fresh.type('45x95 800', '');   // the box was empty when it arrived
  assert.equal(total(fresh.items), 800 + 2 * 5400 + 3000);
});

test('a sheet larger than in the shop: what is beyond the format comes back too', () => {
  const area = (l) => l.filter((i) => i.kind === 'sheet').reduce((s, i) => s + i.width * i.length * i.count, 0) / 1e6;
  const plan = (kind, thickness, b, l) => makeCutPlan([{ kind: 'sheet', count: 1, name: 'x', pos: 1, sheet: { kind, thickness, b, l } }], cat, [{ sheet: kind, thickness, ...big[kind], count: 1 }]);
  const big = { gluedPanel_pine: { width: 800, length: 4800 }, mdf: { width: 2440, length: 4880 } };
  const book = (kind, size, b, l) => { const cutPlan = plan(kind, size, b, l); assert.equal(cutPlan.sheets[0].count, 0, 'from the stock');
    return bookBuilt([clean({ kind: 'sheet', id: kind, size, ...big[kind], count: 1 })], { cutPlan, cat, design: {}, params: {}, finish: { lines: [] }, model: { fastening: [], other: [], glueLine: 0 } }); };
  const panel = book('gluedPanel_pine', 18, 500, 1000);
  assert.ok(Math.max(...panel.back.map((i) => i.length)) > 3700, JSON.stringify(panel.back));
  assert.ok(area(panel.back) > 0.9 * 0.8 * 3.8 && area(panel.back) <= 0.8 * 4.8 - 0.5);
  const mdf = book('mdf', 12, 600, 1000);
  assert.ok(area(mdf.back) > 0.85 * 2.44 * 4.88 && area(mdf.back) < 2.44 * 4.88 - 0.6, JSON.stringify(mdf.back));
});

test('a style part that the design does not offer is not said to be used', () => {
  const o = search('gardenTable'), r = dress(o, {}, { finish: 'furnitureOil' }, cat, (p) => calculate(o, p, cat));
  assert.deepEqual(r.used, []);
});

test('not in the stock: as many boards and sheets as have to be bought', () => {
  const boards = (l) => l.filter((i) => i.kind === 'timber' || i.kind === 'sheet').reduce((n, i) => n + i.count, 0);
  for (const id of ['workbench', 'picnicTable', 'nightstand']) { const res = calculate(search(id), {}, cat); assert.equal(boards(bookBuilt([], res).short), boards(toBuy(res, [])), id); }
});
test('a purchase taken back after its timber was used, and then the work too: nothing is left', () => {
  const st = store(), r = st.book('receipt', { in: [board(2400, 4)] }), u = st.book('built', { out: [board(2400, 4)], in: [board(800)] });
  assert.deepEqual(st.undo(r), [board(2400, 4)]); assert.deepEqual(st.undo(u), []); assert.deepEqual([st.items, st.over], [[], []]);
  const own = store(); own.book('add', { in: [board(2400, 3)] }); const more = own.book('receipt', { in: [board(2400, 2)] }), made = own.book('built', { out: [board(2400, 4)] });
  own.undo(more); own.undo(made); assert.deepEqual([own.items, own.over], [[board(2400, 3)], []], 'the boards that were there before come back');
  const later = store(), first = later.book('receipt', { in: [board(2400, 4)] }); later.book('built', { out: [board(2400)] }); later.undo(first);
  later.book('receipt', { in: [board(2400, 4)] }); later.undo(later.book('built', { out: [board(2400, 4)] })); assert.deepEqual(later.items, [board(2400, 4)], 'an older purchase has nothing to do with it');
});
