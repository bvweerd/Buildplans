// Makes the app for Nextcloud from nextcloud/ and the site itself: tools/out/nextcloud/buildplans, packed as buildplans.tar.gz beside it.
//   npm run nextcloud
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { ROOT } from './lib.mjs';

const DIST = path.join(ROOT, 'tools/out/nextcloud'), OUT = path.join(DIST, 'buildplans'), WEB = path.join(OUT, 'web');
const git = (/** @type {string[]} */ ...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' });
// what git knows, and new files that are not ignored: nothing else of this folder gets into the package
const files = git('ls-files', '-co', '--exclude-standard', '-z', 'configurator', 'catalogue', 'gallery').split('\0').filter((f) => f && fs.existsSync(path.join(ROOT, f))).sort();

// The controller fills in {base} and sends the content security policy as a header: Nextcloud allows no <base> element. The
// gallery stays on the public site; choosing a design has the same pictures.
const source = fs.readFileSync(path.join(ROOT, 'configurator/index.html'), 'utf8');
const page = source.replace(/^\s*<(meta http-equiv="Content-Security-Policy"|link rel="canonical"|a class="galleryLink" href="\.\.\/gallery\/").*\r?\n/gm, '')
  .replace(/(href|src)="(?=(css|js|vendor)\/)/g, '$1="{base}').replace(/"\.\/(?=vendor\/)/g, '"{base}');
if ((page.match(/\{base\}/g) ?? []).length < 10 || /Content-Security-Policy|\.\.\/gallery|"\.\/|(href|src)="(css|js|vendor)\//.test(page)) throw new Error('configurator/index.html looks different: adapt tools/nextcloud.mjs');

// Browsers keep the files of apps for months: the name of the folder follows from what is in it.
const hash = createHash('sha256').update(page);
for (const f of files) hash.update(f).update(fs.readFileSync(path.join(ROOT, f)));
const version = hash.digest('hex').slice(0, 10);

fs.rmSync(DIST, { recursive: true, force: true });
fs.cpSync(path.join(ROOT, 'nextcloud'), OUT, { recursive: true });
for (const f of files) {
  const to = path.join(WEB, version, f);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(path.join(ROOT, f), to);
}
fs.writeFileSync(path.join(WEB, version, 'configurator/index.html'), page);
fs.writeFileSync(path.join(WEB, 'current'), `${version}\n`);
fs.copyFileSync(path.join(ROOT, 'LICENSE'), path.join(OUT, 'LICENSE'));
execFileSync('tar', ['--owner=0', '--group=0', '-czf', 'buildplans.tar.gz', 'buildplans'], { cwd: DIST });
console.log(`tools/out/nextcloud/buildplans.tar.gz · ${version} · ${Math.round(fs.statSync(path.join(DIST, 'buildplans.tar.gz')).size / 1024)} kB`);
