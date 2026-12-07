// Tunnelkas – constructieve kern: belasting, draagsysteem en de maat van de ladderboog.
//
// Concept (docs/tunnelkas-concept.md): een ladderboog (lat – klosjes – lat) wordt op twee dingen gedimensioneerd.
//  1. Buiging van de boog: het moment geeft een trek-/drukkracht M/d in de latten → de afstand tussen de latten
//     (klosjeshoogte hk), zo klein als het kan.
//  2. Dwarskracht (Vierendeel): de latten buigen zelf tussen twee klosjes, σ = V · vrij / (4 · W_lat). Een hoger klosje
//     helpt daar niet, alleen een kortere vrije lat → per segment een eigen klosjeslengte: kort waar V klein is, bijna
//     aaneengesloten bij de voeten en de steunpalen.
// Draagsysteem volgt uit het wintergebruik: vrije boog (± dwarslat als trekband) of een boog op twee steunrijen.
// Belasting: sneeuw op een gewelfd dak (EN 1991-1-3 §5.3.5: μ1 = 0,8 gelijkmatig; asymmetrisch μ3 = 0,2 + 10·h/b ≤ 2,0,
// driehoekig, alleen waar de helling ≤ 60°), ook voor de gotische vorm (de norm rekent het afglijden niet mee);
// wind vereenvoudigd (loef onderste kwart cpe +0,6, midden −1,1, lij −0,4, loodrecht op de boog).
import { boogAnalyse, boogVorm, klosMax, klosU, latDikte } from '../../bouwstenen/boog.js';
import { WIND_QP } from '../../bouwstenen/parameters.js';

export const MAT = {
  douglas: { label: 'Douglas (onbehandeld)', groepen: ['douglas'] },
  tryck: { label: 'Geïmpregneerd vuren (tryckimpregnerat)', groepen: ['tryckimpregnerat', 'panel'] },
  gran: { label: 'Onbehandeld vuren (verven/oliën)', groepen: ['konstruktionsvirke', 'panel', 'trall_gran', 'lakt'] },
};
export const BEKLEDING = {
  folie: { naam: 'Kasfolie', omschrijving: 'kasfolie 200 µm', t: 1, kleur: '#e9f2ef', doorzicht: 0.3, kgM2: 0.2, g: 0.05 },
  pc: { naam: 'Kanaalplaat 10 mm', omschrijving: 'kanaalplaat 10 mm', t: 10, kleur: '#d9ecf2', doorzicht: 0.35, kgM2: 1.7, g: 0.1 },
};
export const ZC = 145;                                    // scharnieren van de boog: bovenkant syll
export const BX = 45;                                     // breedte van de boog (langs x)
export const LAT = '45x95';
export const KLOS_L = [60, 100, 150];                    // standaardlengtes van een klosje langs de boog (daarboven: het hele segment)
export const PC_B = 2100;                                // kanaalplaat 10 mm, standaardbreedte 2100
/**
 * Rekenbasis. Eurocode (EKS): gebouw, referentieperiode 50 jaar, γ 1,5 op sneeuw en wind. EN 13031-1 (kassen) rekent met
 * een kortere ontwerplevensduur: kleinere karakteristieke sneeuw (Gumbel, V 0,5) en wind (cprob, EN 1991-1-4 (4.2))
 * en een factor KFI op γ. Klasse B15: 15 jaar, CC1 (KFI 0,9); B5: 5 jaar, CC0 (KFI 0,8), alleen voor tunnels met een
 * beperkte levensduur. Factoren voor sneeuwvariatie en KFI uit de Duitse NA (DIN EN 13031-1:2021), Zweedse NA onbekend.
 */
export const NORM = {
  ec: { naam: 'Eurocode (50 jaar)', s: 1, w: 1, kfi: 1 },
  b15: { naam: 'EN 13031-1 klasse B15 (15 jaar)', s: 0.79, w: 0.83, kfi: 0.9 },
  b5: { naam: 'EN 13031-1 klasse B5 (5 jaar)', s: 0.59, w: 0.68, kfi: 0.8 },
};
export const normVan = (p) => NORM[p.norm] ?? NORM.ec;
export const SVEGEN = 0.5;                                // kN/m²: ± 10 cm natte of 20 cm verse sneeuw
/** Winter: 'vegen' (sneeuw van de tunnel vegen, of de folie eraf) of 'staan' (volle sneeuwlast). */
export const winterKeuze = (p) => (p.winter === 'staan' ? 'staan' : 'vegen');

