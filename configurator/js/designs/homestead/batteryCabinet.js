// Cabinet for the batteries and the inverter of a small solar system: outside, away from the house, lined with fibre cement and
// ventilated low and high, with strong shelves on runners.
import { axes, distribution } from '../../blocks/basis.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { cementBoard } from '../../blocks/cementBoard.js';
import { boxShape } from '../../blocks/roundShape.js';
import { cabinetBase, cabinetFront, cabinetGeometry, cabinetRoof, cabinetRunners, cabinetVents, clearOfRails } from '../../blocks/yardCabinet.js';

const FLOOR = 150, P = 45;

export default {
  id: 'batteryCabinet', name: 'Battery cabinet for solar power', sv: 'Batteriskåp för solel', category: 'Yard & outdoor living', outside: true,
  description: 'Lockable cabinet outside the house for the batteries and electronics of a small solar system: lined with fibre cement, ventilated low and high, with shelves that carry the weight.',
  parameters: [
    number('width', 'Width', 700, 1000, 800), number('depth', 'Depth', 450, 600, 500), number('height', 'Clear height of the door opening', 900, 1500, 1200),
    { id: 'shelves', label: 'Shelves', group: 'Layout', type: 'number', min: 1, max: 3, step: 1, defaultValue: 2 },
    { id: 'load', label: 'Weight per shelf', group: 'Load', type: 'number', unit: 'kg', min: 20, max: 100, step: 10, defaultValue: 60, hint: 'a battery of 5 kWh weighs ± 50 kg' },
    finishParameter('linseedPaint'),
  ],
  groups: () => ['structural', 'panel', 'batten'],
  fixMat: () => 'hotDipGalvanised',
  build(p, b) {
    const k = { b, p, ...cabinetGeometry({ width: p.width, depth: p.depth, height: p.height, floor: FLOOR }) }, { X, yv, ya, zT, DECK } = k, zTop = DECK + p.height;
    const mid = Math.round((DECK + zTop) / 2);
    cabinetBase(k, { sides: [mid], rear: [mid] });
    cabinetFront(k);
    const zs = clearOfRails(Array.from({ length: p.shelves }, (_, i) => DECK + 60 + Math.round((i * (p.height - 60)) / p.shelves)), [mid]);
    const R = cabinetRunners(k, zs, { name: 'Shelf runner' });
    shelves(k, R, zs);
    lining(k, mid);
    cabinetVents(k, [DECK + 90, zTop - 70]);
    cabinetRoof(k);
    b.wallAnchor({ side: 1, xs: [-X + 100, X - 100], explanation: 'fixes the cabinet to a post frame or a masonry wall' });
    b.bending({ name: 'Shelf boards with batteries', L: 2 * R.x, t: 45, w: 95, n: Math.max(2, Math.floor((ya - yv) / 100)), P: p.load * 9.81, duration: 'long' });
    b.infoLine('Outside dimension (W × D × H)', `${p.width} × ${p.depth} × ${Math.round(zT(ya + 22) + 25)} mm`);
    b.infoLine('Shelves inside the lining (W × D)', `${Math.round(2 * R.x)} × ${Math.round(ya - yv - 8)} mm`);
    b.message('info', 'Batteries: use complete LiFePO4 batteries with a built-in management system and a CE mark, no used car or loose cells. Follow the distances and the temperature range of the maker; most must not be charged below 0 °C.');
    b.message('info', 'Fire: the lining slows a fire down, it does not contain one. Stand the cabinet in the open, ± 3 m or more from windows, doors and escape routes, with a smoke or heat alarm that you hear indoors. Ask your insurer and the local fire service first.');
    b.message('info', 'Electricity: a fixed installation is work for a registered electrician (in Sweden: elinstallationsföretag). Fit a fuse directly at the battery, a main switch you can reach from outside, and earth the metal parts.');
    b.message('info', 'Lead-acid batteries give off hydrogen while charging: keep the high vents open and mount nothing that sparks above them. Never store petrol, gas or cleaning cloths in this cabinet.');
    b.size('front', [-X - 22, 0, 0], [X + 22, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X - 22, 0, 0], [-X - 22, 0, Math.round(zT(yv))], 'v', 'left', 0);
    b.size('front', [X - 73, 0, FLOOR + 10], [X - 73, 0, zTop], 'v', 'right', 0);
    b.size('side', [0, yv - 44, 0], [0, ya + 22, 0], 'h', 'lower', 0);
    b.step('Cut the posts and the rails; saw the tops of the posts and the sloping side rails at 8°. Make two side frames and join them with the front and rear rails.');
    b.step('Screw the boards on from inside and lay the floor boards.');
    b.step('Glue up the door stiles and the head board in two layers, the front layer 20 mm back from the opening: the door frame closes against the back one. Screw them on from inside. Make the doors flat on the floor and hang them.');
    b.step('Screw the shelf runners on the posts.');
    b.step('Line the walls, the floor and the inside of the doors with fibre cement board between the posts and the rails, cut out round the shelf runners: stainless screws in holes 3 mm larger. Wear a P3 mask when you saw it.');
    b.step('Lay the shelf boards on the runners, the lowest shelf first: screw that one from above, there is no room for a drill under it, and the others from below.');
    b.step('Saw the vent holes, screw the grilles on and make the roof. Fix the cabinet to the wall before the batteries go in.');
  },
};

