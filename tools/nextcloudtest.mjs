// The app inside a real Nextcloud, in a real browser: saving, two devices, two people, no network, no session.
//   npm run nextcloudtest                  all tests (the first time tools/nextcloud-server.sh downloads 240 MB)
//   npm run nextcloudtest -- device        only tests with these words in their name
// NEXTCLOUD_DIR: where that Nextcloud is, otherwise tools/out/nextcloud-server. Only on this computer, and stopped afterwards.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { ROOT, startBrowser } from './server.mjs';
import { photo } from './receiptocr.mjs';

const SITE = 'http://127.0.0.1:8130', PASS = 'Test-geheim-123', OUT = path.join(ROOT, 'tools/out/nextcloudtest');
const UID = { anna: 'anna x@test', bo: 'bo' };   // a name with characters that an address must escape
const EXT = '.buildplans.json', STOCK = 'Buildplans/stock.json';

/** A request as another program does it: with the password, without the page. */
export const dav = (user, method, address, { headers = {}, body } = {}) => fetch(`${SITE}/remote.php/dav/${address}`, { method, body, headers: { Authorization: `Basic ${Buffer.from(`${UID[user]}:${PASS}`).toString('base64')}`, ...headers } });
/** Away for good, not in the trash of the calendars; a busy SQLite is asked again. */
const gone = (user, address) => until(async () => [204, 404].includes((await dav(user, 'DELETE', address, { headers: { 'X-NC-CalDAV-No-Trashbin': '1' } })).status), `${address} gone`);
const files = (user) => `files/${encodeURIComponent(UID[user])}`;
/** The names of the files in the folder of the app. */
async function there(user = 'anna') {
  const r = await dav(user, 'PROPFIND', `${files(user)}/Buildplans`, { headers: { Depth: '1' } });
  return r.ok ? [...(await r.text()).matchAll(/<d:href>[^<]*\/Buildplans\/([^/<]+)<\/d:href>/g)].map((m) => decodeURIComponent(m[1])) : [];
}
/** Every project file and the stock, as one document; tasks: the list of this person. Null without any file. */
async function saved(user = 'anna') {
  const list = await there(user); if (!list.length) return null;
  const get = async (name) => (await dav(user, 'GET', `${files(user)}/Buildplans/${encodeURIComponent(name)}`)).json(), projects = {};
  for (const name of list.filter((x) => x.endsWith(EXT))) { const p = await get(name); projects[name] = { ...p, tasks: p.tasks?.[UID[user]] }; }
  return { projects, stock: list.includes('stock.json') ? (await get('stock.json')).stock : { bookings: [] } };
}
const names = (doc) => Object.values(doc?.projects ?? {}).map((p) => p.name).sort();
/** Waits until something is so. */
async function until(fn, what) {
  let last;
  for (const end = Date.now() + 60000; Date.now() < end; await new Promise((ok) => setTimeout(ok, 200))) { try { last = await fn(); if (last) return last; } catch (e) { last = e; } }
  assert.fail(`${what}: ${last instanceof Error ? last.message : JSON.stringify(last)}`);
}

