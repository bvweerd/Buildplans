// Compostbak met 3 vakken (trefackskompost) op open grond: gavels en tussenwanden van liggende planken met een
// luchtspleet tussen palen 95 × 95, een achterwand, en per vak losse voorplanken die achter voorlatten in een
// sponning schuiven (er één voor één uit te tillen om te keren of te legen). Geen bodem: wormen en bodemleven
// komen van onderen. Afdekregels bovenop beschermen de kopse kanten van palen en planken.
// Bouwwijze zoals de Zweedse bouwbeschrijvingen (Hornbach "bygga kompost", Yle): eerst de gavels, dan de rest.
import { verdeelPlanken } from '../bouwstenen/verdeel.js';
import { afwerkingParameter, bevMatParameter, houtsoortParameter, HOUT_BUITEN } from '../bouwstenen/parameters.js';

const MATERIAAL = {
  gran: { ...HOUT_BUITEN.gran, label: 'Onbehandeld vuren (aanbevolen voor compost voor de moestuin, ± 6–10 jaar)' },
  tryck: HOUT_BUITEN.tryck,
};

export default {
  id: 'compostbak',
  naam: 'Compostbak met 3 vakken',
  sv: 'Trädgårdskompost, tre fack',
  categorie: 'Tuin & terras',
  buiten: true,
  beschrijving: 'Compostbak op open grond met (standaard) drie vakken: vullen, omzetten, laten rijpen. Wanden van planken met luchtspleet, losse voorplanken in een sponning, afdekregels bovenop.',
  parameters: [
    { id: 'vakken', label: 'Aantal vakken', groep: 'Afmetingen', type: 'getal', min: 2, max: 4, stap: 1, standaard: 3, hint: '3 vakken: vullen – omzetten – rijpen' },
    { id: 'vakBreedte', label: 'Breedte per vak (binnen)', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 700, max: 1400, stap: 10, standaard: 1000, hint: 'een kruiwagen past vanaf ± 900' },
    { id: 'diepte', label: 'Diepte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 700, max: 1400, stap: 10, standaard: 1000 },
    { id: 'hoogte', label: 'Hoogte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 600, max: 1200, stap: 10, standaard: 900, hint: 'hoger dan ± 1 m wordt omzetten zwaar' },
    { id: 'spleet', label: 'Luchtspleet wanden', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 5, max: 30, stap: 1, standaard: 15 },
    { id: 'afdek', label: 'Afdekregels bovenop', groep: 'Afmetingen', type: 'vink', standaard: true },
    houtsoortParameter(MATERIAAL, 'gran'),
    bevMatParameter('varmforzinkad'),
    afwerkingParameter('geen'),
  ],
  groepen: (p) => MATERIAAL[p.materiaal].groepen,

  bouw(p, b) {
    const n = p.vakken, vb = p.vakBreedte, D = p.diepte, H = p.hoogte, g = p.spleet;
    const pw = 95, paal = '95x95', plank = '28x120', tp = 28, wp = 120;
    const voorplank = plank, tv = tp, afst = '45x45', ta = 45, voorlat = '28x145';
    // x: buitenkant gavelplank links tot rechts; palen op de lijn van elke wand
    // de planken van tussenwand k (k ≥ 1) zitten in vak k: dat vak wordt zoveel breder, zodat elk vak vb vrij is
    const B = 2 * tp + (n + 1) * pw + n * vb + (n - 1) * tp, X = B / 2;
    const xp = [-X + tp];                                                          // linkerkant van paal k
    for (let k = 0; k < n; k++) xp.push(xp[k] + pw + vb + (k >= 1 ? tp : 0));
    const yv = -D / 2, ya = D / 2;                                                // voorkant voorpaal / achterkant achterpaal
    const z0 = 20;                                                                // planken net vrij van de grond
    const rijen = verdeelPlanken(z0, H, wp, g);

    // ---- gavels en tussenwanden: 2 palen + planken (gavels buitenom, tussenwanden aan één kant) ----
    for (let k = 0; k <= n; k++) {
      const gavel = k === 0 || k === n, x0 = xp[k];
      b.begin(gavel ? 'Gavel' : 'Tussenwand', `2 palen ${paal.replace('x', ' × ')} met liggende planken ${plank.replace('x', ' × ')}, ${g} mm luchtspleet`);
      for (const [y0, naam] of /** @type {[number, string][]} */ ([[yv, 'Paal voor'], [ya - pw, 'Paal achter']])) b.blok({ naam, doorsnede: paal, min: [x0, y0, 0], max: [x0 + pw, y0 + pw, H], opmerking: 'op een tegel of in een grondhuls; bovenkant onder de afdekregel' });
      // planken aan de buitenkant van de gavels; tussenwand: aan de rechterkant van de paal (de compost drukt ze tegen de paal)
      const xa = k === 0 ? x0 - tp : x0 + pw, kant = k === 0 ? 1 : -1;
      const y1 = gavel ? ya + tp : ya;                                           // gavels dekken de kopse kanten van de achterwand
      for (const r of rijen) {
        b.blok({ naam: gavel ? 'Gavelplank' : 'Tussenwandplank', doorsnede: plank, rip: r.rip, ripSneden: 1, min: [xa, yv, r.a0], max: [xa + tp, y1, r.a1] });
        for (const y of [yv + pw / 2, ya - pw / 2]) b.schroef({ paar: true, pos: [k === 0 ? xa : xa + tp, y, (r.a0 + r.a1) / 2], dir: [kant, 0, 0], door: tp, ontvang: pw, inslag: 32, type: 'trallskruv', label: 'wandplank–paal' });
      }
      b.eind();
    }

    // ---- achterwand: planken achter de achterpalen, tussen de gavelplanken; te lang (> 4,8 m): stoot op een middenpaal ----
    const kStoot = B - 2 * tp > 4800 ? Math.ceil(n / 2) : -1, xStoot = kStoot > 0 ? xp[kStoot] + pw / 2 : null;
    const stukken = xStoot === null ? [[-X + tp, X - tp]] : [[-X + tp, xStoot], [xStoot, X - tp]];
    for (const r of rijen) {
      const zm = (r.a0 + r.a1) / 2;
      for (const [xa, xb] of stukken) b.blok({ naam: 'Achterwandplank', doorsnede: plank, rip: r.rip, ripSneden: 1, min: [xa, ya, r.a0], max: [xb, ya + tp, r.a1], opmerking: xStoot === null ? undefined : 'stoot op het midden van een paal' });
      for (const [k, x0] of xp.entries()) {
        if (k === kStoot) { for (const dx of [-24, 24]) for (const dz of [-1, 1]) b.schroef({ pos: [x0 + pw / 2 + dx, ya + tp, zm + dz * Math.min(28, (r.a1 - r.a0) / 2 - 15)], dir: [0, -1, 0], door: tp, ontvang: pw, inslag: 32, type: 'trallskruv', label: 'achterwandplank–paal (stootnaad)' }); continue; }
        b.schroef({ paar: true, pos: [x0 + pw / 2, ya + tp, zm], dir: [0, -1, 0], door: tp, ontvang: pw, inslag: 32, type: 'trallskruv', label: 'achterwandplank–paal' });
      }
    }

    // ---- voorkant: per voorpaal een afstandslat + voorlat; de voorplanken schuiven in de sponning erachter ----
    b.begin('Voorlatten', `per voorpaal een afstandslat ${afst.replace('x', ' × ')} en een voorlat ${voorlat.replace('x', ' × ')}: sponning voor de losse voorplanken`);
    for (let k = 0; k <= n; k++) {
      const x0 = xp[k], xm = x0 + pw / 2;
      b.blok({ naam: 'Afstandslat', doorsnede: afst, min: [xm - ta / 2, yv - ta, 0], max: [xm + ta / 2, yv, H] });
      // voorlat: 25 mm over de voorplanken aan elke open kant; bij de gavels gelijk met de buitenkant van de gavelplank
      const xl0 = k === 0 ? x0 - tp : x0 - 25, xl1 = k === n ? x0 + pw + tp : x0 + pw + 25;
      const wL = Math.min(145, xl1 - xl0), xc = (xl0 + xl1) / 2;
      b.blok({ naam: 'Voorlat', doorsnede: voorlat, rip: wL < 144.99 ? wL : undefined, ripSneden: 1, min: [xc - wL / 2, yv - ta - tp, 0], max: [xc + wL / 2, yv - ta, H], afschuin: { richting: [0, -1, 1], maat: 8 }, opmerking: 'bovenkant voor iets afschuinen' });
      for (const z of [120, H / 2, H - 120]) b.schroef({ paar: true, pos: [xm, yv - ta - tp, z], dir: [0, 1, 0], door: ta + tp, ontvang: pw, inslag: 40, type: 'konstruktionsskruv5', label: 'voorlat–afstandslat–paal' });
    }
    b.eind();
    const vRijen = verdeelPlanken(0, H, wp, 0);
    let nVoor = 0;
    for (let k = 0; k < n; k++) {
      // van 10 mm vóór de ene paal tot 10 mm vóór de volgende: 2,5 mm vrij van de afstandslat, 35 mm achter de voorlat
      const xa = xp[k] + pw - 10, xb = xp[k + 1] + 10;
      for (const r of vRijen) {
        b.blok({ naam: 'Voorplank (los)', doorsnede: voorplank, rip: r.rip, ripSneden: 1, min: [xa, yv - ta, r.a0], max: [xb, yv - ta + tv, r.a1], los: 'schuift in de sponning achter de voorlatten', opmerking: 'los: er van boven uit te tillen; twee greepgaten' });
        nVoor++;
        // twee greepgaten (2× Ø30 h.o.h. 70, ertussen uitzagen) bij de uiteinden: daar is het buigend moment klein
        if (r.a1 - r.a0 < 80) continue;
        const zm = (r.a0 + r.a1) / 2;
        for (const xc of [xp[k] + pw + 25 + 110, xp[k + 1] - 25 - 110])
          b.gat({ pos: [xc - 35, yv - ta, zm], dir: [0, 1, 0], d: 30, L: tv, tot: [xc + 35, yv - ta, zm], label: 'greepgat 30 × 100 (2× Ø30 hart op hart 70, ertussen uitzagen)' });
      }
    }
    void nVoor;

    // ---- afdekregels: over de gavels/tussenwanden en de achterwand ----
    if (p.afdek) {
      const af = '28x145', ya0 = ya - pw - 11;                                    // voorkant afdekregel achter
      const afStukken = xStoot === null ? [[-X - 11, X + 11]] : [[-X - 11, xStoot], [xStoot, X + 11]];
      for (const [xa, xb] of afStukken) b.blok({ naam: 'Afdekregel achter', doorsnede: af, min: [xa, ya0, H], max: [xb, ya0 + 145, H + tp], afschuin: { richting: [0, 1, 1], maat: 8 }, opmerking: 'steekt 11 mm over aan de buitenkant; bovenkant achter afschuinen' });
      for (const [k, x0] of xp.entries()) {
        if (k === kStoot) { for (const dx of [-24, 24]) for (const dy of [-22, 22]) b.schroef({ pos: [x0 + pw / 2 + dx, ya - pw / 2 + dy, H + tp], dir: [0, 0, -1], door: tp, ontvang: H, inslag: 50, type: 'konstruktionsskruv5', label: 'afdekregel–paal (stootnaad)' }); continue; }
        b.schroef({ paar: true, pos: [x0 + pw / 2, ya - pw / 2, H + tp], dir: [0, 0, -1], door: tp, ontvang: H, inslag: 50, type: 'konstruktionsskruv5', label: 'afdekregel–paal' });
      }
      for (let k = 0; k <= n; k++) {
        const x0 = xp[k], xa = k === 0 ? x0 - tp - 11 : k === n ? x0 - 11 : x0 - 25, xb = Math.min(xa + 145, k === n ? x0 + pw + tp + 11 : 1e9);
        // over de voorpaal tot voor de sponning (de voorplanken moeten er uit kunnen): eindigt aan de voorkant van de paal
        b.blok({ naam: 'Afdekregel wand', doorsnede: af, rip: xb - xa < 144.99 ? xb - xa : undefined, ripSneden: 1, min: [xa, yv, H], max: [xb, ya0, H + tp], opmerking: 'voorkant schuin of rond afwerken' });
        b.schroef({ paar: true, pos: [x0 + pw / 2, yv + pw / 2, H + tp], dir: [0, 0, -1], door: tp, ontvang: H, inslag: 50, type: 'konstruktionsskruv5', label: 'afdekregel–paal' });
      }
    }

    // ---- sterkte: zijdelingse druk van de compost (± 3 kN/m² onderin) op een plank ----
    b.buiging({ naam: 'Wandplank (compostdruk)', L: vb + pw, t: tp, w: wp, n: 1, P: 3e-3 * wp * (vb + pw) });
    b.buiging({ naam: 'Voorplank (compostdruk, los)', L: vb + 20, t: tv, w: wp, n: 1, P: 3e-3 * wp * vb });

    b.melding('info', 'Zet de palen op een betontegel of in een grondhuls, of graaf ze 30 cm in. Kies een plek in de halfschaduw; de onderkant blijft open zodat wormen en bodemleven erbij kunnen. Onbehandeld hout is aan te raden als je de compost in de moestuin gebruikt.');
    b.infoRegel('Buitenmaat (B × D × H)', `${Math.round(B + 22)} × ${Math.round(D + ta + 2 * tp)} × ${H + (p.afdek ? tp : 0)} mm`);
    b.infoRegel('Inhoud', `${n} vakken van ± ${((vb * (D - pw) * H) / 1e9).toFixed(2).replace('.', ',')} m³`);
    b.maat('voor', [-X, 0, 0], [X, 0, 0], 'h', 'onder', 0);
    b.maat('voor', [xp[0] + pw, 0, H], [xp[1], 0, H], 'h', 'boven', 0);
    b.maat('voor', [-X, 0, 0], [-X, 0, H], 'v', 'links', 0);
    b.maat('zij', [0, yv - ta - tp, 0], [0, ya + tp, 0], 'h', 'onder', 0);

    b.stap('Zaag palen, planken, latten en afdekregels volgens de zaaglijst.');
    b.stap(`Bouw de gavels en tussenwanden plat op de grond: 2 palen, planken met ${g} mm spleet (een latje als afstandhouder), 2 schroeven per paal.`);
    b.stap('Zet de wanden rechtop op tegels of in grondhulzen, haaks en waterpas, en schroef de achterwandplanken achter op de achterpalen (de gavelplanken dekken de uiteinden).');
    b.stap('Schroef per voorpaal een afstandslat en een voorlat op de voorkant: de voorplanken schuiven er van boven in. Boor in elke voorplank twee greepgaten (2× Ø30, ertussen uitzagen) ± 135 mm van de uiteinden, zodat je ze er uit kunt tillen.');
    if (p.afdek) b.stap('Schroef de afdekregels op de palen: eerst achter over de hele lengte, dan over elke wand tot aan de voorkant van de paal.');
    b.stap('Schuif de voorplanken in de sponningen. Vul het eerste vak; zet het om naar het tweede als het warm is geworden, en laat het rijpen in het derde.');
  },
};
