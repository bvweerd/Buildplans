// Smoker cabinet for cold and warm smoking: the garden cabinet with runners for rods and grates. The smoke comes from a generator or
// from a firebox outside; no fire stands in the wooden cabinet.
import { finishParameter, number } from '../../blocks/parameters.js';
import { boxShape, roundShape } from '../../blocks/roundShape.js';
import { cabinetBase, cabinetFront, cabinetGeometry, cabinetRoof, cabinetRunners, cabinetVents, clearOfRails } from '../../blocks/yardCabinet.js';

const FLOOR = 300, P = 45;

export default {
  id: 'smoker', name: 'Smoking cabinet for meat and fish', sv: 'Röskåp för kött och fisk', category: 'Yard & outdoor living', outside: true,
  description: 'Bare wooden cabinet for cold and warm smoking of ham, sausage, fish and cheese: rods and grates on runners, vents you can set, and the smoke from a generator or a firebox beside it.',
  parameters: [
    number('width', 'Width', 600, 800, 700), number('depth', 'Depth', 450, 650, 550), number('height', 'Clear height of the door opening', 900, 1500, 1200, { hint: 'a side of salmon hangs 700 mm, a ham 500 mm' }),
    { id: 'levels', label: 'Levels for rods and grates', group: 'Layout', type: 'number', min: 2, max: 5, step: 1, defaultValue: 3 },
    { id: 'source', label: 'Smoke from', group: 'Layout', type: 'choice', defaultValue: 'generator', options: [{ value: 'generator', label: 'a smoke generator on the floor (cold)' }, { value: 'firebox', label: 'a firebox outside, through a steel pipe (cold and warm)' }] },
    finishParameter('none'),
  ],
  groups: () => ['structural', 'panel', 'batten'],
  fixMat: () => 'stainless_a2',
  build(p, b) {
    const k = { b, p, ...cabinetGeometry({ width: p.width, depth: p.depth, height: p.height, floor: FLOOR }) }, { X, yv, ya, zT, DECK } = k, zTop = DECK + p.height;
    const mid = Math.round((DECK + zTop) / 2);
    cabinetBase(k, { sides: [mid], rear: [mid], legs: 90 });
    cabinetFront(k, { lock: false });
    const z1 = zTop - 60, z0 = DECK + 330, n = Math.min(p.levels, Math.floor((z1 - z0) / 160) + 1), zs = clearOfRails(Array.from({ length: n }, (_, i) => z1 - (i * (z1 - z0)) / Math.max(1, n - 1)), [mid]);
    if (n < p.levels) b.adjusted('Fewer levels: at least 160 mm between them, and 330 mm free above the smoke source.');
    const R = cabinetRunners(k, zs, { slide: true, rails: [mid] });
    rods(k, R, zs);
    cabinetVents(k, [DECK + 90, zTop - 70]);
    cabinetRoof(k);
    source(k);
    b.article('thermometerProbe', 1, 'at the height of the food, through a hole in the door');
    b.tilt({ name: 'a child hangs on the open door', P: 150, armLoad: 450, armWeight: p.depth / 2 - 20, extraKg: 0 });
    b.infoLine('Outside dimension (W × D × H)', `${p.width} × ${p.depth} × ${Math.round(zT(ya + 22) + 25)} mm`);
    b.infoLine('Inside (W × D × H)', `${Math.round(2 * (X - P))} × ${Math.round(ya - yv)} × ${p.height} mm`);
    b.message('info', 'Fire: never light a fire or put glowing charcoal in this cabinet. Only a tray with smouldering sawdust, on the steel tray and slab on the floor, stays inside, never hotter than 80 °C. Stand it 4 m from buildings, on slabs, with a bucket of water beside it, and stay with it.');
    b.message('info', 'Cold smoking (15–25 °C) does not kill bacteria: salt and dry the meat or fish first by a tested recipe. Freeze fish at −20 °C for a day or more against parasites. For warm smoking the core has to reach 70 °C (poultry 75 °C).');
    b.message('info', 'Use only dry, untreated hardwood: beech, alder, oak or fruit wood. No softwood, paint, glue or plywood; the resin and tar make the smoke bitter and unhealthy.');
    b.message('info', 'Leave the inside bare and smoke the empty cabinet for a few hours before the first use. Open the low vents a little and the high ones fully: standing smoke gives a sour taste.');
    b.size('front', [-X - 22, 0, 0], [X + 22, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X - 22, 0, 0], [-X - 22, 0, Math.round(zT(yv))], 'v', 'left', 0);
    b.size('front', [X - 73, 0, FLOOR + 10], [X - 73, 0, zTop], 'v', 'right', 0);
    b.size('side', [0, yv - 44, 0], [0, ya + 22, 0], 'h', 'lower', 0);
    b.step('Cut the posts and the rails; saw the tops of the posts and the sloping side rails at 8°. Make two side frames and join them with the front and rear rails.');
    b.step('Screw the boards on from inside and lay the floor boards with the steel tray on them.');
    b.step('Glue up the door stiles and the head board in two layers, the front layer 20 mm back from the opening: the door frame closes against the back one. Screw them on from inside. Make the door flat on the floor and hang it.');
    b.step('Screw the packing laths on the posts, so that the grate goes through the door opening. Screw the runners on level, both sides at the same height, and lay the rods on them.');
    b.step('Screw on the roof boards, cover them with EPDM and fit the drip edge. Saw the vent holes and screw the grilles on.');
    b.step('Smoke the empty cabinet and look where smoke leaks out: close those joints with a lath.');
  },
};

