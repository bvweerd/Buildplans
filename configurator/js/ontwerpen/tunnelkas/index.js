// Tunnelkas (boogkas) met houten ladderbogen: ronde of gotische bogen uit een buitenlat en een binnenlat, koud over een
// mal gebogen, met klosjes ertussen (lat, klosjes, lat), op een syll 45 × 145 aan beide langszijden; gordingen 45 × 70
// aan de binnenkant van de bogen, windverbandstrips in de eindvakken; kopgevels met een stijlwerk en een deur in beide
// gevels. Bekleding: kasfolie in klemprofielen (standaard) of buigbaar polycarbonaat 10 mm met H-profielen op de bogen.
// Assen: x = lengte (0 … L), y = breedte (0 … B), z = hoogte; de bogen staan in vlakken x = const.
//
// Concept: docs/tunnelkas-concept.md. De constructie (belasting, draagsysteem, boog en klosjesschema) staat in
// constructie.js; hier: syll en fundering → bogen (+ nok) → gordingen → dwarslat of steunrijen → zijwand → kopgevels →
// bekleding → windverband → verankering, maten, info en stappen.
import { binnen, norm, ruimteIndex, volume } from '../../kern/geo.js';
import { parseMaat } from '../../kern/catalogus.js';
import { afwerkingParameter, bevMatParameter, houtsoortParameter, sneeuwParameter, windParameter, WIND_QP } from '../../bouwstenen/parameters.js';
import { boog } from '../../bouwstenen/boog.js';
import { kasdeur } from '../../bouwstenen/deur.js';
import { MAXL, kskr } from '../../bouwstenen/balk.js';
import { korbeel } from '../../bouwstenen/schoor.js';
import { BEKLEDING, BX, HOH, LAT, MAT, PC_B, SVEGEN, ZC, kiesBoog, normVan, plaatLengte, trekVerbinding } from './constructie.js';

const SY = '45x145', RG = '45x70';
const FOLIE_B = [4000, 5000, 6000, 7000, 8000, 9000, 10000, 12000, 14000]; // gangbare rolbreedtes växthusplast
const PC_L = [2000, 3000, 4000, 5000, 6000, 7000];                         // kanaalplaat 10 mm: lengtes (bouwmarkt)
const kN = (v) => v.toFixed(1).replace('.', ',');
const nl = (v, d = 2) => v.toFixed(d).replace('.', ',');

/** Stukken tot MAXL langs x met de naad op een van de gegeven plekken (verspringend met `verschuif`). */
function delen(x0, x1, plekken, verschuif = 0) {
  const uit = []; let s = x0;
  while (x1 - s > MAXL - verschuif) { const c = plekken.filter((c2) => c2 > s + 600 && c2 - s <= MAXL - verschuif).pop(); if (c === undefined) break; uit.push([s, c]); s = c; }
  uit.push([s, x1]);
  return uit;
}

