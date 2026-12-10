// Deuren voor schuren, bergingen en kassen (zie de guards in CLAUDE.md: berghokdeur-, berghok-scharnier-,
// schuine-verbinding- en rabat-les):
//  - kaderdeur:    staande planken met een kader van planken (stijlen over de volle hoogte, regels ertussen,
//                  schoren van hoek tot hoek), van binnenuit geschroefd; T-scharnieren op elke regel.
//  - raamwerkdeur: raamwerk van regels (stijlen, drie regels, Z-schoren) waar de bekleding op komt (rabat,
//                  kanaalplaat); paumelles op de kant van de deurstijl doet het ontwerp.
// Beide werken in een assenstelsel A (assen in basis.js): u langs de breedte, v de diepte (naar binnen), z omhoog.
// Greep, sluiting en grendels verschillen per ontwerp en blijven daar; de bouwsteen geeft de maten terug.
import { parseMaat } from '../kern/catalogus.js';
import { assen, verdeling } from './basis.js';
import { schoor } from './schoor.js';
import { karm, droppbleck, muur, GLAS, glazing } from './raam.js';
import { delenVan, vormenVan } from '../kern/model.js';
import { LAMBDA, uLagen, uHout, uGewogen, meldU, PSI } from './isolatie.js';

/**
 * Kaderdeur (Z-deur met kader): planken van v − t tot v (t = dikte van `maat`), het kader ervóór (kader 'buiten',
 * zichtbaar, v − 2t … v − t) of erachter ('binnen', v … v + t).
 *   u0/u1, z0/z1: het blad (planken); planken: [[u0, u1], …] de verdeling (de laatste gerept als hij smaller is)
 *   kaderU / kaderZ: omvang van het kader (standaard het blad; 'binnen' vaak kleiner, vrij van aanslagen en vloer)
 *   ks: breedte van stijlen en regels; boven 1600 mm kaderhoogte komt er een middenregel (drie scharnieren)
 *   scharnierLinks: scharnierkant (de schoor loopt van onder aan de scharnierkant naar boven aan de slotkant)
 *   scharnier: T-scharnieren op elke regel (lang blad over stijl en regel); toelichting voor de bestellijst
 * Geeft { zK (onderkant van elke regel), ks, xi0, xi1 (binnenkant stijlen), yF (voorvlak voor beslag), yk } terug.
 */
export function kaderdeur(A, {
  u0: xa, u1: xb, z0: zD0, z1: zD1, v: yv, maat, planken, plankNaam = 'Deurplank', kader = 'buiten',
  kaderU = [xa, xb], kaderZ = [zD0, zD1], ks = 95, scharnierLinks = true, scharnier = true, scharnierToelichting = undefined,
}) {
  const b = A.b, { t, w } = parseMaat(maat), kBinnen = kader === 'binnen', pl = plankNaam.toLowerCase();
  for (const [x0, x1] of planken) A.blok(plankNaam, maat, [x0, yv - t, zD0], [x1, yv, zD1], { rip: x1 - x0 < w - 0.01 ? x1 - x0 : undefined, ripSneden: 1 });
  const [kx0, kx1] = kaderU, [kz0, kz1] = kaderZ;
  const yk = kBinnen ? yv : yv - 2 * t, xi0 = kx0 + ks, xi1 = kx1 - ks, yF = kBinnen ? yv - t : yk;   // yF: voorvlak voor het beslag
  const ySchroef = kBinnen ? yv + t : yv, wat = kBinnen ? `kader–${pl} (van binnen)` : `${pl}–kader (van binnen)`;
  const hoog = kz1 - kz0 > 1600;
  const zK = hoog ? [kz0, Math.round((kz0 + kz1 - ks) / 2), kz1 - ks] : [kz0, kz1 - ks];
  const schroef = (u, z, inslag, label) => b.schroef({ paar: true, pos: A.p(u, ySchroef, z), dir: A.d(0, -1, 0), door: t, ontvang: t, inslag, type: 'traskruv', label });
  // kader door elke plank vastzetten: twee schroeven per kruising waar de plank breed genoeg is
  const vastDoorPlanken = (lo0, hi0, zs) => {
    for (const [x0, x1] of planken) {
      const lo = Math.max(x0, lo0) + 12, hi = Math.min(x1, hi0) - 12;
      if (hi >= lo) for (const z of zs) for (const xm of hi - lo >= 30 ? [lo + 5, hi - 5] : [(lo + hi) / 2]) schroef(xm, z, 13, wat);
    }
  };
  for (const [x0, x1] of [[kx0, xi0], [xi1, kx1]]) {
    A.blok('Deurstijl', maat, [x0, yk, kz0], [x1, yk + t, kz1], { opmerking: 'kader: over de volle hoogte, randen afronden' });
    const n = Math.max(2, Math.ceil((kz1 - kz0 - 200) / 450) + 1);
    vastDoorPlanken(x0, x1, Array.from({ length: n }, (_, i) => kz0 + 120 + (i * (kz1 - kz0 - 240)) / (n - 1)));
  }
  for (const z of zK) {
    A.blok('Deurregel', maat, [xi0, yk, z], [xi1, yk + t, z + ks], { opmerking: 'kader: tussen de stijlen, randen afronden' });
    vastDoorPlanken(xi0, xi1, [z + ks / 2]);
  }
  // schoren: elk van onder aan de scharnierkant naar boven aan de slotkant (drukstaaf), in de hoeken van het vak
  const xl = scharnierLinks ? xi0 : xi1, xr = scharnierLinks ? xi1 : xi0;
  for (let i = 0; i + 1 < zK.length; i++) {
    const z0 = zK[i] + ks, z1 = zK[i + 1];
    const { hart } = schoor(A, { naam: 'Deurschoor', maat, u0: xl, v0: z0, u1: xr, v1: z1, vlak: yk, opmerking: 'elk eind twee zaagsneden: langs de regel en langs de stijl – past precies in de hoek' });
    // van binnenuit door elke plank in de schoor
    for (const [x0, x1] of planken) {
      const mg = Math.min(70, Math.abs(xr - xl) / 3), xm = Math.min(Math.max((x0 + x1) / 2, Math.min(xl, xr) + mg), Math.max(xl, xr) - mg), zc = hart(xm);
      if (xm > x0 + 10 && xm < x1 - 10) for (const dz of [-22, 22]) b.schroef({ pos: A.p(xm, ySchroef, zc + dz), dir: A.d(0, -1, 0), door: t, ontvang: t, inslag: kBinnen ? 13 : 16, type: 'traskruv', label: kBinnen ? `schoor–${pl} (van binnen)` : `${pl}–schoor (van binnen)` });
    }
  }
  // T-scharnieren op elke regel: lang blad over stijl en regel, kort blad op de vaste stijl naast de deur
  if (scharnier) {
    const xe = scharnierLinks ? xa : xb, sgn = scharnierLinks ? 1 : -1;
    for (const z of zK) b.beslag({ id: 'tgangjarn', pos: A.p(xe + sgn * 150, yF, z + ks / 2), n: A.d(0, -1, 0), as: A.d(1, 0, 0), draaias: A.d(0, 0, 1), pen: A.p(xe, yF, z + ks / 2), maat: [300, 40, 3], label: 'T-scharnier', toelichting: scharnierToelichting ?? (hoog ? 'op de drie regels, op stijl of tussenstijl' : 'op de regels, op stijl of tussenstijl') });
  }
  return { zK, ks, xi0, xi1, yF, yk, hoog };
}

