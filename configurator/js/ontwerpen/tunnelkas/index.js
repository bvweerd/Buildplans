// Tunnelkas (boogkas) met houten ladderbogen: ronde of gotische bogen uit een buitenlat en een binnenlat, koud over een
// mal gebogen, met klosjes ertussen (lat, klosjes, lat), op een syll 45 × 145 aan beide langszijden; gordingen 45 × 70
// aan de binnenkant van de bogen, windverbandstrips in de eindvakken; kopgevels met een stijlwerk en een deur in beide
// gevels. Bekleding: kasfolie in klemprofielen (standaard) of buigbaar polycarbonaat 10 mm met H-profielen op de bogen.
// Assen: x = lengte (0 … L), y = breedte (0 … B), z = hoogte; de bogen staan in vlakken x = const.
//
// Concept: docs/tunnelkas-concept.md. De constructie (belasting, draagsysteem, boog en klosjesschema) staat in
// constructie.js; hier de parameters en de keuze van de boog, daarna de bouwdelen in de volgorde van maken:
// fundering.js (syll, poeren) → bogen.js (bogen, gordingen, nok) → steun.js (dwarslat of steunrijen) → bekleding.js
// (zijwand) → gevels.js (kopgevels) → bekleding.js (dak, oprolmotor, windverband) → info.js (verankering, maten, info,
// stappen). Elk bouwdeel krijgt de gedeelde maten in `k` en geeft terug wat de volgende nodig hebben.
import { afwerkingParameter, bevMatParameter, houtsoortParameter, sneeuwParameter, windParameter, normParameter } from '../../bouwstenen/parameters.js';
import { BEKLEDING, BX, HOH, MAT, PC_B, kiesBoog, plaatLengte } from './constructie.js';
import { syll, fundering } from './fundering.js';
import { bogen, gordingen, nok, gordingVlakken } from './bogen.js';
import { dwarslat, steunrijen } from './steun.js';
import { gevelMaten, kopgevels } from './gevels.js';
import { zijwand, dakbekleding, oprolmotor, windverband } from './bekleding.js';
import { sterkte, info } from './info.js';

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
    normParameter(['b15', 'b5'], 'EN 13031-1 is de norm voor (productie)kassen: kortere ontwerplevensduur, dus minder sneeuw en wind en lichtere bogen'),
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
    const got = V.gotisch;
    const yL = ym - (R - h), yR = ym + (R - h);           // binnenkant van de boogvoeten
    const nB = Math.max(2, Math.ceil((L - BX) / hohMax - 1e-9)), hoh = (L - BX) / nB;
    const xs = Array.from({ length: nB + 1 }, (_, i) => i * hoh), cs = xs.map((x) => x + BX / 2);
    const klosHout = hk === t ? `stukjes lat ${t} × 45` : `45 × ${hk}`;   // (alleen bij één laag een stukje lat)
    const klosL = toets.klosL;


    // bouwdelen in de volgorde van maken; elk krijgt de gedeelde maten in k en geeft terug wat de volgende nodig hebben
    const k = { B, L, R, V, bek, cs, got, h, hk, hoh, klosHout, klosL, lagen, latTekst, nB, plaat, rijen, rol, sR, steun, stroken, t, tl, toets, trek, xs, yL, yR, ym };
    Object.assign(k, syll(b, p, k));
    Object.assign(k, fundering(b, p, k));
    Object.assign(k, bogen(b, p, k));
    Object.assign(k, gordingen(b, p, k));
    Object.assign(k, nok(b, p, k));
    Object.assign(k, dwarslat(b, p, k));
    Object.assign(k, steunrijen(b, p, k));
    Object.assign(k, gordingVlakken(b, p, k));
    Object.assign(k, zijwand(b, p, k));
    Object.assign(k, gevelMaten(b, p, k));
    kopgevels(b, p, k);
    Object.assign(k, dakbekleding(b, p, k));
    Object.assign(k, oprolmotor(b, p, k));
    Object.assign(k, windverband(b, p, k));
    Object.assign(k, sterkte(b, p, k));
    Object.assign(k, info(b, p, k));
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