export const tunnelkas = {
  id: 'tunnelkas', naam: 'Tunnelkas met gebogen houten bogen', sv: 'Tunnelväxthus med böjda träbågar', categorie: 'Tuin & terras', buiten: true,
  beschrijving: 'Halfronde tunnelkas: ladderbogen uit twee latten met klosjes ertussen, die je zelf over een mal buigt, op een syll aan beide langszijden, met gordingen en windverband. Kopgevels met een deur aan beide kanten; kasfolie in klemprofielen of buigbaar polycarbonaat.',
  parameters: [
    // de lengte gaat in hele kanaalplaten van 2100 (+ 10 H-profiel): dan past elke boogafstand (2, 3 of 4 vakken per plaat)
    { id: 'lengte', label: 'Lengte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: plaatLengte(2), max: plaatLengte(7), stap: PC_B + 10, standaard: plaatLengte(4), hint: `in hele kanaalplaten van ${PC_B} breed: de bogen staan om de ${Math.round(HOH[0])}, ${Math.round(HOH[1])} of ${Math.round(HOH[2])} mm (2, 3 of 4 vakken per plaat), wat de sterkte vraagt` },
    { id: 'breedte', label: 'Breedte (buitenkant syll)', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 4000, max: 6000, stap: 100, standaard: 5000, hint: 'halve cirkel: de hoogte is ± de halve breedte' },
    { id: 'bekleding', label: 'Bekleding', groep: 'Bekleding en deuren', type: 'keuze', standaard: 'folie', opties: [{ waarde: 'folie', label: 'kasfolie 200 µm in klemprofielen' }, { waarde: 'pc', label: 'polycarbonaat kanaalplaat 10 mm (gebogen)' }] },
    { id: 'zijwand', label: 'Zijwanden', groep: 'Bekleding en deuren', type: 'keuze', standaard: 'oprolbaar', zichtbaar: (p) => p.bekleding === 'folie', opties: [{ waarde: 'oprolbaar', label: 'oprolbaar tot ± 1 m (folie op een rolbuis met slinger)' }, { waarde: 'vast', label: 'vast (folie tot de syll)' }], hint: 'ventilatie: in de zomer de zijwanden open' },
    { id: 'fundering', label: 'Fundering', groep: 'Afmetingen', type: 'keuze', standaard: 'poeren', opties: [{ waarde: 'poeren', label: 'betonpoeren onder de syll (tot onder de vorstgrens)' }, { waarde: 'band', label: 'doorlopende betonband rondom (syll overal ondersteund, drempel bij de deuren)' }], hint: 'poeren: minder beton en graafwerk; band: de syll ligt overal op, de kas is zwaarder verankerd en de deuren krijgen een stenen drempel' },
    { id: 'oprollen', label: 'Oprollen', groep: 'Bekleding en deuren', type: 'keuze', standaard: 'hand', zichtbaar: (p) => p.bekleding === 'folie' && p.zijwand === 'oprolbaar', opties: [{ waarde: 'hand', label: 'met de hand (slinger)' }, { waarde: 'motor', label: 'elektrisch: 24 V-motor per zijwand met thermostaat (230 V-aansluiting nodig)' }], hint: 'de motor rolt de zijwanden op boven ± 25 °C en weer neer onder ± 18 °C; hij klimt mee op een klimarm aan een paaltje buiten de achtergevel' },
    { id: 'deurBreedte', label: 'Breedte deurblad', groep: 'Bekleding en deuren', type: 'getal', eenheid: 'mm', min: 700, max: 1000, stap: 10, standaard: 1000, hint: 'een deur in beide kopgevels, zo hoog als onder de boog past (max. 1850), met een luik erboven als er ruimte is' },
    { id: 'winter', label: 'Sneeuw in de winter', groep: 'Belasting', type: 'keuze', standaard: 'vegen', opties: [{ waarde: 'vegen', label: 'sneeuw vegen of folie eraf (max. ± 10 cm op de tunnel)' }, { waarde: 'staan', label: 'sneeuw blijft liggen (volle sneeuwlast)' }], hint: 'bij volle sneeuw krijgt de boog een dwarslat of, als dat niet genoeg is, twee rijen steunpalen' },
    { id: 'boogafstand', label: 'Boogafstand', groep: 'Belasting', type: 'keuze', standaard: 'auto', opties: [{ waarde: 'auto', label: 'automatisch (zo ruim als de sterkte toelaat)' }, { waarde: '2', label: `${Math.round(HOH[0])} mm (2 vakken per kanaalplaat)` }, { waarde: '3', label: `${Math.round(HOH[1])} mm (3 vakken per kanaalplaat)` }, { waarde: '4', label: `${Math.round(HOH[2])} mm (4 vakken per kanaalplaat)` }], hint: 'dichter = meer bogen en een lagere benutting' },
    { id: 'sterkte', label: 'Minimale sterkte boog', groep: 'Belasting', type: 'getal', eenheid: '%', min: 70, max: 200, stap: 5, standaard: 100, hint: 'hoeveel de boog minstens moet kunnen dragen, in % van wat de gekozen rekenbasis vraagt (met de veiligheidsfactoren): 100 % = precies genoeg, 125 % = 25 % reserve; onder 100 % lichter dan de norm, op eigen risico (70 % ≈ zonder veiligheidsfactor op de last)' },
    { id: 'latten', label: 'Latten van de boog', groep: 'Belasting', type: 'keuze', standaard: 'verlijmd', opties: [{ waarde: 'verlijmd', label: 'twee verlijmde lagen waar nodig (minder bogen)' }, { waarde: 'enkel', label: 'één laag (minder hout en geen lijmwerk, meer bogen)' }], hint: 'één laag haalt het vaak alleen met klosjes in elk segment en de bogen dichter op elkaar' },
    { id: 'trekband', label: 'Dwarslat in de bogen', groep: 'Belasting', type: 'keuze', standaard: 'nee', opties: [{ waarde: 'ja', label: 'dwarslat op ± 2 m (stijvere boog: bij veel sneeuw of een brede kas minder bogen of poeren; plantentouwen eraan)' }, { waarde: 'nee', label: 'vrije ruimte tot de nok' }], hint: 'een trekband in elke tussenboog houdt de voeten bij elkaar: de boog duwt minder naar buiten; bij een grote trekkracht dubbel (aan beide kanten van de boog) met slotbouten' },
    { id: 'norm', label: 'Rekenbasis', groep: 'Belasting', type: 'keuze', standaard: 'ec', hint: 'EN 13031-1 is de norm voor (productie)kassen: kortere ontwerplevensduur, dus minder sneeuw en wind en lichtere bogen', opties: [{ waarde: 'ec', label: 'Eurocode, zoals een gebouw (50 jaar)' }, { waarde: 'b15', label: 'EN 13031-1 kas klasse B15 (15 jaar)' }, { waarde: 'b5', label: 'EN 13031-1 klasse B5 (5 jaar, tijdelijke tunnel)' }] },
    sneeuwParameter(),
    windParameter({ beschut: true, standaard: 'beschut' }),
    houtsoortParameter(MAT, 'douglas'),
    bevMatParameter('rvs_a2'),
    afwerkingParameter('geen'),
  ],
  groepen: (p) => MAT[p.materiaal].groepen,
  bouw(p, b) {
    p = { ...p, vorm: p.vorm ?? 'rond' };
    const L = p.lengte, B = p.breedte, ym = B / 2, bek = BEKLEDING[p.bekleding];
    const { keuze, meldingen } = kiesBoog(p, b.cat);
    for (const [soort, tekst] of meldingen) if (soort === 'aangepast') b.aangepast(tekst); else b.melding(soort, tekst, soort === 'fout' ? 'sterkte.breuk' : undefined);
    const { R, t, lagen, stroken, hk, h, hoh: hohMax, plaat, toets, trek, steun, rijen, sR, V } = keuze;
    const tl = t / lagen, latTekst = lagen > 1 ? `${lagen} × ${tl} × 45 verlijmd` : `${t} × 45`;
    p = keuze.p;                                          // met de gekozen dwarslat/steunrij
    const rol = p.zijwand === 'oprolbaar' && p.bekleding === 'folie';
    const got = V.gotisch, half = got ? V.nH : (V.nS - 1) / 2;
    const yL = ym - (R - h), yR = ym + (R - h);           // binnenkant van de boogvoeten
    const nB = Math.max(2, Math.ceil((L - BX) / hohMax - 1e-9)), hoh = (L - BX) / nB;
    const xs = Array.from({ length: nB + 1 }, (_, i) => i * hoh), cs = xs.map((x) => x + BX / 2);
    const klosHout = hk === t ? `stukjes lat ${t} × 45` : `45 × ${hk}`;   // (alleen bij één laag een stukje lat)
    const klosL = toets.klosL, klosLeeg = (s) => !(klosL[s] > 0);

    // ================= syll (langs beide zijden, op zijn kant), naden midden in een vak met een lasplaat =================
    // de syll eindigt gelijk met de buitenkant van de eindbogen (geen stompje); daar geen bout (te dicht bij de kopse
    // kant): de eindboog en het eind van de syll staan elk met een eigen hoekanker op de poer
    const midden = xs.slice(0, -1).map((x) => x + BX + (hoh - BX) / 2), SO = 0;
    const Lp = Math.min(600, Math.floor(hoh - BX - 40));
    for (const kant of [-1, 1]) {
      const y0 = kant < 0 ? 0 : B - 45;
      const stukken = delen(-SO, L + SO, midden, kant < 0 ? 0 : 900);
      for (const [a, c] of stukken) b.blok({ naam: 'Syll', doorsnede: SY, min: [a, y0, 0], max: [c, y0 + 45, 145], opmerking: stukken.length > 1 ? 'naad midden in een vak, lasplaat aan de binnenkant; gelijk met de buitenkant van de eindboog' : 'op poeren of een betonband, waterpas; gelijk met de buitenkant van de eindboog' });
      for (const [, c] of stukken.slice(0, -1)) {
        b.blok({ naam: 'Lasplaat syll', doorsnede: SY, min: [c - Lp / 2, kant < 0 ? 45 : B - 90, 0], max: [c + Lp / 2, kant < 0 ? 90 : B - 45, 145], opmerking: 'tegen de binnenkant van de syll over de naad' });
        for (const dx of [-Lp / 4, Lp / 4]) for (const z of [45, 100]) b.bout({ pos: [c + dx, kant < 0 ? 0 : B, z], dir: [0, -kant, 0], klem: 90, d: 10, label: 'syll–lasplaat' });
      }
    }

    // ================= fundering: poeren onder de syll, om de ± 2 m =================
    // de syll (45 × 145 op zijn kant) loopt door over de poeren; de boogvoeten ertussen drukken erop (verticaal: sterke
    // as, spatkracht: zwakke as). Doorlopende ligger, de voeten als verdeelde last q = F / hoh: M ≈ q·Ls² / 10; tweeassige buiging met km 0,7. Eén anker
    // per poer (syll + boogvoet); de andere voeten zitten met twee slotbouten aan de syll vast.
    const syllOk = (st) => { const Ls = st * hoh, m = (F) => ((F / hoh) * Ls * Ls) / 10; return st === 1 || toets.voeten.every((v) => { const sy = m(v.V) / ((45 * 145 * 145) / 6), sz = m(v.H) / ((145 * 45 * 45) / 6); return Math.max(sy + 0.7 * sz, 0.7 * sy + sz) <= v.fmd; }); };   // EN 1995 6.1.6, km 0,7
    // of een doorlopende betonband rondom (keuze): de syll ligt overal op, elke boogvoet met een hoekanker op de band
    const band = p.fundering === 'band', opF = band ? 'band' : 'poer';
    const stPoer = band ? 1 : [4, 3, 2, 1].find((st) => st === 1 || (st * hoh <= PC_B + 10 + 1 && syllOk(st)));
    const poerX = new Set([...xs.filter((_, i) => i % stPoer === 0), xs[nB]]);
    const poerTekst = band ? 'betonband rondom' : stPoer === 1 ? 'onder elke boogvoet' : `om de ${stPoer} bogen (${nl((stPoer * hoh) / 1000, 2)} m)`;
    // betonband 400 hoog (bovenkant = onderkant syll), onder de syll en de boogvoet (25 mm rand), dwars onder de voetregels
    const BH = 400, bW = Math.max(200, Math.ceil((45 + h + 50) / 10) * 10), bWk = 200;
    let bandM3 = 0, bandL = 0;
    if (band) {
      const vak = (naam, x0, x1, y0, y1) => {
        b.bekleding({ naam, poly: [[x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0]], n: [0, 0, -1], as: [1, 0, 0], t: BH, kleur: '#a7a9ab', kg: 0 });
        bandM3 += ((x1 - x0) * (y1 - y0) * BH) / 1e9; bandL += Math.max(x1 - x0, y1 - y0);
      };
      for (const kant of [-1, 1]) vak('Betonband zijkant', -25, L + 25, kant < 0 ? -25 : B - bW + 25, kant < 0 ? bW - 25 : B + 25);
      for (const x0 of [-25, L + 25 - bWk]) vak('Betonband kopgevel', x0, x0 + bWk, bW - 25, B - bW + 25);
    }
    // ================= bogen =================
    // klosjes per segment volgens het klosjesschema (constructie.js): kort waar de dwarskracht klein is, lang bij de voeten,
    // de steunpalen en de nok
    let boogInfo = null;
    for (const x of xs) {
      b.begin(got ? 'Gotische ladderboog' : 'Ladderboog', `buitenlat en binnenlat ${latTekst} over de mal gebogen, klosjes ${klosHout} ertussen volgens het klosjesschema (lang waar de dwarskracht groot is); naden op een lang klosje, verspringend${got ? '; twee helften, in de nok loodrecht afgezaagd' : ''}`);
      boogInfo = boog(b, { x0: x, ym, zc: ZC, R, vorm: p.vorm, t, hk, maat: LAT, stroken, klosMaat: `45x${hk}`, klosL, lagen });
      b.eind();
      // boogvoet tegen de binnenkant van de syll: 2 slotbouten M10 per voet (niet bij de eindbogen: te dicht bij de
      // kopse kant van de syll; daar drukt de voet tegen de syll en houdt het anker hem op de poer)
      const eind = x === xs[0] || x === xs[nB];
      if (!eind) for (const kant of [-1, 1]) for (const z of [45, 100]) b.bout({ pos: [x + BX / 2, kant < 0 ? 0 : B, z], dir: [0, -kant, 0], klem: 45 + h, d: 10, label: 'syll–boogvoet' });
      // hoekanker 90 × 90 × 40 aan de binnenkant van de boogvoet op de poer (spatkracht en opwaaien naar de poer); bij een
      // eindboog op de zijkant van de voet (tegen de binnenkant zit de voetregel van de kopgevel), met ernaast een
      // versterkt hoekanker 90 × 90 × 65 voor het eind van de syll
      if (poerX.has(x)) for (const kant of [-1, 1]) {
        const yv = kant < 0 ? yL : yR;
        if (eind) {
          const nx = x === 0 ? 1 : -1, xv = x === 0 ? BX : x;
          b.beslag({ id: 'poeranker40', pos: [xv, yv + kant * h / 2, 45], n: [nx, 0, 0], as: [0, 0, 1], maat: [90, 40, 2.5], label: `anker boogvoet op ${opF}`, toelichting: `hoekanker op de zijkant van de eindboogvoet: 4 ankerschroeven 5 × 35 in de voet, 1 betonschroef 10 × 80 in de ${opF}` });
          b.beslag({ id: 'poeranker65', pos: [xv + nx * 135, kant < 0 ? 45 : B - 45, 45], n: [0, -kant, 0], as: [0, 0, 1], maat: [90, 65, 2.5], label: `anker eind syll op ${opF}`, toelichting: 'versterkt hoekanker aan de binnenkant van de syll, naast het anker van de eindboog: 6 ankerschroeven 5 × 35, 1 betonschroef 10 × 80' });
        } else b.beslag({ id: 'poeranker40', pos: [x + BX / 2, yv, 45], n: [0, -kant, 0], as: [0, 0, 1], maat: [90, 40, 2.5], label: `anker boogvoet op ${opF}`, toelichting: `hoekanker aan de binnenkant van de boogvoet: 4 ankerschroeven 5 × 35, 1 betonschroef 10 × 80 in de ${opF}` });
      }
    }

    if (lagen > 1) b.lijmen(Math.ceil(((nB + 1) * 2 * (lagen - 1) * (boogInfo.Lt / 1000) * 0.045 * 250) / 5));   // lijmvlak per lat, ± 250 ml/m²

    // ================= gordingen: 45 × 70 plat tegen de binnenkant van de bogen =================
    // rijen om de ± 1 m op een segment met een klosje: de schroeven gaan door de binnenlat in het klosje
    const gording = (s) => {
      const f = V.binnenFacet(s, 0);
      const Q = (x, u, w = 0) => [x, f.p[1] + f.tan[1] * u + f.nIn[1] * w, f.p[2] + f.tan[2] * u + f.nIn[2] * w];
      return { f, Q };
    };
    for (const [j, s] of rijen.entries()) {
      const { f, Q } = gording(s);
      const stukken = delen(0, L, cs.slice(1, -1), (j % 2) * 1000);
      for (const [a, c] of stukken) b.deel({ naam: 'Gording', doorsnede: RG, poly: [Q(a, -35), Q(c, -35), Q(c, 35), Q(a, 35)], n: f.nIn, as: [1, 0, 0], lengte: c - a, opmerking: stukken.length > 1 ? 'naad op het hart van een boog' : 'plat tegen de binnenkant van de bogen' });
      for (const xc of cs) {
        const naad = stukken.some(([a, c]) => Math.abs(a - xc) < 1 || Math.abs(c - xc) < 1);
        const dir = f.nIn.map((v) => -v);
        // twee schroeven per gordingstuk door de binnenlat in het klosje
        const plekken = naad ? [[xc - 11.5, -15], [xc - 11.5, 15], [xc + 11.5, -15], [xc + 11.5, 15]] : [[xc - 12, 0], [xc + 12, 0]];
        for (const [x, u] of plekken) b.schroef({ pos: Q(x, u, 45), dir, door: 45, ontvang: t + hk, inslag: Math.min(t + 30, 2 * t + hk - 6), type: 'konstruktionsskruv5', label: 'gording–binnenlat–klosje' });
      }
    }
    // ================= nok (gotisch): nokklampen aan beide kanten van de boog, staande nokgording eronder =================
    // de twee boogdelen staan met hun loodrechte zaagsnede tegen elkaar; in beide noksegmenten een klosje tot tegen het
    // nokvlak, de klampen (plank, boogvorm uitgezaagd) eroverheen met per kant 2 slotbouten door het klosje. In de eindbogen
    // alleen een klamp aan de binnenkant (buiten zit de gevelbekleding), geschroefd.
    let nokInfo = null;
    if (got) {
      const koopK = (m) => b.cat.zoekDoorsnede(m, MAT[p.materiaal].groepen) || b.cat.zoekDoorsnede(m, ['tryckimpregnerat']);
      const sL = V.nokS - 1, sRn = V.nokS, KH = 200;      // klamp: 200 mm langs de boog aan elke kant van de nok
      // u langs het koord van segment s op diepte d, KH vanaf het nokvlak
      const uK = (s, d, af) => (s === sL ? 1 : -1) * (V.koord(s, d) / 2 - af);
      // band van diepte dA tot h − dA (bij een hoge boog niet tot de buitenkant: de klamp past dan op een plank)
      const klampVorm = (xk, dA = 0) => [sL, sRn].map((s) => {
        const [a0, c0] = V.rand(xk, s, dA), [ah, ch] = V.rand(xk, s, h - dA), v0 = V.opKoord(xk, s, dA, uK(s, dA, KH)), vh = V.opKoord(xk, s, h - dA, uK(s, h - dA, KH));
        return s === sL ? [v0, vh, ch, c0] : [a0, ah, vh, v0];
      });
      const nodigBij = (dA) => { const [q0, qh, , qt] = klampVorm(0, dA)[0]; return qt[2] - Math.min(q0[2], qh[2]) + 5; };
      const maten = ['22x145', '28x145', '34x145', '45x145', '45x195', '45x220'].filter(koopK);
      let dA = 0, KLAMP = null;
      for (; dA <= t && !KLAMP; dA += 2) KLAMP = maten.find((m) => parseMaat(m).w >= nodigBij(dA)) ?? null;
      dA -= 2;
      if (!KLAMP) { KLAMP = maten[maten.length - 1]; dA = t; }
      const KT = parseMaat(KLAMP).t;
      const [q0, qh] = klampVorm(0, dA)[0];
      const grpK = b.cat.zoekDoorsnede(KLAMP, MAT[p.materiaal].groepen) ? {} : { groepen: ['tryckimpregnerat'] };
      const dB = hk >= 45 ? 10 : 8, lengteK = Math.round(2 * (ym - Math.min(q0[1], qh[1])));
      for (const x of xs) {
        const eindL = x === xs[0], eindR = x === xs[nB];
        const kanten = eindL ? [x + BX] : eindR ? [x - KT] : [x - KT, x + BX];
        b.begin('Nokverbinding', `nokklampen ${KLAMP.replace('x', ' × ')} ${kanten.length === 2 ? 'aan beide kanten' : 'aan de binnenkant'} over de nok, ${kanten.length === 2 ? `2 slotbouten M${dB} per boogdeel` : '2 schroeven per boogdeel'} door het klosje`);
        for (const xk of kanten) {
          let kop = null;
          for (const poly of klampVorm(xk, dA)) {
            const d = b.deel({ naam: 'Nokklamp', doorsnede: KLAMP, ...grpK, poly, n: [1, 0, 0], as: [0, 1, 0], lengte: kop ? 1 : lengteK, opmerking: kop ? undefined : `boogvorm uitgezaagd (onder- en bovenkant evenwijdig aan de boog), over de nok` });
            if (kop) d.vervolgVan = kop; else kop = d;
          }
        }
        for (const s of [sL, sRn]) {
          // 2 per boogdeel: 65 en 145 mm van het nokvlak (in het nokklosje, ≥ 4·d van de kopse kanten)
          for (const af of [65, Math.min(145, klosL[s] - 50)]) {
            const q = V.opKoord(0, s, h / 2, uK(s, h / 2, af));
            if (kanten.length === 2) b.bout({ pos: [x - KT, q[1], q[2]], dir: [1, 0, 0], klem: 2 * KT + BX, d: dB, label: 'nokklamp–klosje–nokklamp' });
            else b.schroef({ pos: [eindL ? x + BX + KT : x - KT, q[1], q[2]], dir: [eindL ? -1 : 1, 0, 0], door: KT, ontvang: BX, inslag: 35, type: kskr(KT + 35), label: 'nokklamp–klosje' });
          }
        }
        b.eind();
      }
      // staande nokgording 45 × 70 onder de nok: bovenkant tegen de binnenlatten, van onderaf geschroefd in het nokklosje
      const zN = Math.min(V.zBinnen(ym - 22.5), V.zBinnen(ym + 22.5)) - 1;
      const stukken = delen(0, L, cs.slice(1, -1), 500);
      for (const [a, c] of stukken) b.blok({ naam: 'Nokgording', doorsnede: RG, min: [a, ym - 22.5, zN - 70], max: [c, ym + 22.5, zN], opmerking: `staand onder de nok${stukken.length > 1 ? '; naad op het hart van een boog' : ''}` });
      for (const xc of cs) {
        const naad = stukken.some(([a, c]) => Math.abs(a - xc) < 1 || Math.abs(c - xc) < 1);
        for (const dx of naad ? [-11.5, 11.5] : [0]) for (const dy of [-11, 11]) {
          const z0 = zN - 70, inslag = Math.min(t + 30, 2 * t + hk - 6);
          b.schroef({ pos: [xc + dx, ym + dy, z0], dir: [0, 0, 1], door: 70, ontvang: t + hk, inslag, type: kskr(70 + inslag), label: 'nokgording–binnenlat–klosje' });
        }
      }
      // nokkracht (rekenwaarde): normaal- en dwarskracht in de nok naar de klampen; afschuifsterkte per bout per snedevlak
      // (indicatief, EN 1995 8.5): M8 ± 2,2 kN, M10 ± 3,0 kN
      const cap = 2 * 2 * (dB === 10 ? 3000 : 2200);
      if (toets.nokF > cap) b.melding('fout', `Nok: de nokkracht ${kN(toets.nokF / 1000)} kN (rekenwaarde) is meer dan 2 bouten M${dB} per boogdeel houden (± ${kN(cap / 1000)} kN). Zet de bogen dichter.`, 'sterkte.breuk');
      nokInfo = { KLAMP, dB, F: toets.nokF, cap, zN };
    }

    // ================= dwarslat (trekband) in elke tussenboog: tegen de zijkant, uiteinden evenwijdig aan de boog =================
    // in de eindbogen niet: daar houden de kopgevel en de deurposten de boog in vorm
    let trekInfo = null;
    if (trek) {
      // dubbel (met bouten): 95 hoog, zodat de bouten ≥ 2·d van de randen blijven, en tot 3 mm onder de buitenkant van de
      // boog, voor genoeg hout voorbij de bout langs de vezel; enkel: 45 hoog, uiteinde op de binnenkant van de buitenlat
      const dubbel = trekVerbinding(toets.T).dubbel, HT = dubbel ? 95 : 45;
      const TREK = [22, 28, 45].map((d) => `${d}x${HT}`).find((m) => b.cat.zoekDoorsnede(m, MAT[p.materiaal].groepen)) ?? `45x${HT}`;
      const tT = parseMaat(TREK).t, pm = V.normaalHoek(trek.s);
      const zt = V.opKoord(0, trek.s, h / 2)[2], z1 = zt - HT / 2, z2 = zt + HT / 2;
      const [TA, TC] = V.rand(0, trek.s, dubbel ? 3 : t);
      const yOp = (z) => TA[1] + ((z - TA[2]) * (TC[1] - TA[1])) / (TC[2] - TA[2]);
      const y1 = yOp(z1), y2 = yOp(z2), lengte = Math.round(B - 2 * y1), hoekK = Math.round((90 - (pm * 180) / Math.PI) * 10) / 10;
      // trekverbinding: tot ± 2,2 kN één dwarslat geschroefd in het klosje, daarboven een dubbele (aan beide kanten van
      // de boog) met slotbouten M10 door het klosje
      const T = toets.T, { nB: nBout, cap } = trekVerbinding(T), nS = dubbel ? nBout : T > 1400 ? 3 : 2;
      // twee bouten langs de boog: hart op hart ≥ 4·d, ≥ 2·d van de boven- en onderkant van de dwarslat
      const dz = (u) => Math.abs(V.opKoord(0, trek.s, h / 2, u)[2] - zt);
      const a = dubbel ? Math.max(20, Math.min(35, klosL[trek.s] / 2 - 40, ...[35, 30, 25, 20].filter((u) => dz(u) <= HT / 2 - 20))) : Math.max(8, Math.min(klosL[trek.s] / 2 - 12, 14.5 / Math.cos(pm), 25));
      const us = dubbel ? (nBout === 2 ? [-a, a] : [0]) : nS === 3 ? [-a, 0, a] : [-a, a];
      const verb = dubbel ? `${nBout} slotbout${nBout > 1 ? 'en' : ''} M10 per kant door het klosje` : `${nS} schroeven per kant in het klosje`;
      for (const x of xs.slice(1, -1)) {
        if (dubbel) b.begin('Dwarslat', `dubbele dwarslat ${TREK.replace('x', ' × ')} aan beide kanten van de boog, ${verb}`);
        for (const xa of dubbel ? [x - tT, x + BX] : [x + BX]) {
          b.deel({ naam: 'Dwarslat boog', doorsnede: TREK, poly: [[xa, y1, z1], [xa, B - y1, z1], [xa, B - y2, z2], [xa, y2, z2]], n: [1, 0, 0], as: [0, 1, 0], lengte, hoekA: hoekK, hoekB: hoekK, opmerking: `trekband op zijn kant tegen de zijkant van de boog${dubbel ? ' (aan beide kanten één)' : ''}, uiteinden ${nl(hoekK, 1)}° schuin (evenwijdig aan de boog); ${verb}` });
        }
        for (const kant of [-1, 1]) for (const u of us) {
          const q = V.opKoord(x + BX, trek.s, h / 2, u), yq = kant < 0 ? q[1] : B - q[1];
          if (dubbel) b.bout({ pos: [x - tT, yq, q[2]], dir: [1, 0, 0], klem: 2 * tT + BX, d: 10, label: 'dwarslat–klosje–dwarslat' });
          else b.schroef({ pos: [x + BX + tT, yq, q[2]], dir: [-1, 0, 0], door: tT, ontvang: BX, inslag: 30, type: kskr(tT + 30), label: 'dwarslat–klosje' });
        }
        if (dubbel) b.eind();
      }
      trekInfo = { zt, TREK, T, nS, lengte, dubbel, verb, cap };
      if (z1 < 1900) b.melding('info', `Dwarslat: de onderkant zit op ${Math.round(z1)} mm – hoger past niet in deze boog (te steil of een gording). Wil je er rechtop onderdoor, kies dan "vrije ruimte tot de nok".`, 'dwarslat.hoogte');
      if (T > cap) b.melding('fout', `Dwarslat: trekkracht ${kN(T / 1000)} kN (rekenwaarde) is meer dan de verbinding houdt (± ${kN(cap / 1000)} kN). Zet de bogen dichter.`, 'dwarslat');
    }

    // ================= steunrijen: palen 95 × 95 met een dubbele langsligger en een zadelklos onder elke tussenboog =================
    // de palen staan midden in een vak (niet in het vlak van een boog of dwarslat), de ligger klemt de paal (slotbouten),
    // korbelen in de lengte; onder elke tussenboog een zadelklos, bovenkant evenwijdig aan de boog
    let steunInfo = null, steunGevel = [];                 // y-midden van de palen in de kopgevel
    if (steun) {
      const Pd = toets.Pmax, q = Pd / hoh, PW = 95, fmdL = 12;
      // eindpalen in de kopgevel (vervangen daar een gevelstijl; de ligger loopt tot in de gevel), daartussen zo weinig
      // mogelijk palen midden in een vak, symmetrisch; ligger 2 × 45 × hL op sterkte en doorbuiging (L/300).
      // Past de paal niet naast de deurposten of de boogvoet, dan net binnen de gevel (ligger-eind 100 mm vrij van de
      // gevelstijlen, eindpaal 30 mm van het schuine eind).
      const dlE = Math.round(ym - (p.deurBreedte + 4) / 2) - 140, yc0 = ym - Math.abs(steun.y);
      const inGevel = yc0 + 92.5 + 70 < dlE && yc0 - 92.5 - 70 > yL + h;
      const xA = inGevel ? 0 : BX + 100, xB = L - xA;
      const x0 = inGevel ? PW / 2 : xA + 30 + PW / 2, x1 = L - x0, MAXV = 4000, E0 = 11000;
      const liggerOk = (Lv, hh) => {
        const I = (2 * 45 * hh ** 3) / 12, W = (2 * 45 * hh * hh) / 6;
        return (q * Lv * Lv) / 8 / W <= fmdL && (5 * (q / 1.4) * Lv ** 4) / (384 * E0 * I) <= Lv / 300;
      };
      const koop = (m) => b.cat.zoekDoorsnede(m, MAT[p.materiaal].groepen) || b.cat.zoekDoorsnede(m, ['tryckimpregnerat']);
      let keus = null;
      for (let n = 0; n <= nB && !keus; n++) {
        const js = [];
        for (let i = 1; i <= n; i++) {
          const ideaal = x0 + (i * (x1 - x0)) / (n + 1);
          js.push(i <= n / 2 ? Math.round((ideaal - BX) / hoh - 0.5) : null);
        }
        if (n % 2 === 1 && nB % 2 === 0) continue;                   // geen vak precies in het midden
        for (let i = 0; i < n; i++) if (js[i] === null) js[i] = i === (n - 1) / 2 ? (nB - 1) / 2 : nB - 1 - js[n - 1 - i];
        if (new Set(js).size < n || js.some((jj) => jj < 1 || jj > nB - 2)) continue;
        const xs2 = [x0, ...js.map((jj) => midden[jj]), x1], Lv = Math.max(...xs2.slice(1).map((x2, i) => x2 - xs2[i]));
        if (Lv > MAXV) continue;
        const hL = [145, 195, 220].filter((hh) => koop(`45x${hh}`)).find((hh) => liggerOk(Lv, hh));
        if (hL) keus = { xP: xs2, hL, Lmax: Lv };
      }
      if (!keus) { const xs2 = [x0, ...midden.slice(1, -1), x1]; keus = { xP: xs2, hL: 220, Lmax: Math.max(...xs2.slice(1).map((x2, i) => x2 - xs2[i])) }; b.melding('fout', `Steunrij: de ligger 2 × 45 × 220 houdt ${kN(Pd / 1000)} kN per boog niet, ook niet met een paal in elk vak.`, 'sterkte.breuk'); }
      const { xP, hL, Lmax } = keus, LIG = `45x${hL}`, k = Lmax / hoh;
      // palen en korbelen 95 × 95: in de gekozen houtsoort, anders geïmpregneerd (staan op de poer)
      const grp = (m) => (b.cat.zoekDoorsnede(m, MAT[p.materiaal].groepen) ? {} : { groepen: ['tryckimpregnerat'] });
      const rPaal = q * Lmax;                                 // rekenwaarde per tussenpaal (N, ± twee halve velden)
      const nBout = Math.max(2, Math.min(3, Math.ceil(rPaal / 7000)));
      const reach = Math.min(450, (hoh - BX) / 2 - PW / 2 - 5), h45 = PW * Math.SQRT2;
      for (const kant of [-1, 1]) {
        const yc = ym + kant * Math.abs(steun.y), y0 = yc - PW / 2;
        const zTop = Math.min(V.zBinnen(yc - 92.5), V.zBinnen(yc + 92.5)) - 40, zOnder = zTop - hL;
        b.begin(kant < 0 ? 'Steunrij links' : 'Steunrij rechts', `palen 95 × 95 tussen een dubbele ligger 2 × ${LIG.replace('x', ' × ')} (slotbouten M12), korbelen in de lengte; zadelklos onder elke tussenboog`);
        // ligger: twee balken; naden midden tussen twee palen met een lasplaat aan de buitenkant (verspringend)
        for (const [i, yb] of [[0, yc - 92.5], [1, yc + PW / 2]]) {
          const off = (a, c) => Math.max(reach + 350, (c - a) / 4);   // lasplaat vrij van de korbelen
          const naden = xP.slice(1).map((x2, i2) => [xP[i2], x2]).filter(([a, c]) => c - a - off(a, c) >= 400).map(([a, c]) => (i === 0 ? a + off(a, c) : c - off(a, c)));
          const stukken = delen(xA, xB, naden);
          for (const [a, c] of stukken) b.blok({ naam: 'Ligger steunrij', doorsnede: LIG, ...grp(LIG), ...(inGevel ? {} : { afschuin: { richting: [0, 0, -1], maat: 60 } }), min: [a, yb, zOnder], max: [c, yb + 45, zTop], opmerking: `op zijn kant, ${inGevel ? 'tot in de kopgevels (klemt de paal in de gevel)' : 'van kopgevel tot kopgevel'}${stukken.length > 1 ? '; naad op ± 1/4 van een veld (verspringend), lasplaat aan de buitenkant' : ''}` });
          for (const [, c] of stukken.slice(0, -1)) {
            const yl = i === 0 ? yb - 45 : yb + 45;
            // bovenkant onder de boog (buiten de ligger zakt het binnenvlak van de boog)
            // (anders iets lager dan de ligger: de bouten blijven erin)
            const zL = Math.min(zTop, Math.floor(Math.min(V.zBinnen(yl), V.zBinnen(yl + 45)) - 5));
            b.blok({ naam: 'Lasplaat ligger', doorsnede: LIG, ...grp(LIG), min: [c - 300, yl, zL - hL], max: [c + 300, yl + 45, zL], opmerking: 'over de naad, buiten tegen de ligger' });
            const zb0 = Math.max(zOnder, zL - hL), zb1 = Math.min(zTop, zL);
            for (const dx of [-220, -120, 120, 220]) for (const zz of [zb0 + (zb1 - zb0) / 3, zb0 + (2 * (zb1 - zb0)) / 3]) b.bout({ pos: [c + dx, i === 0 ? yl : yl + 45, zz], dir: [0, i === 0 ? 1 : -1, 0], klem: 90, d: 12, label: 'lasplaat–ligger' });
          }
        }
        if (inGevel) steunGevel.push(yc);
        for (const xc of xP) {
          const eindP = xc === xP[0] || xc === xP[xP.length - 1];
          b.blok({ naam: 'Paal steunrij', doorsnede: '95x95', ...grp('95x95'), min: [xc - PW / 2, y0, 0], max: [xc + PW / 2, y0 + PW, zTop], opmerking: !eindP ? 'op een paalvoet op een betonpoer, bovenkant gelijk met de ligger' : inGevel ? 'in de kopgevel (in plaats van een gevelstijl), buitenkant gelijk met de gevel; op een paalvoet op een betonpoer, de voetregel sluit er aan beide kanten op aan' : 'tegen de binnenkant van de kopgevel, op een paalvoet op een betonpoer' });
          b.beslag({ id: 'stolpsko96', pos: [xc, yc, 0], n: [0, 0, -1], as: [1, 0, 0], maat: [100, 100, 5], label: 'paalvoet', toelichting: 'op de betonpoer (ankerstaaf ingegoten)' });
          const xBout = inGevel && eindP ? xc + (xc < L / 2 ? 5 : -5) : xc;   // ≥ 4·d van het ligger-eind in de gevel
          for (let n2 = 0; n2 < nBout; n2++) b.bout({ pos: [xBout, y0 - 45, zOnder + ((n2 + 1) * hL) / (nBout + 1)], dir: [0, 1, 0], klem: 45 + PW + 45, d: 12, label: 'ligger–paal–ligger' });
          // korbelen naar beide kanten (in het vlak van de paal, tussen de liggers)
          if (reach >= 200) for (const kk of [-1, 1]) {
            const xFace = kk > 0 ? xc + PW / 2 : xc - PW / 2;
            if ((kk < 0 && xFace - reach < xA + 20) || (kk > 0 && xFace + reach > xB - 20)) continue;
            korbeel(b, { naam: 'Korbeel steunrij', maat: '95x95', extra: grp('95x95'), hoek: [xFace, y0, zTop], paal: [0, 0, -1], balk: [kk, 0, 0], r: reach, n: [0, 1, 0], opmerking: 'paalhout; één uiteinde verticaal, één horizontaal (gelijk met de bovenkant ligger)' });
            b.schroef({ paar: true, pos: [kk > 0 ? xc - PW / 2 : xc + PW / 2, yc, zTop - reach + h45 / 2], dir: [kk, 0, 0], door: PW, ontvang: 80, inslag: 60, type: 'konstruktionsskruv6', label: 'paal–korbeel' });
            b.bout({ pos: [xFace + kk * (reach - h45 / 2 - 40), y0 - 45, zTop - Math.min(70, hL / 2)], dir: [0, 1, 0], klem: 45 + PW + 45, d: 10, label: 'ligger–korbeel–ligger' });
          }
        }
        // zadelklos onder elke tussenboog: onderkant op de ligger, bovenkant langs het binnenvlak van de boog
        const sS = kant < 0 ? steun.s : V.nS - 1 - steun.s, f = V.binnenFacet(sS, 0), du = Math.max(10, Math.min(25, klosL[sS] / 2 - 10));
        const ya = yc - 92.5, yb2 = yc + 92.5;
        const knik = V.binnenPunten.filter((q2) => q2[0] > ya + 1 && q2[0] < yb2 - 1);
        const boven = [[ya, V.zBinnen(ya)], ...knik, [yb2, V.zBinnen(yb2)]].sort((a, c) => c[0] - a[0]);
        for (const x of xs.slice(1, -1)) {
          b.deel({ naam: 'Zadelklos', doorsnede: '45x195', poly: [[x, ya, zTop], [x, yb2, zTop], ...boven.map(([yy, zz]) => [x, yy, zz])], n: [1, 0, 0], as: [0, 1, 0], lengte: 185, opmerking: 'uit 45 × 195, bovenkant evenwijdig aan de boog; op de ligger geschroefd, schuin in de boog' });
          for (const yy of [yc - 70, yc + 70]) { const zz = V.zBinnen(yy) - 1; b.schroef({ pos: [x + BX / 2, yy, zz], dir: [0, 0, -1], door: zz - zTop, ontvang: 45, inslag: 60, type: kskr(zz - zTop + 60), label: 'zadelklos–ligger (van boven, vóór de boog erop)' }); }
          // twee schuine schroeven vanaf de zijkanten door de binnenlat in het klosje
          const dIn = f.nIn.map((v) => -v), c3 = Math.sqrt(1 - 0.3 ** 2);
          for (const [sx, u] of [[1, -du], [-1, du]]) {
            const F = [x, f.p[1] + f.tan[1] * u, f.p[2] + f.tan[2] * u];
            const start = [sx > 0 ? x + 3 : x + BX - 3, F[1] + f.nIn[1] * 30, F[2] + f.nIn[2] * 30];
            const dir = norm([sx * 0.3, dIn[1] * c3, dIn[2] * c3]);
            const door = 30 / c3 + t / c3, inslag = 20 / c3;
            b.schroef({ pos: start, dir, door, ontvang: hk, inslag, type: kskr(door + inslag), label: 'zadelklos–binnenlat–klosje (schuin)' });
          }
        }
        b.eind();
        steunInfo = { inGevel, k, hL, LIG, n: xP.length, Lmax, zTop, Pd, rPaal, nBout, reach };
      }
      b.artikel('betongplint', 2 * xP.length, `${2 * xP.length} poeren ø200 onder de palen van de steunrijen, tot onder de vorstgrens; paalvoet met ankerstaaf ingieten`);
      b.buiging({ naam: `Ligger steunrij 2 × ${LIG.replace('x', ' × ')}`, L: Lmax, t: hL, w: 45, n: 2, P: (q * Lmax) / 2 / 1.5, fmd: fmdL });
    }

    // y-bereik van de gordingen in het gevelvlak (stijlen eronder of ernaast)
    // (zOnder(y): onderkant van de gording – bij een steile gording een knik op de laagste hoek; bij gotisch ook de
    // staande nokgording)
    const gordingY = rijen.map((s) => {
      const { Q } = gording(s), hk4 = [[-35, 0], [35, 0], [35, 45], [-35, 45]].map(([u, w]) => { const q = Q(0, u, w); return [q[1], q[2]]; });
      const ys = hk4.map((q) => q[0]), knik = hk4.reduce((m, q) => (q[1] < m[1] ? q : m));
      const zOnder = (y) => {
        let z = Infinity;
        for (let i = 0; i < 4; i++) { const [a, c] = [hk4[i], hk4[(i + 1) % 4]]; if (y >= Math.min(a[0], c[0]) - 1e-6 && y <= Math.max(a[0], c[0]) + 1e-6 && Math.abs(c[0] - a[0]) > 1e-6) z = Math.min(z, a[1] + ((y - a[0]) * (c[1] - a[1])) / (c[0] - a[0])); }
        return Number.isFinite(z) ? z : knik[1];
      };
      // de twee onderkanten naast de knik als rechte lijnen (een stijl eronder volgt er één; de andere ligt dan hoger)
      const ik = hk4.indexOf(knik), vlakken = [hk4[(ik + 3) % 4], hk4[(ik + 1) % 4]].sort((q1, q2) => q1[0] - q2[0]).map((q) => (y) => knik[1] + ((y - knik[0]) * (q[1] - knik[1])) / (q[0] - knik[0] || 1e-9));   // [links, rechts]
      return { s, y0: Math.min(...ys), y1: Math.max(...ys), zOnder, knik, vlakken };
    });
    if (nokInfo) gordingY.push({ s: null, y0: ym - 22.5, y1: ym + 22.5, zOnder: () => nokInfo.zN - 70, knik: [ym, nokInfo.zN - 70], vlakken: [() => nokInfo.zN - 70, () => nokInfo.zN - 70] });

    // ================= oprolbare zijwand: klemregel tussen de bogen (± 1 m hoog), folie op een rolbuis =================
    // per vak een stuk 45 × 70 tussen de bogen, buitenkant gelijk met de buitenkant van de boog: de dakfolie blijft in één
    // vlak over boog en regel liggen (geen opstaande regel waar de folie los van komt en klappert). Elk eind met 2 schroeven
    // schuin van binnenuit door de regel in het klosje van de boog (de regel ligt op een segment met een klosje).
    const buitenFacet = (s) => {
      const { p: o, nOut, tan } = V.buitenFacet(s, 0);
      const Q = (x, u, w = 0) => [x, o[1] + tan[1] * u + nOut[1] * w, o[2] + tan[2] * u + nOut[2] * w];
      return { nOut, tan, Q };
    };
    const rolRijen = rol ? [sR, V.nS - 1 - sR] : [];
    let hRol = 0;
    for (const s of rolRijen) {
      const { nOut, Q } = buitenFacet(s);
      hRol = Math.min(Q(0, -35)[2], Q(0, 35)[2]) - ZC;
      // schroefinslag in de zijkant van de boog op ± 1/2 van het klosje (radiaal; bij een dikke verlijmde lat in de lat
      // zelf), schroeven op ± 15 langs de boog
      const dIn = t + 5 <= 40 ? Math.max(t + 5, Math.min(t + hk - 5, 33)) : Math.min(t - 8, 33), du = Math.min(15, klosL[s] / 2 - 12), ax = 25;
      for (let i = 0; i < nB; i++) {
        const a = xs[i] + BX, c = xs[i + 1];
        b.deel({ naam: 'Klemregel zijwand', doorsnede: RG, poly: [Q(a, -35, -45), Q(c, -35, -45), Q(c, 35, -45), Q(a, 35, -45)], n: nOut, as: [1, 0, 0], lengte: c - a, opmerking: 'tussen de bogen, buitenkant gelijk met de buitenkant van de boog; dakfolie en bovenrand van de rolfolie in het klemprofiel' });
        for (const [xv, d] of [[a, -1], [c, 1]]) for (const u of [-du, du]) {
          const p0 = Q(xv - d * ax, u, -45), q = [d * ax, 0, 0].map((v, k) => v + nOut[k] * (45 - dIn)), l = Math.hypot(...q);
          b.schroef({ pos: p0, dir: q.map((v) => v / l), door: l, ontvang: 45, inslag: 30, type: 'konstruktionsskruv5', label: 'klemregel–boog (schuin)' });
        }
      }
      b.bekleding({ naam: 'Klemprofiel zijwand', poly: [Q(0, -15, 0.5), Q(L, -15, 0.5), Q(L, 15, 0.5), Q(0, 15, 0.5)], n: nOut, as: [1, 0, 0], t: 8, kleur: '#b9bdc1', kg: 0 });
    }

    // ================= kopgevels: voetregel, stijlen, deurposten, bovendorpel, deur, gevelbekleding =================
    const deurBlad = p.deurBreedte, dl = Math.round(ym - (deurBlad + 4) / 2), dr = dl + deurBlad + 4;
    const z0d = 80;
    // de deur moet onder de boog (en de gordingen) passen: bovendorpel 70 + 30 vrij
    const vrijBoven = (y) => {
      let z = V.zBinnen(y);
      for (const g of gordingY) if (y >= g.y0 - 1 && y <= g.y1 + 1) z = Math.min(z, g.knik[1]);
      return z;
    };
    // deurblad zo hoog als onder de boog past, hooguit 1850 (daarboven een luik)
    const maxH = Math.floor(Math.min(vrijBoven(dl - 140), vrijBoven(dr + 140)) - 100 - z0d - 3);
    if (maxH < 1600) b.melding('fout', `De deur past niet onder de boog: hooguit ${maxH} mm hoog bij ${deurBlad} mm breed. Maak de tunnel breder of de deur smaller.`);
    const deurH = Math.max(1200, Math.min(1850, maxH));
    const z1d = z0d + deurH, zo = z1d + 3;                // onderkant bovendorpel
    // luik boven de deur: kopregel 45 × 45 tegen de boog (of gording), luik tussen bovendorpel en kopregel
    let zTop = Infinity;
    // (ook boven de deurposten: de kopregel wordt door de posten geschroefd, ook als die onder een gording ingekeept zijn)
    for (let y = dl - 70; y <= dr + 70; y += 10) zTop = Math.min(zTop, vrijBoven(y));
    const zK0 = Math.floor(zTop - 2 - 45), luikH = zK0 - (zo + 70) - 4;
    const luik = luikH >= 200;                             // luik boven de deur als er ruimte is
    // stijlafstand: gevelstijl 45 × 70 (45 in de windrichting) op wind; deurposten dubbel
    const NB = normVan(p), qp = (WIND_QP[p.wind] ?? 0.55) * NB.w, Hst = V.zBinnen(dl - 140) - 70;
    // zelfde rekenregel als b.buiging: puntlast-equivalent 0,625·q·L in het midden, factor 1,5 en L/200
    // gevelstijlen: 45 × 70 plat in de gevel of 45 × 95 op zijn kant (95 diep, naar binnen)
    const stijlP = (a) => 0.625 * ((qp * NB.kfi * 0.85 * a) / 1000) * Hst;   // KFI op γ via de last
    const stijlOk = (a, t, w) => (1.5 * stijlP(a) * Hst) / 4 / ((w * t * t) / 6) <= 12 && (stijlP(a) * Hst ** 3) / (48 * 9000 * ((w * t ** 3) / 12)) <= Hst / 200;
    const afstand = (t, w) => { let a = 600; while (a > 300 && !stijlOk(a, t, w)) a -= 25; return a; };
    const sp70 = afstand(45, 70), sp95 = afstand(95, 45);
    // de lichtste oplossing (hout per meter gevel), en 45 × 70 alleen als die het haalt
    const diep = !stijlOk(sp70, 45, 70) || (95 * 45) / sp95 < (70 * 45) / sp70;
    const sp = diep ? sp95 : sp70;
    const SW = diep ? 45 : 70;                           // breedte van een gewone gevelstijl in het gevelvlak
    const stijlBoven = (y0, y1) => {
      // bovenkant: onder een gording (evenwijdig aan de gording) of tegen het binnenvlak van de boog
      for (const g of gordingY) if (y1 > g.y0 + 0.5 && y0 < g.y1 - 0.5) {      // (deels) onder een gording: onder de gording door
        // de bovenkant volgt het onderste vlak van de gording boven de stijl (ligt de knik erboven: het vlak dat het
        // grootste deel bedekt; het andere ligt dan hoger), en blijft onder de boog
        const o0 = Math.max(y0, g.y0), o1 = Math.min(y1, g.y1), [vl, vr] = g.vlakken;
        const v = g.knik[0] <= o0 + 0.5 ? vr : g.knik[0] >= o1 - 0.5 ? vl : g.knik[0] - o0 > o1 - g.knik[0] ? vl : vr;
        const z = (y) => Math.min(v(y), V.zBinnen(y));
        return [z(y0), z(y1), true, g, z];
      }
      return [V.zBinnen(y0), V.zBinnen(y1), false];
    };
    // schuif een stijl opzij als hij half onder een gording valt
    const vrijeY = (y) => {
      for (let k = 0; k < 40; k++) {
        const g = gordingY.find((q) => y + SW > q.y0 + 0.5 && y < q.y1 - 0.5 && !(y >= q.y0 - 0.5 && y + SW <= q.y1 + 0.5));
        if (!g) return y;
        y = y + SW / 2 < (g.y0 + g.y1) / 2 ? g.y0 - SW - 1 : g.y1 + 1;
      }
      return y;
    };
    // gevelplaten (kanaalplaat): één plaat van PC_B gecentreerd boven de deur, aan weerskanten een strook tot de boog;
    // onder elke verticale naad (H-profiel) een gevelstijl 45 × 70, naast een steunrijpaal tegen de ligger aan geschoven
    const naadStijlen = [];
    if (p.bekleding === 'pc') for (const d of [-1, 1]) {
      const naadG = ym + (d * (PC_B + 10)) / 2;
      let y0 = naadG - 35;
      for (const yc of steunGevel) if (y0 < yc + 92.5 && y0 + 70 > yc - 92.5) y0 = d > 0 ? yc - 92.5 - 70 : yc + 92.5;
      const vrijDeur = d > 0 ? y0 > dr + 140 + 50 : y0 + 70 < dl - 140 - 50, vrijVoet = d > 0 ? y0 + 70 < yR - 100 : y0 > yL + 100;
      if (vrijDeur && vrijVoet && y0 <= naadG - 15 && y0 + 70 >= naadG + 15) naadStijlen.push(y0);
    }
    // klemlatten voor de gevelfolie: de folie tussen het hout en een lat (zoals de booglatten gerept, tl × 45) geklemd en
    // om de ± 300 mm geschroefd – zo zet je folie op een houten kader vast (First Tunnels: "trap the cover between
    // battens"). Op de eindboog ligt de lat op de buitenkant en buigt hij plat over de bocht, net als de booglatten (op de
    // gevelkant zou hij op zijn kant moeten buigen: dat kan niet); dak- en gevelfolie zitten er samen onder.
    const folie = p.bekleding === 'folie', KL = { doorsnede: LAT, rip: tl, ripSneden: 1 }, KSCH = 300;
    /** Plekken voor de schroeven van een klemlat (a..c langs de lat): om de ± KSCH, elk verschoven tot de punt helemaal in
     *  hout zit (op de eindboog: buitenlat of klosje, niet in een gat). */
    const klemPlekken = (a, c, punt, dir, door) => {
      const idx = ruimteIndex(b.delen), us = [];
      if (c - a < 160) us.push((a + c) / 2);
      else { const n = Math.ceil((c - a - 80) / KSCH) + 1; for (let i = 0; i < n; i++) us.push(a + 40 + ((c - a - 80) * i) / (n - 1)); }
      const hout = (pt) => idx.kandidaten(pt, 0).some((x) => !/Klemlat/.test(x.naam) && binnen(x, pt, 0));
      const goed = (pos) => [2, 6, 10, 14, 18].every((k) => hout(pos.map((v, i) => v + dir[i] * (door + k))));
      const uit = [];
      for (const u of us) {
        let beste = null;
        for (let d = 0; d <= Math.max(60, (c - a) / 2) && beste === null; d += 5) for (const e of d ? [d, -d] : [0]) if (beste === null && u + e >= a + 10 && u + e <= c - 10 && goed(punt(u + e))) beste = u + e;
        if (beste !== null && !uit.some((v) => Math.abs(v - beste) < 60)) uit.push(beste);
      }
      return uit;
    };
    /** Rechte klemlat (as-parallel) in een vlak x = x1 (op de folie), tl dik naar buiten (nx); schroeven naar binnen.
     *  Vindt een kort stuk geen hout voor een schroef, dan vervalt het (de lat op de eindboog klemt daar al). */
    const klemLat = (naam, x1, nx, y0, y1, z0, z1, ontvang = 45) => {
      if (y1 - y0 < 30 || z1 - z0 < 30) return;
      const x2 = x1 + nx * tl, hor = y1 - y0 > z1 - z0, dir = [-nx, 0, 0];
      const punt = (u) => (hor ? [x2, u, (z0 + z1) / 2] : [x2, (y0 + y1) / 2, u]);
      const us = klemPlekken(hor ? y0 : z0, hor ? y1 : z1, punt, dir, tl + 1);
      if (!us.length) return;
      b.blok({ naam, ...KL, min: [Math.min(x1, x2), y0, z0], max: [Math.max(x1, x2), y1, z1], opmerking: `lat ${tl} × 45 (gerept), over de folie, om de ± ${KSCH} mm geschroefd` });
      for (const u of us) b.schroef({ pos: punt(u), dir, door: tl + 1, ontvang, inslag: 20, type: 'traskruv', label: 'klemlat–kader (folie)' });
    };
    const gevels = [{ xg: 0, nx: -1, naam: 'Kopgevel voor' }, { xg: L - BX, nx: 1, naam: 'Kopgevel achter' }];
    for (const g of gevels) {
      const { xg } = g, xm = xg + BX / 2, xBuiten = g.nx < 0 ? 0 : L;
      b.begin(g.naam, `voetregel en stijlen ${diep ? '45 × 95 op zijn kant' : '45 × 70'} in het vlak van de eindboog, dubbele deurposten 45 × 70, bovendorpel; stijlen om de ≤ ${sp} mm`);
      // voetregel; langer dan een standaardlengte: twee stukken met de naad onder de binnenste deurpost links
      const naad = yR - yL > MAXL ? dl - 35 : null;
      // bij een paal van de steunrij in de gevel: de voetregel sluit aan beide kanten op de paal aan
      const grenzen = [yL, ...(naad ? [naad, naad] : []), ...steunGevel.flatMap((yc) => [yc - 47.5, yc + 47.5]), yR].sort((a, c) => a - c);
      const vrStukken = []; for (let i = 0; i < grenzen.length; i += 2) vrStukken.push([grenzen[i], grenzen[i + 1]]);
      for (const [a, c] of vrStukken) b.blok({ naam: 'Voetregel kopgevel', doorsnede: RG, min: [xg, a, 0], max: [xg + BX, c, 70], opmerking: `op zijn kant tussen de boogvoeten, op de fundering verankerd${naad ? '; naad onder de deurpost' : ''}` });
      for (const [y, d] of [[yL + 40, -1], [yR - 40, 1]]) b.schroef({ paar: true, pos: [xm, y, 70], dir: norm([0, d * 0.8, -0.6]), door: 50, ontvang: h, inslag: 40, type: 'konstruktionsskruv5', label: 'voetregel–boogvoet (schuin)' });
      for (const y of [dl - 70, dr + 70]) b.beslag({ id: 'poeranker40', pos: [xg + (g.nx < 0 ? BX : 0), y, 20], n: [-g.nx, 0, 0], as: [0, 1, 0], maat: [90, 40, 2.5], label: `anker voetregel op ${opF}`, toelichting: 'hoekanker aan de binnenkant van de voetregel onder de deurpost: 4 ankerschroeven 5 × 35, 1 betonschroef 10 × 80 in de poer' });
      // stijlen: vaste deurposten (dubbel) en daartussen gelijkmatig tot de boogvoet
      const vast = [dl - 140, dl - 70, dr, dr + 70];
      const ys = [];
      const vul = (a, c) => { const n = Math.ceil((c - a) / sp - 1e-9); for (let q = 1; q < n; q++) ys.push(vrijeY(a + (q * (c - a)) / n - SW / 2)); };
      // tussen boogvoet en deurposten; de paal van de steunrij (met de ligger ernaast, 185 breed) en de naadstijlen
      // (onder de verticale naden van de gevelplaten) tellen als stijl
      const bezet = [...steunGevel.map((yc) => [yc - 92.5, yc + 92.5]), ...naadStijlen.map((y) => [y, y + 70])].sort((u, w) => u[0] - w[0]);
      const vakken = [[yL, dl - 140], [dr + 140, yR]].flatMap(([a, c]) => {
        const uit = []; let a2 = a;
        for (const [u, w] of bezet) if (u > a && w < c) { uit.push([a2, u]); a2 = w; }
        return [...uit, [a2, c]];
      });
      for (const [a, c] of vakken) vul(a, c);
      const stijl = (y, zb, naam, sw = 70) => {
        const y1 = y + sw, [zg0, zg1, onderGording, gd, zOp] = stijlBoven(y, y1);
        let za = zg0, zc2 = zg1;
        // half onder een gording: twee convexe delen naast elkaar – onder de gording evenwijdig aan de gording, het vrije
        // deel tot de boog
        const vrij0 = gd && !(y >= gd.y0 - 0.5 && y1 <= gd.y1 + 0.5) ? (y < gd.y0 ? [y, gd.y0] : [gd.y1, y1]) : null;
        const vrij = vrij0 && vrij0[1] - vrij0[0] >= 15 ? vrij0 : null;       // een reepje < 15 mm: helemaal onder de gording
        const x0 = g.nx < 0 ? xg : xg + BX - 95;
        if (vrij && sw === 70) {
          const [fa, fb] = vrij, [ga, gb] = fa === y ? [fb, y1] : [y, fa];
          const hoekG = (Math.atan2(Math.abs(zOp(gb) - zOp(ga)), gb - ga) * 180) / Math.PI;
          const kop = b.deel({ naam, doorsnede: RG, poly: [[xg, ga, zb], [xg, gb, zb], [xg, gb, zOp(gb)], [xg, ga, zOp(ga)]], n: [1, 0, 0], as: [0, 0, 1], lengte: Math.max(V.zBinnen(fa), V.zBinnen(fb)) - zb, hoekB: Math.round(hoekG * 10) / 10, opmerking: `ingekeept voor de gording (${Math.round(gb - ga)} mm breed, ${nl(hoekG, 1)}° schuin), rest schuin tegen de boog` });
          const st = b.deel({ naam, doorsnede: RG, poly: [[xg, fa, zb], [xg, fb, zb], [xg, fb, V.zBinnen(fb)], [xg, fa, V.zBinnen(fa)]], n: [1, 0, 0], as: [0, 0, 1], lengte: 1 });
          st.vervolgVan = kop;
          if (fa === y) { za = V.zBinnen(y); zc2 = zOp(y1); } else { za = zOp(y); zc2 = V.zBinnen(y1); }
        } else {
          const hoek = (Math.atan2(Math.abs(zc2 - za), sw) * 180) / Math.PI;
          // 45 × 95 op zijn kant: zijvlak bij y, 95 diep naar binnen, schuine bovenkant via verschuif aan de achterkant
          if (sw === 45) b.deel({ naam, doorsnede: '45x95', poly: [[x0, y, zb], [x0 + 95, y, zb], [x0 + 95, y, za], [x0, y, za]], n: [0, 1, 0], as: [0, 0, 1], verschuif: [[0, 0, 0], [0, 0, 0], [0, 0, zc2 - za], [0, 0, zc2 - za]], lengte: Math.max(za, zc2) - zb, hoekB: Math.round(hoek * 10) / 10, opmerking: `op zijn kant (95 diep, naar binnen), bovenkant ${nl(hoek, 1)}° schuin ${onderGording ? 'onder de gording' : 'tegen de boog'}` });
          else b.deel({ naam, doorsnede: RG, poly: [[xg, y, zb], [xg, y1, zb], [xg, y1, zc2], [xg, y, za]], n: [1, 0, 0], as: [0, 0, 1], lengte: Math.max(za, zc2) - zb, hoekB: Math.round(hoek * 10) / 10, opmerking: `bovenkant ${nl(hoek, 1)}° schuin ${onderGording ? 'onder de gording' : 'tegen de boog'}` });
        }
        const idx = ruimteIndex(b.delen);                // voor de schroefzoeker hieronder
        // onder: van onderaf door de voetregel of bovendorpel; boven: twee schuine schroeven in boog of gording
        const lbl = zb > 100 ? 'bovendorpel–stijl' : 'voetregel–stijl';
        if (zb < 100 && naad > y && naad < y1) for (const yy of [y + 17, y1 - 17]) b.schroef({ pos: [xm, yy, zb - 70], dir: [0, 0, 1], door: 70, ontvang: 1000, inslag: 70, type: kskr(140), label: lbl });
        else b.schroef({ paar: true, pos: [xm, y + sw / 2, zb - 70], dir: [0, 0, 1], door: 70, ontvang: 1000, inslag: 70, type: kskr(140), label: lbl });
        for (const [yy, d, zt] of [[y, 1, za], [y1, -1, zc2]]) {
                    // zoek een hoogte en hoek waarbij de hele schroef in hout zit en de punt in boog of gording
          // dunne latten (stukjes lat als klosje): ook een kortere schroef proberen, de punt blijft dan in de binnenlat
          const doel = /lat boog|[Gg]ording|Klosje/, hout = /lat boog|[Gg]ording|Klosje|stijl|Deurpost/;
          const pad = (pos, q, n) => [...Array(n)].map((_, k) => pos.map((v, i) => v + q[i] * (3 + k * 2)));
          const op = (pt, re, tol) => idx.kandidaten(pt, tol).some((x) => re.test(x.naam) && binnen(x, pt, tol));
          const past = (p0, q, n) => { const pts = pad(p0, q, n); return op(pts[pts.length - 1], doel, -2) && op(pts[1], /stijl|Deurpost/, -2) && pts.every((pt) => op(pt, hout, 0.6)); };
          let pos = [xm, yy, zt - 40], dir = norm([0, d * 0.45, 0.89]), n = 38;
          const zoekt = () => {
            for (const nn of [38, 28, 48]) {
              for (const dz of [40, 32, 50, 25, 60, 18]) for (const [a, c] of [[0.45, 0.89], [0.7, 0.71], [0.6, 0.8], [0.8, 0.6], [0.3, 0.95], [0.1, 0.99]]) {
                const p0 = [xm, yy, zt - dz], q = norm([0, d * a, c]);
                if (past(p0, q, nn)) { pos = p0; dir = q; n = nn; return; }
              }
              // geen ruimte vanaf de zijkant (deels onder een gording, steile voet): schuin vanaf de binnenkant van de stijl
              for (const dy of [15, 8, 25, 4]) for (const dz of [40, 30, 50, 60, 20, 10]) for (const [a, c] of [[0.5, 0.87], [0.35, 0.94], [0.65, 0.76]]) {
                const p0 = [g.nx < 0 ? xg + BX : xg, yy + d * dy, zt - dz], q = norm([g.nx < 0 ? -a : a, 0, c]);
                if (past(p0, q, nn)) { pos = p0; dir = q; n = nn; return; }
              }
            }
          };
          zoekt();
          b.schroef({ pos, dir, door: n === 48 ? 60 : n === 38 ? 46 : 36, ontvang: n === 48 ? 45 : n === 38 ? 45 : 30, inslag: n === 48 ? 40 : n === 38 ? 35 : 22, type: 'konstruktionsskruv5', label: onderGording ? 'stijl–gording (schuin)' : 'stijl–boog (schuin)' });
        }
      };
      for (const y of vast) stijl(y, 70, Math.abs(y - (dl - 70)) < 0.5 || Math.abs(y - dr) < 0.5 ? 'Deurpost' : 'Gevelstijl naast de deur');
      for (const y of naadStijlen) stijl(y, 70, 'Gevelstijl onder plaatnaad');
      for (const y of ys) stijl(y, 70, 'Gevelstijl', SW);
      // dubbele deurposten aan elkaar
      for (const y of [dl - 140, dr + 140]) for (const z of [400, 1200, Math.min(2000, zo - 200)]) b.schroef({ pos: [xm, y, z], dir: [0, y < ym ? 1 : -1, 0], door: 70, ontvang: 70, inslag: 50, type: kskr(120), label: 'dubbele deurpost' });
      // bovendorpel tussen de deurposten, stijlen erboven tot de boog
      b.blok({ naam: 'Bovendorpel', doorsnede: RG, min: [xg, dl, zo], max: [xg + BX, dr, zo + 70], opmerking: 'op zijn kant tussen de deurposten' });
      for (const [y, d] of [[dl - 70, 1], [dr + 70, -1]]) b.schroef({ paar: true, pos: [xm, y, zo + 35], dir: [0, d, 0], door: 70, ontvang: dr - dl, inslag: 60, type: 'konstruktionsskruv5', label: 'deurpost–bovendorpel' });
      if (!luik) {
        const boven = [];
        { const n = Math.ceil((dr - dl) / sp - 1e-9); for (let q = 1; q < n; q++) boven.push(vrijeY(dl + (q * (dr - dl)) / n - 35)); }
        for (const y of boven) if (Math.min(...stijlBoven(y, y + 70).slice(0, 2)) - (zo + 70) > 100) stijl(y, zo + 70, 'Gevelstijl boven de deur');   // kort: 45 × 70 volstaat
      } else {
        // vaste kopregel 45 × 45 tussen de deurposten, tegen de boog/gording; het luik hangt eraan
        b.blok({ naam: 'Kopregel luik', doorsnede: '45x45', min: [xg, dl, zK0], max: [xg + BX, dr, zK0 + 45], opmerking: 'tussen de deurposten, onder de boog; scharnieren van het luik erop' });
        // de deurpost kan schuin onder boog of gording eindigen: schroef zo hoog als hij aan de buitenkant nog hout heeft
        const posten = b.delen.filter((x) => x.naam === 'Deurpost');
        for (const [y, d] of [[dl - 70, 1], [dr + 70, -1]]) {
          // (onder een gording ingekeept: dan iets naar binnen beginnen, in het vrije deel van de post)
          // (de hele schacht door de post: een deels ingekeepte post is twee delen naast elkaar)
          const heel = (dy, zz) => Array.from({ length: 14 }, (_, k) => dy + 1 + k * 5).filter((u) => u < 69).every((u) => posten.some((x) => binnen(x, [xm, y + d * u, zz], -0.5)));
          const plek = [0, 4, 8, 12].flatMap((dy) => [22.5, 18, 14, 10, 6].map((dz) => [dy, zK0 + dz])).find(([dy, zz]) => heel(dy, zz)) ?? [0, zK0 + 22.5];
          b.schroef({ pos: [xm, y + d * plek[0], plek[1]], dir: [0, d, 0], door: 70 - plek[0], ontvang: dr - dl, inslag: 60, type: 'konstruktionsskruv5', label: 'deurpost–kopregel luik' });
        }
      }
      b.eind();
      if (luik) {
        const ua = dl + 2, ub = dr - 2, za = zo + 70 + 3, zb = zK0 - 1, xIn = xBuiten - g.nx * BX;
        b.begin(`Gevelluik (klepraam) ${ub - ua} × ${zb - za}`, `kader 45 × 45 verlijmd en geschroefd, ${bek.omschrijving} aan de binnenkant, scharnieren boven aan de kopregel, uitzetter onder`);
        for (const [a, c] of [[ua, ua + 45], [ub - 45, ub]]) b.blok({ naam: 'Luikstijl', doorsnede: '45x45', min: [xg, a, za], max: [xg + BX, c, zb] });
        for (const [naam, z0] of [['Luikregel onder', za], ['Luikregel boven', zb - 45]]) {
          b.blok({ naam, doorsnede: '45x45', min: [xg, ua + 45, z0], max: [xg + BX, ub - 45, z0 + 45] });
          for (const [y, d] of [[ua, 1], [ub, -1]]) b.schroef({ pos: [xm, y, z0 + 22.5], dir: [0, d, 0], door: 45, ontvang: 45, inslag: 35, type: 'konstruktionsskruv5', label: 'luikstijl–luikregel (+ lijm)' });
          b.lijmen(2);
        }
        b.lijmLijn([xm, ua + 45, za], [xm, ua + 45, zb]); b.lijmLijn([xm, ub - 45, za], [xm, ub - 45, zb]);
        b.bekleding({ naam: `${bek.naam} luik`, poly: [[xIn, ua, za], [xIn, ub, za], [xIn, ub, zb], [xIn, ua, zb]], n: [-g.nx, 0, 0], as: [0, 1, 0], t: bek.t, kleur: bek.kleur, doorzicht: bek.doorzicht, kg: ((ub - ua) * (zb - za) * (bek.kgM2 ?? 1)) / 1e6 });
        if (folie) {                                      // folie binnen op het kader 45 × 45: klemlat over de volle breedte van de latten
          const x1 = xIn - g.nx * 1;
          for (const [a, c] of [[ua, ua + 45], [ub - 45, ub]]) klemLat('Klemlat luik', x1, -g.nx, a, c, za, zb);
          for (const [a, c] of [[za, za + 45], [zb - 45, zb]]) klemLat('Klemlat luik', x1, -g.nx, ua + 45, ub - 45, a, c);
        }
        for (const y of [ua + 110, ub - 110]) b.beslag({ id: 'fonstergangjarn', pos: [xBuiten, y, zb + 1], n: [g.nx, 0, 0], as: [0, 0, 1], draaias: [0, 1, 0], pen: [xBuiten, y, zb + 1], maat: [90, 30, 2], label: 'luikscharnier', toelichting: 'buiten, blad op de luikregel en de kopregel' });
        b.beslag({ id: 'stormhake', pos: [xIn, ym, za], n: [-g.nx, 0, 0], as: [0, 0, 1], maat: [140, 20, 4], label: 'luikuitzetter (stormhaak)', toelichting: 'binnen, haak aan de luikregel, oog op de bovendorpel' });
        b.eind();
      }
      kasdeur(b, { xBuiten, nx: g.nx, dl, deurBlad, z0: z0d, z1: z1d, bekleding: bek, klem: folie ? ({ ua, ub, z0, z1, xIn }) => {
        // folie binnen op het raamwerk (45 × 70): klemlat midden op stijlen en regels, van binnenuit in het raamwerk
        const x1 = xIn - g.nx * 1;
        for (const [a, c] of [[ua + 12.5, ua + 57.5], [ub - 57.5, ub - 12.5]]) klemLat('Klemlat deur', x1, -g.nx, a, c, z0 + 12.5, z1 - 12.5);
        for (const [a, c] of [[z0 + 12.5, z0 + 57.5], [z1 - 57.5, z1 - 12.5]]) klemLat('Klemlat deur', x1, -g.nx, ua + 57.5, ub - 57.5, a, c);
      } : null });
      // gevelbekleding (convexe stukken: links en rechts van de deur, boven de deur)
      const vlak = (pts) => b.bekleding({ naam: `${bek.naam} kopgevel`, poly: pts.map(([y, z]) => [xBuiten, y, z]), n: [g.nx, 0, 0], as: [0, 1, 0], t: bek.t, kleur: bek.kleur, doorzicht: bek.doorzicht, kg: 0 });
      const boogPunten = (ya, yb) => {                  // buitenkant van de boog tussen ya en yb (van links naar rechts)
        const uit = []; const n = 24;
        for (let q = 0; q <= n; q++) { const y = ya + ((yb - ya) * q) / n; uit.push([y, V.zBuiten(y)]); }
        return uit;
      };
      // folie: rand op de buitenste deurpost (de klemlat daar blijft vrij van de opengaande deur); plaat: op de deurpost
      const pa = folie ? dl - 105 : dl - 35, pb = folie ? dr + 105 : dr + 35, y0g = ym - R, y1g = ym + R;
      vlak([[y0g, 0], [pa, 0], ...boogPunten(y0g, pa).reverse(), [y0g, ZC]].filter((q, i, l) => i === 0 || Math.hypot(q[0] - l[i - 1][0], q[1] - l[i - 1][1]) > 0.5));
      vlak([[pb, 0], [y1g, 0], [y1g, ZC], ...boogPunten(pb, y1g).reverse().slice(1)].filter((q, i, l) => i === 0 || Math.hypot(q[0] - l[i - 1][0], q[1] - l[i - 1][1]) > 0.5));
      vlak([[pa, luik ? zK0 + 22.5 : zo + 35], [pb, luik ? zK0 + 22.5 : zo + 35], ...boogPunten(pa, pb).reverse()]);
      if (folie) {
        b.begin(`Klemlatten ${g.naam.toLowerCase()}`, `gevelfolie geklemd onder latten ${tl} × 45: gebogen over de buitenkant van de eindboog (met de dakfolie), recht langs de voetregel, de buitenste deurposten en ${luik ? 'de kopregel van het luik' : 'de bovendorpel'}`);
        // eindboog: gebogen lat op de buitenkant (over dak- en gevelfolie), in stukken ≤ 5 m (gotisch: per boogdeel)
        const dK = -1.5, totL = Array.from({ length: V.nS }, (_, s) => V.koord(s, dK - tl / 2)).reduce((a, c) => a + c, 0);
        const nSt = got ? 2 : Math.ceil(totL / 5000), grens = got ? [0, V.nokS, V.nS] : Array.from({ length: nSt + 1 }, (_, i) => Math.round((i * V.nS) / nSt));
        for (let k = 0; k < nSt; k++) {
          let kop = null; const Lst = Math.round(Array.from({ length: grens[k + 1] - grens[k] }, (_, i) => V.koord(grens[k] + i, dK - tl / 2)).reduce((a, c) => a + c, 0));
          for (let s = grens[k]; s < grens[k + 1]; s++) {
            const [A1, C1] = V.rand(xg, s, dK), [A2, C2] = V.rand(xg, s, dK - tl), as = norm([0, C1[1] - A1[1], C1[2] - A1[2]]);
            const d = b.deel({ naam: 'Klemlat eindboog', ...KL, poly: [A1, A2, C2, C1], n: [1, 0, 0], as, lengte: kop ? V.koord(s, dK - tl / 2) : Lst, opmerking: kop ? undefined : `lat ${tl} × 45 (gerept als de booglatten), koud mee over de eindboog gebogen, over dak- en gevelfolie op de buitenkant; om de ± ${KSCH} mm geschroefd` });
            if (kop) d.vervolgVan = kop; else { kop = d; d.gebogen = true; d.stroken = stroken; }
            b.schroef({ pos: V.opKoord(xm, s, dK - tl), dir: V.buitenFacet(s, 0).nOut.map((v) => -v), door: tl + 1.5, ontvang: t, inslag: 12, type: 'traskruv', label: 'klemlat–eindboog (folie)' });
          }
        }
        // recht: voetregel (onder de foliegrens), buitenste deurposten (tot de boog), bovendorpel of kopregel
        const x1 = xBuiten + g.nx * 1, hz = luik ? [zK0, zK0 + 45] : [zo + 12.5, zo + 57.5];
        klemLat('Klemlat voetregel', x1, g.nx, y0g, dl - 127.5, 12.5, 57.5);
        klemLat('Klemlat voetregel', x1, g.nx, dr + 127.5, y1g, 12.5, 57.5);
        for (const [a, c] of [[dl - 127.5, dl - 82.5], [dr + 82.5, dr + 127.5]]) {
          const top = Math.min(V.zBuiten(a), V.zBuiten(c)) - 3;
          klemLat('Klemlat deurpost', x1, g.nx, a, c, 12.5, hz[0]);
          klemLat('Klemlat deurpost', x1, g.nx, a, c, hz[1], top);
        }
        // over de kopregel: vrij van de luikscharnieren (± 25 mm naast elk scharnier)
        const vrij = luik ? [dl + 2 + 110, dr - 2 - 110] : [];
        const yy = [dl - 127.5, ...vrij.flatMap((y) => [y - 25, y + 25]), dr + 127.5];
        for (let i = 0; i < yy.length; i += 2) klemLat(luik ? 'Klemlat kopregel' : 'Klemlat bovendorpel', x1, g.nx, yy[i], yy[i + 1], hz[0], hz[1]);
        b.eind();
      }
    }

    // ================= dakbekleding: folie of kanaalplaat over de bogen =================
    for (let s = 0; s < V.nS; s++) {
      if (rolRijen.includes(s)) continue;                 // daar ligt de klemregel
      const [A0, C0] = V.rand(0, s, -0.5), [AL, CL] = V.rand(L, s, -0.5);
      b.bekleding({ naam: rol && (s < sR || s > V.nS - 1 - sR) ? 'Kasfolie zijwand (oprolbaar)' : `${bek.naam} dak`, poly: [A0, AL, CL, C0], n: V.buitenFacet(s, 0).nOut, as: [1, 0, 0], t: bek.t, kleur: bek.kleur, doorzicht: bek.doorzicht, kg: 0 });
    }
    const boogM = V.lengte(0);                             // booglengte buitenkant (zonder de voeten)
    // oppervlak van een kopgevel (buitenkant boog, met de voeten) en ± 0,6 m extra rand
    let gevelOpp = 2 * R * ZC;
    for (let i = 0; i < 200; i++) gevelOpp += (V.zBuiten(ym - R + ((i + 0.5) * 2 * R) / 200) - ZC) * ((2 * R) / 200);
    // ================= oprolmotor (optie): 24 V-motor op het eind van de rolbuis, buiten de achtergevel; hij klimt mee
    // op een telescopische klimarm die draait om een paaltje 95 × 95 op een eigen poer (binnen de bocht van de zijwand,
    // los van de deur); besturingskast met thermostaat binnen aan de deurpost van de achtergevel =================
    const motor = rol && p.oprollen === 'motor';
    const MOT = { uit: 140, x: L + 80, af: Math.min(1000, dl - 140 - 250), hP: 700 };
    const motorZijwand = (kant, ys) => {
      const yb = kant < 0 ? 0 : B, yP = yb - kant * MOT.af, xP = MOT.x, PW = 95;
      b.begin('Oprolmotor', 'oprolmotor op het eind van de rolbuis, klimarm aan het motorpaaltje op een paalvoet');
      b.nieuweEenheid();                                  // het paaltje staat los van de kas op een eigen poer
      b.blok({ naam: 'Motorpaal', doorsnede: '95x95', ...(b.cat.zoekDoorsnede('95x95', MAT[p.materiaal].groepen) ? {} : { groepen: ['tryckimpregnerat'] }), min: [xP - PW / 2, yP - PW / 2, 0], max: [xP + PW / 2, yP + PW / 2, MOT.hP], afschuin: { richting: [0, 0, 1], maat: 10 }, opmerking: 'op een paalvoet op een eigen betonpoer, buiten de achtergevel; draaipunt van de klimarm bovenin' });
      b.beslag({ id: 'stolpsko96', pos: [xP, yP, 0], n: [0, 0, -1], as: [1, 0, 0], maat: [100, 100, 5], label: 'paalvoet motorpaal', toelichting: 'op de betonpoer (ankerstaaf ingegoten)' });
      b.gat({ pos: [xP - PW / 2, yP, 60], dir: [1, 0, 0], d: 11, L: PW, label: 'gat Ø11 slotbout M10 door paalvoet en paal (bij de paalvoet)' });
      // motor (gesloten stand: rolbuis op de syll), klimarm van de motor naar het draaipunt aan de binnenkant van de paal
      const pm = [L + MOT.uit - 50, ys, 145], draai = [xP, yP + kant * (PW / 2), MOT.hP - 60];
      b.beslag({ id: 'rolmotor', pos: [pm[0], ys, 145 - 60], n: [0, 0, 1], as: [1, 0, 0], maat: [90, 120, 120], kleur: '#3a3d40', label: 'oprolmotor 24 V', toelichting: 'op het eind van de rolbuis, buiten de achtergevel langs de zijwand; eindschakelaars: dicht = rolbuis op de syll, open = net onder de klemregel' });
      const d = [0, draai[1] - pm[1], draai[2] - pm[2]], lA = Math.hypot(...d), ua = d.map((v) => v / lA);
      b.beslag({ id: 'klimarm', aantal: 0, pos: pm.map((v, i) => v + d[i] / 2), n: [1, 0, 0], as: ua, maat: [lA, 30, 8], kleur: '#9aa0a6', label: 'klimarm (telescopisch)', toelichting: `draait om de motorpaal; ${Math.round(lA)} mm in de gesloten stand` });
      b.gat({ pos: [xP - PW / 2, draai[1] - kant * 40, draai[2]], dir: [1, 0, 0], d: 11, L: PW, label: 'gat Ø11 draaipunt klimarm (slotbout M10, bij de motor)' });
      b.eind();
    };
    if (motor) {
      // besturingskast aan de binnenkant van de buitenste deurpost (achtergevel), op 1400
      const xK = L - BX;
      b.beslag({ id: 'motorsturing', pos: [xK, dl - 105, 1400], n: [-1, 0, 0], as: [0, 0, 1], maat: [200, 70, 90], kleur: '#e6e6e6', label: 'besturingskast oprolmotoren', toelichting: '230 V → 24 V, thermostaat met voeler (op 1,5 m in de schaduw), schakelaar hand/auto' });
      const kabel = 2 * (1400 + Math.max(dl, B - dr) + MOT.uit + 2000);
      b.artikel('motorkabel', Math.ceil(kabel / 1000), 'van de besturingskast langs de voetregel naar de twee motoren, + 2 m reserve per motor');
    }

    let m2;
    if (p.bekleding === 'folie') {
      // folie over de syll heen en aan de buitenkant van de syll in het klemprofiel; onderrand ingegraven
      for (const kant of [-1, 1]) if (!rol) {
        const yb = kant < 0 ? 0 : B;
        b.bekleding({ naam: 'Kasfolie over de syll', poly: [[0, kant < 0 ? 0 : B - 45, 145.5], [L, kant < 0 ? 0 : B - 45, 145.5], [L, kant < 0 ? 45 : B, 145.5], [0, kant < 0 ? 45 : B, 145.5]], n: [0, 0, 1], as: [1, 0, 0], t: 1, kleur: bek.kleur, doorzicht: bek.doorzicht, kg: 0 });
        b.bekleding({ naam: 'Kasfolie langs de syll', poly: [[0, yb, 0], [L, yb, 0], [L, yb, 146], [0, yb, 146]], n: [0, kant, 0], as: [1, 0, 0], t: 1, kleur: bek.kleur, doorzicht: bek.doorzicht, kg: 0 });
        b.bekleding({ naam: 'Klemprofiel syll', poly: [[0, yb + kant, 60], [L, yb + kant, 60], [L, yb + kant, 90], [0, yb + kant, 90]], n: [0, kant, 0], as: [1, 0, 0], t: 8, kleur: '#b9bdc1', kg: 0 });
      }
      if (rol) for (const kant of [-1, 1]) {
        // rolbuis op de syll (gesloten stand), slinger aan het achtereind, oogschroeven voor het koord (zigzag)
        const ys = kant < 0 ? 28 : B - 28, yb = kant < 0 ? 0 : B, { tan, Q } = buitenFacet(kant < 0 ? sR : V.nS - 1 - sR);
        const xEind = motor ? L + MOT.uit : L;
        b.beslag({ id: 'rolbuis', aantal: 0, pos: [xEind / 2, ys, 145], n: [0, 0, 1], as: [1, 0, 0], maat: [xEind, 32, 32], kleur: '#c9ccd0', label: 'rolbuis Ø 32', toelichting: `onderrand van de rolfolie eromheen getaped; ligt dicht op de syll${motor ? `; steekt ${MOT.uit} mm buiten de achtergevel uit voor de motor` : ''}` });
        if (motor) motorZijwand(kant, ys);
        else b.beslag({ id: 'rolslinger', pos: [L - 25, ys, 145], n: [0, 0, 1], as: [0, 1, 0], maat: [40, 40, 6], label: 'oprolslinger', toelichting: 'op het eind van de rolbuis, hoog en laag ophangen met de haak aan de eindboog' });
        for (const xc of cs) {
          b.beslag({ id: 'oogschroef', pos: [xc, yb, 100], n: [0, kant, 0], as: [0, 0, 1], maat: [20, 20, 3], label: 'oogschroef koord (syll)' });
          if (xc < cs[nB]) b.beslag({ id: 'oogschroef', pos: Q(xc + hoh / 2, -35, -22.5), n: tan.map((v) => -v), as: [1, 0, 0], maat: [20, 20, 3], label: 'oogschroef koord (klemregel)' });
        }
      }
      const rolBoog = rol ? hRol + 300 : 0;                  // rolfolie: van de syll tot in het klemprofiel + 300 om op te rollen
      const gevelM2 = (2 * (gevelOpp + 0.6 * 2 * R)) / 1e6;
      // dakfolie uit één stuk van een koopbare rolbreedte, ± 0,5 m extra rondom (in de grond, om de eindbogen)
      const dakW = rol ? boogM - 2 * rolBoog + 2 * 150 : boogM + 2 * (145 + 150 + 45), dakB = dakW + 1000;
      const rolB = FOLIE_B.find((w) => w >= dakB) ?? Math.ceil(dakB / 1000) * 1000;
      const dakL = Math.ceil((L + 1000) / 500) * 500;
      const restM2 = rol ? (2 * (rolBoog + 150) * (L + 200)) / 1e6 : 0;      // rolfolie: twee stroken
      m2 = (rolB * dakL) / 1e6 + restM2 + gevelM2;
      // klemprofiel alleen langs de syll (of op de klemregels): de gevelfolie zit onder klemlatten
      const prof = (2 * L) / 1000;
      b.artikel('kasfolie', Math.ceil(m2), `dak uit één stuk ${nl(rolB / 1000, 1)} × ${nl(dakL / 1000, 1)} m (rolbreedte; ± 0,5 m extra rondom om in te graven en om de eindbogen te slaan)${restM2 > 0 ? `, rolfolie zijwanden ${nl(restM2, 1)} m²` : ''}, kopgevels ${nl(gevelM2, 1)} m²`);
      b.artikel('klemprofiel', Math.ceil(prof), `${rol ? 'op de klemregels' : 'op de buitenkant van de syll'}; om de 300 mm geschroefd (de gevelfolie zit onder klemlatten)`);
      b.artikel('zigzagveer', Math.ceil(prof * (rol ? 2 : 1)), rol ? 'twee per klemprofiel (dak- en rolfolie)' : 'één per klemprofiel');
      if (rol) {
        b.artikel('rolbuis', Math.ceil((2 * L) / 1000), 'twee zijwanden, insteekbuizen op lengte');
        const koord = 2 * nB * Math.hypot(hoh, hRol) * 1.2;
        b.artikel('rolkoord', Math.ceil(koord / 50000), `± ${Math.round(koord / 1000)} m: zigzag tussen de oogschroeven op syll en klemregel, over de rolfolie`);
      }
      b.artikel('hotspottape', Math.ceil(((nB + 1) * boogM) / 25000), 'op de buitenkant van elke boog onder de folie');
    } else {
      // dak: platen van PB breed, kanalen langs de boog; elke plaat over k vakken, naad (H-profiel) midden op een boog
      const PB = plaat.b, k = plaat.k, naden = [];
      for (let i = k; i < nB; i += k) naden.push(cs[i]);
      const grenzen = [cs[0], ...naden, cs[nB]], breedtes = grenzen.slice(1).map((c, i) => c - grenzen[i]);
      // van syll tot syll (gotisch: van syll tot nok, twee platen per vak met een nokprofiel; de knik in de nok buigt een
      // plaat niet); langer dan 7 m: twee lengtes (zo kort mogelijk samen, naad dicht bij de kruin) met een horizontale naad
      const nH = got ? 2 : 1, Lb = boogM / nH + ZC * (2 / nH), plaatL = (l) => PC_L.find((x) => x >= l) ?? PC_L[PC_L.length - 1];
      const stukken = Lb <= PC_L[PC_L.length - 1] ? [plaatL(Lb)]
        : PC_L.flatMap((a) => PC_L.filter((c) => c >= a && a + c >= Lb).map((c) => [a, c])).sort((x, y) => x[0] + x[1] - y[0] - y[1] || x[1] - x[0] - (y[1] - y[0]))[0];
      const gezaagd = breedtes.filter((w) => w < PB + 10 - 30).length;
      const lTekst = `${got ? '2 × ' : ''}${stukken.length > 1 ? `(${PB} × ${stukken[0]} + ${PB} × ${stukken[1]})` : `${PB} × ${stukken[0]}`}`;
      // kopgevels: verticale stroken van PB, hoogte tot onder de boog
      // kopgevels: een plaat boven de deur, de stroken ernaast uit een tweede plaat (samen ≤ PB) of elk uit een eigen plaat
      const zijB = R - (PB + 10) / 2, nStrook = naadStijlen.length ? (2 * zijB + 10 <= PB ? 2 : 3) : Math.ceil((2 * R) / PB), gevelL = plaatL(V.top), nGevel = 2 * nStrook;
      const dakM2 = (nH * breedtes.length * PB * stukken.reduce((x, y) => x + y, 0)) / 1e6, gevelM2 = (nGevel * PB * gevelL) / 1e6;
      m2 = dakM2 + gevelM2;
      const prof = (nH * naden.length * Lb + (stukken.length > 1 ? nH * breedtes.length * PB : 0) + 2 * (boogM + 2 * ZC) + 2 * L + 2 * (2 * deurH + deurBlad) + 2 * 2 * R + 2 * naadStijlen.length * V.top) / 1000;
      b.artikel('kanaalplaat10', Math.ceil(m2), `dak ${breedtes.length} × ${lTekst} (${k} vakken per plaat${gezaagd ? `, ${gezaagd} in de breedte gezaagd` : ''}${stukken.length > 1 ? ', horizontale naad op een gording' : ''}), kopgevels ${nGevel} platen ${PB} × ${gevelL} (per gevel één boven de deur, de stroken ernaast ${nStrook === 2 ? 'uit één plaat' : 'elk uit een plaat'}; naden op een gevelstijl); kanalen langs de boog, verticaal in de gevel`);
      b.artikel('pcprofiel', Math.ceil(prof), `H-profiel op de ${naden.length} plaatnaden (op een boog)${stukken.length > 1 ? ' en de horizontale naad' : ''} en in de gevel, U-profiel + anti-stoftape aan de randen`);
      if (got) b.artikel('pcprofiel', Math.ceil(L / 1000), 'nokprofiel (scharnierend nokprofiel of twee U-profielen onder een afdekstrip) over de nok, op de nokgording geschroefd');
      b.artikel('plaatschroef', Math.ceil((m2 * 6) / 100), '± 6 schroeven per m², gat 2 mm groter voorboren (uitzetten)');
      b.infoRegel('Kanaalplaat', `${plaat.b} breed over ${k} vakken van ${Math.round(hoh)} mm; naden met een H-profiel op ${naden.length} bogen, op de andere bogen door de plaat geschroefd`);
      if (Lb > 7000) b.melding('info', `Kanaalplaat: de boog is ${nl(Lb / 1000, 1)} m lang (van syll tot ${got ? 'nok' : 'syll'}); langer dan 7 m: twee platen met een horizontale naad (H-profiel) op een gording.`);
    }

    // ================= windverband: kruislings in de eindvakken, tussen de gordingen, aan de binnenkant =================
    let stripM = 0, nStrip = 0;
    const strip = (pa, pc, label) => {
      const d = [pc[0] - pa[0], pc[1] - pa[1], pc[2] - pa[2]], Ls = Math.hypot(...d), m = pa.map((v, i) => (v + pc[i]) / 2);
      const nn = norm([0, ym - m[1], ZC - m[2]]);
      b.beslag({ id: 'windverband', aantal: 0, pos: m, n: nn, as: norm(d), maat: [Ls, 40, 2], label, toelichting: 'aan de binnenkant van de bogen, strak gespannen, ± 10 kamnagels per eind' });
      stripM += Ls / 1000; nStrip++;
    };
    // grenzen als segmentpositie (0 … nS): voeten, gordingen en (gotisch) de nokklampen
    const grensHoek = [0.12 / V.dphi, ...rijen.map((s) => s + 0.5), ...(got ? [V.nokS - 1, V.nokS + 1] : []), V.nS - 0.12 / V.dphi].sort((a2, c2) => a2 - c2);
    const marge = (40 + 10) / V.koord(0, h);
    for (const [xa, xb] of [[xs[0] + 1, xs[1] + BX - 1], [xs[nB - 1] + 1, xs[nB] + BX - 1]]) {
      for (let k = 0; k + 1 < grensHoek.length; k++) {
        const a = grensHoek[k] + (k ? marge : 0), c = grensHoek[k + 1] - (k + 1 < grensHoek.length - 1 ? marge : 0);
        if (c - a < 0.15 / V.dphi || (a < V.nS / 2 && c > V.nS / 2)) continue;   // niet over de kruin of de nok
        // van de binnenrand van de ene boog naar de rand van de volgende (vrij van het gevelstijlwerk)
        const xa2 = xa < xs[1] ? xs[0] + BX - 3 : xs[nB - 1] + BX - 3, xb2 = xa < xs[1] ? xs[1] + 3 : xs[nB] + 3;
        strip(V.opBinnen(xa2, a), V.opBinnen(xb2, c), 'windverbandstrip');
        strip(V.opBinnen(xa2, c), V.opBinnen(xb2, a), 'windverbandstrip');
      }
    }
    b.artikel('windverband', Math.ceil(stripM / 10), `${nStrip} strips, ${nl(stripM, 1)} m: kruislings in de eindvakken tussen syll, gordingen en kruin`);
    b.artikel('kamnagel', Math.ceil((nStrip * 2 * 10 + 50) / 250), '± 10 kamnagels per stripeind');

    // ================= sterkte, verankering =================
    const r = toets;
    (b.sterkte ??= []).push({ naam: `Ladderboog 2 × ${latTekst} met klosjes ${hk} (${h} hoog) om de ${Math.round(hoh)} mm (${r.naam})`, L: 2 * R, soort: 'boog', P: Math.round((r.sk * 2 * R * hoh) / 1000), n: 1, doorbuiging: r.doorbuiging, max: r.max, sigma: Math.round(r.sigma * 10) / 10, fmd: Math.round(r.fmd * 10) / 10, ok: r.sigma <= r.fmd && r.doorbuiging <= r.max });
    if (r.doorbuiging > r.max) b.melding('let op', `Sterkte: de boog vervormt ${Math.round(r.doorbuiging)} mm onder asymmetrische sneeuw (grens ${Math.round(r.max)} mm). Hogere klosjes of bogen dichter bij elkaar helpt.`, 'sterkte.doorbuiging');
    b.buiging({ naam: `Gevelstijl ${diep ? '45 × 95 op zijn kant' : '45 × 70'} om de ${sp} mm op wind (qp ${nl(qp)} kN/m²)`, L: Hst, t: diep ? 95 : 45, w: diep ? 45 : 70, n: 1, P: stijlP(sp) });
    let G = 0;
    for (const d of b.delen) G += (volume(d) * 1e-9 * b.cat.dichtheid(d.groep) * 9.81) / 1000;
    G += (m2 * bek.kgM2 * 9.81) / 1000;
    G += bandM3 * 24;                                     // de betonband houdt de kas mee omlaag
    const Up = Math.max(0, 1.5 * NB.kfi * qp * 0.8 * ((L * B) / 1e6) - 0.9 * G), nAnker = 2 * poerX.size + 4 + 4, nPoer = band ? (motor ? 2 : 0) : 2 * poerX.size + 4 + (motor ? 2 : 0);
    if (Up / nAnker > 2.0) b.melding('let op', `Opwaaien: ${kN(Up)} kN netto opwaarts op ${nAnker} ankers (${kN(Up / nAnker)} kN per stuk): gebruik zwaardere ankers en ${band ? 'een zwaardere band' : 'grotere poeren (≥ 0,1 m³), of meer poeren'}.`);
    if (nPoer) b.artikel('betongplint', nPoer, band ? `${nPoer} poeren ø200 voor de motorpaaltjes, tot onder de vorstgrens` : `${nPoer} poeren ø200: ${poerTekst} onder de syll en onder de deurposten (voetregel kopgevel)${motor ? ', twee voor de motorpaaltjes' : ''}, tot onder de vorstgrens`);
    if (band) {
      b.artikel('betong', Math.ceil(bandM3 * 1.05 * 4) / 4, `betonband ${bW} × ${BH} langs de zijkanten en ${bWk} × ${BH} onder de kopgevels: ${nl(bandM3, 2)} m³ + 5 %`);
      b.artikel('armering10', Math.ceil((4 * (bandL + 0.5 * (bandL / 6000) * 1000)) / 6000), `4 staven Ø10 (2 onder, 2 boven) rondom, overlap 500 mm, in de hoeken omgebogen`);
      b.artikel('bekisting', Math.ceil((2 * (2 * (L + 50) + 2 * (B + 50))) / 1000), 'aan beide kanten van de band voor de bovenste ± 100 mm (boven de grond); de sleuf zelf is de bekisting');
      b.artikel('makadam', Math.ceil((((2 * (L + 50) * (bW + 100) + 2 * B * (bWk + 100)) * 100) / 1e9) * 1.9 * 10) / 10, '100 mm steenslag 0–16 verdicht onder de band');
    }
    { const n40 = b.beslagen.filter((e) => e.id === 'poeranker40').length, n65 = b.beslagen.filter((e) => e.id === 'poeranker65').length;
      b.artikel('betongskruv', n40 + n65, `één per hoekanker in de poer (gat Ø8 voorboren)`);
      b.artikel('ankarskruv', Math.ceil((4 * n40 + 6 * n65) / 100), `${4 * n40 + 6 * n65} stuks: 4 per hoekanker 90 × 90 × 40, 6 per versterkt hoekanker`); }

    // ================= maten, info, meldingen, stappen =================
    for (const d of b.delen) d.afwerkFactor = 1;
    const Ztop = V.top;
    b.maat('voor', [0, 0, 0], [0, B, 0], 'h', 'onder', 0);
    b.maat('voor', [0, ym, 0], [0, ym, Ztop], 'v', 'rechts', 0);
    b.maat('voor', [0, dl, z0d], [0, dr, z0d], 'h', 'onder', 1);
    b.maat('voor', [0, dl - 140, z0d], [0, dl - 140, z1d], 'v', 'links', 0);
    b.maat('zij', [0, 0, 0], [L, 0, 0], 'h', 'onder', 0);
    for (let k = 1; k < xs.length; k++) b.maat('boven', [cs[k - 1], -150, 0], [cs[k], -150, 0], 'h', 'onder', 0);
    b.tekst('voor', [0, ym, ZC + (R - h) / 2], `R ${Math.round(V.Ro)}`);

    const vloer = (L * B) / 1e6, deurM2 = (2 * deurBlad * deurH) / 1e6;
    b.infoRegel('Buitenmaat', `${Math.round(L)} × ${Math.round(B)} mm, hoogte ${Math.round(Ztop + bek.t)} mm (${got ? `gotisch: twee boogdelen R ${Math.round(V.Ro)} buiten, middelpunt ${Math.round(V.e)} mm voorbij het midden` : `halve cirkel, R ${Math.round(R)} buiten`})`);
    // klosjesschema in woorden: aantal per lengte
    const telL = new Map();
    for (const l of boogInfo.klosL) telL.set(l, (telL.get(l) ?? 0) + 1);
    const schema = [...telL.keys()].sort((a, c) => a - c).map((l) => `${telL.get(l)} × ${l}`).join(', ');
    b.infoRegel('Bogen', `${nB + 1} ladderbogen om de ${Math.round(hoh)} mm, ${h} mm hoog: buiten- en binnenlat ${latTekst}, klosjes ${klosHout} per boog ${schema} (lang bij de voeten${steun ? ', de steunrij' : ''}${trek ? ', de dwarslat' : ''}${got ? ', de nok' : ''} – waar de dwarskracht groot is); binnenstraal ${Math.round(V.rIn)} mm`);
    b.infoRegel('Latten', `${lagen > 1 ? `${lagen} lagen van ${tl} mm per lat, op de mal verlijmd (sterker: minder bogen of reserve); ` : ''}${tl} mm dik (± r/120, koud te buigen), ${stroken} per ${LAT.replace('x', ' × ')} gerept op de tafelzaag; per lat ${boogInfo.stukken[0]} stuk(ken), naden midden op een klosje`);
    const sneeuwTekst = r.winter === 'staan' ? `sneeuw sk ${nl(r.sk, 1)} kN/m² blijft liggen (${r.zadel ? 'spitse boog als zadeldak met de helling ter plekke: μ 0,8 tot 30°, 0 vanaf 60°, scheef de ene helft de helft – aanname, de norm noemt de spitse boog niet' : `gewelfd dak: μ1 0,8 gelijkmatig, μ3 ${nl(r.mu3, 1)} asymmetrisch`})`
      : r.winter === 'vegen' ? `sneeuw ≤ ${nl(SVEGEN, 1)} kN/m² op het dak (vegen; volle sneeuwlast zou sk ${nl(r.sk, 1)} zijn)` : '';
    b.infoRegel('Belasting', `${NB.naam}: ${sneeuwTekst}; wind qp ${nl(r.qp)} kN/m²${NB.kfi < 1 ? `; veiligheidsfactoren × ${nl(NB.kfi, 1)} (KFI)` : ''}`);
    if (p.norm === 'b15') b.melding('info', `Rekenbasis EN 13031-1 klasse B15: de norm voor kassen, met 15 jaar ontwerplevensduur. Sneeuw en wind zijn de waarden die gemiddeld eens in de 15 i.p.v. 50 jaar voorkomen (sneeuw × ${nl(NB.s)}, wind × ${nl(NB.w)}), de veiligheidsfactoren × ${nl(NB.kfi, 1)}. Sneeuwvariatie en KFI zijn de Duitse waarden (DIN-NA); de norm is bedoeld voor beroepskassen – een hobbykas valt er formeel buiten.`, 'norm');
    if (p.norm === 'b5') b.melding('let op', `Rekenbasis EN 13031-1 klasse B5: alleen voor tijdelijke tunnels met een levensduur van hooguit ± 5 jaar (sneeuw × ${nl(NB.s)}, wind × ${nl(NB.w)}, veiligheidsfactoren × ${nl(NB.kfi, 1)}). Een zware winter of storm die eens in de 15–50 jaar voorkomt, kan de kas niet aan; vervang of versterk hem na 5 jaar.`, 'norm');
    if (r.winter === 'vegen') b.melding('let op', `Sneeuw vegen: de ladderboog is gerekend op hooguit ± 10 cm natte of 20 cm verse sneeuw (${nl(SVEGEN, 1)} kN/m²), niet op de volle sneeuwlast (sk ${nl(r.sk, 1)} kN/m²). Veeg de tunnel na elke sneeuwbui schoon (zachte bezem${p.bekleding === 'folie' ? ', van binnen tegen de folie kloppen), of haal de folie er vóór de eerste sneeuw af en span hem in het voorjaar opnieuw.' : ').'}`, 'winter');
    // sterkte: hoeveel de boog kan dragen in % van wat de norm vraagt (rekenwaarden, Eurocode 5; ± lineair met de last)
    const pct = (a, c) => (a > 3 * c ? 'ruim (> 300 %)' : `${Math.round((a / c) * 100)} %`);
    b.infoRegel('Sterkte boog', `${pct(r.fmd, r.sigma)} van de vereiste sterkte (100 % = precies volgens de norm; maatgevend: ${r.naam}, ${nl(r.sigma, 1)} / ${nl(r.fmd, 1)} N/mm²), doorbuiging ${Math.round(r.doorbuiging)} mm (max. ${Math.round(r.max)})${trekInfo ? `, dwarslatverbinding ${pct(trekInfo.cap, trekInfo.T)}` : ''}${nokInfo ? `, nokbouten ${pct(nokInfo.cap, nokInfo.F)}` : ''}; spatkracht ± ${kN(Math.abs(r.Hk) / 1000)} kN per boogvoet (karakteristiek)`);
    if (trekInfo) b.infoRegel('Dwarslat', `${trekInfo.TREK.replace('x', ' × ')} op zijn kant in elke tussenboog, ${Math.round(trekInfo.zt)} mm boven de grond (${nl(trekInfo.lengte / 1000, 2)} m): trekkracht ± ${kN(trekInfo.T / 1000)} kN (rekenwaarde)${trekInfo.dubbel ? ', dubbel (aan beide kanten van de boog)' : ''}, ${trekInfo.verb}`);
    if (steunInfo) b.infoRegel('Steunrij', `2 rijen palen 95 × 95 op ± 1/3 van de breedte, per rij 2 ${steunInfo.inGevel ? 'in' : 'tegen'} de kopgevels${steunInfo.n > 2 ? ` en ${steunInfo.n - 2} ertussen` : ''} (ligger overspant ≤ ${nl(steunInfo.Lmax / 1000, 1)} m), dubbele ligger 2 × ${steunInfo.LIG.replace('x', ' × ')} op ${Math.round(steunInfo.zTop)} mm, zadelklos onder elke tussenboog; ± ${kN(steunInfo.Pd / 1000)} kN per boog, ± ${kN(steunInfo.rPaal / 1000)} kN per paal (rekenwaarde), ${steunInfo.nBout} slotbouten M12 per paal`);
    b.infoRegel('Gordingen', `${rijen.length} rijen 45 × 70 aan de binnenkant van de bogen${nokInfo ? ', een staande nokgording onder de nok' : ''}`);
    if (nokInfo) b.infoRegel('Nok', `nokklampen ${nokInfo.KLAMP.replace('x', ' × ')} aan beide kanten van elke tussenboog, 2 slotbouten M${nokInfo.dB} per boogdeel: nokkracht ± ${kN(nokInfo.F / 1000)} kN (rekenwaarde, max. ± ${kN(nokInfo.cap / 1000)})`);
    const luikM2 = luik ? (2 * (deurBlad - 4 - 90) * (luikH - 90)) / 1e6 : 0, rolM2 = rol ? (2 * L * hRol) / 1e6 : 0, ventM2 = deurM2 + luikM2 + rolM2;
    b.infoRegel('Ventilatie', `${[`twee deuren ${nl(deurM2, 1)} m²`, luik ? `twee luiken ${nl(luikM2, 2)} m²` : '', rol ? `oprolbare zijwanden ${nl(rolM2, 1)} m² (tot ${Math.round(hRol + ZC)} mm hoog)` : ''].filter(Boolean).join(', ')}: samen ${Math.round((ventM2 / vloer) * 100)} % van de vloer`);
    if (motor) b.infoRegel('Oprolmotoren', `twee motoren 24 V, 60 Nm (één per zijwand, zijwand ${nl(L / 1000, 1)} m: ruim binnen de ± 30 m van de motor), klimarm aan een paaltje buiten de achtergevel; besturingskast met thermostaat aan de deurpost, 230 V-aansluiting door een elektricien`);
    b.infoRegel('Verankering', `${band ? `betonband rondom (${bW} × ${BH} langs de zijkanten, ${bWk} × ${BH} onder de kopgevels, ${nl(bandM3, 2)} m³)` : `${nPoer} poeren (${poerTekst} en onder de deurposten)`}, ${nAnker} ankers; opwaaien ± ${kN(Up / nAnker)} kN per anker, eigen gewicht ± ${kN(G)} kN`);
    b.infoRegel('Mal', got ? `één mal voor een halve boog: straal ${Math.round(V.rIn)} mm (binnenkant), middelpunt ${Math.round(V.e)} mm voorbij het midden, tot het nokvlak; klossen om de 300 mm` : `straal ${Math.round(V.rIn)} mm (binnenkant boog): klossen om de 300 mm op een vlakke vloer of OSB; binnenlat ertegen, klosjes, buitenlat erover`);
    if (ventM2 / vloer < 0.15) b.melding('info', `Ventilatie: de openingen zijn samen ${Math.round((ventM2 / vloer) * 100)} % van het vloeroppervlak (gangbaar 15–25 %). ${p.bekleding === 'folie' && !rol ? 'Oprolbare zijwanden helpen het meest.' : 'Zet in de zomer de deuren open; een ventilator of schaduwdoek helpt tegen hitte.'}`);
    b.melding('info', `Doorrekening vereenvoudigd (${p.norm === 'b15' || p.norm === 'b5' ? 'EN 13031-1 met Eurocode 5' : 'Eurocode'}-achtig, indicatief): ${got ? 'driescharnierboog (scharnier in de nok)' : 'tweescharnierboog'} met gelijkmatige en asymmetrische sneeuw (gewelfd dak) en wind; de ladderboog op buiging (afstand tussen de latten) en dwarskracht (vrije lat tussen de klosjes). Laat bij twijfel een constructeur meekijken.`);
    if (band) b.melding('info', `Fundering: doorlopende betonband rondom, ${bW} × ${BH} onder de syll en de boogvoeten, ${bWk} × ${BH} onder de kopgevels (drempel bij de deuren); waterpas en haaks (diagonalen gelijk). Elke boogvoet en het eind van de syll met een hoekanker en een betonschroef op de band. Vorstgevoelige grond (klei, silt): leg 50 mm XPS-markisolering, ± 600 breed, langs de buitenkant, of kies poeren tot onder de vorstgrens.`);
    else b.melding('info', `Fundering: betonpoeren onder de syll (${poerTekst}) en onder de deurposten, of een doorlopende betonband; waterpas en haaks (diagonalen gelijk). De syll en de boogvoet erboven zijn op elke poer verankerd (hoekanker + betonschroef); de andere boogvoeten zitten met twee slotbouten aan de syll, die de spatkracht en het opwaaien naar de poeren brengt. De syll eindigt gelijk met de eindboog: daar geen bout, de eindboog en het eind van de syll hebben elk een eigen hoekanker op de poer.`);
    if (p.materiaal === 'gran') b.melding('info', 'Onbehandeld vuren: in de warme, vochtige kas rot het zonder behandeling in een paar jaar. Verf of olie alles vóór de montage (ook de kopse kanten), en neem de syll en de voetregels liever geïmpregneerd: die liggen op de grond.', 'hout');
    if (p.bekleding === 'folie') b.melding('info', 'Kasfolie: span de folie op een warme, windstille dag (krimpt in de kou), eerst langs de syll aan één kant, dan over de tunnel en in het profiel aan de andere kant, daarna de eindbogen. Anti-hotspottape op de bogen; folie gaat ± 4–5 jaar mee.');
    else b.melding('info', 'Kanaalplaat 10 mm: koud gebogen (min. straal ± 1750 mm), UV-zijde naar buiten, kanalen langs de boog; bovenkant dichtplakken met anti-stoftape, onderkant met geperforeerde tape.');

    b.stap(got
      ? `Maak de mal voor een halve boog: teken op een vlakke vloer (of OSB-platen) een cirkelboog met straal ${Math.round(V.rIn)} mm (binnenkant) vanuit een middelpunt ${Math.round(V.e)} mm voorbij het midden van de kas, tot het nokvlak (loodrecht boven het midden), plus de rechte voet (${ZC} mm); schroef om de 300 mm een klos op de lijn.`
      : `Maak de mal: teken op een vlakke vloer (of OSB-platen) een halve cirkel met straal ${Math.round(V.rIn)} mm plus de rechte voeten (${ZC} mm), schroef om de 300 mm een klos op de lijn (aan de binnenkant).`);
    b.stap(`Rip de latten: ${stroken} stroken ${tl} mm uit elke ${LAT.replace('x', ' × ')} (tafelzaag, blad 45 hoog) en zaag de klosjes ${klosHout} op lengte volgens het klosjesschema (${schema}); onder een naad een lang klosje (150). Lat op lengte volgens de zaaglijst.`);
    b.stap(`Maak elke ${got ? 'booghelft' : 'boog'} op de mal: buig de binnenlat tegen de klossen (stuik midden op een klosje)${lagen > 1 ? ', smeer lijm (D4 of PU) en buig de tweede laag erop met de naden verspringend; klem om de ± 20 cm en laat uitharden' : ''}, schroef de klosjes erop volgens het schema (2 schroeven; de lange bij de voeten${steun ? ' en de steunrij' : ''}${trekInfo ? ' en de dwarslat' : ''}${got ? ' en tegen het nokvlak' : ''}), buig de buitenlat erover${lagen > 1 ? ' (ook twee lagen verlijmd)' : ''} en schroef hem van buiten in elk klosje.${got ? ' Zaag de nok loodrecht af in het nokvlak.' : ''} Na een paar dagen op de mal houdt de boog zijn vorm.${trekInfo ? ` ${trekInfo.dubbel ? `Zet bij de tussenbogen de dubbele dwarslat (${trekInfo.TREK.replace('x', ' × ')}) nog op de mal aan beide kanten tegen de boog, ${trekInfo.verb}, op ${Math.round(trekInfo.zt)} mm hoogte:` : `Schroef bij de tussenbogen de dwarslat (${trekInfo.TREK.replace('x', ' × ')}) nog op de mal tegen de zijkant, ${trekInfo.verb}, op ${Math.round(trekInfo.zt)} mm hoogte:`} dan houdt de boog ook bij het rechtzetten zijn vorm.` : ''}`);
    if (nokInfo) b.stap(`Zet de twee helften plat op de vloer met de nok tegen elkaar en bout de nokklampen (${nokInfo.KLAMP.replace('x', ' × ')}, boogvorm uitgezaagd) aan beide kanten over de nok: 2 slotbouten M${nokInfo.dB} per helft door het nokklosje. Bij de eindbogen alleen een klamp aan de binnenkant, geschroefd.`);
    b.stap(band
      ? `Graaf een sleuf rondom (${bW} breed langs de zijkanten, ${bWk} onder de kopgevels, ± 400 diep), verdicht 100 mm steenslag erin, zet een bekisting voor het deel boven de grond en leg 4 staven Ø10 (2 onder, 2 boven, op afstandhouders; overlap 500, in de hoeken omgebogen). Stort de band, rei hem waterpas af en laat hem een week uitharden (nat houden). Leg de syll aan beide zijden waterpas en haaks op de band; naden met een lasplaat aan de binnenkant.`
      : `Stort de poeren (${poerTekst} en onder de deurposten) en leg de syll aan beide zijden waterpas en haaks; naden met een lasplaat aan de binnenkant.`);
    b.stap('Zet de bogen overeind tegen de binnenkant van de syll (2 slotbouten M10 per voet; de eindbogen gelijk met het eind van de syll, zonder bout), stel ze loodrecht en zet ze tijdelijk vast met latten. Veranker de boogvoeten en de einden van de syll met de hoekankers (betonschroef 10 × 80 in de poer).');
    if (steunInfo) b.stap(`Steunrijen: stort ${2 * steunInfo.n} poeren onder de palen (paalvoet met ankerstaaf), zet de palen 95 × 95 erop (de eerste en de laatste ${steunInfo.inGevel ? 'in de kopgevel, in plaats van een gevelstijl' : 'tegen de binnenkant van de kopgevel'}) en bout aan beide kanten de ligger (2 × ${steunInfo.LIG.replace('x', ' × ')}, bovenkant op ${Math.round(steunInfo.zTop)} mm) om de paal (${steunInfo.nBout} slotbouten M12); naden op ± 1/4 van een veld, verspringend, met een lasplaat. Zet de korbelen erin, schroef op de ligger onder elke tussenboog een zadelklos (van boven) en, als de boog erop staat, twee schuine schroeven door de binnenlat in het klosje.`);
    b.stap(`Schroef de gordingen plat tegen de binnenkant van de bogen (2 schroeven per boog)${nokInfo ? ' en de nokgording staand onder de nok (van onderaf in het nokklosje)' : ''} en span de windverbandstrips kruislings in de eindvakken.${rol ? ` Zet aan beide zijden per vak een klemregel 45 × 70 tussen de bogen, buitenkant gelijk met de buitenkant van de boog, onderkant op ${Math.round(hRol + ZC)} mm (per eind 2 schroeven schuin van binnenuit in de boog).` : ''}`);
    b.stap('Maak de kopgevels: voetregel tussen de boogvoeten, dubbele deurposten, bovendorpel en gevelstijlen tot onder de boog of gording (bovenkant schuin, twee schuine schroeven).');
    b.stap(p.bekleding === 'folie'
      ? (rol
        ? 'Plak anti-hotspottape op de bogen. Schroef de klemprofielen op de klemregels. Span de dakfolie van klemregel tot klemregel, klem hem met de zigzagveer en sla hem om de eindbogen. Span de gevelfolie strak, vouw hem om de buitenkant van de eindboog en klem hem met de gebogen klemlat (over de dakfolie heen), dan de rechte klemlatten langs voetregel, deurposten en bovendorpel of kopregel; schroef om de ± 300 mm, van het midden naar buiten, en snijd de rest af. Klem de rolfolie met een tweede veer in hetzelfde profiel op de klemregel, tape de onderrand om de rolbuis, ' + (motor ? 'schuif de motoren op het eind van de rolbuizen' : 'zet de slinger erop') + ' en span het koord zigzag tussen de oogschroeven.'
        : 'Plak anti-hotspottape op de bogen. Schroef de klemprofielen op de syll. Span de dakfolie, klem hem met de zigzagveer en sla hem om de eindbogen. Span de gevelfolie strak, vouw hem om de buitenkant van de eindboog en klem hem met de gebogen klemlat (over de dakfolie heen), dan de rechte klemlatten langs voetregel, deurposten en bovendorpel of kopregel; schroef om de ± 300 mm, van het midden naar buiten, en snijd de rest af.')
      : `Buig de kanaalplaten over de bogen (kanalen langs de boog, platen van ${plaat.b} breed over ${plaat.k === 1 ? 'één vak' : `${plaat.k} vakken`}, naden met een H-profiel midden op een boog), U-profiel aan de randen. Schroef om de ± 300 mm met EPDM-ring, gaten 2 mm groter.`);
    if (motor) b.stap(`Oprolmotoren: stort naast de achtergevel twee poeren voor de motorpaaltjes (${MOT.af} mm binnen de zijkant, ${MOT.x - L} mm buiten de gevel), zet de paaltjes 95 × 95 in de paalvoet en bout de klimarm aan de binnenkant van het paaltje. Schuif de motor op het eind van de rolbuis (die ${MOT.uit} mm buiten de gevel uitsteekt). Hang de besturingskast binnen aan de deurpost, leg de kabels langs de voetregel en laat een elektricien de 230 V aansluiten (buitencontactdoos met aardlekschakelaar 30 mA). Stel de eindschakelaars in (dicht: rolbuis op de syll, open: net onder de klemregel) en de thermostaat (open vanaf ± 25 °C, dicht onder ± 18 °C; bij storm met de hand dicht).`);
    b.stap(`Maak de twee deuren (raamwerk 45 × 70 met Z-schoren, ${bek.omschrijving}) en hang ze met paumelles aan de deurposten; greep en overvalsluiting erop.${luik ? ' Maak de luiken (kader 45 × 45, verlijmd) en hang ze met twee raamscharnieren aan de kopregel; uitzetter binnen.' : ''}${p.bekleding === 'folie' ? ` Folie binnen op het kader, strak, onder klemlatten ${tl} × 45 midden op stijlen en regels.` : ''}`);
  },
};

/**
 * Gotische tunnelkas: dezelfde kas met spitse bogen (twee boogdelen die elkaar in de nok raken, nokklampen en een staande
 * nokgording). Sneeuw glijdt van de steile flanken; gerekend als zadeldak met de helling ter plekke.
 */
export const gotischeTunnelkas = {
  ...tunnelkas,
  id: 'tunnelkas-gotisch', naam: 'Gotische tunnelkas met spitse houten bogen', sv: 'Gotiskt tunnelväxthus med spetsiga träbågar',
  beschrijving: 'Tunnelkas met spitse (gotische) bogen: twee ladderbogen per spant die elkaar in de nok raken, met nokklampen en een nokgording. Hoger in het midden en de sneeuw glijdt er eerder af – de vorm voor sneeuwrijke streken. Kopgevels met een deur aan beide kanten; kasfolie in klemprofielen of buigbaar polycarbonaat.',
  // standaard: sneeuw blijft liggen (daar is de vorm voor), met een dubbele dwarslat: 9 i.p.v. 13 bogen en minder poeren
  parameters: tunnelkas.parameters.map((q) => ({
    breedte: { ...q, hint: 'spitse boog: de nok is ± 0,6 × de breedte hoog' },
    trekband: { ...q, standaard: 'ja' },
    winter: { ...q, standaard: 'staan', hint: 'de sneeuw glijdt van de steile flanken: gerekend als zadeldak met de helling ter plekke' },
  })[q.id] ?? q),
  bouw: (p, b) => tunnelkas.bouw({ ...p, vorm: 'gotisch' }, b),
};

/** De ontwerpen in dit bestand (voor het register in index.js). */
export const ontwerpen = [tunnelkas, gotischeTunnelkas];
