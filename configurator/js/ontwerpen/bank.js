// Gedeelde constructie voor banken met rugleuning (tuinbank, loungebank).
//  - achterpoot staat verticaal; een aparte schuine rugstijl (rughoek) zit binnen de zitregel,
//    met slotbouten door poot + regel + rugstijl
//  - zitregel met slotbouten aan voor- en achterpoot
//  - zitplanken op de zitregels, rugplanken in het schuine vlak van de achterpoten
//  - langsregels onder de zitting (voor/achter) en een lage regel tussen de voorpoten
//  - optioneel armleuningen op verlengde voorpoten
import { parseMaat } from '../kern/catalogus.js';
import { assen, hoekbalkje, schuinVlak } from '../bouwstenen/basis.js';
import { korbeel } from '../bouwstenen/schoor.js';
import { rad, norm } from '../kern/geo.js';
import { HOUT_BUITEN, afwerkingParameter, bevMatParameter, houtsoortParameter } from '../bouwstenen/parameters.js';


export function bankParameters(std) {
  return [
    { id: 'lengte', label: 'Lengte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 800, max: 2400, stap: 50, standaard: std.lengte },
    { id: 'zithoogte', label: 'Zithoogte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 300, max: 480, stap: 10, standaard: std.zithoogte },
    { id: 'zitdiepte', label: 'Zitdiepte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 380, max: 700, stap: 10, standaard: std.zitdiepte },
    { id: 'rughoek', label: 'Rughoek', groep: 'Afmetingen', type: 'getal', eenheid: '°', min: 95, max: 120, stap: 1, standaard: std.rughoek, hint: 'hoek tussen zitting en rug; lounge ± 110°' },
    { id: 'rughoogte', label: 'Hoogte rugleuning', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 250, max: 650, stap: 10, standaard: std.rughoogte, hint: 'gemeten langs de rug, vanaf de zitting' },
    { id: 'armleuning', label: 'Armleuningen', groep: 'Afmetingen', type: 'vink', standaard: std.armleuning },
    { id: 'kussens', label: 'Kussens', groep: 'Afmetingen', type: 'keuze', standaard: std.kussens ?? 'geen', opties: [{ waarde: 'geen', label: 'geen (vrije maten)' }, { waarde: 'ikea', label: 'IKEA FRÖSÖN/DUVHOLMEN 62 × 62 (+ rug 62 × 44)' }], hint: 'lengte en zitdiepte worden afgestemd op de kussens' },
    houtsoortParameter(HOUT_BUITEN),
    { id: 'zitplank', label: 'Zit- en rugplanken', groep: 'Materiaal', type: 'keuze', standaard: std.zitplank, opties: ['28x120', '28x145', '34x145', '45x95', '45x120', '45x145'].map((m) => ({ waarde: m, label: m.replace('x', ' × ') + ' mm' })) },
    { id: 'spleet', label: 'Spleet tussen planken', groep: 'Materiaal', type: 'getal', eenheid: 'mm', min: 4, max: 15, stap: 1, standaard: 8 },
    { id: 'frame', label: 'Poten en regels', groep: 'Materiaal', type: 'keuze', standaard: '45x95', opties: ['45x95', '45x120'].map((m) => ({ waarde: m, label: m.replace('x', ' × ') + ' mm' })) },
    { id: 'armplank', label: 'Armleuning', groep: 'Materiaal', type: 'keuze', standaard: std.armplank, zichtbaar: (p) => p.armleuning, opties: ['45x95', '45x145', '28x145', '34x145'].map((m) => ({ waarde: m, label: m.replace('x', ' × ') + ' mm' })) },
    bevMatParameter('rvs_a2'),
    afwerkingParameter('traolja'),
  ];
}

export const bankGroepen = (p) => HOUT_BUITEN[p.materiaal].groepen;

// Standaardkussens (IKEA FRÖSÖN/DUVHOLMEN, buiten): zitkussen 62 × 62 × ± 10, rugkussen 62 × 44 × ± 14 cm
export const KUSSEN = { b: 620, d: 620, h: 100, rugH: 440, rugT: 140, speling: 10 };

export function bouwBank(b, p) {
  if (p.kussens === 'ikea') p = kussenMaten(b, p);
  const { t: tz, w: wz } = parseMaat(p.zitplank);
  const { t: tf, w: wf } = parseMaat(p.frame);
  const L = p.lengte, Hs = p.zithoogte, sp = p.spleet;
  const beta = rad(p.rughoek - 90);                 // helling rug t.o.v. verticaal
  const tb = Math.tan(beta), cb = Math.cos(beta), sb = Math.sin(beta);
  const X = L / 2;                                   // buitenkant poten
  const xPoot = X - tf, xRegel = X - 2 * tf;         // x-lagen: poot | zitregel
  const zRegelTop = Hs - tz, zRegelBot = zRegelTop - wf;
  if (zRegelBot < 150) { b.melding('fout', 'Zithoogte te laag voor deze planken en regels.'); b.afbreken(); return; }

  // ---- zitting (planken over de volle lengte) ----
  const nz = Math.max(2, Math.round((p.zitdiepte + sp) / (wz + sp)));
  const Dz = nz * wz + (nz - 1) * sp;
  const yV = -Dz / 2;                                // voorkant zitting
  const yA = yV + Dz;                                // achterkant zitting
  // rugstijl (schuin, binnenste laag) : voorvlak blijft (met 10 mm speling) achter de zitting
  const voorvlak = (z) => yA + 10 + (z - zRegelTop) * tb;   // y van het voorvlak van de rugstijl op hoogte z
  const wh = wf / cb;                                // horizontale breedte schuine rugstijl
  const nr = Math.max(1, Math.floor((p.rughoogte - 40 + sp) / (wz + sp)));   // aantal rugplanken
  const rugTop = Hs + (40 / cb + nr * (wz + sp) - sp) * cb;   // rugstijl gelijk met de bovenste rugplank
  const zArm = Hs + 220;                             // onderkant armleuning
  const yPootV = yV + 30;                            // voorpoot 30 mm terug
  const yEind = voorvlak(zRegelTop) + wh;            // achterkant achterpoot = einde zitregel
  const yPootA = yEind - wf;                         // achterpoot staat verticaal, achter de zitting
  const zStijl = zRegelBot;                          // rugstijl eindigt gelijk met de onderkant van de zitregel (geen stomp)
  const xStijl = X - 3 * tf;                         // binnenkant zitregel

  for (const s of [1, -1]) {
    b.begin('Zijframe', 'voorpoot, achterpoot, zitregel en rugstijl met slotbouten');
    const xp = s > 0 ? xPoot : -X;                    // poten (buitenlaag)
    const hVoor = p.armleuning ? zArm : zRegelTop;
    b.blok({ naam: p.armleuning ? 'Voorpoot (met armsteun)' : 'Voorpoot', doorsnede: p.frame, min: [xp, yPootV, 0], max: [xp + tf, yPootV + wf, hVoor] });
    b.blok({ naam: p.armleuning ? 'Achterpoot (met armsteun)' : 'Achterpoot', doorsnede: p.frame, min: [xp, yPootA, 0], max: [xp + tf, yEind, p.armleuning ? zArm : Hs] });
    // zitregel aan de binnenkant van de poten
    const xr = s > 0 ? xRegel : -xRegel - tf;
    b.blok({ naam: 'Zitregel', doorsnede: p.frame, min: [xr, yPootV, zRegelBot], max: [xr + tf, yEind, zRegelTop] });
    // schuine rugstijl aan de binnenkant van de zitregel (parallellogram in het YZ-vlak)
    const xs = s > 0 ? xStijl : -xStijl - tf;
    // onderkant horizontaal, bovenkant haaks (gelijk met de bovenste rugplank)
    const poly = [[xs, voorvlak(zStijl), zStijl], [xs, voorvlak(zStijl) + wh, zStijl], [xs, voorvlak(rugTop) + wf * cb, rugTop - wf * sb], [xs, voorvlak(rugTop), rugTop]];
    b.deel({ naam: 'Rugstijl', doorsnede: p.frame, poly, n: [1, 0, 0], as: norm([0, tb, 1]), lengte: (rugTop - zStijl) / cb, hoekA: +(p.rughoek - 90).toFixed(1), hoekB: 0, opmerking: 'onderkant schuin (horizontaal in het werk), bovenkant haaks' });
    // slotbouten: kop buitenkant poot
    const xKop = s > 0 ? X : -X;
    const zMid = (zRegelTop + zRegelBot) / 2;
    b.bout({ pos: [xKop, yPootV + wf / 2, zMid], dir: [-s, 0, 0], klem: 2 * tf, label: 'voorpoot–zitregel' });
    // één slotbout midden door achterpoot, zitregel en rugstijl; daarbij twee constructieschroeven van binnenuit
    // door de rugstijl in de zitregel (de rugstijl eindigt gelijk met de onderkant van de regel)
    {
      // twee slotbouten naast elkaar (zelfde hoogte), binnen de overlap van stijl en poot
      const lo = Math.max(yPootA, voorvlak(zMid)) + 24, hi = Math.min(yEind - 42, voorvlak(zMid) + wh - 24);   // 42: ≥ 4·d van het eind van de zitregel
      for (const yb of hi - lo >= 30 ? [lo, hi] : [(lo + hi) / 2]) b.bout({ pos: [xKop, yb, zMid], dir: [-s, 0, 0], klem: 3 * tf, label: 'achterpoot–zitregel–rugstijl' });
      const xIn = s > 0 ? xStijl : -xStijl;
      for (const [z, dy] of [[zRegelBot + 22, -1], [zRegelTop - 22, 1]]) b.schroef({ pos: [xIn, voorvlak(z) + wh / 2 + dy * wh * 0.2, z], dir: [s, 0, 0], door: tf, ontvang: tf, inslag: 35, type: 'konstruktionsskruv6', label: 'rugstijl–zitregel (van binnenuit)' });
    }
    b.eind();
  }

  const k = { Dz, Hs, L, X, cb, nr, nz, rugTop, sb, sp, tf, tz, voorvlak, wf, wz, xPoot, xRegel, xStijl, yA, yEind, yPootA, yPootV, yV, zArm, zRegelBot, zRegelTop };
  Object.assign(k, langsregels(b, p, k));
  zitplanken(b, p, k);
  Object.assign(k, rugplanken(b, p, k));
  armleuningen(b, p, k);
  kussens(b, p, k);
  sterkteEnInfo(b, p, k);
}

/** Lengte en zitdiepte afstemmen op een rij standaardkussens (met een gele melding als dat iets verandert). */
function kussenMaten(b, p) {
  const { t: tf } = parseMaat(p.frame), arm = p.armleuning ? 2 * tf : 0;
  const n = Math.max(1, Math.round((p.lengte - arm - KUSSEN.speling) / KUSSEN.b));
  const L = n * KUSSEN.b + KUSSEN.speling + arm;
  const { w: wz } = parseMaat(p.zitplank), sp = p.spleet;
  // zitting minstens zo diep als het kussen (planken: hele aantallen, zie bouwBank)
  let nz = Math.max(2, Math.round((p.zitdiepte + sp) / (wz + sp)));
  while (nz * wz + (nz - 1) * sp < KUSSEN.d + 5) nz++;
  const Dz = nz * wz + (nz - 1) * sp;
  const uit = { ...p, lengte: L, zitdiepte: Dz };
  if (Math.abs(L - p.lengte) > 1 || Math.abs(Dz - p.zitdiepte) > (wz + sp) / 2) b.aangepast(`Afgestemd op ${n} kussen${n > 1 ? 's' : ''} van 62 × 62 cm: lengte ${L} mm, zitdiepte ${Math.round(Dz)} mm.`);
  return uit;
}

/** Langsregels: voor en achter, lage regel tussen de voorpoten, middenregel bij lange banken. */
function langsregels(b, p, k) {
  const { L, X, tf, voorvlak, wf, xPoot, xRegel, yPootV, zRegelBot, zRegelTop } = k;
  const xi = xRegel;                                   // binnenkant zitregels
  const yLV = yPootV + wf;                             // voorste langsregel direct achter de voorpoot
  const yLA = voorvlak(zRegelBot) - tf - 2;            // achterste langsregel vlak voor de achterpoot
  b.blok({ naam: 'Langsregel voor', doorsnede: p.frame, min: [-xi, yLV, zRegelBot], max: [xi, yLV + tf, zRegelTop] });
  b.blok({ naam: 'Langsregel achter', doorsnede: p.frame, min: [-xi, yLA, zRegelBot], max: [xi, yLA + tf, zRegelTop] });
  for (const s of [1, -1]) for (const y of [yLV + tf / 2, yLA + tf / 2]) for (const dz of [-0.22, 0.22])
    b.schroef({ pos: [s * (xi + tf), y, (zRegelTop + zRegelBot) / 2 + dz * wf], dir: [-s, 0, 0], door: tf, ontvang: 80, type: 'konstruktionsskruv6', label: 'zitregel–langsregel' });
  // lage regel tussen de voorpoten
  const zLaag = Math.min(120, zRegelBot - wf - 40);
  if (zLaag >= 40) {
  b.blok({ naam: 'Onderregel', doorsnede: p.frame, min: [-xPoot, yPootV + (wf - tf) / 2, zLaag], max: [xPoot, yPootV + (wf + tf) / 2, zLaag + wf] });
  for (const s of [1, -1]) for (const dz of [-0.22, 0.22])
    b.schroef({ pos: [s * X, yPootV + wf / 2, zLaag + wf / 2 + dz * wf], dir: [-s, 0, 0], door: tf, ontvang: 80, type: 'konstruktionsskruv6', label: 'voorpoot–onderregel' });
  }
  // middenregel onder de zitting bij lange banken
  const midden = L > 1400;
  if (midden) {
    b.blok({ naam: 'Middenregel zitting', doorsnede: p.frame, min: [-tf / 2, yLV + tf, zRegelBot], max: [tf / 2, yLA, zRegelTop] });
    for (const [y, d] of [[yLV, 1], [yLA + tf, -1]]) for (const dz of [-0.22, 0.22])
      b.schroef({ pos: [0, y, (zRegelTop + zRegelBot) / 2 + dz * wf], dir: [0, d, 0], door: tf, ontvang: yLA - yLV - tf, inslag: Math.min(80, yLA - yLV - tf - 8), type: 'konstruktionsskruv6', label: 'langsregel–middenregel' });
  }
  return { midden, yLA, yLV };
}

/** Zitplanken op hoekbalkjes tegen de zitregels. */
function zitplanken(b, p, k) {
  const { Hs, X, midden, nz, sp, tf, tz, wz, xRegel, yLA, yLV, yPootV, yV, zRegelTop } = k;
  const Xz = p.armleuning ? X - tf : X;
  const AY = assen(b, { u: [0, 1, 0], v: [1, 0, 0] });   // u = y, v = x
  const balkjes = [];
  for (const s of [1, -1]) for (const [u0, u1] of [[yPootV, yLV], [yLV + tf, yLA]]) if (u1 - u0 >= 60)
    balkjes.push({ u0, u1, hb: hoekbalkje(AY, { naam: 'Hoekbalkje zitregel', u0, u1, v: s * xRegel, kant: -s, z: zRegelTop, ontvang: tf, label: 'hoekbalkje–zitregel (+ lijm)' }) });
  if (midden) balkjes.push({ u0: yLV + tf, u1: yLA, hb: hoekbalkje(AY, { naam: 'Hoekbalkje middenregel', u0: yLV + tf, u1: yLA, v: tf / 2, kant: 1, z: zRegelTop, ontvang: tf, label: 'hoekbalkje–middenregel (+ lijm)' }) });
  // achter de achterste langsregel (tussen de rugstijlen): voor de planken die daar liggen
  const xA = xRegel - tf - 2, bA = hoekbalkje(assen(b), { naam: 'Hoekbalkje langsregel', u0: -xA, u1: xA, v: yLA + tf, kant: 1, z: zRegelTop, ontvang: tf, label: 'hoekbalkje–langsregel (+ lijm)' });
  for (let i = 0; i < nz; i++) {
    const y0 = yV + i * (wz + sp);
    b.blok({ naam: 'Zitplank', zicht: 'boven', doorsnede: p.zitplank, min: [-Xz, y0, zRegelTop], max: [Xz, y0 + wz, Hs] });
    // per balkje onder de plank 2 schroeven (1 bij een smalle overlap)
    for (const { u0, u1, hb } of balkjes) {
      const a = Math.max(y0 + 8, u0 + 10), c = Math.min(y0 + wz - 8, u1 - 10);
      if (c < a) continue;
      for (const y of c - a >= 20 ? [a, c] : [(a + c) / 2]) hb.onder(y, { ontvang: tz, label: 'zitplank–hoekbalkje (van onderaf)' });
    }
    // over het balkje achter de langsregel: 2 schroeven bij de uiteinden (en één in het midden bij een lange bank)
    const yb = yLA + tf + bA.b / 2;
    if (yb > y0 + 8 && yb < y0 + wz - 8) for (const x of midden ? [-xA + 30, 0 + 40, xA - 30] : [-xA + 30, xA - 30]) bA.onder(x, { ontvang: tz, label: 'zitplank–hoekbalkje (van onderaf)' });
  }
}

/** Rugplanken in het schuine vlak, van achteren door het hoekbalkje langs de rugstijl. */
function rugplanken(b, p, k) {
  const { Hs, X, cb, nr, rugTop, sb, sp, tf, tz, voorvlak, wz, xStijl } = k;
  const d = [0, sb, cb];                                // omhoog langs de rug
  const nVoor = [0, -cb, sb];                           // normaal naar voren
  const sStart = 40 / cb;                         // 40 mm boven de zitting beginnen
  const z0 = Hs;
  // hoekbalkje langs de binnenkant van elke rugstijl, voorkant gelijk met de rugstijl (in het vlak achter de planken)
  const AR = assen(b, { o: [0, voorvlak(z0), z0], u: d, v: [1, 0, 0], w: nVoor });   // u langs de rug, w naar voren
  const sEind = sStart + nr * (wz + sp) - sp;
  const rugBalkjes = [1, -1].map((s) => hoekbalkje(AR, { naam: 'Hoekbalkje rugstijl', u0: sStart, u1: sEind, v: s * xStijl, kant: -s, z: 0, ontvang: tf, label: 'hoekbalkje–rugstijl (+ lijm)' }));
  for (let i = 0; i < nr; i++) {
    const sa = sStart + i * (wz + sp), sbE = sa + wz;
    const P = (s2, x) => [x, voorvlak(z0) + s2 * d[1], z0 + s2 * d[2]];
    const Xr = p.armleuning ? X - tf : X;              // met armleuningen: tussen de achterpoten
    const poly = [P(sa, -Xr), P(sa, Xr), P(sbE, Xr), P(sbE, -Xr)].map((q) => [q[0], q[1] - tz * nVoor[1] * 0, q[2]]);
    // plank ligt vóór het vlak: verschuif de onderkant van het profiel naar voren met de dikte
    const polyV = poly.map((q) => [q[0], q[1] + nVoor[1] * tz, q[2] + nVoor[2] * tz]);
    b.deel({ naam: 'Rugplank', zicht: 'voor', doorsnede: p.zitplank, poly: polyV, n: [0, -nVoor[1], -nVoor[2]], as: [1, 0, 0], lengte: 2 * Xr });
    // van achteren door het hoekbalkje langs de binnenkant van de rugstijl (geen schroefkop aan de voorkant)
    for (const hb of rugBalkjes) for (const f of wz >= 95 ? [-0.22, 0.22] : [0]) hb.onder((sa + sbE) / 2 + f * wz, { ontvang: tz, label: 'rugplank–hoekbalkje (van achteren)' });
  }
  const rugBoven = z0 + (sStart + nr * (wz + sp) - sp) * cb;
  if (rugBoven > rugTop + 1) b.melding('fout', 'Rugplanken steken boven de rugstijlen uit.');
  return { d, nVoor, z0 };
}

/** Armleuningen. */
function armleuningen(b, p, k) {
  const { Hs, X, tf, wf, yEind, yPootA, yPootV, zArm } = k;
  if (p.armleuning) {
    const { t: ta, w: wa } = parseMaat(p.armplank);
    const yA0 = yPootV - 40, yA1 = yEind + 30;
    for (const s of [1, -1]) {
      // binnenkant armleuning gelijk met de binnenkant van de poten; steekt naar buiten uit
      const x0 = s > 0 ? X - tf : -X + tf - wa;
      b.blok({ naam: 'Armleuning', zicht: 'boven', doorsnede: p.armplank, afschuin: { richting: [0, -1, 0], maat: 20 }, min: [x0, yA0, zArm], max: [x0 + wa, yA1, zArm + ta] });
      // onder de overstekende armleuning, tegen de buitenkant van de poot: bij een brede arm een korbeel 45 × 45
      // (45° tegen poot en arm, dóór de korbeel geschroefd – Adirondack-detail), bij een smalle arm een armsteun met schuine onderkant
      const ov = wa - tf;
      for (const y0 of [yPootV, yPootA]) {
        if (ov >= 80) {
          const r = ov - 10, yk = y0 + (wf - 45) / 2;
          korbeel(b, { naam: 'Armsteun', maat: '45x45', hoek: [s > 0 ? X : -X, yk, zArm], paal: [0, 0, -1], balk: [s, 0, 0], r, n: [0, 1, 0], opmerking: 'beide uiteinden 45°, schuine kant afronden',
            bevestiging: { a: 32, k: 24, paal: { ontvang: tf, inslag: 35, type: 'trallskruv', label: 'armsteun–poot (door de armsteun)' }, balk: { ontvang: ta, inslag: ta - 8, type: 'trallskruv', label: 'armsteun–armleuning (van onderaf)' } } });
          continue;
        }
        // smalle arm: armsteun uit 45 × 70 met een schuine onderkant (45°), geen recht blokje
        const xP = s > 0 ? X : -X, yk = y0 + (wf - 45) / 2, Q = (dx, z) => [xP + s * dx, yk, z];
        const pts = [Q(0, zArm), Q(45, zArm), Q(45, zArm - 25), Q(0, zArm - 70)];
        b.deel({ naam: 'Armsteun', doorsnede: '45x70', poly: s > 0 ? pts : [...pts].reverse(), n: [0, 1, 0], as: [0, 0, 1], lengte: 70, hoekB: 45, opmerking: 'onderkant 45° schuin (van 70 naar 25 mm), randen afronden' });
        for (const dy of [12, 33]) {
          b.schroef({ pos: [xP + s * 45, yk + dy, zArm - 13], dir: [-s, 0, 0], door: 45, ontvang: tf, inslag: 35, type: 'trallskruv', label: 'armsteun–poot' });
          b.schroef({ pos: [xP + s * 14, yk + dy, zArm - 56], dir: [0, 0, 1], door: 56, ontvang: ta, inslag: ta - 8, type: 'trallskruv', label: 'armsteun–armleuning (van onderaf)' });
        }
      }
    }
    b.infoRegel('Armleuning', `${zArm + ta - Hs} mm boven de zitting`);
  }
}

/** Kussens (alleen in 3D en in de inkooplijst). */
function kussens(b, p, k) {
  const { Hs, X, cb, d, nVoor, tf, tz, voorvlak, yA, yV, z0 } = k;
  if (p.kussens === 'ikea') {
    const Xk = p.armleuning ? X - tf : X, nK = Math.round((2 * Xk - KUSSEN.speling) / KUSSEN.b);
    const zz = Hs, yKA = Math.min(yA, yV + KUSSEN.d);
    for (let i = 0; i < nK; i++) {
      const x0 = -Xk + KUSSEN.speling / 2 + i * KUSSEN.b + 3, x1 = x0 + KUSSEN.b - 6;
      b.bekleding({ naam: 'Zitkussen', poly: [[x0, yV, zz], [x1, yV, zz], [x1, yKA, zz], [x0, yKA, zz]], n: [0, 0, 1], as: [1, 0, 0], t: KUSSEN.h, kleur: '#c9c1ad', kg: 1.5 });
      // rugkussen tegen de rugplanken, boven het zitkussen
      const sa = (KUSSEN.h + 20) / cb, se = sa + KUSSEN.rugH;
      const Q = schuinVlak([0, voorvlak(z0), z0], d, nVoor), R = (s2, x) => Q(s2, x, tz);
      b.bekleding({ naam: 'Rugkussen', poly: [R(sa, x0), R(sa, x1), R(se, x1), R(se, x0)], n: nVoor, as: [1, 0, 0], t: KUSSEN.rugT, kleur: '#bfb7a2', kg: 1.0 });
    }
    b.artikel('ikea_zitkussen', nK, 'FRÖSÖN-hoes + DUVHOLMEN-binnenkussen');
    b.artikel('ikea_rugkussen', nK, 'FRÖSÖN-hoes + DUVHOLMEN-binnenkussen');
    b.infoRegel('Kussens', `${nK}× zitkussen 62 × 62 + ${nK}× rugkussen 62 × 44 (IKEA FRÖSÖN/DUVHOLMEN)`);
  }
}

/** Sterkte, stabiliteit, maten, info en bouwstappen. */
function sterkteEnInfo(b, p, k) {
  const { Dz, Hs, L, X, cb, midden, nr, nz, rugTop, sp, tf, tz, voorvlak, wf, wz, xRegel, xStijl, yA, yEind, yPootV, yV } = k;
  const veld = midden ? xRegel + tf / 2 : 2 * (xRegel + tf / 2);
  b.buiging({ naam: 'Zitplanken (1 persoon midden)', L: veld, t: tz, w: wz, n: 2, P: 1000 });
  if (!p.armleuning) b.buiging({ naam: 'Zitplank uiteinde (persoon op rand)', L: X - xRegel - tf / 2, t: tz, w: wz, n: 2, P: 1000, soort: 'uitkraging' });
  b.buiging({ naam: 'Rugplank (achterover leunen)', L: 2 * (xStijl + tf / 2), t: tz, w: wz, n: 2, P: 400 });
  const yVoet = yEind;                               // achterkant achterpoot op de vloer
  b.kantel({ naam: 'achterover leunen (20 kg horizontaal tegen de rug, met persoon van 80 kg)', P: 200, armLast: rugTop, armGewicht: Math.max(1, yVoet), extraKg: 80, advies: 'Kleinere rughoek, lagere rug of diepere zitting (achterpoten verder naar achter).' });

  // ---- maten ----
  const yMin = Math.min(yV, yPootV, p.armleuning ? yPootV - 40 : yV), yMax = Math.max(voorvlak(rugTop) + wf * cb, yEind + (p.armleuning ? 30 : 0));
  b.maat('voor', [-X, 0, Hs], [X, 0, Hs], 'h', 'onder', 0);
  b.maat('voor', [-X, 0, 0], [-X, 0, Hs], 'v', 'links', 0);
  b.maat('zij', [0, yV, Hs], [0, yA, Hs], 'h', 'boven', 0);
  b.maat('zij', [0, yMin, 0], [0, yMax, 0], 'h', 'onder', 0);
  b.maat('zij', [0, yMax, 0], [0, yMax, rugTop], 'v', 'rechts', 0);
  b.maat('zij', [0, yMax, 0], [0, yMax, Hs], 'v', 'rechts', 1);
  b.tekst('zij', [0, voorvlak(Hs) + 60, Hs + 90], `${p.rughoek}°`);

  b.infoRegel('Buitenmaat (L × D × H)', `${L} × ${Math.round(yMax - yMin)} × ${Math.round(rugTop)} mm`);
  b.infoRegel('Zitplaatsen', `${Math.max(1, Math.floor(L / 550))}`);
  b.infoRegel('Zitting', `${nz} planken, ${Math.round(Dz)} mm diep · rug ${nr} planken`);

  b.stap('Zaag alle delen (zaaglijst). Rugstijlen: onderkant afkorten onder de rughoek (wordt horizontaal), bovenkant haaks – zaag eerst één, gebruik die als mal voor de andere.');
  b.stap('Maak per zijkant een frame: voorpoot en verticale achterpoot op de vloer, zitregel aan de binnenkant, de schuine rugstijl daar weer binnen tegenaan. Controleer zithoogte en rughoek en boor Ø11 voor de slotbouten (achter door poot, regel én rugstijl).');
  b.stap('Zet beide zijframes rechtop en verbind ze met de langsregels voor en achter (2 constructieschroeven per einde) en de onderregel tussen de voorpoten.' + (midden ? ' Plaats de middenregel onder de zitting.' : ''));
  b.stap(`Schroef de zitplanken op de regels (spleet ${sp} mm, begin vooraan met een overstek die gelijk loopt).`);
  b.stap('Schroef de rugplanken op de rugstijlen, van onder naar boven, met afstandhouders voor de spleet.');
  if (p.armleuning) {
    const ovA = parseMaat(p.armplank).w - parseMaat(p.frame).t;
    b.stap(ovA >= 80
      ? 'Zaag per poot een armsteun uit 45 × 45 (beide uiteinden 45°, schuine kant afronden) en schroef hem tegen de buitenkant van de poot. Leg de armleuning erop (binnenkant gelijk met de poten) en schroef hem van onderaf door de armsteunen vast.'
      : 'Zaag per poot een armsteun uit 45 × 70 met een schuine onderkant (45°) en schroef hem tegen de buitenkant van de poot. Leg de armleuning erop (binnenkant gelijk met de poten) en schroef hem van onderaf door de armsteunen vast.');
  }
  b.stap('Rond alle randen af, schuur en werk af. Bouten na een paar weken natrekken.');
}
