// Overkapping (carport / terrasoverkapping) van douglas, naar de plattegrond Plattegrond.step:
// staanders 150 × 150 op betonpoeren met paalvoet, ringbalk 70 × 200 óp de staanders, balklaag 50 × …
// óp de ringbalk, korbelen 50 × 150 tegen scheefstand, plat dak met afschot (afschotlatten),
// dakbeschot 18 × 150 (messing en groef), PIR 30, EPDM, aluminium daktrim, boeideel 25 × 250 met
// sierlijst 25 × 82 en vogelschroten. Configureerbaar: met of zonder berging (links/rechts) met
// rabatdeur(en), elke wand (ook van de vleugel) open of dicht, enkel of dubbel beklede wanden (Zweeds rabat
// 25/11 × 195), en een L-vorm (vleugel naar voren).
// Assen: x = lengte (0 … L), y = diepte (voorkant 0, achterkant D; L-vleugel bij y < 0), z = hoogte.
//
// Opbouw per bouwdeel: indeling.js (berging, vleugel, balklaag, palen) → frame.js (fundering, ringbalken, balklaag,
// korbelen) → dak.js (beschot, PIR/EPDM, boeideel, sierlijst, daktrim, vogelschroten) → wanden.js (regelwerk, rabat,
// deuren) → afwerking.js (sterkte, afwerking, maten, info, stappen). Gedeelde tussenwaarden staan in één object `c`.
import { afwerkingParameter, bevMatParameter, SNEEUWZONES, windParameter } from '../../bouwstenen/parameters.js';
import { indeling } from './indeling.js';
import { fundering, ringbalken, balklaag, korbelen } from './frame.js';
import { dakvlakken, dakOmtrek, boeideelEnSierlijst, daktrim, vogelschroten } from './dak.js';
import { wandIndeling, bouwWanden } from './wanden.js';
import { sterkte, paalkracht, afwerking, matenEnInfo } from './afwerking.js';

const GROEPEN = ['douglas'];

