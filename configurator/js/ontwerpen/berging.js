// Berghok tegen een muur (väggförråd): ondiep kastje van regelwerk met rabatdelen,
// Z-deuren aan de voorkant en een lessenaarsdak (hoog tegen de muur, laag aan de
// voorkant) van råspont met onderlaag en shingles.
// Assen: x = breedte, y = diepte (voorkant −, muur +), z = hoogte.
import { druiprand, dakbeschot, dakbedekking, windveer } from '../bouwstenen/dak.js';
import { rad, norm } from '../kern/geo.js';
import { assen, schuinVlak } from '../bouwstenen/basis.js';
import { afwerkingParameter, bevMatParameter, sneeuwParameter } from '../bouwstenen/parameters.js';
import { meldVergunning } from '../bouwstenen/permit.js';
import { driftShape, snowShape } from '../kern/loads.js';
import { kaderdeur } from '../bouwstenen/deur.js';
import { glazing } from '../bouwstenen/raam.js';
import { verplaatst } from '../bouwstenen/verplaats.js';

const GROEPEN = ['tryckimpregnerat', 'panel', 'trall', 'snickeri'];   // regelwerk geïmpregneerd, bekleding ytterpanel, vloer trall

export const berghok = { // #26-variant: berging tegen de garage
  id: 'berghok', naam: 'Berghok tegen de muur', sv: 'Väggförråd / redskapsskåp', categorie: 'Opbergen', buiten: true,
  beschrijving: 'Ondiepe berging tegen de zijgevel van garage of huis: regelwerk met verticale rabatdelen, één of twee Z-deuren, legplanken binnen en een lessenaarsdak met shingles dat van de muur af naar voren afloopt.',
  parameters: [
    { id: 'breedte', label: 'Breedte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 800, max: 4000, stap: 10, standaard: 1500 },
    { id: 'diepte', label: 'Diepte (regelwerk)', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 400, max: 900, stap: 10, standaard: 500 },
    { id: 'hoogte', label: 'Hoogte voorkant (bovenkant dakrand)', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 1850, max: 2300, stap: 10, standaard: 2000 },
    { id: 'dakhelling', label: 'Dakhelling', groep: 'Afmetingen', type: 'getal', eenheid: '°', min: 14, max: 30, stap: 1, standaard: 18, hint: 'shingles: minimaal 14°' },
    { id: 'deuren', label: 'Deuren', groep: 'Indeling', type: 'keuze', standaard: '2', opties: [{ waarde: '1', label: '1 deur' }, { waarde: '2', label: '2 deuren (dubbel)' }, { waarde: '3', label: '3 deuren (dubbel + enkel, tussenstijl)' }, { waarde: '4', label: '4 deuren (2 × dubbel, tussenstijl)' }], hint: 'per deur 350–1000 mm breed; anders wordt het dichtstbijzijnde passende aantal gekozen' },
    { id: 'deurKader', label: 'Kader van de deuren', groep: 'Indeling', type: 'keuze', standaard: 'buiten', opties: [{ waarde: 'buiten', label: 'buiten (zichtbaar kader met schoren)' }, { waarde: 'binnen', label: 'binnen (buiten vlakke planken)' }], hint: 'stijlen, regels en schoren aan de buiten- of binnenkant van de deuren' },
    { id: 'legplanken', label: 'Legplanken', groep: 'Indeling', type: 'getal', min: 0, max: 5, stap: 1, standaard: 3 },
    { id: 'raam', label: 'Raam in de zijkant', groep: 'Indeling', type: 'keuze', standaard: 'geen', opties: [{ waarde: 'geen', label: 'geen' }, { waarde: 'rechts', label: 'rechts' }, { waarde: 'links', label: 'links' }, { waarde: 'beide', label: 'beide zijkanten' }], hint: 'vast raam tussen de stijlen, vanaf ± 550 mm diepte' },
    { id: 'achterwand', label: 'Eigen achterwand', groep: 'Indeling', type: 'vink', standaard: true, hint: 'aanbevolen: gevel blijft droog en geventileerd' },
    bevMatParameter('varmforzinkad'),
    sneeuwParameter(),
    afwerkingParameter('linoljefarg'),
  ],
  groepen: () => GROEPEN,
  bouw(p, b) {
    const c = indeling(p, b);
    if (!c) return;
    fundering(c);
    regelwerk(c);
    spantenEnDak(c);
    bekleding(c);
    deuren(c);
    legplanken(c);
    sterkteEnInfo(c);
  },
};

// De bouwdelen delen hun tussenwaarden via één object `c` (zie indeling).

/** Verdeel een breedte over planken van 95 met spleet g. */
const plankjes = (x0, x1, g = 3) => {
  const n = Math.ceil((x1 - x0 + g) / (95 + g) - 1e-6), w = (x1 - x0 - (n - 1) * g) / n;
  return Array.from({ length: n }, (_, i) => [x0 + i * (w + g), x0 + i * (w + g) + w]);
};

/** Maten, dakgeometrie, aantal deuren en openingen, deurbalk op sneeuwlast; null (met fout) als het niet kan. */
function indeling(p, b) {
  const B = p.breedte, D = p.diepte, X = B / 2, yv = -D / 2, ya = D / 2;
  const a = rad(p.dakhelling), ta = Math.tan(a), ca = Math.cos(a), sa = Math.sin(a);
  const st = '45x70', syll = '45x95', bal = '45x95', bekl = '22x95', vloer = '28x120', rasp = '20x95';
  const ov = 150;                                     // dakoverstek voor (boven de deuren)
  const zS = 95, zV = zS + 28;                        // bovenkant fundering / vloer
  const tDak = 20 + 5;                                // råspont + onderlaag/shingles
  // onderkant spant gaat door de voorste bovenhoek van de deurbalk (y = yv, z = zF)
  const zF = Math.round(p.hoogte - (-ov * ta + (95 + tDak) / ca));
  const zU = (y) => zF + (y - yv) * ta;              // onderkant spanten
  const zT = (y) => zU(y) + 95 / ca;                  // bovenkant spanten
  const yAch = ya + (p.achterwand ? 22 : 0);          // achterkant (tegen de muur)
  const zB = zU(ya - 45);                             // bovenkant achterste regel
  // openingen: per opening 1 of 2 deuren, tussenstijlen ertussen
  // aantal deuren: per deur 350–850 mm; past de keuze niet, kies het dichtstbijzijnde aantal dat wel past
  let nDeur = +p.deuren;
  // deurbreedte na aftrek van de aanslagstijlen (2 × 98 aan de buitenkant, 145 per tussenstijl) en kieren
  const deurB = (n) => (B - 196 - (Math.ceil(n / 2) - 1) * 145 - 6 * n) / n;
  // kader binnen: het kader moet ook vrij blijven van de deuraanslagen, dus iets bredere deuren nodig
  const bMin = p.deurKader === 'binnen' ? 420 : 350;
  const past = (n) => deurB(n) >= bMin && deurB(n) <= 1000;
  if (!past(nDeur)) {
    const kandidaten = [1, 2, 3, 4].filter(past);
    const nieuw = kandidaten.length ? kandidaten.reduce((a2, c2) => (Math.abs(c2 - nDeur) < Math.abs(a2 - nDeur) ? c2 : a2)) : (B / 4 > 1000 ? 4 : 1);
    b.aangepast(`${nDeur} ${nDeur === 1 ? 'deur wordt' : 'deuren worden'} ${Math.round(deurB(nDeur))} mm breed (${bMin}–1000 mm is goed): ${nieuw} ${nieuw === 1 ? 'deur' : 'deuren'} gebruikt.`);
    nDeur = nieuw;
  }
  const m = Math.ceil(nDeur / 2);
  // tussenstijlen: openingen naar verhouding van het aantal deuren (dubbel = 2, enkel = 1) → alle deuren even breed
  const perOpening = Array.from({ length: m }, (_, k) => (nDeur % 2 === 1 && k === m - 1 ? 1 : 2));
  const xc = Array.from({ length: m - 1 }, (_, j) => -X + (B * perOpening.slice(0, j + 1).reduce((a2, c2) => a2 + c2, 0)) / nDeur);
  const opening = (k) => [k === 0 ? -X + 45 : xc[k - 1] + 22.5, k === m - 1 ? X - 45 : xc[k] - 22.5];
  const oMax = Math.max(...Array.from({ length: m }, (_, k) => opening(k)[1] - opening(k)[0]));
  // sneeuw op het dak: tegen een hoger gebouw waait sneeuw op (vormfactor tot 4, EN 1991-1-3 5.3.6; aanname: huis 10 m
  // diep, 3 m hoger); plus eigen gewicht dak 0,3 kN/m² (γ 1,2/1,5)
  const muSneeuw = Math.max(snowShape(p.dakhelling), driftShape({ b2: (yAch - yv + ov) / 1000, h: 3, sk: +p.sneeuw })), qDak = (muSneeuw * +p.sneeuw + 0.24) * 1e-3;
  // deurbalk: kleinste hoogte die de sneeuwlast op de halve dakdiepte draagt
  const qS = qDak * ((ya + (p.achterwand ? 22 : 0) - (yv - ov)) / 2) * 1.5;
  const sig = (h) => 1.5 * (0.625 * qS * (oMax + 45) * (oMax + 45) / 4) / (45 * h * h / 6);
  const hDb = [145, 170, 195, 220].find((h) => sig(h) <= 11.5) ?? 220;
  const lat = `45x${hDb}`;
  const zDb = zF - hDb;                               // onderkant deurbalk
  if (zDb - zV < 1400) { b.melding('fout', `Deuropening te laag (${Math.round(zDb - zV)} mm): verhoog de voorkant.`); b.afbreken(); return null; }
  if (D < 400) { b.melding('fout', 'Te ondiep.'); b.afbreken(); return null; }
  // x-posities van spanten, vloerbalken en achterstijlen: max. 600 h.o.h.
  const nV = Math.max(1, Math.ceil((B - 45) / 600));
  const xs = Array.from({ length: nV + 1 }, (_, i) => -X + (i * (B - 45)) / nV);   // linkerkant van elke regel
  return {
    p, b, B, D, X, yv, ya, ta, ca, sa, st, syll, bal, bekl, vloer, rasp, ov, zS, zV, tDak, zF, zU, zT, yAch, zB,
    qDak, muSneeuw, nDeur, m, xc, opening, oMax, hDb, lat, zDb, nV, xs,
  };
}

/** Fundering (voor- en achterbalk), vloerbalken en vloerplanken. */
function fundering(c) {
  const { b, D, X, yv, ya, syll, vloer, zS, zV, xs } = c;
  for (const [naam, y0] of [['Fundering voor', yv], ['Fundering achter', ya - 45]]) {
    b.blok({ naam, doorsnede: syll, min: [-X, y0, 0], max: [X, y0 + 45, zS] });
  }
  for (const x0 of xs) {
    b.blok({ naam: 'Vloerbalk', doorsnede: syll, min: [x0, yv + 45, 0], max: [x0 + 45, ya - 45, zS] });
    for (const [y, d] of [[yv, 1], [ya, -1]]) b.schroef({ paar: true, pos: [x0 + 22.5, y, zS / 2], dir: [0, d, 0], door: 45, ontvang: D - 90, inslag: 80, type: 'konstruktionsskruv6', label: 'fundering–vloerbalk' });
  }
  {
    const g = 5, n = Math.ceil((D + g) / (120 + g) - 1e-6), bw = (D - (n - 1) * g) / n;
    for (let i = 0; i < n; i++) {
      const y0 = yv + i * (bw + g);
      b.blok({ naam: 'Vloerplank', zicht: 'boven', doorsnede: vloer, rip: bw < 119.99 ? bw : undefined, ripSneden: 1, min: [-X, y0, zS], max: [X, y0 + bw, zV] });
      for (const x0 of xs) for (const yy of bw >= 60 ? [y0 + bw * 0.27, y0 + bw * 0.73] : [y0 + bw / 2]) b.schroef({ vanAchter: true, pos: [x0 + 22.5, yy, zV], dir: [0, 0, -1], door: 28, ontvang: 95, type: 'trallskruv', label: 'vloerplank–balk' });
    }
  }
  b.melding('info', 'Fundering: zet de vloerbalken op betontegels of plintstenen (vorstvrij genoeg voor een licht berghok), waterpas, met grind eronder. Houd 20 mm tussen achterwand en gevel voor ventilatie.');
}

/** Regelwerk: voorstijlen met zijregel, tussenstijlen, achterstijlen, deurbalk en achterregel. */
function regelwerk(c) {
  const { b, D, X, yv, ya, st, bal, zV, zF, zB, xc, hDb, lat, zDb, xs } = c;
  // stijl op de vloer: 2 schuine constructieschroeven (20°) vanaf de buitenkant door vloer en fundering
  // (de bekleding dekt de koppen af) – geen hoekijzers (hoekijzer-les 2)
  const schuin = (xm, yFace, naarBinnen) => { for (const dx of [-11, 11]) b.schroef({ pos: [xm + dx, yFace, zV + 35], dir: [0, naarBinnen * 0.342, -0.94], door: 37, ontvang: 120, inslag: 63, type: 'konstruktionsskruv5', label: 'stijl–vloer–fundering (schuin)' }); };
  for (const s of [1, -1]) {
    const x0 = s > 0 ? X - 45 : -X;
    b.blok({ naam: 'Stijl voor', doorsnede: st, min: [x0, yv, zV], max: [x0 + 45, yv + 70, zDb] });
    schuin(x0 + 22.5, yv, 1);
    // zijregel halverwege (spijkerregel voor de bekleding)
    const zm = Math.round((zV + zDb) / 2);
    b.blok({ naam: 'Zijregel', doorsnede: st, min: [x0, yv + 70, zm], max: [x0 + 45, ya - 70, zm + 70] });
    for (const [y, d] of [[yv, 1], [ya, -1]]) for (const dz of [-15, 15]) b.schroef({ pos: [x0 + 22.5, y, zm + 35 + dz], dir: [0, d, 0], door: 70, ontvang: D - 140, inslag: 80, type: 'konstruktionsskruv6', label: 'stijl–zijregel' });
  }
  for (const x of xc) {
    b.blok({ naam: 'Tussenstijl voor', doorsnede: st, min: [x - 22.5, yv, zV], max: [x + 22.5, yv + 70, zDb] });
    schuin(x, yv, 1);
    b.schroef({ pos: [x, yv + 22.5, zF], dir: [0, 0, -1], door: hDb, ontvang: 400, inslag: 80, type: 'konstruktionsskruv6', label: 'deurbalk–tussenstijl' });
  }
  for (const x0 of xs) {
    b.blok({ naam: 'Stijl achter', doorsnede: st, min: [x0, ya - 70, zV], max: [x0 + 45, ya, zB - 95] });
    schuin(x0 + 22.5, ya, -1);
  }
  // deurbalk (voor, op zijn kant) en achterregel
  b.blok({ naam: 'Deurbalk', doorsnede: lat, min: [-X, yv, zDb], max: [X, yv + 45, zF], opmerking: 'bovenkant afschuinen onder de dakhelling' });
  for (const s of [1, -1]) b.schroef({ pos: [s * (X - 22.5), yv + 22.5, zF], dir: [0, 0, -1], door: hDb, ontvang: 400, inslag: 80, type: 'konstruktionsskruv6', label: 'deurbalk–stijl' });
  b.blok({ naam: 'Achterregel', doorsnede: bal, min: [-X, ya - 45, zB - 95], max: [X, ya, zB], opmerking: 'bovenkant afschuinen onder de dakhelling' });
  for (const x0 of xs) b.schroef({ pos: [x0 + 22.5, ya - 22.5, zB], dir: [0, 0, -1], door: 95, ontvang: 400, inslag: 80, type: 'konstruktionsskruv6', label: 'achterregel–stijl' });
}

/** Spanten met stormankers, dakbeschot (råspont), onderlaag + shingles, druiprand en boeiboord. */
function spantenEnDak(c) {
  const { p, b, X, yv, ya, ta, ca, sa, bal, bekl, rasp, ov, zF, zU, zT, yAch, zB, xs } = c;
  const yf = yv - ov;                                 // voorkant spanten (loodrecht afgezaagd)
  for (const x0 of xs) {
    const poly = [[x0, yf, zU(yf)], [x0, yAch, zU(yAch)], [x0, yAch, zT(yAch)], [x0, yf, zT(yf)]];
    b.deel({ naam: 'Spant', doorsnede: bal, poly, n: [1, 0, 0], as: norm([0, 1, ta]), lengte: (yAch - yf) / ca + 95 * ta, hoekA: p.dakhelling, hoekB: p.dakhelling, opmerking: 'uiteinden loodrecht (verticaal in het werk)' });
    // hoekijzer aan de kant van het hok (het laatste spant aan zijn linkerkant: niet buiten de zijwand)
    const laatste = x0 === Math.max(...xs);
    for (const [y, z] of [[yv + 22.5, zF], [ya - 22.5, zB]]) b.hoekijzer({ c: [laatste ? x0 : x0 + 45, y, z], nA: [0, 0, 1], nB: [laatste ? -1 : 1, 0, 0], toelichting: 'stormanker (takstolsankare): spanten op deurbalk en achterregel' });
  }
  // ================= dakbeschot (råspont), shingles, boeiboord, windveren =================
  const dS = [0, ca, sa], nD = [0, -sa, ca];            // langs het dak omhoog / normaal naar boven
  const P0 = [0, yf, zT(yf)];
  const Ls = (yAch - yf) / ca;
  const xD = X + 22 + 30;                               // over bekleding/windveer + 30 mm
  const nR = Math.ceil(Ls / 95 - 1e-6), bR = Ls / nR;
  const Q = schuinVlak(P0, dS, nD);
  const rijen = Array.from({ length: nR }, (_, i) => ({ a0: i * bR, a1: i * bR + bR, rip: bR < 94.99 ? bR : undefined }));
  dakbeschot(b, Q, { rijen, x0: -xD, x1: xD, n: nD, deel: { naam: 'Dakbeschot (råspont)', doorsnede: rasp },
    bevestig: (sm) => { for (const x0 of xs) b.schroef({ paar: true, pos: Q(sm, x0 + 22.5, 20), dir: [0, sa, -ca], door: 20, ontvang: 95, inslag: 30, type: 'traskruv', label: 'råspont–spant' }); } });
  // onderlaag + shingles (± 11 kg/m²) met 10 mm overstek voor/opzij
  const dakM2 = dakbedekking(b, Q, { soort: 'shingles', s0: -10 / ca, s1: Ls, x0: -xD - 10, x1: xD + 10, h: 20, n: nD, m2: ((2 * xD + 20) * (Ls + 10)) / 1e6, artikelen: true });
  // druiprand over de voorkant (lage kant, boven de boeiboord) en langs de zijkanten (over de windveer)
  druiprand(b, Q, { s0: 0, s1: Ls, x0: -xD - 10, x1: xD + 10, hTop: 25, flap: 50, randen: ['begin', 'links', 'rechts'], dir: dS });
  // boeiboord voor op de spantkoppen
  b.blok({ naam: 'Boeiboord', doorsnede: bekl, min: [-xD + 30, yf - 22, zT(yf) - 95], max: [xD - 30, yf, zT(yf)] });
  for (const x0 of xs) b.schroef({ paar: true, pos: [x0 + 22.5, yf - 22, zT(yf) - 47.5], dir: [0, 1, 0], door: 22, ontvang: 300, inslag: 40, type: 'traskruv', label: 'boeiboord–spant' });
  Object.assign(c, { yf, xD, dakM2 });
}

/**
 * Vast raam in een zijwand: raamregel boven in het regelwerk, karm 45 × 70 (70 = regelwerk + bekleding) op de
 * zijregel, glas 4 mm tussen glaslatten 12 × 44, waterslag onder; bekleding boven het raam begint op de karm.
 */
function zijRaam(c, s, { y0, y1, z0, z1 }) {
  const { b, D, X, yv, ya, st } = c;
  b.begin('Raam zijkant', 'karm 45 × 70 met glas tussen glaslatten; raamregel in het regelwerk erboven');
  const x0 = s > 0 ? X - 45 : -X, xk0 = s > 0 ? X - 45 : -X - 25, xk1 = xk0 + 70;   // regelwerk | karm (tot buitenkant bekleding)
  b.blok({ naam: 'Raamregel', doorsnede: st, min: [x0, yv + 70, z1 + 70], max: [x0 + 45, ya - 70, z1 + 140] });
  for (const [y, d] of [[yv, 1], [ya, -1]]) for (const dz of [-15, 15]) b.schroef({ pos: [x0 + 22.5, y, z1 + 105 + dz], dir: [0, d, 0], door: 70, ontvang: D - 140, inslag: 80, type: 'konstruktionsskruv6', label: 'stijl–raamregel' });
  // karm: stijlen over de volle hoogte, dorpels ertussen; karm zit tussen zijregel en raamregel
  const kz0 = z0, kz1 = z1 + 70;
  for (const [a, c2] of [[y0, y0 + 45], [y1 - 45, y1]]) b.blok({ naam: 'Raamkarm stijl', doorsnede: '45x70', groepen: ['snickeri'], min: [xk0, a, kz0], max: [xk1, c2, kz1] });
  for (const [naam, za] of [['Raamkarm onder', kz0], ['Raamkarm boven', kz1 - 45]]) {
    b.blok({ naam, doorsnede: '45x70', groepen: ['snickeri'], min: [xk0, y0 + 45, za], max: [xk1, y1 - 45, za + 45], opmerking: naam.endsWith('onder') ? 'bovenkant 5° afschot naar buiten' : '' });
    for (const [y, d] of [[y0, 1], [y1, -1]]) b.schroef({ pos: [xk0 + 35, y, za + 22.5], dir: [0, d, 0], door: 45, ontvang: 45, inslag: 35, type: 'konstruktionsskruv5', label: 'karmstijl–dorpel (+ lijm)' });
    b.lijmen(2);
    b.gat({ pos: [(xk0 + xk1) / 2 - s * 12, (y0 + y1) / 2, naam.endsWith('onder') ? za + 45 : za], dir: [0, 0, naam.endsWith('onder') ? -1 : 1], d: 5, L: 45 + 50, label: 'karmskruv 5 × 100 (in zijregel / raamregel)' });
  }
  b.artikel('karmskruv', 2, 'raam in de zijwand');
  // glas + glaslatten aan beide kanten (bouwsteen glazing uit raam.js: buiten een vaste sponning, binnen
  // uitneembaar); glazing tekent in het xz-vlak met de buitenkant aan −y, verplaatst draait dat naar de zijwand
  const gy0 = y0 + 45, gy1 = y1 - 45, gz0 = kz0 + 45, gz1 = kz1 - 45;
  const Bz = verplaatst(b, { rot: s > 0 ? 90 : 270 });
  glazing(Bz, { gx0: s > 0 ? gy0 : -gy1, gx1: s > 0 ? gy1 : -gy0, gz0, gz1, y0: s > 0 ? -xk1 : xk0, diep: 70, glas: 'enkel' });
  b.artikel('enkelglas', Math.ceil(((gy1 - gy0) * (gz1 - gz0)) / 1e5) / 10, 'raam berghok (gehard glas of polycarbonaat)');
  const xw = s > 0 ? X + 25 : -X - 25;
  b.bekleding({ naam: 'Waterslag', poly: [[xw, y0 - 20, kz0 + 5], [xw, y1 + 20, kz0 + 5], [xw + s * 40, y1 + 20, kz0 - 10], [xw + s * 40, y0 - 20, kz0 - 10]], n: [0, 0, 1], as: [0, 1, 0], t: 1, kleur: '#4d4d4d', kg: 0.5 });
  b.artikel('fonsterbleck', Math.ceil((y1 - y0 + 40) / 100) / 10, 'waterslag onder het raam');
  b.eind();
}

/** Bekleding (rabatdelen verticaal): zijkanten (met raam en windveer), achterwand en voorkant boven de deuren. */
function bekleding(c) {
  const { p, b, X, yv, ya, ta, ca, bekl, zS, zV, zF, zU, zT, yAch, zB, zDb, xs, yf } = c;
  // zijkanten: bovenkant volgt de dakhelling (tot onderkant windveer)
  for (const s of [1, -1]) {
    const xb = s > 0 ? X : -X - 22;
    const pl = plankjes(yv - 22, yAch);
    // vast raam: opening over hele planken tussen voor- en achterstijl, op de zijregel
    const wilRaam = p.raam === 'beide' || (p.raam === 'rechts' && s > 0) || (p.raam === 'links' && s < 0);
    const binnen2 = pl.filter(([y0, y1]) => y0 >= yv + 70 + 5 && y1 <= ya - 70 - 5);
    let raam = null;
    if (wilRaam) {
      const zo0 = Math.round((zV + zDb) / 2) + 70, zo1 = Math.min(zo0 + 600, zDb - 120);
      if (binnen2.length < 3 || zo1 - zo0 < 300) b.aangepast(`Geen raam ${s > 0 ? 'rechts' : 'links'}: de zijkant is te ondiep of te laag (minstens 3 planken tussen de stijlen nodig, diepte ± 550 mm).`);
      else raam = { y0: binnen2[0][0], y1: binnen2[binnen2.length - 1][1], z0: zo0, z1: zo1 };
    }
    if (raam) zijRaam(c, s, raam);
    for (const [y0, y1] of pl) {
      const w = y1 - y0;
      if (raam && y0 >= raam.y0 - 0.1 && y1 <= raam.y1 + 0.1) {
        // plank onderbroken door het raam: stuk onder en stuk boven
        b.blok({ naam: 'Zijbekleding onder raam', doorsnede: bekl, rip: w < 94.99 ? w : undefined, ripSneden: 1, min: [xb, y0, 30], max: [xb + 22, y1, raam.z0] });
        b.deel({ naam: 'Zijbekleding boven raam', doorsnede: bekl, poly: [[xb, y0, raam.z1 + 70], [xb, y1, raam.z1 + 70], [xb, y1, zT(y1) - 95], [xb, y0, zT(y0) - 95]], n: [1, 0, 0], as: [0, 0, 1], lengte: zT(y1) - 95 - raam.z1 - 70, hoekB: p.dakhelling, rip: w < 94.99 ? w : undefined, ripSneden: 1, opmerking: `bovenkant ${p.dakhelling}° schuin` });
        const ym = (y0 + y1) / 2;
        for (const z of [45, raam.z0 - 35, raam.z1 + 105]) b.schroef({ paar: true, pos: [s * (X + 22), ym, z], dir: [-s, 0, 0], door: 22, ontvang: 45, inslag: 25, type: 'traskruv', label: 'bekleding–regelwerk' });
        continue;
      }
      b.deel({ naam: 'Zijbekleding', doorsnede: bekl, poly: [[xb, y0, 30], [xb, y1, 30], [xb, y1, zT(y1) - 95], [xb, y0, zT(y0) - 95]], n: [1, 0, 0], as: [0, 0, 1], lengte: zT(y1) - 95 - 30, hoekB: p.dakhelling, rip: w < 94.99 ? w : undefined, ripSneden: 1, opmerking: `bovenkant ${p.dakhelling}° schuin` });
      const ym = (y0 + y1) / 2;
      const zm = Math.round((zV + zDb) / 2) + 35;
      if (ym > yv + 70 && ym < ya - 70) {
        for (const z of [45, 80, zm]) b.schroef({ paar: true, pos: [s * (X + 22), ym, z], dir: [-s, 0, 0], door: 22, ontvang: 45, inslag: 25, type: 'traskruv', label: 'bekleding–regelwerk' });
      } else if (ym > yv && ym < ya) for (const z of [45, 80, zm, zDb - 40]) b.schroef({ pos: [s * (X + 22), ym, z], dir: [-s, 0, 0], door: 22, ontvang: 45, inslag: 25, type: 'traskruv', label: 'bekleding–stijl' });
    }
    // windveer over de bovenkant van de zijbekleding, onder het dakbeschot
    const xw = s > 0 ? X : -X - 22;                     // in het vlak van de bekleding, direct op het spant
    windveer(b, { x: xw, y0: yf, y1: yAch, zTop: zT, h: 95, doorsnede: bekl, lengte: (yAch - yf) / ca, hoekA: p.dakhelling, hoekB: p.dakhelling, opmerking: 'uiteinden loodrecht' });
    for (const yy of [yv + 60, ya - 60]) b.schroef({ pos: [s * (X + 22), yy, zT(yy) - 40], dir: [-s, 0, 0], door: 22, ontvang: 45, inslag: 30, type: 'traskruv', label: 'windveer–spant' });
  }
  // achterwand
  if (p.achterwand) {
    for (const [x0, x1] of plankjes(-X, X)) {
      b.blok({ naam: 'Achterbekleding', doorsnede: bekl, rip: x1 - x0 < 94.99 ? x1 - x0 : undefined, ripSneden: 1, min: [x0, ya, 30], max: [x1, yAch, zU(ya) - 2] });
    }
    for (const [x0, x1] of plankjes(-X, X)) {
      const stud = xs.find((q) => q + 45 > x0 + 8 && q < x1 - 8);
      const xm = stud === undefined ? (x0 + x1) / 2 : Math.min(x1 - 6, Math.max(x0 + 6, stud + 22.5));
      for (const z of [zS / 2, zB - 50]) if (stud !== undefined || z === zS / 2) b.schroef({ paar: true, pos: [xm, yAch, z], dir: [0, -1, 0], door: 22, ontvang: 45, inslag: 25, type: 'traskruv', label: 'achterbekleding–regelwerk' });
    }
  }
  // voorkant boven de deuren
  const zDeurTop = zDb + 60;                           // deur overlapt de deurbalk 60 mm (aanslag)
  for (const [x0, x1] of plankjes(-X, X)) {
    b.blok({ naam: 'Voorbekleding boven', doorsnede: bekl, rip: x1 - x0 < 94.99 ? x1 - x0 : undefined, ripSneden: 1, min: [x0, yv - 22, zDeurTop + 4], max: [x1, yv, zU(yv - 22) - 2] });
    b.schroef({ paar: true, pos: [(x0 + x1) / 2, yv - 22, (zDeurTop + zF) / 2], dir: [0, 1, 0], door: 22, ontvang: 45, inslag: 25, type: 'traskruv', label: 'voorbekleding–deurbalk' });
  }
  c.zDeurTop = zDeurTop;
}

/** Deuren: aanslagstijlen en deuraanslagen, daarna de kaderdeuren (Z-deuren) met greep, sluiting en grendels. */
function deuren(c) {
  const { p, b, X, yv, bekl, zS, zV, zDb, nDeur, m, xc, opening, zDeurTop } = c;
  const zD0 = zS - 40, gat = 3;
  const bladen = [];                                  // [xa, xb, scharnier links?]
  for (let k = 0; k < m; k++) {
    // naast elke deur een aanslagstijl voor het korte blad van de scharnieren: 98 aan de buitenkanten,
    // 145 breed over een tussenstijl (scharnieren van twee deuren naast elkaar)
    const sa = k === 0 ? -X + 98 + gat : xc[k - 1] + 72.5 + gat, sb = k === m - 1 ? X - 98 - gat : xc[k] - 72.5 - gat;
    const twee = !(nDeur % 2 === 1 && k === m - 1);
    if (twee) { const w = (sb - sa - gat) / 2; bladen.push([sa, sa + w, true, true, k], [sb - w, sb, false, true, k]); }
    else bladen.push([sa, sb, true, false, k]);
  }
  const kBinnen = p.deurKader === 'binnen';
  // aanslagstijlen: staande planken op de voorstijlen/tussenstijlen, in het vlak van de scharnieren (kader buiten:
  // 2 lagen, kader binnen: 1 laag); het korte blad van elk T-scharnier wordt hierop geschroefd. Erachter een
  // deuraanslag (lat in de opening) waar de gesloten deur tegenaan valt.
  const zA0 = zD0, zA1 = zDeurTop, aanslagen = [];
  for (const s2 of [-1, 1]) aanslagen.push({ xa: s2 < 0 ? -X + 3 : X - 98, xb: s2 < 0 ? -X + 98 : X - 3, xv: s2 < 0 ? [-X - 22, -X + 98] : [X - 98, X + 22], xs: s2 * (X - 22.5), lat: s2 < 0 ? [[-X + 45, -X + 140]] : [[X - 140, X - 45]] });
  for (const x of xc) aanslagen.push({ xa: x - 72.5, xb: x + 72.5, xv: [x - 72.5, x + 72.5], xs: x, lat: [[x - 117.5, x - 22.5], [x + 22.5, x + 117.5]] });
  const nA = Math.max(3, Math.ceil((zA1 - zA0) / 500) + 1), zsA = Array.from({ length: nA }, (_, i) => zA0 + 80 + (i * (zA1 - zA0 - 160)) / (nA - 1));
  for (const a2 of aanslagen) {
    b.blok({ naam: 'Aanslagstijl', doorsnede: a2.xb - a2.xa > 100 ? '22x145' : bekl, min: [a2.xa, yv - 22, zA0], max: [a2.xb, yv, zA1], opmerking: 'scharnierplank: kort blad van de T-scharnieren' });
    if (!kBinnen) {
      b.blok({ naam: 'Aanslagstijl voor', doorsnede: a2.xv[1] - a2.xv[0] > 130 ? '22x145' : '22x120', min: [a2.xv[0], yv - 44, zA0], max: [a2.xv[1], yv - 22, zA1], opmerking: 'tweede laag (zelfde vlak als het deurkader), op de eerste gelijmd' });
      b.lijmLijn([a2.xa, yv - 22, zA0], [a2.xa, yv - 22, zA1]);
    }
    for (const z of zsA) b.schroef({ paar: true, pos: [a2.xs, kBinnen ? yv - 22 : yv - 44, z], dir: [0, 1, 0], door: kBinnen ? 22 : 44, ontvang: 70, inslag: 40, type: 'traskruv', label: `aanslagstijl–${a2.xs === 0 || xc.includes(a2.xs) ? 'tussenstijl' : 'voorstijl'}` });
    for (const [l0, l1] of a2.lat) {
      b.blok({ naam: 'Deuraanslag', doorsnede: bekl, min: [l0, yv, zV + 80], max: [l1, yv + 22, zDb], opmerking: 'lat in de opening: de gesloten deur valt hiertegen' });
      for (const z of [zV + 200, (zV + zDb) / 2, zDb - 120]) b.schroef({ paar: true, pos: [(l0 + l1) / 2 + (l0 < a2.xs ? 10 : -10), yv + 22, z], dir: [0, -1, 0], door: 22, ontvang: 22, inslag: 13, type: 'traskruv', label: 'deuraanslag–aanslagstijl (van binnen)' });
    }
  }
  b.lijmen(aanslagen.length);
  const latEind = aanslagen.flatMap((a2) => a2.lat);
  for (const [xa, xb, scharnierLinks, paar, k] of bladen) {
    b.begin(`Deur (scharnier ${scharnierLinks ? 'links' : 'rechts'}, ${Math.round(xb - xa)} breed)`, `kaderdeur: planken met stijlen, regels en schoren aan de ${kBinnen ? 'binnenkant' : 'buitenkant'}`);
    // kader aan de buitenkant (zichtbaar, zoals bij Zweedse bergingen) of binnen de deuropening (vrij van stijlen,
    // vloer en deurbalk); elk scharnier zit op een regel (één vlak, één draaias)
    const ks = 95, [o0, o1] = opening(k);
    const vrijL = Math.max(o0 + 5, ...latEind.filter(([l0, l1]) => l0 < xa + 50 && l1 > xa).map(([, l1]) => l1 + 3));
    const vrijR = Math.min(o1 - 5, ...latEind.filter(([l0, l1]) => l1 > xb - 50 && l0 < xb).map(([l0]) => l0 - 3));
    const { yF, xi1 } = kaderdeur(assen(b), {
      u0: xa, u1: xb, z0: zD0, z1: zDeurTop, v: yv, maat: bekl, planken: plankjes(xa, xb, 2), kader: p.deurKader, ks, scharnierLinks,
      kaderU: kBinnen ? [Math.max(xa, vrijL), Math.min(xb, vrijR)] : [xa, xb], kaderZ: kBinnen ? [zV + 5, zDb - 5] : [zD0, zDeurTop],
    });
    b.beslag({ id: 'dorrgrepp', pos: [scharnierLinks ? xb - ks / 2 : xa + ks / 2, yF, zD0 + 1000], n: [0, -1, 0], as: [0, 0, 1], maat: [150, 25, 4], label: 'deurgreep' });
    // hangslotbeugel op de slotkant (bij een paar: op de rechterdeur, over de naad); de vaste deur van een paar
    // krijgt binnen twee schuifgrendels (boven en onder)
    if (!paar || !scharnierLinks) b.beslag({ id: 'overfallshake', pos: [scharnierLinks ? xb : xa, yF, zD0 + 1150], n: [0, -1, 0], as: [1, 0, 0], maat: [180, 40, 4], label: 'overvalsluiting', toelichting: 'met hangslot, één per opening' });
    if (paar && scharnierLinks) for (const z of [zD0 + 120, zDeurTop - 120]) b.beslag({ id: 'skjutregel', pos: [xb - 40, kBinnen && xb - 40 > xi1 ? yv + 22 : yv, z], n: [0, 1, 0], as: [0, 0, 1], maat: [100, 30, 3], label: 'schuifgrendel', toelichting: 'vaste deur van elk paar boven en onder vastzetten' });
    b.eind();
  }
}

/** Legplanken: draaglat op de achterstijlen, legbordregel tussen de stijlen per opening, planken in de diepte. */
function legplanken(c) {
  const { p, b, X, yv, ya, st, bekl, zV, zDb, m, opening, oMax, xs } = c;
  const nL = p.legplanken;
  if (nL > 0) {
    const z0 = zV + 450, z1 = zDb - 300;
    const zs = nL === 1 ? [Math.round((z0 + z1) / 2)] : Array.from({ length: nL }, (_, i) => Math.round(z0 + (i * (z1 - z0)) / (nL - 1)));
    for (const z of zs) {
      b.blok({ naam: 'Draaglat achter', doorsnede: '45x45', min: [-X + 45, ya - 70 - 45, z - 45], max: [X - 45, ya - 70, z] });
      for (const x0 of xs) if (x0 + 22.5 > -X + 45 && x0 + 22.5 < X - 45) b.schroef({ pos: [x0 + 22.5, ya - 115, z - 22.5], dir: [0, 1, 0], door: 45, ontvang: 70, inslag: 40, type: 'konstruktionsskruv5', label: 'draaglat–stijl' });
      for (let k = 0; k < m; k++) {
        const [o0, o1] = opening(k);
        b.blok({ naam: 'Legbordregel voor', doorsnede: st, min: [o0, yv + 25, z - 70], max: [o1, yv + 70, z] });
        b.schroef({ paar: true, pos: [o0 - 45, yv + 47, z - 35 + 12], dir: [1, 0, 0], door: 45, ontvang: 300, inslag: 80, type: 'konstruktionsskruv6', label: 'stijl–legbordregel' });
        b.schroef({ paar: true, pos: [o1 + 45, yv + 47, z - 35 - 12], dir: [-1, 0, 0], door: 45, ontvang: 300, inslag: 80, type: 'konstruktionsskruv6', label: 'stijl–legbordregel' });
        const ly0 = yv + 25, ly1 = ya - 70;
        for (const [x0, x1] of plankjes(o0, o1, 10)) {
          b.blok({ naam: 'Legplank', zicht: 'boven', doorsnede: bekl, rip: x1 - x0 < 94.99 ? x1 - x0 : undefined, ripSneden: 1, min: [x0, ly0, z], max: [x1, ly1, z + 22] });
          for (const y of [ly0 + 22, ly1 - 22]) b.schroef({ vanAchter: true, pos: [(x0 + x1) / 2, y, z + 22], dir: [0, 0, -1], door: 22, ontvang: 45, inslag: 25, type: 'traskruv', label: 'legplank–regel' });
        }
      }
    }
    b.buiging({ naam: 'Legbordregel (verf, gereedschap 30 kg/m)', L: oMax, t: 70, w: 45, n: 1, P: 0.625 * 0.15 * oMax * 1.5, duration: 'long', serviceClass: 2 });
  }
}

/** Sterkte, verankering aan de gevel, afwerking (alleen wat je ziet), maten, info en bouwstappen. */
function sterkteEnInfo(c) {
  const { qDak, muSneeuw, p, b, B, D, X, zV, tDak, zT, yAch, zB, nDeur, m, opening, oMax, hDb, lat, zDb, nV, yf, xD, dakM2 } = c;
  // ================= sterkte, stabiliteit =================
  // sneeuw (met ophoping tegen de gevel) op de helft van de dakdiepte → deurbalk
  const q = qDak * ((yAch - yf) / 2) * 1.5;          // N/mm
  b.buiging({ naam: 'Deurbalk (sneeuw)', L: oMax + 45, t: hDb, w: 45, n: 1, P: 0.625 * q * (oMax + 45), duration: 'medium', serviceClass: 2, consequence: 'high' });
  const veld = (B - 45) / nV;
  b.buiging({ naam: 'Dakbeschot råspont (sneeuw + persoon bij onderhoud)', L: veld, t: 20, w: 95, n: 1, P: 0.625 * qDak * 95 * veld, duration: 'medium', serviceClass: 2, consequence: 'high' });
  // aan de gevel: hoekijzers aan de achterkant van beide zijwanden, hoog en laag (met pluggen in de gevel)
  for (const s of [1, -1]) for (const z of [zV + 250, zB - 250]) b.hoekijzer({ c: [s * (X + 22), yAch, z], nA: [s, 0, 0], nB: [0, -1, 0], toelichting: 'berghok aan de gevel zetten, met pluggen' });
  b.melding('let op', 'Zet het berghok vast aan de gevel (hoekijzers met pluggen) – het is hoog en ondiep, wind kan het omduwen.');
  b.infoRegel('Sneeuw op het dak', `${(muSneeuw * +p.sneeuw).toFixed(1).replace('.', ',')} kN/m² (sk ${String(p.sneeuw).replace('.', ',')} × ${muSneeuw.toFixed(1).replace('.', ',')}: opgewaaide sneeuw tegen de gevel)`);
  b.melding('let op', 'Sneeuw die van het dak van het huis schuift is niet meegerekend: zet het berghok niet onder een dakvlak zonder sneeuwvanger.');
  meldVergunning(b, { aanbouw: true });

  // ================= afwerking: alleen wat je ziet schilderen =================
  const buitenkant = { Zijbekleding: 0.6, Achterbekleding: 0.6, 'Voorbekleding boven': 0.6, Boeiboord: 0.6, Windveer: 0.6, Deurplank: 1, Deurstijl: 1, Deurregel: 1, Deurschoor: 1 };
  for (const d of b.delen) { if (d.naam in buitenkant) d.afwerkFactor = buitenkant[d.naam]; else d.afwerken = false; }
  b.infoRegel('Schilderwerk', 'bekleding (buitenkant + kopse kanten), deuren, boeiboord en windveren; regelwerk en vloer geïmpregneerd/onbehandeld');

  // ================= maten =================
  b.maat('voor', [-xD, 0, p.hoogte], [xD, 0, p.hoogte], 'h', 'boven', 0);
  b.maat('voor', [-X, 0, 0], [X, 0, 0], 'h', 'onder', 0);
  b.maat('voor', [-xD, 0, 0], [-xD, 0, p.hoogte], 'v', 'links', 0);
  b.maat('voor', [-X + 45, 0, zV], [-X + 45, 0, zDb], 'v', 'links', 1);
  b.maat('zij', [0, yf - 22, 0], [0, yAch, 0], 'h', 'onder', 0);
  b.maat('zij', [0, yAch, 0], [0, yAch, zT(yAch) + tDak], 'v', 'rechts', 0);
  b.tekst('zij', [0, 0, zT(0) + 120], `${p.dakhelling}°`);

  const Hach = Math.round(zT(yAch) + tDak);
  b.infoRegel('Buitenmaat (B × D × H)', `${Math.round(2 * xD)} × ${Math.round(yAch - yf + 22)} × ${Hach} mm (voor ${p.hoogte}, achter ${Hach})`);
  b.infoRegel('Deuren', `${nDeur} × ± ${Math.round(B / nDeur)} mm breed`);
  b.infoRegel('Deurbalk', `${lat.replace('x', ' × ')} (gekozen op sneeuwlast)`);
  b.infoRegel('Deuropening', `${Array.from({ length: m }, (_, k) => Math.round(opening(k)[1] - opening(k)[0])).join(' + ')} × ${Math.round(zDb - zV)} mm (${nDeur} ${nDeur === 1 ? 'deur' : 'deuren'}${m > 1 ? `, ${m - 1} tussenstijl${m > 2 ? 'en' : ''}` : ''})`);
  b.infoRegel('Dak', `${dakM2.toFixed(1).replace('.', ',')} m², ${p.dakhelling}°, råspont + onderlaag YAP 2200 + shingles`);
  b.infoRegel('Binnenruimte', `${Math.round(B - 90)} × ${Math.round(D - 70 - 25)} mm diep`);

  b.stap('Leg betontegels of plintstenen waterpas op grind, 20 mm uit de gevel. Maak de fundering: voor- en achterbalk met vloerbalken ertussen (max. 600 h.o.h.), controleer de diagonalen. Schroef de vloerplanken erop.');
  b.stap(`Zet de stijlen op de vloer: 2 schuine constructieschroeven per stijl vanaf de buitenkant door vloer en fundering. Schuin de bovenkant van deurbalk en achterregel af onder ${p.dakhelling}° (cirkelzaag schuin gezet), plaats ze op de stijlen en schroef van bovenaf vast. Zet de zijregels tussen voor- en achterstijlen.`);
  b.stap(`Zaag de spanten met beide uiteinden loodrecht (${p.dakhelling}°), leg ze op deurbalk en achterregel en zet ze vast met stormankers (takstolsankare, aan de binnenkant). Zet het geraamte met hoekijzers aan de gevel.`);
  b.stap('Schroef het dakbeschot (råspont) op de spanten, met de messing naar boven (nok). Monteer boeiboord en windveren.');
  b.stap('Dak: druiplijst langs voorkant en zijkanten, onderlaag (YAP 2200) evenwijdig aan de voorrand met 10 cm overlap, vastnagelen. Shingles: begin met een startrij langs de voorrand, dan rij voor rij omhoog, 4 nagels per strook. Werk de bovenkant tegen de gevel af met een strook onderlaag die 10 cm tegen de gevel omhoog loopt, afgedekt met een muurlijst.');
  b.stap('Bekleed zijkanten en achterwand met verticale rabatdelen (3 mm spleet, onderkant 30 mm boven de grond, schuin afgezaagd tegen de windveer).');
  b.stap(`Maak de ${nDeur === 1 ? 'deur' : 'deuren'}: planken met aan de buitenkant een kader: twee stijlen over de volle hoogte, regels ertussen (bij een hoge deur drie: onder, midden, boven) en in elk vak een schoor van onder aan de scharnierkant naar boven aan de slotkant, aan elk eind met twee zaagsneden passend in de hoek tussen regel en stijl (afschrijven op de deur); schroef van binnenuit door de planken in de klampen. Schilder de Z eventueel in een contrastkleur (wit). Hang ze op met T-scharnieren, monteer greep, overvalsluiting${nDeur >= 2 ? ' en schuifgrendels op de vaste deur van elk paar' : ''}.`);
  if (p.legplanken > 0) b.stap('Schroef binnen per legplank een regel tussen de voor- en tussenstijlen en een draaglat op de achterstijlen, en leg de legplanken erop (planken in de diepte).');
  b.stap('Schilder alles met lijnoliehoudende verf (bv. Falu rödfärg of lijnolieverf), 2 lagen; kopse kanten extra.');
}

// Voorbeeld: breed berghok met 4 deuren (2 × dubbel, tussenstijl in het midden)
export const berghokBreed = {
  ...berghok, id: 'berghokbreed', naam: 'Berghok breed (4 deuren)', sv: 'Väggförråd, 4 dörrar',
  beschrijving: 'Breed berghok tegen de garage: twee dubbele Z-deuren met een tussenstijl, legplanken achter elke opening, lessenaarsdak met shingles.',
  parameters: berghok.parameters.map((q) => (q.id === 'breedte' ? { ...q, standaard: 3000 } : q.id === 'deuren' ? { ...q, standaard: '4' } : q)),
};

/** De ontwerpen in dit bestand (voor het register in index.js). */
export const ontwerpen = [berghok, berghokBreed];