/**
 * Raamwerkdeur: deurstijlen over de volle hoogte, drie regels ertussen (onder, midden, boven) met twee schroeven
 * + lijm per kruising, en in elk vak een Z-schoor van onder aan de scharnierkant naar boven aan de slotkant, aan
 * beide uiteinden met twee schroeven door de stijl (halverwege het contactvlak, ook bij een vlakke schoor). De bekleding (rabat, kanaalplaat) doet het ontwerp.
 *   u0/u1, z0/z1: het blad; v: achterkant van het raamwerk (het raamwerk ligt van v tot v + t); maat: '45x70' …
 * Geeft { regels: [[z0, z1], …], w (breedte stijl/regel), t } terug (de scharnieren horen ter hoogte van de regels).
 */
export function raamwerkdeur(A, { u0: ua, u1: ub, z0, z1, v = 0, maat, scharnierLinks = true }) {
  const b = A.b, { t, w } = parseMaat(maat), db = ub - ua, vm = v + t / 2;
  for (const [a, c] of [[ua, ua + w], [ub - w, ub]]) A.blok('Deurstijl', maat, [a, v, z0], [c, v + t, z1]);
  const zm = Math.round((z0 + z1) / 2 - w / 2);
  const regels = [[z0, z0 + w], [zm, zm + w], [z1 - w, z1]];
  for (const [a, c] of regels) {
    A.blok('Deurregel', maat, [ua + w, v, a], [ub - w, v + t, c], { opmerking: 'over de volle breedte tussen de deurstijlen' });
    for (const [s, d] of [[ua, 1], [ub, -1]]) b.schroef({ paar: true, pos: A.p(s, vm, (a + c) / 2), dir: A.d(d, 0, 0), door: w, ontvang: db - 2 * w, inslag: 60, type: 'konstruktionsskruv6', label: 'deurstijl–deurregel (+ lijm)' });
    b.lijmen(2);
  }
  const xl = scharnierLinks ? ua + w : ub - w, xr = scharnierLinks ? ub - w : ua + w;
  for (let j = 0; j + 1 < regels.length; j++) {
    schoor(A, { naam: 'Deurschoor', maat, u0: xl, v0: regels[j][1], u1: xr, v1: regels[j + 1][0], vlak: v });
    // de schoor ligt tegen de stijl over (w/2)/cos φ boven de regel: de schroef in het midden daarvan
    const phi = Math.atan2(regels[j + 1][0] - regels[j][1], Math.abs(xr - xl)), dz = (w / 4) / Math.cos(phi);
    const zc1 = regels[j][1] + dz, zc2 = regels[j + 1][0] - dz;
    b.schroef({ paar: true, pos: A.p(scharnierLinks ? ua : ub, vm, zc1), dir: A.d(scharnierLinks ? 1 : -1, 0, 0), door: w, ontvang: 60, inslag: 50, type: 'konstruktionsskruv6', label: 'deurstijl–schoor' });
    b.schroef({ paar: true, pos: A.p(scharnierLinks ? ub : ua, vm, zc2), dir: A.d(scharnierLinks ? -1 : 1, 0, 0), door: w, ontvang: 60, inslag: 50, type: 'konstruktionsskruv6', label: 'deurstijl–schoor' });
  }
  return { regels, w, t };
}


/**
 * Kasdeur (kas, tunnelkas): raamwerkdeur 45 × 70 met Z-schoren in de kopgevel (vlak x = xBuiten, buitenkant naar
 * nx = ±1), bekleding aan de binnenkant van het raamwerk zodat buiten het hout vlak blijft voor scharnieren, greep
 * en sluiting. Paumelles op de kant van de deurstijl (tegenblad op de deurstijl van de gevel), draaias buiten.
 *   dl: linkerkant van de deuropening (y); deurBlad: breedte; z0/z1: onder- en bovenkant van het blad
 *   bekleding: { naam, t, kleur, doorzicht } – kanaalplaat, folie …
 * Geeft { ua, ub, regels } terug.
 */
