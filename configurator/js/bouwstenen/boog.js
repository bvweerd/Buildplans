// Bouwsteen: ladderboog (tunnelkas, boogkas). Twee gebogen latten – een buitenlat en een binnenlat – met klosjes
// ertussen: lat, klosjes, lat. De latten buigen koud over een mal; de klosjes houden ze op afstand, zodat de boog
// stijf is als een ligger met twee flenzen. Zo wordt een boog veel langer dan een plank uit de bouwmarkt.
//  - halve cirkel met rechte voeten: middelpunt op hoogte zc, voeten van z = 0 tot zc; aan de voet een volle klos
//    tussen de latten (daar gaan de bouten door de syll);
//  - latten t × 45 (t ≈ r/120: buigen zonder breken), in de lengte gerept uit 45 × 95 (`maat`); per lat
//    stuiknaden midden op een klosje, die van de binnen- en buitenlat verspringend;
//  - klosjes 45 × hk (hk = afstand tussen de latten) × ± 150 lang, op elk tweede segment (± 400 mm);
//  - een gebogen lat is één stuk in de stuklijst (de eerste vorm draagt de ontwikkelde lengte, de rest `vervolgVan`).
// De boog ligt in het vlak x0 … x0 + 45 (n = [1, 0, 0]); hoek φ loopt van 0 (voet links, y = ym − r) tot π
// (voet rechts). Punt op straal r: [x, ym − r·cos φ, zc + r·sin φ]. Segmenten van ± 5° (oneven aantal, de kruin
// valt midden op een segment); de vlakken van latten en klosjes liggen op de koorden van die segmenten.
import { norm } from '../kern/geo.js';
import { parseMaat } from '../kern/catalogus.js';
import { MAXL, kskr } from './balk.js';

/** Latdikte voor een binnenstraal (≈ r/120, hele mm, 12 … 22) en het aantal stroken uit de plankbreedte. */
export function latDikte(r, maat = '45x95', zaag = 3) {
  const t = Math.max(12, Math.min(22, Math.floor(r / 120)));
  const { w } = parseMaat(maat);
  return { t, stroken: Math.floor((w + zaag) / (t + zaag)) };
}

/**
 * Geometrie van een boog (zonder onderdelen): R = buitenstraal, h = totale dikte (radiaal).
 */
export function boogVorm({ ym, zc, R, h, nS = null }) {
  const n = nS ?? (() => { let k = Math.ceil(180 / 5); if (k % 2 === 0) k++; return k; })();
  const dphi = Math.PI / n, rIn = R - h;
  const P = (x, r, phi) => [x, ym - r * Math.cos(phi), zc + r * Math.sin(phi)];
  const hoek = (s) => s * dphi;
  // punt op het koordvlak van segment s op straal r: midden + u langs de raaklijn
  const opKoord = (x, s, r, u = 0) => {
    const pm = (s + 0.5) * dphi, rc = r * Math.cos(dphi / 2);
    return [x, ym - rc * Math.cos(pm) + u * Math.sin(pm), zc + rc * Math.sin(pm) + u * Math.cos(pm)];
  };
  // binnenvlak (koord) van segment s: middelpunt, normaal naar binnen (naar het middelpunt), raaklijn
  const binnenFacet = (s, x) => {
    const pm = (s + 0.5) * dphi;
    return { phi: pm, p: opKoord(x, s, rIn), nIn: [0, Math.cos(pm), -Math.sin(pm)], tan: [0, Math.sin(pm), Math.cos(pm)], rc: rIn * Math.cos(dphi / 2) };
  };
  // punt op het gefacetteerde binnenvlak bij hoek φ (lineair tussen de hoekpunten van het segment)
  const opBinnen = (x, phi) => {
    const s = Math.min(n - 1, Math.max(0, Math.floor(phi / dphi))), f = phi / dphi - s;
    const a = P(x, rIn, s * dphi), c = P(x, rIn, (s + 1) * dphi);
    return a.map((v, i) => v + f * (c[i] - v));
  };
  // z van het binnenvlak bij y: op het koord dat y bevat (onder het middelpunt: de rechte voet)
  const zBinnen = (y) => {
    if (Math.abs(y - ym) >= rIn) return zc;
    const phi = Math.acos((ym - y) / rIn);
    const s = Math.min(n - 1, Math.max(0, Math.floor(phi / dphi)));
    const a = P(0, rIn, s * dphi), e = P(0, rIn, (s + 1) * dphi);
    const f = Math.abs(e[1] - a[1]) < 1e-9 ? 0 : (y - a[1]) / (e[1] - a[1]);
    return a[2] + f * (e[2] - a[2]);
  };
  const zBuiten = (y) => zc + Math.sqrt(Math.max(0, R * R - (y - ym) ** 2));
  return { nS: n, dphi, rIn, R, h, ym, zc, P, hoek, opKoord, binnenFacet, opBinnen, zBinnen, zBuiten };
}