/**
 * Gordingrijen om de ± 1 m langs het binnenvlak, symmetrisch. Rond: met een rij in de kruin; gotisch: per helft (in de
 * nok een staande nokgording, apart). Geeft de segmenten.
 */
export function gordingRijen(V) {
  const rijen = [];
  if (!V.gotisch) {
    const nRij = Math.max(2, Math.ceil(V.lengte(V.h) / 1000));
    for (let k = 1; k < nRij; k++) { const s = k < nRij / 2 ? Math.floor((k * V.nS) / nRij) : k === nRij / 2 ? (V.nS - 1) / 2 : V.nS - 1 - Math.floor(((nRij - k) * V.nS) / nRij); if (!rijen.includes(s)) rijen.push(s); }
  } else {
    const m = Math.max(2, Math.ceil(V.lengte(V.h) / 2 / 1000));
    for (let k = 1; k < m; k++) { const s = Math.min(V.nH - 3, Math.round((k * V.nH) / m - 0.5)); for (const q of [s, V.nS - 1 - s]) if (!rijen.includes(q)) rijen.push(q); }
  }
  return rijen.sort((a, c) => a - c);
}

/**
 * Steunrij: het segment onder de boog zo dicht mogelijk bij 1/3 van de breedte, niet bij een gording (de zadelklos is
 * 185 breed). Geeft { s (links), y (t.o.v. het midden, negatief), z (binnenvlak), zOnder (laagste onderkant ligger) }.
 */
export function steunSegment(p, V, rijen) {
  if (!p.steunrij) return null;
  const half = V.gotisch ? V.nH : (V.nS - 1) / 2, kand = [];
  for (let s = 3; s < half; s++) {
    const f = V.binnenFacet(s, 0), yc = f.p[1];
    // vrij van de gordingen: zadelklos (185 breed) en de lasplaat naast de ligger (± 137,5 van het hart van de paal)
    const gY = (r) => { const g = V.binnenFacet(r, 0); return [-35, 35].flatMap((u) => [0, 45].map((w) => g.p[1] + g.tan[1] * u + g.nIn[1] * w)); };
    if (rijen.some((r) => gY(r).some((y) => Math.abs(y - yc) < 92.5 + 45 + 10) || Math.min(...gY(r)) < yc - 147.5 !== Math.max(...gY(r)) < yc - 147.5)) continue;
    kand.push({ s, y: f.p[1] - V.ym, z: f.p[2], zOnder: f.p[2] - 80 - 40 - 220 });
  }
  return kand.sort((a, c) => Math.abs(a.y + V.R / 3) - Math.abs(c.y + V.R / 3))[0] ?? null;
}

/**
 * Verbinding dwarslat–boog naar de trekkracht T (rekenwaarde, N): tot ± 2,2 kN één dwarslat met 3 schroeven per kant in
 * het klosje; daarboven een dubbele dwarslat (aan beide kanten van de boog) met 1 of 2 slotbouten M10 per kant door het
 * klosje, twee snedevlakken (indicatief EN 1995 8.2: ± 3,0 kN per snedevlak, 2 in een rij × 0,85).
 */
export const TREK_SCHROEF = 3 * 750, TREK_BOUT = [2 * 3000, 2 * 2 * 3000 * 0.85];
export const trekVerbinding = (T) => (T <= TREK_SCHROEF ? { dubbel: false, nB: 0, cap: TREK_SCHROEF } : T <= TREK_BOUT[0] ? { dubbel: true, nB: 1, cap: TREK_BOUT[0] } : { dubbel: true, nB: 2, cap: TREK_BOUT[1] });

/**
 * Dwarslat (trekband) in elke tussenboog: het laagste segment met de onderkant op ≥ dwarslatHoogte (vrije hoogte), waar de boog tussen
 * 25° en 65° staat (daarboven wordt de schuine kop te lang), niet in de hoogte van een gording. Niet met steunrijen.
 */
