// Projects and stock on several devices: what both changed is joined, nothing is lost and nothing is written over silently.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Projects } from '../configurator/js/app/projects.js';
import { OwnStorage } from '../configurator/js/app/host.js';
import { emptyDoc, readFile, writeFile, FileError } from '../configurator/js/app/sync/file.js';
import { merge } from '../configurator/js/app/sync/merge.js';
import { LocalCopy, memoryIn } from '../configurator/js/app/sync/local.js';
import { Server, NextcloudFile } from '../configurator/js/app/sync/nextcloud.js';
import { Sync } from '../configurator/js/app/sync/sync.js';
import { startWebdav } from './webdav.mjs';

const p = (name, length, saved = 1) => ({ name, made: 1, saved, link: `#stool?v=2&height=${length}` });
const doc = (projects = {}, gone = {}, bookings = []) => ({ ...emptyDoc(), projects, gone, bookings });
const names = (d) => Object.values(d.projects).map((x) => `${x.name} ${x.link.split('=').pop()}`).sort();

test('changes to different projects come together, whichever side is joined first', () => {
  const base = doc({ a: p('A', 1), b: p('B', 1) }), mine = doc({ a: p('A', 2, 5), b: p('B', 1), c: p('C', 1) }), theirs = doc({ a: p('A', 1), b: p('B', 3, 6), d: p('D', 1) });
  for (const out of [merge(base, mine, theirs), merge(base, theirs, mine)]) assert.deepEqual(names(out), ['A 2', 'B 3', 'C 1', 'D 1']);
});
test('a name here and sizes there: one project with both', () => {
  assert.deepEqual(names(merge(doc({ a: p('A', 1) }), doc({ a: p('New', 1) }), doc({ a: p('A', 2) }))), ['New 2']);
});
test('the same project changed on both sides stays twice, and joining again adds nothing', () => {
  const base = doc({ a: p('A', 1) }), mine = doc({ a: p('A', 2) }), theirs = doc({ a: p('A', 3) }), out = merge(base, mine, theirs);
  assert.deepEqual(names(out), ['A (2) 3', 'A 2']);
  assert.equal(out.projects.a.link, mine.projects.a.link, 'what somebody works on here keeps its place');
  assert.equal(writeFile(merge(base, mine, out)), writeFile(out));
  assert.deepEqual(names(merge(theirs, theirs, out)), ['A (2) 3', 'A 2'], 'the other device has both too');
});
test('a deletion goes along, unless the project was changed in the meantime', () => {
  const base = doc({ a: p('A', 1), b: p('B', 1) }), del = merge(base, doc({ b: p('B', 1) }), base, 7);
  assert.deepEqual(names(del), ['B 1']); assert.equal(del.gone.a, 7);
  assert.deepEqual(names(merge(base, base, del)), ['B 1'], 'gone on the other device too');
  const changed = merge(base, doc({ a: p('A', 2), b: p('B', 1) }), del);
  assert.deepEqual(names(changed), ['A 2', 'B 1']); assert.equal(changed.gone.a, undefined);
  assert.deepEqual(names(merge(base, doc({ b: p('B', 1) }), doc({ a: p('A', 9), b: p('B', 1) }))), ['A 9', 'B 1'], 'deleted here, changed there');
  assert.deepEqual(names(merge(del, doc({ a: p('A', 1), b: p('B', 1) }), del)), ['A 1', 'B 1'], 'deletion undone');
});
test('an emptied or older file deletes nothing', () => {
  const here = doc({ a: p('A', 1), b: p('B', 2) });
  assert.deepEqual(names(merge(here, here, doc())), ['A 1', 'B 2']);
});
test('bookings of the stock: every one once, of two versions the last', () => {
  const b = (id, at, more = {}) => ({ id, at, what: 'add', in: [], out: [], ...more }), mine = doc({}, {}, [b('x', 1), b('y', 2)]), theirs = doc({}, {}, [b('x', 3, { name: 'later' }), b('z', 1)]);
  const out = merge(emptyDoc(), mine, theirs);
  assert.deepEqual(out.bookings.map((x) => `${x.id}${x.at}`).sort(), ['x3', 'y2', 'z1']);
  assert.equal(writeFile(out), writeFile(merge(emptyDoc(), theirs, mine)));
});
test('a file from outside is checked', () => {
  const text = (x) => JSON.stringify({ app: 'buildplans', version: 1, projects: {}, gone: {}, ...x });
  assert.deepEqual(readFile(writeFile(doc({ a: p('A', 1) }, { z: 3 }))), doc({ a: p('A', 1) }, { z: 3 }));
  const kind = (s) => { try { readFile(s); return 'fine'; } catch (e) { assert.ok(e instanceof FileError); return e.kind; } };
  for (const s of ['', '{"app":', '[]', 'null', '{"app":"other","version":1}', text({ projects: [] }), text({ projects: { '__proto__x': p('A', 1), '../a': p('A', 1) } }),
    '{"app":"buildplans","version":1,"projects":{"__proto__":{"name":"A"}}}', text({ projects: { a: { ...p('A', 1), link: 'javascript:alert(1)' } } }), text({ projects: { a: { ...p('A', 1), saved: 'x' } } }), text({ gone: { a: 'x' } }), text({ stock: { version: 1, bookings: [{ id: 3 }] } })]) assert.equal(kind(s), 'damaged', s);
  assert.equal(kind(text({ version: 2 })), 'newer'); assert.equal(kind(text({ stock: { version: 2, bookings: [] } })), 'newer');
});
test('two people in one browser do not see each other’s keys', () => {
  const store = fakeStorage({ 'buildplans.project.x': JSON.stringify(p('Old', 1)) }), anna = new Projects(/** @type {any} */ (new OwnStorage(store, 'anna/'))), bo = new Projects(/** @type {any} */ (new OwnStorage(store, 'bo/')));
  anna.add('Hers', '#stool'); assert.equal(anna.list().length, 1); assert.equal(bo.list().length, 0);
});

