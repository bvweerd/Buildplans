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
import { scharnier } from '../bouwstenen/deksel.js';
import { dakArtikelen } from '../bouwstenen/dak.js';
import { sjabloon } from '../taal.js';
import { afwerkingParameter, bevMatParameter, houtsoortParameter, schroefType, HOUT_BUITEN } from '../bouwstenen/parameters.js';

const add = (a, c) => a.map((v, i) => v + c[i]), mul = (a, s) => a.map((v) => v * s);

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
    { id: 'dekselSoort', label: 'Deksel', groep: 'Gebruik', type: 'keuze', standaard: 'gedeeld', opties: [{ waarde: 'gedeeld', label: 'in twee delen: de voorste helft klapt naar achteren (licht, voor de dagelijkse emmer)' }, { waarde: 'heel', label: 'één deel' }], zichtbaar: (p) => p.deksels || p.muisdicht || p.wintervak || p.gebruik === 'mat', hint: 'onder afschot met dakleer; een ketting houdt het open deksel tegen' },
    { id: 'voorkant', label: 'Voorkant', groep: 'Gebruik', type: 'keuze', standaard: 'planken', opties: [{ waarde: 'planken', label: 'losse planken (één voor één eruit)' }, { waarde: 'borden', label: 'borden van drie planken met klampen (minder vaak tillen)' }] },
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
    voorkant({ b, n, H, xp, yv, pw, tp, ta, wp }, { borden: p.voorkant === 'borden', winter, muis, bodemZ: bodem === 'planken' ? 80 : 0 });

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
    const G = { b, n, vb, D, H, xp, X, yv, ya, pw, tp, ta, wp, z0, rijen, kStoot, xStoot };
    const w = winter ? wintervak(G) : null;
    if (metDeksel) deksels(G, { alle: muis || p.deksels, w, gedeeld: p.dekselSoort !== 'heel', rho: p.materiaal === 'tryck' ? 600 : 500 });
    if (bodem === 'planken') bodemPlanken(G, w);
    if (bodem === 'gaas' || muis) gaasbodem(G);
    torsby(G, { p, mat, muis, w, strovak });

    // ---- sterkte: zijdelingse druk van de compost (± 3 kN/m² onderin) op een plank ----
    b.buiging({ naam: 'Wandplank (compostdruk)', L: vb + pw, t: tp, w: wp, n: 1, P: 0.625 * 3e-3 * wp * (vb + pw), duration: 'long', limit: 100 });
    b.buiging({ naam: 'Voorplank (compostdruk, los)', L: vb + 20, t: tv, w: wp, n: 1, P: 0.625 * 3e-3 * wp * vb, duration: 'long', limit: 100 });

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
    b.stap(muis ? 'Schroef per voorpaal een afstandslat en een voorlat op de voorkant: de voorplanken schuiven er van boven in (geen greepgaten: de bak blijft muisdicht).' : 'Schroef per voorpaal een afstandslat en een voorlat op de voorkant: de voorplanken schuiven er van boven in. Boor in elke ' + (p.voorkant === 'borden' ? 'bovenste plank van een bord' : 'voorplank') + ' twee greepgaten (2× Ø30, ertussen uitzagen) ± 135 mm van de uiteinden, zodat je ze er uit kunt tillen.');
    if (p.voorkant === 'borden') b.stap('Schroef de voorplanken per drie (of twee) tot een bord: twee klampen 28 × 70 aan de binnenkant, van binnenuit geschroefd. Een bord schuif je in één keer uit de sponning.');
    if (winter) b.stap('Wintervak: schroef de stijlen tegen de achterwand, zet 50 mm cellplast in de spouw tussen de palen en tussen de stijlen, en schroef de binnenwanden er dicht tegen elkaar op. Lijm cellplast op de achterkant van de voorplanken van het wintervak (cellplastlim).');
    if (metDeksel) {
      b.stap('Zaag de opdikkingen schuin (twee uit één plank 45 × 145) en schroef ze op de afdekregels; schroef de dekselregel op zijn kant achter op de afdekregel. Zo ligt het deksel onder afschot: regen loopt naar voren af en drupt via de schort vóór de bak.');
      b.stap((p.dekselSoort !== 'heel' ? 'Maak per vak twee dekseldelen: ' : 'Maak per vak een deksel: ') + 'planken dwars op twee klampen (van onderaf geschroefd), voor de voorklamp met de schort en de greep. Spijker dakleer (ytpapp) over het deksel en zet het 100 mm om de randen.' + (winter ? ' Lijm cellplast onder het deksel van het wintervak, tussen de klampen.' : ''));
      b.stap((p.dekselSoort !== 'heel' ? 'Zet twee scharnieren bovenop over de naad (de voorste helft klapt naar achteren op de achterste) en twee achter op dekselregel en deksel. ' : 'Zet twee scharnieren achter op dekselregel en deksel. ') + 'Draai een oogschroef in de achterste klamp en een in de dekselregel en hang de ketting ertussen: open blijft het deksel net over de loodlijn staan en klapt het niet naar achteren.');
    }
    if (bodem === 'planken') b.stap('Bodem: leg per vak drie regels 45 × 70 plat van voor naar achter en schroef de bodemplanken erop, 5 mm spleet (water loopt weg, wormen kunnen erdoor).');
    if (bodem === 'gaas' || muis) b.stap('Gaas: leg gaas 5 × 5 mm onder de bak, zet het rondom 100 mm omhoog tegen de onderste planken en niet het om de 100 mm vast.' + (muis ? ' Controleer dat nergens een opening groter dan 5 mm blijft.' : ''));
    if (afdek) b.stap('Schroef de afdekregels op de palen: eerst achter over de hele lengte, dan over elke wand tot aan de voorkant van de paal.');
    b.stap((p.voorkant === 'borden' ? 'Schuif de borden in de sponningen.' : 'Schuif de voorplanken in de sponningen.') + ' Vul het eerste vak; zet het om naar het tweede als het warm is geworden, en laat het rijpen in het derde.');
  },
};

