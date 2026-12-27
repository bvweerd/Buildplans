// The page loads a design only when somebody asks for it: the list it knows beforehand has to say the same as the register.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { ROOT, designs } from '../tools/lib.mjs';
import { LIST } from '../configurator/js/designs/list.js';
import { loadDesign } from '../configurator/js/designs/load.js';

test('list.js and the preloads in index.html are up to date (npm run register)', () => {
  execFileSync(process.execPath, [path.join(ROOT, 'tools/register.mjs'), '--check'], { stdio: 'pipe' });
});

test('every design loads by itself and is the one of the register', async () => {
  assert.deepEqual(LIST.map((x) => x.id), designs.map((o) => o.id));
  for (const o of designs) assert.equal(await loadDesign(o.id), o, o.id);
  await assert.rejects(loadDesign('nothing'));
});
