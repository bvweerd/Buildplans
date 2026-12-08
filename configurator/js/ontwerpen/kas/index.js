// Kas (tuinkas) met zadeldak, naar Kas_Final.step: houten frame 45 × 145 (voet- en bovenregels,
// stijlen en dakspanten om de 1070 of 535 mm (kanaalplaat 1050 breed, naad op een spant), nokbalk, hanenbalken,
// dwarsverbindingen om het andere (of elk) spant, poeren of een betonband met hoekankers,
// windschoren in de langswanden), bekleed met polycarbonaat kanaalplaat 16 mm. Deur in één of beide
// kopgevels (raamwerk 45 × 70 met Z-schoor, T-scharnieren) en uitzetramen in het dak: een raam tussen
// twee spanten op raveelregels, opgehangen aan een vaste kopregel, met automatische opener of stormhaak.
// Assen: x = lengte (0 … L), y = breedte (0 … B), z = hoogte; nok in het midden langs x.
//
// Opbouw per bouwdeel: indeling.js (belasting, spanten) → wanden.js (langswanden, kopgevels, deur) → dak.js
// (uitzetramen kiezen, spanten, ramen, beplating, dakvoetregels, klemlatten) → afwerking.js (sterkte, windverband,
// maten, info, stappen). Gedeelde tussenwaarden staan in één object `c`.
import { afwerkingParameter, bevMatParameter, houtsoortParameter, normParameter, sneeuwParameter, windParameter } from '../../bouwstenen/parameters.js';
import { indeling } from './indeling.js';
import { PB, NAAD, spantHoh, kasLengte } from './maten.js';
import { langswanden, kopgevels } from './wanden.js';
import { kiesRamen, spanten, uitzetramen, beplating, dakvoetregels, klemlatten } from './dak.js';
import { constructie, windverband, matenEnInfo } from './afwerking.js';

const MAT = {
  douglas: { label: 'Douglas (onbehandeld)', groepen: ['douglas'] },
  tryck: { label: 'Geïmpregneerd vuren (tryckimpregnerat)', groepen: ['tryckimpregnerat', 'panel'] },
};

export const kas = {
  id: 'kas', naam: 'Kas (tuinkas) met uitzetramen', sv: 'Växthus med takluckor', categorie: 'Tuin & terras', buiten: true,
  beschrijving: 'Zadeldakkas met een houten frame 45 × 145 en polycarbonaat kanaalplaat 16 mm: spanten met hanenbalk, nokbalk, dwarsverbindingen en windschoren. Deur in één of beide kopgevels, uitzetramen in het dak met automatische opener of stormhaak.',
  parameters: [
    { id: 'lengte', label: 'Lengte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: kasLengte(2), max: kasLengte(9), stap: PB + NAAD, standaard: kasLengte(9), hint: `in hele kanaalplaten van ${PB} breed (naad op een spant): ${PB + NAAD} mm per plaat` },
    { id: 'breedte', label: 'Breedte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 2000, max: 4400, stap: 10, standaard: 3600 },
    { id: 'wandhoogte', label: 'Wandhoogte (bovenkant bovenregel)', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 1800, max: 2600, stap: 10, standaard: 2500 },
    { id: 'dakhelling', label: 'Dakhelling', groep: 'Afmetingen', type: 'getal', eenheid: '°', min: 25, max: 45, stap: 1, standaard: 40 },
    { id: 'spanten', label: 'Spanten per kanaalplaat', groep: 'Afmetingen', type: 'keuze', standaard: 'auto', opties: [{ waarde: 'auto', label: 'automatisch (zo ruim als plaat en spant toelaten)' }, { waarde: '1', label: `één: om de ${spantHoh(1)} mm (hele plaat per vak)` }, { waarde: '2', label: `twee: om de ${spantHoh(2)} mm (plaat in de lengte gehalveerd)` }], hint: 'kanaalplaat 16 mm draagt ± 1,4 kN/m² over 1025 mm vrij; bij veel sneeuw of een flauw dak twee spanten per plaat' },
    { id: 'fundering', label: 'Fundering', groep: 'Afmetingen', type: 'keuze', standaard: 'poeren', opties: [{ waarde: 'poeren', label: 'betonpoeren onder de stijlen (tot onder de vorstgrens)' }, { waarde: 'band', label: 'doorlopende betonband rondom' }], hint: 'poeren: minder beton en graafwerk; band: de voetregel ligt overal op en de kas is zwaarder verankerd' },
    { id: 'deuren', label: 'Deuren', groep: 'Deur en ramen', type: 'keuze', standaard: 'beide', opties: [{ waarde: 'een', label: 'één kopgevel' }, { waarde: 'beide', label: 'beide kopgevels' }] },
    { id: 'deurBreedte', label: 'Breedte deurblad', groep: 'Deur en ramen', type: 'getal', eenheid: 'mm', min: 600, max: 1000, stap: 10, standaard: 800 },
    { id: 'ramen', label: 'Uitzetramen per dakvlak', groep: 'Deur en ramen', type: 'getal', min: 0, max: 6, stap: 1, standaard: 2, hint: 'vuistregel: ramen samen ± 1/6 van het vloeroppervlak' },
    { id: 'ramenDak', label: 'Ramen in', groep: 'Deur en ramen', type: 'keuze', standaard: 'beide', opties: [{ waarde: 'een', label: 'één dakvlak' }, { waarde: 'beide', label: 'beide dakvlakken (verspringend)' }] },
    { id: 'raamLengte', label: 'Lengte uitzetraam (langs het dak)', groep: 'Deur en ramen', type: 'getal', eenheid: 'mm', min: 500, max: 1200, stap: 10, standaard: 800 },
    { id: 'opener', label: 'Raamuitzetter', groep: 'Deur en ramen', type: 'keuze', standaard: 'automatisch', opties: [{ waarde: 'automatisch', label: 'automatische opener (wascilinder)' }, { waarde: 'stormhaak', label: 'stormhaak (met de hand)' }] },
    normParameter(['a15'], 'EN 13031-1 is de norm voor kassen: kortere ontwerplevensduur (15 jaar), dus minder sneeuw en wind; klasse A omdat kanaalplaat geen grote vervorming verdraagt (doorbuiging blijft getoetst)'),
    sneeuwParameter(),
    windParameter(),
    houtsoortParameter(MAT, 'douglas'),
    bevMatParameter('rvs_a2'),
    afwerkingParameter('geen'),
  ],
  groepen: (p) => MAT[p.materiaal].groepen,
  bouw(p, b) {
    const c = indeling(p, b);
    langswanden(c);
    kopgevels(c);
    kiesRamen(c);
    spanten(c);
    uitzetramen(c);
    beplating(c);
    dakvoetregels(c);
    klemlatten(c);
    constructie(c);
    windverband(c);
    matenEnInfo(c);
  },
};

/** De ontwerpen in dit bestand (voor het register in index.js). */
export const ontwerpen = [kas];
