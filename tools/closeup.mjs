// Close-ups voor de afwerkingsreview: per ontwerp twee orthogonale aanzichten (langs y en langs x) van alle delen,
// vlakken van achter naar voor getekend, schuine delen donkerder. Vier ontwerpen per vel → tools/out/closeup-N.png
//   node tools/closeup.mjs id1 id2 … ["param=waarde&…" per id met id@query]
import fs from 'node:fs';
import path from 'node:path';
import { search, runDesign, ROOT } from './lib.mjs';
const { everyShapes } = await import('../configurator/js/core/model.js');
import { startBrowser, readParams } from './server.mjs';
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function elevation(model, V, R, U, W, H) {
  const parts = everyShapes(model).filter((d) => !d.hardware || !d.hardware.shape);
  const vl = [];
  for (const d of parts) for (const v of d.surfaces) if (dot(v.n, V) < -0.02) vl.push({ d, v, deep: dot(v.c, V) });
  const P = parts.flatMap((d) => [...d.lower, ...d.upper]);
  const r0 = Math.min(...P.map((p) => dot(p, R))), r1 = Math.max(...P.map((p) => dot(p, R)));
  const u0 = Math.min(...P.map((p) => dot(p, U))), u1 = Math.max(...P.map((p) => dot(p, U)));
  const s = Math.min((W - 20) / (r1 - r0), (H - 20) / (u1 - u0));
  const ox = (W - s * (r1 - r0)) / 2, oy = (H - s * (u1 - u0)) / 2;
  vl.sort((a, b) => b.deep - a.deep);
  let o = '';
  for (const { d, v } of vl) {
    const bevelled = Math.max(...(d.U ?? [1, 0, 0]).map(Math.abs)) < 0.985;
    const light = 0.75 + 0.25 * Math.abs(dot(v.n, V));
    const base = d.hardware ? [60, 60, 60] : d.kind === 'cladding' ? [190, 200, 205] : bevelled ? [205, 150, 80] : [235, 210, 160];
    const c = base.map((x) => Math.round(x * light));
    o += `<polygon points='${v.pts.map((p) => `${(ox + (dot(p, R) - r0) * s).toFixed(1)},${(oy + (u1 - dot(p, U)) * s).toFixed(1)}`).join(' ')}' fill='rgb(${c})' stroke='#222' stroke-width='0.6'/>`;
  }
  return o;
}

const ids = process.argv.slice(2);
const W = 900, H = 620;
const b = await startBrowser(), pg = await b.newPage({ viewport: { width: 2 * W, height: 4 * H } });
fs.mkdirSync(path.join(ROOT, 'tools/out'), { recursive: true });
for (let k = 0; k < ids.length; k += 4) {
  let svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${2 * W}' height='${4 * H}'><rect width='100%' height='100%' fill='#fff'/>`;
  ids.slice(k, k + 4).forEach((spec, j) => {
    const [id, q = ''] = spec.split('@'), o = search(id), p = readParams(o, q);
    const m = runDesign(o, p).model;
    for (const [i, [V, R, U, name]] of [[[0, 1, 0], [1, 0, 0], [0, 0, 1], 'along y (front)'], [[1, 0, 0], [0, -1, 0], [0, 0, 1], 'along x (side)']].entries()) {
      svg += `<g transform='translate(${i * W},${j * H})'><rect width='${W}' height='${H}' fill='none' stroke='#ccc'/>${elevation(m, V, R, U, W, H)}<text x='8' y='18' font-size='15' font-family='Arial'>${spec} – ${name}</text></g>`;
    }
  });
  await pg.setContent(`<body style="margin:0">${svg}</svg></body>`);
  const out = path.join(ROOT, `tools/out/closeup-${k / 4 + 1}.png`);
  await pg.screenshot({ path: out, fullPage: true });
  console.log(out);
}
await b.close();