export function trekSegment(p, V, rijen) {
  if (!p.dwarslat || p.steunrij) return null;
  const gz = rijen.map((g) => { const f = V.binnenFacet(g, 0); const zs = [-35, 35].flatMap((u) => [0, 45].map((w) => f.p[2] + f.tan[2] * u + f.nIn[2] * w)); return [Math.min(...zs), Math.max(...zs)]; });
  const half = V.gotisch ? V.nH : (V.nS - 1) / 2, kand = [];
  for (let s = 0; s < half; s++) {
    const hk = (V.normaalHoek(s) * 180) / Math.PI, z = V.opKoord(0, s, V.h / 2)[2];
    if (hk < 25 || hk > 65 || gz.some(([a, c]) => z + 47.5 + 5 > a && z - 47.5 - 5 < c)) continue;   // ruimte voor een dubbele (95 hoog)
    kand.push({ s, z });
  }
  // vrije hoogte: de onderkant (ook van een dubbele, 95 hoog) op ≥ dwarslatHoogte; anders zo hoog als het gaat
  const vrij = kand.filter((k) => k.z - 47.5 >= p.dwarslatHoogte).sort((a, c) => a.z - c.z);
  return vrij[0] ?? kand.sort((a, c) => c.z - a.z)[0] ?? null;
}

/** Belastinggevallen op één boog (per element van de hartlijn: [verticaal omlaag, horizontaal] in N/mm booglengte). */
function belasting(p, lijn, { hoh, t, hk, gOpp, rho }) {
  const N = normVan(p), sk = +p.sneeuw * N.s, qp = (WIND_QP[p.wind] ?? 0.55) * N.w, gG = 1.2 * N.kfi, gQ = 1.5 * N.kfi;
  const opp = (kNm2) => kNm2 * 1e-3 * hoh;
  const eigen = rho * 9.81e-9 * BX * (2 * t + hk * 0.4) + opp(gOpp);    // latten + klosjes (± 40 %) + bekleding
  const sneeuwOp = (e) => e.psi > Math.PI / 6 && e.psi < (5 * Math.PI) / 6;   // helling ≤ 60°
  const xs = lijn.filter(sneeuwOp).map((e) => e.x), x0 = Math.min(...xs), ls = Math.max(...xs) - x0;
  const hoog = Math.max(...lijn.map((e) => e.y)), mu1 = 0.8, mu3 = Math.min(2.0, 0.2 + (10 * hoog) / (lijn.xB - lijn.xA));
  const winter = winterKeuze(p), s1 = winter === 'staan' ? mu1 * sk : winter === 'vegen' ? SVEGEN : 0, s3 = winter === 'staan' ? mu3 * sk : winter === 'vegen' ? SVEGEN : 0;
  let S1 = (e) => (sneeuwOp(e) ? opp(s1) * Math.sin(e.psi) : 0);
  let S2 = (e) => {
    if (!sneeuwOp(e)) return 0;
    const u = e.x - x0, q = ls / 4;
    const mu = u < ls / 2 ? 0.5 * mu3 * (u < q ? u / q : (ls / 2 - u) / q) : mu3 * (u - ls / 2 < q ? (u - ls / 2) / q : (ls - u) / q);
    return opp((mu / mu3) * s3) * Math.sin(e.psi);
  };
  // gotisch (spitse boog) bij volle sneeuw: als zadeldak met de helling ter plekke (EN 1991-1-3 §5.3.3, aanname: de norm
  // noemt de spitse boog niet): μ1 = 0,8 tot 30°, lineair naar 0 bij 60°; scheef: de ene helft de helft daarvan.
  // Zo telt mee dat de sneeuw van de steile flanken glijdt en dat er geen vlakke kruin is waar hij opstuift.
  const zadel = !!lijn.nok && winter === 'staan';
  const muZ = (e) => { const a = (Math.abs(Math.PI / 2 - e.psi) * 180) / Math.PI; return a <= 30 ? 0.8 : a < 60 ? (0.8 * (60 - a)) / 30 : 0; };
  if (zadel) {
    S1 = (e) => opp(muZ(e) * sk) * Math.sin(e.psi);
    S2 = (e) => opp(muZ(e) * sk * (e.x < 0 ? 0.5 : 1)) * Math.sin(e.psi);
  }
  // wind loodrecht op de boog; druk (cpe > 0) naar binnen, zuiging naar buiten
  const cpe = (psi) => (psi < Math.PI / 4 ? 0.6 : psi < (3 * Math.PI) / 4 ? -1.1 : -0.4);
  const W = (e) => { const q = opp(cpe(e.psi) * qp); return [q * Math.sin(e.psi), q * Math.cos(e.psi)]; };
  return {
    sk, qp, mu3: zadel ? 0.8 : mu3, zadel, winter, s1, s3: zadel ? 0.8 * sk : s3, eigen, S1, S2,
    gevallen: [
      { naam: 'sneeuw gelijkmatig', fmd: 12, f: (e) => [gG * eigen + gQ * S1(e), 0] },
      { naam: 'sneeuw asymmetrisch', fmd: 12, f: (e) => [gG * eigen + gQ * S2(e), 0] },
      { naam: 'wind dwars', fmd: 16, f: (e) => { const [v, hz] = W(e); return [0.9 * eigen + gQ * v, gQ * hz]; } },
    ],
  };
}

