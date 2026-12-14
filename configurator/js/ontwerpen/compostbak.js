// Compostbak met 3 vakken (trefackskompost) op open grond: gavels en tussenwanden van liggende planken met een
// luchtspleet tussen palen 95 × 95, een achterwand, en per vak losse voorplanken die achter voorlatten in een
// sponning schuiven (er één voor één uit te tillen om te keren of te legen). Geen bodem: wormen en bodemleven
// komen van onderen. Afdekregels bovenop beschermen de kopse kanten van palen en planken.
// Bouwwijze zoals de Zweedse bouwbeschrijvingen (Hornbach "bygga kompost", Yle): eerst de gavels, dan de rest.
// Matavfall (Torsby kommun, avfallsföreskrifter SuToHaMu § 29 en de bouwbeschrijving op torsby.se): melden bij de
// miljö-, bygg- och räddningsnämnd, een skadedjurssäker bak (geen openingen groter dan 5–8 mm – wij houden 5 mm aan,
// zoals Sunne en Värmdö –, goed geventileerd, deksel), en zoals de Torsby-tekening een strövak naast de composteervakken.
// Opties: muisdicht (spleten ≤ 5 mm, gaasbodem 5 × 5 mm, deksels op alle vakken), wintervak (eerste vak met 50 mm
// cellplast in de spouw tussen de palen, een binnenwand van planken, een geïsoleerde voorkant en deksel) en strövak.
import { verdeelPlanken } from '../bouwstenen/verdeel.js';
import { assen, laag } from '../bouwstenen/basis.js';
import { deksel, scharnier } from '../bouwstenen/deksel.js';
import { sjabloon } from '../taal.js';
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
    { id: 'gebruik', label: 'Gebruik', groep: 'Gebruik', type: 'keuze', standaard: 'tuin', opties: [{ waarde: 'tuin', label: 'tuinafval (zonder anmälan)' }, { waarde: 'mat', label: 'matavfall (skadedjurssäker, melden bij de gemeente)' }], hint: 'Torsby kommun: matavfall composteren melden en in een skadedjurssäker bak' },
    { id: 'personen', label: 'Personen in het huishouden', groep: 'Gebruik', type: 'getal', min: 1, max: 10, stap: 1, standaard: 4, zichtbaar: (p) => p.gebruik === 'mat', hint: 'voor de inhoud: ≥ 50 l per persoon geïsoleerd, ≥ 100 l ongeïsoleerd' },
    { id: 'muisdicht', label: 'Muisdicht (skadedjurssäker)', groep: 'Gebruik', type: 'vink', standaard: false, hint: 'spleten ≤ 5 mm, bodem met gaas 5 × 5 mm eronder, deksels op alle vakken' },
    { id: 'bodem', label: 'Bodem', groep: 'Gebruik', type: 'keuze', standaard: 'open', opties: [{ waarde: 'open', label: 'open (wormen komen van onderen)' }, { waarde: 'gaas', label: 'gaas 5 × 5 mm' }, { waarde: 'planken', label: 'planken met 5 mm spleet op regels (zoals Torsby)' }], hint: 'muisdicht: altijd een bodem, met gaas eronder' },
    { id: 'deksels', label: 'Deksels (scharnierend)', groep: 'Gebruik', type: 'vink', standaard: false, hint: 'houdt regen en dieren buiten' },
    { id: 'wintervak', label: 'Wintervak (eerste vak geïsoleerd)', groep: 'Gebruik', type: 'vink', standaard: false, hint: '50 mm cellplast in de wanden, voorkant en deksel: de compost blijft in de winter warm' },
    { id: 'strovak', label: 'Laatste vak als strövak', groep: 'Gebruik', type: 'vink', standaard: false, hint: 'voor strooisel (zaagsel, bladeren) bij elke emmer matavfall; dichte tussenwand, zoals de Torsby-tekening' },
    houtsoortParameter(MATERIAAL, 'gran'),
    bevMatParameter('varmforzinkad'),
    afwerkingParameter('geen'),
  ],
  groepen: (p) => MATERIAAL[p.materiaal].groepen,

  bouw(p, b) {
    const mat = p.gebruik === 'mat', muis = p.muisdicht || mat, winter = !!p.wintervak, strovak = !!p.strovak;
    if (mat && !p.muisdicht) b.aangepast('Matavfall moet in een skadedjurssäker bak (Torsby kommun, avfallsföreskrifter § 29): muisdicht aangezet.');
    let g = p.spleet;
    if (muis && g > 5) { b.aangepast(sjabloon('Luchtspleet {g} mm is te groot voor een muisdichte bak (openingen ≤ 5 mm): 5 mm gebruikt.', { g })); g = 5; }
    let bodem = p.bodem ?? 'open';
    if (muis && bodem === 'open') { b.aangepast('Een muisdichte bak heeft een bodem: planken met 5 mm spleet en gaas 5 × 5 mm eronder.'); bodem = 'planken'; }
    const metDeksel = muis || p.deksels || winter;
    const afdek = p.afdek || metDeksel;
    if (!p.afdek && metDeksel) b.aangepast('Afdekregels aangezet: de deksels rusten erop.');
    const n = p.vakken, vb = p.vakBreedte, D = p.diepte, H = p.hoogte;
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
      const dicht = strovak && k === n - 1, wRijen = dicht ? verdeelPlanken(z0, H, wp, 0) : rijen;
      for (const r of wRijen) {
        b.blok({ naam: gavel ? 'Gavelplank' : dicht ? 'Tussenwandplank (strövak, dicht)' : 'Tussenwandplank', doorsnede: plank, rip: r.rip, ripSneden: 1, min: [xa, yv, r.a0], max: [xa + tp, y1, r.a1] });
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
        if (winter && k === 0) b.bekleding({ naam: 'Cellplast EPS 50 (op de voorplank gelijmd)', poly: [[xp[0] + pw + tp + 3, yv - 17, r.a0], [xp[1] - tp - 3, yv - 17, r.a0], [xp[1] - tp - 3, yv - 17, r.a1], [xp[0] + pw + tp + 3, yv - 17, r.a1]], n: [0, 1, 0], as: [1, 0, 0], t: 50, kleur: '#eef0f2', kg: 0.1 });
        b.blok({ naam: winter && k === 0 ? 'Voorplank wintervak (los, met cellplast)' : 'Voorplank (los)', doorsnede: voorplank, rip: r.rip, ripSneden: 1, min: [xa, yv - ta, r.a0], max: [xb, yv - ta + tv, r.a1], los: 'schuift in de sponning achter de voorlatten', opmerking: muis ? 'los: met het deksel open er van boven uit te tillen' : 'los: er van boven uit te tillen; twee greepgaten' });
        nVoor++;
        // twee greepgaten (2× Ø30 h.o.h. 70, ertussen uitzagen) bij de uiteinden: daar is het buigend moment klein
        if (r.a1 - r.a0 < 80 || muis) continue;                            // muisdicht: geen gaten > 5 mm, van boven uittillen
        const zm = (r.a0 + r.a1) / 2;
        for (const xc of [xp[k] + pw + 25 + 110, xp[k + 1] - 25 - 110])
          b.gat({ pos: [xc - 35, yv - ta, zm], dir: [0, 1, 0], d: 30, L: tv, tot: [xc + 35, yv - ta, zm], label: 'greepgat 30 × 100 (2× Ø30 hart op hart 70, ertussen uitzagen)' });
      }
    }
    void nVoor;

    // ---- afdekregels: over de gavels/tussenwanden en de achterwand ----
    if (afdek) {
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

    // ---- wintervak, deksels, gaasbodem en de regels van de gemeente ----
    const G = { b, n, vb, D, H, xp, X, yv, ya, pw, tp, ta, wp, z0, rijen };
    const w = winter ? wintervak(G) : null;
    if (metDeksel) deksels(G, { alle: muis || p.deksels, w });
    if (bodem === 'planken') bodemPlanken(G, w);
    if (bodem === 'gaas' || muis) gaasbodem(G);
    torsby(G, { p, mat, muis, w, strovak });

    // ---- sterkte: zijdelingse druk van de compost (± 3 kN/m² onderin) op een plank ----
    b.buiging({ naam: 'Wandplank (compostdruk)', L: vb + pw, t: tp, w: wp, n: 1, P: 3e-3 * wp * (vb + pw) });
    b.buiging({ naam: 'Voorplank (compostdruk, los)', L: vb + 20, t: tv, w: wp, n: 1, P: 3e-3 * wp * vb });

    b.melding('info', 'Zet de palen op een betontegel of in een grondhuls, of graaf ze 30 cm in. Kies een plek in de halfschaduw; de onderkant blijft open zodat wormen en bodemleven erbij kunnen. Onbehandeld hout is aan te raden als je de compost in de moestuin gebruikt.');
    b.infoRegel('Buitenmaat (B × D × H)', `${Math.round(B + 22)} × ${Math.round(D + ta + 2 * tp)} × ${H + (afdek ? tp : 0)} mm`);
    b.infoRegel('Inhoud', `${n} vakken van ± ${((vb * (D - pw) * H) / 1e9).toFixed(2).replace('.', ',')} m³`);
    b.maat('voor', [-X, 0, 0], [X, 0, 0], 'h', 'onder', 0);
    b.maat('voor', [xp[0] + pw, 0, H], [xp[1], 0, H], 'h', 'boven', 0);
    b.maat('voor', [-X, 0, 0], [-X, 0, H], 'v', 'links', 0);
    b.maat('zij', [0, yv - ta - tp, 0], [0, ya + tp, 0], 'h', 'onder', 0);

    b.stap('Zaag palen, planken, latten en afdekregels volgens de zaaglijst.');
    b.stap(`Bouw de gavels en tussenwanden plat op de grond: 2 palen, planken met ${g} mm spleet (een latje als afstandhouder), 2 schroeven per paal.`);
    b.stap('Zet de wanden rechtop op tegels of in grondhulzen, haaks en waterpas, en schroef de achterwandplanken achter op de achterpalen (de gavelplanken dekken de uiteinden).');
    b.stap(muis ? 'Schroef per voorpaal een afstandslat en een voorlat op de voorkant: de voorplanken schuiven er van boven in (geen greepgaten: de bak blijft muisdicht).' : 'Schroef per voorpaal een afstandslat en een voorlat op de voorkant: de voorplanken schuiven er van boven in. Boor in elke voorplank twee greepgaten (2× Ø30, ertussen uitzagen) ± 135 mm van de uiteinden, zodat je ze er uit kunt tillen.');
    if (winter) b.stap('Wintervak: schroef de stijlen tegen de achterwand, zet 50 mm cellplast in de spouw tussen de palen en tussen de stijlen, en schroef de binnenwanden er dicht tegen elkaar op. Lijm cellplast op de achterkant van de voorplanken van het wintervak (cellplastlim).');
    if (metDeksel) b.stap('Schroef de deksels: planken op de klampen (van onderaf), de schort voor op de voorste klamp, de greep op de schort en twee scharnieren achter op deksel en afdekregel.' + (winter ? ' Lijm cellplast onder het deksel van het wintervak, tussen de klampen.' : ''));
    if (bodem === 'planken') b.stap('Bodem: leg per vak drie regels 45 × 70 plat van voor naar achter en schroef de bodemplanken erop, 5 mm spleet (water loopt weg, wormen kunnen erdoor).');
    if (bodem === 'gaas' || muis) b.stap('Gaas: leg gaas 5 × 5 mm onder de bak, zet het rondom 100 mm omhoog tegen de onderste planken en niet het om de 100 mm vast.' + (muis ? ' Controleer dat nergens een opening groter dan 5 mm blijft.' : ''));
    if (afdek) b.stap('Schroef de afdekregels op de palen: eerst achter over de hele lengte, dan over elke wand tot aan de voorkant van de paal.');
    b.stap('Schuif de voorplanken in de sponningen. Vul het eerste vak; zet het om naar het tweede als het warm is geworden, en laat het rijpen in het derde.');
  },
};