export function kasdeur(b, { xBuiten, nx, dl, deurBlad, z0, z1, bekleding, klem = null }) {
  const A = assen(b, { o: [xBuiten, 0, 0], u: [0, 1, 0], v: [-nx, 0, 0] });   // v = naar binnen
  const ua = dl + 1, ub = ua + deurBlad;                                      // kier 1 mm scharnierkant, 3 mm slotkant
  b.begin(`Kasdeur ${deurBlad} × ${Math.round(z1 - z0)}`, `raamwerk 45 × 70 met Z-schoren, ${bekleding.omschrijving} buiten op het raamwerk`);
  const { regels } = raamwerkdeur(A, { u0: ua, u1: ub, z0, z1, v: 0, maat: '45x70', scharnierLinks: true });
  // bekleding aan de binnenkant van het deurkader: buiten blijft het hout vlak (scharnieren, greep, sluiting)
  const xIn = xBuiten - nx * 45;
  b.bekleding({ naam: bekleding.naam, poly: [[xIn, ua, z0], [xIn, ub, z0], [xIn, ub, z1], [xIn, ua, z1]], n: [-nx, 0, 0], as: [0, 1, 0], t: bekleding.t, kleur: bekleding.kleur, doorzicht: bekleding.doorzicht, kg: ((ub - ua) * (z1 - z0) * (bekleding.kgM2 ?? 2.7)) / 1e6 });
  // paumelles op de kant van de deurstijl (tegenblad op de deurstijl van de gevel), draaias aan de buitenkant
  for (const [r0, r1] of regels) b.beslag({ id: 'dorrgangjarn', pos: A.p(ua, 22.5, (r0 + r1) / 2), n: A.d(-1, 0, 0), as: A.d(0, 0, 1), draaias: [0, 0, 1], pen: A.p(ua, 0, (r0 + r1) / 2), maat: [100, 40, 3], label: 'paumelle (deurscharnier)', toelichting: 'op de kant van de deurstijl, ter hoogte van de deurregels; tegenblad op de deurstijl van de gevel' });
  b.beslag({ id: 'dorrgrepp', pos: A.p(ub - 35, 0, 1000), n: A.d(0, -1, 0), as: A.d(0, 0, 1), maat: [150, 25, 4], label: 'deurgreep' });
  b.beslag({ id: 'overfallshake', pos: A.p(ub + 1.5, 0, 1150), n: A.d(0, -1, 0), as: A.d(1, 0, 0), maat: [110, 35, 4], label: 'overvalsluiting', toelichting: 'met haak of hangslot, op deurstijl en deurstijl van de gevel' });
  klem?.({ ua, ub, z0, z1, xIn });                     // bv. klemlatten over folie (tunnelkas)
  b.eind();
  return { ua, ub, regels };
}

// ---------- deuren met kozijn (binnendeur, buitendeur; ook ingebouwd in het tuinhuis) ----------

/** Stijl-en-regeldeur (deurblad) tussen x0..x1, z0..z1, voorkant op y0, 45 dik. */
export function deurblad(b, { x0, x1, z0, z1, y0, glas, buiten }) {
  const sam = b.begin('Deurblad', 'stijl-en-regeldeur 45 mm: deuvels + lijm, vullingen tussen latten');
  const xs0 = x0 + 95, xs1 = x1 - 95;                       // binnenkant stijlen
  for (const [a, c] of [[x0, xs0], [xs1, x1]]) b.blok({ naam: 'Deurstijl', rol: 'raamwerk', doorsnede: '45x95', groepen: ['snickeri'], min: [a, y0, z0], max: [c, y0 + 45, z1] });
  const zOnder = [z0, z0 + 145], zMid = [Math.max(z0 + 600, 1000 - (buiten ? 0 : 0) - 60), 0]; zMid[1] = zMid[0] + 120;
  const zBoven = [z1 - 95, z1];
  for (const [naam, [za, zc], m] of [['Onderregel', zOnder, '45x145'], ['Middenregel', zMid, '45x120'], ['Bovenregel', zBoven, '45x95']]) {
    b.blok({ naam, rol: 'raamwerk', doorsnede: m, groepen: ['snickeri'], min: [xs0, y0, za], max: [xs1, y0 + 45, zc] });
    // 2 blinde deuvels Ø10 per uiteinde (50 in de regel, 40 in de stijl)
    for (const [xe, dir] of [[xs0 + 50, -1], [xs1 - 50, 1]]) for (const f of [0.3, 0.7]) b.gat({ pos: [xe, y0 + 22.5, za + f * (zc - za)], dir: [dir, 0, 0], d: 10, L: 90, label: 'deuvel Ø10 × 90 + lijm' });
    b.lijmen(2);
  }
  b.artikel('houtdeuvel', 12, 'deurblad');
  // vullingen: verlijmde planken 15 × 95 (staand) in het midden, latten 15 × 27 aan beide kanten
  for (const [za, zc, isGlas] of [[zOnder[1], zMid[0], false], [zMid[1], zBoven[0], glas]]) {
    if (isGlas) {
      b.bekleding({ naam: 'Glas 4 mm', rol: 'glas', poly: [[xs0, y0 + 20.5, za], [xs1, y0 + 20.5, za], [xs1, y0 + 20.5, zc], [xs0, y0 + 20.5, zc]], n: [0, 1, 0], as: [1, 0, 0], t: 4, kleur: '#a9cfe0', kg: ((xs1 - xs0) * (zc - za) * 4 * 2.5) / 1e6 });
      b.artikel(buiten ? 'isolerglas' : 'enkelglas', Math.ceil(((xs1 - xs0) * (zc - za)) / 1e5) / 10, 'glas in het bovenvak');
    } else {
      for (const q of verdeling(xs0, xs1, 95, 0, 'vol')) b.blok({ naam: 'Vullingplank', doorsnede: '15x95', groepen: ['planhyvlat'], verlijmd: true, rip: q.rip, ripSneden: q.rip ? 1 : 0, min: [q.a0, y0 + 15, za], max: [q.a1, y0 + 30, zc], opmerking: 'verlijmd paneel, zwevend tussen de latten (niet vastlijmen: hout werkt)' });
    }
    for (const yl of [y0, y0 + 30]) {
      const L = (naam, min, max, gat) => { b.blok({ naam, doorsnede: '15x27', groepen: ['planhyvlat'], min, max }); b.gat(gat); };
      L('Vullinglat', [xs0, yl, za], [xs0 + 27, yl + 15, zc], { pos: [xs0 + 27, yl + 7.5, (za + zc) / 2], dir: [-1, 0, 0], d: 1.6, L: 45, label: 'afwerknagel + lijm (lat aan stijl)' });
      L('Vullinglat', [xs1 - 27, yl, za], [xs1, yl + 15, zc], { pos: [xs1 - 27, yl + 7.5, (za + zc) / 2], dir: [1, 0, 0], d: 1.6, L: 45, label: 'afwerknagel + lijm (lat aan stijl)' });
      L('Vullinglat', [xs0 + 27, yl, za], [xs1 - 27, yl + 15, za + 27], { pos: [(xs0 + xs1) / 2, yl + 7.5, za + 27], dir: [0, 0, -1], d: 1.6, L: 45, label: 'afwerknagel + lijm (lat aan regel)' });
      L('Vullinglat', [xs0 + 27, yl, zc - 27], [xs1 - 27, yl + 15, zc], { pos: [(xs0 + xs1) / 2, yl + 7.5, zc - 27], dir: [0, 0, 1], d: 1.6, L: 45, label: 'afwerknagel + lijm (lat aan regel)' });
    }
    b.lijmen(4);
  }
  b.eind();
  return { zMid, sam };
}

