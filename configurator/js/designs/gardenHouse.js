// Garden house (friggebod): timber frame on concrete footings, gable roof, horizontal ytterpanel, outside door and windows with
// frames from door.js and window.js (through translated in moveTo.js).
//  - foundation: footings under two edge beams; floor joists between them (≤ 600 centres); floor 28 × 120
//  - walls: bottom rail, studs at 600 centres, top rail 45 × 95; at every opening full studs + cripple studs and a double
//    lintel 45 × 145 on edge; under a window a sill rail
//  - roof: trusses every 600 – two rafters with a tie beside them (triangle: no thrust on the walls), nail plate on the
//    ridge; råspont, underlay + shingles, drip edge, bargeboards and fascia
//  - cladding: horizontal ytterpanel 22 × 95 (tongue and groove: one screw per stud), corner boards on the corners; the side
//    gables run up to the roof (gable rails under the end trusses)
import { bargeboards, bracing, eavesBlocks, facadeCladding, foundation, frames, houseLayout, houseRoof, houseStrength, trusses, walls, STUD_ANCHORS } from '../blocks/timberHouse.js';
import { footingStep } from '../blocks/footings.js';
import { glassParameter } from '../blocks/window.js';
import { finishParameter, snowParameter, windParameter } from '../blocks/parameters.js';
import { doorstepMessage } from '../blocks/stairs.js';

const modul = (a, c) => Array.from({ length: c - a + 1 }, (_, i) => a + i).map((m) => ({ value: String(m), label: `M${m} (${m * 100} mm)` }));

const gardenHouse = {
  id: 'gardenHouse', name: 'Garden shed (friggebod)', sv: 'Friggebod / trädgårdsstuga', category: 'Outbuildings', outside: true,
  description: 'Timber-framed garden house on concrete footings: gable roof with shingles, horizontal cladding, exterior door with frame and windows in the front and side walls. As standard 9 m² with a ridge below 3 m; in Sweden an outbuilding up to 30 m² and 4.0 m ridge height needs no building permit.',
  parameters: [
    { id: 'length', label: 'Length (front wall)', group: 'Dimensions', type: 'number', unit: 'mm', min: 2400, max: 5000, step: 100, defaultValue: 3600 },
    { id: 'depth', label: 'Depth', group: 'Dimensions', type: 'number', unit: 'mm', min: 1800, max: 3600, step: 100, defaultValue: 2500 },
    { id: 'wallHeight', label: 'Wall height (floor to top plate)', group: 'Dimensions', type: 'number', unit: 'mm', min: 2150, max: 2500, step: 10, defaultValue: 2150 },
    { id: 'roofPitch', label: 'Roof pitch', group: 'Dimensions', type: 'number', unit: '°', min: 14, max: 35, step: 1, defaultValue: 16, hint: 'shingles: at least 14°' },
    { id: 'overhang', label: 'Roof overhang (front and back)', group: 'Dimensions', type: 'number', unit: 'mm', min: 150, max: 500, step: 10, defaultValue: 300 },
    { id: 'doorPlace', label: 'Door in the front wall', group: 'Door and windows', type: 'choice', defaultValue: 'middle', options: [{ value: 'middle', label: 'middle' }, { value: 'left', label: 'left' }, { value: 'right', label: 'right' }] },
    { id: 'doorB', label: 'Door width (module)', group: 'Door and windows', type: 'choice', defaultValue: '9', options: modul(8, 10) },
    { id: 'doorType', label: 'Door leaf', group: 'Door and windows', type: 'choice', defaultValue: 'panel', options: [{ value: 'panel', label: 'frame and panel 45 mm (unheated)' }, { value: 'insulated', label: 'insulated 79 mm' }] },
    { id: 'swing', label: 'Door hinge side', group: 'Door and windows', type: 'choice', defaultValue: 'left', options: [{ value: 'left', label: 'left' }, { value: 'right', label: 'right' }] },
    { id: 'windowsFront', label: 'Windows in the front wall', group: 'Door and windows', type: 'choice', defaultValue: '2', options: [{ value: '0', label: 'none' }, { value: '1', label: '1 (next to the door)' }, { value: '2', label: '2 (on either side)' }] },
    { id: 'windowsSide', label: 'Window in the side walls', group: 'Door and windows', type: 'choice', defaultValue: 'none', options: [{ value: 'none', label: 'none' }, { value: 'left', label: 'left' }, { value: 'right', label: 'right' }, { value: 'both', label: 'both' }] },
    { id: 'windowB', label: 'Window width (module)', group: 'Door and windows', type: 'choice', defaultValue: '7', options: modul(5, 10) },
    { id: 'windowH', label: 'Window height (module)', group: 'Door and windows', type: 'choice', defaultValue: '8', options: modul(5, 10) },
    { id: 'windowType', label: 'Window type', group: 'Door and windows', type: 'choice', defaultValue: 'swinging', options: [{ value: 'swinging', label: 'opening' }, { value: 'stayOpen', label: 'top-hung window' }, { value: 'fixed', label: 'fixed' }] },
    glassParameter('double'),
    snowParameter(),
    windParameter(),
    finishParameter('woodOil'),
  ],
  groups: () => ['structural', 'pressureTreated', 'deckingBoards', 'panel', 'joinery', 'planed', 'batten'],
  fixMat: () => 'hotDipGalvanised',
  build(p, b) {
    const c = houseLayout(p, b);
    foundation(c);
    walls(c);
    bracing(c);
    trusses(c);
    eavesBlocks(c);
    houseRoof(c);
    facadeCladding(c);
    bargeboards(c);
    frames(c);
    houseStrength(c);
    info(c);
  },
};

