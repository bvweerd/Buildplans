// Solar dryer: the sun warms the air in a flat collector, the warm air rises through a dark cabinet with mesh trays and leaves
// through the vents at the top. The food itself stays out of the sun, so it keeps its colour and vitamins.
import { axes, bevelledSurface, distribution } from '../../blocks/basis.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { cabinetBase, cabinetFront, cabinetGeometry, cabinetRoof, cabinetRunners, clearOfRails } from '../../blocks/yardCabinet.js';

const P = 45, T = 22, SH = 145, SLOPE = Math.PI / 6;        // collector: sides 22 × 145 at 30°

export default {
  id: 'solarDryer', name: 'Solar dryer for fruit, herbs and mushrooms', sv: 'Soltork för frukt, örter och svamp', category: 'Kitchen garden', outside: true,
  description: 'Dries the harvest without electricity: a glazed collector warms the air, which rises through a dark cabinet with mesh trays. Clean, fast, and out of reach of wasps and rain.',
  parameters: [
    number('width', 'Width', 600, 900, 700), number('depth', 'Depth of the cabinet', 450, 600, 500), number('height', 'Clear height of the door opening', 700, 1100, 850),
    { id: 'trays', label: 'Trays', group: 'Layout', type: 'number', min: 3, max: 7, step: 1, defaultValue: 5 },
    number('collector', 'Collector length', 1000, 1400, 1200, { step: 50, hint: 'longer: warmer air, and the cabinet stands higher' }),
    finishParameter('linseedPaint'),
  ],
  groups: () => ['structural', 'panel', 'batten'],
  fixMat: () => 'stainless_a2',
  build(p, b) {
    // the lower end of the collector stays 100 mm clear of the ground
    const floor = Math.round((p.collector * Math.sin(SLOPE) + 60) / 10) * 10;
    const k = { b, p, ...cabinetGeometry({ width: p.width, depth: p.depth, height: p.height, floor }) }, { X, yv, ya, zT, DECK } = k, zTop = DECK + p.height;
    const zo = DECK - 4, zr = Math.round(zo + SH / Math.cos(SLOPE)) + 6;     // opening in the rear wall for the collector
    cabinetBase(k, { sides: [Math.round((DECK + zTop) / 2)], rear: [zr], rearFrom: zr, legs: 150, vents: [zTop - 70] });
    cabinetFront(k, { lock: false });
    const zs = clearOfRails(trayHeights(k, zr), [zr]);
    const R = cabinetRunners(k, zs, { name: 'Tray runner', slide: true, rails: [zr] });
    trays(k, R, zs);
    cabinetRoof(k);
    const C = collector(k, zo);
    const m2 = ((2 * X - 2 * T) * p.collector) / 1e6, kg = zs.length * (2 * R.x * (ya - yv) / 1e6) * 4;
    b.tilt({ name: 'a gust against the cabinet', P: 200, armLoad: (zTop + floor) / 2, armWeight: C.y1 / 2, extraKg: 0 });
    b.infoLine('Outside dimension (W × D × H)', `${p.width} × ${Math.round(C.y1 - yv + 44)} × ${Math.round(zT(ya + T) + 25)} mm`);
    b.infoLine('Collector', `${m2.toFixed(2)} m² under 30°`);
    b.infoLine('One filling', `± ${kg.toFixed(1)} kg of sliced fruit on ${zs.length} trays, dry in 2 or 3 sunny days`);
    b.message('info', 'Turn the collector to the south, out of the shade. Aim for 40 °C for herbs, 50–60 °C for fruit and mushrooms: close the vents a little for more heat, open them when the glass fogs up.');
    b.message('info', 'Slice evenly, 5–8 mm, and never let slices touch. Dry fruit bends without wet spots when you squeeze it, vegetables and mushrooms snap. Take the trays in when a wet night is coming.');
    b.message('info', 'Not for meat or fish: those have to be salted and heated to a safe temperature, and a cloudy day would spoil them.');
    b.message('info', 'Paint the inside of the collector matt black and let the paint dry in the sun for a week, until it no longer smells. Leave the inside of the cabinet and the trays bare.');
    b.size('front', [-X - T, 0, 0], [X + T, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X - T, 0, 0], [-X - T, 0, Math.round(zT(yv))], 'v', 'left', 0);
    b.size('side', [0, yv - 44, 0], [0, C.y1, 0], 'h', 'lower', 0);
    b.size('side', [0, yv - 44, 0], [0, yv - 44, floor], 'v', 'left', 0);
    b.text('side', [0, ya + 300, zo - 150], '30°');
    b.step('Cut the posts and the rails; saw the tops of the posts and the sloping side rails at 8°. Make two side frames and join them with the front and rear rails.');
    b.step('Screw the boards on from inside; saw the vent holes in the sides and screw the grilles on. The rear boards start above the opening for the collector.');
    b.step('Glue up the door stiles and the head board in two layers, the front layer 20 mm back from the opening: the door frame closes against the back one. Screw them on from inside. Make the door and hang it.');
    b.step('Screw the packing laths and the tray runners on the posts: between the laths the room is as wide as the door opening. Make the trays 12 mm narrower: laths with stainless mesh between two layers.');
    b.step('Make the collector flat on trestles: boards under the two sides, mesh at the lower end, black paint, and the polycarbonate sheet last.');
    b.step('Screw the collector to the rear posts through the two blocks and stand its lower end on the two feet. Close the joint with a strip of draught excluder.');
  },
};

