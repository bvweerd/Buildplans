// Bouwsteen: ladderboog (tunnelkas). Twee gebogen latten – een buitenlat en een binnenlat – met klosjes ertussen: lat,
// klosjes, lat. De latten buigen koud over een mal; de klosjes houden ze op afstand, zodat de boog stijf is als een
// ligger met twee flenzen. Zo wordt een boog veel langer dan een plank uit de bouwmarkt.
//  - vorm 'rond': halve cirkel (straal R, middelpunt op hoogte zc); vorm 'gotisch': twee cirkelbogen (straal R + e,
//    middelpunt e voorbij het midden) die elkaar in de nok raken, loodrecht afgezaagd in het nokvlak; nokhoogte ± 1,2·R.
//    Beide met rechte voeten van z = 0 tot zc en een volle klos tussen de latten in de voet (bouten door de syll);
//  - latten t × 45 (t ≈ r/120: buigen zonder breken), in de lengte gerept uit 45 × 95 (`maat`); per lat stuiknaden midden
//    op een klosje, die van de binnen- en buitenlat verspringend; een gotische boog is per helft één stuk;
//  - klosjes 45 × hk (hk = afstand tussen de latten), per segment een eigen lengte (`klosL[s]`, 0 = geen klosje): kort
//    waar de dwarskracht klein is, bijna aaneengesloten waar hij groot is (bij de voeten en de steunpalen);
//  - een gebogen lat is één stuk in de stuklijst (de eerste vorm draagt de ontwikkelde lengte, de rest `vervolgVan`).
// De boog ligt in het vlak x0 … x0 + 45 (n = [1, 0, 0]). Diepte d wordt gemeten vanaf de buitenkant (0 = buitenvlak,
// h = binnenvlak). Segmenten van ± 5°; de vlakken van latten en klosjes liggen op de koorden van die segmenten.
import { norm } from '../kern/geo.js';
import { parseMaat } from '../kern/catalogus.js';
import { MAXL, kskr } from './balk.js';

/** Latdikte voor een binnenstraal (≈ r/120, hele mm, 12 … 22) en het aantal stroken uit de plankbreedte. */
export function latDikte(r, maat = '45x95', zaag = 3) {
  const t = Math.max(12, Math.min(22, Math.floor(r / 120)));
  const { w } = parseMaat(maat);
  return { t, stroken: Math.floor((w + zaag) / (t + zaag)) };
}

/** Nokhoogte van een gotische boog als veelvoud van de halve breedte (buitenkant). */
export const GOTISCH_NOK = 1.2;

/**
 * Geometrie van een boog (zonder onderdelen). R = halve breedte buitenkant (voet op ym ± R), h = totale dikte.
 * Geeft per segment de randen (koorden) op elke diepte, het binnen- en buitenvlak als functie van y, de hartlijn voor
 * de krachtberekening en een paar maten.
 */
