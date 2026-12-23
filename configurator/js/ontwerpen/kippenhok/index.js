// Kippenhok in de vorm van een hooiberg: vier palen 95 × 95 op betonpoeren met paalvoet, een verhoogd nachthok
// tussen de palen en een piramidedak (vier graten, een kepers in het midden van elk dakvlak, råspont, shingles).
// Onder het nachthok een ren van volièregaas met een gaasdeur en een ingegraven gaasrand tegen vos en marter.
// Bronnen: mini-hooiberg van Landleven / Van Viegen (hoekstaanders, piramidedak), Kippenvilla (nest 30 × 30, 1 nest
// per 3–4 hennen, zitstok 20–25 cm per hen, ventilatie hoog met gaas), Jordbruksverket (zitstokken 30 cm uit elkaar,
// ≤ 6 hennen per m²; hobby: 3–4 per m²).
// Assen: x = breedte, y = diepte (voorkant −, achterkant +), z omhoog; z = 0 is de bovenkant van de poeren.
//
// Opbouw: onderbouw.js (palen, vloer met luik, loopplank, ren) → wanden.js (wanden, deur, legnesten, zitstokken) →
// dak.js (muurplaten, graten, kepers, beschot, shingles, ventilatiegaas). Gedeelde maten in `c` (maten hieronder).
import { afwerkingParameter, bevMatParameter, sneeuwParameter } from '../../bouwstenen/parameters.js';
import { sjabloon } from '../../taal.js';
import { palen, vloer, luikEnLoopplank, ren } from './onderbouw.js';
import { wanden, achterdeur, legnesten, zitstokken } from './wanden.js';
import { dak } from './dak.js';

export const kippenhok = {
  id: 'kippenhok', naam: 'Kippenhok hooiberg', sv: 'Hönshus som höstack (hooiberg)', categorie: 'Tuin & terras', buiten: true,
  beschrijving: 'Kippenhok in de vorm van een Hollandse hooiberg: vier palen met een piramidedak, een verhoogd nachthok met legnesten, zitstokken en een deur om schoon te maken, een luik in de vloer met een loopplank, en een ren van volièregaas eronder.',
  parameters: [
    { id: 'zijde', label: 'Breedte = diepte (buitenkant palen)', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 1400, max: 2000, stap: 10, standaard: 1800 },
    { id: 'vloerHoogte', label: 'Hoogte vloer nachthok', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 600, max: 900, stap: 10, standaard: 700, hint: 'de ren eronder is zo hoog als de onderkant van de vloerbalken' },
    { id: 'wandHoogte', label: 'Hoogte wanden nachthok', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 800, max: 1100, stap: 10, standaard: 900, hint: 'daarboven nog de ruimte onder het dak' },
    { id: 'dakhelling', label: 'Dakhelling', groep: 'Dak', type: 'getal', eenheid: '°', min: 35, max: 50, stap: 1, standaard: 45, hint: 'hooiberg: steil, ± 45°' },
    { id: 'overstek', label: 'Dakoverstek', groep: 'Dak', type: 'getal', eenheid: 'mm', min: 150, max: 300, stap: 10, standaard: 200 },
    { id: 'kippen', label: 'Aantal kippen', groep: 'Inrichting', type: 'getal', min: 2, max: 12, stap: 1, standaard: 5 },
    { id: 'legnesten', label: 'Legnesten', groep: 'Inrichting', type: 'getal', min: 1, max: 3, stap: 1, standaard: 2, hint: '1 nest per 3–4 hennen' },
    { id: 'ren', label: 'Ren van gaas onder het hok', groep: 'Inrichting', type: 'vink', standaard: true },
    bevMatParameter('varmforzinkad'),
    sneeuwParameter('3.0'),
    afwerkingParameter('geen'),
  ],
  groepen: () => ['tryckimpregnerat', 'trall', 'panel'],

  bouw(p, b) {
    const c = maten(p, b);
    palen(c);
    vloer(c);
    luikEnLoopplank(c);
    wanden(c);
    achterdeur(c);
    legnesten(c);
    zitstokken(c);
    dak(c);
    if (p.ren) ren(c);
    info(c);
  },
};

/** Maten en afgeleide waarden, gedeeld door alle bouwdelen. */
function maten(p, b) {
  const Z = p.zijde, h = Z / 2, P = 95, tw = 28;
  const zv = p.vloerHoogte, zb = zv - 28, He = zv + p.wandHoogte;
  const a = (p.dakhelling * Math.PI) / 180;
  // binnenkant nachthok: tussen de wandplanken (aan de binnenkant van de palen)
  const xi = h - P - tw;
  return { p, b, Z, h, P, tw, zv, zb, He, a, ov: p.overstek, xi, vent: 100, buiten: true };
}
/** @typedef {ReturnType<typeof maten> & Record<string, any>} Hok */

