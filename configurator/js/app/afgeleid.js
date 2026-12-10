// Afgeleide gegevens voor de uitvoer (zuiver, geen DOM): restwaarde, CSV-regels, bestandsnaam.
import { dec, kort, t } from './opmaak.js';

/** Waarde van de bruikbare reststukken uit gekochte planken (niet uit eigen voorraad), in SEK. */
export function restwaarde(res) {
  return res.zaagplan.secties.reduce((t, s) => t + s.planken
    .filter((p) => p.restBruikbaar && !p.voorraad)
    .reduce((u, p) => u + (p.rest / 1000) * (p.prijsPerM ?? s.prijsPerM), 0), 0);
}

/** Bruikbare reststukken als regels "45x95 820" (om bij een volgend project in te vullen). */
export function reststukken(res) {
  return res.zaagplan.secties.flatMap((s) => s.planken.filter((p) => p.restBruikbaar).map((p) => `${s.doorsnede} ${Math.round(p.rest)}`));
}

/** Bestandsnaam met ontwerp en buitenmaten: "dressoir-1200x450x800.png". */
export const bestandsnaam = (ontwerp, res, ext) =>
  `${ontwerp.id}-${res.grenzen.maat.map((x) => Math.round(x)).join('x')}.${ext}`;

/** Regels → CSV-tekst (puntkomma, aanhalingstekens, BOM voor Excel). @param {any[][]} rijen */
export const csvTekst = (rijen) => '﻿' + rijen.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(';')).join('\r\n');

/** Zaaglijst + zaagplan als CSV-regels. */
export function zaagRijen(res, cat) {
  const r = [['Pos', 'Aantal', 'Onderdeel', 'Doorsnede', 'Lengte (mm)', 'Hoek A', 'Hoek B', 'Hout', 'Opmerking'].map((k) => t(k))];
  for (const s of res.stuklijst) r.push([s.pos, s.aantal, t(s.naam), s.soort === 'plaat' ? t('plaat {t} mm', { t: s.t }) : s.doorsnede, s.soort === 'plaat' ? `${Math.round(s.plaat.b)}x${Math.round(s.plaat.l)}` : Math.round(s.lengte), dec(Math.abs(s.hoekA)), dec(Math.abs(s.hoekB)), kort(t(cat.naamGroep(s.groep))), t(s.opmerking)]);
  r.push([]); r.push([t('Zaagplan')]);
  for (const s of res.zaagplan.secties) s.planken.forEach((p, i) => r.push([`${s.doorsnede} ${t('plank {n}', { n: i + 1 })}`, p.lengte, p.stukken.map((st) => `${st.pos}:${Math.round(st.lengte)}`).join(' | '), t('rest {n} mm', { n: Math.round(p.rest) })]));
  return r;
}

/** Inkooplijst (hout, plaat, bevestiging, afwerking) als CSV-regels, prijzen in SEK. */
export function inkoopRijen(res, cat) {
  const r = [['Categorie', 'Artikel', 'Zweeds', 'Aantal', 'Kopen', 'Prijs (SEK)'].map((k) => t(k))];
  for (const s of res.zaagplan.secties) for (const i of s.inkoop) r.push([t('Hout'), `${s.doorsnede} ${kort(t(cat.naamGroep(s.groep)))} ${i.lengte} mm${i.kort ? ` (${t('kortregel')})` : ''}`, cat.groep(s.groep)?.naam_sv, i.aantal, `${i.aantal} x ${i.lengte}`, Math.round(i.aantal * i.lengte / 1000 * i.prijsPerM)]);
  for (const p of res.zaagplan.platen.filter((x) => !x.fout)) r.push([t('Plaat'), `${p.dikte}x${p.formaat?.b}x${p.formaat?.l}`, cat.plaat(p.soort)?.naam_sv, p.aantal, p.aantal, p.prijs]);
  for (const b of res.bevestiging) r.push([t('Bevestiging'), `${t(b.naam)} ${t(b.mat)}`, b.sv, b.aantal, t(b.kopen), b.prijs]);
  for (const a of res.afwerking.regels) r.push([t('Afwerking'), t(a.naam), '', a.aantal, t(a.kopen), a.prijs]);
  r.push([t('Totaal'), '', '', '', '', res.kosten.totaal]);
  return r;
}
