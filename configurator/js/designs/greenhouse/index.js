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
import { finishParameter, fixMatParameter, speciesParameter, normParameter, snowParameter, windParameter } from '../../blocks/parameters.js';
import { layout } from './layout.js';
import { PB, SEAM, trussSpacing, greenhouseLength } from './sizes.js';
import { longWalls, endWalls } from './walls.js';
import { chooseWindows, trusses, awningWindows, sheathing, eavesRails, clampLaths } from './roof.js';
import { structure, bracing, sizesAndInfo } from './finish.js';

const MAT = {
  douglas: { label: 'Douglas fir (untreated)', groups: ['douglas'] },
  treated: { label: 'Pressure-treated spruce (pressure-treated)', groups: ['pressureTreated', 'panel'] },
};

export const greenhouse = {
  id: 'greenhouse', name: 'Greenhouse with roof vents', sv: 'Växthus med takluckor', category: 'Garden & patio', outside: true,
  description: 'Gable-roof greenhouse with a timber frame 45 × 145 and polycarbonate sheet 16 mm: rafters with collar tie, ridge beam, cross ties and wind braces. Door in one or both end gables, opening windows in the roof with automatic opener or casement stay.',
  parameters: [
    { id: 'length', label: 'Length', group: 'Dimensions', type: 'number', unit: 'mm', min: greenhouseLength(2), max: greenhouseLength(9), step: PB + SEAM, defaultValue: greenhouseLength(9), hint: `in whole polycarbonate sheets of ${PB} wide (joint on a rafter): ${PB + SEAM} mm per sheet` },
    { id: 'width', label: 'Width', group: 'Dimensions', type: 'number', unit: 'mm', min: 2000, max: 4400, step: 10, defaultValue: 3600 },
    { id: 'wallHeight', label: 'Wall height (top of top plate)', group: 'Dimensions', type: 'number', unit: 'mm', min: 1800, max: 2600, step: 10, defaultValue: 2500 },
    { id: 'roofPitch', label: 'Roof pitch', group: 'Dimensions', type: 'number', unit: '°', min: 25, max: 45, step: 1, defaultValue: 40 },
    { id: 'trusses', label: 'Rafters per polycarbonate sheet', group: 'Dimensions', type: 'choice', defaultValue: 'auto', options: [{ value: 'auto', label: 'automatic (as wide as sheet and rafter allow)' }, { value: '1', label: `one: every ${trussSpacing(1)} mm (whole sheet per bay)` }, { value: '2', label: `two: every ${trussSpacing(2)} mm (sheet halved lengthwise)` }], hint: 'polycarbonate sheet 16 mm carries ± 1.4 kN/m² over a 1025 mm span; with a lot of snow or a shallow roof two rafters per sheet' },
    { id: 'foundation', label: 'Foundation', group: 'Dimensions', type: 'choice', defaultValue: 'footings', options: [{ value: 'footings', label: 'concrete footings under the studs (to below frost depth)' }, { value: 'band', label: 'continuous concrete strip footing all round' }], hint: 'footings: less concrete and digging; strip footing: the sole plate rests everywhere and the greenhouse is anchored more heavily' },
    { id: 'doors', label: 'Doors', group: 'Door and windows', type: 'choice', defaultValue: 'both', options: [{ value: 'one', label: 'one end gable' }, { value: 'both', label: 'both end gables' }] },
    { id: 'doorWidth', label: 'Door leaf width', group: 'Door and windows', type: 'number', unit: 'mm', min: 600, max: 1000, step: 10, defaultValue: 800 },
    { id: 'windows', label: 'Opening windows per roof slope', group: 'Door and windows', type: 'number', min: 0, max: 6, step: 1, defaultValue: 2, hint: 'rule of thumb: windows together ± 1/6 of the floor area' },
    { id: 'windowsRoof', label: 'Windows in', group: 'Door and windows', type: 'choice', defaultValue: 'both', options: [{ value: 'one', label: 'one roof slope' }, { value: 'both', label: 'both roof slopes (staggered)' }] },
    { id: 'windowLength', label: 'Opening window length (along the roof)', group: 'Door and windows', type: 'number', unit: 'mm', min: 500, max: 1200, step: 10, defaultValue: 800 },
    { id: 'opener', label: 'Window stay', group: 'Door and windows', type: 'choice', defaultValue: 'automatic', options: [{ value: 'automatic', label: 'automatic opener (wax cylinder)' }, { value: 'cabinHook', label: 'casement stay (by hand)' }] },
    normParameter(['a15'], 'EN 13031-1 is the standard for greenhouses: shorter design life (15 years), so less snow and wind; class A because polycarbonate sheet cannot tolerate large deformation (deflection still checked)'),
    snowParameter(),
    windParameter(),
    speciesParameter(MAT, 'douglas'),
    fixMatParameter('stainless_a2'),
    finishParameter('none'),
  ],
  groups: (p) => MAT[p.material].groups,
  build(p, b) {
    const c = layout(p, b);
    longWalls(c);
    endWalls(c);
    chooseWindows(c);
    trusses(c);
    awningWindows(c);
    sheathing(c);
    eavesRails(c);
    clampLaths(c);
    structure(c);
    bracing(c);
    sizesAndInfo(c);
  },
};

/** De ontwerpen in dit bestand (voor het register in index.js). */
export const designs = [greenhouse];
