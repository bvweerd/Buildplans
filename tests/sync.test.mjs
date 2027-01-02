// Projects and stock on several devices, in one file (in Nextcloud only the stock; cloudProjects.test.mjs has the projects there): what both changed is joined, nothing is lost and nothing is written over silently.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Projects } from '../configurator/js/app/projects.js';
import { OwnStorage } from '../configurator/js/app/host.js';
import { emptyDoc, readFile, writeFile, FileError } from '../configurator/js/app/sync/file.js';
import { merge } from '../configurator/js/app/sync/merge.js';
import { LocalCopy, memoryIn } from '../configurator/js/app/sync/local.js';
import { Server, NextcloudFile } from '../configurator/js/app/sync/nextcloud.js';
import { Sync, SourceError } from '../configurator/js/app/sync/sync.js';
import { cleanBooking } from '../configurator/js/app/stock/items.js';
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
// newer versions of Node have the locks of a browser, which hold for the whole process: here every “device” is in the same one
if (globalThis.navigator) Object.defineProperty(globalThis.navigator, 'locks', { configurable: true, value: undefined });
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
const FILE = '/dav/files/anna/Buildplans/stock.json';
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
  dav.seen.length = 0; await b.sync.run(); assert.deepEqual(dav.seen, ['GET stock.json'], 'nothing new: nothing written');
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

