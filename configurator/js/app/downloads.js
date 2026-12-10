// Downloads: 3D (PNG, GLB, OBJ), werktekeningen (SVG) en lijsten (CSV).
import { bestandsnaam, csvTekst, zaagRijen, inkoopRijen } from './afgeleid.js';
import { t } from './opmaak.js';

/** Biedt een blob aan als download. */
export function download(blob, naam) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = naam;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

const csv = (rijen) => new Blob([csvTekst(rijen)], { type: 'text/csv' });

/**
 * Koppelt de downloadknoppen. maakTekeningen() zorgt dat toestand.svgs actueel is.
 * @param {any} toestand
 * @param {{ maakTekeningen: () => void }} acties
 */
export function koppelDownloads(toestand, { maakTekeningen }) {
  const $ = (s) => document.querySelector(s);
  const naam = (ext) => bestandsnaam(toestand.ontwerp, toestand.res, ext);
  const { viewer } = toestand;
  $('#dlPng').addEventListener('click', async () => download(await (await fetch(viewer.png())).blob(), naam('png')));
  $('#dlGlb').addEventListener('click', async () => download(await viewer.exportGLB(), naam('glb')));
  $('#dlObj').addEventListener('click', () => download(viewer.exportOBJ(), naam('obj')));
  $('#dlZaag').addEventListener('click', () => download(csv(zaagRijen(toestand.res, toestand.cat)), naam(`${t('zaaglijst')}.csv`)));
  $('#dlInkoop').addEventListener('click', () => download(csv(inkoopRijen(toestand.res, toestand.cat)), naam(`${t('inkoop')}.csv`)));
  $('#dlSvg').addEventListener('click', () => {
    maakTekeningen();
    // na elkaar, anders blokkeert de browser de meervoudige download
    toestand.svgs.forEach((s, i) => setTimeout(() => download(new Blob([s], { type: 'image/svg+xml' }), naam(`${t('blad')}${i + 1}.svg`)), i * 300));
  });
}