// ---------- with a server ----------
function fakeStorage(start = {}) {
  const map = new Map(Object.entries(start));
  return /** @type {any} */ ({ full: false, get length() { return map.size; }, key: (i) => [...map.keys()][i] ?? null, getItem: (k) => map.get(k) ?? null, setItem(k, v) { if (this.full) throw new Error('full'); map.set(k, String(v)); }, removeItem: (k) => { map.delete(k); } });
}
/** A stock as app/stock/store.js gives it. */
function fakeStock() {
  const all = new Map();
  return { unsaved: false, add: (id) => all.set(id, { id, at: 1, what: 'add', in: [], out: [] }), ids: () => [...all.keys()].sort(), exportData: () => ({ bookings: [...all.values()] }), onChange() {},
    importData(d) { assert.equal(d.kind, 'buildplans.stock'); for (const b of d.bookings) all.set(b.id, b); return 0; } };
}
function device(dav, token = 'good') {
  const store = fakeStorage(), projects = new Projects(store), stock = fakeStock(), seen = [];
  const server = new Server({ uid: 'anna', dav: `${dav.url}/dav`, page: { token: () => token, renew: `${dav.url}/csrftoken` } });
  const sync = new Sync({ source: new NextcloudFile(server), local: new LocalCopy(projects, stock), memory: memoryIn(store), show: (s) => seen.push(s) });
  return { store, projects, stock, sync, seen, list: () => projects.list().map((x) => `${x.name} ${x.link.split('=').pop()}`).sort() };
}
const FILE = '/dav/files/anna/Buildplans/buildplans.json';
/** @param {(dav: any, make: (token?: string) => ReturnType<typeof device>) => Promise<void>} run */
const withServer = (run) => async () => {
  const dav = await startWebdav(), made = [];
  try { await run(dav, (token) => { const d = device(dav, token); made.push(d); return d; }); } finally { for (const d of made) d.sync.stop(); dav.close(); }
};

