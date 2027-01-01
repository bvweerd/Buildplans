// The shopping list as tasks: what still has to be bought, and ticks and changes that go both ways without anything double.
import test from 'node:test';
import assert from 'node:assert/strict';
import { designs, cat } from '../tools/lib.mjs';
import { calculate, defaultParams } from '../configurator/js/calculate.js';
import { shoppingLines } from '../configurator/js/app/tasks/shopping.js';
import { compareTasks, doneIn, knownDone, fileOf, isOurs, readTask, writeTask } from '../configurator/js/app/tasks/ical.js';
import { again, bookBought, standing } from '../configurator/js/app/tasks/bought.js';
import { toBuy } from '../configurator/js/app/stock/items.js';
import { StockStore } from '../configurator/js/app/stock/store.js';
import { setLanguage } from '../configurator/js/language.js';

const bench = designs.find((d) => d.id === 'gardenBench');
const plan = (o, params = {}, stock = null) => calculate(o, { ...defaultParams(o), ...params }, cat, stock ? { stock: stock.plan() } : {});
const store = () => { const m = new Map(); return new StockStore({ read: (k, std) => (m.has(k) ? JSON.parse(m.get(k)) : std), write: (k, v) => { m.set(k, JSON.stringify(v)); return true; } }); };
const marks = (lines) => Object.fromEntries(lines.map((l) => [l.key, { buy: l.buy, title: l.name }]));
/** The list as a server keeps it. */
const keep = (there, c) => { const out = new Map(there); for (const x of c.put) out.set(x.name, { text: x.text, etag: `${x.name}${x.text.length}` }); for (const x of c.remove) out.delete(x.name); return out; };
const tick = (text, on = true) => text.replace(/STATUS:[^\r]*\r\n/, `STATUS:${on ? 'COMPLETED' : 'NEEDS-ACTION'}\r\n`).replace(/COMPLETED:\d[^\r]*\r\n/, '');

