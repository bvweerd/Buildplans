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
import { archAnalysis, archShape, cleatMax, cleatU, latThickness } from '../../blocks/arch.js';
import { WIND_QP, greenhouseNorm } from '../../blocks/parameters.js';

export const MAT = {
  douglas: { label: 'Douglas fir (untreated)', groups: ['douglas'] },
  treated: { label: 'Pressure-treated spruce (pressure-treated)', groups: ['pressureTreated', 'panel'] },
  spruce: { label: 'Untreated spruce (paint/oil)', groups: ['structural', 'panel', 'deckingBoards_spruce', 'batten'] },
};
export const CLADDING = {
  film: { name: 'Greenhouse film', wording: 'greenhouse film 200 µm', t: 1, colour: '#e9f2ef', seeThrough: 0.3, kgM2: 0.2, g: 0.05 },
  pc: { name: 'Polycarbonate sheet 10 mm', wording: 'polycarbonate sheet 10 mm', t: 10, colour: '#d9ecf2', seeThrough: 0.35, kgM2: 1.7, g: 0.1 },
};
export const ZC = 145;                                    // scharnieren van de boog: bovenkant syll
export const BX = 45;                                     // breedte van de boog (langs x)
export const LAT = '45x95';
export const CLEAT_L = [60, 100, 150];                    // standaardlengtes van een klosje langs de boog (daarboven: het hele segment)
export const PC_B = 2100;                                // kanaalplaat 10 mm, standaardbreedte 2100
/** Rekenbasis: Eurocode of EN 13031-1 (bouwsteen parameters.js). */
export const normFrom = greenhouseNorm;
export const S_SWEEP = 0.5;                                // kN/m²: ± 10 cm natte of 20 cm verse sneeuw
/** Winter: 'vegen' (sneeuw van de tunnel vegen, of de folie eraf) of 'staan' (volle sneeuwlast). */
export const winterChoice = (p) => (p.winter === 'stand' ? 'stand' : 'sweep');

/**
 * Gordingrijen om de ± 1 m langs het binnenvlak, symmetrisch. Rond: met een rij in de kruin; gotisch: per helft (in de
 * nok een staande nokgording, apart). Geeft de segmenten.
 */
export function purlinRows(V) {
  const rows = [];
  if (!V.gothic) {
    const nRow = Math.max(2, Math.ceil(V.length(V.h) / 1000));
    for (let k = 1; k < nRow; k++) { const s = k < nRow / 2 ? Math.floor((k * V.nS) / nRow) : k === nRow / 2 ? (V.nS - 1) / 2 : V.nS - 1 - Math.floor(((nRow - k) * V.nS) / nRow); if (!rows.includes(s)) rows.push(s); }
  } else {
    const m = Math.max(2, Math.ceil(V.length(V.h) / 2 / 1000));
    for (let k = 1; k < m; k++) { const s = Math.min(V.nH - 3, Math.round((k * V.nH) / m - 0.5)); for (const q of [s, V.nS - 1 - s]) if (!rows.includes(q)) rows.push(q); }
  }
  return rows.sort((a, c) => a - c);
}

/**
 * Steunrij: het segment onder de boog zo dicht mogelijk bij 1/3 van de breedte, niet bij een gording (de zadelklos is
 * 185 breed). Geeft { s (links), y (t.o.v. het midden, negatief), z (binnenvlak), zOnder (laagste onderkant ligger) }.
 */
export function supportSegment(p, V, rows) {
  if (!p.supportRow) return null;
  const half = V.gothic ? V.nH : (V.nS - 1) / 2, candidate = [];
  for (let s = 3; s < half; s++) {
    const f = V.insideFacet(s, 0), yc = f.p[1];
    // vrij van de gordingen: zadelklos (185 breed) en de lasplaat naast de ligger (± 137,5 van het hart van de paal)
    const gY = (r) => { const g = V.insideFacet(r, 0); return [-35, 35].flatMap((u) => [0, 45].map((w) => g.p[1] + g.tan[1] * u + g.nIn[1] * w)); };
    if (rows.some((r) => gY(r).some((y) => Math.abs(y - yc) < 92.5 + 45 + 10) || Math.min(...gY(r)) < yc - 147.5 !== Math.max(...gY(r)) < yc - 147.5)) continue;
    candidate.push({ s, y: f.p[1] - V.ym, z: f.p[2], zLower: f.p[2] - 80 - 40 - 220 });
  }
  return candidate.sort((a, c) => Math.abs(a.y + V.R / 3) - Math.abs(c.y + V.R / 3))[0] ?? null;
}