/** Geometrie van de bak, gedeeld door de onderdelen hieronder. */
/** @typedef {{ b: any, n: number, vb: number, D: number, H: number, xp: number[], X: number, yv: number, ya: number, pw: number, tp: number, ta: number, wp: number, z0: number, rijen: {a0: number, a1: number}[] }} Bak */

/**
 * Wintervak (vak 1): 50 mm cellplast in de spouw tussen de palen (gavel en tussenwand) en achter (tussen stijlen
 * 45 × 95 tegen de achterwand), aan de binnenkant een dichte wand van planken; de voorplanken krijgen cellplast op de
 * achterkant gelijmd (zie de voorkant) en het deksel cellplast eronder. De binnenwanden lopen tot 17 mm vóór de
 * voorpaal: daartussen schuiven de geïsoleerde voorplanken. Geeft de binnenmaat terug.
 * @param {Bak} G
 */
function wintervak(G) {
  const { b, H, xp, yv, ya, pw, tp, wp, z0 } = G;
  const plank = '28x120', rijen = verdeelPlanken(z0, H, wp, 0);
  const xa = xp[0] + pw, xb = xp[1];                                    // binnenkant van de palen links en rechts
  const yI = yv - 17, yA = ya - pw - tp;                                // voorkant binnenwand, achterkant binnenruimte
  const eps = (naam, poly, nrm, as) => b.bekleding({ naam, poly, n: nrm, as, t: 50, kleur: '#eef0f2', kg: 0.3 });
  b.begin('Wintervak', 'binnenwanden van dichte planken met 50 mm cellplast in de spouw: de compost blijft in de winter warm');
  // zijwanden: tegen de binnenkant van de palen (gavel links, tussenwand rechts), van voor tot achter
  for (const [x0, kant] of /** @type {[number, number][]} */ ([[xa, 1], [xb - tp, -1]])) {
    for (const r of rijen) {
      b.blok({ naam: 'Binnenwand wintervak', doorsnede: plank, min: [x0, yI, r.a0], max: [x0 + tp, ya, r.a1], rip: r.rip, ripSneden: 1, opmerking: 'dicht tegen elkaar; schermt de cellplast af' });
      for (const y of [yv + pw / 2, ya - pw / 2]) b.schroef({ paar: true, pos: [kant > 0 ? x0 + tp : x0, y, (r.a0 + r.a1) / 2], dir: [-kant, 0, 0], door: tp, ontvang: pw, inslag: 32, type: 'trallskruv', label: 'binnenwand–paal (van binnenuit)' });
    }
    const xe = kant > 0 ? xa - 50 : xb;                                  // cellplast in de spouw tegen de binnenwand
    eps('Cellplast EPS 50 (spouw)', [[xe, yv + pw, z0], [xe, ya - pw, z0], [xe, ya - pw, H], [xe, yv + pw, H]], [1, 0, 0], [0, 1, 0]);
  }
  // achter: stijlen tegen de achterwand (de binnenwand heeft daar geen paal), binnenwand ervoor
  const xs0 = xa + tp, xs1 = xb - tp, nSt = xs1 - xs0 > 800 ? 3 : 2;
  const stijlen = Array.from({ length: nSt }, (_, i) => xs0 + (i * (xs1 - xs0 - 45)) / (nSt - 1));
  for (const xs of stijlen) {
    b.blok({ naam: 'Stijl achterwand wintervak', doorsnede: '45x95', min: [xs, ya - pw, z0], max: [xs + 45, ya, H], opmerking: 'achterwandplanken van buiten erop geschroefd' });
    // de achterwandplanken van buiten in de stijl: zo zit de stijl vast en draagt hij de binnenwand
    for (const r of G.rijen) b.schroef({ paar: true, pos: [xs + 22.5, ya + tp, (r.a0 + r.a1) / 2], dir: [0, -1, 0], door: tp, ontvang: pw, inslag: 32, type: 'trallskruv', label: 'achterwandplank–stijl' });
  }
  for (const r of rijen) {
    b.blok({ naam: 'Binnenwand wintervak achter', doorsnede: plank, min: [xs0, yA, r.a0], max: [xs1, yA + tp, r.a1], rip: r.rip, ripSneden: 1, opmerking: 'tussen de zijwanden, dicht tegen elkaar' });
    for (const xs of stijlen) b.schroef({ paar: true, pos: [xs + 22.5, yA, (r.a0 + r.a1) / 2], dir: [0, 1, 0], door: tp, ontvang: pw, inslag: 32, type: 'trallskruv', label: 'binnenwand–stijl (van binnenuit)' });
  }
  for (let i = 0; i + 1 < stijlen.length; i++) eps('Cellplast EPS 50 (spouw)', [[stijlen[i] + 45, ya - pw, z0], [stijlen[i + 1], ya - pw, z0], [stijlen[i + 1], ya - pw, H], [stijlen[i] + 45, ya - pw, H]], [0, 1, 0], [1, 0, 0]);
  b.eind();
  const bi = { x0: xs0, x1: xs1, y0: yv + 33, y1: yA };
  const m2 = (2 * (ya - yv) * (H - z0) + (xs1 - xs0) * (H - z0) + (xs1 - xs0 - 6) * H + (xs1 - xs0) * (bi.y1 - bi.y0)) / 1e6;
  b.artikel('eps50', Math.ceil(m2 * 10) / 10, 'cellplast 50 mm: spouw van het wintervak, achter de voorplanken en onder het deksel');
  b.artikel('purlim', 1, 'cellplast op de voorplanken en onder het deksel lijmen');
  return bi;
}