/** Info, capaciteit en stappen. @param {Hok} c */
function info(c) {
  const { p, b, Z, h, P, zv, zb, He, xi } = c;
  const opp = (2 * xi) ** 2 / 1e6, max = Math.floor(opp * 4), renOpp = ((Z - 2 * P) ** 2) / 1e6;
  const stok = (2 * c.zitstokL) / 1000, perStok = Math.floor((stok * 1000) / 220);
  b.infoRegel('Buitenmaat (B × D × H)', `${Z + 2 * c.ov} × ${Z + 2 * c.ov} × ${Math.round(c.zTop)} mm`);
  b.infoRegel('Nachthok', sjabloon('{opp} m² vloer, {h} mm wand + dakruimte', { opp: opp.toFixed(2).replace('.', ','), h: p.wandHoogte }));
  b.infoRegel('Capaciteit', sjabloon('{max} kippen (4 per m²), zitstok {stok} m ({n} kippen), {nest} legnesten', { max, stok: stok.toFixed(1).replace('.', ','), n: perStok, nest: c.nNest }));
  if (p.ren) b.infoRegel('Ren', sjabloon('{opp} m² onder het hok, {h} mm hoog', { opp: renOpp.toFixed(1).replace('.', ','), h: Math.round(zb - 145) }));
  if (p.kippen > max) b.melding('let op', sjabloon('{n} kippen is te veel voor {opp} m² nachthok (± 4 per m²): kies een groter hok of minder kippen.', { n: p.kippen, opp: opp.toFixed(2).replace('.', ',') }));
  if (p.kippen > perStok) b.melding('let op', sjabloon('Te weinig zitstok voor {n} kippen: reken 20–25 cm per kip.', { n: p.kippen }));
  if (p.kippen > 4 * c.nNest) b.melding('let op', sjabloon('Te weinig legnesten voor {n} kippen: reken 1 nest per 3–4 hennen.', { n: p.kippen }));
  b.melding('info', 'Een ren van een paar m² onder het hok is klein: laat de kippen overdag scharrelen of zet een grotere ren ernaast (5–10 m² per kip). In Zweden registreer je elke kippenhouderij bij Jordbruksverket, ook een paar hobbykippen; een hok tot 15 m² is meestal vergunningvrij – vraag het de gemeente.');
  b.maat('voor', [-h, 0, 0], [h, 0, 0], 'h', 'onder', 0);
  b.maat('voor', [-h - c.ov, 0, c.zEave], [h + c.ov, 0, c.zEave], 'h', 'boven', 0);
  b.maat('voor', [-h, 0, 0], [-h, 0, zv], 'v', 'links', 0);
  b.maat('voor', [-h, 0, 0], [-h, 0, He], 'v', 'links', 1);
  b.maat('voor', [h, 0, 0], [h, 0, c.zTop], 'v', 'rechts', 0);
  b.maat('zij', [0, -h, 0], [0, h, 0], 'h', 'onder', 0);
  b.stap('Graaf vier poeren vorstvrij uit (Torsby ± 1 m), zet de gietkokers waterpas en op maat (diagonalen gelijk), stort ze vol en zet de paalvoeten erin.');
  b.stap('Zet de palen in de paalvoeten, bout de vloerbalken voor en achter tegen de binnenkant van de palen en schroef de vloerbalken ertussen; let op de raveling voor het luik.');
  b.stap('Schroef de vloerplanken erop (2 mm spleet), het luik met zijn klampen in de opening en de scharnieren op de vloer. Hang de loopplank aan de draaglat onder het luik.');
  b.stap('Schroef de wandplanken van binnenuit op de palen en de hoekklossen; boven in de voor- en achterwand een strook gaas als ventilatie. Zet de deurstijlen en hang de deur.');
  b.stap('Zet de muurplaten op de palen (lange schroeven van boven), dan de nokpaal en de graten tegen de nokpaal, de kepers in het midden van elk dakvlak, het råspont en de shingles met druiplijst. Niet het gaas onder de dakrand.');
  b.stap('Waterdicht bij de nok en de graten: leg de onderlaag over de graten heen (150 mm overlap) en zet hem 100 mm omhoog tegen de nokpaal. Leg de shingles tot tegen de nokpaal en dek de graten af met nokstroken (shingles in drieën geknipt, over de graat gevouwen), van onder naar boven met 125 mm overlap, nagels alleen onder de volgende strook. Leg dan per dakvlak de zinken kraag over de shingles en de bovenste nokstroken, met een opstand van 125 mm tegen de nokpaal (alleen bovenaan vastnagelen). Zet als laatste de kap op de nokpaal: hij dekt het kopshout af en valt met een schort van 60 mm over de opstand; nagel de schort boven de opstand in de nokpaal.');
  b.stap('Bouw de legnesten en de dragers van de zitstokken in; leg strooisel (houtkrullen, stro) op de vloer en in de nesten.');
  if (p.ren) b.stap('Ren: schroef de grondregels tegen de palen, niet het volièregaas op palen, grondregels en vloerbalken, hang de gaasdeur en leg rondom een strook gaas van 40 cm plat op de grond (of graaf hem in) tegen graven.');
}

/** De ontwerpen in deze map (voor het register in index.js). */
export const ontwerpen = [kippenhok];