/**
 * Verbinding dwarslat–boog naar de trekkracht T (rekenwaarde, N): tot ± 2,2 kN één dwarslat met 3 schroeven per kant in
 * het klosje; daarboven een dubbele dwarslat (aan beide kanten van de boog) met 1 of 2 slotbouten M10 per kant door het
 * klosje, twee snedevlakken (indicatief EN 1995 8.2: ± 3,0 kN per snedevlak, 2 in een rij × 0,85).
 */
export const TENSION_SCREW = 3 * 750, TENSION_BOLT = [2 * 3000, 2 * 2 * 3000 * 0.85];
export const tensionConnection = (T) => (T <= TENSION_SCREW ? { double: false, nB: 0, cap: TENSION_SCREW } : T <= TENSION_BOLT[0] ? { double: true, nB: 1, cap: TENSION_BOLT[0] } : { double: true, nB: 2, cap: TENSION_BOLT[1] });

/**
 * Dwarslat (trekband) in elke tussenboog: het laagste segment met de onderkant op ≥ dwarslatHoogte (vrije hoogte), waar de boog tussen
 * 25° en 65° staat (daarboven wordt de schuine kop te lang), niet in de hoogte van een gording. Niet met steunrijen.
 */
export function tensionSegment(p, V, rows) {
  if (!p.collarTie || p.supportRow) return null;
  const gz = rows.map((g) => { const f = V.insideFacet(g, 0); const zs = [-35, 35].flatMap((u) => [0, 45].map((w) => f.p[2] + f.tan[2] * u + f.nIn[2] * w)); return [Math.min(...zs), Math.max(...zs)]; });
  const half = V.gothic ? V.nH : (V.nS - 1) / 2, candidate = [];
  for (let s = 0; s < half; s++) {
    const hk = (V.normalVecCorner(s) * 180) / Math.PI, z = V.atChord(0, s, V.h / 2)[2];
    if (hk < 25 || hk > 65 || gz.some(([a, c]) => z + 47.5 + 5 > a && z - 47.5 - 5 < c)) continue;   // ruimte voor een dubbele (95 hoog)
    candidate.push({ s, z });
  }
  // vrije hoogte: de onderkant (ook van een dubbele, 95 hoog) op ≥ dwarslatHoogte; anders zo hoog als het gaat
  const free = candidate.filter((k) => k.z - 47.5 >= p.collarTieHeight).sort((a, c) => a.z - c.z);
  return free[0] ?? candidate.sort((a, c) => c.z - a.z)[0] ?? null;
}