/**
 * Klosjesschema: per segment een lengte (0 = geen), zodat de vrije lat tussen twee klosjes nergens langer is dan de
 * dwarskracht toelaat (`vrijMax[s]`). Begint met korte klosjes op elk tweede segment plus de verplichte (gordingen,
 * steunrij, dwarslat, nok); voegt klosjes toe of maakt ze langer waar het nodig is, altijd symmetrisch.
 * Geeft null als het niet kan.
 */
function klosSchema(V, t, hk, vrijMax, verplicht) {
  const n = V.nS, dm = V.h / 2, spiegel = (s) => n - 1 - s;
  const lmax = Array.from({ length: n }, (_, s) => klosMax(V, s, t, hk));
  const opties = (s) => [...KLOS_L.filter((l) => l < lmax[s]), lmax[s]];
  const L = Array(n).fill(0);
  const zet = (s, l) => { for (const q of [s, spiegel(s)]) L[q] = Math.max(L[q], Math.min(l, lmax[q])); };
  const basis = V.gotisch ? (s) => (s < V.nH ? s % 2 === 0 : spiegel(s) % 2 === 0) : (s) => s % 2 === 0;
  for (let s = 0; s < n; s++) if (basis(s)) zet(s, KLOS_L[0]);
  for (const [s, l] of verplicht) zet(s, l);
  // plek van het hart van elk klosje langs de boog (op de hartlijn)
  const start = []; let acc = 0;
  for (let s = 0; s < n; s++) { start[s] = acc; acc += V.koord(s, dm); }
  const Ltot = acc, pos = (s) => start[s] + V.koord(s, dm) / 2 + klosU(V, s, t, hk, L[s]);
  const minVrij = (a, c) => { let m = Infinity; for (let s = Math.max(0, a); s <= Math.min(n - 1, c); s++) m = Math.min(m, vrijMax[s]); return m; };
  for (let ronde = 0; ronde < 400; ronde++) {
    const ks = L.map((l, s) => (l > 0 ? s : null)).filter((s) => s !== null);
    // vrije stukken: voet – eerste klosje, tussen klosjes (niet over de nok: daar zit de nokplaat), laatste – voet
    const gaten = [];
    gaten.push({ a: null, c: ks[0], vrij: pos(ks[0]) - L[ks[0]] / 2, max: minVrij(0, ks[0]) });
    for (let i = 1; i < ks.length; i++) {
      const a = ks[i - 1], c = ks[i];
      if (V.gotisch && a < V.nokS && c >= V.nokS) continue;
      gaten.push({ a, c, vrij: pos(c) - pos(a) - (L[a] + L[c]) / 2, max: minVrij(a, c) });
    }
    const z = ks[ks.length - 1];
    gaten.push({ a: z, c: null, vrij: Ltot - pos(z) - L[z] / 2, max: minVrij(z, n - 1) });
    const slecht = gaten.filter((g) => g.vrij > g.max + 0.5).sort((g1, g2) => g2.vrij / g2.max - g1.vrij / g1.max)[0];
    if (!slecht) return L;
    const { a, c } = slecht;
    if (a !== null && c !== null && c - a >= 2) { zet(Math.floor((a + c) / 2), KLOS_L[0]); continue; }
    if (a === null && c > 0) { zet(0, KLOS_L[0]); continue; }
    if (c === null && a < n - 1) { zet(n - 1, KLOS_L[0]); continue; }
    // geen leeg segment ertussen: het kortste van de twee klosjes een maat langer
    const groei = [a, c].filter((s) => s !== null && L[s] < lmax[s]).sort((s1, s2) => L[s1] - L[s2])[0];
    if (groei === undefined) return null;
    zet(groei, opties(groei).find((l) => l > L[groei]));
  }
  return null;
}

