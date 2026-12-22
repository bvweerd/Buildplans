// Share links made with the Dutch version (before the translation to English) open the same design with the same
// result. The fixture was made with that version: every design, its defaults, random settings and every choice once.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ontwerpen, draai } from '../tools/lib.mjs';
import { digest } from '../tools/digest.mjs';
import { leesParams } from '../configurator/js/app/params.js';

const links = JSON.parse(fs.readFileSync(new URL('./fixtures/links-v1.json', import.meta.url), 'utf8'));

test('old links give the same geometry, fastenings, checks and price', () => {
  assert.equal(new Set(links.map((l) => l.link.slice(1).split('?')[0])).size, 116);
  const wrong = [];
  for (const { link, ...expected } of links) {
    const [id, query] = link.slice(1).split('?');
    const o = ontwerpen.find((x) => x.id === id);
    const got = o && digest(draai(o, leesParams(o, query ?? '')).r);
    if (JSON.stringify(got) !== JSON.stringify(expected)) wrong.push(link);
  }
  assert.deepEqual(wrong, []);
});
