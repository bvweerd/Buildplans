// Kozijnen met binnendeur, buitendeur of raam (Zweedse modulmaten).
//  - maten vanuit de muuropening (modul = hålmått): karmyttermått = modul − 20 (± 10 mm drevmått rondom,
//    zoals Nordiska Fönster/Bauhaus: gat 15–20 mm groter dan de karm, voeg max. 20 mm)
//  - karm van snickerivirke 45 × muurdikte, stoplat 15 × 27, foderlijsten 12 × 70 met verstek aan beide
//    kanten (dekt karm + voeg), karmskruv achter de stoplat direct bij een kilpaar; drevremsa in de voeg
//    met diffusiedichte kit aan de binnenkant; raam op bärklossar; de muur wordt grijs getoond
//  - deur: stijl-en-regel 45 mm met vullingen van verlijmde planken 15 × 95 tussen latten 15 × 27
//    (of glas boven), blinde deuvels + lijm, 3 scharnieren, slot op 1000 mm
//  - buitendeur: tröskel met afschot en waterhol, regenlat, tochtstrip, draait naar buiten (Zweeds)
//  - raam: schuine onderdorpel met waterslag, draairaam 45 × 70, 2-glas tussen glaslatten 12 × 44
import { FILLING, buildDoor } from '../blocks/door.js';
import { glassParameter, rebateParameter, WINDOW_TYPES, buildWindow } from '../blocks/window.js';
import { finishParameter } from '../blocks/parameters.js';

const GROUPS = () => ['joinery', 'planed', 'structural', 'panel'];
const GLASS_NAMES = { double: '2-pane 4-16-4 (24 mm)', triple: '3-pane 4-12-4-12-4 (36 mm)' };

const modulOptions = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i).map((m) => ({ value: String(m), label: `M${m} (${m * 100} mm)` }));
const masonryOptions = (list) => list.map(([d, t]) => ({ value: String(d), label: `${d} mm – ${t}` }));

function doorDesign({ id, name, sv, outside }) {
  return {
    id, name, sv, category: 'Doors & windows', outside,
    description: outside
      ? 'Exterior door with frame for a shed, storage or garden building: frame-and-panel door, sloped threshold, draught strip and weather bar. Opens outwards, as is usual in Sweden.'
      : 'Interior door with frame in Swedish module sizes: frame of knot-free pine, frame-and-panel door with solid panels (or glass), architraves on both sides.',
    parameters: [
      { id: 'modulB', label: 'Width (module)', group: 'Dimensions', type: 'choice', defaultValue: outside ? '10' : '9', options: modulOptions(7, 10), hint: 'wall opening; M9 = 900 mm' },
      { id: 'modulH', label: 'Height (module)', group: 'Dimensions', type: 'choice', defaultValue: '21', options: modulOptions(20, 21) },
      { id: 'masonry', label: 'Wall thickness', group: 'Dimensions', type: 'choice', defaultValue: outside ? '145' : '95', options: masonryOptions(outside ? [[145, 'timber frame wall 120 + plasterboard/panel'], [170, 'timber frame wall 145 + plasterboard/panel']] : [[95, 'stud wall 70 + 2 × plasterboard'], [120, 'stud wall 95 + 2 × plasterboard'], [145, 'stud wall 120 + 2 × plasterboard']]) },
      outside
        ? { id: 'doorType', label: 'Door leaf', group: 'Version', type: 'choice', defaultValue: 'insulated', options: [{ value: 'insulated', label: 'insulated (79 mm: boards outside, PIR, plywood inside)' }, { value: 'panel', label: 'frame and panel 45 mm (shed, unheated)' }] }
        : { id: 'doorType', label: 'Door leaf', group: 'Version', type: 'choice', defaultValue: 'panel', options: [{ value: 'panel', label: 'frame and panel with panels (45 mm)' }, { value: 'surface', label: 'flush square-edged door (40 mm, hardboard)' }] },
      outside
        ? { id: 'glassDoor', label: 'Glass in the upper panel', group: 'Version', type: 'choice', defaultValue: 'none', isVisible: (p) => p.doorType === 'insulated', options: [{ value: 'none', label: 'none' }, { value: 'double', label: GLASS_NAMES.double }, { value: 'triple', label: GLASS_NAMES.triple }] }
        : { id: 'filling', label: 'Flush door panel', group: 'Version', type: 'choice', defaultValue: 'ribs', isVisible: (p) => p.doorType === 'surface', options: Object.entries(FILLING).map(([value, v]) => ({ value, label: v.name })) },
      outside ? null
        : { id: 'glass', label: 'Glass in the upper panel', group: 'Version', type: 'tick', defaultValue: false, isVisible: (p) => p.doorType !== 'surface' },
      ...(outside ? [{ id: 'dripFlashing', label: 'Drip flashing above the frame', group: 'Version', type: 'tick', defaultValue: true, hint: 'flashing with drip edge; can be omitted under a generous roof overhang' }] : []),
      { id: 'swing', label: 'Hinge side', group: 'Version', type: 'choice', defaultValue: 'left', options: [{ value: 'left', label: 'left (seen from the hinge side)' }, { value: 'right', label: 'right' }] },
      finishParameter(outside ? 'lacquer' : 'lacquer'),
    ].filter(Boolean),
    groups: GROUPS,
    fixMat: () => 'galvanised',
    build(p, b) { buildDoor(p, b, { outside }); },
  };
}

