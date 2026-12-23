// Downloads: 3D (PNG, GLB, OBJ), working drawings (SVG) and lists (CSV).
import { fileName, csvText, sawRows, purchaseRows } from './derived.js';
import { t } from './markup.js';

/** Offers a blob as a download. */
export function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

const csv = (rows) => new Blob([csvText(rows)], { type: 'text/csv' });

/**
 * Connects the download buttons. makeDrawings() makes sure state.svgs is up to date.
 * @param {any} state
 * @param {{ makeDrawings: () => void }} actions
 */
export function coupleDownloads(state, { makeDrawings }) {
  const $ = (s) => document.querySelector(s);
  const name = (ext) => fileName(state.design, state.res, ext);
  const { viewer } = state;
  $('#dlPng').addEventListener('click', async () => download(await (await fetch(viewer.png())).blob(), name('png')));
  $('#dlGlb').addEventListener('click', async () => download(await viewer.exportGLB(), name('glb')));
  $('#dlObj').addEventListener('click', () => download(viewer.exportOBJ(), name('obj')));
  $('#dlSaw').addEventListener('click', () => download(csv(sawRows(state.res, state.cat)), name(`${t('cut-list')}.csv`)));
  $('#dlPurchase').addEventListener('click', () => download(csv(purchaseRows(state.res, state.cat)), name(`${t('shopping-list')}.csv`)));
  $('#dlSvg').addEventListener('click', () => {
    makeDrawings();
    // one after the other, otherwise the browser blocks the multiple download; each one plans the next, so they do not pile up behind slow work
    const files = state.svgs.map((s, i) => [new Blob([s], { type: 'image/svg+xml' }), name(`${t('sheet')}${i + 1}.svg`)]);
    const next = () => { const f = files.shift(); if (!f) return; download(f[0], f[1]); setTimeout(next, 300); };
    next();
  });
}
