// Tuinopslag: fietsenrek, houtopslag (vedförråd) en kano-/kajakrek.
import { verdeelPlanken } from '../bouwstenen/verdeel.js';
import { dakbedekking, dakbeschot, druiprand } from '../bouwstenen/dak.js';
import { parseMaat } from '../kern/catalogus.js';
import { norm, rad } from '../kern/geo.js';
import { assen, hoekklos, schuinVlak } from '../bouwstenen/basis.js';
import { korbeel } from '../bouwstenen/schoor.js';
import { HOUT_BUITEN, HOUT_BUITEN_PANEL, afwerkingParameter, bevMatParameter, getal, houtsoortParameter } from '../bouwstenen/parameters.js';
import { ballast, CP, uplift } from '../kern/loads.js';

// ===================================================================== fietsenrek
export const fietsenrek = { // #37
  id: 'fietsenrek', naam: 'Fietsenrek', sv: 'Cykelställ', categorie: 'Tuin & terras', buiten: true,
  beschrijving: 'Vrijstaand rek: wielgleuven op de vloer en een achterregel op ± 40 cm waar het voorwiel tegenaan rust, op palen met schoren.',
  parameters: [
    { id: 'fietsen', label: 'Aantal fietsen', groep: 'Afmetingen', type: 'getal', min: 1, max: 8, stap: 1, standaard: 3 },
    { id: 'afstand', label: 'Hart-op-hart', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 350, max: 600, stap: 10, standaard: 400, hint: 'met stuur naast elkaar: ± 400; afwisselend hoog/laag: 350' },
    { id: 'gleuf', label: 'Breedte wielgleuf', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 45, max: 80, stap: 5, standaard: 60, hint: 'mountainbike 70–80' },
    { id: 'hoogte', label: 'Hoogte achterregel', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 300, max: 550, stap: 10, standaard: 400, hint: 'kinderfietsen ± 300' },
    houtsoortParameter(HOUT_BUITEN), bevMatParameter('varmforzinkad'),
    afwerkingParameter('geen'),
  ],
  groepen: (p) => HOUT_BUITEN[p.materiaal].groepen,
  bouw(p, b) {
    const n = p.fietsen, a = p.afstand, g = p.gleuf, H = p.hoogte;
    const L = (n - 1) * a + 2 * (g / 2 + 45) + 2 * 160;   // buitenkant eindregels
    const rail = '45x95', wang = '45x145';
    const yF = -180, yB = 180;                             // hart onderregels
    const R = 220, h45 = 95 * Math.SQRT2;                  // schoor achter de paal
    const yP0 = yB - 47.5, yP1 = yB + 47.5;                // paal staat op de achterste onderregel-lijn
    // eindregels (dwars) met de onderregels ertussen
    for (const s of [1, -1]) {
      const x0 = s > 0 ? L / 2 - 45 : -L / 2;
      b.blok({ naam: 'Eindregel', doorsnede: rail, afschuin: { richting: [0, 0, 1], maat: 30 },  min: [x0, yF - 47.5, 0], max: [x0 + 45, yP1 + R, 95], opmerking: 'achterste hoek schuin of rond afwerken' });
      // hoekklos naast elke onderregel, tegen de binnenkant van de eindregel (geen koppen aan de kopse kant)
      for (const [y, e] of [[yF, 1], [yB, -1]]) hoekklos(assen(b), { van: [s * (L / 2 - 90), y + e * 47.5, 0], tot: [s * (L / 2 - 45), y + e * 92.5, 45], doelen: [{ dir: [s, 0, 0], dikte: 45, label: 'klos–eindregel' }, { dir: [0, -e, 0], dikte: 95, label: 'klos–onderregel' }] });
      // paal náást de eindregel (buitenkant), vanaf de grond, met 2 slotbouten – geen lange schroef in de kopse kant
      // (rugleuning-les); de schoor ligt in het vlak van de paal en is aangeplat tegen de eindregel
      const xp = s > 0 ? L / 2 : -L / 2 - 45, xBuiten = s > 0 ? xp + 45 : xp;
      b.blok({ naam: 'Paal', doorsnede: rail, min: [xp, yP0, 0], max: [xp + 45, yP1, H], opmerking: 'naast de eindregel, met 2 slotbouten' });
      for (const z of [45, 75]) b.bout({ pos: [xBuiten, yB, z], dir: [-s, 0, 0], klem: 90, d: 10, label: 'paal–eindregel' });
      korbeel(b, { naam: 'Schoor', maat: rail, hoek: [xp, yP1, 0], paal: [0, 0, 1], balk: [0, 1, 0], r: R, n: [1, 0, 0], opmerking: 'één uiteinde verticaal (tegen de paal), één horizontaal (op de grond); aangeplat tegen de eindregel' });
      b.schroef({ pos: [xp + 22.5, yP1 + 20, R - h45 / 2 - 10], dir: [0, -1, 0], door: 30, ontvang: 95, inslag: 50, type: 'konstruktionsskruv6', label: 'schoor–paal' });
      for (const [y, z] of [[yP1 + 150, 35], [yP1 + 110, 60]]) b.schroef({ pos: [xBuiten, y, z], dir: [-s, 0, 0], door: 45, ontvang: 45, inslag: 35, type: 'konstruktionsskruv5', label: 'schoor–eindregel (aangeplat)' });
    }
    // onderregels (langs) tussen de eindregels, plat
    for (const y of [yF, yB]) b.blok({ naam: 'Onderregel', doorsnede: rail, min: [-L / 2 + 45, y - 47.5, 0], max: [L / 2 - 45, y + 47.5, 45], opmerking: 'plat' });
    // achterregel tegen de voorkant van de palen
    const yR0 = yP0 - 45;
    b.blok({ naam: 'Achterregel', doorsnede: rail, min: [-L / 2 - 45, yR0, H - 95], max: [L / 2 + 45, yP0, H], opmerking: 'bovenkanten afronden' });
    for (const s of [1, -1]) for (const dz of [-25, 25]) b.schroef({ pos: [s * (L / 2 + 22.5), yR0, H - 47.5 + dz], dir: [0, 1, 0], door: 45, ontvang: 95, inslag: 70, type: 'konstruktionsskruv6', label: 'achterregel–paal' });
    // wangen (wielgleuven) op de onderregels
    for (let i = 0; i < n; i++) {
      const xc = -((n - 1) * a) / 2 + i * a;
      for (const e of [1, -1]) {
        const x0 = e > 0 ? xc + g / 2 : xc - g / 2 - 45;
        b.blok({ naam: 'Wang', doorsnede: wang, min: [x0, -260, 45], max: [x0 + 45, 220, 190], opmerking: 'voorste bovenhoek ruim afronden (R 60)' });
        for (const y of [yF, yB]) b.schroef({ paar: true, pos: [x0 + 22.5, y, 0], dir: [0, 0, 1], door: 45, ontvang: 145, inslag: 60, type: 'konstruktionsskruv6', label: 'onderregel–wang (van onderaf)' });
      }
    }
    b.buiging({ naam: 'Achterregel (fiets leunt, 30 kg)', L: L + 45, t: 45, w: 95, n: 1, P: 300 });
    b.maat('voor', [-L / 2 - 45, 0, 0], [L / 2 + 45, 0, 0], 'h', 'onder', 0);
    b.maat('voor', [-L / 2 - 45, 0, 0], [-L / 2 - 45, 0, H], 'v', 'links', 0);
    b.maat('zij', [0, yF - 47.5, 0], [0, yP1 + R, 0], 'h', 'onder', 0);
    b.maat('zij', [0, -260, 190], [0, 220, 190], 'h', 'boven', 0);
    b.infoRegel('Buitenmaat', `${Math.round(L + 90)} × ${Math.round(yP1 + R - (yF - 47.5))} × ${H} mm`);
    b.infoRegel('Plaatsen', `${n} fietsen, hart-op-hart ${a} mm, gleuf ${g} mm`);
    b.stap('Zaag eindregels, onderregels, palen, schoren, achterregel en wangen; rond de voorste bovenhoek van de wangen ruim af (decoupeerzaag) en schuur alle randen.');
    b.stap('Schroef de onderregels tussen de eindregels (2 constructieschroeven per eind) en controleer de diagonalen.');
    b.stap('Zet de palen buiten tegen de eindregels (boor Ø11, 2 slotbouten M10) en schroef de schoren erachter: tegen de paal en aangeplat tegen de eindregel.');
    b.stap('Schroef de achterregel tegen de voorkant van de palen.');
    b.stap(`Teken de gleuven af (${g} mm, hart-op-hart ${a} mm) en schroef de wangen van onderaf door de onderregels.`);
  },
};
// ===================================================================== houtopslag
export const houtopslag = { // #27
  id: 'houtopslag', naam: 'Houtopslag (vedförråd)', sv: 'Vedförråd', categorie: 'Tuin & terras', buiten: true,
  beschrijving: 'Overdekte opslag voor haardhout met lessenaarsdak, open voorkant, latten achter en aan de zijkanten voor ventilatie, en een vloer met spleten. Sneeuwlast instelbaar per regio.',
  parameters: [
    { id: 'lengte', label: 'Lengte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 1000, max: 3600, stap: 50, standaard: 2000 },
    { id: 'diepte', label: 'Diepte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 500, max: 1200, stap: 10, standaard: 800, hint: 'haardhout 30–50 cm: diepte 600–900' },
    { id: 'hoogte', label: 'Hoogte voorkant', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 1200, max: 2200, stap: 10, standaard: 1800 },
    { id: 'helling', label: 'Dakhelling', groep: 'Afmetingen', type: 'getal', eenheid: '°', min: 5, max: 20, stap: 1, standaard: 10 },
    { id: 'sneeuw', label: 'Sneeuwlast', groep: 'Afmetingen', type: 'getal', eenheid: 'kN/m²', min: 1, max: 5.5, stap: 0.5, standaard: 2.5, hint: 'Zuid-Zweden 1,5–2,5 · Midden 2,5–3,5 · Noorden 3,5–5,5 (Boverket)' },
    { id: 'zijwanden', label: 'Zijwanden van latten', groep: 'Afmetingen', type: 'vink', standaard: true },
    houtsoortParameter(HOUT_BUITEN), bevMatParameter('varmforzinkad'),
    afwerkingParameter('geen'),
  ],
  groepen: (p) => HOUT_BUITEN[p.materiaal].groepen,
  bouw(p, b) {
    const L = p.lengte, D = p.diepte, Hv = p.hoogte;
    const paal = '70x70', pw = 70, bovenbalk = '45x145', spoor = '45x95', vloerbalk = '45x95';
    const th = rad(p.helling), tt = Math.tan(th), ct = Math.cos(th), st = Math.sin(th);
    const y0 = -D / 2, y1 = D / 2;
    const zBV = Hv - 95 / ct - 22;                          // bovenkant voorste bovenbalk (onder spoor + dakbeschot)
    // bovenbalken tegen de binnenkant van de palen, met 2 slotbouten per paal (geen hoekijzers – hoekijzer-les 2);
    // de sporen rusten op de achterkant van de voorbalk en de achterkant van de achterbalk
    const yBV = y0 + 70, yBA = y1 - 70 - 45;                 // voorkant van de bovenbalken (palen 70 diep)
    const zOnder = (y) => zBV - (y - (yBV + 45)) * tt;       // onderkant spoor
    const zBA = zOnder(yBA + 45);                            // bovenkant achterste bovenbalk
    if (zBA - 145 < 600) { b.melding('fout', 'Te laag voor deze diepte en dakhelling.'); b.afbreken(); return; }
    const nVeld = Math.max(1, Math.ceil((L - 2 * pw) / 1600));
    const xs = Array.from({ length: nVeld + 1 }, (_, i) => -L / 2 + (i * (L - pw)) / nVeld); // linkerkant palen
    // palen
    // palen tot onder de sporen (bovenkant waterpas, raakt het spoor aan de achterkant van de paal)
    for (const x0 of xs) for (const [ya, zTop, naam] of /** @type {[number, number, string][]} */ ([[y0, zOnder(y0 + pw), 'Paal voor'], [y1 - pw, zOnder(y1), 'Paal achter']])) {
      b.blok({ naam, doorsnede: paal, min: [x0, ya, 0], max: [x0 + pw, ya + pw, zTop] });
    }
    // bovenbalken (staand) tegen de binnenkant van de palen, 2 slotbouten M10 per paal
    for (const [ya, zTop, naam, yPaal, dir] of /** @type {[number, number, string, number, number][]} */ ([[yBV, zBV, 'Bovenbalk voor', y0, 1], [yBA, zBA, 'Bovenbalk achter', y1, -1]])) {
      b.blok({ naam, doorsnede: bovenbalk, afschuin: { richting: [0, 0, -1], maat: 40 }, min: [-L / 2 - 60, ya, zTop - 145], max: [L / 2 + 60, ya + 45, zTop], opmerking: '60 mm voorbij de hoekpalen, onderhoek 45° afgeschuind' });
      const zPaal = zOnder(dir > 0 ? y0 + pw : y1);
      for (const x0 of xs) for (const z of [Math.min(zTop, zPaal) - 45, zTop - 105]) b.bout({ pos: [x0 + pw / 2, yPaal, z], dir: [0, dir, 0], klem: pw + 45, d: 10, label: 'paal–bovenbalk' });
    }
    // vloer: vloerbalken tussen de palen (per veld) + latten met ventilatiespleet
    for (let v = 0; v < nVeld; v++) {
      const xa = xs[v] + pw, xb = xs[v + 1];
      for (const [ya, s] of [[y0, 1], [y1 - 45, -1]]) {
        b.blok({ naam: 'Vloerbalk', doorsnede: vloerbalk, min: [xa, ya, 0], max: [xb, ya + 45, 95] });
        for (const [x, d] of [[xa - pw, 1], [xb + pw, -1]]) b.schroef({ pos: [x, ya + 22.5, 47.5], dir: [d, 0, 0], door: pw, ontvang: 80, inslag: 60, type: 'konstruktionsskruv6', label: 'paal–vloerbalk' });
        void s;
      }
      const lat = '28x120', w = 120, gap = 15;
      for (const q of verdeelPlanken(xa, xb, w, gap)) {
        const x0 = q.a0, wq = q.a1 - q.a0;
        b.blok({ naam: 'Vloerlat', doorsnede: lat, groepen: ['trall', 'tryckimpregnerat', 'panel'], rip: q.rip, ripSneden: 1, min: [x0, y0, 95], max: [x0 + wq, y1, 123] });
        for (const yy of [y0 + 22.5, y1 - 22.5]) b.schroef({ vanAchter: true, pos: [x0 + wq / 2, yy, 123], dir: [0, 0, -1], door: 28, ontvang: 95, type: 'trallskruv', label: 'vloerlat–vloerbalk' });
      }
    }
    // sporen: schuin, rusten op de achterhoek van voor- en achterbalk
    const yv = y0 - 150, ya = y1 + 100, hv = 95 / ct;
    const nSp = Math.max(2, Math.ceil(L / 600) + 1);
    const spX = Array.from({ length: nSp }, (_, i) => -L / 2 + (i * (L - 45)) / (nSp - 1));
    for (const x0 of spX) {
      const poly = [[x0, yv, zOnder(yv)], [x0, ya, zOnder(ya)], [x0, ya, zOnder(ya) + hv], [x0, yv, zOnder(yv) + hv]];
      b.deel({ naam: 'Spoor (dakbalk)', doorsnede: spoor, poly, n: [1, 0, 0], as: norm([0, 1, -tt]), lengte: (ya - yv) / ct + 95 * tt, hoekA: p.helling, hoekB: p.helling, opmerking: 'uiteinden verticaal in het werk (parallel)' });
      for (const [yy, zz] of [[yBV + 38, zOnder(yBV + 38)], [yBA + 38, zOnder(yBA + 38)]]) b.schroef({ pos: [x0 + 22.5, yy, zz + hv], dir: [0, 0, -1], door: hv, ontvang: 145, inslag: 45, type: 'konstruktionsskruv6', label: 'spoor–bovenbalk' });
    }
    // dakbeschot (råspont/panel) langs X op de sporen, in het schuine vlak
    const dak = '22x120', { t: td, w: wd } = parseMaat(dak);
    const dir = [0, ct, -st], nrm = [0, st, ct];              // langs de helling omlaag-naar-achter, normaal omhoog
    const sLen = (ya - yv) / ct;
    const nD = Math.ceil(sLen / wd);
    const P0 = [0, yv, zOnder(yv) + hv];                      // bovenkant spoor aan de voorkant
    const Q = schuinVlak(P0, dir), Qh = schuinVlak(P0, dir, nrm);
    const rijen = [];
    for (let i = 0; i < nD; i++) {
      const sa = i * wd, se = Math.min(sLen, sa + wd);
      const rip = se - sa < wd - 0.01 ? se - sa : undefined;
      if (rip === undefined || rip >= 20) rijen.push({ a0: sa, a1: se, rip });
    }
    dakbeschot(b, Q, { rijen, x0: -L / 2 - 100, x1: L / 2 + 100, n: nrm, deel: { naam: 'Dakbeschot', doorsnede: dak, groepen: ['panel', 'trall', 'tryckimpregnerat'] },
      bevestig: (sm) => { for (const x0 of spX) b.schroef({ paar: true, pos: Qh(sm, x0 + 22.5, td), dir: [0, -st, -ct], door: td, ontvang: 95, type: 'konstruktionsskruv5', label: 'dakbeschot–spoor' }); } });
    // dakleer (ytpapp) over het beschot (± 4 kg/m²) en een druiprand rondom (water druipt vrij van het hout af)
    const dakM2 = dakbedekking(b, Qh, { soort: 'ytpapp', s0: -10, s1: sLen + 10, x0: -L / 2 - 110, x1: L / 2 + 110, h: td, n: nrm, m2: ((L + 200) * sLen) / 1e6, artikelen: true });
    druiprand(b, Qh, { s0: 0, s1: sLen, x0: -L / 2 - 100, x1: L / 2 + 100, hTop: td + 3, flap: 45, randen: ['begin', 'eind', 'links', 'rechts'], dir });
    b.infoRegel('Dakbedekking', `± ${dakM2.toFixed(1).replace('.', ',')} m² dakleer (ytpapp) met druiprand rondom`);
    // achterwand en zijwanden: liggende latten 28×70 met 25 mm spleet
    const latW = '28x70', gapW = 25;
    const wand = (naam, maak) => { for (let z = 150; z + 70 < zBA - 160; z += 70 + gapW) maak(z); void naam; };
    wand('achter', (z) => {
      b.blok({ naam: 'Wandlat achter', doorsnede: latW, groepen: ['tryckimpregnerat', 'trall', 'panel'], min: [-L / 2, y1, z], max: [L / 2, y1 + 28, z + 70] });
      for (const x0 of xs) b.schroef({ paar: true, pos: [x0 + pw / 2, y1 + 28, z + 35], dir: [0, -1, 0], door: 28, ontvang: pw, type: 'trallskruv', label: 'wandlat–paal' });
    });
    if (p.zijwanden) for (const s of [1, -1]) wand('zij', (z) => {
      const x0 = s > 0 ? L / 2 : -L / 2 - 28;
      b.blok({ naam: 'Wandlat zij', doorsnede: latW, groepen: ['tryckimpregnerat', 'trall', 'panel'], min: [x0, y0, z], max: [x0 + 28, y1, z + 70] });
      for (const yy of [y0 + pw / 2, y1 - pw / 2]) b.schroef({ paar: true, pos: [s > 0 ? x0 + 28 : x0, yy, z + 35], dir: [-s, 0, 0], door: 28, ontvang: pw, type: 'trallskruv', label: 'wandlat–paal' });
    });
    // sterkte met sneeuwlast
    const q = p.sneeuw * 1000 / 1e6;                         // N/mm²
    const sSp = (L - 45) / (nSp - 1);
    const spanSp = D - 45;
    b.buiging({ naam: `Spoor (sneeuw ${p.sneeuw} kN/m²)`, L: spanSp, t: 95, w: 45, n: 1, P: 0.625 * q * sSp * spanSp * 1.5 / 1.5, duration: 'medium', serviceClass: 2, consequence: 'high' });
    b.buiging({ naam: `Dakbeschot (sneeuw, tussen sporen)`, L: sSp, t: td, w: wd, n: 1, P: 0.625 * q * wd * sSp, duration: 'medium', serviceClass: 2, consequence: 'high' });
    const veld = (L - pw) / nVeld;
    b.buiging({ naam: 'Bovenbalk voor (halve dak + sneeuw)', L: veld, t: 145, w: 45, n: 1, P: 0.625 * q * (D / 2 + 150) * veld, duration: 'medium', serviceClass: 2, consequence: 'high' });
    const up = uplift({ qp: 0.75, cp: CP.canopy, area: dakM2 / (2 * xs.length), g: 0.2 });
    b.infoRegel('Opwaaien', `wind onder het dak trekt ${up.toFixed(1).replace('.', ',')} kN aan elke paal: poer met grond erop minstens ${ballast(up)} kg, of een grondschroef die dat houdt`);
    b.melding('info', 'Zet de palen op betonpoeren of grondschroeven (niet direct in de grond) en schoor de voorkant tijdelijk tot het dak erop zit.');

    b.maat('voor', [-L / 2, 0, 0], [L / 2, 0, 0], 'h', 'onder', 0);
    b.maat('zij', [0, yv, 0], [0, ya, 0], 'h', 'onder', 0);
    b.maat('zij', [0, yv, 0], [0, yv, zOnder(yv) + hv + td], 'v', 'links', 0);
    b.tekst('zij', [0, 0, zBV + 150], `${p.helling}°`);
    b.infoRegel('Buitenmaat (L × D × H)', `${L + 200} × ${Math.round(ya - yv)} × ${Math.round(zOnder(yv) + hv + td)} mm`);
    b.infoRegel('Inhoud', `± ${(((L - 2 * pw) * (D - 90) * (zBA - 300)) / 1e9).toFixed(1).replace('.', ',')} m³ gestapeld hout`);
    b.stap('Zet de palen waterpas op poeren of grondschroeven; voorpalen hoger dan achterpalen (zie tekening).');
    b.stap('Zet de bovenbalken tegen de binnenkant van de palen (zie tekening voor de hoogte), boor door paal en balk en zet ze vast met 2 slotbouten M10 per paal.');
    b.stap('Schroef de vloerbalken tussen de palen en leg de vloerlatten met 15 mm spleet.');
    b.stap('Zaag de sporen met verticale uiteinden onder de dakhelling en schroef ze op de bovenbalken (om de ± 600 mm).');
    b.stap('Schroef het dakbeschot op de sporen. Spijker eerst de druiprand langs de randen, leg dan het dakleer (vanaf de lage kant, 10 cm overlap) erover en nagel het vast.');
    b.stap('Schroef de wandlatten met 25 mm spleet aan de achter- (en zij)kant – ventilatie houdt het hout droog.');
  },
};
// ===================================================================== kano-/kajakrek
export const kanorek = { // #40
  id: 'kanorek', naam: 'Kano-/kajakrek', sv: 'Kajakställ', categorie: 'Tuin & terras', buiten: true,
  beschrijving: 'Vrijstaand rek van twee A-frames met draagarmen aan beide kanten (2 boten per niveau) en een nokbalk. Armen bekleden met oude vloerbedekking of schuim.',
  parameters: [
    { id: 'afstand', label: 'Afstand A-frames', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 1000, max: 2400, stap: 50, standaard: 1600, hint: '± 1/3 van de bootlengte' },
    { id: 'hoogte', label: 'Hoogte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 1200, max: 2200, stap: 50, standaard: 1700 },
    { id: 'niveaus', label: 'Niveaus', groep: 'Afmetingen', type: 'getal', min: 1, max: 3, stap: 1, standaard: 2 },
    { id: 'uitsteek', label: 'Lengte arm (voorbij de poot)', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 400, max: 700, stap: 10, standaard: 550, hint: 'kajak ± 600 breed, kano ± 900' },
    houtsoortParameter(HOUT_BUITEN_PANEL), bevMatParameter('varmforzinkad'),
    afwerkingParameter('geen'),
  ],
  groepen: (p) => HOUT_BUITEN_PANEL[p.materiaal].groepen,
  bouw(p, b) {
    const Lr = p.afstand, H = p.hoogte, poot = '45x95', arm = '45x95', nok = '45x145';
    const a = rad(15), ta = Math.tan(a), ca = Math.cos(a);
    const d = 95 / (2 * ca), yT = d, yF = yT + H * ta;
    const yc = (z) => yF + (yT - yF) * (z / H);
    const zArm = Array.from({ length: p.niveaus }, (_, i) => H - 300 - i * 450);
    if (zArm[zArm.length - 1] < 350) { b.melding('fout', 'Te veel niveaus voor deze hoogte (450 mm tussen de armen).'); b.afbreken(); return; }
    for (const s of [1, -1]) {
      const x0 = s > 0 ? Lr / 2 - 45 : -Lr / 2;            // poten
      const xa = s > 0 ? Lr / 2 : -Lr / 2 - 45;            // armen aan de buitenkant
      for (const sy of [1, -1]) {
        const poly = [[x0, sy * (yF + d), 0], [x0, sy * (yF - d), 0], [x0, sy * (yT - d), H], [x0, sy * (yT + d), H]];
        b.deel({ naam: 'Poot', doorsnede: poot, poly, n: [1, 0, 0], as: norm([0, sy * (yT - yF), H]), lengte: H / ca + 95 * ta, hoekA: 15, hoekB: 15, opmerking: 'beide uiteinden parallel, horizontaal in het werk' });
      }
      for (const z0 of zArm) {
        const e = yc(z0) + d + p.uitsteek;
        // arm met schuin afgezaagde onderhoeken aan de uiteinden
        b.deel({ naam: 'Draagarm', doorsnede: arm, poly: [[xa, -e, z0 + 45], [xa, -e + 50, z0], [xa, e - 50, z0], [xa, e, z0 + 45], [xa, e, z0 + 95], [xa, -e, z0 + 95]], n: [1, 0, 0], as: [0, 1, 0], lengte: 2 * e, opmerking: 'onderhoeken schuin, bovenkant afronden' });
        for (const sy of [1, -1]) for (const dz of [25, 70]) b.bout({ pos: [s * (Lr / 2 + 45), sy * yc(z0 + dz), z0 + dz], dir: [-s, 0, 0], klem: 90, d: 10, label: 'arm–poot' });
        // stopklos op het uiteinde
        for (const sy of [1, -1]) {
          b.blok({ naam: 'Stopklos', doorsnede: '45x45', afschuin: { richting: [0, 0, 1], maat: 10 },  min: [xa, sy > 0 ? e - 45 : -e, z0 + 95], max: [xa + 45, sy > 0 ? e : -e + 45, z0 + 140], opmerking: 'afronden' });
          b.schroef({ pos: [xa + 22.5, sy * (e - 22.5), z0 + 140], dir: [0, 0, -1], door: 45, ontvang: 95, inslag: 50, type: 'konstruktionsskruv6', label: 'stopklos–arm' });
        }
      }
    }
    // nokbalk op de toppen, uiteinden schuin
    const Xn = Lr / 2 + 45 + 120;
    b.deel({ naam: 'Nokbalk', doorsnede: nok, poly: [[-Xn + 80, -22.5, H], [Xn - 80, -22.5, H], [Xn, -22.5, H + 80], [Xn, -22.5, H + 145], [-Xn, -22.5, H + 145], [-Xn, -22.5, H + 80]], n: [0, 1, 0], as: [1, 0, 0], lengte: 2 * Xn, opmerking: 'onderhoeken van de uiteinden schuin afzagen' });
    for (const s of [1, -1]) for (const sy of [1, -1]) b.beslag({ id: 'vinkel70', pos: [s * (Lr / 2 - 22.5), sy * 22.5, H + 20], n: [0, sy, 0], as: [0, 0, 1], maat: [70, 40, 3], label: 'hoekijzer 70', toelichting: 'nokbalk op de poten (2 per A-frame)' });
    for (const s of [1, -1]) for (const sy of [1, -1]) b.schroef({ pos: [s * (Lr / 2 - 22.5), sy * 15, H + 145], dir: [0, 0, -1], door: 145, ontvang: 300, inslag: 80, type: 'konstruktionsskruv6', label: 'nokbalk–poot' });
    // langsregels laag tussen de A-frames (stijfheid in de lengte)
    const zl = 300;
    for (const sy of [1, -1]) {
      const y = sy * yc(zl + 47.5);
      b.blok({ naam: 'Langsregel', doorsnede: '45x95', min: [-Lr / 2 + 45, y - 22.5, zl], max: [Lr / 2 - 45, y + 22.5, zl + 95] });
      for (const s of [1, -1]) for (const dz of [25, 70]) b.schroef({ pos: [s * Lr / 2, y, zl + dz], dir: [-s, 0, 0], door: 45, ontvang: 300, inslag: 80, type: 'konstruktionsskruv6', label: 'poot–langsregel' });
    }
    b.buiging({ naam: 'Draagarm (boot 30 kg per kant)', L: p.uitsteek + d, t: 95, w: 45, n: 1, P: 1.5 * 150, soort: 'uitkraging', duration: 'long', consequence: 'high' });
    const armLast = yc(zArm[0]) + d + p.uitsteek / 2 - (yF + d);   // boot buiten de voet?
    if (armLast > 0) b.kantel({ naam: 'boot aan één kant op het bovenste niveau', P: 300, armLast, armGewicht: yF + d, extraKg: 0, advies: 'Grotere spreiding, kortere armen of het rek verankeren.' });
    b.melding('info', 'Bekleed de armen met oude vloerbedekking, pijpisolatie of schuim zodat de boot niet beschadigt. Leg kajaks met de romp naar boven of op hun zij.');
    b.maat('voor', [-Xn, 0, H + 145], [Xn, 0, H + 145], 'h', 'boven', 0);
    b.maat('voor', [-Lr / 2, 0, 0], [Lr / 2, 0, 0], 'h', 'onder', 0);
    b.maat('voor', [-Lr / 2, 0, 0], [-Lr / 2, 0, H + 145], 'v', 'links', 0);
    b.maat('zij', [0, -(yF + d), 0], [0, yF + d, 0], 'h', 'onder', 0);
    const e0 = yc(zArm[0]) + d + p.uitsteek;
    b.maat('zij', [0, -e0, zArm[0] + 95], [0, e0, zArm[0] + 95], 'h', 'boven', 0);
    b.infoRegel('Buitenmaat', `${Math.round(2 * Xn)} × ${Math.round(2 * Math.max(e0, yF + d))} × ${H + 145} mm`);
    b.infoRegel('Plaatsen', `${2 * p.niveaus} boten (2 per niveau)`);
    b.stap('Zaag de poten (beide uiteinden 15°), draagarmen (onderhoeken schuin), stopklossen, langsregels en nokbalk.');
    b.stap('Leg per A-frame twee poten op de grond, leg de draagarmen erop op de juiste hoogte en boor Ø11 voor de slotbouten (2 per kruising).');
    b.stap('Zet de A-frames overeind, schroef de langsregels ertussen en zet de nokbalk op de toppen (schroeven + hoekbeslag).');
    b.stap('Schroef de stopklossen op de armen en bekleed de armen.');
  },
};

/** De ontwerpen in dit bestand (voor het register in index.js). */

/** De ontwerpen in dit bestand (voor het register in index.js). */
export const ontwerpen = [fietsenrek, houtopslag, kanorek];
