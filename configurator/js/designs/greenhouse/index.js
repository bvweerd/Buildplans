// Garden greenhouse with gable roof: timber frame 45 × 145 (bottom and top rails, studs and rafters every 1070 or 535 mm:
// multiwall sheet 1050 wide, seam on a rafter), ridge beam, collar ties, ties on every other (or every) truss, footings or a
// concrete strip with corner anchors, wind braces in the long walls, clad with 16 mm polycarbonate multiwall sheet. Door in
// one or both end gables (frame 45 × 70 with Z-brace, T-hinges) and roof vents: a sash between two trusses on trimmers, hung
// on a fixed head rail, with an automatic opener or a stay.
// Axes: x = length (0 … L), y = width (0 … B), z = height; ridge in the middle along x.
// Order: layout.js (loads, trusses) → walls.js (long walls, end gables, door) → roof.js (vents, trusses, sheets, eaves rails,
// clamping laths) → finish.js (strength, wind bracing, sizes, info, steps). Shared values are in one object `c`.
import { finishParameter, fixMatParameter, speciesParameter, normParameter, snowParameter, windParameter } from '../../blocks/parameters.js';
import { layout } from './layout.js';
import { PB, SEAM, trussSpacing, greenhouseLength } from './sizes.js';
import { longWalls, endWalls } from './walls.js';
import { chooseWindows, trusses, awningWindows, sheathing, eavesRails, clampLaths } from './roof.js';
import { structure, windBracing, loadInfo, sizesAndInfo } from './finish.js';

const MAT = {
  douglas: { label: 'Douglas fir (untreated)', groups: ['douglas'] },
  treated: { label: 'Pressure-treated spruce (tryckimpregnerat)', groups: ['pressureTreated', 'panel'] },
};

export const greenhouse = {
  id: 'greenhouse', name: 'Greenhouse with roof vents', sv: 'Växthus med takluckor', category: 'Kitchen garden', outside: true, stepKinds: 2,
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
    eavesRails(c);
    windBracing(c);
    awningWindows(c);
    sheathing(c);
    clampLaths(c);
    structure(c);
    loadInfo(c);
    sizesAndInfo(c);
  },
};

export const designs = [greenhouse];