const tests = [], test = (name, run) => tests.push({ name, run });
/** A device: a browser of its own, logged in, with the app open. */
class Device {
  constructor(context, page, bad) { Object.assign(this, { context, page, bad }); this.app = page.frameLocator('#buildplans'); }
  static async open(browser, user = 'anna', options = {}) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 860 }, ...options }), page = await context.newPage(), bad = [];
    page.on('pageerror', (e) => bad.push(e.stack));
    page.on('console', (m) => { if (m.type() === 'error' && /Content.Security|buildplans\/(web|data|frame)/.test(m.text() + m.location().url)) bad.push(m.text()); });
    page.on('request', (r) => { const u = new URL(r.url()); if (u.protocol.startsWith('http') && u.host !== new URL(SITE).host) bad.push(`request to ${u.host}`); });
    const d = new Device(context, page, bad); await d.login(user);
    if (options.locale === 'nl-NL') {   // Nextcloud keeps the first language of a person, so it is chosen here
      await d.frame().evaluate(() => { /** @type {any} */ (window).before = true; }); await d.app.locator('#menuBtn').click(); await d.app.locator('#language').selectOption('nl');
      await until(() => d.frame().evaluate(() => !(/** @type {any} */ (window).before)), 'the page loads again'); await until(async () => await d.frame().evaluate(() => document.documentElement.lang) === 'nl', 'Dutch'); await d.ready();
    }
    return d;
  }
  async login(user) {
    await this.page.goto(`${SITE}/index.php/login?redirect_url=${encodeURIComponent('/index.php/apps/buildplans/')}`);
    await this.page.fill('#user', UID[user]); await this.page.fill('#password', PASS); await this.page.keyboard.press('Enter');
    await this.page.locator('#buildplans').waitFor(); await this.ready();
  }
  frame() { return this.page.frames().find((f) => f.url().includes('/buildplans/frame')); }
  async ready() { await until(() => this.frame()?.evaluate(() => Boolean(document.body.dataset.ready && !document.querySelector('#cloud').hidden)), 'the app is ready'); }
  state(s) { return until(async () => await this.app.locator('#cloud').getAttribute('data-state') === s, `state ${s}`); }
  /** The names in the list of files (the cloud in the head). */
  async projects() { await this.app.locator('#cloud').click(); await this.app.locator('.cloud-box .buttons').waitFor(); const all = (await this.app.locator('.cloud-box li .link').allInnerTexts()).sort(); await this.app.locator('.cloud-box .buttons button[value=""]').last().click(); return all; }
  /** The dialog of the open project. */
  async project() { if (!await this.app.locator('#projectDialog').isVisible()) await this.app.locator('#projects').click(); }
  async close() { await this.app.locator('#projectDialog [data-do=close]').click(); }
  async add(name) { await this.project(); if (!await this.app.locator('#newName').isVisible()) { await this.app.locator('[data-do=new]').click(); await this.ready(); await this.project(); } await this.app.locator('#newName').fill(name); await this.app.locator('#newName').press('Enter'); await this.close(); }
  async open(name) { await this.app.locator('#cloud').click(); await this.app.locator('.cloud-box li .link', { hasText: name }).first().click(); await until(async () => await this.app.locator('#projectName').innerText() === name, `${name} is open`); await this.ready(); }
  async length(n) { await this.app.locator('#p_length').fill(String(n)); await this.app.locator('#p_length').press('Tab'); }
  /** What a person does by going to another window and back: look for news. */
  look() { return this.frame().evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); }); }
  sees(list) { return until(async () => JSON.stringify(await this.projects()) === JSON.stringify(list), `projects ${list}`); }
}