/**
 * Toets van één boog (vorm, latdikte t, klosjeshoogte hk, boogafstand hoh) met het gekozen systeem. Rekent de krachten
 * per geval, toetst de buiging (moment + normaalkracht) en zoekt het klosjesschema voor de dwarskracht.
 * Geeft null als de buiging het niet haalt; anders de resultaten (ok = alles haalt het, ook de doorbuiging).
 */
export function toetsBoog(p, V, { t, hk, hoh, gOpp, rho, trek, steun, verplicht, forceer = false, lagen = 1, benut = 1 }) {
  // benut: de boog mag hooguit dit deel van fmd gebruiken (ook het klosjesschema rekent ermee)
  const lijn = V.hartlijn(180), bel = belasting(p, lijn, { hoh, t, hk, gOpp, rho });
  const trekY = trek && trek.z - ZC, steunX = steun ? [steun.y, -steun.y] : [];
  const Af = BX * t, Wf = (BX * t * t) / 6, d = t + hk;
  const kr = Math.min(1, 0.76 + (0.001 * V.rIn) / (t / lagen));   // koud gebogen latten, per laag (EN 1995 6.4.2)
  const res = bel.gevallen.map((g) => {
    const r = boogAnalyse(lijn, g.f, { trekY, steunX });
    const N = Math.max(Math.abs(r.H), r.Rmax), fmd = g.fmd * kr;
    const sM = r.M.map((m) => Math.abs(m) / (d * Af) + N / (2 * Af));
    return { ...g, ...r, fmd, sM };
  });
  // ook de dwarslat: hooguit een dubbele dwarslat met 2 slotbouten per kant (trekVerbinding)
  const buigingOk = res.every((r) => Math.max(...r.sM) <= benut * r.fmd) && (!trek || Math.max(...res.map((r) => r.T)) <= TREK_BOUT[1]);
  if (!buigingOk && !forceer) return null;
  // toegestane vrije lat per segment
  const vrijMax = Array(V.nS).fill(Infinity);
  for (const r of res) lijn.forEach((e, i) => { if (r.V[i] > 1) vrijMax[e.s] = Math.min(vrijMax[e.s], ((benut * r.fmd - r.sM[i]) * 4 * Wf) / r.V[i]); });
  let klosL = buigingOk ? klosSchema(V, t, hk, vrijMax, verplicht) : null;
  if (!klosL && !forceer) return null;
  klosL ??= Array.from({ length: V.nS }, (_, s) => klosMax(V, s, t, hk));   // haalt het niet: overal volle klosjes
  // spanning met de werkelijke vrije lengtes (per segment de grootste van de twee gaten eromheen)
  const n = V.nS, dm = V.h / 2, start = []; let acc = 0;
  for (let s = 0; s < n; s++) { start[s] = acc; acc += V.koord(s, dm); }
  const ks = klosL.map((l, s) => (l > 0 ? s : null)).filter((s) => s !== null), pos = (s) => start[s] + V.koord(s, dm) / 2 + klosU(V, s, t, hk, klosL[s]);
  const vrijIn = Array(n).fill(0);
  const gat = (a, c, v) => { for (let s = a; s <= c; s++) if (s >= 0 && s < n) vrijIn[s] = Math.max(vrijIn[s], v); };
  gat(0, ks[0], pos(ks[0]) - klosL[ks[0]] / 2);
  for (let i = 1; i < ks.length; i++) { const a = ks[i - 1], c = ks[i]; if (!(V.gotisch && a < V.nokS && c >= V.nokS)) gat(a, c, pos(c) - pos(a) - (klosL[a] + klosL[c]) / 2); }
  gat(ks[ks.length - 1], n - 1, acc - pos(ks[ks.length - 1]) - klosL[ks[ks.length - 1]] / 2);
  let slechtst = null;
  for (const r of res) {
    const sigma = Math.max(...lijn.map((e, i) => r.sM[i] + (r.V[i] * vrijIn[e.s]) / (4 * Wf)));
    if (!slechtst || sigma / r.fmd > slechtst.sigma / slechtst.fmd) slechtst = { ...r, sigma };
  }
  // doorbuiging (karakteristiek, asymmetrische sneeuw), half samenwerkende latten; grens overspanning/150
  const EI = 11000 * ((2 * (BX * t ** 3)) / 12 + 0.5 * 2 * Af * (d / 2) ** 2);
  const dk = boogAnalyse(lijn, (e) => [bel.eigen + bel.S2(e), 0], { EI, trekY, steunX });
  const ref = boogAnalyse(lijn, (e) => [bel.eigen + bel.S1(e), 0], { trekY, steunX });
  const max = (2 * V.R) / 150;
  // nok (gotisch): dwarskracht en normaalkracht naar de nokplaten
  const iNok = V.gotisch ? lijn.findIndex((e) => e.x >= 0) : -1;
  const nokF = iNok > 0 ? Math.max(...res.map((r) => Math.hypot(r.H, r.V[iNok]))) : 0;
  const voeten = res.map((r) => ({ V: r.Rmax, H: Math.abs(r.H), fmd: r.fmd / kr }));
  return {
    ...slechtst, klosL, vrijIn, kr, T: Math.max(...res.map((r) => r.T)), Pmax: Math.max(0, ...res.flatMap((r) => r.P)),
    Vvoet: Math.max(...voeten.map((v) => v.V)), Hvoet: Math.max(...voeten.map((v) => v.H)), voeten, nokF,
    doorbuiging: dk.doorbuiging, max, Hk: ref.H, sk: bel.sk, qp: bel.qp, mu3: bel.mu3, zadel: bel.zadel, winter: bel.winter, s1: bel.s1, s3: bel.s3,
    ok: buigingOk && dk.doorbuiging <= max && slechtst.sigma <= benut * slechtst.fmd + 1e-9,
  };
}

