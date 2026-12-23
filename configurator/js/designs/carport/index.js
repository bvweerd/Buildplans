// Carport / patio roof of douglas: posts 150 × 150 on concrete footings with post bases, ring beam 70 × 200 on the posts,
// joists 50 × … on the ring beam, knee braces 50 × 150 against leaning, flat roof with a fall (firring strips), boarding
// 18 × 150 (tongue and groove), PIR 30, EPDM, aluminium roof trim, fascia 25 × 250 with trim lath 25 × 82 and bird boards.
// Configurable: with or without storage (left/right) with weatherboarded door(s), every wall (also of the wing) open or
// closed, walls clad on one or both sides (Swedish weatherboarding 25/11 × 195), and an L-shape (wing to the front).
// Axes: x = length (0 … L), y = depth (front 0, rear D; L-wing at y < 0), z = height.
// Order: layout.js (storage, wing, joists, posts) → frame.js (foundation, ring beams, joists, knee braces) → roof.js
// (boarding, PIR/EPDM, fascia, trim, bird boards) → walls.js (framing, weatherboarding, doors) → finish.js (strength,
// finish, sizes, info, steps). Shared values are in one object `c`.
import { finishParameter, fixMatParameter, SNOW_ZONES, windParameter } from '../../blocks/parameters.js';
import { layout } from './layout.js';
import { foundation, ringBeams, joistLayer, knees } from './frame.js';
import { roofFaces, roofOutline, fasciaBoardAndTrimMoulding, roofTrim, birdMeshes } from './roof.js';
import { wallLayout, buildWalls } from './walls.js';
import { strength, postForce, finish, sizesAndInfo } from './finish.js';

const GROUPS = ['douglas'];

export const carport = {
  id: 'carport', name: 'Douglas fir shelter (carport / storage)', sv: 'Carport / skärmtak av douglas med förråd', category: 'Garden & patio', outside: true,
  description: 'Douglas fir canopy on posts 150 × 150 with ring beam, joists, knee braces and a flat EPDM roof with fall, fascia and trim. With or without storage (Swedish weatherboarding, boarded door), each wall open or closed, single or double clad, and optionally L-shaped.',
  parameters: [
    { id: 'length', label: 'Length (outside of the posts)', group: 'Dimensions', type: 'number', unit: 'mm', min: 2500, max: 8000, step: 50, defaultValue: 5000 },
    { id: 'depth', label: 'Depth (outside of the posts)', group: 'Dimensions', type: 'number', unit: 'mm', min: 2000, max: 4950, step: 50, defaultValue: 3500 },
    { id: 'height', label: 'Clear height (underside of ring beam)', group: 'Dimensions', type: 'number', unit: 'mm', min: 2100, max: 2700, step: 10, defaultValue: 2300, hint: 'car ± 2100–2300, van/camper higher' },
    { id: 'overhang', label: 'Roof overhang all round', group: 'Dimensions', type: 'number', unit: 'mm', min: 100, max: 200, step: 5, defaultValue: 130 },
    { id: 'lShape', label: 'L-shape', group: 'Shape', type: 'choice', defaultValue: 'none', options: [{ value: 'none', label: 'no (rectangle)' }, { value: 'left', label: 'wing on the left towards the front' }, { value: 'right', label: 'wing on the right towards the front' }] },
    { id: 'lWidth', label: 'Wing width', group: 'Shape', type: 'number', unit: 'mm', min: 2000, max: 5000, step: 50, defaultValue: 3000, hint: 'outside of the posts, measured along the length', isVisible: (p) => p.lShape !== 'none' },
    { id: 'lLength', label: 'Wing projects forward', group: 'Shape', type: 'number', unit: 'mm', min: 1500, max: 5000, step: 50, defaultValue: 3000, isVisible: (p) => p.lShape !== 'none' },
    { id: 'shed', label: 'Storage (shed)', group: 'Storage and walls', type: 'choice', defaultValue: 'left', options: [{ value: 'none', label: 'no storage' }, { value: 'left', label: 'left' }, { value: 'right', label: 'right' }] },
    { id: 'shedWidth', label: 'Storage width', group: 'Storage and walls', type: 'number', unit: 'mm', min: 1200, max: 4000, step: 50, defaultValue: 1500, hint: 'outside of the posts', isVisible: (p) => p.shed !== 'none' },
    { id: 'door', label: 'Storage door', group: 'Storage and walls', type: 'choice', defaultValue: 'single', options: [{ value: 'single', label: 'single door' }, { value: 'double', label: 'double door' }], isVisible: (p) => p.shed !== 'none' },
    { id: 'doorWidth', label: 'Width per door leaf', group: 'Storage and walls', type: 'number', unit: 'mm', min: 600, max: 1000, step: 10, defaultValue: 850, isVisible: (p) => p.shed !== 'none' },
    ...[['wallFront', 'Front', 'open', ''], ['wallRear', 'Rear side', 'closed', ''], ['wallLeft', 'Left side', 'open', ''], ['wallRight', 'Right side', 'open', ''],
      ['wallWingFront', 'Wing front', 'open', 'only with L-shape'], ['wallWingLeft', 'Wing left side', 'open', 'only with L-shape'], ['wallWingRight', 'Wing right side', 'open', 'only with L-shape']]
      .map(([id, label, defaultValue, hint], k) => ({ id, label: `Wall ${label.toLowerCase()}`, group: 'Walls', type: 'choice', defaultValue, options: [{ value: 'open', label: 'open' }, { value: 'closed', label: 'closed (weatherboarding)' }], hint: hint || (k < 4 ? 'the part next to the storage; the storage itself is always closed' : undefined), ...(hint ? { isVisible: (/** @type {any} */ p) => p.lShape !== 'none' } : {}) })),
    { id: 'cladding', label: 'Walls', group: 'Storage and walls', type: 'choice', defaultValue: 'single', options: [{ value: 'single', label: 'single: weatherboarding outside, framing visible' }, { value: 'double', label: 'double: weatherboarding outside and inside' }] },
    { id: 'beamDistance', label: 'Joist spacing c/c (max.)', group: 'Roof', type: 'number', unit: 'mm', min: 300, max: 600, step: 10, defaultValue: 500 },
    { id: 'fall', label: 'Roof fall', group: 'Roof', type: 'number', unit: 'mm/m', min: 0, max: 25, step: 1, defaultValue: 16, hint: 'EPDM: at least 16 mm/m (1,6 %); 0 = flat as in the STEP' },
    { id: 'insulation', label: 'PIR 30 on the roof boarding', group: 'Roof', type: 'tick', defaultValue: true, hint: 'against condensation dripping onto the car' },
    { id: 'snow', label: 'Snow load', group: 'Roof', type: 'choice', defaultValue: '0.7', options: SNOW_ZONES, hint: 'find your place on Boverket\'s snow map (BFS 2024:6) or ask your municipality' },
    windParameter(),
    fixMatParameter('stainless_a2', { stainless: 'Stainless A2 (no black stains in Douglas fir)' }),
    finishParameter('none'),
  ],
  groups: () => GROUPS,
  build(p, b) {
    const c = layout(p, b);
    foundation(c);
    ringBeams(c);
    joistLayer(c);
    roofFaces(c);
    roofOutline(c);
    fasciaBoardAndTrimMoulding(c);
    roofTrim(c);
    birdMeshes(c);
    wallLayout(c);
    buildWalls(c);
    knees(c);
    strength(c);
    postForce(c);
    finish(c);
    sizesAndInfo(c);
  },
};

export const designs = [carport];
