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
import { norm } from '../core/geo.js';
import { parseSize } from '../core/catalogue.js';
import { MAXL, kskr } from './beam.js';

/** Latdikte voor een binnenstraal (≈ r/120, hele mm, 12 … 22) en het aantal stroken uit de plankbreedte. */
export function latThickness(r, size = '45x95', saw = 3) {
  const t = Math.max(12, Math.min(22, Math.floor(r / 120)));
  const { w } = parseSize(size);
  return { t, strips: Math.floor((w + saw) / (t + saw)) };
}

/** Nokhoogte van een gotische boog als veelvoud van de halve breedte (buitenkant). */
export const GOTHIC_RIDGE = 1.2;

/**
 * Geometrie van een boog (zonder onderdelen). R = halve breedte buitenkant (voet op ym ± R), h = totale dikte.
 * Geeft per segment de randen (koorden) op elke diepte, het binnen- en buitenvlak als functie van y, de hartlijn voor
 * de krachtberekening en een paar maten.
 */
export function archShape({ ym, zc, R, h, shape = 'round' }) {
  const gothic = shape === 'gothic';
  const e = gothic ? ((GOTHIC_RIDGE * R) ** 2 - R * R) / (2 * R) : 0, Ro = R + e;   // straal van een boogdeel (buitenkant)
  const phiN = gothic ? Math.acos(e / Ro) : Math.PI / 2;                          // hoek van de nok (buitenkant)
  const nH = gothic ? Math.max(8, Math.round(phiN / ((5 * Math.PI) / 180))) : null;
  const nS = gothic ? 2 * nH : 37, dphi = gothic ? phiN / nH : Math.PI / nS;
  const ridgeS = gothic ? nH : null;                       // eerste segment van de rechterhelft
  // segment s: middelpunt cy en de hoeken a(r), c(r) (op straal r; in de nok tot het nokvlak y = ym)
  const seg = (s) => {
    if (!gothic) return { cy: ym, a: () => s * dphi, c: () => (s + 1) * dphi };
    if (s < nH) return { cy: ym + e, a: () => s * dphi, c: (r) => (s === nH - 1 ? Math.acos(e / r) : (s + 1) * dphi) };
    const m = nS - 1 - s;
    return { cy: ym - e, a: (r) => (s === nH ? Math.PI - Math.acos(e / r) : Math.PI - (m + 1) * dphi), c: () => Math.PI - m * dphi };
  };
  const yz = (cy, r, phi) => [cy - r * Math.cos(phi), zc + r * Math.sin(phi)];
  /** De twee hoekpunten [A, C] van segment s op diepte d (als [x, y, z]). */
  const edge = (x, s, d) => { const g = seg(s), r = Ro - d; return [g.a(r), g.c(r)].map((phi) => [x, ...yz(g.cy, r, phi)]); };
  /** Punt op het koord van segment s op diepte d: midden + u langs het koord. */
  const atChord = (x, s, d, u = 0) => {
    const [A, C] = edge(x, s, d), L = Math.hypot(C[1] - A[1], C[2] - A[2]);
    return [x, (A[1] + C[1]) / 2 + (u * (C[1] - A[1])) / L, (A[2] + C[2]) / 2 + (u * (C[2] - A[2])) / L];
  };
  /** Koordlengte van segment s op diepte d. */
  const chord = (s, d) => { const [A, C] = edge(0, s, d); return Math.hypot(C[1] - A[1], C[2] - A[2]); };
  /** Vlak van segment s op diepte d: midden p, raaklijn tan (van links naar rechts), normaal naar binnen en buiten. */
  const facet = (s, x, d) => {
    const [A, C] = edge(x, s, d), L = Math.hypot(C[1] - A[1], C[2] - A[2]);
    const tan = [0, (C[1] - A[1]) / L, (C[2] - A[2]) / L], nIn = [0, tan[2], -tan[1]];
    return { p: [x, (A[1] + C[1]) / 2, (A[2] + C[2]) / 2], tan, nIn, nOut: nIn.map((v) => -v), L };
  };
  const insideFacet = (s, x) => facet(s, x, h);
  const outsideFacet = (s, x) => facet(s, x, 0);
  /** Hoek van de buitennormaal van segment s (0 = naar links, π/2 = omhoog, π = naar rechts). */
  const normalVecCorner = (s) => { const f = facet(s, 0, h / 2); return Math.atan2(f.nOut[2], -f.nOut[1]); };
  // binnenvlak als veelhoek (hoekpunten van links naar rechts)
  const insidePoints = [];
  for (let s = 0; s < nS; s++) { const [A, C] = edge(0, s, h); if (s === 0) insidePoints.push([A[1], A[2]]); insidePoints.push([C[1], C[2]]); }
  const between = (pts, y) => {
    if (y <= pts[0][0] || y >= pts[pts.length - 1][0]) return zc;
    for (let i = 1; i < pts.length; i++) if (y <= pts[i][0]) { const [y0, z0] = pts[i - 1], [y1, z1] = pts[i]; return z0 + ((y - y0) * (z1 - z0)) / (y1 - y0 || 1); }
    return zc;
  };
  /** z van het binnenvlak bij y (gefacetteerd; buiten de boog: de voet). */
  const zInside = (y) => between(insidePoints, y);
  /** z van het buitenvlak bij y (de echte cirkel). */
  const zOutside = (y) => {
    if (Math.abs(y - ym) >= R) return zc;
    const cy = !gothic ? ym : y < ym ? ym + e : ym - e;
    return zc + Math.sqrt(Math.max(0, Ro * Ro - (y - cy) ** 2));
  };
  /** Punt op het binnenvlak bij segmentpositie f (0 … nS; 2,5 = midden van segment 2). */
  const atInside = (x, f) => {
    const s = Math.min(nS - 1, Math.max(0, Math.floor(f))), [A, C] = edge(x, s, h), q = Math.min(1, Math.max(0, f - s));
    return A.map((v, i) => v + q * (C[i] - v));
  };
  /** Ontwikkelde lengte van de boog (zonder de voeten) op diepte d. */
  const length = (d) => Array.from({ length: nS }, (_, s) => chord(s, d)).reduce((a, c) => a + c, 0);
  const top = gothic ? zc + Math.sqrt(Ro * Ro - e * e) : zc + R;          // hoogste punt buitenkant
  /**
   * Hartlijn voor de krachtberekening: N elementen van voet tot voet (scharnieren op de hoogte zc). Per element
   * x (horizontaal t.o.v. het midden), y (boven de scharnieren), ds, psi (hoek van de buitennormaal), s (segment).
   */
  const centreLine = (N = 180) => {
    /** @type {any} */
    const els = [];
    const rm = Ro - h / 2;
    const parts = gothic ? [[0, Math.acos(e / rm), ym + e, 0], [Math.PI - Math.acos(e / rm), Math.PI, ym - e, nH]] : [[0, Math.PI, ym, 0]];
    for (const [a0, a1, cy, s0] of parts) {
      const n = Math.round((N * (a1 - a0)) / (gothic ? 2 * (a1 - a0) : Math.PI)), d = (a1 - a0) / n;
      for (let i = 0; i < n; i++) {
        const phi = a0 + (i + 0.5) * d, [y, z] = yz(cy, rm, phi);
        const s = !gothic ? Math.min(nS - 1, Math.floor(phi / dphi)) : s0 === 0 ? Math.min(nH - 1, Math.floor(phi / dphi)) : Math.max(nH, nS - 1 - Math.floor((Math.PI - phi) / dphi));
        els.push({ x: y - ym, y: z - zc, ds: rm * d, psi: phi, t: [Math.sin(phi), Math.cos(phi)], s });
      }
    }
    els.xA = -(R - h / 2); els.xB = R - h / 2;
    els.ridge = gothic ? { x: 0, y: Math.sqrt(rm * rm - e * e) } : null;
    return els;
  };
  return { shape, gothic, e, Ro, nS, nH, ridgeS, dphi, R, h, rIn: Ro - h, ym, zc, top, seg, edge, atChord, chord, facet, insideFacet, outsideFacet, normalVecCorner, insidePoints, zInside, zOutside, atInside, length, centreLine };
}