/**
 * Deksels: per vak (alle) of alleen op het wintervak. Planken 28 × 120 van voor naar achter op twee klampen 28 × 70
 * (plat): voor op de voorplanken, achter vóór de afdekregel – zo zit elke plank op beide klampen. Achter twee
 * scharnieren op de achterkant van deksel en afdekregel (één vlak), voor een schort 28 × 70 over de voorlatten met een
 * greep. Tussen de planken 2 mm, tussen twee deksels 4 mm (≤ 5 mm, muisdicht).
 * @param {Bak} G
 * @param {{ alle: boolean, w: {x0: number, x1: number, y0: number, y1: number} | null }} o
 */
function deksels(G, { alle, w }) {
  const { b, n, H, xp, X, yv, ya, pw, tp, ta } = G;
  const A = assen(b, { u: [0, 1, 0], v: [1, 0, 0] }), ya0 = ya - pw - 11, yAchter = ya + 39, vlak = H + tp;
  const yS = yv - ta - 2 * tp - 3;                                    // voorkant schort: 3 mm vóór de voorlatten
  // klampen langs x: voor (over de volle breedte, vóór de afdekregels), achter (binnen de opening) en bij een diepe bak
  // een in het midden (sneeuw)
  const yK0 = yS + tp, yK1 = ya0 - 5 - 70, kl = yK1 - yK0 - 70 > 900 ? [yK0, (yK0 + yK1) / 2, yK1] : [yK0, yK1];
  for (let k = 0; k < n; k++) {
    if (!alle && !(w && k === 0)) continue;
    const lx0 = k === 0 ? -X - 11 : xp[k] + pw / 2 + 2, lx1 = k === n - 1 ? X + 11 : xp[k + 1] + pw / 2 - 2;
    const kx0 = (k === 0 ? xp[0] + pw + 11 : xp[k] + 120) + 10, kx1 = (k === n - 1 ? xp[n] - 11 : xp[k + 1] - 25) - 10;
    b.begin(w && k === 0 ? 'Deksel wintervak' : 'Deksel', 'planken op twee klampen, schort met greep voor, scharnieren achter');
    deksel(A, { maat: '28x120', s: [yS, yAchter], planken: verdeelPlanken(lx0, lx1, 120, 2, 60), vlak, klampen: kl, kv: /** @type {any} */ (kl.map((_, i) => (i === 0 ? [lx0 + 5, lx1 - 5] : [kx0, kx1]))), klampMaat: '28x70', plat: true, buiten: true, extra: { opmerking: 'randen afronden; 2 mm spleet' } });
    b.blok({ naam: 'Schort deksel', doorsnede: '28x70', min: [lx0, yS, vlak - 70], max: [lx1, yS + tp, vlak], afschuin: { richting: [0, -1, -1], maat: 6 }, opmerking: 'hangt vóór de voorlatten: sluit de bak aan de voorkant' });
    for (const x of [kx0 + 60, (kx0 + kx1) / 2, kx1 - 60]) b.schroef({ pos: [x, yS, vlak - tp / 2], dir: [0, 1, 0], door: tp, ontvang: 70, inslag: 40, type: 'konstruktionsskruv5', label: 'schort–klamp' });
    b.beslag({ id: 'greepstang', pos: [(lx0 + lx1) / 2, yS, vlak - 35], n: [0, -1, 0], as: [1, 0, 0], maat: [180, 12, 30], label: 'greep 160', toelichting: 'deksel optillen' });
    for (const x of [lx0 + 150, lx1 - 150]) scharnier(b, { soort: 'gangjarn75', pos: [x, yAchter, vlak], n: [0, 1, 0], as: [1, 0, 0], draaias: [1, 0, 0], groep: 'deksel', toelichting: 'deksel aan de afdekregel achter' });
    if (w && k === 0) {
      const y0 = Math.max(kl[0] + 70, w.y0 + 5), y1 = Math.min(kl[kl.length - 1], w.y1 - 5);
      for (const [a, c] of kl.length === 3 ? [[y0, kl[1]], [kl[1] + 70, y1]] : [[y0, y1]]) b.bekleding({ naam: 'Cellplast EPS 50 (onder het deksel gelijmd)', poly: [[w.x0 + 3, a, vlak - 50], [w.x1 - 3, a, vlak - 50], [w.x1 - 3, c, vlak - 50], [w.x0 + 3, c, vlak - 50]], n: [0, 0, 1], as: [1, 0, 0], t: 50, kleur: '#eef0f2', kg: 0.3 });
    }
    b.eind();
  }
  // sneeuw op het deksel (Torsby ± 3 kN/m²): een dekselplank tussen de klampen
  const L = kl[1] - kl[0] - 70;   // de grootste overspanning (gelijke vakken)
  b.buiging({ naam: 'Dekselplank (sneeuw)', L, t: 28, w: 120, n: 1, P: 3e-3 * 120 * L });
}