/** Segmenten met een klosje: elk tweede (0, 2, 4 … ; de kruin heeft er een bij nS = 37) of elk segment. */
export const klosSegmenten = (nS, elk = 2) => Array.from({ length: nS }, (_, s) => s).filter((s) => s % elk === 0);

/**
 * Schroef door lat en dun klosje (hk < 30) tot in de andere lat: de kortste buitenschroef die ≥ 8 mm in die lat gaat
 * en ≥ 5 mm onder het oppervlak blijft. null als er geen past (dan kan dit klosje niet).
 */
export function latSchroef(t, hk) {
  const door = t + hk;
  return [...[42, 55, 75].map((L) => ({ type: 'trallskruv', L })), ...[50, 60, 70, 80].map((L) => ({ type: 'konstruktionsskruv5', L }))]
    .filter(({ L }) => L >= door + 8 && L <= 2 * t + hk - 5).sort((a, c) => a.L - c.L)[0] ?? null;
}

/**
 * Ladderboog als onderdelen. o: { x0, ym, zc, R, t (latdikte), hk (afstand tussen de latten), maat ('45x95'),
 * stroken, klosMaat ('45x95' …: 45 langs x, hk radiaal; hk = t: een stukje lat), elk (klosje op elk 2e of elk segment),
 * lk (lengte klosje langs de boog, max. het koord min 10), extraKlos (segmenten met een extra klosje) }. Geeft de vorm terug met h, de naden per lat, de stukken
 * en de ontwikkelde lengte van de buitenlat (Lt).
 */
