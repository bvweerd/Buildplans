// Share links (#design?a=1&b=2): only valid values come through.
import test from 'node:test';
import assert from 'node:assert/strict';
import { leesParams, schrijfParams } from '../configurator/js/app/params.js';

const ontwerp = { parameters: [
  { id: 'lengte', type: 'getal', min: 300, max: 2000, stap: 10 },
  { id: 'hout', type: 'keuze', opties: [{ waarde: 'a' }, { waarde: 'b' }] },
  { id: 'deur', type: 'vink' },
  { id: 'afwerking', type: 'afwerking' },
] };

test('valid values keep their type', () => {
  assert.deepEqual(leesParams(ontwerp, '?lengte=1205&hout=b&deur=1&afwerking=olie'), { lengte: 1205, hout: 'b', deur: true, afwerking: 'olie' });
});
test('numbers are limited like in the form, nonsense falls back to the default', () => {
  assert.deepEqual(leesParams(ontwerp, 'lengte=99999'), { lengte: 2000 });
  assert.deepEqual(leesParams(ontwerp, 'lengte=-5'), { lengte: 300 });
  for (const v of ['abc', '', 'NaN', 'Infinity', '%20']) assert.deepEqual(leesParams(ontwerp, `lengte=${v}`), {}, v);
});
test('unknown parameters and choices are ignored', () => {
  assert.deepEqual(leesParams(ontwerp, 'hout=<img src=x onerror=alert(1)>&__proto__=1&foo=2&deur=0'), { deur: false });
});
test('writing and reading give the same settings', () => {
  const std = { lengte: 1000, hout: 'a', deur: false }, p = { lengte: 1500, hout: 'b', deur: true };
  assert.deepEqual(leesParams(ontwerp, schrijfParams(p, std)), p);
});
test('a choice with numbers (width of a kitchen cabinet) survives the link and stays a number', () => {
  const o = { parameters: [{ id: 'breedte', type: 'keuze', opties: [{ waarde: 500 }, { waarde: 600 }] }] };
  assert.deepEqual(leesParams(o, schrijfParams({ breedte: 500 }, { breedte: 600 })), { breedte: 500 });
  assert.deepEqual(leesParams(o, 'breedte=501'), {});
});