/**
 * Bodem van planken 28 × 120 (zoals de Torsby-bak, daar 19 × 100) met 5 mm spleet, per vak op drie regels 45 × 70
 * plat op de grond, van boven geschroefd. Van de voorplanken (17 mm achter de voorkant) tot de achterwand; in het
 * wintervak binnen de binnenwanden, achter de geïsoleerde voorplanken.
 * @param {Bak} G
 * @param {{x0: number, x1: number, y0: number, y1: number} | null} w
 */
function bodemPlanken(G, w) {
  const { b, n, xp, yv, ya, pw, tp } = G;
  const A = assen(b);
  for (let k = 0; k < n; k++) {
    const winter = w && k === 0;
    const x0 = winter ? w.x0 : xp[k] + pw + (k >= 1 ? tp : 0), x1 = winter ? w.x1 : xp[k + 1];
    const y0 = winter ? w.y0 : yv - 17, y1 = winter ? w.y1 : ya;
    b.begin('Bodem', 'planken met 5 mm spleet op drie regels');
    for (const x of [x0 + 10, (x0 + x1) / 2 - 35, x1 - 80]) A.blok('Bodemregel', '45x70', [x, y0, 0], [x + 70, y1, 45], { opmerking: 'plat op de grond (of op een paar tegels)' });
    laag(A, { naam: 'Bodemplank', maat: '28x120', s: [x0, x1], r: [y0, y1], vlak: 45, spleet: 5, label: undefined, bevestiging: 'buiten', buiten: true, extra: { opmerking: '5 mm spleet: water loopt weg, wormen kunnen erdoor' } });
    b.eind();
  }
}