export function boogVorm({ ym, zc, R, h, vorm = 'rond' }) {
  const gotisch = vorm === 'gotisch';
  const e = gotisch ? ((GOTISCH_NOK * R) ** 2 - R * R) / (2 * R) : 0, Ro = R + e;   // straal van een boogdeel (buitenkant)
  const phiN = gotisch ? Math.acos(e / Ro) : Math.PI / 2;                          // hoek van de nok (buitenkant)
  const nH = gotisch ? Math.max(8, Math.round(phiN / ((5 * Math.PI) / 180))) : null;
  const nS = gotisch ? 2 * nH : 37, dphi = gotisch ? phiN / nH : Math.PI / nS;
  const nokS = gotisch ? nH : null;                       // eerste segment van de rechterhelft
  // segment s: middelpunt cy en de hoeken a(r), c(r) (op straal r; in de nok tot het nokvlak y = ym)
  const seg = (s) => {
    if (!gotisch) return { cy: ym, a: () => s * dphi, c: () => (s + 1) * dphi };
    if (s < nH) return { cy: ym + e, a: () => s * dphi, c: (r) => (s === nH - 1 ? Math.acos(e / r) : (s + 1) * dphi) };
    const m = nS - 1 - s;
    return { cy: ym - e, a: (r) => (s === nH ? Math.PI - Math.acos(e / r) : Math.PI - (m + 1) * dphi), c: () => Math.PI - m * dphi };
  };
  const yz = (cy, r, phi) => [cy - r * Math.cos(phi), zc + r * Math.sin(phi)];
  /** De twee hoekpunten [A, C] van segment s op diepte d (als [x, y, z]). */
  const rand = (x, s, d) => { const g = seg(s), r = Ro - d; return [g.a(r), g.c(r)].map((phi) => [x, ...yz(g.cy, r, phi)]); };
  /** Punt op het koord van segment s op diepte d: midden + u langs het koord. */
  const opKoord = (x, s, d, u = 0) => {
    const [A, C] = rand(x, s, d), L = Math.hypot(C[1] - A[1], C[2] - A[2]);
    return [x, (A[1] + C[1]) / 2 + (u * (C[1] - A[1])) / L, (A[2] + C[2]) / 2 + (u * (C[2] - A[2])) / L];
  };
  /** Koordlengte van segment s op diepte d. */
  const koord = (s, d) => { const [A, C] = rand(0, s, d); return Math.hypot(C[1] - A[1], C[2] - A[2]); };
  /** Vlak van segment s op diepte d: midden p, raaklijn tan (van links naar rechts), normaal naar binnen en buiten. */
  const facet = (s, x, d) => {
    const [A, C] = rand(x, s, d), L = Math.hypot(C[1] - A[1], C[2] - A[2]);
    const tan = [0, (C[1] - A[1]) / L, (C[2] - A[2]) / L], nIn = [0, tan[2], -tan[1]];
    return { p: [x, (A[1] + C[1]) / 2, (A[2] + C[2]) / 2], tan, nIn, nOut: nIn.map((v) => -v), L };
  };
  const binnenFacet = (s, x) => facet(s, x, h);
  const buitenFacet = (s, x) => facet(s, x, 0);
  /** Hoek van de buitennormaal van segment s (0 = naar links, π/2 = omhoog, π = naar rechts). */
  const normaalHoek = (s) => { const f = facet(s, 0, h / 2); return Math.atan2(f.nOut[2], -f.nOut[1]); };
  // binnenvlak als veelhoek (hoekpunten van links naar rechts)
  const binnenPunten = [];
  for (let s = 0; s < nS; s++) { const [A, C] = rand(0, s, h); if (s === 0) binnenPunten.push([A[1], A[2]]); binnenPunten.push([C[1], C[2]]); }
  const tussen = (pts, y) => {
    if (y <= pts[0][0] || y >= pts[pts.length - 1][0]) return zc;
    for (let i = 1; i < pts.length; i++) if (y <= pts[i][0]) { const [y0, z0] = pts[i - 1], [y1, z1] = pts[i]; return z0 + ((y - y0) * (z1 - z0)) / (y1 - y0 || 1); }
    return zc;
  };
  /** z van het binnenvlak bij y (gefacetteerd; buiten de boog: de voet). */
  const zBinnen = (y) => tussen(binnenPunten, y);
  /** z van het buitenvlak bij y (de echte cirkel). */
  const zBuiten = (y) => {
    if (Math.abs(y - ym) >= R) return zc;
    const cy = !gotisch ? ym : y < ym ? ym + e : ym - e;
    return zc + Math.sqrt(Math.max(0, Ro * Ro - (y - cy) ** 2));
  };
  /** Punt op het binnenvlak bij segmentpositie f (0 … nS; 2,5 = midden van segment 2). */
  const opBinnen = (x, f) => {
    const s = Math.min(nS - 1, Math.max(0, Math.floor(f))), [A, C] = rand(x, s, h), q = Math.min(1, Math.max(0, f - s));
    return A.map((v, i) => v + q * (C[i] - v));
  };
  /** Ontwikkelde lengte van de boog (zonder de voeten) op diepte d. */
  const lengte = (d) => Array.from({ length: nS }, (_, s) => koord(s, d)).reduce((a, c) => a + c, 0);
  const top = gotisch ? zc + Math.sqrt(Ro * Ro - e * e) : zc + R;          // hoogste punt buitenkant
  /**
   * Hartlijn voor de krachtberekening: N elementen van voet tot voet (scharnieren op de hoogte zc). Per element
   * x (horizontaal t.o.v. het midden), y (boven de scharnieren), ds, psi (hoek van de buitennormaal), s (segment).
   */
  const hartlijn = (N = 180) => {
    /** @type {any} */
    const els = [];
    const rm = Ro - h / 2;
    const delen = gotisch ? [[0, Math.acos(e / rm), ym + e, 0], [Math.PI - Math.acos(e / rm), Math.PI, ym - e, nH]] : [[0, Math.PI, ym, 0]];
    for (const [a0, a1, cy, s0] of delen) {
      const n = Math.round((N * (a1 - a0)) / (gotisch ? 2 * (a1 - a0) : Math.PI)), d = (a1 - a0) / n;
      for (let i = 0; i < n; i++) {
        const phi = a0 + (i + 0.5) * d, [y, z] = yz(cy, rm, phi);
        const s = !gotisch ? Math.min(nS - 1, Math.floor(phi / dphi)) : s0 === 0 ? Math.min(nH - 1, Math.floor(phi / dphi)) : Math.max(nH, nS - 1 - Math.floor((Math.PI - phi) / dphi));
        els.push({ x: y - ym, y: z - zc, ds: rm * d, psi: phi, t: [Math.sin(phi), Math.cos(phi)], s });
      }
    }
    els.xA = -(R - h / 2); els.xB = R - h / 2;
    els.nok = gotisch ? { x: 0, y: Math.sqrt(rm * rm - e * e) } : null;
    return els;
  };
  return { vorm, gotisch, e, Ro, nS, nH, nokS, dphi, R, h, rIn: Ro - h, ym, zc, top, seg, rand, opKoord, koord, facet, binnenFacet, buitenFacet, normaalHoek, binnenPunten, zBinnen, zBuiten, opBinnen, lengte, hartlijn };
}

