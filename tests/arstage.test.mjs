// The model for augmented reality (app/common/arstage.js): in metres, in the right place, and standing on the ground.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { USDZExporter } from 'three/addons/exporters/USDZExporter.js';
import { bake, sidesOf, still } from '../configurator/js/app/common/arstage.js';
import { thingOf } from '../configurator/js/app/ar.js';

/** A block in mm, z up, from one corner to the other. */
const block = (a, b, material, layer) => ({ geometry: new THREE.BoxGeometry(...a.map((v, i) => b[i] - v)).translate(...a.map((v, i) => (v + b[i]) / 2)), material, layer });
const wood = new THREE.MeshStandardMaterial({ color: '#cc9955' }), glass = new THREE.MeshStandardMaterial({ color: '#aaccdd', transparent: true, opacity: 0.4, side: THREE.DoubleSide });
const box = { min: [1000, 2000, -500], max: [3000, 3000, 1500] };
const items = [block([1000, 2000, -500], [1100, 2100, 1500], wood, 'frame'), block([2900, 2900, 0], [3000, 3000, 1500], wood, 'frame'), block([1100, 2000, 200], [2900, 2010, 900], glass, 'panes')];
const sizeOf = (o) => { o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o, true); return [...b.min.toArray(), ...b.max.toArray()].map((v) => Math.round(v * 1e4) / 1e4 + 0); };

test('mm with z up become metres with y up, the ground at 0 and the front nearest', () => {
  const g = bake({ items, box, ground: 0 });
  assert.deepEqual(sizeOf(g), [0, -0.5, 0, 2, 1.5, 1]);
  assert.equal(g.children.length, 2, 'one mesh per material and layer');
  const post = new THREE.Box3().setFromObject(bake({ items: [items[0]], box, ground: 0 }), true); // the front left post: y = 2000 is the front, so the largest z
  assert.ok(Math.abs(post.max.x - 0.1) < 1e-6 && Math.abs(post.max.z - 1) < 1e-6 && Math.abs(post.min.z - 0.9) < 1e-6);
});

test('normals point outwards, so the light falls on the right side', () => {
  const { position: p, normal: n } = bake({ items: [items[0]], box, ground: 0 }).children[0].geometry.attributes, mid = [0.05, 0.5, 0.95];
  for (let i = 0; i < p.count; i++) assert.ok([0, 1, 2].reduce((s, k) => s + (p.array[3 * i + k] - mid[k]) * n.array[3 * i + k], 0) > 0);
});

test('the sides of an L-shaped outline are the ends of its outermost edges', () => {
  const L = [[0, 0], [6000, 0], [6000, 8000], [4000, 8000], [4000, 4000], [0, 4000]];
  assert.deepEqual(sidesOf(L, { min: [0, 0, 0], max: [6000, 8000, 0] }), { front: [[0, 8], [6, 8]], back: [[4, 0], [6, 0]], left: [[0, 4], [0, 8]], right: [[6, 0], [6, 8]] });
});

test('for an iPhone: on the table it stands on its feet, in true size nothing goes deep into the ground', () => {
  const thing = { items, box, ground: 0, low: 0 };
  assert.deepEqual(sizeOf(still(thing, 0.8)), [-0.4, 0, -0.2, 0.4, 0.8, 0.2]);
  assert.deepEqual(sizeOf(still(thing, null)), [-1, -0.01, -1, 1, 1.5, 0]);
});

test('on the table the lowest point that shows decides, not the box', () => {
  const pipe = block([1500, 2500, -900], [1600, 2600, -400], wood, 'services');   // below the box, as a sewer or a chain
  assert.equal(sizeOf(still({ items: [...items, pipe], box, ground: 0 }, 0.8))[1], 0);
  assert.equal(sizeOf(still({ items: items.slice(1), box, ground: 0 }, 0.8))[1], 0, 'the lowest part is switched off');
});

test('the file for an iPhone is a zip with both materials', async () => {
  const data = await new USDZExporter().parseAsync(still({ items, box, ground: 0 }, 0.8), { quickLookCompatible: true });
  assert.equal(String.fromCharCode(data[0], data[1]), 'PK'); assert.equal((new TextDecoder().decode(data).match(/def Material "/g) ?? []).length, 2);
});

test('the ground: posts are buried, a wall cabinet keeps its height, what hangs below its top stands on the floor', () => {
  const at = (category, z, id) => { const { ground, low } = thingOf({ design: { category, id }, limits: { min: [0, 0, z], max: [1, 1, 2000] } }, []); return [ground, low]; };
  assert.deepEqual(at('Decks, fences & paths', -900), [0, 0]); assert.deepEqual(at('Kitchen & dining', 1400), [0, undefined]); assert.deepEqual(at('Living room', -4), [-4, undefined]); assert.deepEqual(at('Living room', 0), [0, undefined]); assert.deepEqual(at('Stairs, walls & floors', -170, 'cellarHatch'), [0, 0]);
});