test('every thing to buy of every design gets one line, in the order of the shop', () => {
  const wrong = [];
  for (const o of designs) {
    const res = plan(o), buy = toBuy(res, []), lines = shoppingLines(res, cat, [], {});
    const keys = new Set(lines.map((l) => JSON.stringify([l.item.id, l.item.size, l.item.length, l.item.note, l.item.group])));
    wrong.push(...buy.filter((i) => !keys.has(JSON.stringify([i.id, i.size, i.length, i.note, i.group]))).map((i) => `${o.id}: ${JSON.stringify(i)}`));
    assert.equal(new Set(lines.map((l) => l.key)).size, lines.length, o.id);
    const order = lines.map((l) => ['timber', 'sheet', 'hardware', 'finish'].indexOf(l.item.kind)); assert.deepEqual(order, order.slice().sort(), o.id);
    const sum = lines.reduce((s, l) => s + (l.item.price ?? 0), 0), { total } = res.costs;
    assert.ok(sum <= total * 1.02 + lines.length, `${o.id}: lines ${sum}, costs ${total}`);
  }
  assert.deepEqual(wrong, []);
});
test('a line reads well in the shop', () => {
  const [first] = shoppingLines(plan(bench), cat, [], {});
  assert.match(first.title, /^\d+ × \d+ × \d+, [\d.]+ m$/); assert.match(first.text, /About /);
});
test('the stock is taken off once, and what is bought and booked leaves the list', () => {
  const stock = store(), all = shoppingLines(plan(bench, {}, stock), cat, stock.items, {});
  for (const l of all) stock.book('add', { in: [l.item] });
  assert.deepEqual(shoppingLines(plan(bench, {}, stock), cat, stock.items, {}).map((l) => l.title), []);
});
test('sent, unchanged, changed: only what changed is written', () => {
  const lines = shoppingLines(plan(bench), cat, [], {}), c = compareTasks('p1', 'Bench, oak; big', new Map(), lines);
  assert.equal(c.put.length, lines.length); const there = keep(new Map(), c);
  assert.deepEqual(compareTasks('p1', 'Bench, oak; big', there, lines), { ticks: {}, done: [], put: [], remove: [] });
  setLanguage('nl', { 'About {price}': 'Ongeveer {price}' });
  assert.equal(compareTasks('p1', 'Bench, oak; big', there, shoppingLines(plan(bench), cat, [], {})).put.length, 0, 'another language is no reason to write');
  setLanguage('en', {});
  const longer = shoppingLines(plan(bench, { length: 2400 }), cat, [], {}), d = compareTasks('p1', 'Bench, oak; big', there, longer);
  assert.ok(d.put.length && d.put.length < longer.length + 1); assert.ok(d.put.filter((x) => x.etag).every((x) => there.has(x.name)));
  const after = keep(there, d); assert.equal(after.size, longer.length); assert.equal(compareTasks('p1', 'Bench, oak; big', after, longer).put.length, 0);
  for (const { text } of after.values()) for (const l of text.split('\r\n')) assert.ok(Buffer.byteLength(l) <= 75, l);
});
const job = { key: 'timber|a', buy: '4 ×', facts: '4 100', title: '4 × 45 × 95, 3.6 m', text: 'x', done: false }, file = fileOf('p1', job.key);
const sent = (j = job) => keep(new Map(), compareTasks('p1', 'Bench', new Map(), [j]));
test('a tick in the tasks comes in once, and a tick here goes out', () => {
  const there = sent(), done = { ...job, done: true }; there.set(file, { text: tick(there.get(file).text), etag: '2' });
  const c = compareTasks('p1', 'Bench', there, [job]); assert.deepEqual(c, { ticks: { 'timber|a': { buy: '4 ×' } }, done: [file], put: [], remove: [] });
  assert.deepEqual(compareTasks('p1', 'Bench', there, [done], c.done), { ticks: {}, done: [file], put: [], remove: [] });
  const out = compareTasks('p1', 'Bench', sent(), [done]); assert.ok(readTask(out.put[0].text).done); assert.deepEqual(out.ticks, {});
  there.set(file, { text: tick(there.get(file).text, false), etag: '3' });
  const off = compareTasks('p1', 'Bench', there, [done], [file]); assert.deepEqual([off.ticks, off.done, off.put], [{ 'timber|a': null }, [], []], 'tick taken away in the tasks');
});
test('two devices with their own ticks do not undo each other', () => {
  const a = { done: false, known: [] }, b = { done: true, known: [] }; let there = sent();
  const look = (d) => { const c = compareTasks('p1', 'Bench', there, [{ ...job, done: d.done }], d.known); if (job.key in c.ticks) d.done = !!c.ticks[job.key]; d.known = c.done; there = keep(there, c); return c.put.length; };
  look(a); assert.equal(look(b), 1); assert.equal(look(a), 0); assert.ok(a.done, 'ticked at b: also at a'); assert.equal(look(b), 0);
  a.done = false; look(a); look(b); assert.equal(b.done, false, 'and the other way'); assert.equal(look(a) + look(b), 0);
});
test('bought four, and now six are needed: it asks again', () => {
  const there = sent(); there.set(file, { text: tick(there.get(file).text), etag: '2' });
  const c = compareTasks('p1', 'Bench', there, [{ ...job, buy: '6 ×', facts: '6 150', title: '6 × 45 × 95, 3.6 m' }]);
  assert.deepEqual(c.ticks, { 'timber|a': { buy: '4 ×' } }, 'the tick knows for how many');
  assert.equal(readTask(c.put[0].text).done, false); assert.match(c.put[0].text, /SUMMARY:6 × 45/);
});
test('what somebody added stays; only our own open tasks go', () => {
  const there = sent(), mine = there.get(file).text.replace('CATEGORIES:Bench', 'CATEGORIES:Bench,Saturday').replace('END:VTODO', 'PRIORITY:1\r\nBEGIN:VALARM\r\nACTION:DISPLAY\r\nDESCRIPTION:my own\r\nTRIGGER:-PT10M\r\nEND:VALARM\r\nEND:VTODO');
  const text = writeTask({ ...job, title: 'New' }, 'Table', file.slice(0, -4), 1, mine);
  for (const s of ['PRIORITY:1', 'DESCRIPTION:my own', 'CATEGORIES:Table,Saturday', 'SUMMARY:New']) assert.ok(text.includes(s), s);
  assert.equal(text.match(/DESCRIPTION:/g).length, 2); assert.equal(text.match(/BEGIN:VTODO/g).length, 1);
  there.set('something-else.ics', { text: mine, etag: 'x' }); there.set(fileOf('p2', job.key), { text: mine, etag: 'y' });
  assert.deepEqual(compareTasks('p1', 'Bench', there, []).remove.map((x) => x.name), [file]);
  there.set(file, { text: tick(mine), etag: 'z' }); assert.deepEqual(compareTasks('p1', 'Bench', there, []).remove, [], 'bought stays');
});
test('a copy of a project keeps its tasks when the first one is cleaned up', () => {
  const copy = fileOf('p1-xyz', job.key), there = new Map([[copy, { text: writeTask(job, 'Copy', 'u', 1), etag: '1' }], ...sent()]);
  assert.deepEqual(compareTasks('p1', 'Bench', there, []).remove.map((x) => x.name), [file]); assert.deepEqual(compareTasks('p1-xyz', 'Copy', there, []).remove.map((x) => x.name), [copy]);
  assert.ok(isOurs('p1', file)); assert.ok(!isOurs('p1', copy)); assert.ok(isOurs('p1-xyz', copy));
});
test('bought, booked, and later needed again: an open task, no tick', () => {
  const there = sent({ ...job, done: true }), gone = compareTasks('p1', 'Bench', there, [], [file]);
  assert.deepEqual([gone.remove, gone.done], [[], [file]]);
  const again = compareTasks('p1', 'Bench', there, [job], gone.done); assert.deepEqual(again.ticks, {}); assert.equal(readTask(again.put[0].text).done, false);
});
test('bought, made, and bought again for another one: the second purchase counts too', () => {
  const stock = store(), line = { ...job, item: { kind: 'timber', size: '45x95', length: 3600, count: 4, unit: 'pcs' }, name: 'x' }, count = () => stock.items[0]?.count ?? 0;
  bookBought(stock, 'p1', 'Bench', [line]); assert.equal(count(), 4); assert.equal(standing(stock, 'p1'), undefined);
  const other = store(); bookBought(other, 'p1', 'Bench', [line]); stock.importData(other.exportData()); assert.equal(count(), 4, 'the same purchase, booked on two devices');
  const made = stock.book('built', { out: stock.items }, { key: 'project:p1' }); assert.equal(standing(stock, 'p1').id, made); assert.equal(count(), 0);
  other.importData(stock.exportData()); again(stock, 'p1'); again(other, 'p1'); assert.equal(standing(stock, 'p1'), undefined);
  for (const s of [stock, other]) bookBought(s, 'p1', 'Bench', [line]);
  stock.importData(other.exportData()); assert.equal(count(), 4, 'the second purchase, once'); assert.equal(standing(stock, 'p1'), undefined);
  stock.undo(stock.bookings.findLast((b) => b.what === 'add').id); assert.equal(count(), 0); bookBought(stock, 'p1', 'Bench', [line]); assert.equal(count(), 4, 'undone, and booked again');
});
test('the answer got lost of a tick that was written: another change here afterwards stays', () => {
  let there = sent(); const first = compareTasks('p1', 'Bench', there, [{ ...job, done: true }]), last = { done: doneIn('p1', there), sent: { [file]: true } };
  const look = (done) => compareTasks('p1', 'Bench', there, [{ ...job, done }], knownDone(last, there));
  assert.deepEqual(look(false).ticks, {}, 'not written at all: nothing came from there');
  there = keep(there, first);   // written, no answer, and the tick was taken away here
  const c = look(false); assert.deepEqual(c.ticks, {}); assert.equal(readTask(c.put[0].text).done, false);
  there = sent({ ...job, done: true }); last.sent = { [file]: false }; last.done = doneIn('p1', there); there = sent();   // the other way around
  assert.deepEqual(look(true).ticks, {}); assert.ok(readTask(look(true).put[0].text).done);
  there.set(file, { text: tick(there.get(file).text), etag: '9' }); assert.deepEqual(compareTasks('p1', 'Bench', there, [job], knownDone({ done: [], sent: { [file]: false } }, there)).ticks, { 'timber|a': { buy: '4 ×' } }, 'somebody else ticked it: that comes in');
});