/**
 * Schroef door lat en dun klosje (hk < 30) tot in de andere lat: de kortste buitenschroef die ≥ 8 mm in die lat gaat
 * en ≥ 5 mm onder het oppervlak blijft. null als er geen past (dan kan dit klosje niet).
 */
export function latSchroef(t, hk) {
  const door = t + hk;
  return [...[42, 55, 75].map((L) => ({ type: 'trallskruv', L })), ...[50, 60, 70, 80].map((L) => ({ type: 'konstruktionsskruv5', L }))]
    .filter(({ L }) => L >= door + 8 && L <= 2 * t + hk - 5).sort((a, c) => a.L - c.L)[0] ?? null;
}

/** Grootste pijl (mm) tussen een recht klosje en de gebogen lat: dan sluit het nog aan (schroeven trekken de lat aan). */
export const KLOS_PIJL = 1;
/**
 * Grootste klosjeslengte in segment s: binnen het koord (min 10) én zo kort dat het rechte klosje de bocht volgt – de
 * pijl l²/8r tegen de binnenlat (kleinste straal) ≤ KLOS_PIJL; langer en de lat ligt hol of wordt plat getrokken.
 */
export const klosMax = (V, s, t, hk) => Math.floor(Math.min(V.koord(s, t) - 10, V.koord(s, t + hk) - 10, Math.floor(Math.sqrt(8 * (V.rIn + t) * KLOS_PIJL) / 10) * 10));

/**
 * Plek van een klosje (lengte l) in segment s langs het koord: midden in het segment; in een noksegment (gotisch)
 * tegen het nokvlak aan, zodat de nokplaat erop vastgebout kan worden.
 */
export function klosU(V, s, t, hk, l) {
  if (!V.gotisch || (s !== V.nokS - 1 && s !== V.nokS)) return 0;
  const k = Math.min(V.koord(s, t), V.koord(s, t + hk)), schuif = (k - l) / 2 - 3;
  return s === V.nokS - 1 ? schuif : -schuif;
}