/** Loose hanging rods on the runners, with a grate on the lowest level. */
function rods({ b }, R, zs) {
  const ym = (R.y0 + R.y1) / 2;
  b.newUnit();
  b.begin('Smoking rods', 'loose rods on the runners');
  for (const z of zs.slice(0, Math.max(1, zs.length - 1))) for (const f of [-1, 0, 1]) b.block({ name: 'Smoking rod', section: '21x33', groups: ['planed'], min: [-R.x - 25, ym + f * 130 - 10.5, z], max: [R.x + 25, ym + f * 130 + 10.5, z + 33], loose: true, remark: 'round over; hooks or a string hang on it' });
  b.end();
  if (zs.length > 1) {
    const z = zs[zs.length - 1];
    boxShape(b, 'Steel grate', [-R.x - 20, R.y0 + 50, z], [R.x + 20, R.y1 - 50, z + 6], '#9a9ea3', { seeThrough: 0.5 });
    b.article('smokeGrate', 1, `on the lowest runners: at least ${Math.ceil((2 * R.x + 30) / 10) * 10} mm wide, between the runners is ${Math.round(2 * R.x)} mm, and ± ${Math.round((R.y1 - R.y0 - 100) / 10) * 10} mm deep`);
  }
}

function source({ b, p, X, yv, ya, DECK }) {
  boxShape(b, 'Steel tray on a slab', [-150, yv + 60, DECK], [150, ya - 60, DECK + 40], '#7b8085');
  b.article('steelTray', 1, 'on the floor, on a concrete slab 300 × 300 × 40: catches ash and dripping fat');
  if (p.source === 'generator') {
    roundShape(b, 'Smoke generator', [0, (yv + ya) / 2, DECK + 40], 2, 80, 45, '#3b3f42');
    b.article('smokeGenerator', 1, 'on the tray; burns sawdust for 8–10 hours');
    return;
  }
  // pipe from the firebox through the side wall, low
  const y = (yv + ya) / 2, z = DECK + 90;
  roundShape(b, 'Smoke pipe Ø100', [X + 22, y, z], 0, 50, 900, '#7b8085');
  boxShape(b, 'Firebox (steel or brick)', [X + 22 + 900, y - 200, 0], [X + 22 + 1300, y + 200, z + 130], '#6a4a3f');
  b.article('smokePipe', 1, 'from the firebox to the low vent on the right, instead of the grille; at least 1 m long and rising');
}