/** Vlakke (stompe) binnendeur 40 mm: raamwerk 34 × 70, slotklos, hardboard 3 mm aan beide kanten gelijmd.
 *  Vulling: ribben 34 × 35 om de ≤ 200 mm, of EPS/PIR 30 mm (bouwmarkt) tussen ribben om de ≤ 600 mm,
 *  verlijmd met opschuimende PU-lijm (vult de 2 mm aan elke kant). Geen honingraat nodig. */
export const VULLING = {
  ribben: { naam: 'ribben om de 200 mm', gat: 200 },
  eps: { naam: 'EPS-cellplast S80 30 mm', gat: 600, artikel: 'eps30', kleur: '#f4f4f0', kg: 20 },
  pir: { naam: 'PIR-isolatie 30 mm', gat: 600, artikel: 'pir30', kleur: '#e9e3b8', kg: 32 },
};
function deurVlak(b, { x0, x1, z0, z1, y0, slotKant, vulling = 'ribben' }) {
  const V = VULLING[vulling] ?? VULLING.ribben, schuim = !!V.artikel;
  const sam = b.begin('Deurblad (vlak)', schuim
    ? `raamwerk 34 × 70, ribben om de ≤ 600 mm, ${V.naam} met PU-lijm, slotklos, hardboard 3 mm aan beide kanten verlijmd`
    : 'raamwerk 34 × 70 met ribben (max. 200 mm uit elkaar) en slotklos, hardboard 3 mm aan beide kanten verlijmd');
  const yf = y0 + 3;                                       // raamwerk tussen de beplatingen
  const L = (naam, a, c, za, zc, extra = {}) => b.blok({ naam, rol: 'raamwerk', doorsnede: '34x70', groepen: ['konstruktionsvirke'], min: [a, yf, za], max: [c, yf + 34, zc], ...extra });
  L('Deurstijl', x0, x0 + 70, z0, z1); L('Deurstijl', x1 - 70, x1, z0, z1);
  // onder- en bovenregel 34 × 70; daartussen ribben 34 × 35 (34 × 70 doormidden gezaagd) met hooguit 200 mm
  // tussenruimte, zodat het hardboard nergens indeukt – zonder honingraatvulling
  const slotZone = [930 - 150, 1050 + 150];
  L('Onderregel', x0 + 70, x1 - 70, z0, z0 + 70); L('Bovenregel', x0 + 70, x1 - 70, z1 - 70, z1);
  for (const [z, dir] of [[z0, 0], [z1 - 70, 0]]) for (const [xe, d] of [[x0 + 70 + 30, -1], [x1 - 70 - 30, 1]]) b.gat({ pos: [xe, yf + 17, z + 35 + dir], dir: [d, 0, 0], d: 8, L: 60, label: 'deuvel Ø8 + lijm' });
  const vrij0 = z0 + 70, vrij1 = z1 - 70, nR = Math.max(0, Math.ceil((vrij1 - vrij0 - V.gat) / (V.gat + 35)));
  const regelZ = [[z0, vrij0]];
  const tus = (vrij1 - vrij0 - nR * 35) / (nR + 1);
  for (let i = 0; i < nR; i++) {
    const z = vrij0 + tus + i * (tus + 35);
    // ter hoogte van het slot stopt de rib tegen de slotklos (70 breed naast de slotstijl)
    const bijSlot = z + 35 > slotZone[0] && z < slotZone[1];
    const ra = x0 + 70 + (bijSlot && slotKant < 0 ? 70 : 0), rc = x1 - 70 - (bijSlot && slotKant > 0 ? 70 : 0);
    regelZ.push([z, z + 35]);
    L('Rib', ra, rc, z, z + 35, { rip: 35, ripSneden: 1, opmerking: '34 × 70 in de lengte doormidden gezaagd' });
    for (const [xe, d] of [[ra + 25, -1], [rc - 25, 1]]) b.gat({ pos: [xe, yf + 17, z + 17.5], dir: [d, 0, 0], d: 3, L: 25 + 35, label: 'rib: 1 schroef 3,5 × 60 door de stijl + lijm' });
  }
  void slotZone;
  // slotklos naast de slotstijl (voor het inkrozen van het slot)
  const xs = slotKant > 0 ? x1 - 70 - 70 : x0 + 70, zMid = [930, 1050];
  L('Slotklos', xs, xs + 70, zMid[0] - 150, zMid[1] + 150, { opmerking: 'slot hier inkrozen' });
  b.gat({ pos: [xs + 35, yf + 17, zMid[0] - 150 + 20], dir: [0, 0, 1], d: 8, L: 1, label: 'slotklos: lijm op beide beplatingen' });
  if (schuim) {
    // schuimplaten in elk vak tussen de regels/ribben, naast de slotklos smaller
    regelZ.push([vrij1, z1]);
    let m2 = 0;
    const blok = (a, c, za, zc) => {
      if (c - a < 5 || zc - za < 5) return;
      b.bekleding({ naam: `Vulling ${V.naam}`, poly: [[a, yf + 2, za], [c, yf + 2, za], [c, yf + 2, zc], [a, yf + 2, zc]], n: [0, 1, 0], as: [1, 0, 0], t: 30, kleur: V.kleur, kg: (c - a) * (zc - za) * 30 * V.kg * 1e-9 });
      m2 += ((c - a) * (zc - za)) / 1e6;
    };
    const k0 = zMid[0] - 150, k1 = zMid[1] + 150, xa = x0 + 70, xc = x1 - 70;
    const ka = slotKant > 0 ? xc - 70 : xa + 70, kc = slotKant > 0 ? xc : xa;   // vrije kant naast de slotklos
    for (let i = 0; i + 1 < regelZ.length; i++) {
      const za = regelZ[i][1], zc = regelZ[i + 1][0];
      const delen = [[za, Math.min(zc, k0), false], [Math.max(za, k0), Math.min(zc, k1), true], [Math.max(za, k1), zc, false]];
      for (const [p, q, naastKlos] of delen) if (q - p > 1) {
        if (!naastKlos) blok(xa, xc, p, q);
        else if (slotKant > 0) blok(xa, ka, p, q); else blok(kc + 70, xc, p, q);
      }
    }
    b.artikel(V.artikel, Math.ceil(m2 * 1.15 * 10) / 10, 'vulling vlakke deur (plaat 1200 × 600, met snijverlies)');
    b.artikel('purlim', 1, 'opschuimende PU-lijm: schuimplaten op het hardboard');
  }
  for (const yb of [y0, y0 + 37]) { const d = b.plaat({ naam: 'Deurbeplating', rol: 'beplating', soort: 'hardfiber', dikte: 3, min: [x0, yb, z0], max: [x1, yb + 3, z1] }); if (d) d.verlijmd = true; }
  b.lijmLijn([x0, y0 + 3, z0], [x0, y0 + 3, z1]); b.lijmLijn([x1, y0 + 37, z0], [x1, y0 + 37, z1]);
  b.lijmen(6);
  b.artikel('houtdeuvel', 8, 'raamwerk vlakke deur');
  b.eind();
  return { zMid, sam };
}