function shelves({ b, p, DECK }, R, zs) {
  const A = axes(b);
  b.begin('Battery shelf', 'boards on the runners, two screws per crossing', { perKind: true });
  const y0 = R.y0 + P + 2, y1 = R.y1 - P - 2, xe = R.x + 28;
  for (const z of zs) {
    const above = z - P - DECK < 250;                  // no room for a drill under the lowest shelf: screwed from above
    for (const q of distribution(y0, y1, 95, 8, 'equal')) {
      A.block('Battery shelf board', '45x95', [-xe, q.a0, z], [xe, q.a1, z + 45], { rip: q.rip, ripCuts: q.rip ? 1 : 0 });
      const w = q.a1 - q.a0;
      for (const s of [-1, 1]) for (const f of [0.25, 0.75]) A.screw([s * (R.x + 14), q.a0 + f * w, above ? z + 45 : z - 45], [0, 0, above ? -1 : 1], { through: 45, receive: 45, insertion: 30, type: 'structuralScrew5', label: above ? 'lowest shelf board–runner (from above)' : 'runner–shelf board (from below)' });
    }
    const w = Math.min(420, 2 * R.x - 80);
    boxShape(b, 'Battery (not included)', [-w / 2, y0 + 20, z + 46], [w / 2, y1 - 20, z + 46 + Math.min(230, p.height / p.shelves - 160)], '#3f4a55');
  }
  b.end();
}

/** Fibre cement 8 mm on floor and walls (display; ordered per m²). */
function lining({ b, p, X, yv, ya, DECK }, mid) {
  const z1 = DECK + p.height - 20, xi = X - P, c = '#c9cbc8', t = 8;
  const m2 = (2 * xi * (ya - yv) + 2 * (ya - yv) * p.height + 2 * 2 * X * p.height) / 1e6;
  // below and above the middle rails
  for (const [a, e] of [[DECK + 1, mid - 1], [mid + P + 1, z1]]) {
    boxShape(b, 'Fibre cement board', [-xi + 1, ya - t - 0.5, a], [xi - 1, ya - 0.5, e], c, { kg: (2 * xi * (e - a) * t * 1.5) / 1e6 });
    for (const s of [-1, 1]) boxShape(b, 'Fibre cement board', [Math.min(s * (X - 0.5), s * (X - t)), yv + P + 1, a], [Math.max(s * (X - 0.5), s * (X - t)), ya - P - 1, e], c, { kg: ((ya - yv) * (e - a) * t * 1.5) / 1e6 });
  }
  cementBoard(b, Math.ceil(m2 * 1.1 * 10) / 10, 'walls, floor and inside of the doors, screwed between the posts');
  b.article('smokeAlarmLinked', 1, 'linked pair: one in the cabinet, one in the house');
}
