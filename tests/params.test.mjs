// Share links (#design?a=1&b=2): only valid values come through.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readParams, writeParams } from '../configurator/js/app/params.js';

const design = { parameters: [
  { id: 'length', type: 'number', min: 300, max: 2000, step: 10 },
  { id: 'wood', type: 'choice', options: [{ value: 'a' }, { value: 'b' }] },
  { id: 'door', type: 'tick' },
  { id: 'finish', type: 'finish' },
] };

test('valid values keep their type', () => {
  assert.deepEqual(readParams(design, '?length=1205&wood=b&door=1&finish=oil'), { length: 1205, wood: 'b', door: true, finish: 'oil' });
});
test('numbers are limited like in the form, nonsense falls back to the default', () => {
  assert.deepEqual(readParams(design, 'length=99999'), { length: 2000 });
  assert.deepEqual(readParams(design, 'length=-5'), { length: 300 });
  for (const v of ['abc', '', 'NaN', 'Infinity', '%20']) assert.deepEqual(readParams(design, `length=${v}`), {}, v);
});
test('unknown parameters and choices are ignored', () => {
  assert.deepEqual(readParams(design, 'wood=<img src=x onerror=alert(1)>&__proto__=1&foo=2&door=0'), { door: false });
});
test('writing and reading give the same settings', () => {
  const std = { length: 1000, wood: 'a', door: false }, p = { length: 1500, wood: 'b', door: true };
  assert.deepEqual(readParams(design, writeParams(p, std)), p);
});
test('a choice with numbers (width of a kitchen cabinet) survives the link and stays a number', () => {
  const o = { parameters: [{ id: 'width', type: 'choice', options: [{ value: 500 }, { value: 600 }] }] };
  assert.deepEqual(readParams(o, writeParams({ width: 500 }, { width: 600 })), { width: 500 });
  assert.deepEqual(readParams(o, 'width=501'), {});
});