/** Gaasbodem 5 × 5 mm onder de hele bak, rondom 100 mm omhoog tegen de binnenkant van de wanden geniet. @param {Bak} G */
function gaasbodem(G) {
  const { b, X, yv, ya, ta, tp } = G;
  const y0 = yv - ta, y1 = ya, x0 = -X + tp, x1 = X - tp;
  b.bekleding({ naam: 'Gaasbodem 5 × 5 mm', poly: [[x0, y0, -1], [x1, y0, -1], [x1, y1, -1], [x0, y1, -1]], n: [0, 0, 1], as: [1, 0, 0], t: 1, kleur: '#8c9196', kg: 1, doorzicht: 0.5 });
  const m2 = ((x1 - x0 + 200) * (y1 - y0 + 200)) / 1e6;
  b.artikel('muisgaas', Math.ceil(m2 * 10) / 10, 'gaasbodem onder de bak, rondom 100 mm omhoog tegen de wanden');
  b.artikel('gaasnietjes', 1, 'gaas om de 100 mm tegen de onderste planken nieten');
}

/**
 * Regels van de gemeente (Torsby kommun, avfallsföreskrifter SuToHaMu §§ 28–29, torsby.se "Kompostering av
 * matavfall") en de inhoud per persoon (vuistregel Zweedse gemeenten: ≥ 50 l geïsoleerd, ≥ 100 l ongeïsoleerd).
 * @param {Bak} G
 * @param {{ p: any, mat: boolean, muis: boolean, w: {x0: number, x1: number, y0: number, y1: number} | null, strovak: boolean }} o
 */
