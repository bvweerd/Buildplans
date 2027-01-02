// A project as a file of its own in Nextcloud: what is in it, and what two devices and two people see of it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Projects } from '../configurator/js/app/projects.js';
import { cleanProject, fromFile, toFile } from '../configurator/js/app/sync/projectFile.js';

const LINK = '#stool?v=2&height=450', r = { name: 'Stool', made: 1, saved: 2, link: LINK };
const store = () => { const map = new Map(); return /** @type {any} */ ({ get length() { return map.size; }, key: (i) => [...map.keys()][i] ?? null, getItem: (k) => map.get(k) ?? null, setItem: (k, v) => { map.set(k, String(v)); }, removeItem: (k) => { map.delete(k); } }); };

test('there and back: the same project, known by the same key', () => {
  const file = toFile('a1', r, 'anna');
  assert.deepEqual(file, { app: 'buildplans', version: 1, key: 'a1', name: 'Stool', made: 1, saved: 2, link: LINK });
  const other = fromFile(file, 'anna'); assert.deepEqual(other, { ...r, key: 'a1' });
  assert.deepEqual(toFile('b2', other, 'anna'), file, 'another device has another id, and writes the same file');
});
test('a list of tasks belongs to a person', () => {
  const file = toFile('a1', { ...r, tasks: 'hers' }, 'anna'), his = fromFile(file, 'bo');
  assert.equal(his.tasks, undefined); assert.deepEqual(his.others, { anna: 'hers' });
  const both = toFile('x', { ...his, tasks: 'his' }, 'bo'); assert.deepEqual(both.tasks, { anna: 'hers', bo: 'his' });
  assert.equal(fromFile(both, 'anna').tasks, 'hers');
});
test('something else is not taken for a project', () => {
  const good = toFile('a1', r, 'anna');
  for (const x of [null, [], {}, { ...good, app: 'other' }, { ...good, version: 2 }, { ...good, link: 'javascript:alert(1)' }, { ...good, link: '#noSuchDesign' }, { ...good, name: 3 }, { ...good, saved: 1e300 }, { ...good, link: `#stool?x=${'1'.repeat(20000)}` }]) assert.throws(() => cleanProject(x), JSON.stringify(x)?.slice(0, 80));
  const odd = cleanProject({ ...good, more: 1, key: '../x', tasks: { anna: 5, bo: 'x' } });
  assert.deepEqual(Object.keys(odd), ['app', 'version', 'name', 'made', 'saved', 'link', 'tasks']); assert.deepEqual(odd.tasks, { bo: 'x' });
});
test('the browser keeps the key, who else has a list, and which file it is', () => {
  const projects = new Projects(store()), id = projects.newId();
  projects.put(id, fromFile({ .../** @type {any} */ (toFile('a1', { ...r, tasks: 'hers' }, 'anna')) }, 'bo'));
  assert.equal(projects.keyOf(id), 'a1'); assert.deepEqual(projects.get(id)?.others, { anna: 'hers' });
  projects.save(id, '#stool?v=2&height=500', LINK); projects.rename(id, 'Other');
  assert.equal(projects.keyOf(id), 'a1'); assert.deepEqual(projects.get(id)?.others, { anna: 'hers' });
  projects.setFile(id, { id: '7' }); assert.deepEqual(projects.file(id), { id: '7' });
  projects.remove(id); assert.equal(projects.file(id), null); assert.equal(projects.list().length, 0);
});