/**
 * Schroef door lat en dun klosje (hk < 30) tot in de andere lat: de kortste buitenschroef die ≥ 8 mm in die lat gaat
 * en ≥ 5 mm onder het oppervlak blijft. null als er geen past (dan kan dit klosje niet).
 */
export function latScrew(t, hk) {
  const through = t + hk;
  return [...[42, 55, 75].map((L) => ({ type: 'deckScrew', L })), ...[50, 60, 70, 80].map((L) => ({ type: 'structuralScrew5', L }))]
    .filter(({ L }) => L >= through + 8 && L <= 2 * t + hk - 5).sort((a, c) => a.L - c.L)[0] ?? null;
}

/** Grootste pijl (mm) tussen een recht klosje en de gebogen lat: dan sluit het nog aan (schroeven trekken de lat aan). */
export const CLEAT_ARROW = 1;
/**
 * Grootste klosjeslengte in segment s: binnen het koord (min 10) én zo kort dat het rechte klosje de bocht volgt – de
 * pijl l²/8r tegen de binnenlat (kleinste straal) ≤ KLOS_PIJL; langer en de lat ligt hol of wordt plat getrokken.
 */
export const cleatMax = (V, s, t, hk) => Math.floor(Math.min(V.chord(s, t) - 10, V.chord(s, t + hk) - 10, Math.floor(Math.sqrt(8 * (V.rIn + t) * CLEAT_ARROW) / 10) * 10));