/** Belastinggevallen op één boog (per element van de hartlijn: [verticaal omlaag, horizontaal] in N/mm booglengte). */
function loading(p, strokeLine, { spacing, t, hk, gOpp, rho }) {
  const N = normFrom(p), sk = +p.snow * N.s, qp = (WIND_QP[p.wind] ?? 0.55) * N.w, gG = 1.2 * N.kfi, gQ = 1.5 * N.kfi;
  const opp = (kNm2) => kNm2 * 1e-3 * spacing;
  const own = rho * 9.81e-9 * BX * (2 * t + hk * 0.4) + opp(gOpp);    // latten + klosjes (± 40 %) + bekleding
  const snowAt = (e) => e.psi > Math.PI / 6 && e.psi < (5 * Math.PI) / 6;   // helling ≤ 60°
  const xs = strokeLine.filter(snowAt).map((e) => e.x), x0 = Math.min(...xs), ls = Math.max(...xs) - x0;
  const tall = Math.max(...strokeLine.map((e) => e.y)), mu1 = 0.8, mu3 = Math.min(2.0, 0.2 + (10 * tall) / (strokeLine.xB - strokeLine.xA));
  const winter = winterChoice(p), s1 = winter === 'stand' ? mu1 * sk : winter === 'sweep' ? S_SWEEP : 0, s3 = winter === 'stand' ? mu3 * sk : winter === 'sweep' ? S_SWEEP : 0;
  let S1 = (e) => (snowAt(e) ? opp(s1) * Math.sin(e.psi) : 0);
  let S2 = (e) => {
    if (!snowAt(e)) return 0;
    const u = e.x - x0, q = ls / 4;
    const mu = u < ls / 2 ? 0.5 * mu3 * (u < q ? u / q : (ls / 2 - u) / q) : mu3 * (u - ls / 2 < q ? (u - ls / 2) / q : (ls - u) / q);
    return opp((mu / mu3) * s3) * Math.sin(e.psi);
  };
  // gotisch (spitse boog) bij volle sneeuw: als zadeldak met de helling ter plekke (EN 1991-1-3 §5.3.3, aanname: de norm
  // noemt de spitse boog niet): μ1 = 0,8 tot 30°, lineair naar 0 bij 60°; scheef: de ene helft de helft daarvan.
  // Zo telt mee dat de sneeuw van de steile flanken glijdt en dat er geen vlakke kruin is waar hij opstuift.
  const gable = !!strokeLine.ridge && winter === 'stand';
  const muZ = (e) => { const a = (Math.abs(Math.PI / 2 - e.psi) * 180) / Math.PI; return a <= 30 ? 0.8 : a < 60 ? (0.8 * (60 - a)) / 30 : 0; };
  if (gable) {
    S1 = (e) => opp(muZ(e) * sk) * Math.sin(e.psi);
    S2 = (e) => opp(muZ(e) * sk * (e.x < 0 ? 0.5 : 1)) * Math.sin(e.psi);
  }
  // wind loodrecht op de boog; druk (cpe > 0) naar binnen, zuiging naar buiten
  const cpe = (psi) => (psi < Math.PI / 4 ? 0.6 : psi < (3 * Math.PI) / 4 ? -1.1 : -0.4);
  const W = (e) => { const q = opp(cpe(e.psi) * qp); return [q * Math.sin(e.psi), q * Math.cos(e.psi)]; };
  return {
    sk, qp, mu3: gable ? 0.8 : mu3, gable, winter, s1, s3: gable ? 0.8 * sk : s3, own, S1, S2,
    scenarios: [
      { name: 'uniform snow', fmd: 12, f: (e) => [gG * own + gQ * S1(e), 0] },
      { name: 'asymmetric snow', fmd: 12, f: (e) => [gG * own + gQ * S2(e), 0] },
      { name: 'crosswind', fmd: 16, f: (e) => { const [v, hz] = W(e); return [0.9 * own + gQ * v, gQ * hz]; } },
    ],
  };
}

/**
 * Klosjesschema: per segment een lengte (0 = geen), zodat de vrije lat tussen twee klosjes nergens langer is dan de
 * dwarskracht toelaat (`vrijMax[s]`). Begint met korte klosjes op elk tweede segment plus de verplichte (gordingen,
 * steunrij, dwarslat, nok); voegt klosjes toe of maakt ze langer waar het nodig is, altijd symmetrisch.
 * Geeft null als het niet kan.
 */
