// Werkplaats: zaagbok (schragen-paar).
import { parseMaat } from '../kern/catalogus.js';
import { rad, norm } from '../kern/geo.js';
import { afwerkingParameter, getal } from '../bouwstenen/parameters.js';
import { gelijkePlanken, ripMaat } from '../bouwstenen/verdeel.js';

export const zaagbok = { // #29 / #83
  id: 'zaagbok', naam: 'Zaagbok / schraag', sv: 'Sågbock', categorie: 'Werkplaats', buiten: false,
  beschrijving: 'Stevige zaagbok: twee A-frames met kopregel en dwarsregel, balk erop. Maak er twee voor een werkblad of om planken te zagen.',
  parameters: [
    { id: 'hoogte', label: 'Hoogte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 500, max: 900, stap: 10, standaard: 700 },
    { id: 'lengte', label: 'Lengte balk', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 700, max: 1500, stap: 50, standaard: 1000 },
    { id: 'spreiding', label: 'Spreiding poten', groep: 'Afmetingen', type: 'getal', eenheid: '°', min: 10, max: 25, stap: 1, standaard: 15 },
    { id: 'aantal', label: 'Aantal zaagbokken', groep: 'Afmetingen', type: 'getal', min: 1, max: 2, stap: 1, standaard: 1, hint: 'zaaglijst en inkoop gelden voor 1 stuk; ×2 bij inkoop' },
    afwerkingParameter('geen'),
  ],
  groepen: () => ['konstruktionsvirke'],
  bevMat: () => 'forzinkad',
  bouw(p, b) {
    const balk = '45x95', poot = '45x70', regel = '45x95';
    const { w: wp } = parseMaat(poot);
    const H = p.hoogte, L = p.lengte, a = rad(p.spreiding), ta = Math.tan(a), ca = Math.cos(a);
    const Hk = H - 95;                                      // bovenkant poten / kopregel
    const d = wp / (2 * ca), yT = d, yF = yT + Hk * ta;
    const yc = (z) => yF + (yT - yF) * (z / Hk);
    const xf = L / 2 - 120;
    for (const s of [1, -1]) {
      b.begin('A-frame', '2 poten met kopregel en dwarsregel');
      const x0 = s > 0 ? xf - 45 : -xf;                      // poten (buitenlaag)
      const xr = s > 0 ? xf - 90 : -xf + 45;                 // regels binnen
      for (const sy of [1, -1]) {
        const poly = [[x0, sy * (yF + d), 0], [x0, sy * (yF - d), 0], [x0, sy * (yT - d), Hk], [x0, sy * (yT + d), Hk]];
        b.deel({ naam: 'Poot', doorsnede: poot, poly, n: [1, 0, 0], as: norm([0, sy * (yT - yF), Hk]), lengte: Hk / ca + wp * ta, hoekA: p.spreiding, hoekB: p.spreiding, opmerking: 'uiteinden parallel' });
      }
      for (const [naam, z0] of /** @type {[string, number][]} */ ([['Kopregel', Hk - 95], ['Dwarsregel', 0.3 * Hk]])) {
        const ext = yc(z0) + d;
        b.blok({ naam, doorsnede: regel, min: [xr, -ext, z0], max: [xr + 45, ext, z0 + 95] });
        for (const sy of [1, -1]) for (const dz of [-22, 22]) b.schroef({ pos: [s * xf, sy * yc(z0 + 47.5 + dz), z0 + 47.5 + dz], dir: [-s, 0, 0], door: 45, ontvang: 45, inslag: 40, type: 'konstruktionsskruv5', label: 'poot–regel' });
      }
      b.eind();
    }
    b.blok({ naam: 'Balk', doorsnede: balk, afschuin: { richting: [0, 0, -1], maat: 25 },  min: [-L / 2, -22.5, Hk], max: [L / 2, 22.5, H] });
    for (const s of [1, -1]) for (const dy of [0]) b.schroef({ pos: [s * (xf - 67.5), dy, H], dir: [0, 0, -1], door: 95, ontvang: 95, inslag: 45, type: 'konstruktionsskruv6', label: 'balk–kopregel' });
    b.buiging({ naam: 'Balk (100 kg midden)', L: 2 * (xf - 67.5), t: 95, w: 45, n: 1, P: 1000 });
    b.maat('voor', [-L / 2, 0, H], [L / 2, 0, H], 'h', 'boven', 0);
    b.maat('voor', [-L / 2, 0, 0], [-L / 2, 0, H], 'v', 'links', 0);
    b.maat('zij', [0, -(yF + d), 0], [0, yF + d, 0], 'h', 'onder', 0);
    b.tekst('zij', [0, -(yF + d) - 30, 100], `${p.spreiding}°`);
    b.infoRegel('Buitenmaat', `${L} × ${Math.round(2 * (yF + d))} × ${H} mm`);
    if (p.aantal > 1) b.infoRegel('Let op', 'koop alles ×2 voor 2 zaagbokken');
    b.stap('Zaag de poten met beide uiteinden parallel onder de spreidingshoek (zaag één, gebruik die als mal).');
    b.stap('Maak per kant een A-frame: 2 poten + kopregel + dwarsregel (lijm + 2 schroeven per kruising).');
    b.stap('Zet de balk op de kopregels en schroef hem van bovenaf vast (constructieschroef 6×140, verzonken zodat de zaag hem niet raakt).');
  },
};

/** De ontwerpen in dit bestand (voor het register in index.js). */
// ===================================================================== afkortzaagtafel
export const afkortzaagtafel = { // #81
  id: 'afkortzaagtafel', naam: 'Afkortzaagtafel met verlenging', sv: 'Kapsågsbänk', categorie: 'Werkplaats', buiten: false,
  beschrijving: 'Werkbank met een verlaagd middendeel voor de afkortzaag, zodat de zaagtafel gelijk ligt met de vleugels links en rechts (lange planken ondersteund). Onderplank voor opslag.',
  parameters: [getal('lengte', 'Lengte', 1800, 3000, 2400), getal('diepte', 'Diepte', 500, 750, 600), getal('hoogte', 'Werkhoogte (vleugels)', 850, 950, 900), getal('zaagHoogte', 'Hoogte zaagtafel boven de voet', 60, 150, 100, { hint: 'meet je zaag: voet → tafel' }), getal('zaagBreedte', 'Breedte zaagvak', 450, 800, 600), afwerkingParameter('geen')],
  groepen: () => ['konstruktionsvirke'],
  bevMat: () => 'forzinkad',
  bouw(p, b) {
    const L = p.lengte, D = p.diepte, H = p.hoogte, Wz = p.zaagBreedte, X = L / 2, xm = Wz / 2;
    const tb = 45, zp = H - p.zaagHoogte;                  // bovenkant platform
    if ((X - xm) < 400) { b.melding('fout', 'Vleugels te kort: maak de tafel langer of het zaagvak smaller.'); b.afbreken(); return; }
    const poot = '45x70', reg = '45x95', pl = '45x145';
    const yv = -D / 2, ya = D / 2;
    const potenX = [-X, -xm - 45, xm, X - 45];             // linkerkant van elke poot
    for (const x0 of potenX) for (const y0 of [yv, ya - 70]) b.blok({ naam: 'Poot', doorsnede: poot, min: [x0, y0, 0], max: [x0 + 45, y0 + 70, H - tb] });
    // dwarsregels (in de diepte) tussen voor- en achterpoot; bij het zaagvak een extra lagere regel binnen het vak
    for (const [i, x0] of potenX.entries()) {
      for (const [z, naam] of /** @type {[number, string][]} */ ([[H - tb - 95, 'Dwarsregel vleugel'], [150, 'Dwarsregel onder']])) {
        b.blok({ naam, doorsnede: reg, min: [x0, yv + 70, z], max: [x0 + 45, ya - 70, z + 95] });
        for (const [y, d] of [[yv, 1], [ya, -1]]) b.schroef({ pos: [x0 + 22.5, y, z + 47.5], dir: [0, d, 0], door: 70, ontvang: D - 140, inslag: 80, type: 'konstruktionsskruv6', label: 'poot–dwarsregel' });
      }
      if (i === 1 || i === 2) {
        const xx = i === 1 ? x0 + 45 : x0 - 45, z = zp - tb - 95;
        b.blok({ naam: 'Dwarsregel zaagvak', doorsnede: reg, min: [xx, yv, z], max: [xx + 45, ya, z + 95] });
        for (const y of [yv + 35, ya - 35]) b.schroef({ paar: true, pos: [i === 1 ? xx + 45 : xx, y, z + 47.5], dir: [i === 1 ? -1 : 1, 0, 0], door: 45, ontvang: 45, inslag: 35, type: 'konstruktionsskruv5', label: 'dwarsregel zaagvak–poot' });
      }
    }
    // langsregels voor/achter onder de vleugels (stijfheid)
    for (const [a, c] of [[-X + 45, -xm - 45], [xm + 45, X - 45]]) for (const y0 of [yv, ya - 45]) {
      b.blok({ naam: 'Langsregel', doorsnede: reg, min: [a, y0, H - tb - 95], max: [c, y0 + 45, H - tb] });
      for (const [x, d] of [[a - 45, 1], [c + 45, -1]]) for (const z of [H - tb - 70, H - tb - 25]) b.schroef({ pos: [x, y0 + 22.5, z], dir: [d, 0, 0], door: 45, ontvang: c - a, inslag: 80, type: 'konstruktionsskruv6', label: 'poot–langsregel' });
    }
    // bladen: vleugels en verlaagd platform, planken 45×145 in de lengte
    for (const [a, c, z, naam] of /** @type {[number, number, number, string][]} */ ([[-X, -xm, H - tb, 'Vleugelplank'], [xm, X, H - tb, 'Vleugelplank'], [-xm, xm, zp - tb, 'Platformplank']])) {
      for (const [y0, y1] of gelijkePlanken(yv, ya, 145, 3)) {
        b.blok({ naam, zicht: 'boven', doorsnede: pl, min: [a, y0, z], max: [c, y1, z + tb], rip: ripMaat(y1 - y0, 145), ripSneden: 1 });
        const xsch = naam === 'Platformplank' ? [a + 22.5, c - 22.5] : a < 0 ? [-X + 22.5, -xm - 22.5] : [xm + 22.5, X - 22.5];
        for (const x of xsch) for (const dx of [-11, 11]) b.schroef({ vanAchter: true, pos: [x + dx, Math.min(Math.max((y0 + y1) / 2, yv + 70 + 12), ya - 70 - 12), z + tb], dir: [0, 0, -1], door: tb, ontvang: 95, inslag: 50, type: 'konstruktionsskruv5', label: 'plank–dwarsregel' });
      }
    }
    // onderplank over de hele lengte
    for (const [y0, y1] of gelijkePlanken(yv + 70, ya - 70, 145, 10)) {
      // onderplanken liggen op de onderste dwarsregels (tot over de regels heen)
      for (const [a, c] of [[-X, -xm], [xm, X]]) {
        b.blok({ naam: 'Onderplank', zicht: 'boven', doorsnede: pl, min: [a, y0, 245], max: [c, y1, 290], rip: ripMaat(y1 - y0, 145), ripSneden: 1 });
        for (const x of [a + 22.5, c - 22.5]) for (const dy of (y1 - y0 >= 70 ? [-0.25, 0.25] : [0])) b.schroef({ vanAchter: true, pos: [x, (y0 + y1) / 2 + dy * (y1 - y0), 290], dir: [0, 0, -1], door: 45, ontvang: 95, inslag: 50, type: 'konstruktionsskruv5', label: 'onderplank–dwarsregel' });
      }
    }
    b.buiging({ naam: 'Vleugelplank (plank + leunen 40 kg)', L: X - xm - 45, t: tb, w: 145, n: 2, P: 400 });
    b.buiging({ naam: 'Platformplank (zaag 25 kg)', L: Wz, t: tb, w: 145, n: 2, P: 250 });
    b.melding('info', `Zet de zaag op het platform met 4 schroeven; de zaagtafel komt dan precies op ${H} mm, gelijk met de vleugels. Een aanslaglat met maatlint op een vleugel maakt het af.`);
    b.maat('voor', [-X, 0, H], [X, 0, H], 'h', 'boven', 0);
    b.maat('voor', [-xm, 0, zp], [xm, 0, zp], 'h', 'boven', 1);
    b.maat('voor', [-X, 0, 0], [-X, 0, H], 'v', 'links', 0);
    b.maat('voor', [xm, 0, zp], [xm, 0, H], 'v', 'rechts', 0);
    b.infoRegel('Zaagvak', `${Wz} mm breed, ${p.zaagHoogte} mm verlaagd`);
    b.stap('Zaag poten, regels en planken (zaaglijst). Meet eerst je afkortzaag: hoogte van de voet tot de zaagtafel.');
    b.stap('Maak vier potenparen met dwarsregels (bij het zaagvak ook de lagere dwarsregel) en verbind ze met de langsregels.');
    b.stap('Schroef de vleugelplanken en de platformplanken op de dwarsregels; leg de onderplanken.');
    b.stap('Zet de zaag vast, controleer met een rei dat zaagtafel en vleugels gelijk liggen (onderleggen indien nodig).');
  },
};

/** De ontwerpen in dit bestand (voor het register in index.js). */

export const ontwerpen = [zaagbok, afkortzaagtafel];
