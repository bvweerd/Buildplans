// Gedeeld voor de browser-tools (beeld, galerij, closeup, handleiding, handleidingcheck):
// een statische webserver op de hoofdmap, de browser starten en URL-parameters van een ontwerp lezen.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = createRequire(import.meta.url)('playwright');
export const { readParams } = await import(pathToFileURL(path.join(ROOT, 'configurator/js/app/params.js')).href);

const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.yaml': 'text/plain', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
};

/** Start een webserver op de hoofdmap (vrije poort). Geeft { basis, sluit } met basis = URL van de configurator. */
export async function startServer() {
  const server = http.createServer((req, res) => {
    let f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (f.startsWith(ROOT) && fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] ?? 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  });
  await new Promise((ok) => server.listen(0, ok));
  return { basis: `http://localhost:${server.address().port}/configurator/`, close: () => server.close() };
}

/**
 * Start Chromium. Valt terug op een vooraf geïnstalleerde browser (PW_CHROMIUM of /opt/pw-browsers/chromium)
 * als de browser van de gepinde playwright-versie niet is geïnstalleerd.
 */
export async function startBrowser() {
  let b;
  try { b = await chromium.launch(); } catch (e) {
    const pad = [process.env.PW_CHROMIUM, '/opt/pw-browsers/chromium'].find((p) => p && fs.existsSync(p));
    if (!pad) throw e;
    b = await chromium.launch({ executablePath: pad });
  }
  // de configurator neemt de taal van de browser over: de tools zien de Nederlandse UI, tenzij TAAL=en|sv
  const fresh = b.newPage.bind(b), locale = { nl: 'nl-NL', sv: 'sv-SE' }[process.env.UI_LANG ?? ''] ?? 'en-GB';
  b.newPage = (/** @type {any} */ options = {}) => fresh({ locale, ...options });
  return b;
}