test('the file is made at the first project, and brings everything to a second device', withServer(async (dav, make) => {
  const a = make(), b = make();
  await a.sync.run(); assert.equal(dav.files.size, 0, 'nothing to save: no file'); assert.equal(a.sync.status, 'saved');
  a.projects.add('Stool', '#stool?v=2&height=450'); a.stock.add('b1'); await a.sync.run();
  assert.equal(readFile(dav.files.get(FILE)).bookings.length, 1);
  await b.sync.run(); assert.deepEqual(b.list(), ['Stool 450']); assert.deepEqual(b.stock.ids(), ['b1']);
  dav.seen.length = 0; await b.sync.run(); assert.deepEqual(dav.seen, ['GET buildplans.json'], 'nothing new: nothing written');
  b.projects.remove(b.projects.list()[0].id); await b.sync.run(); await a.sync.run(); assert.deepEqual(a.list(), []);
}));
test('somebody else writes between reading and writing: read again and joined', withServer(async (dav, make) => {
  const a = make(), b = make();
  a.projects.add('A', '#stool?h=1'); await a.sync.run(); await b.sync.run();
  b.projects.add('B', '#stool?h=2'); a.projects.add('C', '#stool?h=3');
  let once = true;
  dav.set.before = async (method) => { if (method === 'PUT' && once) { once = false; await b.sync.run(); } };
  await a.sync.run(); dav.set.before = null; await b.sync.run();
  assert.deepEqual(a.list(), ['A 1', 'B 2', 'C 3']); assert.deepEqual(b.list(), a.list());
}));
test('work goes on while the server answers', withServer(async (dav, make) => {
  const a = make(); a.projects.add('A', '#stool?h=1');
  dav.set.before = (method) => { if (method === 'PUT' && a.projects.list().length === 1) a.projects.add('Later', '#stool?h=2'); };
  await a.sync.run(); assert.equal(a.sync.status, 'saving', 'not said to be saved'); assert.deepEqual(a.list(), ['A 1', 'Later 2']);
  await a.sync.run(); assert.equal(Object.keys(readFile(dav.files.get(FILE)).projects).length, 2);
}));
test('no network, no session, no room: everything stays, and goes out afterwards', withServer(async (dav, make) => {
  const a = make(); a.projects.add('A', '#stool?h=1');
  for (const [status, kind] of [[503, 'busy'], [423, 'busy'], [507, 'full'], [403, 'refused']]) { dav.set.status = status; await a.sync.run(); assert.equal(a.sync.status, kind); assert.deepEqual(a.list(), ['A 1']); }
  dav.set.status = 0; const good = globalThis.fetch;
  globalThis.fetch = async () => { throw new TypeError('Failed to fetch'); };
  try { await a.sync.run(); } finally { globalThis.fetch = good; }
  assert.equal(a.sync.status, 'offline'); assert.ok(a.sync.timer, 'tried again by itself');
  await a.sync.run(); assert.equal(a.sync.status, 'saved'); assert.ok(dav.files.has(FILE));
}));
test('another token after logging in again is fetched; without a session it says so', withServer(async (dav, make) => {
  const a = make('old'); a.projects.add('A', '#stool?h=1'); await a.sync.run(); assert.equal(a.sync.status, 'saved');
  dav.set.status = 401; a.projects.add('B', '#stool?h=2'); await a.sync.run();
  assert.equal(a.sync.status, 'login'); assert.equal(a.list().length, 2);
}));
test('a file that is not ours stays as it is', withServer(async (dav, make) => {
  const a = make(); a.projects.add('A', '#stool?h=1'); await a.sync.run();
  for (const [text, kind] of [['{broken', 'damaged'], ['{"app":"buildplans","version":9}', 'newer']]) {
    dav.files.set(FILE, text); await a.sync.run(); assert.equal(a.sync.status, kind); assert.equal(dav.files.get(FILE), text);
  }
}));
test('a full browser is said, and nothing in the file is lost', withServer(async (dav, make) => {
  const a = make(), b = make(); a.projects.add('A', '#stool?h=1'); await a.sync.run();
  b.store.full = true; await b.sync.run(); assert.equal(b.sync.status, 'room');
  b.store.full = false; await b.sync.run(); assert.deepEqual(b.list(), ['A 1']); assert.equal(Object.keys(readFile(dav.files.get(FILE)).projects).length, 1);
}));