function cleatScheme(V, t, hk, freeMax, mandatory) {
  const n = V.nS, dm = V.h / 2, mirror = (s) => n - 1 - s;
  const lmax = Array.from({ length: n }, (_, s) => cleatMax(V, s, t, hk));
  const options = (s) => [...CLEAT_L.filter((l) => l < lmax[s]), lmax[s]];
  const L = Array(n).fill(0);
  const set = (s, l) => { for (const q of [s, mirror(s)]) L[q] = Math.max(L[q], Math.min(l, lmax[q])); };
  const basis = V.gothic ? (s) => (s < V.nH ? s % 2 === 0 : mirror(s) % 2 === 0) : (s) => s % 2 === 0;
  for (let s = 0; s < n; s++) if (basis(s)) set(s, CLEAT_L[0]);
  for (const [s, l] of mandatory) set(s, l);
  // plek van het hart van elk klosje langs de boog (op de hartlijn)
  const start = []; let acc = 0;
  for (let s = 0; s < n; s++) { start[s] = acc; acc += V.chord(s, dm); }
  const Ltot = acc, pos = (s) => start[s] + V.chord(s, dm) / 2 + cleatU(V, s, t, hk, L[s]);
  const minFree = (a, c) => { let m = Infinity; for (let s = Math.max(0, a); s <= Math.min(n - 1, c); s++) m = Math.min(m, freeMax[s]); return m; };
  for (let rounded = 0; rounded < 400; rounded++) {
    const ks = L.map((l, s) => (l > 0 ? s : null)).filter((s) => s !== null);
    // vrije stukken: voet – eerste klosje, tussen klosjes (niet over de nok: daar zit de nokplaat), laatste – voet
    const holes = [];
    holes.push({ a: null, c: ks[0], free: pos(ks[0]) - L[ks[0]] / 2, max: minFree(0, ks[0]) });
    for (let i = 1; i < ks.length; i++) {
      const a = ks[i - 1], c = ks[i];
      if (V.gothic && a < V.ridgeS && c >= V.ridgeS) continue;
      holes.push({ a, c, free: pos(c) - pos(a) - (L[a] + L[c]) / 2, max: minFree(a, c) });
    }
    const z = ks[ks.length - 1];
    holes.push({ a: z, c: null, free: Ltot - pos(z) - L[z] / 2, max: minFree(z, n - 1) });
    const bad = holes.filter((g) => g.free > g.max + 0.5).sort((g1, g2) => g2.free / g2.max - g1.free / g1.max)[0];
    if (!bad) return L;
    const { a, c } = bad;
    if (a !== null && c !== null && c - a >= 2) { set(Math.floor((a + c) / 2), CLEAT_L[0]); continue; }
    if (a === null && c > 0) { set(0, CLEAT_L[0]); continue; }
    if (c === null && a < n - 1) { set(n - 1, CLEAT_L[0]); continue; }
    // geen leeg segment ertussen: het kortste van de twee klosjes een maat langer
    const growth = [a, c].filter((s) => s !== null && L[s] < lmax[s]).sort((s1, s2) => L[s1] - L[s2])[0];
    if (growth === undefined) return null;
    set(growth, options(growth).find((l) => l > L[growth]));
  }
  return null;
}

/**
 * Toets van één boog (vorm, latdikte t, klosjeshoogte hk, boogafstand hoh) met het gekozen systeem. Rekent de krachten
 * per geval, toetst de buiging (moment + normaalkracht) en zoekt het klosjesschema voor de dwarskracht.
 * Geeft null als de buiging het niet haalt; anders de resultaten (ok = alles haalt het, ook de doorbuiging).
 */