// ---------- what went wrong once ----------
test('an answer that breaks off is no connection, and the next time goes on', withServer(async (dav, make) => {
  const a = make(); a.projects.add('A', '#stool?h=1'); await a.sync.run();
  const other = readFile(dav.files.get(FILE)); other.projects.x = p('X', 9); dav.files.set(FILE, writeFile(other));
  dav.set.cut = 'GET'; await a.sync.run(); assert.equal(a.sync.status, 'offline'); assert.ok(a.sync.timer, 'tried again by itself');
  dav.set.cut = ''; await a.sync.run(); assert.equal(a.sync.status, 'saved'); assert.deepEqual(a.list(), ['A 1', 'X 9']);
}));
test('a mistake of our own stops neither the saving nor what comes after it', withServer(async (dav, make) => {
  const a = make(), { local } = a.sync, log = console.error; console.error = () => {};
  try {
    const other = make(); other.projects.add('X', '#stool?h=9'); await other.sync.run();
    /** @type {any} */ (local).changed = () => { throw new Error('drawing'); };
    await a.sync.run(); assert.notEqual(a.sync.status, 'saved'); assert.equal(/** @type {any} */ (local).applying, false); assert.ok(a.sync.timer);
    /** @type {any} */ (local).changed = () => {}; await a.sync.run(); assert.equal(a.sync.status, 'saved');
  } finally { console.error = log; }
}));
test('a project that left the tasks on one device leaves them on the other', () => {
  const on = doc({ a: { ...p('A', 1), tasks: 'x' } }), off = doc({ a: p('A', 1) });
  assert.equal(merge(on, on, off).projects.a.tasks, undefined); assert.equal(merge(on, off, on).projects.a.tasks, undefined);
  assert.equal(merge(off, off, on).projects.a.tasks, 'x'); assert.equal(merge(emptyDoc(), off, on).projects.a.tasks, 'x');
  const both = merge(off, doc({ a: p('A', 2) }), doc({ a: { ...p('A', 3), tasks: 'x' } }));
  assert.equal(both.projects.a.tasks, 'x', 'also when the settings were changed on both sides');
});
test('written, but the answer got lost: nothing double, and deleted stays deleted', withServer(async (dav, make) => {
  const a = make(), id = a.projects.add('A', '#stool?h=1') ?? ''; await a.sync.run();
  const set = (h) => a.projects.put(id, { ...p('A', h), link: `#stool?h=${h}` });
  set(2); dav.set.lost = 1; await a.sync.run(); assert.equal(a.sync.status, 'offline');
  set(3); dav.set.lost = 1; await a.sync.run(); set(4); await a.sync.run(); assert.deepEqual(a.list(), ['A 4']);
  const q = a.projects.add('Q', '#stool?h=7') ?? ''; dav.set.lost = 1; await a.sync.run(); a.projects.remove(q); await a.sync.run();
  assert.deepEqual(a.list(), ['A 4']); assert.deepEqual(names(readFile(dav.files.get(FILE))), ['A 4']);
  set(5); a.sync.soon(); a.sync.last(); await new Promise((ok) => setTimeout(ok, 200)); set(6); await a.sync.run(); assert.deepEqual(a.list(), ['A 6'], 'closed, and gone on working');
}));
test('no room to remember what was in common: it is said, and no copies come of it', withServer(async (dav, make) => {
  const a = make(), id = a.projects.add('A', '#stool?h=1') ?? ''; await a.sync.run();
  const set = a.store.setItem; a.store.setItem = function (k, v) { if (k === 'buildplans.sync') throw new Error('full'); set.call(this, k, v); };
  for (const h of [2, 3, 4]) { a.projects.put(id, { ...p('A', h), link: `#stool?h=${h}` }); await a.sync.run(); assert.equal(a.sync.status, 'room'); }
  assert.deepEqual(a.list(), ['A 4']); assert.deepEqual(names(readFile(dav.files.get(FILE))), ['A 4']);
  assert.equal(a.store.getItem('buildplans.sync'), null, 'nothing old is left to compare with');
}));
test('long names: a number fits in, and the file comes to rest', withServer(async (dav, make) => {
  const a = make(), long = 'x'.repeat(80); for (const h of [1, 2, 3]) a.projects.add(long, `#stool?h=${h}`);
  a.store.setItem('buildplans.project.old', JSON.stringify({ name: `${long} (2)`, made: -1, saved: 1e300, link: '#stool?h=4' }));   // of an older version
  assert.ok(a.projects.list().every((x) => x.name.length <= 80)); assert.equal(new Set(a.projects.list().filter((x) => x.id !== 'old').map((x) => x.name)).size, 3);
  await a.sync.run(); dav.seen.length = 0; for (let i = 0; i < 3; i++) await a.sync.run(); assert.deepEqual(dav.seen.filter((x) => x.startsWith('PUT')), []);
  const out = merge(emptyDoc(), doc({ a: p(long, 1) }), doc({ a: p(long, 2) })); assert.ok(Object.values(out.projects).every((x) => x.name.length <= 80));
  assert.equal(new Set(Object.values(out.projects).map((x) => x.name)).size, 2);
}));
test('reading and writing again gives the same file', () => {
  const item = { kind: 'hardware', note: `${'a'.repeat(119)} b`, count: 1.00049, price: 0.0001, unit: 'pcs' }, odd = { id: 'b', at: 1e300, what: 'add', name: 'n', in: [item, { ...item, note: ' c ', price: Infinity }], out: [] };
  let text = writeFile(doc({ b: { ...p('B', 1), tasks: 'x' }, a: p('A', 2) }, { z: 3 }, [odd])); text = writeFile(readFile(text)); assert.equal(writeFile(readFile(text)), text);
  const once = cleanBooking(odd); assert.deepEqual(cleanBooking(JSON.parse(JSON.stringify(once))), once); assert.ok(!Number.isNaN(new Date(once?.at ?? NaN).getTime()));
});
test('names of our own language and impossible times do not get in', () => {
  const text = (x) => JSON.stringify({ app: 'buildplans', version: 1, projects: {}, gone: {}, ...x });
  for (const s of [text({ projects: { constructor: p('A', 1) } }), text({ gone: { valueOf: 1 } }), text({ projects: { a: { ...p('A', 1), saved: 1e300 } } }), text({ gone: { a: 1e300 } })]) assert.throws(() => readFile(s), FileError, s);
  const store = fakeStorage({ 'buildplans.project.constructor': JSON.stringify(p('A', 1)), 'buildplans.project.b': JSON.stringify({ ...p('B', 1), link: 'x' }) });
  const local = new LocalCopy(new Projects(store), null), now = local.read(); assert.doesNotThrow(() => readFile(writeFile(now)));
  local.apply(merge(emptyDoc(), now, emptyDoc()), now); assert.equal(new Projects(store).list().length, 2, 'what the file cannot hold stays here');
});
test('somebody else logged in: not “the file is gone”', withServer(async (dav, make) => {
  const a = make(); a.projects.add('A', '#stool?h=1'); await a.sync.run(); dav.set.uid = 'bo'; dav.seen.length = 0;
  await a.sync.run(); assert.equal(a.sync.status, 'login'); assert.deepEqual(dav.seen, ['GET stock.json'], 'nothing is tried in the name of somebody else');
  dav.set.uid = 'anna'; await a.sync.run(); assert.equal(a.sync.status, 'saved');
}));
test('a third version of the same project gets a place too', () => {
  const first = merge(doc({ a: p('A', 1) }), doc({ a: p('A', 2) }), doc({ a: p('A', 3) })), copy = Object.keys(first.projects).find((k) => k !== 'a') ?? '';
  first.projects[copy] = p('A (2)', 9); const mine = structuredClone(first), theirs = structuredClone(first); mine.projects.a = p('A', 6); theirs.projects.a = p('A', 3);
  const out = merge(first, mine, theirs); assert.deepEqual(Object.values(out.projects).map((x) => x.link.split('=').pop()).sort(), ['3', '6', '9']);
  assert.equal(writeFile(merge(first, mine, out)), writeFile(out), 'and only once');
});

