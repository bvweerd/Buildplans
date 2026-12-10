// Boomrondbank: zeshoekige bank rond een boom.
//  - 6 hoekframes: radiale regel 45x145 onder de zitting (precies onder de verstekvoeg), met twee
//    poten 45x95 ertegen (2 slotbouten per poot)
//  - zitplanken evenwijdig aan de zijden, beide uiteinden 30° verstek; de verstekken van twee
//    segmenten vallen samen op de regel; van onderaf door de regel geschroefd
import { parseMaat } from '../kern/catalogus.js';
import { verdeling, assen, hoekbalkje, HOEKBALKJE } from '../bouwstenen/basis.js';
import { rad, norm } from '../kern/geo.js';
import { HOUT_BUITEN, afwerkingParameter, bevMatParameter, houtsoortParameter, schroefType } from '../bouwstenen/parameters.js';


export default {
  id: 'boomrondbank', naam: 'Boomrondbank (zeshoekig)', sv: 'Trädbänk / runt träd', categorie: 'Tuin & terras', buiten: true,
  beschrijving: 'Zeshoekige bank rond een boom: zitplanken met verstek op zes hoekframes, eventueel met een rugleuning aan de binnenkant (rug naar de stam). Laat genoeg ruimte voor de groei van de stam.',
  parameters: [
    { id: 'binnen', label: 'Vrije ruimte voor de stam', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 400, max: 1200, stap: 10, standaard: 700, hint: 'tussen de zijden (met leuning: tussen de leuningen); stam + ± 15 cm groeiruimte rondom' },
    { id: 'zitdiepte', label: 'Zitdiepte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 350, max: 550, stap: 10, standaard: 430 },
    { id: 'zithoogte', label: 'Zithoogte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 380, max: 480, stap: 10, standaard: 450 },
    { id: 'rugleuning', label: 'Rugleuning (binnenkant, rug naar de boom)', groep: 'Afmetingen', type: 'vink', standaard: false },
    { id: 'rughoek', label: 'Rughoek', groep: 'Afmetingen', type: 'getal', eenheid: '°', min: 5, max: 20, stap: 1, standaard: 12, zichtbaar: (p) => p.rugleuning, hint: 'helling naar achter t.o.v. verticaal' },
    { id: 'rughoogte', label: 'Hoogte rugleuning', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 300, max: 500, stap: 10, standaard: 400, zichtbaar: (p) => p.rugleuning, hint: 'boven de zitting' },
    { id: 'plank', label: 'Zitplanken', groep: 'Materiaal', type: 'keuze', standaard: '45x120', opties: ['28x120', '28x145', '45x95', '45x120', '45x145'].map((m) => ({ waarde: m, label: m.replace('x', ' × ') + ' mm' })) },
    { id: 'spleet', label: 'Spleet tussen planken', groep: 'Materiaal', type: 'getal', eenheid: 'mm', min: 4, max: 12, stap: 1, standaard: 7 },
    houtsoortParameter(HOUT_BUITEN),
    bevMatParameter('rvs_a2'),
    afwerkingParameter('traolja'),
  ],
  groepen: (p) => HOUT_BUITEN[p.materiaal].groepen,
  bouw(p, b) {
    const { t: tz, w: wz } = parseMaat(p.plank);
    const Hs = p.zithoogte, t30 = Math.tan(rad(30)), c30 = Math.cos(rad(30));
    const zRt = Hs - tz, zRb = zRt - 145;
    if (zRb < 150) { b.melding('fout', 'Zithoogte te laag.'); b.afbreken(); return; }
    const V = (r, phi, z) => [r * Math.cos(phi), r * Math.sin(phi), z];
    const add = (a, c, f = 1) => a.map((v, i) => v + f * c[i]);

    // ---- rugleuning aan de BINNENKANT (je zit met je rug naar de stam, kijkt naar buiten): per hoek twee schuine
    //      halve stijlen 45x70 aan weerszijden van de naar binnen verlengde hoekregel (slotbouten), voorkant schuin
    //      gezaagd; daarop per segmentkant een rugklamp 28x120 (samen een V om de hoek, verstek op de hoeklijn); de
    //      rugplanken lopen vóór de klampen tot de hoeklijn (verstek, zoals de zitting) en worden van achteren door de
    //      klamp geschroefd (rugleuning-les). De leuning helt naar de stam.
    const rug = !!p.rugleuning, beta = rad(p.rughoek ?? 12), tbR = Math.tan(beta);
    const sp = p.spleet, nR = Math.max(2, Math.floor((p.rughoogte - 60 + sp) / (wz + sp)));
    const sR = (i) => 60 / Math.cos(beta) + i * (wz + sp);  // langs de helling, vanaf de zitting
    const zTop = Hs + (sR(nR - 1) + wz) * Math.cos(beta);
    const cb = Math.cos(beta), sb = Math.sin(beta), KL = 28, KB = 120;   // rugklamp 28 × 120 (trall): genoeg om de planken náást de stijl van achteren te schroeven
    const SW = 70, wrS = SW / Math.cos(Math.atan(tbR / c30));        // horizontale breedte schuine stijl (langs de hoeklijn)
    // apothema van de vlakken van de rug op hoogte z (a0 = voorkant rugplank op zithoogte): voorkant plank, achterkant
    // klamp = voorkant stijl; de stijl (vlak naast de hoekregel, afstand d tot de hoeklijn) ligt met d = 22,5 vooraan
    const rugVlakken = (a0) => {
      const aF = (z) => a0 - (z - Hs) * tbR, aK = (z) => aF(z) - (tz + KL) / cb;
      const rF = (z, d = 22.5) => (aK(z) - 0.5 * d) / c30;   // voorkant stijl langs de hoeklijn
      return { aF, aK, rF, rBack: (z) => rF(z) - wrS };
    };
    const zSb = zRb - 20;                                     // onderkant stijl
    // vrije ruimte voor de stam: zonder leuning = binnenkant zitting; met leuning = binnenkant leuning bovenaan
    // binnenste punt van de leuning (apothema) als functie van ri: bovenkant rugplank achter, binnenkant stijl
    // bovenaan en het binnenste eind van de hoekregel; alles schuift 1-op-1 mee met ri
    const binnenste = (ri0) => {
      const v = rugVlakken(ri0 - 36 - tz * tbR);
      return Math.min(v.aK(zTop), v.rBack(zTop) * c30 + 11.25, (v.rBack(zRt) - 25) * c30);
    };
    const ri = p.binnen / 2 + (rug ? p.binnen / 2 - binnenste(p.binnen / 2) : 0), ro = ri + p.zitdiepte;
    const pl = verdeling(ri, ro, wz, p.spleet, 'gelijk');
    const aF0 = ri - 36 - tz * tbR;                           // voorkant rug (apothema, kant van de zitter) op zithoogte
    const { aF, rF, rBack } = rugVlakken(aF0);                // helt naar binnen (naar de stam)
    const rA0 = ri / c30 + 15, rB = ro / c30 - 25;          // regel langs de hoeklijn, onder de zitting
    const rA = rug ? rBack(zRt) - 25 : rA0;               // hoekregel verlengd tot achter (binnen) de stijlen
    const pootMin = rug ? Math.max(rA0 + 30, rF(zSb) + 8) : rA0 + 30;
    // hoekbalkjes (läkt 28 × 45, bouwsteen hoekbalkje) aan beide kanten van de hoekregel, bovenkant gelijk: de zitplanken worden van onderaf met
    // korte schroeven door het balkje vastgezet (niet met 160 mm door de hele regel – hoekbalkje-les). Aan de kant
    // van de poten (+q) loopt het balkje tussen de poten door; een plankeind boven een poot gaat schuin vanuit de poot.
    const poten = [[pootMin, pootMin + 95], [rB - 125, rB - 30]], HB = HOEKBALKJE.buiten;
    const rb0 = rug ? Math.max(rA, rF(zRt - 45) + 3) : rA;
    const balkjes = {
      [-1]: [[rb0, rB]],
      [1]: [[rb0, poten[0][0]], [poten[0][1], poten[1][0]], [poten[1][1], rB]].filter(([a, c]) => c - a >= 60),
    };
    const k = { HB, Hs, KB, KL, SW, V, aF, add, balkjes, c30, cb, nR, pl, pootMin, poten, rA, rB, rBack, rF, ri, ro, rug, sR, sb, t30, tbR, tz, wz, zRb, zRt, zSb, zTop };
    hoekframes(p, b, k);
    zitplanken(p, b, k);
    rugleuning(p, b, k);
    sterkteEnInfo(p, b, k);
  },
};

/** Zes hoekframes: hoekregel met twee poten, hoekbalkjes en (met rugleuning) de halve rugstijlen. */
function hoekframes(p, b, k) {
  const { KL, SW, V, add, balkjes, c30, pootMin, rA, rB, rBack, rF, rug, sb, tbR, tz, zRb, zRt, zSb, zTop } = k;
  for (let k = 0; k < 6; k++) {
    const phi = rad(60 * k), c = [Math.cos(phi), Math.sin(phi), 0], q = [-Math.sin(phi), Math.cos(phi), 0];
    b.begin('Hoekframe', 'radiale regel 45 × 145 met twee poten 45 × 95, slotbouten');
    const R0 = add(V(rA, phi, zRb), q, -22.5), R1 = add(V(rB, phi, zRb), q, -22.5);
    b.deel({ naam: 'Hoekregel', doorsnede: '45x145', poly: [R0, R1, add(R1, [0, 0, 145]), add(R0, [0, 0, 145])], n: q, as: c, lengte: rB - rA, opmerking: 'onder de verstekvoeg van de zitplanken' + (rug ? '; loopt naar binnen door tot achter de rugstijlen' : '') });
    for (const [naam, r] of /** @type {[string, number][]} */ ([['Binnenpoot', pootMin], ['Buitenpoot', rB - 30 - 95]])) {
      const P0 = add(V(r, phi, 0), q, 22.5), P1 = add(V(r + 95, phi, 0), q, 22.5);
      b.deel({ naam, doorsnede: '45x95', poly: [P0, P1, add(P1, [0, 0, zRt]), add(P0, [0, 0, zRt])], n: q, as: [0, 0, 1], lengte: zRt });
      for (const [dr, z] of [[30, zRt - 40], [65, zRb + 40]]) b.bout({ pos: add(V(r + dr, phi, z), q, 67.5), dir: q.map((v) => -v), klem: 90, d: 10, label: 'poot–hoekregel' });
    }
    const AH = assen(b, { u: c, v: q });                      // u langs de hoeklijn, v dwars op de hoekregel
    for (const sg of [1, -1]) for (const [r0, r1] of balkjes[sg]) hoekbalkje(AH, { u0: r0, u1: r1, v: sg * 22.5, kant: sg, z: zRt, ontvang: 45, label: 'hoekbalkje–hoekregel (+ lijm)' });
    if (rug) for (const sg of [1, -1]) {
      // halve stijl: zijvlak tegen de hoekregel (d = 22,5), voorkant evenwijdig aan de rugklamp van zijn segment
      // (aan de buitenkant d = 67,5 dus 26 mm verder naar binnen)
      const dV = 0.5 * 45 / c30, S = (r, z, d) => add(V(r, phi, z), q, sg * d);
      const zSt = zTop - sb * (tz + KL);                        // bovenkant gelijk met de achterkant van de klamp
      const d0 = sg > 0 ? 22.5 : 67.5, poly = [[rBack(zSb), zSb], [rF(zSb, d0), zSb], [rF(zSt, d0), zSt], [rBack(zSt), zSt]].map(([r, z]) => S(r, z, d0));
      const vs = sg > 0 ? -dV : dV, voor = c.map((x) => x * vs), nul = [0, 0, 0];
      const tilt = Math.atan(tbR / c30);
      b.deel({ naam: 'Rugstijl', doorsnede: `45x${SW}`, poly, n: q, as: [-c[0] * Math.sin(tilt), -c[1] * Math.sin(tilt), Math.cos(tilt)], verschuif: [nul, voor, voor, nul], lengte: (zSt - zSb) / Math.cos(tilt), opmerking: 'halve stijl naast de hoekregel; onder- en bovenkant horizontaal, voorkant 30° schuin (evenwijdig aan de rugklamp)' });
    }
    if (rug) for (const z of [zRt - 40, zRb + 40]) b.bout({ pos: add(V(rBack(z) + 35, phi, z), q, 67.5), dir: q.map((v) => -v), klem: 135, d: 10, label: 'rugstijl–hoekregel–rugstijl' });
    b.eind();
  }
}

/** Zitplanken per segment, verstek 30° aan beide uiteinden. */
function zitplanken(p, b, k) {
  const { HB, V, add, balkjes, c30, pl, poten, t30, tz, zRt } = k;
  for (let k = 0; k < 6; k++) {
    const ph = rad(60 * k + 30), nrm = [Math.cos(ph), Math.sin(ph), 0], tg = [-Math.sin(ph), Math.cos(ph), 0];
    for (const qq of pl) {
      const P = (a, t2) => add(add([0, 0, zRt], nrm, a), tg, t2);
      const poly = [P(qq.a0, -qq.a0 * t30), P(qq.a0, qq.a0 * t30), P(qq.a1, qq.a1 * t30), P(qq.a1, -qq.a1 * t30)];
      b.deel({ naam: 'Zitplank', zicht: 'boven', doorsnede: p.plank, rip: qq.rip, ripSneden: qq.rip ? 1 : 0, poly, n: [0, 0, 1], as: tg, lengte: 2 * qq.a1 * t30, hoekA: 30, hoekB: 30, opmerking: 'beide uiteinden 30° verstek' });
      // elk uiteinde van onderaf door het hoekbalkje aan zijn kant van de hoekregel (2 schroeven); boven een poot
      // schuin vanuit de buitenkant van de poot omhoog in de plank
      for (const e of [-1, 1]) {
        const phiC = ph + e * rad(30), qC = [-Math.sin(phiC), Math.cos(phiC), 0], sg = -e;   // plank ligt aan kant −e·qC
        const P = (r, z, qq2) => add(V(r, phiC, z), qC, sg * qq2);
        const rVan = (f) => (qq.a0 + f * (qq.a1 - qq.a0) - 0.5 * (22.5 + HB.b / 2)) / c30;   // hart balkje onder het plankdeel op fractie f
        const fs = [0.22, 0.78, 0.36, 0.64, 0.5], nodig = qq.a1 - qq.a0 >= 70 ? 2 : 1;
        const opBalkje = fs.map(rVan).filter((r) => balkjes[sg].some(([r0, r1]) => r >= r0 + 15 && r <= r1 - 15));
        const gekozen = [];
        for (const r of opBalkje) if (gekozen.length < nodig && gekozen.every((x) => Math.abs(x - r) >= 30)) gekozen.push(r);
        const ins = Math.min(tz - 6, 25);
        for (const r of gekozen) b.schroef({ pos: P(r, zRt - HB.h, 22.5 + HB.b / 2), dir: [0, 0, 1], door: HB.h, ontvang: tz, inslag: ins, type: schroefType(HB.h + ins, true), label: 'zitplank–hoekbalkje (van onderaf)' });
        if (gekozen.length >= nodig || sg < 0) continue;
        const opPoot = fs.map(rVan).filter((r) => poten.some(([r0, r1]) => r >= r0 + 15 && r <= r1 - 15) && gekozen.every((x) => Math.abs(x - r) >= 30));
        const dS = norm(add(qC.map((v) => -sg * 0.5 * v), [0, 0, 0.866]));
        for (const r of opPoot.slice(0, nodig - gekozen.length)) b.schroef({ pos: P(r, zRt - 30, 67.5), dir: dS, door: 35, ontvang: tz / 0.866, inslag: 20, type: 'konstruktionsskruv5', label: 'zitplank–poot (schuin van onderaf)' });
      }
    }
  }
}

/** Rugklampen en rugplanken aan de binnenkant. */
function rugleuning(p, b, k) {
  const { Hs, KB, KL, SW, aF, add, c30, cb, nR, rug, sR, sb, t30, tbR, tz, wz, zRt, zTop } = k;
  if (rug) {
    const sTop = sR(nR - 1) + wz;
    for (let k = 0; k < 6; k++) {
      const ph = rad(60 * k + 30), nrm = [Math.cos(ph), Math.sin(ph), 0], tg = [-Math.sin(ph), Math.cos(ph), 0];
      const nB = [-cb * nrm[0], -cb * nrm[1], -sb];               // dikte naar binnen (naar de stam)
      // punt op de hoeklijn-snede (verticaal vlak door de hoeklijn) aan eind e, op helling s2, k2 mm achter de voorkant
      const Pe = (s2, e, k2) => { const z = Hs + s2 * cb - sb * k2, a = aF(Hs + s2 * cb) - cb * k2; return add(add([0, 0, z], nrm, a), tg, e * a * t30); };
      const inw = (pt, e, d) => add(pt, tg, -e * d / c30);       // d mm (loodrecht) van de hoeklijn-snede af
      const vEind = (e, k2) => tg.map((v) => -e * v * cb * k2 * t30);   // achterkant ligt dichter bij het hart: korter
      const nul = [0, 0, 0];
      // rugklamp per kant: in verstek op de hoeklijn, plat achter de planken, op de halve stijl geschroefd
      for (const e of [-1, 1]) {
        const s0k = sR(0), poly = [Pe(s0k, e, tz), Pe(sTop, e, tz), inw(Pe(sTop, e, tz), e, KB * c30), inw(Pe(s0k, e, tz), e, KB * c30)];
        b.deel({ naam: 'Rugklamp', doorsnede: `${KL}x${KB}`, poly, n: nB, as: [0, 0, 1].map((_, i) => (i < 2 ? -tbR * nrm[i] : 1) / Math.hypot(tbR, 1)), verschuif: [vEind(e, KL), vEind(e, KL), nul, nul], lengte: sTop - s0k, hoekA: 30, hoekB: 30, opmerking: 'plat achter de rugplanken; één lange kant in verstek (30°, verticaal) op de hoeklijn' });
        // schuin door de klamp (± 22 mm naar de hoeklijn): start zo dat hij midden in de stijl uitkomt
        for (const s2 of [s0k + 35, sTop - 35]) b.schroef({ pos: inw(Pe(s2, e, tz), e, 45 + 0.5 * cb * KL), dir: nB, door: KL, ontvang: 60, inslag: 40, type: 'konstruktionsskruv5', label: 'rugklamp–rugstijl (vóór de planken)' });
      }
      for (let i = 0; i < nR; i++) {
        const s0 = sR(i), s1 = s0 + wz;
        const poly = [Pe(s0, -1, 0), Pe(s0, 1, 0), Pe(s1, 1, 0), Pe(s1, -1, 0)];
        b.deel({ naam: 'Rugplank', zicht: 'voor', doorsnede: p.plank, poly, n: nB, as: tg, verschuif: [vEind(-1, tz), vEind(1, tz), vEind(1, tz), vEind(-1, tz)], lengte: 2 * aF(Hs + s0 * cb) * t30, hoekA: 30, hoekB: 30, opmerking: 'beide uiteinden 30° verstek (verticaal, op de hoeklijn)' });
        // van achteren door de rugklamp (naast de stijl), 2 schroeven per uiteinde
        for (const f of [0.3, 0.7]) for (const e of [-1, 1]) b.schroef({ pos: inw(Pe(s0 + f * wz, e, tz + KL), e, 85), dir: nB.map((v) => -v), door: KL, ontvang: tz, inslag: tz - 8, type: 'konstruktionsskruv5', label: 'rugplank–rugklamp (van achteren)' });
      }
    }
    b.buiging({ naam: 'Rugplank (leunen)', L: 2 * (aF(Hs) * t30), t: tz, w: wz, n: 1, P: 400 });
    // per hoek leunen ± 2 mensen (1 kN) op 2/3 van de leuning, ingeklemd bij de bovenste bout: twee halve stijlen 45 × 70
    b.buiging({ naam: 'Rugstijlen per hoek (leunen)', L: Hs + (2 / 3) * (zTop - Hs) - (zRt - 40), t: SW, w: 45, n: 2, P: 1000, soort: 'uitkraging' });
    b.infoRegel('Rugleuning', `binnenkant (rug naar de stam): ${nR} planken per zijde, ${p.rughoek}° naar achter, bovenkant op ${Math.round(zTop)} mm`);
  }
}

/** Sterkte, maten, info en bouwstappen. */
function sterkteEnInfo(p, b, k) {
  const { Hs, c30, pl, rA, rB, ri, ro, rug, t30, tz, wz } = k;
  const spanMax = 2 * pl[pl.length - 1].a1 * t30;
  b.buiging({ naam: 'Buitenste zitplank (persoon 100 kg)', L: spanMax, t: tz, w: wz, n: 1, P: 1000 });
  b.buiging({ naam: 'Hoekregel (2 personen)', L: rB - rA - 120, t: 145, w: 45, n: 1, P: 2000 });

  const Ro = ro / c30;
  b.maat('boven', [-Ro, 0, Hs], [Ro, 0, Hs], 'h', 'onder', 0);
  b.maat('boven', [0, -ro, Hs], [0, ro, Hs], 'v', 'rechts', 0);
  b.maat('boven', [0, -ri, Hs], [0, ri, Hs], 'v', 'links', 0);
  b.maat('voor', [-Ro, 0, 0], [-Ro, 0, Hs], 'v', 'links', 0);
  b.infoRegel('Buitenmaat', `${Math.round(2 * Ro)} mm over de hoeken, ${Math.round(2 * ro)} mm over de zijden`);
  b.infoRegel('Opening', `${p.binnen} mm vrij ${rug ? 'tussen de leuningen' : 'tussen de zijden'}: stam max. ± ${Math.max(0, p.binnen - 300)} mm (15 cm groeiruimte rondom)`);
  b.infoRegel('Zitplaatsen', `${Math.max(6, Math.round((6 * 2 * ((ri + ro) / 2) * t30) / 550))}`);
  b.stap('Zaag per segment de zitplanken met 30° verstek aan beide uiteinden (lengte aan de lange kant, zie zaaglijst); zaag eerst een proefsegment.');
  b.stap('Maak zes hoekframes: hoekregel met twee poten, boor Ø11 en zet vast met slotbouten. Lijm en schroef aan beide kanten een hoekbalkje 28 × 45 (28 hoog) tegen de hoekregel, bovenkant gelijk (aan de kant van de poten tussen de poten door).');
  b.stap('Zet de frames rond de boom op tegels of stoeptegels (niet op de wortels graven), op de hoeken van een zeshoek; zet ze waterpas.');
  b.stap('Leg per segment de planken: binnenste plank eerst, verstekvoeg precies op het hart van de hoekregel, spleet met afstandhouders. Schroef ze van onderaf door de hoekbalkjes (2 per uiteinde); boven een poot schuin vanuit de poot.');
  if (rug) b.stap('Rugleuning (binnenkant, rug naar de boom): zet per hoek twee halve rugstijlen 45 × 70 tegen het naar binnen verlengde deel van de hoekregel, schuin naar de stam (slotbouten erdoor). Schroef op elke stijl een rugklamp 28 × 120 (verstek op de hoeklijn, samen een V). Zaag de rugplanken met 30° verstek zoals de zitting, leg ze vóór de klampen (verstekvoeg op de hoeklijn) en schroef ze van achteren door de klampen vast, van onder naar boven.');
  b.stap('Rond alle randen af en werk af met tuinolie.');
}