/** Geïsoleerde buitendeur 79 mm: raamwerk 45 × 95 met PIR 45, buiten staande planken 22 × 95 (van binnenuit
 *  door het raamwerk geschroefd), binnen multiplex 12 mm; optioneel 2- of 3-glas in het bovenvak. */
function deurGeisoleerd(b, { x0, x1, z0, z1, y0, glas }) {
  const sam = b.begin('Deurblad (geïsoleerd)', 'raamwerk 45 × 95 + PIR, buiten planken, binnen multiplex; glas tussen glaslatten');
  const yf = y0 + 22, yb = yf + 45;                        // planken | raamwerk | multiplex
  const L = (naam, a, c, za, zc) => b.blok({ naam, rol: 'raamwerk', doorsnede: '45x95', groepen: ['snickeri'], min: [a, yf, za], max: [c, yf + 45, zc] });
  const xs0 = x0 + 95, xs1 = x1 - 95;
  L('Deurstijl', x0, xs0, z0, z1); L('Deurstijl', xs1, x1, z0, z1);
  const zMid = [Math.max(z0 + 700, 940), 0]; zMid[1] = zMid[0] + 95;
  const regels = [[z0, z0 + 95, 'Onderregel'], [zMid[0], zMid[1], 'Middenregel'], [z1 - 95, z1, 'Bovenregel']];
  for (const [za, zc, naam] of regels) {
    L(naam, xs0, xs1, za, zc);
    for (const [xe, dir] of [[xs0 + 40, -1], [xs1 - 40, 1]]) for (const f of [0.3, 0.7]) b.gat({ pos: [xe, yf + 22.5, za + f * (zc - za)], dir: [dir, 0, 0], d: 10, L: 85, label: 'deuvel Ø10 + lijm' });
    b.lijmen(2);
  }
  // opening voor glas (bovenvak) of isolatie
  const met = glas && glas !== 'geen', ox0 = xs0, ox1 = xs1, oz0 = zMid[1], oz1 = z1 - 95;
  const vak = (za, zc) => b.bekleding({ naam: 'Isolatie PIR 45', poly: [[xs0, yf, za], [xs1, yf, za], [xs1, yf, zc], [xs0, yf, zc]], n: [0, 1, 0], as: [1, 0, 0], t: 45, kleur: '#e9e3b8', kg: ((xs1 - xs0) * (zc - za) * 45 * 3e-8) });
  vak(z0 + 95, zMid[0]); if (!met) vak(oz0, oz1);
  b.artikel('pir45', Math.ceil(((xs1 - xs0) * ((zMid[0] - z0 - 95) + (met ? 0 : oz1 - oz0))) / 1e5) / 10, 'isolatie in het deurblad');
  // buitenplanken (staand, messing-groef), om de glasopening heen gezaagd
  for (const q of verdeling(x0, x1, 95, 0, 'vol')) {
    const P = (a, c, za, zc) => {
      const d = b.blok({ naam: 'Deurplank buiten', doorsnede: '22x95', groepen: ['panel'], rip: c - a < 94.99 ? c - a : undefined, ripSneden: 1, min: [a, y0, za], max: [c, y0 + 22, zc], opmerking: 'messing en groef, onderkant schuin (druiprand)' });
      const xm = (a + c) / 2;
      for (const [zr0, zr1] of regels.map(([za2, zc2]) => [za2, zc2])) if (zr0 >= za - 1 && zr1 <= zc + 1) for (const dz of [-25, 25]) b.schroef({ vanAchter: true, pos: [xm, y0, (zr0 + zr1) / 2 + dz], dir: [0, 1, 0], door: 22, ontvang: 45, inslag: 30, type: 'traskruv', label: 'deurplank–raamwerk (van binnenuit)' });
      return d;
    };
    if (!met || q.a1 <= ox0 || q.a0 >= ox1) P(q.a0, q.a1, z0, z1);
    else {
      if (q.a0 < ox0) P(q.a0, ox0, z0, z1);
      if (q.a1 > ox1) P(ox1, q.a1, z0, z1);
      const a = Math.max(q.a0, ox0), c = Math.min(q.a1, ox1);
      if (c - a > 5) { P(a, c, z0, oz0); P(a, c, oz1, z1); }
    }
  }
  // binnen: multiplex 9 mm, om de glasopening heen
  const ply = (a, c, za, zc) => { const d = b.plaat({ naam: 'Binnenbeplating', rol: 'beplating', soort: 'plywood', dikte: 12, min: [a, yb, za], max: [c, yb + 12, zc] }); if (d) d.verlijmd = true; b.lijmLijn([a, yb, za], [c, yb, za]); };
  if (!met) ply(x0, x1, z0, z1);
  else { ply(x0, x1, z0, oz0); ply(x0, x1, oz1, z1); ply(x0, ox0, oz0, oz1); ply(ox1, x1, oz0, oz1); }
  b.lijmen(2);
  if (met) b.artikel(GLAS[glas].artikel, Math.ceil(((ox1 - ox0) * (oz1 - oz0)) / 1e5) / 10, 'glas in het bovenvak van de deur');
  if (met) glazing(b, { gx0: ox0, gx1: ox1, gz0: oz0, gz1: oz1, y0, diep: 79, glas });
  b.artikel('houtdeuvel', 12, 'raamwerk buitendeur');
  b.eind();
  return { zMid, sam };
}