// ---------- our own text with news of others in it, and the answer got lost ----------
/** Devices with one file in memory; device.mode: what happens to the next answer. */
function trio(n, clock = () => 1) {
  const file = { text: /** @type {string | null} */ (null), rev: 0 }, now = () => (file.text === null ? null : String(file.rev));
  return { file, devices: Array.from({ length: n }, () => {
    const s = fakeStorage(), projects = new Projects(s, clock), stock = fakeStock(), d = { projects, stock, mode: 'ok', sync: /** @type {any} */ (null), list: () => projects.list().map((x) => `${x.name} ${x.link}`).sort() };
    d.sync = new Sync({ local: new LocalCopy(projects, stock), memory: memoryIn(s), show() {}, source: {
      read: async (rev) => { if (d.mode === 'off') throw new SourceError('offline'); return file.text === null ? null : rev === now() ? { rev } : { rev: now() ?? '', text: file.text }; },
      write: async (text, rev) => { if (now() !== rev) return false; file.text = text; file.rev++; if (d.mode === 'lost') throw new SourceError('offline'); return now() ?? ''; } } });
    d.sync.soon = () => {}; return d;
  }) };
}
test('the answer got lost of a text with news of another device: that news stays', async () => {
  const { file, devices: [a, b] } = trio(2), id = a.projects.add('Shared', '#b&l=1') ?? '', gone = a.projects.add('Old', '#o') ?? '';
  for (const d of [a, b]) await d.sync.once();
  b.projects.save(id, '#b&l=2', '#b&l=1'); b.projects.add('New', '#t'); b.projects.remove(gone); b.stock.add('s'); await b.sync.once();
  a.projects.add('Mine', '#a'); a.mode = 'lost'; await a.sync.once(); a.mode = 'ok'; await a.sync.once(); await b.sync.once();
  for (const d of [a, b]) { assert.deepEqual(d.list(), ['Mine #a', 'New #t', 'Shared #b&l=2']); assert.deepEqual(d.stock.ids(), ['s']); }
  assert.deepEqual(Object.keys(readFile(file.text ?? '').gone), [gone]);
});
test('three devices, lost answers, in any order: no version disappears, all end the same, nothing twice', async () => {
  for (let run = 1; run <= 300; run++) {
    let seed = run * 7919, clock = 1e12, v = 0; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647, pick = (l) => l[Math.floor(rnd() * l.length)];
    const { devices } = trio(3, () => ++clock), parent = new Map(), gone = [];
    for (let k = 0; k < 25; k++) {
      const d = pick(devices), p = pick(d.projects.list()), r = rnd(), link = `#d&v=${++v}`;
      if (rnd() < 0.45) { d.mode = pick(['ok', 'ok', 'off', 'lost', 'lost']); await d.sync.once(); d.mode = 'ok'; }
      else if (!p || r < 0.3) { d.projects.add('P', link); parent.set(link, null); } else if (r < 0.85) { d.projects.save(p.id, link, p.link); parent.set(link, p.link); } else { d.projects.remove(p.id); gone.push(p.link); }
    }
    for (let k = 0; k < 4; k++) for (const d of devices) await d.sync.once();
    const [links, ...others] = devices.map((d) => d.projects.list().map((p) => p.link).sort()), covered = new Set();
    for (let x of [...links, ...gone]) while (x) { covered.add(x); x = parent.get(x); }
    assert.deepEqual([...parent.keys()].filter((x) => !covered.has(x)), [], `run ${run}: lost`); for (const o of others) assert.deepEqual(o, links, `run ${run}`);
    assert.equal(new Set(links).size, links.length, `run ${run}: twice the same`);
  }
});