test('a project is a file, also on a second device; the open one follows', async (open) => {
  const a = await open(); await a.add('Bench Anna'); await a.state('saved'); assert.deepEqual(await there(), [`Bench Anna${EXT}`]);
  const b = await open(); await b.state('saved'); assert.equal(await b.app.locator('#projectName').innerText(), 'Bench Anna', 'a new device opens the last one'); await b.length(1700); await b.state('saved');
  await until(async () => Object.values((await saved()).projects)[0].link.includes('length=1700'), 'the new length in the file');
  await a.look(); await until(async () => await a.app.locator('#p_length').inputValue() === '1700', 'the open project follows');
  await a.add('Second'); await b.add('Third'); await a.state('saved'); await b.state('saved');
  await a.sees(['Bench Anna', 'Second', 'Third']); await b.sees(['Bench Anna', 'Second', 'Third']);
  await a.project(); await a.app.locator('#projectList [data-do=delete]').click(); await until(async () => !(await there()).includes(`Second${EXT}`), 'the file is gone'); await a.close(); await b.sees(['Bench Anna', 'Third']);
});
test('both change the same project: a question, and both versions stay', async (open) => {
  const a = await open(); await a.add('Table'); await a.state('saved'); const b = await open(); await b.state('saved');
  await a.context.setOffline(true); await a.length(1500); await a.state('offline'); await b.length(1900); await until(async () => Object.values((await saved()).projects)[0].link.includes('length=1900'), 'the other length in the file');
  await a.context.setOffline(false); await a.look(); await a.app.locator('.cloud-box button[value=theirs]').click({ timeout: 60000 }); await until(async () => (await there()).length === 2, 'two files'); await a.state('saved');
  assert.deepEqual(Object.values((await saved()).projects).map((p) => p.link.match(/length=(\d+)/)[1]).sort(), ['1500', '1900']);
});
test('without a network work goes on, also after loading again', async (open) => {
  const a = await open(); await a.add('Shed'); await a.state('saved');
  await a.context.route('**/remote.php/**', (r) => r.abort()); await a.length(1800); await a.state('offline');
  await a.page.reload(); await a.ready(); assert.equal(await a.app.locator('#p_length').inputValue(), '1800', 'the open project is still there');
  await a.context.unroute('**/remote.php/**'); await a.look(); await a.state('saved');
  assert.match(Object.values((await saved()).projects)[0].link, /length=1800/);
});
test('the session ends: nothing is lost, and it goes on after logging in again', async (open) => {
  const a = await open(); await a.add('Before'); await a.state('saved');
  await a.context.clearCookies(); await a.add('After'); await a.state('offline');
  await until(() => a.app.locator('#notice').getByText('log in again').isVisible(), 'it says so');
  await a.page.screenshot({ path: path.join(OUT, 'login.png') });
  const tab = await a.context.newPage(); await tab.goto(`${SITE}/index.php/login`); await tab.fill('#user', UID.anna); await tab.fill('#password', PASS); await tab.keyboard.press('Enter'); await tab.waitForURL(/apps/);
  await a.page.reload(); await a.ready(); await a.state('saved'); await until(async () => names(await saved()).length === 2, 'both in the file');   // as the message says
});
test('another person in the same browser sees nothing of the first', async (open) => {
  const a = await open(); await a.add('Private'); await a.state('saved');
  await a.context.clearCookies(); await a.login('bo'); await a.state('loose'); assert.deepEqual(await a.projects(), []);
  await a.add('Of Bo'); await a.state('saved'); assert.deepEqual(names(await saved('bo')), ['Of Bo']); assert.deepEqual(names(await saved('anna')), ['Private']);
});
test('closing at once after a change still saves it', async (open) => {
  const a = await open(); await a.add('Quick'); await a.state('saved'); await a.length(1650);
  await a.page.waitForTimeout(300); await a.page.goto('about:blank');
  await a.page.goto(`${SITE}/index.php/apps/buildplans/`); // what was not out yet is in this browser, and goes at the next visit
  await until(async () => Object.values((await saved()).projects)[0].link.includes('length=1650'), 'the last change');
});
test('a copy from the public site is opened beside what is there', async (open) => {
  const a = await open(); await a.add('Here'); await a.state('saved'); await a.project();
  const file = { app: 'buildplans', version: 1, projects: { old1: { name: '<img src=x onerror=alert(1)>', made: 1, saved: 1, link: '#stool?v=2' } }, gone: {} };
  await a.app.locator('#syncOpen').setInputFiles({ name: 'copy.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) });
  await until(async () => names(await saved()).length === 2, 'both are a file'); assert.equal(await a.app.locator('#projectList img').count(), 0);
});
test('the page only for who is logged in, and of the files of the app only its data', async (open) => {
  const a = await open(), data = await a.frame().evaluate(() => JSON.parse(/** @type {any} */ (document.querySelector('meta[name=nextcloud]')).content).data);
  const get = (u) => a.context.request.get(SITE + u, { maxRedirects: 0 }).then((r) => r.status());
  assert.equal(await get(`${data}catalogue/timber_se.yaml`), 200); assert.equal(await get(`${data}configurator/i18n/nl.json`), 200);
  for (const u of ['configurator/i18n/../../../current', 'configurator/i18n/%2e%2e/%2e%2e/%2e%2e/%2e%2e/appinfo/info.xml', 'configurator/js/app/start.js', 'catalogue/..%2f..%2f..%2fcurrent.yaml']) assert.notEqual(await get(data + u), 200, u);
  // the data are as public as the repository, for the page in the app of a phone, which has no session; the pages themselves and the files of a person are not
  for (const u of [new URL(a.frame().url()).pathname, '/index.php/apps/buildplans/', `/remote.php/dav/${files('anna')}/`]) assert.notEqual((await fetch(SITE + u, { redirect: 'manual' })).status, 200, `${u} without a login`);
  assert.match(await a.frame().evaluate(async () => { document.querySelector('#share').click(); await new Promise((ok) => setTimeout(ok, 300)); return document.querySelector('#share').textContent; }), /Cop/);
});
// ---------- the shopping list as tasks ----------
const cal = (list, name = '') => `calendars/${encodeURIComponent(UID.anna)}/${list}/${name}`;
/** The lists the app made: another name when one is in the trash of the calendars. */
async function ownLists(user = 'anna') {
  const r = await dav(user, 'PROPFIND', `calendars/${encodeURIComponent(UID[user])}/`, { headers: { Depth: '1' } });
  return [...(await r.text()).matchAll(/<d:href>[^<]*\/(buildplans(?:-\d+)?)\/<\/d:href>/g)].map((m) => m[1]);
}
/** The tasks as an app on a phone gets them: name of the file → text. */
async function tasks(list) {
  list ??= (await ownLists())[0]; if (!list) return null;
  const r = await dav('anna', 'PROPFIND', cal(list), { headers: { Depth: '1' } }); if (!r.ok) return null;
  const out = new Map();
  for (const [, n] of (await r.text()).matchAll(/<d:href>[^<]*\/([^/<]+\.ics)<\/d:href>/g)) out.set(n, (await (await dav('anna', 'GET', cal(list, n))).text()).replace(/\r\n[ \t]/g, ''));
  return out;
}
const summaries = (all) => [...all.values()].map((x) => x.match(/SUMMARY:(.*)/)[1].trim()).sort();
/** Ticks a line off as an app on a phone does. */
const tickOff = async (name, text) => dav('anna', 'PUT', cal((await ownLists())[0], name), { body: text.replace('PRIORITY:1\r\n', '').replace(/STATUS:NEEDS-ACTION/, 'STATUS:COMPLETED\r\nCOMPLETED:20270101T120000Z').replace('END:VTODO', 'PRIORITY:1\r\nEND:VTODO'), headers: { 'Content-Type': 'text/calendar' } });
async function send(d, list) {
  await d.app.locator('[role=tab][data-tab=purchase]').click(); await d.app.locator('#tasksOpen').click();
  if (list) await d.app.locator('#taskList').selectOption({ label: list });
  await d.app.locator('#tasksDialog form .button:not(.silent)').click(); await d.app.locator('#tasksStop').waitFor();
  await d.app.locator('#tasksDialog [data-do=close]').click();
}
test('another account logs in in the same browser: the old page touches nothing and says so', async (open) => {
  const a = await open(); await a.add('Hers'); await a.state('saved'); await send(a); await a.state('saved'); const before = await tasks();
  const tab = await a.context.newPage(), b = new Device(a.context, tab, a.bad); await a.context.clearCookies(); await b.login('bo');
  await a.length(2100); await a.state('offline'); await a.page.waitForTimeout(4000); await a.state('offline');
  assert.deepEqual(Object.values((await saved()).projects).map((p) => [p.name, !!p.tasks]), [['Hers', true]], 'still linked to its list');
  assert.deepEqual(await tasks(), before); assert.deepEqual(await there('bo'), []);
  const own = await a.frame().evaluate(() => Object.keys(localStorage).filter((k) => k.includes('project.')).map((k) => JSON.parse(localStorage[k]).tasks));
  assert.equal(own.length, 1); assert.ok(own[0], 'and here too');
});
test('tasks: taken out on one device, also on the other; a tick just before comes along', async (open) => {
  const a = await open(); await a.add('Shelf'); await a.state('saved'); await send(a); await a.state('saved');
  const b = await open('anna'); await b.state('saved'); await b.state('saved');
  const [name, text] = [...await tasks()][0]; await until(async () => (await tickOff(name, text)).ok, 'ticked off');
  await a.app.locator('#tasksOpen').click(); await a.app.locator('#tasksStop').click(); await until(async () => (await tasks())?.size === 0, 'all gone');
  await until(() => a.app.locator('#tasksDialog .items input').first().isVisible(), 'the tick is here'); await a.app.locator('#tasksDialog [data-do=close]').click();
  await b.look(); await b.state('saved'); await b.length(1900); await b.state('saved'); await b.page.waitForTimeout(5000);
  assert.equal((await tasks()).size, 0, 'the other device does not put it back'); assert.deepEqual(Object.values((await saved()).projects).map((p) => p.tasks), [undefined]);
});
test('tasks: send, follow the design, tick off outside the app, put in the stock', async (open) => {
  const a = await open(); await a.add('Bench; oak, big'); await a.state('saved'); assert.equal(await tasks(), null, 'off until somebody sends it');
  await send(a); const first = await tasks(); assert.ok(first.size > 3);
  assert.ok([...first.values()].every((x) => x.includes('CATEGORIES:Bench\\; oak\\, big')), 'the name of the project');
  await a.length(2000); await until(async () => JSON.stringify(summaries(await tasks())) !== JSON.stringify(summaries(first)), 'the tasks follow');
  await a.page.waitForTimeout(5000);
  const [name, text] = [...await tasks()].find(([, x]) => /SUMMARY:\d+ × 45/.test(x)); await until(async () => (await tickOff(name, text)).ok, 'ticked off');
  await a.look(); await a.app.locator('#notice').getByRole('button', { name: 'Put in the stock' }).click();
  await a.app.locator('#tasksDialog .items').first().waitFor(); await a.page.screenshot({ path: path.join(OUT, 'tasks.png') });
  assert.equal(await a.app.locator('#tasksDialog .items input').count(), 1); assert.deepEqual((await saved()).stock.bookings, [], 'not before somebody says so');
  await a.app.locator('#bookBought').click(); await until(async () => (await saved()).stock.bookings.length === 1, 'one booking in the file');
  await a.page.waitForTimeout(6000); const now = await tasks();
  assert.match(now.get(name), /STATUS:COMPLETED/); assert.match(now.get(name), /PRIORITY:1/, 'what somebody added stays');
  assert.equal([...now.values()].filter((x) => /SUMMARY:\d+ × 45/.test(x) && x.match(/SUMMARY:(.*)/)[1] === text.match(/SUMMARY:(.*)/)[1]).length, 1);
});
test('tasks: made: what was bought stays ticked off; once more: the list opens again, and a second purchase is booked', async (open) => {
  const a = await open(); await a.add('Twice'); await a.state('saved'); await send(a); await a.state('saved');
  const d = a.app.locator('#tasksDialog'), buy = async () => {
    for (const [name, text] of await tasks()) if (/NEEDS-ACTION/.test(text)) await until(async () => (await tickOff(name, text)).ok, 'ticked off');
    await a.look(); await a.app.locator('#notice').getByRole('button', { name: 'Put in the stock' }).click(); await a.app.locator('#bookBought').click(); await a.app.locator('#bookBought').waitFor({ state: 'detached' }); await d.locator('[data-do=close]').click(); await a.state('saved');
  };
  const items = async () => { const b = (await saved()).stock.bookings; return b.filter((x) => x.what === 'add').reduce((s, x) => s + x.in.length, 0); };
  await buy(); await until(async () => await items() > 5, 'what was bought is in the file'); const first = await items(), all = await tasks(); assert.ok([...all.values()].every((x) => x.includes('STATUS:COMPLETED')));
  await a.app.locator('#stockMade').click(); await a.app.locator('#bookBuilt').click(); await until(async () => (await saved()).stock.bookings.some((b) => b.what === 'built'), 'made');
  await a.page.keyboard.press('Escape'); await a.page.waitForTimeout(6000); assert.deepEqual(await tasks(), all, 'made: the tasks stay as they are');
  await a.app.locator('#tasksOpen').click(); await a.page.screenshot({ path: path.join(OUT, 'made.png') }); await a.app.locator('#tasksAgain').click(); await a.app.locator('#taskList').waitFor(); await d.locator('[data-do=close]').click();
  await until(async () => [...(await tasks()).values()].some((x) => x.includes('NEEDS-ACTION')), 'open again'); await a.state('saved');
  const open2 = [...(await tasks()).values()].filter((x) => x.includes('NEEDS-ACTION')).length; await buy(); await until(async () => await items() > first, 'the second purchase is in the file'); assert.equal(await items(), first + open2, 'every line of the second purchase is in the stock');
});
test('tasks: nothing double on a second device, also in another language; ticks go out', async (open) => {
  const a = await open(); await a.add('Table'); await a.state('saved'); await send(a); await a.state('saved');
  const before = await tasks(), b = await open('anna', { locale: 'nl-NL' }); await b.state('saved'); await b.page.waitForTimeout(8000);
  const after = await tasks(); assert.deepEqual([...after].sort(), [...before].sort(), 'nothing written again');
  await b.app.locator('[role=tab][data-tab=purchase]').click(); await b.app.locator('#showChecklist').click(); await b.app.locator('#checklist label').first().click();
  await until(async () => [...(await tasks()).values()].filter((x) => x.includes('STATUS:COMPLETED')).length === 1, 'the tick is in the tasks');
  await a.look(); await until(() => a.app.locator('#notice').getByText('Ticked off in your tasks: 1').isVisible(), 'and on the first device');
});
test('tasks: an existing list, taking them out, and a deleted project', async (open) => {
  const body = '<?xml version="1.0"?><c:mkcalendar xmlns:d="DAV:" xmlns:c="urn:ietf:params:xml:ns:caldav"><d:set><d:prop><d:displayname>Home</d:displayname><c:supported-calendar-component-set><c:comp name="VTODO"/></c:supported-calendar-component-set></d:prop></d:set></c:mkcalendar>';
  await gone('anna', cal('home')); await dav('anna', 'MKCALENDAR', cal('home'), { body, headers: { 'Content-Type': 'application/xml' } });
  const own = 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:x\r\nBEGIN:VTODO\r\nUID:mine\r\nDTSTAMP:20270101T000000Z\r\nSUMMARY:Call mum\r\nEND:VTODO\r\nEND:VCALENDAR\r\n';
  await dav('anna', 'PUT', cal('home', 'mine.ics'), { body: own, headers: { 'Content-Type': 'text/calendar' } });
  const a = await open(); await a.add('Stool'); await a.state('saved'); await send(a, 'Home');
  assert.ok((await tasks('home')).size > 2); await a.app.locator('#tasksOpen').click(); await a.app.locator('#tasksStop').click();
  await until(async () => JSON.stringify(summaries(await tasks('home'))) === '["Call mum"]', 'only our own are gone');
  await until(() => a.app.locator('#tasksDialog form .button').first().isEnabled(), 'ready'); await a.app.locator('#tasksDialog [data-do=close]').click();
  await send(a, 'Home'); assert.ok((await tasks('home')).size > 2); await a.project(); await a.app.locator('#projectList [data-do=delete]').click();
  await a.look(); await until(async () => (await tasks('home')).size === 1, 'the project is gone, and so are its tasks'); await gone('anna', cal('home'));
});

test('receipt: a photo is read, goes into the stock and the file', async (open) => {
  const a = await open(), away = [], loaded = []; a.page.on('request', (r) => { if (r.method() === 'POST' || r.method() === 'PUT') away.push(r); });
  a.page.on('response', (r) => { if (r.url().includes('tesseract')) loaded.push(`${r.status()} ${r.url().split('/').pop()}`); });
  await a.app.locator('#stockBlock summary').click(); await a.app.locator('#stockOpen').click(); await a.app.locator('#stockDialog [data-do=scan]').click();
  const text = 'BYGGMAX EXEMPELSTAD\nKvitto 1001\n\nREGEL 45X45 2400\n  2 st x 41,90               83,80\nTRALLSKRUV C4 4,2X55 250ST  149,00\n\nTOTALT                     232,80\nKORT  VISA ************1234';
  const draw = await a.context.newPage(), picture = await photo(draw, text, { angle: 2, noise: 15 }); await draw.close();
  const d = a.app.locator('#receiptDialog'); await d.locator('input[type=file]').last().setInputFiles({ name: 'receipt.jpg', mimeType: 'image/jpeg', buffer: picture });
  await d.getByRole('group', { name: 'REGEL 45X45' }).waitFor({ timeout: 100000 }).catch((e) => { throw new Error(`${e.message}\n${loaded.join(', ')}`); });
  for (const f of ['nld.traineddata.gz', 'swe.traineddata.gz', 'tesseract-core-simd-lstm.wasm', 'worker.min.js']) assert.ok(loaded.includes(`200 ${f}`), `${f}: ${loaded.join(', ')}`);
  await d.locator('[data-do=book]').click(); await until(async () => (await saved())?.stock.bookings.length === 1, 'the booking is in the file');
  const file = JSON.stringify(await saved()); assert.match(file, /"what":"receipt"/); assert.ok(!/VISA|\*\*\*/.test(file), 'nothing of the payment');
  assert.ok(away.every((r) => r.url().includes('/remote.php/dav/files/') || !(r.postData() ?? '').includes('image')), 'the photo stays here');
});
test('on a phone, in Dutch and dark', async (open) => {
  const a = await open('anna', { viewport: { width: 375, height: 760 }, hasTouch: true, isMobile: true, locale: 'nl-NL', colorScheme: 'dark' });
  await a.project(); await a.page.screenshot({ path: path.join(OUT, 'phone.png') });
  const fits = async () => { const [w, room] = await a.frame().evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]); assert.ok(w <= room, `${w} px wide on ${room} px`); };
  await fits(); await a.close();
  await a.add('Een werkbank met een heel lange naam voor in de schuur'); await send(a); await a.app.locator('#showChecklist').click();
  await a.app.locator('#checklist label').first().click(); await a.app.locator('#tasksOpen').click(); await a.app.locator('#tasksStop').waitFor();
  await a.page.screenshot({ path: path.join(OUT, 'phone-tasks.png') }); await fits();
  await a.frame().evaluate(fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8'));
  const bad = await a.frame().evaluate(async () => (await /** @type {any} */ (window).axe.run('#tasksDialog')).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' ').slice(0, 200)}`));
  assert.deepEqual(bad, [], 'axe');
});

// ---------- running ----------
fs.mkdirSync(OUT, { recursive: true });
const words = process.argv.slice(2).filter((a) => !a.startsWith('--')), chosen = tests.filter((x) => !words.length || words.some((w) => x.name.includes(w)));
const server = spawn('bash', [path.join(ROOT, 'tools/nextcloud-server.sh'), process.env.NEXTCLOUD_DIR ?? path.join(ROOT, 'tools/out/nextcloud-server')], { stdio: ['ignore', 'inherit', 'inherit'] });
const ended = new Promise((_, no) => server.once('exit', (code) => no(new Error(`the server stopped (${code})`)))); ended.catch(() => {});
for (const s of ['SIGTERM', 'SIGINT']) process.once(s, () => { server.kill('SIGTERM'); process.exit(1); });
let failed = 0;
try {
  const up = async () => { for (;;) { try { if ((await fetch(`${SITE}/status.php`)).ok) return; } catch { /* not yet */ } await new Promise((ok) => setTimeout(ok, 500)); } };
  await Promise.race([up(), ended]);
  const browser = await startBrowser();
  for (const x of chosen) {
    for (const u of ['anna', 'bo']) { await dav(u, 'DELETE', `${files(u)}/Buildplans`); for (const l of await ownLists(u)) await gone(u, `calendars/${encodeURIComponent(UID[u])}/${l}`); }
    const open = [], t0 = Date.now(); let problem = null;
    try { await x.run(async (user, options) => { const d = await Device.open(browser, user, options); open.push(d); return d; }); assert.deepEqual(open.flatMap((d) => d.bad), [], 'errors in the page'); }
    catch (e) { problem = e; failed++; for (const [i, d] of open.entries()) await d.page.screenshot({ path: path.join(OUT, `${x.name.replace(/\W+/g, '-').slice(0, 60)}-${i}.png`) }).catch(() => {}); }
    console.log(`${problem ? '✗' : '✓'} ${x.name} (${((Date.now() - t0) / 1000).toFixed(1)} s)${problem ? `\n    ${String(problem.stack ?? problem).split('\n').slice(0, 8).join('\n    ')}` : ''}`);
    if (problem && process.env.GITHUB_ACTIONS) console.log(`::error title=${x.name.replace(/[,:]/g, ' ')}::${String(problem.stack ?? problem).slice(0, 2500).replaceAll('%', '%25').replaceAll('\n', '%0A')}`);   // on the page of the run
    for (const d of open) await d.context.close();
  }
  await browser.close();
} finally { server.kill('SIGTERM'); }
console.log(`\n${chosen.length - failed} of ${chosen.length} tests passed`);
process.exit(failed || !chosen.length ? 1 : 0);