export const overkapping = {
  id: 'overkapping', naam: 'Overkapping douglas (carport / berging)', sv: 'Carport / skärmtak av douglas med förråd', categorie: 'Tuin & terras', buiten: true,
  beschrijving: 'Overkapping van douglas op staanders 150 × 150 met ringbalk, balklaag, korbelen en een plat EPDM-dak met afschot, boeideel en sierlijst. Met of zonder berging (Zweeds rabat, rabatdeur), elke wand open of dicht, enkel of dubbel bekleed, en optioneel in L-vorm.',
  parameters: [
    { id: 'lengte', label: 'Lengte (buitenkant staanders)', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 2500, max: 8000, stap: 50, standaard: 5000 },
    { id: 'diepte', label: 'Diepte (buitenkant staanders)', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 2000, max: 4950, stap: 50, standaard: 3500 },
    { id: 'hoogte', label: 'Vrije hoogte (onderkant ringbalk)', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 2100, max: 2700, stap: 10, standaard: 2300, hint: 'auto ± 2100–2300, bus/camper hoger' },
    { id: 'overstek', label: 'Dakoverstek rondom', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 100, max: 200, stap: 5, standaard: 130 },
    { id: 'lvorm', label: 'L-vorm', groep: 'Vorm', type: 'keuze', standaard: 'geen', opties: [{ waarde: 'geen', label: 'nee (rechthoek)' }, { waarde: 'links', label: 'vleugel links naar voren' }, { waarde: 'rechts', label: 'vleugel rechts naar voren' }] },
    { id: 'lBreedte', label: 'Breedte vleugel', groep: 'Vorm', type: 'getal', eenheid: 'mm', min: 2000, max: 5000, stap: 50, standaard: 3000, hint: 'buitenkant staanders, langs de lengte gemeten' },
    { id: 'lLengte', label: 'Vleugel steekt naar voren', groep: 'Vorm', type: 'getal', eenheid: 'mm', min: 1500, max: 5000, stap: 50, standaard: 3000 },
    { id: 'schuur', label: 'Berging (schuur)', groep: 'Berging en wanden', type: 'keuze', standaard: 'links', opties: [{ waarde: 'geen', label: 'geen berging' }, { waarde: 'links', label: 'links' }, { waarde: 'rechts', label: 'rechts' }] },
    { id: 'schuurBreedte', label: 'Breedte berging', groep: 'Berging en wanden', type: 'getal', eenheid: 'mm', min: 1200, max: 4000, stap: 50, standaard: 1500, hint: 'buitenkant staanders' },
    { id: 'deur', label: 'Deur berging', groep: 'Berging en wanden', type: 'keuze', standaard: 'enkel', opties: [{ waarde: 'enkel', label: 'enkele deur' }, { waarde: 'dubbel', label: 'dubbele deur' }] },
    { id: 'deurBreedte', label: 'Breedte per deurblad', groep: 'Berging en wanden', type: 'getal', eenheid: 'mm', min: 600, max: 1000, stap: 10, standaard: 850 },
    ...[['wandVoor', 'Voorkant', 'open', ''], ['wandAchter', 'Achterkant', 'dicht', ''], ['wandLinks', 'Linkerkant', 'open', ''], ['wandRechts', 'Rechterkant', 'open', ''],
      ['wandVleugelVoor', 'Vleugel voorkant', 'open', 'alleen bij L-vorm'], ['wandVleugelLinks', 'Vleugel linkerkant', 'open', 'alleen bij L-vorm'], ['wandVleugelRechts', 'Vleugel rechterkant', 'open', 'alleen bij L-vorm']]
      .map(([id, label, standaard, hint], k) => ({ id, label: `Wand ${label.toLowerCase()}`, groep: 'Wanden', type: 'keuze', standaard, opties: [{ waarde: 'open', label: 'open' }, { waarde: 'dicht', label: 'dicht (rabat)' }], hint: hint || (k < 4 ? 'het deel naast de berging; de berging zelf is altijd dicht' : undefined) })),
    { id: 'bekleding', label: 'Wanden', groep: 'Berging en wanden', type: 'keuze', standaard: 'enkel', opties: [{ waarde: 'enkel', label: 'enkel: rabat buiten, regelwerk zichtbaar' }, { waarde: 'dubbel', label: 'dubbel: rabat buiten én binnen' }] },
    { id: 'balkAfstand', label: 'Balklaag h.o.h. (max.)', groep: 'Dak', type: 'getal', eenheid: 'mm', min: 300, max: 600, stap: 10, standaard: 500 },
    { id: 'afschot', label: 'Afschot dak', groep: 'Dak', type: 'getal', eenheid: 'mm/m', min: 0, max: 25, stap: 1, standaard: 16, hint: 'EPDM: minstens 16 mm/m (1,6 %); 0 = vlak zoals in de STEP' },
    { id: 'isolatie', label: 'PIR 30 op het dakbeschot', groep: 'Dak', type: 'vink', standaard: true, hint: 'tegen condens die op de auto drupt' },
    { id: 'sneeuw', label: 'Sneeuwlast', groep: 'Dak', type: 'keuze', standaard: '0.7', opties: SNEEUWZONES, hint: 'zoek je plaats op de sneeuwkaart van Boverket (BFS 2024:6) of vraag je kommun' },
    windParameter(),
    bevMatParameter('rvs_a2', { rvs: 'RVS A2 (geen zwarte vlekken in douglas)' }),
    afwerkingParameter('geen'),
  ],
  groepen: () => GROEPEN,
  bouw(p, b) {
    const c = indeling(p, b);
    fundering(c);
    ringbalken(c);
    balklaag(c);
    dakvlakken(c);
    dakOmtrek(c);
    boeideelEnSierlijst(c);
    daktrim(c);
    vogelschroten(c);
    wandIndeling(c);
    bouwWanden(c);
    korbelen(c);
    sterkte(c);
    paalkracht(c);
    afwerking(c);
    matenEnInfo(c);
  },
};

/** De ontwerpen in dit bestand (voor het register in index.js). */
export const ontwerpen = [overkapping];