/**
 * Ladderboog als onderdelen. o: { x0, ym, zc, R, vorm, t (latdikte), hk (afstand tussen de latten), maat ('45x95'),
 * stroken, klosMaat ('45x95' …: 45 langs x, hk radiaal; hk = t: een stukje lat), klosL (lengte per segment, 0 = geen),
 * lagen (1, of 2: elke lat uit twee verlijmde lagen van t/2 – sterker, de buigstraal blijft per laag gelden) }.
 * Geeft de vorm terug met h, de naden per lat, de stukken en de ontwikkelde lengte van de buitenlat (Lt).
 */
export function boog(b, { x0, ym, zc, R, vorm = 'rond', t, hk, maat = '45x95', stroken = 1, klosMaat, klosL, lagen = 1 }) {
  const h = 2 * t + hk, bx = parseMaat(maat).t, tl = t / lagen;
  const V = boogVorm({ ym, zc, R, h, vorm });
  const { nS: n, rand } = V;
  const xm = x0 + bx / 2;
  const klossen = klosL.map((l, s) => (l > 0 ? s : null)).filter((s) => s !== null);
  const klosHout = hk === t ? { doorsnede: maat, rip: t, ripSneden: 1 } : { doorsnede: klosMaat };
  // ---- naden: midden op een klosje, de buitenlat iets vóór en de binnenlat iets na het doel; de nok is altijd een eind ----
  const runs = V.gotisch ? [[0, V.nokS], [V.nokS, n]] : [[0, n]];
  const naadKeuze = (d, verschuif) => {
    const kies = [];
    for (const [s0, s1] of runs) {
      const cum = []; let acc = s0 === 0 ? zc : 0;
      for (let s = s0; s < s1; s++) { cum[s] = acc + V.koord(s, d) / 2; acc += V.koord(s, d); }
      const Lr = acc + (s1 === n ? zc : 0), kand = klossen.filter((s) => s > s0 && s < s1 - 1);
      let ok = false;
      for (let m = Math.max(1, Math.ceil(Lr / MAXL)); m <= 5 && !ok; m++) {
        if (m === 1) { ok = true; break; }
        const deze = [];
        for (let j = 1; j < m; j++) {
          const doel = (j * Lr) / m, sorted = [...kand].sort((a, c) => Math.abs(cum[a] - doel) - Math.abs(cum[c] - doel));
          const idx = kand.indexOf(sorted[0]) + verschuif;
          deze.push(kand[Math.max(0, Math.min(kand.length - 1, idx))]);
        }
        const grens = [0, ...deze.map((s) => cum[s]), Lr];
        if (grens.every((g, i) => i === 0 || (g - grens[i - 1] <= MAXL && g - grens[i - 1] >= 600))) { kies.push(...deze); ok = true; }
      }
      if (!ok) throw new Error('Boog: geen verdeling van de latten in koopbare lengtes gevonden');
    }
    return kies;
  };
  // per lat één laag, of twee verlijmde lagen met verspringende naden (elk op een ander klosje)
  const latten = [0, 1].flatMap((k) => Array.from({ length: lagen }, (_, j) => ({
    naam: k === 0 ? 'Buitenlat boog' : 'Binnenlat boog', lat: k, laag: j,
    d0: (k === 0 ? 0 : t + hk) + j * tl, d1: (k === 0 ? 0 : t + hk) + (j + 1) * tl, verschuif: (k === 0 ? -1 : 1) * (1 + 2 * j), stukken: 0,
  })));
  const naden = [[], []];
  for (const lat of latten) {
    const dm = (lat.d0 + lat.d1) / 2, naad = naadKeuze(dm, lat.verschuif);
    naden[lat.lat].push(...naad);
    // vormen: voet links, segmenten (een naadsegment in twee helften), voet rechts; een vorm met `breek` begint een nieuw stuk
    const vormen = [{ poly: [[x0, ym - R + lat.d0, 0], [x0, ym - R + lat.d1, 0], [x0, ym - R + lat.d1, zc], [x0, ym - R + lat.d0, zc]], as: [0, 0, 1], L: zc }];
    for (let s = 0; s < n; s++) {
      const [A1, C1] = rand(x0, s, lat.d0), [A2, C2] = rand(x0, s, lat.d1), L = V.koord(s, dm), as = norm([0, C1[1] - A1[1], C1[2] - A1[2]]);
      if (naad.includes(s)) {
        const M1 = A1.map((v, i) => (v + C1[i]) / 2), M2 = A2.map((v, i) => (v + C2[i]) / 2);
        vormen.push({ poly: [A1, A2, M2, M1], as, L: L / 2 });
        vormen.push({ poly: [M1, M2, C2, C1], as, L: L / 2, breek: true });
      } else vormen.push({ poly: [A1, A2, C2, C1], as, L, breek: s === V.nokS });
    }
    vormen.push({ poly: [[x0, ym + R - lat.d0, zc], [x0, ym + R - lat.d1, zc], [x0, ym + R - lat.d1, 0], [x0, ym + R - lat.d0, 0]], as: [0, 0, -1], L: zc });
    const stukken = [[]];
    for (const v of vormen) { if (v.breek) stukken.push([]); stukken[stukken.length - 1].push(v); }
    for (const deel of stukken) {
      const L = Math.round(deel.reduce((s2, v) => s2 + v.L, 0));
      let kop = null;
      for (const v of deel) {
        const d = b.deel({ naam: lat.naam, rol: 'boog', doorsnede: maat, poly: v.poly, n: [1, 0, 0], as: v.as, lengte: kop ? v.L : L, rip: tl, ripSneden: 1, ...(lagen > 1 ? { verlijmd: true } : {}), opmerking: kop ? undefined : `lat ${tl} × ${bx} (${stroken} per ${maat.replace('x', ' × ')} gerept), koud over de mal gebogen${lagen > 1 ? `; laag ${lat.laag + 1} van ${lagen}, op de mal verlijmd (naden verspringend)` : ''}${V.gotisch ? '; in de nok loodrecht afgezaagd' : ''}` });
        if (kop) d.vervolgVan = kop; else { kop = d; d.gebogen = true; d.stroken = stroken; }
      }
    }
    lat.stukken = stukken.length;
  }
  // ---- klosjes tussen de latten (koorden van het segment), en een volle klos in elke voet ----
  // onder een naad een lang klosje (beide latuiteinden ± 75 mm erop)
  const lkS = (s) => (naden.some((nd) => nd.includes(s)) ? Math.max(klosL[s], Math.min(150, klosMax(V, s, t, hk))) : klosL[s]);
  for (const s of klossen) {
    const l = lkS(s), u = klosU(V, s, t, hk, l), f = V.facet(s, x0, t);
    b.deel({ naam: 'Klosje boog', rol: 'boog', ...klosHout, poly: [V.opKoord(x0, s, t + hk, u - l / 2), V.opKoord(x0, s, t + hk, u + l / 2), V.opKoord(x0, s, t, u + l / 2), V.opKoord(x0, s, t, u - l / 2)], n: [1, 0, 0], as: f.tan, lengte: l, opmerking: hk === t ? 'stukje lat tussen buiten- en binnenlat, nerf langs de boog' : 'tussen buiten- en binnenlat, nerf langs de boog' });
  }
  for (const kant of [-1, 1]) {
    const ya = ym + kant * (R - t), yb = ym + kant * (R - t - hk);
    b.deel({ naam: 'Voetklos boog', ...klosHout, poly: [[x0, ya, 0], [x0, yb, 0], [x0, yb, zc], [x0, ya, zc]], n: [1, 0, 0], as: [0, 0, 1], lengte: zc, opmerking: 'volle klos tussen de latten in de voet (bouten door de syll)' });
  }
  // ---- schroeven: beide latten in elk klosje (2 per lat, 4 waar een naad op het klosje valt) ----
  // dun klosje (< 30): de schroef gaat door lat en klosje tot in de andere lat (punt 5 mm onder het oppervlak)
  const dun = hk < 30, door = dun ? t + hk : t, ontvang = dun ? t : hk;
  let inslag = dun ? t - 5 : Math.min(45, hk - 10), type = kskr(door + inslag);
  if (dun) { const k = latSchroef(t, hk); if (k) { type = k.type; inslag = k.L - door; } }
  for (const s of klossen) {
    const l = lkS(s), u0 = klosU(V, s, t, hk, l);
    for (const [lat, d, buiten] of [[0, 0, true], [1, h, false]]) {   // buitenlat van buiten, binnenlat van binnen
      const us = naden[lat].includes(s) ? [-l / 2 + 20, -l / 2 + 50, l / 2 - 50, l / 2 - 20] : [-l / 4, l / 4];
      const f = V.facet(s, xm, d), dir = buiten ? f.nIn : f.nOut;
      for (const u of us) b.schroef({ pos: V.opKoord(xm, s, d, u0 + u), dir, door, ontvang, inslag, type, label: lat === 0 ? 'buitenlat–klosje' : 'binnenlat–klosje' });
    }
  }
  for (const kant of [-1, 1]) for (const [d, richting] of [[0, -kant], [h, kant]]) for (const z of [zc * 0.35, zc * 0.8]) {
    b.schroef({ pos: [xm, ym + kant * (R - d), z], dir: [0, richting, 0], door, ontvang, inslag, type, label: 'lat–voetklos' });
  }
  const Lt = 2 * zc + V.lengte(t / 2);
  return { ...V, t, hk, lagen, naden, klossen, klosL: klossen.map(lkS), stukken: latten.map((l) => l.stukken), Lt, xm };
}