export function boog(b, { x0, ym, zc, R, t, hk, elk = 2, maat = '45x95', stroken = 1, klosMaat, nS = null, lk: lkWens = 150, extraKlos = [] }) {
  const h = 2 * t + hk, bx = parseMaat(maat).t;
  const V = boogVorm({ ym, zc, R, h, nS });
  const { nS: n, dphi, P, opKoord } = V;
  const xm = x0 + bx / 2;
  const klossen = [...new Set([...klosSegmenten(n, elk), ...extraKlos])].sort((a, c) => a - c);   // extra: bv. onder een dwarslat
  const lk = Math.min(lkWens, Math.floor(2 * (R - t - hk) * Math.sin(dphi / 2)) - 10);
  // klosje van de lat zelf (hk = t): een stukje gerepte lat, anders uit klosMaat
  const klosHout = hk === t ? { doorsnede: maat, rip: t, ripSneden: 1 } : { doorsnede: klosMaat };
  // ---- naden: midden op een klosje, de buitenlat iets vóór en de binnenlat iets na het midden van de boog ----
  const cumTot = (rm, s) => zc + (s + 0.5) * rm * dphi;   // ontwikkelde lengte tot het midden van segment s
  const naadKeuze = (rm, verschuif) => {
    const Lt = 2 * zc + n * rm * dphi;
    for (let m = Math.max(1, Math.ceil(Lt / MAXL)); m <= 5; m++) {
      if (m === 1) return [];
      const kies = [];
      for (let j = 1; j < m; j++) {
        const doel = (j * Lt) / m;
        const sorted = [...klossen].sort((a, c) => Math.abs(cumTot(rm, a) - doel) - Math.abs(cumTot(rm, c) - doel));
        const basis = sorted[0], idx = klossen.indexOf(basis) + verschuif;
        kies.push(klossen[Math.max(1, Math.min(klossen.length - 2, idx))]);
      }
      const grens = [0, ...kies.map((s) => cumTot(rm, s)), Lt];
      if (grens.every((g, i) => i === 0 || (g - grens[i - 1] <= MAXL && g - grens[i - 1] >= 600))) return kies;
    }
    throw new Error('Boog: geen verdeling van de latten in koopbare lengtes gevonden');
  };
  const latten = [
    { naam: 'Buitenlat boog', ro: R, ri: R - t, verschuif: -1 },
    { naam: 'Binnenlat boog', ro: R - t - hk, ri: R - h, verschuif: 1 },
  ];
  const naden = [];
  for (const lat of latten) {
    const rm = (lat.ro + lat.ri) / 2, naad = naadKeuze(rm, lat.verschuif);
    naden.push(naad);
    // vormen: voet links, segmenten (een naadsegment in twee helften), voet rechts; een vorm met `breek` begint een nieuw stuk
    const vormen = [{ poly: [[x0, ym - lat.ro, 0], [x0, ym - lat.ri, 0], [x0, ym - lat.ri, zc], [x0, ym - lat.ro, zc]], as: [0, 0, 1], L: zc }];
    for (let s = 0; s < n; s++) {
      const a = s * dphi, c = (s + 1) * dphi, as = norm([0, Math.sin((a + c) / 2), Math.cos((a + c) / 2)]);
      const A1 = P(x0, lat.ro, a), A2 = P(x0, lat.ri, a), C1 = P(x0, lat.ro, c), C2 = P(x0, lat.ri, c);
      if (naad.includes(s)) {
        const M1 = A1.map((v, i) => (v + C1[i]) / 2), M2 = A2.map((v, i) => (v + C2[i]) / 2);
        vormen.push({ poly: [A1, A2, M2, M1], as, L: (rm * dphi) / 2 });
        vormen.push({ poly: [M1, M2, C2, C1], as, L: (rm * dphi) / 2, breek: true });
      } else vormen.push({ poly: [A1, A2, C2, C1], as, L: rm * dphi });
    }
    vormen.push({ poly: [[x0, ym + lat.ro, zc], [x0, ym + lat.ri, zc], [x0, ym + lat.ri, 0], [x0, ym + lat.ro, 0]], as: [0, 0, -1], L: zc });
    const stukken = [[]];
    for (const v of vormen) { if (v.breek) stukken.push([]); stukken[stukken.length - 1].push(v); }
    for (const deel of stukken) {
      const L = Math.round(deel.reduce((s2, v) => s2 + v.L, 0));
      let kop = null;
      for (const v of deel) {
        const d = b.deel({ naam: lat.naam, doorsnede: maat, poly: v.poly, n: [1, 0, 0], as: v.as, lengte: kop ? v.L : L, rip: t, ripSneden: 1, opmerking: kop ? undefined : `lat ${t} × ${bx} (${stroken} per ${maat.replace('x', ' × ')} gerept), koud over de mal gebogen` });
        if (kop) d.vervolgVan = kop; else { kop = d; d.gebogen = true; d.stroken = stroken; }
      }
    }
    lat.stukken = stukken.length;
  }
  // ---- klosjes tussen de latten (koorden van het segment), en een volle klos in elke voet ----
  const r1 = R - t, r2 = R - t - hk;   // binnenkant buitenlat, buitenkant binnenlat
  // onder een naad een lang klosje (beide latuiteinden ± 75 mm erop)
  const lkMax = Math.floor(2 * (R - t - hk) * Math.sin(dphi / 2)) - 10;
  const lkS = (s) => (naden.some((nd) => nd.includes(s)) ? Math.min(150, lkMax) : lk);
  for (const s of klossen) {
    const pm = (s + 0.5) * dphi, l = lkS(s);
    b.deel({ naam: 'Klosje boog', ...klosHout, poly: [opKoord(x0, s, r2, -l / 2), opKoord(x0, s, r2, l / 2), opKoord(x0, s, r1, l / 2), opKoord(x0, s, r1, -l / 2)], n: [1, 0, 0], as: [0, Math.sin(pm), Math.cos(pm)], lengte: l, opmerking: hk === t ? 'stukje lat tussen buiten- en binnenlat, nerf langs de boog' : 'tussen buiten- en binnenlat, nerf langs de boog' });
  }
  for (const kant of [-1, 1]) {
    const ya = ym + kant * r1, yb = ym + kant * r2;
    b.deel({ naam: 'Voetklos boog', ...klosHout, poly: [[x0, ya, 0], [x0, yb, 0], [x0, yb, zc], [x0, ya, zc]], n: [1, 0, 0], as: [0, 0, 1], lengte: zc, opmerking: 'volle klos tussen de latten in de voet (bouten door de syll)' });
  }
  // ---- schroeven: beide latten in elk klosje (2 per lat, 4 waar een naad op het klosje valt) ----
  // dun klosje (< 30): de schroef gaat door lat en klosje tot in de andere lat (punt 5 mm onder het oppervlak)
  const dun = hk < 30, door = dun ? t + hk : t, ontvang = dun ? t : hk;
  let inslag = dun ? t - 5 : Math.min(45, hk - 10), type = kskr(door + inslag);
  if (dun) { const k = latSchroef(t, hk); if (k) { type = k.type; inslag = k.L - door; } }
  for (const s of klossen) {
    const l = lkS(s);
    for (const [lat, r, nr] of [[0, R, -1], [1, R - h, 1]]) {   // buitenlat van buiten, binnenlat van binnen
      const us = naden[lat].includes(s) ? [-l / 2 + 20, -l / 2 + 50, l / 2 - 50, l / 2 - 20] : [-l / 4, l / 4];
      const pm = (s + 0.5) * dphi, naarBinnen = [0, Math.cos(pm), -Math.sin(pm)], d2 = nr < 0 ? naarBinnen : naarBinnen.map((v) => -v);
      for (const u of us) b.schroef({ pos: opKoord(xm, s, r, u), dir: d2, door, ontvang, inslag, type, label: lat === 0 ? 'buitenlat–klosje' : 'binnenlat–klosje' });
    }
  }
  for (const kant of [-1, 1]) for (const [r, d] of [[R, -kant], [R - h, kant]]) for (const z of [zc * 0.35, zc * 0.8]) {
    b.schroef({ pos: [xm, ym + kant * r, z], dir: [0, d, 0], door, ontvang, inslag, type, label: 'lat–voetklos' });
  }
  const Lt = 2 * zc + n * (R - t / 2) * dphi;
  return { ...V, h, t, hk, naden, klossen, lk, stukken: latten.map((l) => l.stukken), Lt, xm };
}