/**
 * Plek van een klosje (lengte l) in segment s langs het koord: midden in het segment; in een noksegment (gotisch)
 * tegen het nokvlak aan, zodat de nokplaat erop vastgebout kan worden.
 */
export function cleatU(V, s, t, hk, l) {
  if (!V.gothic || (s !== V.ridgeS - 1 && s !== V.ridgeS)) return 0;
  const k = Math.min(V.chord(s, t), V.chord(s, t + hk)), slide = (k - l) / 2 - 3;
  return s === V.ridgeS - 1 ? slide : -slide;
}

/**
 * Ladderboog als onderdelen. o: { x0, ym, zc, R, vorm, t (latdikte), hk (afstand tussen de latten), maat ('45x95'),
 * stroken, klosMaat ('45x95' …: 45 langs x, hk radiaal; hk = t: een stukje lat), klosL (lengte per segment, 0 = geen),
 * lagen (1, of 2: elke lat uit twee verlijmde lagen van t/2 – sterker, de buigstraal blijft per laag gelden) }.
 * Geeft de vorm terug met h, de naden per lat, de stukken en de ontwikkelde lengte van de buitenlat (Lt).
 */
export function arch(b, { x0, ym, zc, R, shape = 'round', t, hk, size = '45x95', strips = 1, cleatSize, cleatL, layers = 1 }) {
  const h = 2 * t + hk, bx = parseSize(size).t, tl = t / layers;
  const V = archShape({ ym, zc, R, h, shape });
  const { nS: n, edge } = V;
  const xm = x0 + bx / 2;
  const cleats = cleatL.map((l, s) => (l > 0 ? s : null)).filter((s) => s !== null);
  const cleatWood = hk === t ? { section: size, rip: t, ripCuts: 1 } : { section: cleatSize };
  // ---- naden: midden op een klosje, de buitenlat iets vóór en de binnenlat iets na het doel; de nok is altijd een eind ----
  const runs = V.gothic ? [[0, V.ridgeS], [V.ridgeS, n]] : [[0, n]];
  const seamChoice = (d, translate) => {
    const choose = [];
    for (const [s0, s1] of runs) {
      const cum = []; let acc = s0 === 0 ? zc : 0;
      for (let s = s0; s < s1; s++) { cum[s] = acc + V.chord(s, d) / 2; acc += V.chord(s, d); }
      const Lr = acc + (s1 === n ? zc : 0), candidate = cleats.filter((s) => s > s0 && s < s1 - 1);
      let ok = false;
      for (let m = Math.max(1, Math.ceil(Lr / MAXL)); m <= 5 && !ok; m++) {
        if (m === 1) { ok = true; break; }
        const thisOne = [];
        for (let j = 1; j < m; j++) {
          const target = (j * Lr) / m, sorted = [...candidate].sort((a, c) => Math.abs(cum[a] - target) - Math.abs(cum[c] - target));
          const idx = candidate.indexOf(sorted[0]) + translate;
          thisOne.push(candidate[Math.max(0, Math.min(candidate.length - 1, idx))]);
        }
        const limit = [0, ...thisOne.map((s) => cum[s]), Lr];
        if (limit.every((g, i) => i === 0 || (g - limit[i - 1] <= MAXL && g - limit[i - 1] >= 600))) { choose.push(...thisOne); ok = true; }
      }
      if (!ok) throw new Error('Arch: no division of the laths into buyable lengths found');
    }
    return choose;
  };
  // per lat één laag, of twee verlijmde lagen met verspringende naden (elk op een ander klosje)
  const laths = [0, 1].flatMap((k) => Array.from({ length: layers }, (_, j) => ({
    name: k === 0 ? 'Arch outer lath' : 'Arch inner lath', lat: k, layer: j,
    d0: (k === 0 ? 0 : t + hk) + j * tl, d1: (k === 0 ? 0 : t + hk) + (j + 1) * tl, translate: (k === 0 ? -1 : 1) * (1 + 2 * j), pieces: 0,
  })));
  const seams = [[], []];
  for (const lat of laths) {
    const dm = (lat.d0 + lat.d1) / 2, seam = seamChoice(dm, lat.translate);
    seams[lat.lat].push(...seam);
    // vormen: voet links, segmenten (een naadsegment in twee helften), voet rechts; een vorm met `breek` begint een nieuw stuk
    const shapes = [{ poly: [[x0, ym - R + lat.d0, 0], [x0, ym - R + lat.d1, 0], [x0, ym - R + lat.d1, zc], [x0, ym - R + lat.d0, zc]], as: [0, 0, 1], L: zc }];
    for (let s = 0; s < n; s++) {
      const [A1, C1] = edge(x0, s, lat.d0), [A2, C2] = edge(x0, s, lat.d1), L = V.chord(s, dm), as = norm([0, C1[1] - A1[1], C1[2] - A1[2]]);
      if (seam.includes(s)) {
        const M1 = A1.map((v, i) => (v + C1[i]) / 2), M2 = A2.map((v, i) => (v + C2[i]) / 2);
        shapes.push({ poly: [A1, A2, M2, M1], as, L: L / 2 });
        shapes.push({ poly: [M1, M2, C2, C1], as, L: L / 2, breakUp: true });
      } else shapes.push({ poly: [A1, A2, C2, C1], as, L, breakUp: s === V.ridgeS });
    }
    shapes.push({ poly: [[x0, ym + R - lat.d0, zc], [x0, ym + R - lat.d1, zc], [x0, ym + R - lat.d1, 0], [x0, ym + R - lat.d0, 0]], as: [0, 0, -1], L: zc });
    const pieces = [[]];
    for (const v of shapes) { if (v.breakUp) pieces.push([]); pieces[pieces.length - 1].push(v); }
    for (const part of pieces) {
      const L = Math.round(part.reduce((s2, v) => s2 + v.L, 0));
      let head = null;
      for (const v of part) {
        const d = b.part({ name: lat.name, role: 'arch', section: size, poly: v.poly, n: [1, 0, 0], as: v.as, length: head ? v.L : L, rip: tl, ripCuts: 1, ...(layers > 1 ? { glued: true } : {}), remark: head ? undefined : `lath ${tl} × ${bx} (${strips} per ${size.replace('x', ' × ')} ripped), bent cold over the jig${layers > 1 ? `; layer ${lat.layer + 1} of ${layers}, glued on the jig (joints staggered)` : ''}${V.gothic ? '; cut square at the ridge' : ''}` });
        if (head) d.continuationFrom = head; else { head = d; d.bent = true; d.strips = strips; }
      }
    }
    lat.pieces = pieces.length;
  }
  // ---- klosjes tussen de latten (koorden van het segment), en een volle klos in elke voet ----
  // onder een naad een lang klosje (beide latuiteinden ± 75 mm erop)
  const lkS = (s) => (seams.some((nd) => nd.includes(s)) ? Math.max(cleatL[s], Math.min(150, cleatMax(V, s, t, hk))) : cleatL[s]);
  for (const s of cleats) {
    const l = lkS(s), u = cleatU(V, s, t, hk, l), f = V.facet(s, x0, t);
    b.part({ name: 'Arch block', role: 'arch', ...cleatWood, poly: [V.atChord(x0, s, t + hk, u - l / 2), V.atChord(x0, s, t + hk, u + l / 2), V.atChord(x0, s, t, u + l / 2), V.atChord(x0, s, t, u - l / 2)], n: [1, 0, 0], as: f.tan, length: l, remark: hk === t ? 'piece of lath between outer and inner lath, grain along the arch' : 'between outer and inner lath, grain along the arch' });
  }
  for (const side of [-1, 1]) {
    const ya = ym + side * (R - t), yb = ym + side * (R - t - hk);
    b.part({ name: 'Arch foot block', ...cleatWood, poly: [[x0, ya, 0], [x0, yb, 0], [x0, yb, zc], [x0, ya, zc]], n: [1, 0, 0], as: [0, 0, 1], length: zc, remark: 'solid block between the laths in the foot (bolts through the sill)' });
  }
  // ---- schroeven: beide latten in elk klosje (2 per lat, 4 waar een naad op het klosje valt) ----
  // dun klosje (< 30): de schroef gaat door lat en klosje tot in de andere lat (punt 5 mm onder het oppervlak)
  const thin = hk < 30, through = thin ? t + hk : t, receive = thin ? t : hk;
  let insertion = thin ? t - 5 : Math.min(45, hk - 10), type = kskr(through + insertion);
  if (thin) { const k = latScrew(t, hk); if (k) { type = k.type; insertion = k.L - through; } }
  for (const s of cleats) {
    const l = lkS(s), u0 = cleatU(V, s, t, hk, l);
    for (const [lat, d, outside] of [[0, 0, true], [1, h, false]]) {   // buitenlat van buiten, binnenlat van binnen
      const us = seams[lat].includes(s) ? [-l / 2 + 20, -l / 2 + 50, l / 2 - 50, l / 2 - 20] : [-l / 4, l / 4];
      const f = V.facet(s, xm, d), dir = outside ? f.nIn : f.nOut;
      for (const u of us) b.screw({ pos: V.atChord(xm, s, d, u0 + u), dir, through, receive, insertion, type, label: lat === 0 ? 'outer lath–small block' : 'inner lath–small block' });
    }
  }
  for (const side of [-1, 1]) for (const [d, direction] of [[0, -side], [h, side]]) for (const z of [zc * 0.35, zc * 0.8]) {
    b.screw({ pos: [xm, ym + side * (R - d), z], dir: [0, direction, 0], through, receive, insertion, type, label: 'slat–foot block' });
  }
  const Lt = 2 * zc + V.length(t / 2);
  return { ...V, t, hk, layers, seams, cleats, cleatL: cleats.map(lkS), pieces: laths.map((l) => l.pieces), Lt, xm };
}

