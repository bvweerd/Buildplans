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
import { boogAnalyse, boogVorm, klosMax, klosU, latDikte, latSchroef } from '../../bouwstenen/boog.js';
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
export const KLOS = [45, 70, 95, 120, 145];               // klosjes uit 45 × 45 … 45 × 145 (hoogte = afstand tussen de latten); ook een stukje lat (hk = t)
export const KLOS_L = [60, 100, 150];                    // standaardlengtes van een klosje langs de boog (daarboven: het hele segment)
export const PC_B = 2100;
export const PC_HOH = Math.floor((PC_B - 45 / 2) / 3 / 10) * 10;   // 690: 3 vakken per plaat
export const SVEGEN = 0.5;                                // kN/m²: ± 10 cm natte of 20 cm verse sneeuw
/** Winter: 'vegen' (sneeuw van de tunnel vegen), 'folieEraf' (alleen bij folie) of 'staan' (volle sneeuwlast). */
export const winterKeuze = (p) => (p.winter === 'folieEraf' && p.bekleding !== 'folie' ? 'vegen' : p.winter);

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
 * Dwarslat (trekband) in elke tussenboog: het segment zo dicht mogelijk bij de gewenste hoogte, waar de boog tussen
 * 25° en 65° staat (daarboven wordt de schuine kop te lang), niet in de hoogte van een gording. Niet met steunrijen.
 */
export function trekSegment(p, V, rijen) {
  if (!p.dwarslat || p.steunrij) return null;
  const gz = rijen.map((g) => { const f = V.binnenFacet(g, 0); const zs = [-35, 35].flatMap((u) => [0, 45].map((w) => f.p[2] + f.tan[2] * u + f.nIn[2] * w)); return [Math.min(...zs), Math.max(...zs)]; });
  const half = V.gotisch ? V.nH : (V.nS - 1) / 2, kand = [];
  for (let s = 0; s < half; s++) {
    const hk = (V.normaalHoek(s) * 180) / Math.PI, z = V.opKoord(0, s, V.h / 2)[2];
    if (hk < 25 || hk > 65 || gz.some(([a, c]) => z + 22.5 + 5 > a && z - 22.5 - 5 < c)) continue;
    kand.push({ s, z });
  }
  return kand.sort((a, c) => Math.abs(a.z - p.dwarslatHoogte) - Math.abs(c.z - p.dwarslatHoogte))[0] ?? null;
}

/** Belastinggevallen op één boog (per element van de hartlijn: [verticaal omlaag, horizontaal] in N/mm booglengte). */
function belasting(p, lijn, { hoh, t, hk, gOpp, rho }) {
  const sk = +p.sneeuw, qp = WIND_QP[p.wind] ?? 0.55;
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
      { naam: 'sneeuw gelijkmatig', fmd: 12, f: (e) => [1.2 * eigen + 1.5 * S1(e), 0] },
      { naam: 'sneeuw asymmetrisch', fmd: 12, f: (e) => [1.2 * eigen + 1.5 * S2(e), 0] },
      { naam: 'wind dwars', fmd: 16, f: (e) => { const [v, hz] = W(e); return [0.9 * eigen + 1.5 * v, 1.5 * hz]; } },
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
export function toetsBoog(p, V, { t, hk, hoh, gOpp, rho, trek, steun, verplicht, forceer = false }) {
  const lijn = V.hartlijn(180), bel = belasting(p, lijn, { hoh, t, hk, gOpp, rho });
  const trekY = trek && trek.z - ZC, steunX = steun ? [steun.y, -steun.y] : [];
  const Af = BX * t, Wf = (BX * t * t) / 6, d = t + hk;
  const kr = Math.min(1, 0.76 + (0.001 * V.rIn) / t);    // koud gebogen latten (EN 1995 6.4.2)
  const res = bel.gevallen.map((g) => {
    const r = boogAnalyse(lijn, g.f, { trekY, steunX });
    const N = Math.max(Math.abs(r.H), r.Rmax), fmd = g.fmd * kr;
    const sM = r.M.map((m) => Math.abs(m) / (d * Af) + N / (2 * Af));
    return { ...g, ...r, fmd, sM };
  });
  // ook de dwarslat: hooguit 3 schroeven per kant in het klosje (± 0,75 kN per stuk)
  const buigingOk = res.every((r) => Math.max(...r.sM) <= r.fmd) && (!trek || Math.max(...res.map((r) => r.T)) <= 3 * 750);
  if (!buigingOk && !forceer) return null;
  // toegestane vrije lat per segment
  const vrijMax = Array(V.nS).fill(Infinity);
  for (const r of res) lijn.forEach((e, i) => { if (r.V[i] > 1) vrijMax[e.s] = Math.min(vrijMax[e.s], ((r.fmd - r.sM[i]) * 4 * Wf) / r.V[i]); });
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
    ok: buigingOk && dk.doorbuiging <= max && slechtst.sigma <= slechtst.fmd,
  };
}

