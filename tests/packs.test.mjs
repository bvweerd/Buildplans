// The shopping list buys what the shop sells: sanding discs and glue in the cheapest packs that are enough.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cat } from '../tools/lib.mjs';
import { makeFasteningList, makeFinish } from '../configurator/js/analysis/lists.js';

/** A part with one face of this many m². */
const board = (m2) => ({ surfaces: [{ pts: [[0, 0, 0], [1000, 0, 0], [1000, m2 * 1000, 0], [0, m2 * 1000, 0]] }] });

test('sanding discs: two per m², the cheapest packs', () => {
  const discs = (m2) => { const { m2: is, lines } = makeFinish([board(m2)], cat, 'none'); assert.ok(Math.abs(is - m2) < 1e-6, `${is} m²`); return [lines.at(-1).buying, lines.at(-1).price]; };
  assert.deepEqual(discs(1), ['1 × 5 discs', 59.95]);
  assert.deepEqual(discs(5), ['2 × 5 discs', 119.9]);
  assert.deepEqual(discs(9), ['1 × 25 discs', 199]);           // 4 small packs would cost more
  assert.deepEqual(discs(14), ['1 × 25 discs + 1 × 5 discs', 258.95]);
});

test('indoor glue: a small bottle when that is enough; outdoor glue only as 750 ml', () => {
  const glue = (n, outside) => { const l = makeFasteningList([], cat, { glueLine: n, outside }).at(-1); return [l.buying, l.priceSt]; };
  assert.deepEqual(glue(20, false), ['1 × 100 ml', cat.fix.other.glueLine_inside.small.price]);
  assert.deepEqual(glue(21, false), ['1 × 750 ml', cat.fix.other.glueLine_inside.price]);
  assert.deepEqual(glue(4, true), ['1 × 750 ml', cat.fix.other.glueLine_outside.price]);
});