/**
 * Krachten in een boog (krachtenmethode, constante EI), op de hartlijn van boogVorm().hartlijn(). belast(e) geeft
 * [verticaal omlaag, horizontaal in +x] in N per mm booglengte. Tweescharnierboog (rond) of driescharnierboog
 * (gotisch: scharnier in de nok, `nok`). Overtallig: spatkracht H, met trekY een dwarslat tussen de twee boogpunten op
 * die hoogte (T ≥ 0: op druk werkt hij niet mee), met steunX palen onder de boog op die x (P ≥ 0: een paal op trek
 * komt los). Geeft per element M (Nmm) en dwarskracht V (N), H, T, P, oplegreacties en de grootste verticale
 * verplaatsing (mm) bij buigstijfheid EI.
 */
export function archAnalysis(strokeLine, loaded, { EI = Infinity, tensionY = null, supportX = [] } = {}) {
  const els = strokeLine.map((e) => { const [fv, fh] = loaded(e); return { ...e, Fv: fv * e.ds, Fh: fh * e.ds }; });
  const xA = strokeLine.xA, xB = strokeLine.xB, Lx = xB - xA, ridge = strokeLine.ridge;
  const SFv = els.reduce((s, e) => s + e.Fv, 0), SFh = els.reduce((s, e) => s + e.Fh, 0);
  let VB = els.reduce((s, e) => s + e.Fv * (e.x - xA) + e.Fh * e.y, 0) / Lx, VA = SFv - VB;
  const HA = -SFh;
  // moment in het vrij opgelegde basissysteem op een punt (x, y)
  const m0At = (x, y) => { let m = VA * (x - xA) - HA * y; for (const e of els) if (e.x < x - 1e-9) m += -e.Fv * (x - e.x) + e.Fh * (e.y - y); return m; };
  const m0 = els.map((e) => m0At(e.x, e.y));
  const unit = [{ f: (x, y) => -y, kind: 'H' }];
  if (tensionY) unit.push({ f: (x, y) => -Math.max(0, y - tensionY), kind: 'T' });
  for (const xp of supportX) unit.push({ f: (x) => -(x <= xp ? (x - xA) * (xB - xp) : (xB - x) * (xp - xA)) / Lx, kind: 'P', xp });
  for (const u of unit) u.m = els.map((e) => u.f(e.x, e.y));
  const dot = (a, c) => els.reduce((s, e, i) => s + a[i] * c[i] * e.ds, 0);
  let active = unit.map(() => true), X = unit.map(() => 0), theta = 0;
  for (let rounded = 0; rounded < unit.length + 1; rounded++) {
    const idx = unit.map((_, i) => i).filter((i) => active[i]), n = idx.length + (ridge ? 1 : 0);
    // vergelijkingen: verplaatsing in de richting van elke overtallige = 0 (met de hoekverdraaiing θ in het nokscharnier),
    // en bij een nokscharnier: moment in de nok = 0
    const A = idx.map((i) => [...idx.map((j) => dot(unit[i].m, unit[j].m)), ...(ridge ? [unit[i].f(ridge.x, ridge.y)] : []), -dot(m0, unit[i].m)]);
    if (ridge) A.push([...idx.map((j) => unit[j].f(ridge.x, ridge.y)), 0, -m0At(ridge.x, ridge.y)]);
    for (let c = 0; c < n; c++) {                          // Gauss met pivot
      let pv = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[pv][c])) pv = r;
      [A[c], A[pv]] = [A[pv], A[c]];
      for (let r = 0; r < n; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let q = c; q <= n; q++) A[r][q] -= f * A[c][q]; }
    }
    X = unit.map(() => 0); idx.forEach((i, r) => { X[i] = A[r][n] / A[r][r]; });
    theta = ridge ? A[n - 1][n] / A[n - 1][n - 1] : 0;      // θ·EI
    const error = idx.filter((i) => unit[i].kind !== 'H' && X[i] < 0).sort((a, c) => X[a] - X[c])[0];
    if (error === undefined) break;
    active[error] = false;
  }
  const H = X[0], T = unit.reduce((s, u, i) => s + (u.kind === 'T' ? X[i] : 0), 0);
  const P = unit.map((u, i) => (u.kind === 'P' ? X[i] : null)).filter((v) => v !== null);
  unit.forEach((u, i) => { if (u.kind === 'P') { VA -= (X[i] * (xB - u.xp)) / Lx; VB -= (X[i] * (u.xp - xA)) / Lx; } });
  const M = els.map((e, i) => m0[i] + unit.reduce((s, u, k2) => s + X[k2] * u.m[i], 0));
  const V = M.map((m, i) => (i ? Math.abs(m - M[i - 1]) / els[i].ds : Math.abs(M[1] - m) / els[1].ds));
  // verplaatsing: hoekverdraaiing en verplaatsing langs de hartlijn integreren (κ = M/EI), beginhoek zó dat de
  // rechtervoet niet zakt; bij een nokscharnier de sprong θ in de nok
  let dMax = 0;
  if (Number.isFinite(EI)) {
    const loop = (th0) => {
      let th = th0, dy = 0, out = [];
      for (const [i, e] of els.entries()) {
        if (ridge && i > 0 && els[i - 1].x < 0 && e.x >= 0) th += theta / EI;
        th += (M[i] / EI) * e.ds;
        dy += th * e.t[0] * e.ds;                        // verticale verplaatsing: θ × horizontale component van de raaklijn
        out.push(dy);
      }
      return out;
    };
    const a = loop(0), c = loop(1e-3), k = -a[a.length - 1] / ((c[c.length - 1] - a[a.length - 1]) / 1e-3);
    const d = loop(k);
    dMax = Math.max(...d.map(Math.abs));
  }
  return { M, V, Mmax: Math.max(...M.map(Math.abs)), Vmax: Math.max(...V), H, T, P, VA, VB, Rmax: Math.max(Math.abs(VA), Math.abs(VB)), deflection: dMax, ridgeM: ridge ? m0At(ridge.x, ridge.y) + unit.reduce((s, u, k2) => s + X[k2] * u.f(ridge.x, ridge.y), 0) : null };
}