/**
 * Boogafstand, latdikte, klosjeshoogte en klosjesschema: de dunste boog die het haalt bij de gevraagde boogafstand;
 * pas als geen klosjeshoogte past, de bogen dichter. Geeft { keuze, meldingen } (meldingen: [soort, tekst]).
 */
export function kiesBoog(p, cat) {
  const meldingen = [];
  const B = p.breedte, R = B / 2 - 45, ym = B / 2, vorm = p.vorm ?? 'rond';
  const bek = BEKLEDING[p.bekleding], rho = cat.dichtheid(MAT[p.materiaal].groepen[0]);
  let hoh = p.boogAfstand;
  if (p.bekleding === 'pc' && hoh > PC_HOH) { meldingen.push(['aangepast', `Bogen om de ≤ ${PC_HOH} mm (i.p.v. ${hoh}): een kanaalplaat van ${PC_B} breed gaat over 3 vakken (naad op een boog) en overspant dwars op de kanalen hooguit ± 800 mm.`]); hoh = PC_HOH; }
  const start = hoh;
  const V0 = boogVorm({ ym, zc: ZC, R, h: 100, vorm });
  const { t, stroken } = latDikte(V0.rIn - 100);
  // (gotisch: klosjes ≥ 45 hoog – de nokbouten moeten door het nokklosje)
  const hks = [...(latSchroef(t, t) && vorm !== 'gotisch' ? [t] : []), ...KLOS.filter((hk) => cat.zoekDoorsnede(`45x${hk}`, MAT[p.materiaal].groepen))];
  const rol = p.zijwand === 'oprolbaar' && p.bekleding === 'folie';
  const proef = (hk, hoh2) => {
    const h = 2 * t + hk, V = boogVorm({ ym, zc: ZC, R, h, vorm }), rijen = gordingRijen(V);
    const steun = steunSegment(p, V, rijen), trek = trekSegment(p, V, rijen);
    // klemregel van de oprolbare zijwand: buitenkant ± 1 m boven de syll, schroeven in een klosje
    const half = V.gotisch ? V.nH : (V.nS - 1) / 2;
    const sR = rol ? Array.from({ length: half }, (_, s) => s).reduce((a, s) => (Math.abs(V.opKoord(0, s, 0)[2] - 1000) < Math.abs(V.opKoord(0, a, 0)[2] - 1000) ? s : a), 0) : null;
    const verplicht = [...rijen.map((s) => [s, KLOS_L[0]]), ...(sR !== null ? [[sR, KLOS_L[0]]] : []), ...(steun ? [[steun.s, KLOS_L[0]]] : []), ...(trek ? [[trek.s, KLOS_L[0]]] : []),
      ...(V.gotisch ? [[V.nokS - 1, 999], [V.nokS - 2, KLOS_L[0]]] : [])];
    const r = toetsBoog(p, V, { t, hk, hoh: hoh2, gOpp: bek.g, rho, trek, steun, verplicht });
    return r && { R, vorm, t, stroken, hk, h, hoh: hoh2, toets: r, trek, steun, rijen, sR, V };
  };
  const hohs = []; for (let h2 = start; h2 > 500; h2 -= 50) hohs.push(h2);
  hohs.push(500);
  // per boogafstand: van de klosjeshoogtes die het halen die met het minste klosjeshout (een hoger klosje kan korter
  // zijn); eerst een slanke boog (klosjes ≤ 45 × 95) bij de grootste boogafstand, pas daarna hogere klosjes
  const klosVol = (k) => k.toets.klosL.reduce((a, l) => a + l, 0) * k.hk;
  let reserve = null;
  const zoek = (hkMax) => {
    for (const hoh2 of hohs) {
      const ks = hks.filter((hk) => hk <= hkMax).map((hk) => proef(hk, hoh2)).filter(Boolean).sort((k1, k2) => klosVol(k1) - klosVol(k2));
      const ok = ks.find((k) => k.toets.ok);
      if (ok) return ok;
      reserve ??= ks[0] ?? null;                       // haalt de sterkte, maar vervormt te veel
    }
    return null;
  };
  const gekozen = zoek(95) ?? zoek(Infinity) ?? reserve;
  if (gekozen) {
    if (gekozen.hoh < start) meldingen.push(['aangepast', `Bogen om de ≤ ${gekozen.hoh} mm (i.p.v. ${start}): ${gekozen.toets.ok ? `zo blijft de ladderboog slank (klosjes ${gekozen.hk === gekozen.t ? `stukjes lat ${gekozen.t} × 45` : `45 × ${gekozen.hk}`}); bij ${start} mm zou hij hogere klosjes nodig hebben of het niet halen` : 'de ladderboog haalt anders de sterkte niet'}.`]);
    return { keuze: gekozen, meldingen };
  }
  // haalt het niet: de zwaarste boog tekenen, met een voorstel
  const hk = hks[hks.length - 1], h = 2 * t + hk, V = boogVorm({ ym, zc: ZC, R, h, vorm }), rijen = gordingRijen(V);
  const steun = steunSegment(p, V, rijen), trek = trekSegment(p, V, rijen);
  const half = V.gotisch ? V.nH : (V.nS - 1) / 2;
  const sR = rol ? Array.from({ length: half }, (_, s) => s).reduce((a, s) => (Math.abs(V.opKoord(0, s, 0)[2] - 1000) < Math.abs(V.opKoord(0, a, 0)[2] - 1000) ? s : a), 0) : null;
  const zwaar = { R, vorm, t, stroken, hk, h, hoh: 500, trek, steun, rijen, sR, V, toets: toetsBoog(p, V, { t, hk, hoh: 500, gOpp: bek.g, rho, trek, steun, verplicht: [], forceer: true }) };
  let voorstel = '';
  if (!p.steunrij && winterKeuze(p) === 'staan') {
    const met = kiesBoog({ ...p, steunrij: true }, cat);
    if (met.keuze.toets.ok) voorstel = ` Met steunrijen volstaat een boog met klosjes 45 × ${met.keuze.hk} om de ${met.keuze.hoh} mm: zet "Steunrijen" aan.`;
  }
  const zt = zwaar.toets, waarom = zt.sigma > zt.fmd ? `de ladderboog haalt de ${zt.naam} niet (${zt.sigma.toFixed(1).replace('.', ',')} / ${zt.fmd.toFixed(1).replace('.', ',')} N/mm²)` : `de dwarslat krijgt te veel trekkracht (${(zt.T / 1000).toFixed(1).replace('.', ',')} kN)`;
  meldingen.push(['fout', `Sterkte: ${waarom}, ook niet met klosjes 45 × ${hk}, overal aaneengesloten, en bogen om de 500 mm.${voorstel || (winterKeuze(p) === 'staan' ? ' Kies "sneeuw vegen" of maak de tunnel smaller.' : ' Maak de tunnel smaller.')}`]);
  return { keuze: zwaar, meldingen };
}
