// Seizoen en decoratie: fotolijst, kerstboom, adventskandelaar, kerststal, midzomerstang.
import { parseMaat } from '../kern/catalogus.js';
import { afwerkingParameter, getal, maatKeuze } from '../bouwstenen/parameters.js';
import { binnen, norm } from '../kern/geo.js';
import { gelijkePlanken, ripMaat } from '../bouwstenen/verdeel.js';
import { korbeel } from '../bouwstenen/schoor.js';

export const fotolijst = { // #57
  id: 'fotolijst', naam: 'Fotolijst / spiegellijst', sv: 'Tavelram', categorie: 'Seizoen & decoratie', buiten: false,
  beschrijving: 'Lijst met verstekhoeken van 45°. Sponning aan de achterkant met de bovenfrees voor glas/spiegel en achterplaat.',
  parameters: [
    { id: 'binnenB', label: 'Binnenmaat breedte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 100, max: 900, stap: 5, standaard: 300, hint: 'zichtmaat foto/spiegel' },
    { id: 'binnenH', label: 'Binnenmaat hoogte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 100, max: 1500, stap: 5, standaard: 400 },
    { id: 'lijst', label: 'Lijst', groep: 'Materiaal', type: 'keuze', standaard: '21x43', opties: ['15x27', '15x69', '21x43', '21x69'].map((m) => ({ waarde: m, label: m.replace('x', ' × ') + ' mm' })) },
    afwerkingParameter('mobelolja'),
  ],
  groepen: () => ['planhyvlat'],
  bevMat: () => 'forzinkad',
  bouw(p, b) {
    const { t, w } = parseMaat(p.lijst);
    const B = p.binnenB, H = p.binnenH;
    const Bo = B + 2 * w, Ho = H + 2 * w;
    // lijst staat rechtop in het XZ-vlak, dikte langs Y
    const stuk = (naam, pts, as, L) => b.deel({ naam, doorsnede: p.lijst, poly: pts.map(([x, z]) => [x, 0, z]), n: [0, 1, 0], as, lengte: L, hoekA: 45, hoekB: 45, opmerking: 'verstek 45° (trapezium)' });
    stuk('Onderlat', [[-Bo / 2, 0], [Bo / 2, 0], [B / 2, w], [-B / 2, w]], [1, 0, 0], Bo);
    stuk('Bovenlat', [[-B / 2, Ho - w], [B / 2, Ho - w], [Bo / 2, Ho], [-Bo / 2, Ho]], [1, 0, 0], Bo);
    stuk('Zijlat', [[-Bo / 2, 0], [-B / 2, w], [-B / 2, Ho - w], [-Bo / 2, Ho]], [0, 0, 1], Ho);
    stuk('Zijlat', [[Bo / 2, 0], [Bo / 2, Ho], [B / 2, Ho - w], [B / 2, w]], [0, 0, 1], Ho);
    for (const [sx, sz] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) b.lijmLijn([sx * B / 2, 0, sz ? Ho - w : w], [sx * Bo / 2, 0, sz ? Ho : 0]);   // verstekken
    b.lijmen(4);
    b.melding('info', `Frees aan de achterkant een sponning van 8 × ${Math.min(10, t - 6)} mm (bovenfrees, sponningfrees). Glas/spiegel en achterplaat (bv. multiplex 4 mm) op maat ${B + 16} × ${H + 16} mm laten snijden.`);
    b.maat('voor', [-Bo / 2, 0, Ho], [Bo / 2, 0, Ho], 'h', 'boven', 0);
    b.maat('voor', [-B / 2, 0, 0], [B / 2, 0, 0], 'h', 'onder', 0);
    b.maat('voor', [-Bo / 2, 0, 0], [-Bo / 2, 0, Ho], 'v', 'links', 0);
    b.infoRegel('Buitenmaat', `${Bo} × ${Ho} mm, zichtmaat ${B} × ${H} mm`);
    b.stap('Zaag de verstekken op de afkortzaag (45°) – zaag eerst een proefhoek en controleer met een winkelhaak.');
    b.stap('Frees de sponning aan de achterkant (vóór het verlijmen, op de hele lat).');
    b.stap('Lijm de hoeken en klem met een spanband; zet de hoeken extra vast met V-spijkers of een spline (zaagsnede + fineerstrookje).');
    b.stap('Schuur, werk af, plaats glas/spiegel en achterplaat (vastzetten met lijstspijkertjes).');
  },
};

export const kerstboom = { // #91
  id: 'kerstboom', naam: 'Kerstboom', sv: 'Julgran i trä', categorie: 'Seizoen & decoratie', buiten: false,
  beschrijving: 'Scandinavische houten kerstboom: latten van afnemende lengte op een middenpaal, om en om gedraaid, op een kruisvoet.',
  parameters: [
    { id: 'hoogte', label: 'Hoogte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 600, max: 2000, stap: 10, standaard: 1500 },
    { id: 'breedte', label: 'Breedte onderste lat', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 300, max: 1000, stap: 10, standaard: 700 },
    { id: 'latten', label: 'Aantal latten', groep: 'Afmetingen', type: 'getal', min: 4, max: 20, stap: 1, standaard: 10 },
    afwerkingParameter('geen'),
  ],
  groepen: () => ['konstruktionsvirke', 'planhyvlat'],
  bevMat: () => 'forzinkad',
  bouw(p, b) {
    const H = p.hoogte, Bmax = p.breedte, n = p.latten;
    const voet = '45x45', paal = '45x45', lat = '21x43';
    const Lv = Math.max(400, Bmax * 0.6);
    // kruisvoet: doorlopend stuk langs X, twee halve stukken langs Y er tegenaan (zelfde niveau)
    b.begin('Kruisvoet', 'doorlopend stuk met twee halve stukken ertegen');
    b.blok({ naam: 'Voet lang', zicht: 'boven', doorsnede: voet, min: [-Lv / 2, -22.5, 0], max: [Lv / 2, 22.5, 45] });
    b.blok({ naam: 'Voet half', zicht: 'boven', doorsnede: voet, min: [-22.5, -Lv / 2, 0], max: [22.5, -22.5, 45] });
    b.blok({ naam: 'Voet half', zicht: 'boven', doorsnede: voet, min: [-22.5, 22.5, 0], max: [22.5, Lv / 2, 45] });
    b.eind();
    b.blok({ naam: 'Middenpaal', doorsnede: paal, min: [-22.5, -22.5, 45], max: [22.5, 22.5, H] });
    b.schroef({ pos: [0, 0, 0], dir: [0, 0, 1], door: 45, ontvang: 200, inslag: 60, type: 'konstruktionsskruv6', label: 'voet–paal (van onderaf)' });
    for (const s of [1, -1]) b.schroef({ vanAchter: true, pos: [12, -s * 22.5, 22.5], dir: [0, s, 0], door: 45, ontvang: 100, inslag: 40, type: 'konstruktionsskruv5', label: 'voet lang–voet half' });
    // vier schoortjes (45°) van de paal naar de voetarmen – geen hoekijzers (hoekijzer-les 2)
    const rS = Math.min(160, Lv / 2 - 22.5 - 40);
    for (const d of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]]) {
      const n = d[0] ? [0, 1, 0] : [1, 0, 0];
      korbeel(b, { naam: 'Schoortje voet', maat: '21x43', hoek: [d[0] * 22.5 - n[0] * 10.5, d[1] * 22.5 - n[1] * 10.5, 45], paal: [0, 0, 1], balk: d, r: rS, n,
        bevestiging: { a: 30, k: 25, paal: { type: 'traskruv', ontvang: 45, inslag: 30, label: 'schoortje–paal' }, balk: { type: 'traskruv', ontvang: 45, inslag: 30, label: 'schoortje–voet' } } });
    }
    const z0 = 250, z1 = H - 80;
    if ((z1 - z0) / Math.max(1, n - 1) < 50) { b.melding('fout', `Te veel latten voor deze hoogte (min. 50 mm tussen de latten): max. ${Math.floor((z1 - z0) / 50) + 1}.`); b.afbreken(); return; }
    const vlakken = [[0, -1], [1, 0], [0, 1], [-1, 0]];     // lat tegen voorkant, rechts, achter, links van de paal
    for (let i = 0; i < n; i++) {
      const z = z0 + (i * (z1 - z0)) / Math.max(1, n - 1);
      const L = Bmax * (1 - (i / n) * 0.9);
      const [fx, fy] = vlakken[i % 4];
      if (fy !== 0) {
        const y0 = fy < 0 ? -22.5 - 21 : 22.5;
        b.blok({ naam: 'Lat', doorsnede: lat, min: [-L / 2, y0, z - 21.5], max: [L / 2, y0 + 21, z + 21.5] });
        b.schroef({ vanAchter: true, pos: [0, fy < 0 ? y0 : y0 + 21, z], dir: [0, -fy, 0], door: 21, ontvang: 45, type: 'traskruv', label: 'lat–paal' });
      } else {
        const x0 = fx < 0 ? -22.5 - 21 : 22.5;
        b.blok({ naam: 'Lat', doorsnede: lat, min: [x0, -L / 2, z - 21.5], max: [x0 + 21, L / 2, z + 21.5] });
        b.schroef({ vanAchter: true, pos: [fx < 0 ? x0 : x0 + 21, 0, z], dir: [-fx, 0, 0], door: 21, ontvang: 45, type: 'traskruv', label: 'lat–paal' });
      }
    }
    b.melding('info', 'Tip: zaag de latten iets korter dan berekend als je een smallere, slankere boom wilt; de lattenlengtes staan in de stuklijst.');
    b.maat('voor', [-Bmax / 2, 0, z0], [Bmax / 2, 0, z0], 'h', 'onder', 0);
    b.maat('voor', [-Bmax / 2, 0, 0], [-Bmax / 2, 0, H], 'v', 'links', 0);
    b.infoRegel('Afmeting', `${Bmax} breed × ${H} hoog`);
    b.stap('Zaag de voet (3 delen), de middenpaal en de latten (elke lat korter, zie stuklijst).');
    b.stap('Maak de kruisvoet: schroef de halve stukken tegen het doorlopende stuk, zet de paal erop (schroef van onderaf) en schroef de 4 schoortjes (45°) tussen paal en voetarmen.');
    b.stap('Schroef de latten om en om (voor, rechts, achter, links) op de paal, van groot naar klein.');
  },
};

/** De ontwerpen in dit bestand (voor het register in index.js). */
// ===================================================================== adventskandelaar
export const adventskandelaar = { // #92
  id: 'adventskandelaar', naam: 'Adventskandelaar', sv: 'Adventsljusstake', categorie: 'Seizoen & decoratie', buiten: false,
  beschrijving: 'Houten blok voor vier adventskaarsen in metalen manchetten. Simpel, Scandinavisch.',
  parameters: [getal('lengte', 'Lengte', 300, 700, 450), maatKeuze('blok', 'Blok', '45x95', ['45x95', '45x145', '70x70']), afwerkingParameter('mobelolja')],
  groepen: () => ['konstruktionsvirke'],
  bevMat: () => 'forzinkad',
  bouw(p, b) {
    const L = p.lengte, { t, w } = parseMaat(p.blok);
    b.blok({ naam: 'Blok', doorsnede: p.blok, min: [-L / 2, -w / 2, 0], max: [L / 2, w / 2, t], opmerking: 'randen afronden, 4 gaten Ø 40 × 15 voor de manchetten' });
    const r = 24;
    for (let i = 0; i < 4; i++) {
      const x = -L / 2 + L / 8 + (i * L) / 4;
      const pts = Array.from({ length: 10 }, (_, k) => [x + r * Math.cos((k * Math.PI) / 5), r * Math.sin((k * Math.PI) / 5), t]);
      b.bekleding({ naam: 'Kaars', poly: pts, n: [0, 0, 1], as: [1, 0, 0], t: 150 - i * 0, kleur: '#f4efe6' });
      b.beslag({ id: 'ljuskopp', pos: [x, 0, t - 1], n: [0, 0, 1], as: [1, 0, 0], maat: [52, 52, 2], kleur: '#8a8a8a', label: 'kaarsenmanchet', toelichting: 'metalen manchet, kaarsen staan nooit direct op het hout' });
    }
    for (let i = 0; i < 4; i++) b.gat({ pos: [-L / 2 + L / 8 + (i * L) / 4, 0, t], dir: [0, 0, -1], d: 40, L: 15, label: 'manchet' });
    b.melding('let op', 'Brandveiligheid: altijd metalen manchetten, kaarsen niet onbeheerd laten branden, blok op een onbrandbare onderzetter.');
    b.maat('voor', [-L / 2, 0, 0], [L / 2, 0, 0], 'h', 'onder', 0);
    b.infoRegel('Buitenmaat', `${L} × ${w} × ${t} mm`);
    b.stap('Zaag het blok, rond alle randen af en schuur fijn (K240).');
    b.stap('Boor 4 gaten Ø40 × 15 mm (forstnerboor) voor de manchetten.');
    b.stap('Werk af met olie of witte lazuur, plaats manchetten en kaarsen.');
  },
};

// ===================================================================== kerststal
export const kerststal = { // #90
  id: 'kerststal', naam: 'Kerststal', sv: 'Julkrubba', categorie: 'Seizoen & decoratie', buiten: false,
  beschrijving: 'Open stalletje met zadeldak voor kerstbeeldjes: bodem, achterwand met puntgevel, twee voorpaaltjes en dakplanken.',
  parameters: [getal('breedte', 'Breedte', 300, 800, 500), getal('diepte', 'Diepte', 200, 400, 250), afwerkingParameter('geen')],
  groepen: () => ['planhyvlat'],
  bevMat: () => 'forzinkad',
  bouw(p, b) {
    const W = p.breedte, D = p.diepte, X = W / 2, he = Math.round(W * 0.55), hn = he + Math.round(W * 0.3);   // goot- en nokhoogte
    const tb = 15, a = Math.atan2(hn - he, X), ca = Math.cos(a), sa = Math.sin(a);
    for (const [y0, y1] of gelijkePlanken(-D / 2, D / 2, 95, 0)) { const bd = b.blok({ naam: 'Bodem', doorsnede: '15x95', min: [-X - 20, y0, 0], max: [X + 20, y1, tb], rip: ripMaat(y1 - y0, 95), ripSneden: 1, opmerking: 'planken tot een paneel verlijmen' }); bd.verlijmd = true; }
    // achterwand: verticale planken, bovenkant volgt het dak
    const yA = D / 2 - tb, zr = (x) => he + (hn - he) * (1 - Math.abs(x) / X);
    for (const [x0, x1] of gelijkePlanken(-X, X, 95, 2)) {
      const pts = [[x0, yA, tb], [x1, yA, tb], [x1, yA, zr(x1)], ...(x0 < 0 && x1 > 0 ? [[0, yA, hn]] : []), [x0, yA, zr(x0)]];
      b.deel({ naam: 'Achterwandplank', doorsnede: '15x95', poly: pts, n: [0, 1, 0], as: [0, 0, 1], lengte: Math.max(zr(x0), zr(x1), x0 < 0 && x1 > 0 ? hn : 0) - tb, hoekB: +(a * 180 / Math.PI).toFixed(0), rip: ripMaat(x1 - x0, 95), ripSneden: 1 });
      b.schroef({ pos: [(x0 + x1) / 2, D / 2 - 7.5, 0], dir: [0, 0, 1], door: tb, ontvang: 60, inslag: 12, type: 'traskruv', label: 'bodem–achterwand (van onderaf)' });
    }
    // voorpaaltjes en voorgevel-spanten
    for (const s of [1, -1]) {
      const x0 = s > 0 ? X - 21 : -X;
      const h = 30 / ca;
      b.blok({ naam: 'Paaltje', doorsnede: '21x43', min: [x0, -D / 2, tb], max: [x0 + 21, -D / 2 + 43, he - h] });
      b.schroef({ pos: [x0 + 10.5, -D / 2 + 21.5, 0], dir: [0, 0, 1], door: tb, ontvang: 100, inslag: 25, type: 'traskruv', label: 'bodem–paaltje (+ lijm)' });
      const xr = s > 0 ? X : -X, xr2 = 0;
      b.deel({ naam: 'Spant voor', doorsnede: '21x43', poly: [[xr, -D / 2, he - h], [xr2, -D / 2, hn - h], [xr2, -D / 2, hn], [xr, -D / 2, he]], n: [0, 1, 0], as: norm([-s * X, 0, hn - he]), lengte: X / ca, hoekA: +(a * 180 / Math.PI).toFixed(0), hoekB: +(90 - a * 180 / Math.PI).toFixed(0), rip: 30, opmerking: 'gerept op 30, onderkant ligt op het paaltje' });
      { const xs = s * (X - 10.5), ztop = he + 10.5 * Math.tan(a);   // spant op het paaltje
        b.schroef({ pos: [xs, -D / 2 + 10.5, ztop], dir: [0, 0, -1], door: h + 10.5 * Math.tan(a), ontvang: he - h - tb, inslag: 20, type: 'traskruv', label: 'spant–paaltje (+ lijm, onder het dak)' }); }
    }
    // dak: per kant planken langs de diepte, in het dakvlak
    for (const s of [1, -1]) {
      const d = [s * ca, 0, -sa], nrm = [s * sa, 0, ca];
      const Ls = X / ca + 30, R = [0, 0, hn];
      // nok gesloten: de rechter helft loopt door tot over de linker, de linker stopt eronder (geen V-gleuf)
      const s2a = Math.sin(2 * a), uStart = s > 0 ? -tb / s2a : (tb * Math.cos(2 * a)) / s2a;
      for (const [s0, s1] of gelijkePlanken(uStart, Ls, 95, 0)) {
        const Q = (u, y) => [R[0] + u * d[0], y, R[2] + u * d[2]];
        b.deel({ naam: 'Dakplank', doorsnede: '15x95', poly: [Q(s0, -D / 2 - 20), Q(s1, -D / 2 - 20), Q(s1, D / 2 + 10), Q(s0, D / 2 + 10)], n: nrm, as: [0, 1, 0], lengte: D + 30, rip: ripMaat(s1 - s0, 95), ripSneden: 1 });
        // op het voorspant en op de achterwand: 2 schroefjes per plank per steunpunt
        const lo = s0 + 10, hi = Math.min(s1 - 10, Ls - 30 - 8);   // niet in de overstek voorbij de gevel
        // twee schroefjes die in hetzelfde onderdeel eronder vallen (de achterwand bestaat uit losse planken)
        const onder = (u, y) => { const q = Q(u, y); return b.delen.find((e) => e.naam !== 'Dakplank' && binnen(e, [q[0] - nrm[0] * 5, y, q[2] - nrm[2] * 5], -3) && binnen(e, [q[0] - nrm[0] * 14, y, q[2] - nrm[2] * 14], -3)); };
        const paar = (y) => {
          const us = []; for (let u = lo; u <= hi + 0.01; u += 2) us.push(u);
          for (const a of us) for (const c of us) if (c - a >= 16 && onder(a, y) && onder(a, y) === onder(c, y)) return [a, c];
          const een = us.find((u) => onder(u, y)); return een !== undefined ? [een] : [];
        };
        for (const y of [-D / 2 + 10.5, yA + 7.5]) for (const u of paar(y)) {
          const q = Q(u, y); b.schroef({ pos: [q[0] + nrm[0] * tb, y, q[2] + nrm[2] * tb], dir: [-nrm[0], 0, -nrm[2]], door: tb, ontvang: 30, inslag: 15, type: 'traskruv', label: y < 0 ? 'dakplank–spant' : 'dakplank–achterwand' });
        }
      }
    }
    b.lijmen(10);
    b.melding('info', 'Lijm en schroefjes 4×30 (voorboren 2,5 mm); het stalletje is decoratief. Strooi wat stro of mos op de bodem.');
    b.maat('voor', [-X - 20, 0, 0], [X + 20, 0, 0], 'h', 'onder', 0);
    b.maat('voor', [-X - 20, 0, 0], [-X - 20, 0, hn], 'v', 'links', 0);
    b.infoRegel('Buitenmaat', `${W + 40} × ${D + 30} × ${hn + 20} mm`);
    b.stap('Zaag bodem-, achterwand- en dakplanken, paaltjes en spantjes. Zaag de bovenkant van de achterwandplanken onder de dakhelling.');
    b.stap('Lijm en spijker de achterwand op de bodem, zet de paaltjes en de spantjes voor.');
    b.stap('Leg de dakplanken; laat ze aan de voorkant 20 mm overstekken. Werk eventueel af met beits of laat het hout ruw.');
  },
};

// ===================================================================== midzomerstang
export const midzomerstang = { // #93
  id: 'midzomerstang', naam: 'Midzomerstang (majstång)', sv: 'Midsommarstång', categorie: 'Seizoen & decoratie', buiten: true,
  beschrijving: 'Staande paal met dwarsbalk en twee ringen, om met berkentakken en bloemen te bekleden. Onderkant 60 cm in de grond of in een grondhuls.',
  parameters: [getal('hoogte', 'Hoogte boven de grond', 2500, 4500, 3200), getal('dwarsbalk', 'Lengte dwarsbalk', 1000, 2000, 1400), afwerkingParameter('geen')],
  groepen: () => ['tryckimpregnerat'],
  bevMat: () => 'varmforzinkad',
  bouw(p, b) {
    const H = p.hoogte, Lb = p.dwarsbalk, zd = H - 700;
    b.blok({ naam: 'Paal', doorsnede: '95x95', min: [-47.5, -47.5, -600], max: [47.5, 47.5, H], opmerking: 'kop schuin afzagen (piramide), onderkant 600 in de grond' });
    b.blok({ naam: 'Dwarsbalk', doorsnede: '45x95', afschuin: { richting: [0, 0, -1], maat: 30 },  min: [-Lb / 2, -47.5 - 45, zd], max: [Lb / 2, -47.5, zd + 95], opmerking: 'uiteinden afronden' });
    b.bout({ pos: [0, -92.5, zd + 30], dir: [0, 1, 0], klem: 140, d: 10, label: 'dwarsbalk–paal' });
    b.bout({ pos: [0, -92.5, zd + 70], dir: [0, 1, 0], klem: 140, d: 10, label: 'dwarsbalk–paal' });
    // twee ringen (groen, ijzerdraad + takken) aan de uiteinden
    const R = 330, r = 270, N = 16;
    for (const s of [1, -1]) {
      const xc = s * (Lb / 2 - 60), zc = zd - R;
      for (let i = 0; i < N; i++) {
        const t0 = Math.PI / 2 + (i * 2 * Math.PI) / N, t1 = t0 + (2 * Math.PI) / N;
        const P = (rr, t) => [xc + rr * Math.cos(t), -47.5 - 45 - 30, zc + rr * Math.sin(t)];
        b.bekleding({ naam: 'Ring (groen)', poly: [P(r, t0), P(R, t0), P(R, t1), P(r, t1)], n: [0, 1, 0], as: [1, 0, 0], t: 30, kleur: '#4f7d3a' });
      }
    }
        b.buiging({ naam: 'Paal (wind op groen, 15 kg zijdelings bovenaan)', L: H, t: 95, w: 95, n: 1, P: 150, soort: 'uitkraging' });
    b.melding('info', 'Ringen: wapeningsstaal of ijzerdraad Ø6 tot een ring buigen (Ø ± 600), omwikkelen met berkentakken en bloemen. Paal 60 cm ingraven (met grind) of in een grondhuls (stolpsko).');
    b.maat('voor', [-Lb / 2, 0, zd + 95], [Lb / 2, 0, zd + 95], 'h', 'boven', 0);
    b.maat('voor', [-Lb / 2, 0, 0], [-Lb / 2, 0, H], 'v', 'links', 0);
    b.infoRegel('Paal', `95 × 95 × ${H + 600} mm (waarvan 600 in de grond)`);
    b.stap('Zaag paal en dwarsbalk; zaag de paalkop als piramide af.');
    b.stap('Bout de dwarsbalk op 70 cm onder de top (2 slotbouten M10).');
    b.stap('Bekleed paal, dwarsbalk en ringen met berkentakken en bloemen (op midzomerafton), hang de ringen op en zet de paal samen rechtop.');
  },
};

/** De ontwerpen in dit bestand (voor het register in index.js). */
export const ontwerpen = [fotolijst, kerstboom, adventskandelaar, kerststal, midzomerstang];