// ---------- closing ----------
test('closing: a small file still goes out; a large one is asked about, as long as it is not saved', withServer(async (dav, make) => {
  const a = make(), good = globalThis.fetch, sent = []; a.projects.add('A', '#stool?h=1'); await a.sync.run();
  const wait = () => a.sync.soon();
  globalThis.fetch = (url, o) => { if (o?.method === 'PUT') sent.push(!!o.keepalive); return good(url, { ...o, keepalive: false }); };
  try {
    a.projects.add('B', '#stool?h=2'); wait(); assert.ok(!a.sync.asks(), 'small'); a.sync.last(); assert.deepEqual(sent, [true]); await new Promise((ok) => setTimeout(ok, 100)); await a.sync.run();
    a.projects.add('É', `#stool?h=3&x=${'é'.repeat(15000)}`); a.projects.add('F', `#stool?h=4&x=${'é'.repeat(16000)}`); wait(); assert.ok(a.sync.asks(), 'more than 64 kB');
    sent.length = 0; const run = a.sync.run(); assert.ok(a.sync.asks(), 'on its way, without an answer'); a.sync.last(); await run; assert.ok(!sent.includes(true), 'never with a promise that the browser breaks');
    assert.ok(!a.sync.asks(), 'saved: no question'); wait(); assert.ok(!a.sync.asks(), 'nothing changed: no question');
    a.projects.add('G', '#stool?h=5'); a.sync.show('offline'); assert.ok(!a.sync.asks(), 'waiting does not help: it stays in this browser');
  } finally { globalThis.fetch = good; }
}));
test('the page leaves the screen: what waits is saved at once', withServer(async (dav, make) => {
  const a = make(); a.projects.add('A', '#stool?h=1'); await a.sync.run();
  const g = /** @type {any} */ (globalThis), old = [g.document, g.window]; g.document = Object.assign(new EventTarget(), { hidden: false }); g.window = new EventTarget();
  try {
    a.sync.watch(); a.projects.add('B', '#stool?h=2'); a.sync.soon(60000); g.document.hidden = true; g.document.dispatchEvent(new Event('visibilitychange'));
    await a.sync.chain; assert.equal(Object.keys(readFile(dav.files.get(FILE)).projects).length, 2);
    dav.seen.length = 0; g.document.dispatchEvent(new Event('visibilitychange')); await a.sync.chain; assert.deepEqual(dav.seen, [], 'nothing waits: nothing asked');
    a.sync.stop();
  } finally { [g.document, g.window] = old; }
}));
test('in Nextcloud: a file with only the stock, and the projects of this browser stay out of it', withServer(async (dav, make) => {
  const a = make(), b = make();
  for (const d of [a, b]) { d.sync.stop(); d.sync = new Sync({ source: d.sync.source, local: new LocalCopy(null, d.stock), memory: memoryIn(d.store), show() {}, stock: true }); }
  a.projects.add('Mine', '#stool?h=1'); a.stock.add('b1'); await a.sync.run();
  assert.deepEqual(Object.keys(JSON.parse(dav.files.get(FILE))), ['app', 'version', 'stock']);
  b.projects.add('Other', '#stool?h=2'); b.stock.add('b2'); await b.sync.run(); await a.sync.run();
  assert.deepEqual(a.stock.ids(), ['b1', 'b2']); assert.deepEqual(a.list(), ['Mine 1']); assert.deepEqual(b.list(), ['Other 2']);
  dav.seen.length = 0; await a.sync.run(); assert.deepEqual(dav.seen, ['GET stock.json']);
}));