/** Boogafstand voor k vakken per kanaalplaat van PC_B (+ 10 mm voor het H-profiel, naad midden op een boog): 2 → 1055, 3 → 703, 4 → 527. */
export const vakHoh = (k) => (PC_B + 10) / k;
export const HOH = [vakHoh(2), vakHoh(3), vakHoh(4)];
/** Lengte van een tunnel van n platen (de lengte gaat in hele platen, dan past elke boogafstand zonder zagen). */
export const plaatLengte = (n) => BX + n * (PC_B + 10);

/**
 * Boogafstanden voor een tunnel van lengte L, van ruim naar krap, met de kanaalplaat erbij: een standaardplaat van 2100
 * over 2, 3 of 4 vakken (1055, 703, 527). Geeft [{ hoh, plaat: { b, k } }].
 */
export function boogAfstanden(L) {
  const l = L - BX;
  return [2, 3, 4].map((k) => ({ hoh: l / Math.max(k, Math.ceil(l / vakHoh(k) - 1e-9)), plaat: { b: PC_B, k } }));
}

/**
 * Draagsysteem en boog, automatisch uit maat, bekleding, wintergebruik en de keuze dwarslat/vrije ruimte:
 *  - boogafstand 1055, 703 of 527: een kanaalplaat van 2100 over 2, 3 of 4 vakken (H-profiel op de boog) – ook met
 *    folie, één maatvoering (boogAfstanden);
 *  - klosjes 45 × 45; latten uit één laag, of uit twee verlijmde lagen als één laag het niet of alleen op de grens haalt;
 *  - dwarslat (trekband) op ± 2 m of vrije ruimte naar keuze (`trekband`), per boogafstand van ruim naar dicht; bij volle
 *    sneeuw daarna twee steunrijen.
 * Geeft { keuze, meldingen } (meldingen: [soort, tekst]); keuze.p is p met dwarslat/steunrij zoals gekozen.
 */