function trayHeights({ b, p, DECK }, zr) {
  const z1 = DECK + p.height - 50, z0 = Math.max(zr + 60, DECK + 230), n = Math.min(p.trays, Math.floor((z1 - z0) / 95) + 1);
  if (n < p.trays) b.adjusted('Fewer trays: the air needs at least 95 mm between them.');
  return Array.from({ length: n }, (_, i) => z0 + (i * (z1 - z0)) / Math.max(1, n - 1));
}

/** Mesh trays: a flat frame of laths, 6 mm narrower at each side than the door opening they come through. */
function trays({ b }, R, zs) {
  const y0 = R.y0 + 6, y1 = R.y1 - 6, x = R.x + 22, w = 43, t = 21;
  for (const z of zs) {
    b.newUnit();
    b.begin('Tray', 'flat frame of laths with half-lapped corners and stainless mesh under it');
    for (const y of [y0, y1 - w]) b.block({ name: 'Tray rail', section: '21x43', groups: ['planed'], min: [-x, y, z], max: [x, y + w, z + t], loose: true, remark: 'round over the edges' });
    for (const s of [-1, 1]) {
      b.block({ name: 'Tray end', section: '21x43', groups: ['planed'], min: [Math.min(s * x, s * (x - w)), y0 + w, z], max: [Math.max(s * x, s * (x - w)), y1 - w, z + t], loose: true });
      for (const [y, d] of [[y0, 1], [y1, -1]]) for (const dx of [-10, 10]) b.screw({ pos: [s * (x - w / 2) + dx, y, z + t / 2], dir: [0, d, 0], through: w, receive: 200, insertion: 35, type: 'structuralScrew5', label: 'tray rail–end (+ glue)' });
    }
    b.glue(2);
    b.cladding({ name: 'Tray mesh', poly: [[-x + 5, y0 + 5, z + t + 1], [x - 5, y0 + 5, z + t + 1], [x - 5, y1 - 5, z + t + 1], [-x + 5, y1 - 5, z + t + 1]], n: [0, 0, 1], as: [1, 0, 0], t: 1, colour: '#9a9ea3', mesh: true, seeThrough: 0.3, kg: 0.2 });
    b.end();
  }
  b.article('stainlessMesh', Math.ceil(zs.length * (2 * x * (y1 - y0)) / 1e5) / 10, 'on the trays: food lies on it, so no galvanised mesh');
  b.article('meshStaples', 1, 'mesh to the trays');
}