export function checkArch(p, V, { t, hk, spacing, gOpp, rho, tension, support, mandatory, forceIt = false, layers = 1, utilised = 1 }) {
  // benut: de boog mag hooguit dit deel van fmd gebruiken (ook het klosjesschema rekent ermee)
  const strokeLine = V.centreLine(180), bell = loading(p, strokeLine, { spacing, t, hk, gOpp, rho });
  const tensionY = tension && tension.z - ZC, supportX = support ? [support.y, -support.y] : [];
  const Off = BX * t, Wf = (BX * t * t) / 6, d = t + hk;
  const kr = Math.min(1, 0.76 + (0.001 * V.rIn) / (t / layers));   // koud gebogen latten, per laag (EN 1995 6.4.2)
  const res = bell.scenarios.map((g) => {
    const r = archAnalysis(strokeLine, g.f, { tensionY, supportX });
    const N = Math.max(Math.abs(r.H), r.Rmax), fmd = g.fmd * kr;
    const sM = r.M.map((m) => Math.abs(m) / (d * Off) + N / (2 * Off));
    return { ...g, ...r, fmd, sM };
  });
  // ook de dwarslat: hooguit een dubbele dwarslat met 2 slotbouten per kant (trekVerbinding)
  const bendingOk = res.every((r) => Math.max(...r.sM) <= utilised * r.fmd) && (!tension || Math.max(...res.map((r) => r.T)) <= TENSION_BOLT[1]);
  if (!bendingOk && !forceIt) return null;
  // toegestane vrije lat per segment
  const freeMax = Array(V.nS).fill(Infinity);
  for (const r of res) strokeLine.forEach((e, i) => { if (r.V[i] > 1) freeMax[e.s] = Math.min(freeMax[e.s], ((utilised * r.fmd - r.sM[i]) * 4 * Wf) / r.V[i]); });
  let cleatL = bendingOk ? cleatScheme(V, t, hk, freeMax, mandatory) : null;
  if (!cleatL && !forceIt) return null;
  cleatL ??= Array.from({ length: V.nS }, (_, s) => cleatMax(V, s, t, hk));   // haalt het niet: overal volle klosjes
  // spanning met de werkelijke vrije lengtes (per segment de grootste van de twee gaten eromheen)
  const n = V.nS, dm = V.h / 2, start = []; let acc = 0;
  for (let s = 0; s < n; s++) { start[s] = acc; acc += V.chord(s, dm); }
  const ks = cleatL.map((l, s) => (l > 0 ? s : null)).filter((s) => s !== null), pos = (s) => start[s] + V.chord(s, dm) / 2 + cleatU(V, s, t, hk, cleatL[s]);
  const freeIn = Array(n).fill(0);
  const hole = (a, c, v) => { for (let s = a; s <= c; s++) if (s >= 0 && s < n) freeIn[s] = Math.max(freeIn[s], v); };
  hole(0, ks[0], pos(ks[0]) - cleatL[ks[0]] / 2);
  for (let i = 1; i < ks.length; i++) { const a = ks[i - 1], c = ks[i]; if (!(V.gothic && a < V.ridgeS && c >= V.ridgeS)) hole(a, c, pos(c) - pos(a) - (cleatL[a] + cleatL[c]) / 2); }
  hole(ks[ks.length - 1], n - 1, acc - pos(ks[ks.length - 1]) - cleatL[ks[ks.length - 1]] / 2);
  let worst = null;
  for (const r of res) {
    const sigma = Math.max(...strokeLine.map((e, i) => r.sM[i] + (r.V[i] * freeIn[e.s]) / (4 * Wf)));
    if (!worst || sigma / r.fmd > worst.sigma / worst.fmd) worst = { ...r, sigma };
  }
  // doorbuiging (karakteristiek, asymmetrische sneeuw), half samenwerkende latten; grens overspanning/150
  const EI = 11000 * ((2 * (BX * t ** 3)) / 12 + 0.5 * 2 * Off * (d / 2) ** 2);
  const dk = archAnalysis(strokeLine, (e) => [bell.own + bell.S2(e), 0], { EI, tensionY, supportX });
  const ref = archAnalysis(strokeLine, (e) => [bell.own + bell.S1(e), 0], { tensionY, supportX });
  const max = (2 * V.R) / 150;
  // nok (gotisch): dwarskracht en normaalkracht naar de nokplaten
  const iRidge = V.gothic ? strokeLine.findIndex((e) => e.x >= 0) : -1;
  const ridgeF = iRidge > 0 ? Math.max(...res.map((r) => Math.hypot(r.H, r.V[iRidge]))) : 0;
  const feet = res.map((r) => ({ V: r.Rmax, H: Math.abs(r.H), fmd: r.fmd / kr }));
  return {
    ...worst, cleatL, freeIn, kr, T: Math.max(...res.map((r) => r.T)), Pmax: Math.max(0, ...res.flatMap((r) => r.P)),
    VFoot: Math.max(...feet.map((v) => v.V)), HFoot: Math.max(...feet.map((v) => v.H)), feet, ridgeF,
    deflection: dk.deflection, max, Hk: ref.H, sk: bell.sk, qp: bell.qp, mu3: bell.mu3, gable: bell.gable, winter: bell.winter, s1: bell.s1, s3: bell.s3,
    ok: bendingOk && dk.deflection <= max && worst.sigma <= utilised * worst.fmd + 1e-9,
  };
}

/** Boogafstand voor k vakken per kanaalplaat van PC_B (+ 10 mm voor het H-profiel, naad midden op een boog): 2 → 1055, 3 → 703, 4 → 527. */
export const baySpacing = (k) => (PC_B + 10) / k;
export const SPACING = [baySpacing(2), baySpacing(3), baySpacing(4)];
/** Lengte van een tunnel van n platen (de lengte gaat in hele platen, dan past elke boogafstand zonder zagen). */
export const sheetLength = (n) => BX + n * (PC_B + 10);

/**
 * Boogafstanden voor een tunnel van lengte L, van ruim naar krap, met de kanaalplaat erbij: een standaardplaat van 2100
 * over 2, 3 of 4 vakken (1055, 703, 527). Geeft [{ hoh, plaat: { b, k } }].
 */
