// The files that every app shares (npm run common) and the list for offline use.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { commonProblems } from '../tools/common.mjs';
import { ROOT } from '../tools/lib.mjs';

test('the files that belong to every app are the ones in tools/common.json', () => assert.deepEqual(commonProblems(), []));
test('configurator/sw.js knows the files as they are (npm run offline)', () => {
  const r = spawnSync(process.execPath, ['tools/offline.mjs', '--check'], { cwd: ROOT, encoding: 'utf8' }); assert.equal(r.status, 0, r.stdout + r.stderr);
});