/** Flat box behind the cabinet, sloping down from the opening in the rear wall. */
function collector({ b, p, X, ya }, zo) {
  const c = Math.cos(SLOPE), s = Math.sin(SLOPE), d = [0, c, -s], n = [0, s, c], L = p.collector, TB = 20;
  const Q = bevelledSurface([0, ya, zo], d, n), cut = SH * Math.tan(SLOPE), y1 = Q(L, 0, SH)[1];
  b.begin('Collector', 'two sides with boards under them, a clear sheet on top, open to the cabinet at the upper end');
  for (const e of [-1, 1]) {
    const x0 = e < 0 ? -X : X - T, B = axes(b), xb = e * (X - T);
    b.part({ name: 'Collector side', section: '22x145', poly: [Q(0, x0, 0), Q(L, x0, 0), Q(L, x0, SH), Q(-cut, x0, SH)], n: [1, 0, 0], as: d, length: L + cut, angleA: 30, remark: 'upper end plumb against the post' });
    // block inside the corner: screwed to the side and to the rear post
    B.block('Collector block', '45x45', [xb, ya, zo + 30], [xb - e * 45, ya + 45, zo + 130]);
    for (const z of [55, 105]) {
      B.screw([e * (X - 34), ya + 45, zo + z], [0, -1, 0], { through: 45, receive: P, insertion: 35, type: 'structuralScrew5', label: 'collector block–rear post' });
      B.screw([e * X, ya + 22, zo + z - 12], [-e, 0, 0], { through: T, receive: 45, insertion: 30, type: 'deckScrew', label: 'collector side–block' });
    }
    // foot at the lower end
    const yf = Q(L - 120, 0)[1], zt = Q(L - 60, 0, 60)[2], xf = e * X;
    B.block('Collector foot', '45x45', [xf, yf, 0], [xf + e * 45, yf + 45, zt], { remark: 'treat the foot with end-grain preservative' });
    for (const dz of [-12, -32]) B.screw([xf + e * 45, yf + 22, zt + dz], [-e, 0, 0], { through: 45, receive: T, insertion: 15, type: 'structuralScrew5', label: 'foot–collector side' });
  }
  for (const q of distribution(20, L, 95, 0, 'equal')) {
    b.part({ name: 'Collector board', section: '20x95', groups: ['panel'], works: true, rip: q.rip, ripCuts: q.rip ? 1 : 0, poly: [Q(q.a0, -X, -TB), Q(q.a0, X, -TB), Q(q.a1, X, -TB), Q(q.a1, -X, -TB)], n, as: [1, 0, 0], length: 2 * X, remark: 'tongue and groove; matt black inside' });
    for (const e of [-1, 1]) for (const f of [0.25, 0.75]) b.screw({ pos: Q(q.a0 + f * (q.a1 - q.a0), e * (X - T / 2), -TB), dir: n, through: TB, receive: SH, insertion: 32, type: 'deckScrew', label: 'collector board–side (from below)' });
  }
  // the inside is painted black: that is what the sun heats
  b.cladding({ name: 'Matt black paint', poly: [Q(2, -X + T + 1, 0), Q(2, X - T - 1, 0), Q(L - 2, X - T - 1, 0), Q(L - 2, -X + T + 1, 0)], n, as: d, t: 1, colour: '#1f2022', kg: 0.2 });
  // clear sheet on the sides
  b.cladding({ name: 'Polycarbonate sheet 10 mm', poly: [Q(-cut + 14, -X, SH), Q(-cut + 14, X, SH), Q(L + 20, X, SH), Q(L + 20, -X, SH)], n, as: d, t: 10, colour: '#cfe3ec', seeThrough: 0.35, kg: (2 * X * L * 1.7) / 1e6 });
  b.cladding({ name: 'Insect mesh', poly: [Q(L, -X + T, 0), Q(L, X - T, 0), Q(L, X - T, SH), Q(L, -X + T, SH)], n: d, as: [1, 0, 0], t: 1, colour: '#9a9ea3', mesh: true, seeThrough: 0.3, kg: 0.05 });
  b.article('multiwall10', Math.ceil((2 * X * (L + 100)) / 1e5) / 10, 'on the collector; UV side up, close the channels with tape');
  b.article('sheetScrew', 1, 'polycarbonate sheet to the collector sides, every 250 mm');
  b.article('insectMesh', 0.5, 'at the lower end of the collector and behind the vents');
  b.article('sealStrip', 1, 'between the collector and the cabinet, and round the door');
  b.end();
  return { y1 };
}