/** Geometrie van de bak, gedeeld door de onderdelen hieronder. */
/** @typedef {{ b: any, n: number, vb: number, D: number, H: number, xp: number[], X: number, yv: number, ya: number, pw: number, tp: number, ta: number, wp: number, z0: number, rijen: {a0: number, a1: number}[], kStoot: number, xStoot: number | null }} Bak */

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
 * Voorkant per vak: losse planken die achter de voorlatten in de sponning schuiven, of borden van (hooguit) drie
 * planken met twee klampen 28 × 70 aan de binnenkant (binnen de opening, vrij van palen en afdekregels): minder
 * vaak tillen. Wintervak: cellplast op de achterkant, bij borden tussen de klampen. Zonder muisdicht twee greepgaten
 * (in de bovenste plank van elk bord); muisdicht: met het deksel open van boven eruit tillen.
 * @param {{ b: any, n: number, H: number, xp: number[], yv: number, pw: number, tp: number, ta: number, wp: number }} G
 * @param {{ borden: boolean, winter: boolean, muis: boolean, bodemZ: number }} o
 */
function voorkant(G, { borden, winter, muis, bodemZ }) {
  const { b, n, H, xp, yv, pw, tp, ta, wp } = G;
  const vRijen = verdeelPlanken(0, H, wp, 0), m = vRijen.length;
  // borden: zo gelijk mogelijk verdeeld, hooguit drie planken per bord
  const nB = Math.ceil(m / 3), groepen = [];
  for (let i = 0, j = 0; i < nB; i++) { const k = Math.round(((i + 1) * m) / nB); groepen.push(vRijen.slice(j, k)); j = k; }
  for (let k = 0; k < n; k++) {
    const xa = xp[k] + pw - 10, xb = xp[k + 1] + 10, wv = winter && k === 0;
    const xi0 = xp[k] + pw + (k >= 1 ? tp : 0) + (wv ? tp : 0), xi1 = xp[k + 1] - (wv ? tp : 0);
    const kl = [xi0 + 15, xi1 - 85];                                     // klampen 70 breed, 15 mm van de wanden
    const e0 = xp[0] + pw + tp + 3, e1 = xp[1] - tp - 3;                 // cellplast wintervak
    const naam = wv ? 'Voorplank wintervak (met cellplast)' : 'Voorplank';
    for (const rij of borden ? groepen : vRijen.map((r) => [r])) {
      const z0 = rij[0].a0, z1 = rij[rij.length - 1].a1;
      if (borden) b.begin(wv ? 'Voorbord wintervak' : 'Voorbord', 'planken op twee klampen aan de binnenkant; als één bord in de sponning');
      for (const r of rij) {
        if (wv) {
          const stukken = borden ? [[e0, kl[0] - 2], [kl[0] + 72, kl[1] - 2], [kl[1] + 72, e1]] : [[e0, e1]];
          for (const [c0, c1] of stukken) b.bekleding({ naam: 'Cellplast EPS 50 (op de voorplank gelijmd)', poly: [[c0, yv - 17, r.a0], [c1, yv - 17, r.a0], [c1, yv - 17, r.a1], [c0, yv - 17, r.a1]], n: [0, 1, 0], as: [1, 0, 0], t: 50, kleur: '#eef0f2', kg: 0.1 });
        }
        b.blok({ naam: borden ? naam : `${naam} (los)`, doorsnede: '28x120', rip: r.rip, ripSneden: 1, min: [xa, yv - ta, r.a0], max: [xb, yv - ta + tp, r.a1], los: borden ? 'bord: schuift met de klampen in de sponning achter de voorlatten' : 'schuift in de sponning achter de voorlatten', opmerking: muis ? 'met het deksel open er van boven uit te tillen' : r === rij[rij.length - 1] ? 'twee greepgaten' : undefined });
        // twee greepgaten (2× Ø30 h.o.h. 70, ertussen uitzagen) bij de uiteinden: daar is het buigend moment klein
        if (r.a1 - r.a0 < 80 || muis || r !== rij[rij.length - 1]) continue;
        const zm = (r.a0 + r.a1) / 2;
        for (const xc of [xp[k] + pw + 25 + 110, xp[k + 1] - 25 - 110])
          b.gat({ pos: [xc - 35, yv - ta, zm], dir: [0, 1, 0], d: 30, L: tp, tot: [xc + 35, yv - ta, zm], label: 'greepgat 30 × 100 (2× Ø30 hart op hart 70, ertussen uitzagen)' });
      }
      if (!borden) continue;
      const zk0 = Math.max(z0, bodemZ);                                  // vrij van de bodem
      for (const x0 of kl) {
        b.blok({ naam: 'Klamp voorbord', doorsnede: '28x70', min: [x0, yv - 17, zk0], max: [x0 + 70, yv + 11, z1], los: 'hoort bij het bord', opmerking: 'aan de binnenkant, binnen de opening' });
        for (const r of rij) {
          const a = Math.max(r.a0, zk0), c = Math.min(r.a1, z1);
          if (c - a > 20) b.schroef({ paar: true, pos: [x0 + 35, yv + 11, (a + c) / 2], dir: [0, -1, 0], door: 28, ontvang: tp, inslag: 20, type: 'trallskruv', label: 'klamp–voorplank (van binnenuit)' });
        }
      }
      b.eind();
    }
  }
}