/**
 * Isolatiewaarde van een buitendeur: blad (raamwerk, vulling en glas, oppervlakken uit de samenstelling van het
 * blad), kozijn rondom (warmte door de muurdikte) en de kier blad–kozijn (tochtstrip).
 */
function deurU(b, { bladSam, type, vulling, glas, x0, x1, z0, z1, B, Hk, D }) {
  const vlak = (d) => { const P = [...d.onder, ...d.boven]; const xs = P.map((q) => q[0]), zs = P.map((q) => q[2]); return [Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)]; };
  const Ab = ((x1 - x0) * (z1 - z0)) / 1e6;
  const houtA = delenVan(b, bladSam).filter((d) => d.rol === 'raamwerk').reduce((t, d) => { const [w, h] = vlak(d); return t + (w * h) / 1e6; }, 0);
  const glazen = vormenVan(b, bladSam).filter((d) => d.rol === 'glas').map(vlak);
  const glasA = glazen.reduce((t, [w, h]) => t + (w * h) / 1e6, 0), glasL = glazen.reduce((t, [w, h]) => t + (2 * (w + h)) / 1000, 0);
  const { hout, pir, eps, multiplex, hardboard, pu } = LAMBDA;
  const [uVul, uRaam, vulNaam] = type === 'geisoleerd' ? [uLagen([[22, hout], [45, pir], [12, multiplex]]), uHout(79), 'PIR-vulling']
    : type === 'vlak' ? [uLagen(vulling === 'pir' ? [[3, hardboard], [30, pir], [4, pu], [3, hardboard]] : vulling === 'eps' ? [[3, hardboard], [30, eps], [4, pu], [3, hardboard]] : [[3, hardboard], { R: 0.18 }, [3, hardboard]]), uHout(40), vulling === 'ribben' ? 'luchtspouw' : `${vulling.toUpperCase()}-vulling`]
      : [uLagen([[15, hout]]), uHout(45), 'vulling 15 mm'];
  const ug = glas && GLAS[glas] ? GLAS[glas].ug : GLAS.dubbel.ug, uK = uHout(D, 1.1);
  const { U } = uGewogen([{ naam: 'kozijn', A: (B * Hk) / 1e6 - Ab, U: uK }, { naam: 'raamwerk', A: houtA, U: uRaam }, { naam: 'vulling', A: Ab - houtA - glasA, U: uVul }, { naam: 'glas', A: glasA, U: ug }],
    [{ l: (2 * (x1 - x0 + z1 - z0)) / 1000, psi: PSI.kier }, { l: glasL, psi: PSI.glasrand }]);
  meldU(b, { wat: 'deur', U, delen: [['kozijn Uf', uK], ['raamwerk', uRaam], [vulNaam, uVul], ...(glasA > 0 ? [['glas Ug', ug]] : [])] });
}