/** Info, sizes and steps. */
function info(c) {
  const { p, b, L, D, X, Y, ov, hS, zRidge, zTop, dH, windowsFront, sideWindows } = c, m2 = (L * D) / 1e6;
  doorstepMessage(b, c.zV);
  b.infoLine('Outside dimension', `${L} × ${D} mm (${m2.toFixed(1)} m²), ridge at ${Math.round(zRidge)} mm`);
  b.infoLine('Walls', `studwork 45 × 95 c/c 600, wall height ${p.wallHeight} mm, horizontal cladding 22 × 95`);
  b.infoLine('Roof', `gable roof ${p.roofPitch}°, rafters 45 × ${hS} every ± 600 with tie beam, overhang ${ov} mm, shingles`);
  b.infoLine('Door and windows', `door M${p.doorB} × ${dH / 100}${windowsFront.length ? `, ${windowsFront.length} window(s) at the front` : ''}${sideWindows.length ? `, side windows: ${p.windowsSide}` : ''} (M${p.windowB} × ${p.windowH})`);
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [-X, 0, 0], [-X, 0, zRidge], 'v', 'left', 0);
  b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
  b.size('side', [0, -Y, 0], [0, -Y, zTop], 'v', 'left', 0);
  b.step('Footings: dig the holes to frost-free depth, ' + footingStep(c) + ' Lay the edge beams on them and fix them with angle brackets and concrete screws.');
  b.step('Joists: floor joists c/c ≤ 600 between the edge beams (2 structural screws per end), check for square; screw the floorboards on.');
  b.step('Make the walls flat on the floor: bottom rail, studs, top rail; round door and windows king and jack studs with a double header. Raise the walls, plumb them and screw them together. Nail the bracing straps crosswise and tight on the inside of the closed walls'
    + `${sideWindows.length ? ' and screw the bracing sheets beside the side windows' : ''}; brace temporarily until the roof is closed.`);
  b.step('Make the trusses on the ground (two rafters + tie beam, carriage bolts, nail plate at the ridge), set them every 600 on the top plates and screw them on, with a storm anchor at both ends of every truss. Gable rails under the end trusses.' + (c.studAnchors ? ' ' + STUD_ANCHORS : ''));
  b.step('Close the eaves: a block between every two trusses on the top rail, insect mesh over the gap above it.');
  b.step('Roof boarding on the rafters, underlay over it (from bottom to top, 10 cm overlap), drip edge along the edges, shingles and ridge strips. Then the fascias.');
  b.step('Gable: horizontal cladding from bottom to top (tongue up), one countersunk screw per stud; corner boards on the corners. Last the bargeboards on the gables, over the top boards and pushed up behind the drip edge.');
  b.step('Frames: set the door and windows in the openings with folding wedges, frame screws, sealing strip and architraves (see the separate door/window designs). Paint or oil everything.');
}

export default gardenHouse;