export function archDistances(L) {
  const l = L - BX;
  return [2, 3, 4].map((k) => ({ spacing: l / Math.max(k, Math.ceil(l / baySpacing(k) - 1e-9)), sheet: { b: PC_B, k } }));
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
export function chooseArch(p, cat) {
  const messages = [];
  const B = p.width, R = B / 2 - 45, ym = B / 2, shape = p.shape ?? 'round';
  const jaw = CLADDING[p.cladding], rho = cat.density(MAT[p.material].groups[0]);
  const V0 = archShape({ ym, zc: ZC, R, h: 100, shape });
  const { t: t1, strips } = latThickness(V0.rIn - 100);
  // klosjes altijd 45 × 45 (een stukje lat maakt de boog lager en slapper, met meer klosjes en splijtgevaar)
  const hks = [45];
  const role = p.sideWall === 'rollUp' && p.cladding === 'film';
  // boogafstand: automatisch (van ruim naar dicht) of vast gekozen (2, 3 of 4 vakken per kanaalplaat)
  const fixed = ['2', '3', '4'].includes(String(p.archSpacing)) ? +p.archSpacing : 0;
  const dist = archDistances(p.length).filter((a) => !fixed || a.sheet.k === fixed), load = dist[dist.length - 1];
  const trial = (p2, hk, { spacing: spacing2, sheet }, forceIt = false, layers = 1, utilised = 1) => {
    const t = t1 * layers, h = 2 * t + hk, V = archShape({ ym, zc: ZC, R, h, shape }), rows = purlinRows(V);
    const support = supportSegment(p2, V, rows), tension = tensionSegment(p2, V, rows);
    if ((p2.supportRow && !support) || (p2.collarTie && !tension)) return null;
    // klemregel van de oprolbare zijwand: buitenkant ± 1 m boven de syll, schroeven in een klosje
    const half = V.gothic ? V.nH : (V.nS - 1) / 2;
    const sR = role ? Array.from({ length: half }, (_, s) => s).reduce((a, s) => (Math.abs(V.atChord(0, s, 0)[2] - 1000) < Math.abs(V.atChord(0, a, 0)[2] - 1000) ? s : a), 0) : null;
    const mandatory = [...rows.map((s) => [s, CLEAT_L[0]]), ...(sR !== null ? [[sR, CLEAT_L[0]]] : []), ...(support ? [[support.s, CLEAT_L[0]]] : []), ...(tension ? [[tension.s, CLEAT_L[2]]] : []),
      ...(V.gothic ? [[V.ridgeS - 1, 999], [V.ridgeS - 2, CLEAT_L[0]]] : [])];
    const r = checkArch(p2, V, { t, hk, spacing: spacing2, gOpp: jaw.g, rho, tension, support, mandatory, forceIt, layers, utilised });
    return r && { R, shape, t, layers, strips, hk, h, spacing: spacing2, sheet, check: r, tension, support, rows, sR, V, p: p2 };
  };
  const systems = [{ collarTie: false, supportRow: false }, { collarTie: true, supportRow: false }, { collarTie: false, supportRow: true }];
  const winter = winterChoice(p);
  // volgorde van de minste moeite: per boogafstand (1055, 703, 527) vrij en dan met dwarslat; daarna steunrijen. Per stap
  // eerst latten uit één laag; haalt die het niet, of alleen op de grens (klosjes in bijna elk segment), dan latten uit
  // twee verlijmde lagen: dat geeft minder bogen of een boog met reserve. Per stap het klosje met het minste hout.
  const cleatFull = (k) => k.check.cleatL.reduce((a, l) => a + l, 0) * k.hk;
  const [free, cross, supportRow] = systems;
  // keuze van de gebruiker: dwarslat op ± 2 m (lichtere boog, minder spatkracht en dus minder poeren) of vrije ruimte
  // tot de nok; past de keuze niet, dan het andere systeem met een gele melding
  const wantTension = p.tieRod !== 'no', first = wantTension ? cross : free, then = wantTension ? free : cross;
  const order = /** @type {[any, any][]} */ ([...dist.map((a) => [first, a]), ...(wantTension ? dist.map((a) => [then, a]) : []), ...dist.map((a) => [supportRow, a]), ...(wantTension ? [] : dist.map((a) => [then, a]))]);
  const chosen = (k) => {
    if (k.p.collarTie !== wantTension && !k.p.supportRow) messages.push(['adjusted', wantTension
      ? 'Cross tie: the tension becomes too large, even for a double collar tie with carriage bolts; the arch stands without a collar tie (free space up to the ridge).'
      : 'Clear space: without cross tie the arch does not reach the strength; there is a cross tie at ± 2 m in every intermediate arch.']);
    return { choice: k, messages };
  };
  // latten: 'verlijmd' (standaard) – per boogafstand eerst één laag (ook als die alleen met klosjes in elk segment haalt),
  // anders twee verlijmde lagen: zo min mogelijk bogen; 'enkel' – alleen één laag (minder hout, meer bogen), verlijmd
  // alleen als één laag het bij geen enkele afstand haalt (gele melding)
  const single = p.laths === 'single';
  // minimale sterkte (keuze, % van wat de norm vraagt, standaard 100): de boog mag hooguit 1/sterkte van de toelaatbare
  // spanning gebruiken; haalt geen boog dat, dan de lichtste die de norm haalt, met een melding. Onder 100 % (tot 70 %,
  // ± de veiligheidsfactor 1,5 op de last) mag de boog boven de toelaatbare spanning: eigen keuze, met een melding.
  const limit = Math.max(0.3, 100 / (+p.strength || 100));
  if (limit > 1) messages.push(['warning', `Strength ${Math.round(100 / limit)} %: the arch is lighter than the standard asks. The safety margin on the load (× 1.5) is partly used${limit >= 1.4 ? ' – almost completely at 70 %' : ''}: a severe winter or storm can make the arch collapse. At your own risk; rather consider design basis EN 13031-1 B15.`]);
  const inside = (k, g) => k.check.ok && k.check.sigma <= g * k.check.fmd + 1e-9;
  let spare = null;
  for (const g of limit < 1 ? [limit, 1] : [limit]) {
    const upper = (k) => {
      if (g > limit) messages.push(['warning', `Strength: no arch reaches your ${Math.round(100 / limit)} %${fixed ? ' at this arch spacing' : ''}; this arch reaches ${Math.round((k.check.fmd / k.check.sigma) * 100)} % of what the standard asks. ${fixed ? 'Choose a smaller arch spacing or "automatic".' : 'Make the tunnel narrower or choose glued laths.'}`]);
      return chosen(k);
    };
    for (const withLam of single ? [false, true] : [true]) {
      for (const [sys, a] of order) {
        // steunrijen alleen bij volle sneeuw: wie veegt, heeft ze niet nodig
        if (sys.supportRow && winter !== 'stand') continue;
        const p2 = { ...p, ...sys, collarTieHeight: 1950 };
        const ks = hks.map((hk) => trial(p2, hk, a, false, 1, g)).filter(Boolean).sort((k1, k2) => cleatFull(k1) - cleatFull(k2));
        const ok = ks.find((k) => inside(k, g));
        if (ok) return upper(ok);
        const lam = withLam ? trial(p2, 45, a, false, 2, g) : null;
        if (lam && inside(lam, g)) {
          if (single) messages.push(['adjusted', 'Slats: with one layer the arch does not make it; the laths are of two glued layers.']);
          return upper(lam);
        }
        spare ??= ks[0] ?? lam ?? null;                  // haalt de sterkte, maar vervormt te veel
      }
    }
  }
  if (spare) return chosen(spare);
  // haalt het niet: de zwaarste boog tekenen (laatste systeem, 495, 45 × 45 overal), met een voorstel
  const p2 = { ...p, ...(winter === 'stand' ? systems[2] : systems[1]), collarTieHeight: 1950 };
  const heavy = trial(p2, 45, load, true, 2) ?? trial({ ...p, collarTie: false, supportRow: false }, 45, load, true, 2);
  const zt = heavy.check, why = zt.sigma > zt.fmd ? `the ladder arch does not reach the ${zt.name} (${zt.sigma.toFixed(1)} / ${zt.fmd.toFixed(1)} N/mm²)` : `the collar tie gets too much tension (${(zt.T / 1000).toFixed(1)} kN)`;
  messages.push(['error', `Strength: ${why}, not even with glued laths (two layers), cleats 45 × 45 without gaps everywhere, arches every ${Math.round(load.spacing)} mm${winter === 'stand' ? ' and support rows' : ' and a collar tie'}. ${fixed ? 'Choose a smaller arch spacing or "automatic". ' : ''}${winter === 'stand' ? 'Choose "sweep snow" or make the tunnel narrower.' : 'Make the tunnel narrower.'}`]);
  return { choice: heavy, messages };
}