/**
 * Krachten in een tweescharnierboog (halve cirkel, scharnieren op hoogte zc), numeriek: belast(φ) geeft
 * [verticaal omlaag, horizontaal in +y] in N per mm booglengte. Geeft M (Nmm), dwarskracht V (N), spatkracht H,
 * oplegreacties en de grootste verticale verplaatsing (mm) bij buigstijfheid EI (reductiestelling). Met trekY een
 * dwarslat (trekband) tussen de twee boogpunten op die hoogte boven de scharnieren; T = trekkracht (0 als hij op druk
 * zou komen: dan werkt hij niet mee). Met steunX steunpalen onder de boog op die horizontale plekken (x = −R … R vanaf
 * het midden): P = drukkracht per paal (een paal die zou trekken, komt los en telt niet mee).
 */
export function boogKrachten(R, belast, EI = Infinity, N = 180, trekY = null, steunX = []) {
  const els = [];
  for (let i = 0; i < N; i++) { const a = (Math.PI * (i + 0.5)) / N; els.push({ a, x: -R * Math.cos(a), y: R * Math.sin(a), ds: (Math.PI * R) / N, Fv: 0, Fh: 0 }); }
  for (const e of els) { const [fv, fh] = belast(e.a); e.Fv = fv * e.ds; e.Fh = fh * e.ds; }
  const SFv = els.reduce((s, e) => s + e.Fv, 0), SFh = els.reduce((s, e) => s + e.Fh, 0);
  let VB = els.reduce((s, e) => s + e.Fv * (e.x + R) + e.Fh * e.y, 0) / (2 * R), VA = SFv - VB;
  const HA = -SFh;
  const m0 = els.map((s2) => { let m = VA * (s2.x + R) - HA * s2.y; for (const e of els) if (e.x < s2.x - 1e-9) m += -e.Fv * (s2.x - e.x) + e.Fh * (e.y - s2.y); return m; });
  // overtallige krachten (krachtenmethode, starre boog): spatkracht H (altijd), trekband T ≥ 0, palen P ≥ 0
  const eenheid = [{ m: els.map((e) => -e.y), soort: 'H' }];
  if (trekY) eenheid.push({ m: els.map((e) => -Math.max(0, e.y - trekY)), soort: 'T' });
  for (const xp of steunX) eenheid.push({ m: els.map((e) => -(e.x <= xp ? (e.x + R) * (R - xp) : (R - e.x) * (xp + R)) / (2 * R)), soort: 'P', xp });
  const dot = (a, c) => els.reduce((s, e, i) => s + a[i] * c[i] * e.ds, 0);
  let actief = eenheid.map(() => true), X = eenheid.map(() => 0);
  for (let ronde = 0; ronde < eenheid.length + 1; ronde++) {
    const idx = eenheid.map((_, i) => i).filter((i) => actief[i]), n = idx.length;
    const A = idx.map((i) => [...idx.map((j) => dot(eenheid[i].m, eenheid[j].m)), -dot(m0, eenheid[i].m)]);
    for (let c = 0; c < n; c++) {                        // Gauss met pivot
      let pv = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[pv][c])) pv = r;
      [A[c], A[pv]] = [A[pv], A[c]];
      for (let r = 0; r < n; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let q = c; q <= n; q++) A[r][q] -= f * A[c][q]; }
    }
    X = eenheid.map(() => 0); idx.forEach((i, r) => { X[i] = A[r][n] / A[r][r]; });
    // trekband op druk of paal op trek: de meest negatieve eruit en opnieuw
    const fout = idx.filter((i) => eenheid[i].soort !== 'H' && X[i] < 0).sort((a, c) => X[a] - X[c])[0];
    if (fout === undefined) break;
    actief[fout] = false;
  }
  const H = X[0], T = eenheid.reduce((s, u, i) => s + (u.soort === 'T' ? X[i] : 0), 0);
  const P = eenheid.map((u, i) => (u.soort === 'P' ? X[i] : null)).filter((v) => v !== null);
  // de palen nemen een deel van de oplegreacties over
  eenheid.forEach((u, i) => { if (u.soort === 'P') { VA -= (X[i] * (R - u.xp)) / (2 * R); VB -= (X[i] * (u.xp + R)) / (2 * R); } });
  const M = els.map((e, i) => m0[i] + eenheid.reduce((s, u, k2) => s + X[k2] * u.m[i], 0));
  const V = M.map((m, i) => (i ? Math.abs(m - M[i - 1]) / els[i].ds : 0));
  let dMax = 0;
  if (Number.isFinite(EI)) for (const k of els.filter((_, i) => i % 6 === 3)) {
    const VBk = (k.x + R) / (2 * R), VAk = 1 - VBk;
    let d = 0;
    for (const [i, e] of els.entries()) d += (M[i] * (VAk * (e.x + R) - (e.x > k.x ? e.x - k.x : 0)) * e.ds) / EI;
    dMax = Math.max(dMax, Math.abs(d));
  }
  return { M, V, Mmax: Math.max(...M.map(Math.abs)), Vmax: Math.max(...V), H, T, P, VA, VB, Rmax: Math.max(Math.abs(VA), Math.abs(VB)), doorbuiging: dMax };
}
