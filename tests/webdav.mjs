// A small WebDAV server as Nextcloud is one for a page inside it: versions (ETag, If-Match), folders, a session with a token.
import http from 'node:http';
import { createHash } from 'node:crypto';

/** @returns {Promise<any>} { url, files, set: what goes wrong (cut: answers to this method break off; lost: so many writes get no answer; uid: who is logged in), seen: requests, close } */
export async function startWebdav() {
  const files = new Map(), folders = new Set(['/dav/files/anna']), seen = [], set = { token: 'good', status: 0, before: null, uid: 'anna', cut: '', lost: 0 };
  const tag = (t) => `"${createHash('md5').update(t).digest('hex')}"`;
  const server = http.createServer(async (req, res) => {
    let body = ''; for await (const x of req) body += x;
    const { method, headers } = req, path = decodeURIComponent(req.url ?? ''), end = (code, text = '', more = {}) => { res.writeHead(code, { 'X-User-Id': set.uid, ...more }); res.end(text); };
    if (path === '/csrftoken') return end(200, JSON.stringify({ token: set.token }));
    seen.push(`${method} ${path.split('/').pop()}`);
    if (headers.requesttoken !== set.token) return end(401);
    if (set.status) return end(set.status);
    if (set.uid !== path.split('/')[3]) return end(404);   // somebody else’s files
    await set.before?.(method);
    const now = files.get(path), folder = path.slice(0, path.lastIndexOf('/'));
    if (method === 'MKCOL') { if (folders.has(path)) return end(405); folders.add(path); return end(201); }
    // a web server that packs the answer changes ETag, but not OC-ETag
    const version = now === undefined ? {} : { ETag: tag(now).replace(/"$/, '-gzip"'), 'OC-ETag': tag(now) };
    if (method === set.cut) { res.writeHead(200, { ...version, 'Content-Length': '1000' }); res.write('{'); setTimeout(() => res.destroy(), 20); return undefined; }   // the connection breaks halfway
    if (method === 'GET') return now === undefined ? end(404) : headers['if-none-match'] === tag(now) ? end(304, '', version) : end(200, now, version);
    if (method === 'PUT') {
      if (!folders.has(folder)) return end(409);
      if (headers['if-match'] ? now === undefined || headers['if-match'] !== tag(now) : headers['if-none-match'] === '*' && now !== undefined) return end(412);
      files.set(path, body); if (set.lost > 0) { set.lost--; res.destroy(); return undefined; }   // written, but the answer gets lost
      return end(now === undefined ? 201 : 204, '', { 'OC-ETag': tag(body) });
    }
    return end(405);
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', () => ok(null)));
  return { url: `http://127.0.0.1:${/** @type {any} */ (server.address()).port}`, files, set, seen, close: () => { server.closeAllConnections(); server.close(); } };
}