export function kiesBoog(p, cat) {
  const meldingen = [];
  const B = p.breedte, R = B / 2 - 45, ym = B / 2, vorm = p.vorm ?? 'rond';
  const bek = BEKLEDING[p.bekleding], rho = cat.dichtheid(MAT[p.materiaal].groepen[0]);
  const V0 = boogVorm({ ym, zc: ZC, R, h: 100, vorm });
  const { t: t1, stroken } = latDikte(V0.rIn - 100);
  // klosjes altijd 45 × 45 (een stukje lat maakt de boog lager en slapper, met meer klosjes en splijtgevaar)
  const hks = [45];
  const rol = p.zijwand === 'oprolbaar' && p.bekleding === 'folie';
  // boogafstand: automatisch (van ruim naar dicht) of vast gekozen (2, 3 of 4 vakken per kanaalplaat)
  const vast = ['2', '3', '4'].includes(String(p.boogafstand)) ? +p.boogafstand : 0;
  const afst = boogAfstanden(p.lengte).filter((a) => !vast || a.plaat.k === vast), last = afst[afst.length - 1];
  const proef = (p2, hk, { hoh: hoh2, plaat }, forceer = false, lagen = 1, benut = 1) => {
    const t = t1 * lagen, h = 2 * t + hk, V = boogVorm({ ym, zc: ZC, R, h, vorm }), rijen = gordingRijen(V);
    const steun = steunSegment(p2, V, rijen), trek = trekSegment(p2, V, rijen);
    if ((p2.steunrij && !steun) || (p2.dwarslat && !trek)) return null;
    // klemregel van de oprolbare zijwand: buitenkant ± 1 m boven de syll, schroeven in een klosje
    const half = V.gotisch ? V.nH : (V.nS - 1) / 2;
    const sR = rol ? Array.from({ length: half }, (_, s) => s).reduce((a, s) => (Math.abs(V.opKoord(0, s, 0)[2] - 1000) < Math.abs(V.opKoord(0, a, 0)[2] - 1000) ? s : a), 0) : null;
    const verplicht = [...rijen.map((s) => [s, KLOS_L[0]]), ...(sR !== null ? [[sR, KLOS_L[0]]] : []), ...(steun ? [[steun.s, KLOS_L[0]]] : []), ...(trek ? [[trek.s, KLOS_L[2]]] : []),
      ...(V.gotisch ? [[V.nokS - 1, 999], [V.nokS - 2, KLOS_L[0]]] : [])];
    const r = toetsBoog(p2, V, { t, hk, hoh: hoh2, gOpp: bek.g, rho, trek, steun, verplicht, forceer, lagen, benut });
    return r && { R, vorm, t, lagen, stroken, hk, h, hoh: hoh2, plaat, toets: r, trek, steun, rijen, sR, V, p: p2 };
  };
  const systemen = [{ dwarslat: false, steunrij: false }, { dwarslat: true, steunrij: false }, { dwarslat: false, steunrij: true }];
  const winter = winterKeuze(p);
  // volgorde van de minste moeite: per boogafstand (1055, 703, 527) vrij en dan met dwarslat; daarna steunrijen. Per stap
  // eerst latten uit één laag; haalt die het niet, of alleen op de grens (klosjes in bijna elk segment), dan latten uit
  // twee verlijmde lagen: dat geeft minder bogen of een boog met reserve. Per stap het klosje met het minste hout.
  const klosVol = (k) => k.toets.klosL.reduce((a, l) => a + l, 0) * k.hk;
  const [vrij, dwars, steunr] = systemen;
  // keuze van de gebruiker: dwarslat op ± 2 m (lichtere boog, minder spatkracht en dus minder poeren) of vrije ruimte
  // tot de nok; past de keuze niet, dan het andere systeem met een gele melding
  const wilTrek = p.trekband !== 'nee', eerst = wilTrek ? dwars : vrij, dan = wilTrek ? vrij : dwars;
  const volgorde = [...afst.map((a) => [eerst, a]), ...(wilTrek ? afst.map((a) => [dan, a]) : []), ...afst.map((a) => [steunr, a]), ...(wilTrek ? [] : afst.map((a) => [dan, a]))];
  const gekozen = (k) => {
    if (k.p.dwarslat !== wilTrek && !k.p.steunrij) meldingen.push(['aangepast', wilTrek
      ? 'Dwarslat: de trekkracht wordt te groot, ook voor een dubbele dwarslat met slotbouten; de boog staat zonder dwarslat (vrije ruimte tot de nok).'
      : 'Vrije ruimte: zonder dwarslat haalt de boog de sterkte niet; er komt een dwarslat op ± 2 m in elke tussenboog.']);
    return { keuze: k, meldingen };
  };
  // latten: 'verlijmd' (standaard) – per boogafstand eerst één laag (ook als die alleen met klosjes in elk segment haalt),
  // anders twee verlijmde lagen: zo min mogelijk bogen; 'enkel' – alleen één laag (minder hout, meer bogen), verlijmd
  // alleen als één laag het bij geen enkele afstand haalt (gele melding)
  const enkel = p.latten === 'enkel';
  // minimale sterkte (keuze, % van wat de norm vraagt, standaard 100): de boog mag hooguit 1/sterkte van de toelaatbare
  // spanning gebruiken; haalt geen boog dat, dan de lichtste die de norm haalt, met een melding. Onder 100 % (tot 70 %,
  // ± de veiligheidsfactor 1,5 op de last) mag de boog boven de toelaatbare spanning: eigen keuze, met een melding.
  const grens = Math.max(0.3, 100 / (+p.sterkte || 100));
  if (grens > 1) meldingen.push(['let op', `Sterkte ${Math.round(100 / grens)} %: de boog is lichter dan de norm vraagt. De veiligheidsmarge op de belasting (× 1,5) is deels opgebruikt${grens >= 1.4 ? ' – bij 70 % vrijwel helemaal' : ''}: een zware winter of storm kan de boog laten bezwijken. Eigen risico; overweeg liever rekenbasis EN 13031-1 B15.`]);
  const binnen = (k, g) => k.toets.ok && k.toets.sigma <= g * k.toets.fmd + 1e-9;
  let reserve = null;
  for (const g of grens < 1 ? [grens, 1] : [grens]) {
    const boven = (k) => {
      if (g > grens) meldingen.push(['let op', `Sterkte: geen boog haalt je ${Math.round(100 / grens)} %${vast ? ' bij deze boogafstand' : ''}; deze boog haalt ${Math.round((k.toets.fmd / k.toets.sigma) * 100)} % van wat de norm vraagt. ${vast ? 'Kies een kleinere boogafstand of "automatisch".' : 'Maak de tunnel smaller of kies verlijmde latten.'}`]);
      return gekozen(k);
    };
    for (const metLam of enkel ? [false, true] : [true]) {
      for (const [sys, a] of volgorde) {
        // steunrijen alleen bij volle sneeuw: wie veegt, heeft ze niet nodig
        if (sys.steunrij && winter !== 'staan') continue;
        const p2 = { ...p, ...sys, dwarslatHoogte: 1950 };
        const ks = hks.map((hk) => proef(p2, hk, a, false, 1, g)).filter(Boolean).sort((k1, k2) => klosVol(k1) - klosVol(k2));
        const ok = ks.find((k) => binnen(k, g));
        if (ok) return boven(ok);
        const lam = metLam ? proef(p2, 45, a, false, 2, g) : null;
        if (lam && binnen(lam, g)) {
          if (enkel) meldingen.push(['aangepast', 'Latten: met één laag haalt de boog het niet; de latten zijn uit twee verlijmde lagen.']);
          return boven(lam);
        }
        reserve ??= ks[0] ?? lam ?? null;                  // haalt de sterkte, maar vervormt te veel
      }
    }
  }
  if (reserve) return gekozen(reserve);
  // haalt het niet: de zwaarste boog tekenen (laatste systeem, 495, 45 × 45 overal), met een voorstel
  const p2 = { ...p, ...(winter === 'staan' ? systemen[2] : systemen[1]), dwarslatHoogte: 1950 };
  const zwaar = proef(p2, 45, last, true, 2) ?? proef({ ...p, dwarslat: false, steunrij: false }, 45, last, true, 2);
  const zt = zwaar.toets, waarom = zt.sigma > zt.fmd ? `de ladderboog haalt de ${zt.naam} niet (${zt.sigma.toFixed(1).replace('.', ',')} / ${zt.fmd.toFixed(1).replace('.', ',')} N/mm²)` : `de dwarslat krijgt te veel trekkracht (${(zt.T / 1000).toFixed(1).replace('.', ',')} kN)`;
  meldingen.push(['fout', `Sterkte: ${waarom}, ook niet met verlijmde latten (twee lagen), klosjes 45 × 45 overal aaneengesloten, bogen om de ${Math.round(last.hoh)} mm${winter === 'staan' ? ' en steunrijen' : ' en een dwarslat'}. ${vast ? 'Kies een kleinere boogafstand of "automatisch". ' : ''}${winter === 'staan' ? 'Kies "sneeuw vegen" of maak de tunnel smaller.' : 'Maak de tunnel smaller.'}`]);
  return { keuze: zwaar, meldingen };
}