/**
 * Deksels: per vak (alle) of alleen op het wintervak, onder afschot met dakleer zodat de regen eraf loopt. Op de
 * afdekregels van de wanden een opdikking (45 breed, voor 20, achter 120 mm), achter een dekselregel 45 × 120 op
 * zijn kant; het deksel ligt daarop. Planken 28 × 120 van voor naar achter op klampen; voor een voorklamp die op de
 * voorlatten rust (dicht: geen muizengat tussen deksel en voorkant) en een schort met greep. Gedeeld: de voorste helft
 * klapt met twee scharnieren bovenop naar achteren op de achterste (de dagelijkse emmer), het hele deksel draait
 * achter om de dekselregel. Een ketting tussen de achterste klamp en de dekselregel houdt het open deksel net voorbij
 * verticaal vast: het klapt niet naar achteren.
 * @param {Bak} G
 * @param {{ alle: boolean, w: {x0: number, x1: number, y0: number, y1: number} | null, gedeeld: boolean, rho: number }} o
 */
function deksels(G, { alle, w, gedeeld, rho }) {
  const { b, n, H, xp, X, yv, ya, pw, tp, ta, kStoot, xStoot } = G;
  const ya0 = ya - pw - 11, yB = ya0 + 45, yS = yv - ta - 2 * tp - 3, zA = H + tp, h0 = 20, hR = 120;
  const tg = (hR - h0) / (ya0 - yv), cf = Math.cos(Math.atan(tg)), sf = Math.sin(Math.atan(tg));
  const zu = (y) => zA + h0 + (y - yv) * tg, dz = tp / cf;                 // onderkant deksel; dikte verticaal
  const nL = [0, -sf, cf], vs = [0, tp * sf, tp * sf * tg];                // normaal; verschuiving: eindvlakken loodrecht
  const Q = (y, x, h = 0) => [x, y - h * sf, zu(y) + h * cf];
  
  // ---- steun: dekselregel achter en opdikkingen op de afdekregels ----
  b.begin('Afschotregels', 'opdikkingen op de afdekregels en een regel achter: het deksel ligt onder afschot');
  for (const [a, c] of xStoot === null ? [[-X - 11, X + 11]] : [[-X - 11, xStoot], [xStoot, X + 11]]) b.blok({ naam: 'Dekselregel achter', doorsnede: '45x120', min: [a, ya0, zA], max: [c, yB, zA + hR], opmerking: xStoot === null ? 'op zijn kant op de afdekregel achter' : 'op zijn kant; stoot op het midden van een paal' });
  for (const [k, x0] of xp.entries()) for (const dx of k === kStoot ? [-24, 24] : [0]) b.schroef({ paar: k !== kStoot, pos: [x0 + pw / 2 + dx, ya0 + 22.5, zA + hR], dir: [0, 0, -1], door: hR, ontvang: H + tp, inslag: tp + 50, type: 'konstruktionsskruv6', label: 'dekselregel–afdekregel–paal' });
  for (let k = 0; k <= n; k++) {
    const xw = k === 0 ? -X - 11 : k === n ? X + 11 - 45 : xp[k] + pw / 2 - 22.5, P = (y, z) => [xw, y, z];
    b.deel({ naam: 'Opdikking deksel', doorsnede: '45x145', poly: [P(yv, zA), P(ya0, zA), P(ya0, zu(ya0)), P(yv, zu(yv))], n: [1, 0, 0], as: [0, 1, 0], opmerking: `schuin gezaagd: ${h0} mm voor, ${hR} mm achter (twee uit één plank)` });
    for (const y of [yv + 100, Math.min((yv + ya0) / 2 + 60, yv + (70 - h0) / tg)]) b.schroef({ pos: [xw + 22.5, y, zu(y)], dir: [0, 0, -1], door: zu(y) - zA, ontvang: tp, inslag: 20, type: schroefType(zu(y) - zA + 20, true), label: 'opdikking–afdekregel' });
  }
  b.eind();

  // ---- deksels: planken dwars (langs x) op twee klampen van voor naar achter, binnen de opening ----
  const yM = (yS + yB) / 2, kg = { voor: 0, heel: 0, ketting: 0 };
  const delen = gedeeld ? [{ y0: yS, y1: yM - 2, voor: true }, { y0: yM + 2, y1: yB, voor: false }] : [{ y0: yS, y1: yB, voor: true }];
  const zT = (y) => zu(y) + dz;
  let m2 = 0, overspanning = 0;
  for (let k = 0; k < n; k++) {
    if (!alle && !(w && k === 0)) continue;
    const lx0 = k === 0 ? -X - 11 : xp[k] + pw / 2 + 2, lx1 = k === n - 1 ? X + 11 : xp[k + 1] + pw / 2 - 2, Wl = lx1 - lx0;
    const kx0 = (k === 0 ? xp[0] + pw + 11 : xp[k] + 120) + 10, kx1 = (k === n - 1 ? xp[n] - 11 : xp[k + 1] - 25) - 10;
    const kl = [kx0, kx1 - 70];
    overspanning = Math.max(overspanning, kl[1] - kl[0] - 70);
    b.begin(w && k === 0 ? 'Deksel wintervak' : 'Deksel', gedeeld ? 'twee delen: de voorste helft klapt bovenop naar achteren, het geheel draait achter' : 'planken op klampen, schort met greep voor, scharnieren achter');
    let gewHeel = 0;
    for (const d of delen) {
      // klampen van voor naar achter: achter de voorklamp (of de naad) tot vóór de dekselregel (of de naad)
      const ky0 = d.voor ? yv + 2 : d.y0 + 3, ky1 = d.voor && gedeeld ? d.y1 - 3 : ya0 - 3 - 28 * sf;
      for (const x0 of kl) b.deel({ naam: 'Dekselklamp', doorsnede: '28x70', poly: [Q(ky0, x0), Q(ky0, x0 + 70), Q(ky1, x0 + 70), Q(ky1, x0)], n: mul(nL, -1), as: [0, cf, sf], opmerking: 'plat onder de planken, binnen de opening' });
      let vol = 2 * 28 * 70 * ((ky1 - ky0) / cf);
      if (d.voor) {
        // voorklamp: onderkant plat op voorlatten en voorplanken (dicht), bovenkant onder het deksel
        const f0 = yS + tp, f1 = yv - 1, z0 = H, o0 = zu(f0) - z0 - 45, o1 = zu(f1) - z0 - 45;
        b.deel({ naam: 'Voorklamp deksel', doorsnede: '45x95', rip: f1 - f0, ripSneden: 1, poly: [[lx0, f0, z0], [lx1, f0, z0], [lx1, f1, z0], [lx0, f1, z0]], n: [0, 0, 1], as: [1, 0, 0], verschuif: [[0, 0, o0], [0, 0, o0], [0, 0, o1], [0, 0, o1]], opmerking: 'bovenkant schuin (afschot); ligt dicht op de voorlatten' });
        b.blok({ naam: 'Schort deksel', doorsnede: '28x70', min: [lx0, yS, zu(yS) - 70], max: [lx1, yS + tp, zu(yS)], afschuin: { richting: [0, -1, -1], maat: 6 }, opmerking: 'hangt vóór de voorlatten' });
        for (const x of [lx0 + 60, (lx0 + lx1) / 2, lx1 - 60]) b.schroef({ pos: [x, yS, zu(yS) - 20], dir: [0, 1, 0], door: tp, ontvang: f1 - f0, inslag: 40, type: 'konstruktionsskruv5', label: 'schort–voorklamp' });
        b.beslag({ id: 'greepstang', pos: [(lx0 + lx1) / 2, yS, zu(yS) - 40], n: [0, -1, 0], as: [1, 0, 0], maat: [180, 12, 30], label: 'greep 160', toelichting: gedeeld ? 'voorste helft optillen' : 'deksel optillen' });
        vol += 45 * (f1 - f0) * Wl + 28 * 70 * Wl;
      }
      // planken dwars, rijen langs de helling (2 mm spleet), elk op beide klampen en voor op de voorklamp
      // achteraan een hele plank (ook boven de dekselregel nog op de klampen), een eventuele smalle voor
      const Ld = (d.y1 - d.y0) / cf;
      for (const r of verdeelPlanken(0, Ld, 120, 2, 60)) {
        const y0 = d.y1 - r.a1 * cf, y1 = d.y1 - r.a0 * cf;
        b.deel({ naam: 'Dekselplank', doorsnede: '28x120', rip: r.rip, ripSneden: 1, poly: [Q(y0, lx0), Q(y0, lx1), Q(y1, lx1), Q(y1, lx0)], n: nL, as: [1, 0, 0], verschuif: [vs, vs, vs, vs], opmerking: 'onder dakleer; 2 mm spleet' });
        const o0 = Math.max(y0, ky0), o1 = Math.min(y1, ky1 - 30 * sf), yk = (o0 + o1) / 2;
        if (o1 - o0 > 25) for (const x0 of kl) b.schroef({ paar: o1 - o0 > 60, pos: Q(yk, x0 + 35, -28), dir: nL, door: 28, ontvang: tp, inslag: 20, type: 'trallskruv', label: 'klamp–dekselplank (van onderaf)' });
        if (d.voor && y0 < yv - 1 && y1 > yS + tp) {
          const yq = (Math.max(y0, yS + tp) + Math.min(y1, yv - 1)) / 2, door = zu(yq) - H;
          for (const x of [lx0 + 60, lx1 - 60]) b.schroef({ paar: true, pos: [x, yq, H], dir: [0, 0, 1], door, ontvang: tp, inslag: 20, type: schroefType(door + 20, true), label: 'voorklamp–dekselplank (van onderaf)' });
        }
      }
      // wintervak: 50 mm cellplast onder de planken, tussen de klampen
      if (w && k === 0) b.bekleding({ naam: 'Cellplast EPS 50 (onder het deksel)', poly: [Q(ky0, kl[0] + 72), Q(ky0, kl[1] - 2), Q(ky1, kl[1] - 2), Q(ky1, kl[0] + 72)], n: mul(nL, -1), as: [1, 0, 0], t: 50, kleur: '#eef0f2', kg: 0.3 });
      // dakleer over het deel, 100 mm om de randen gezet
      const T = (y, x) => add(Q(y, x, tp), vs);
      b.bekleding({ naam: 'Dakleer (ytpapp) op het deksel', poly: [T(d.y0, lx0), T(d.y0, lx1), T(d.y1, lx1), T(d.y1, lx0)], n: nL, as: [1, 0, 0], t: 3, kleur: '#2f3033', kg: 0 });
      const opp = (Wl * (d.y1 - d.y0)) / cf / 1e6;
      m2 += ((Wl + 200) * ((d.y1 - d.y0) / cf + 200)) / 1e6;
      vol += tp * Wl * ((d.y1 - d.y0) / cf);
      const gew = (vol / 1e9) * rho + opp * 4;
      if (d.voor) kg.voor = gew;
      gewHeel += gew;
    }
    kg.heel = Math.max(kg.heel, gewHeel);
    // scharnieren: achter op dekselregel en deksel (één vlak), gedeeld ook bovenop over de naad
    for (const x of [lx0 + 150, lx1 - 150]) scharnier(b, { soort: 'gangjarn75', pos: [x, yB, zT(yB) - 18], n: [0, 1, 0], as: [1, 0, 0], draaias: [1, 0, 0], groep: 'deksel', toelichting: 'deksel aan de dekselregel achter' });
    if (gedeeld) for (const x of [lx0 + 150, lx1 - 150]) scharnier(b, { soort: 'gangjarn75', pos: add(Q(yM, x, tp), vs), n: nL, as: [1, 0, 0], draaias: [1, 0, 0], groep: 'vouwnaad', toelichting: 'bovenop over de naad: de voorste helft klapt naar achteren' });
    // ketting: van het achtereind van een klamp naar de voorkant van de dekselregel, lengte zo dat het deksel 100° opengaat
    const xc = kl[0] + 35, ka = ya0 - 3 - 28 * sf - 40, L0 = Q(ka, xc, -28), Wk = [xc, ya0, zA + 30];
    const ay = yB, az = zT(yB) - 18, th = (100 * Math.PI) / 180, dy = L0[1] - ay, dzz = L0[2] - az;
    const Lo = [ay + dy * Math.cos(th) + dzz * Math.sin(th), az - dy * Math.sin(th) + dzz * Math.cos(th)];
    const lang = Math.hypot(Lo[0] - Wk[1], Lo[1] - Wk[2]), kort = Math.hypot(L0[1] - Wk[1], L0[2] - Wk[2]);
    const zak = Math.sqrt(Math.max(0, (lang / 2) ** 2 - (kort / 2) ** 2));
    b.ketting([L0, [xc, (L0[1] + Wk[1]) / 2, (L0[2] + Wk[2]) / 2 - zak], Wk]);
    kg.ketting = lang;
    b.eind();
  }
  const nD = alle ? n : 1;
  b.artikel('katting8', Math.ceil((nD * (kg.ketting + 60)) / 2000), sjabloon('ketting ± {l} cm per deksel: houdt het open deksel tegen (klapt niet naar achteren)', { l: Math.round((kg.ketting + 60) / 10) }));
  b.artikel('oogschroef', 2 * nD, 'ketting aan de achterste klamp en de dekselregel');
  dakArtikelen(b, 'ytpapp', m2);
  b.infoRegel('Deksel', gedeeld
    ? sjabloon('voorste helft ± {v} kg (optillen ± {fv} kg), heel ± {h} kg (± {fh} kg); afschot {a}°, dakleer', { v: Math.round(kg.voor), fv: Math.round(kg.voor / 2), h: Math.round(kg.heel), fh: Math.round(kg.heel / 2), a: Math.round((Math.atan(tg) * 180) / Math.PI) })
    : sjabloon('± {h} kg (optillen ± {fh} kg); afschot {a}°, dakleer', { h: Math.round(kg.heel), fh: Math.round(kg.heel / 2), a: Math.round((Math.atan(tg) * 180) / Math.PI) }));
  if (!gedeeld && kg.heel / 2 > 10) b.melding('let op', sjabloon('Het deksel weegt ± {h} kg: je tilt ± {f} kg aan de greep. Kies een gedeeld deksel: dan til je voor de dagelijkse emmer alleen de voorste helft.', { h: Math.round(kg.heel), f: Math.round(kg.heel / 2) }));
  // sneeuw op het deksel (Torsby ± 3 kN/m²): een dekselplank tussen de klampen
  b.buiging({ naam: 'Dekselplank (sneeuw)', L: overspanning, t: 28, w: 120, n: 1, P: 0.625 * 3e-3 * 120 * overspanning, duration: 'medium' });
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