function torsby(G, { p, mat, muis, w, strovak }) {
  const { b, n, vb, D, H, pw } = G;
  const nComp = strovak ? n - 1 : n;
  if (muis) b.infoRegel('Skadedjurssäker', 'openingen ≤ 5 mm, gaasbodem 5 × 5 mm, deksels op elk vak, ventilatie door de spleten');
  if (w) b.infoRegel('Wintervak', sjabloon('{l} l binnen, 50 mm cellplast rondom en in het deksel', { l: Math.round(((w.x1 - w.x0) * (w.y1 - w.y0) * H) / 1e6) }));
  if (strovak) b.infoRegel('Strövak', 'laatste vak: strooisel (zaagsel, houtsnippers, bladeren); bij elke emmer matavfall een schep erover');
  if (!mat) return;
  b.melding('info', 'Torsby kommun: wie matavfall op de eigen tomt composteert, meldt dat vooraf bij de miljö-, bygg- och räddningsnämnd (kompostanmälan, avfallsföreskrifter § 29). De bak moet skadedjurssäker zijn – geen openingen groter dan 5–8 mm (hier 5 mm) – en goed geventileerd; de compost gebruik je op de eigen tomt. Overleg in een dichtbebouwd gebied met de buren over de plek. Tuinafval mag zonder melding (§ 28).');
  const nodig = w ? 50 * p.personen : 100 * p.personen;
  const inhoud = w ? ((w.x1 - w.x0) * (w.y1 - w.y0) * H) / 1e6 : (nComp * vb * (D - pw) * H) / 1e6;
  b.infoRegel('Inhoud matavfall', sjabloon('{l} l ({soort}); nodig ± {nodig} l voor {p} personen', { l: Math.round(inhoud), soort: w ? 'wintervak, geïsoleerd' : 'ongeïsoleerd', nodig, p: p.personen }));
  if (inhoud < nodig) b.melding('let op', sjabloon('De bak is klein voor {p} personen: {l} l, de gemeenten rekenen met ± {nodig} l. Kies grotere vakken of een vak meer.', { p: p.personen, l: Math.round(inhoud), nodig }));
  if (!w) b.melding('info', 'Zonder isolatie ligt de compost in de winter in Värmland stil. Kies een wintervak of breng het matavfall in de winter naar de inzameling.');
  if (!strovak) b.melding('info', 'Tip uit de Torsby-bouwbeschrijving: houd een vak (of een emmer) strooisel bij de hand en strooi het over elke lading matavfall – dat houdt de compost luchtig en zonder geur.');
}