/** Deur met kozijn (karm, blad, beslag). los = true: als eigen ontwerp (muur, maten, info, stappen);
 *  los = false: ingebouwd in een groter ontwerp (tuinhuis), via verplaatst() op zijn plek gezet. */
export function bouwDeur(p, b, { buiten, los = true }) {
    // modul = gat in de muur (hålmått); karm 20 smaller (10 mm voeg links en rechts) en 10 lager (voeg boven)
    const B = +p.modulB * 100 - 20, Hk = +p.modulH * 100 - 10, D = +p.muur;
    const tr = buiten ? { naam: 'Tröskel', h: 30, afschot: 8 } : null;
    const type = p.deurtype ?? (buiten ? 'geisoleerd' : 'paneel'), dikte = type === 'geisoleerd' ? 79 : type === 'vlak' ? 40 : 45;
    const stopY = -D / 2 + dikte;                      // deurblad gelijk met de voorkant van de karm
    if (los) muur(b, { D, opening: [+p.modulB * 100, 0, +p.modulH * 100] });
    // karmskruv + kilparen: scharnierkant ter hoogte van de scharnieren, slotkant boven, bij de sluitplaat en onder
    const skK = p.draairichting === 'rechts' ? 1 : -1, zT0 = Hk - 45, zB0 = tr ? tr.h + 5 : 10;
    const schroefZ = { [skK]: [zT0 - 3 - 200, (zB0 + zT0) / 2 + 100, zB0 + 200], [-skK]: [zT0 - 150, 960, 200] };
    const { xi, zBin, zTop } = karm(b, { B, Hk, D, onderdorpel: tr, stopY, schroefZ });
    const x0 = -xi + 3, x1 = xi - 3, z0 = (buiten ? zBin + 5 : 10), z1 = zTop - 3;
    const sk0 = p.draairichting === 'rechts' ? 1 : -1;
    const { zMid, sam: bladSam } = type === 'vlak' ? deurVlak(b, { x0, x1, z0, z1, y0: -D / 2, slotKant: -sk0, vulling: p.vulling })
      : type === 'geisoleerd' ? deurGeisoleerd(b, { x0, x1, z0, z1, y0: -D / 2, glas: p.glasDeur })
        : deurblad(b, { x0, x1, z0, z1, y0: -D / 2, glas: buiten ? false : p.glas, buiten });
    if (buiten) deurU(b, { bladSam, type, vulling: p.vulling, glas: p.glasDeur, x0, x1, z0, z1, B, Hk, D });
    // beslag: 3 scharnieren aan de scharnierkant, slot + kruk op ± 1000 mm aan de andere kant
    const sk = p.draairichting === 'rechts' ? 1 : -1;
    // scharnieren op de scharnierkant van het blad (in de kier met de karm): 200 mm van boven en onder + midden
    for (const z of [z1 - 200, (z0 + z1) / 2 + 100, z0 + 200]) b.beslag({ id: 'dorrgangjarn', blad: bladSam, pos: [sk > 0 ? x1 : x0, -D / 2 + dikte / 2, z], draaias: [0, 0, 1], groep: 'deur', n: [sk, 0, 0], as: [0, 0, 1], maat: [100, 30, 3], label: 'deurscharnier', toelichting: 'scharnieren 200 mm van boven en onder + midden' });
    // slot: insteekslot (låshus/låskista) als cassette in de slotkant van het blad, doornde 50 mm
    const zk = (zMid[0] + zMid[1]) / 2, xe = -sk * x1, xk = -sk * (x1 - 50), ym = -D / 2 + dikte / 2;
    const lot = buiten ? 'ytterlas' : 'innerlas', zc = zk - 45;   // cassette 180 hoog: 45 boven de kruk, 135 eronder
    b.gat({ pos: [xe, ym, zc], dir: [sk, 0, 0], d: 16, L: 82, label: 'slotkast 180 × 16, 82 diep: rij gaten Ø16 boren en uitsteken; voorplaat 235 × 24 × 3 inlaten' });
    b.beslag({ id: lot, aantal: 0, vorm: false, pos: [xe + sk * 3, ym, zc], n: [sk, 0, 0], as: [0, 0, 1], maat: [180, 16, 77], kleur: '#8a8a8a', label: 'slotkast 180 × 16, 82 diep (cassette)', toelichting: 'låshus in de slotkast' });
    b.beslag({ id: lot, aantal: 0, vorm: false, pos: [xe + sk * 3, ym, zc], n: [-sk, 0, 0], as: [0, 0, 1], maat: [235, 24, 3], kleur: '#b8b8b8', label: 'voorplaat slot 235 × 24, 3 mm inlaten', toelichting: 'voorplaat 3 mm ingelaten' });
    b.gat({ pos: [xk, -D / 2, zk], dir: [0, 1, 0], d: 20, L: dikte, label: 'gat Ø20 voor de krukstift (door de slotkast)' });
    if (buiten) b.gat({ pos: [xk, -D / 2, zk - 72], dir: [0, 1, 0], d: 22, L: dikte, label: 'gat voor de profielcilinder (Ø22 + sleuf), hart 72 onder de kruk' });
    b.beslag({ id: lot, pos: [xk + sk * 8, -D / 2, zk - 24], n: [0, -1, 0], as: [0, 0, 1], maat: [200, 45, 8], label: 'kruk + langschild', toelichting: buiten ? 'låskista + cilinder + kruk, kruk op ± 1000 mm' : 'låshus + kruk, kruk op ± 1000 mm' });
    b.beslag({ id: lot, pos: [xk + sk * 8, -D / 2 + dikte, zk - 24], n: [0, 1, 0], as: [0, 0, 1], maat: [200, 45, 8], aantal: 0, label: 'kruk + langschild (andere kant)', toelichting: 'kruk aan beide kanten' });
    // sluitplaat in de karm, met uitsparing voor de schoot (en het nachtslot bij de buitendeur)
    b.beslag({ id: lot, aantal: 0, vorm: false, pos: [-sk * (xi + 2), ym, zc], n: [sk, 0, 0], as: [0, 0, 1], maat: [200, 24, 2], kleur: '#b8b8b8', label: 'sluitplaat', toelichting: 'sluitplaat 2 mm ingelaten in de karm' });
    b.gat({ pos: [-sk * xi, ym, zk], dir: [-sk, 0, 0], d: 20, L: 15, label: 'karm: uitsparing voor de schoot achter de sluitplaat' });
    if (buiten) b.gat({ pos: [-sk * xi, ym, zk - 72], dir: [-sk, 0, 0], d: 20, L: 25, label: 'karm: gat voor het nachtslot' });
    if (buiten) {
      // regenlat onderaan de buitenkant van het blad, tochtstrip rondom in de stoplat
      b.blok({ naam: 'Regenlat', doorsnede: '21x43', groepen: ['planhyvlat'], min: [x0 + 20, -D / 2 - 21, z0 + 8], max: [x1 - 20, -D / 2, z0 + 51], afschuin: { richting: [0, -1, 1], maat: 12 }, opmerking: 'bovenkant schuin afgeschaafd, onderkant waterhol' });
      b.gat({ pos: [0, -D / 2 - 21, z0 + 30], dir: [0, 1, 0], d: 1.6, L: 21 + 25, label: 'RVS-schroef 3,5 × 45 + lijm (regenlat)' });
      b.artikel('tatningslist', Math.ceil((2 * Hk + B) / 6000), 'tochtstrip in de sponning van de stoplat');
      if (los) b.melding('info', 'Buitendeuren draaien in Zweden naar buiten: het blad zit aan de buitenkant van het kozijn, de stoplat erachter. Schilder alle kanten (ook boven- en onderkant blad). Zonder dakoverstek: droppbleck boven het kozijn.');
      if (p.droppbleck !== false) droppbleck(b, { B: 2 * xi + 140, D, z: zTop + 5 + 70 });
    }
    b.buiging({ naam: 'Middenregel (iemand leunt tegen de deur)', L: x1 - x0 - 190, t: 45, w: 120, n: 1, P: 500 });
    if (los) b.maat('voor', [-B / 2, 0, 0], [B / 2, 0, 0], 'h', 'onder', 0);
    if (los) b.maat('voor', [-xi, 0, Hk], [xi, 0, Hk], 'h', 'boven', 0);
    if (los) b.maat('voor', [-B / 2, 0, 0], [-B / 2, 0, Hk], 'v', 'links', 0);
    if (los) b.maat('voor', [xi, 0, z0], [xi, 0, z1], 'v', 'rechts', 0);
    if (los) b.maat('zij', [0, -D / 2, Hk], [0, D / 2, Hk], 'h', 'boven', 0);
    if (los) b.infoRegel('Muuropening (modul)', `M${p.modulB} × ${p.modulH}: ${+p.modulB * 100} × ${+p.modulH * 100} mm`);
    if (los) b.infoRegel('Kozijn buitenmaat', `${B} × ${Hk} mm (karmyttermått), ${D} mm diep`);
    if (los) b.infoRegel('Dagmaat', `${Math.round(2 * xi)} × ${Math.round(zTop - zBin)} mm`);
    if (los) b.infoRegel('Deurblad', `${Math.round(x1 - x0)} × ${Math.round(z1 - z0)} × ${dikte} mm (${type === 'vlak' ? 'vlak, stomp' : type === 'geisoleerd' ? 'geïsoleerd' : 'stijl-en-regel'})${buiten ? ', draait naar buiten' : ''}`);
    if (los) b.stap('Zaag de karmdelen en het deurblad (zaaglijst). Boor de deuvelgaten met een deuvelmal; lijm en klem het deurblad, controleer haaksheid (diagonalen).');
    if (los) b.stap('Vullingen: verlijm de planken tot een paneel, schuur, en zet ze zwevend tussen de latten (latten lijmen en nagelen aan stijlen/regels, niet aan het paneel).');
    if (los) b.stap(`Karm: lijm en schroef de dorpel${buiten ? 's' : ''} tussen de stijlen. Haal het blad eruit, zet de karm in de opening (± 10 mm voeg rondom) en controleer ${buiten ? 'of de tröskel waterpas ligt' : 'de vloer'}. Kilparen (één van binnen, één van buiten) in de hoeken, eerst onderaan; scharnierkant te lood, diagonalen gelijk. Schroef de karmskruv direct naast elk kilpaar (scharnierkant bij de scharnieren, slotkant ook bij de sluitplaat) – niet zo hard dat de karm bolt.`);
    if (los) b.stap('Hang het blad aan 3 scharnieren (2 mm speling rondom, 10 mm onder' + (buiten ? ' – boven de tröskel 5 mm' : '') + '). Slotkast: zet de cassette af op de slotkant (hart kruk op ± 1000 mm), boor een rij gaten Ø16, 82 diep, en steek de kast schoon uit; laat de voorplaat 3 mm in. Boor het krukgat Ø20' + (buiten ? ' en het cilindergat 72 mm eronder' : '') + ' dwars door het blad. Zet de sluitplaat in de karm op dezelfde hoogte, met een uitsparing voor de schoot' + (buiten ? ' en het nachtslot' : '') + '.');
    if (los) b.stap('Lijm en nagel de stoplatten tegen het gesloten blad' + (buiten ? ', leg de tochtstrip in' : '') + '. Kilen gelijk met de karm afzagen; voeg van binnen én buiten vullen met drevremsa (niet te vast, anders bolt de karm), binnenkant dampdicht afkitten. Werk af met foderlijsten 12 × 70 (verstek) aan beide kanten.');
}