export const interiorDoor = doorDesign({ id: 'interiorDoor', name: 'Interior door with frame', sv: 'Innerdörr med karm', outside: false });
export const exteriorDoor = doorDesign({ id: 'exteriorDoor', name: 'Exterior door with frame (shed/storage)', sv: 'Ytterdörr med karm', outside: true });

export const window = {
  id: 'window', name: 'Window with frame', sv: 'Fönster med karm', category: 'Doors & windows', outside: true,
  description: 'Window frame in Swedish modular sizes: opening, top-hung window, double casement or fixed; single glazing, 2 glass or 3 glass in a routed rebate (or between glazing beads); sloping sill with weather flashing. For a garden shed, storage or barn.',
  parameters: [
    { id: 'modulB', label: 'Width (module)', group: 'Dimensions', type: 'choice', defaultValue: '10', options: modulOptions(5, 15) },
    { id: 'modulH', label: 'Height (module)', group: 'Dimensions', type: 'choice', defaultValue: '10', options: modulOptions(5, 15) },
    { id: 'parapet', label: 'Opening bottom', group: 'Dimensions', type: 'number', unit: 'mm', min: 300, max: 1500, step: 10, defaultValue: 900, hint: 'height from the floor' },
    { id: 'masonry', label: 'Wall thickness', group: 'Dimensions', type: 'choice', defaultValue: '145', options: masonryOptions([[120, 'stud wall 95 + panel'], [145, 'timber frame wall 120 + panel'], [170, 'timber frame wall 145 + panel']]) },
    { id: 'type', label: 'Window type', group: 'Version', type: 'choice', defaultValue: 'swinging', options: Object.entries(WINDOW_TYPES).map(([value, label]) => ({ value, label })) },
    { id: 'bays', label: 'Bays', group: 'Version', type: 'choice', defaultValue: 'auto', isVisible: (p) => p.type !== 'doubleCasement', options: [{ value: 'auto', label: 'automatic (2 from 1200 wide)' }, { value: '1', label: '1 bay' }, { value: '2', label: '2 bays with mullion' }] },
    glassParameter('double'),
    rebateParameter(),
    { id: 'dripFlashing', label: 'Drip flashing above the frame', group: 'Version', type: 'tick', defaultValue: true, hint: 'flashing with drip edge; can be omitted under a generous roof overhang' },
    finishParameter('lacquer'),
  ],
  groups: GROUPS,
  fixMat: () => 'galvanised',
  build(p, b) { buildWindow(p, b); },
};

/** De ontwerpen in dit bestand (voor het register in index.js). */
export const designs = [interiorDoor, exteriorDoor, window];