/**
 * Krachten in een boog (krachtenmethode, constante EI), op de hartlijn van boogVorm().hartlijn(). belast(e) geeft
 * [verticaal omlaag, horizontaal in +x] in N per mm booglengte. Tweescharnierboog (rond) of driescharnierboog
 * (gotisch: scharnier in de nok, `nok`). Overtallig: spatkracht H, met trekY een dwarslat tussen de twee boogpunten op
 * die hoogte (T ≥ 0: op druk werkt hij niet mee), met steunX palen onder de boog op die x (P ≥ 0: een paal op trek
 * komt los). Geeft per element M (Nmm) en dwarskracht V (N), H, T, P, oplegreacties en de grootste verticale
 * verplaatsing (mm) bij buigstijfheid EI.
 */
export function boogAnalyse(lijn, belast, { EI = Infinity, trekY = null, steunX = [] } = {}) {
  const els = lijn.map((e) => { const [fv, fh] = belast(e); return { ...e, Fv: fv * e.ds, Fh: fh * e.ds }; });
  const xA = lijn.xA, xB = lijn.xB, Lx = xB - xA, nok = lijn.nok;
  const SFv = els.reduce((s, e) => s + e.Fv, 0), SFh = els.reduce((s, e) => s + e.Fh, 0);
  let VB = els.reduce((s, e) => s + e.Fv * (e.x - xA) + e.Fh * e.y, 0) / Lx, VA = SFv - VB;
  const HA = -SFh;
  // moment in het vrij opgelegde basissysteem op een punt (x, y)
  const m0Op = (x, y) => { let m = VA * (x - xA) - HA * y; for (const e of els) if (e.x < x - 1e-9) m += -e.Fv * (x - e.x) + e.Fh * (e.y - y); return m; };
  const m0 = els.map((e) => m0Op(e.x, e.y));
  const eenheid = [{ f: (x, y) => -y, soort: 'H' }];
  if (trekY) eenheid.push({ f: (x, y) => -Math.max(0, y - trekY), soort: 'T' });
  for (const xp of steunX) eenheid.push({ f: (x) => -(x <= xp ? (x - xA) * (xB - xp) : (xB - x) * (xp - xA)) / Lx, soort: 'P', xp });
  for (const u of eenheid) u.m = els.map((e) => u.f(e.x, e.y));
  const dot = (a, c) => els.reduce((s, e, i) => s + a[i] * c[i] * e.ds, 0);
  let actief = eenheid.map(() => true), X = eenheid.map(() => 0), theta = 0;
  for (let ronde = 0; ronde < eenheid.length + 1; ronde++) {
    const idx = eenheid.map((_, i) => i).filter((i) => actief[i]), n = idx.length + (nok ? 1 : 0);
    // vergelijkingen: verplaatsing in de richting van elke overtallige = 0 (met de hoekverdraaiing θ in het nokscharnier),
    // en bij een nokscharnier: moment in de nok = 0
    const A = idx.map((i) => [...idx.map((j) => dot(eenheid[i].m, eenheid[j].m)), ...(nok ? [eenheid[i].f(nok.x, nok.y)] : []), -dot(m0, eenheid[i].m)]);
    if (nok) A.push([...idx.map((j) => eenheid[j].f(nok.x, nok.y)), 0, -m0Op(nok.x, nok.y)]);
    for (let c = 0; c < n; c++) {                          // Gauss met pivot
      let pv = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[pv][c])) pv = r;
      [A[c], A[pv]] = [A[pv], A[c]];
      for (let r = 0; r < n; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let q = c; q <= n; q++) A[r][q] -= f * A[c][q]; }
    }
    X = eenheid.map(() => 0); idx.forEach((i, r) => { X[i] = A[r][n] / A[r][r]; });
    theta = nok ? A[n - 1][n] / A[n - 1][n - 1] : 0;      // θ·EI
    const fout = idx.filter((i) => eenheid[i].soort !== 'H' && X[i] < 0).sort((a, c) => X[a] - X[c])[0];
    if (fout === undefined) break;
    actief[fout] = false;
  }
  const H = X[0], T = eenheid.reduce((s, u, i) => s + (u.soort === 'T' ? X[i] : 0), 0);
  const P = eenheid.map((u, i) => (u.soort === 'P' ? X[i] : null)).filter((v) => v !== null);
  eenheid.forEach((u, i) => { if (u.soort === 'P') { VA -= (X[i] * (xB - u.xp)) / Lx; VB -= (X[i] * (u.xp - xA)) / Lx; } });
  const M = els.map((e, i) => m0[i] + eenheid.reduce((s, u, k2) => s + X[k2] * u.m[i], 0));
  const V = M.map((m, i) => (i ? Math.abs(m - M[i - 1]) / els[i].ds : Math.abs(M[1] - m) / els[1].ds));
  // verplaatsing: hoekverdraaiing en verplaatsing langs de hartlijn integreren (κ = M/EI), beginhoek zó dat de
  // rechtervoet niet zakt; bij een nokscharnier de sprong θ in de nok
  let dMax = 0;
  if (Number.isFinite(EI)) {
    const loop = (th0) => {
      let th = th0, dy = 0, uit = [];
      for (const [i, e] of els.entries()) {
        if (nok && i > 0 && els[i - 1].x < 0 && e.x >= 0) th += theta / EI;
        th += (M[i] / EI) * e.ds;
        dy += th * e.t[0] * e.ds;                        // verticale verplaatsing: θ × horizontale component van de raaklijn
        uit.push(dy);
      }
      return uit;
    };
    const a = loop(0), c = loop(1e-3), k = -a[a.length - 1] / ((c[c.length - 1] - a[a.length - 1]) / 1e-3);
    const d = loop(k);
    dMax = Math.max(...d.map(Math.abs));
  }
  return { M, V, Mmax: Math.max(...M.map(Math.abs)), Vmax: Math.max(...V), H, T, P, VA, VB, Rmax: Math.max(Math.abs(VA), Math.abs(VB)), doorbuiging: dMax, nokM: nok ? m0Op(nok.x, nok.y) + eenheid.reduce((s, u, k2) => s + X[k2] * u.f(nok.x, nok.y), 0) : null };
}
