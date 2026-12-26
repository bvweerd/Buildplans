// Cold frame (drivbänk): box of 45 mm boards with sloping sides and one or two hinged lids of multiwall sheet.
import { bevelledSurface } from '../blocks/basis.js';
import { hinge } from '../blocks/lid.js';
import { WOOD_OUTSIDE, finishParameter, fixMatParameter, number, speciesParameter } from '../blocks/parameters.js';

const T = 45, HF = 70, HR = 195, SHEET = 10;             // walls 45 thick; upper ring: 70 high in front, 195 at the rear

/** Box: rows of whole boards 45 × 145 and an upper ring that follows the slope; corner posts inside, screwed from inside. */
function walls(b, { L, D, z0, rows, zT, tan, xBar }) {
  const X = L / 2, yv = -D / 2, ya = D / 2;
  // posts inside: corners, and halfway along when there are two lids
  const post = (x0, front, corner) => {
    const y0 = front ? yv + T : ya - 2 * T, top = Math.floor(zT(y0) - (corner ? 5 : 75));
    b.block({ name: corner ? 'Corner post' : 'Middle post', section: '45x45', min: [x0, y0, 0], max: [x0 + T, y0 + T, top] });
    const zs = [...Array.from({ length: rows }, (_, i) => [i * 145 + 35, i * 145 + 110]).flat(), ...(front ? [z0 + 22, z0 + 48] : [z0 + 40, z0 + 120])].filter((z) => z < top - 8);
    for (const z of zs) {
      b.screw({ pos: [x0 + T / 2, front ? y0 + T : y0, z], dir: [0, front ? -1 : 1, 0], through: T, receive: T, insertion: 33, type: 'structuralScrew5', label: front ? 'post–front board (from inside)' : 'post–rear board (from inside)' });
      if (corner) b.screw({ pos: [x0 < 0 ? x0 + T : x0, y0 + T / 2, z + 9], dir: [x0 < 0 ? -1 : 1, 0, 0], through: T, receive: T, insertion: 33, type: 'structuralScrew5', label: 'post–side board (from inside)' });
    }
  };
  for (const front of [true, false]) { post(-X + T, front, true); post(X - 2 * T, front, true); if (xBar !== null) post(xBar - T / 2, front, false); }
  for (let i = 0; i < rows; i++) {
    const z = i * 145;
    for (const [name, y] of /** @type {[string, number][]} */ ([['Front board', yv], ['Rear board', ya - T]])) b.block({ name, section: '45x145', min: [-X, y, z], max: [X, y + T, z + 145] });
    for (const x of [-X, X - T]) b.block({ name: 'Side board', section: '45x145', min: [x, yv + T, z], max: [x + T, ya - T, z + 145] });
  }
  // front and rear of the ring: the top edge is bevelled to the slope, so the lid closes over the full thickness
  const long = (name, section, y) => {
    const lift = [0, 0, T * tan];
    b.part({ name, section, poly: [[-X, y, z0], [X, y, z0], [X, y, zT(y)], [-X, y, zT(y)]], n: [0, 1, 0], as: [1, 0, 0], length: L, translate: [[0, 0, 0], [0, 0, 0], lift, lift], remark: 'top edge bevelled to the slope' });
  };
  long('Upper front board', '45x70', yv); long('Upper rear board', '45x195', ya - T);
  for (const x of [-X, X - T]) b.part({ name: 'Upper side board', section: '45x195', poly: [[x, yv + T, z0], [x, ya - T, z0], [x, ya - T, zT(ya - T)], [x, yv + T, zT(yv + T)]], n: [1, 0, 0], as: [0, 1, 0], length: D - 2 * T, remark: `sawn at an angle: front ${HF}, rear ${Math.round(zT(ya - T) - z0)} mm` });
  // bar between two lids, top in the plane of the lids
  if (xBar !== null) {
    const a = yv + T, c = ya - T, hv = 70 / Math.cos(Math.atan(tan)), x0 = xBar - T / 2;
    b.part({ name: 'Middle bar', section: '45x70', poly: [[x0, a, zT(a) - hv], [x0, c, zT(c) - hv], [x0, c, zT(c)], [x0, a, zT(a)]], n: [1, 0, 0], as: [0, Math.cos(Math.atan(tan)), Math.sin(Math.atan(tan))], length: (c - a) * Math.hypot(1, tan), remark: 'ends cut plumb; both lids rest on it' });
    for (const [y, d, yr] of [[yv, 1, a], [ya, -1, c]]) for (const dz of [22, 48]) b.screw({ pos: [xBar, y, zT(yr) - dz], dir: [0, d, 0], through: T, receive: c - a, insertion: 50, type: 'structuralScrew5', label: 'board–middle bar' });
  }
}

export default {
  id: 'coldFrame', name: 'Cold frame', sv: 'Drivbänk', category: 'Garden & patio', outside: true,
  description: 'Low greenhouse for seedlings and early salad: solid walls that slope to the sun and hinged lids of polycarbonate sheet on a light frame.',
  parameters: [
    number('length', 'Length', 800, 2400, 1200, { step: 50 }), number('depth', 'Depth', 500, 1000, 750, { step: 50, hint: 'reach from the front: ≤ 800' }),
    { id: 'rows', label: 'Rows of boards under the slope', group: 'Dimensions', type: 'number', min: 1, max: 3, step: 1, defaultValue: 1, hint: '1 row for salad and seedlings, 2–3 for taller plants' },
    { id: 'opener', label: 'Lid stay', group: 'Dimensions', type: 'choice', defaultValue: 'cabinHook', options: [{ value: 'cabinHook', label: 'casement stay (by hand)' }, { value: 'automatic', label: 'automatic opener (wax cylinder)' }] },
    speciesParameter(WOOD_OUTSIDE), fixMatParameter('stainless_a2'), finishParameter('none'),
  ],
  groups: (p) => WOOD_OUTSIDE[p.material].groups,
  build(p, b) {
    const L = p.length, D = p.depth, X = L / 2, yv = -D / 2, ya = D / 2, z0 = p.rows * 145;
    const tan = (HR - HF) / (D - T), a = Math.atan(tan), ca = Math.cos(a), sa = Math.sin(a), deg = Math.round((a * 180) / Math.PI);
    const zT = (y) => z0 + HF + (y - yv - T) * tan;                                          // underside of the lids
    const nLid = L > 1250 ? 2 : 1, xBar = nLid === 2 ? 0 : null;
    walls(b, { L, D, z0, rows: p.rows, zT, tan, xBar });
    // lids: frame 28 × 45 on edge, sheet on top; 12 mm over the front, flush with the rear
    const y0 = yv - 12, Ls = (ya - y0) / ca, dir = [0, ca, sa], n = [0, -sa, ca], Q = bevelledSurface([0, y0, zT(y0)], dir, n);
    let kg = 0, span = 0;
    for (let k = 0; k < nLid; k++) {
      const x0 = nLid === 1 ? -X : k ? 2 : -X, x1 = nLid === 1 ? X : k ? X : -2, w = x1 - x0;
      b.begin('Lid', 'frame 28 × 45 on edge with a polycarbonate sheet 10 mm on top');
      const nS = Math.max(2, Math.ceil((w - 28) / 620) + 1), xs = Array.from({ length: nS }, (_, i) => x0 + (i * (w - 28)) / (nS - 1));
      span = xs[1] - xs[0];
      const rail = (name, s) => b.part({ name, section: '28x45', poly: [Q(s, x0 + 28), Q(s, x1 - 28), Q(s, x1 - 28, 45), Q(s, x0 + 28, 45)], n: dir, as: [1, 0, 0], length: w - 56 });
      rail('Lid front rail', 0); rail('Lid rear rail', Ls - 28);
      xs.forEach((x, i) => {
        const outer = i === 0 || i === nS - 1, s0 = outer ? 0 : 28, s1 = outer ? Ls : Ls - 28;
        b.part({ name: outer ? 'Lid stile' : 'Lid middle bar', section: '28x45', poly: [Q(s0, x), Q(s1, x), Q(s1, x, 45), Q(s0, x, 45)], n: [1, 0, 0], as: dir, length: s1 - s0 });
        for (const h of [13, 32]) {
          if (outer) for (const s of [14, Ls - 14]) b.screw({ pos: Q(s, i === 0 ? x0 : x1, h), dir: [i === 0 ? 1 : -1, 0, 0], through: 28, receive: w - 56, insertion: 50, type: 'structuralScrew5', label: 'lid stile–rail (+ glue)' });
          else for (const [s, d] of [[0, 1], [Ls, -1]]) b.screw({ pos: Q(s, x + 14, h), dir: dir.map((v) => d * v), through: 28, receive: s1 - s0, insertion: 50, type: 'structuralScrew5', label: 'lid rail–middle bar (+ glue)' });
        }
        b.glue(2);
      });
      const m2 = ((w + 10) * (Ls + 20)) / 1e6, xa = nLid === 1 || !k ? x0 - 10 : x0, xc = nLid === 1 || k ? x1 + 10 : x1;
      b.cladding({ name: 'Polycarbonate sheet 10 mm', poly: [Q(-20, xa, 45), Q(-20, xc, 45), Q(Ls, xc, 45), Q(Ls, xa, 45)], n, as: dir, t: SHEET, colour: '#d9ecf2', seeThrough: 0.35, kg: m2 * 1.7 });
      b.article('multiwall10', Math.ceil(m2 * 10) / 10, 'lids, channels running down the slope');
      b.article('pcProfile', Math.ceil((2 * (xc - xa)) / 100) / 10, 'U-profile on the front and rear edge of the sheet, over anti-dust tape');
      kg = m2 * 1.7 + ((2 * w + nS * Ls) * 28 * 45 * (p.material === 'treated' ? 600 : 480)) / 1e9;
      b.hardware({ id: 'pullHandle', pos: Q(0, (x0 + x1) / 2, 22.5), n: dir.map((v) => -v), as: [1, 0, 0], size: [150, 25, 4], label: 'lid handle' });
      if (p.opener === 'automatic') b.hardware({ id: 'windowOpener', pos: Q(Ls - 28, x0 + w / 4, 22.5), n: dir.map((v) => -v), as: [1, 0, 0], size: [120, 40, 30], label: 'automatic window opener', explanation: 'arm on the lid, cylinder on the rear board' });
      else b.hardware({ id: 'cabinHook', pos: Q(28, x0 + w / 4 + 40, 22.5), n: dir, as: [1, 0, 0], size: [200, 20, 4], label: 'lid stay (casement stay)', explanation: 'on the front rail of the lid, eye on the front board' });
      // hinges on the rear: one leaf on the lid rail, one on the rear board, pin in the seam
      for (const x of [x0 + 110, x1 - 110]) hinge(b, { pos: [x, ya, zT(ya)], n: [0, 1, 0], as: [1, 0, 0], hingeAxis: [1, 0, 0], explanation: 'outside on the rear board and the rear rail of the lid' });
      b.end();
    }
    b.article('sheetScrew', 1, `lids: every ± 250 mm in the frame, ${nLid} lid${nLid > 1 ? 's' : ''}`);
    const q = 0.5e-3;                                        // 25 cm of fresh snow, 0.5 kN/m²: not a whole winter
    b.bending({ name: 'Lid bar (25 cm of fresh snow)', L: Ls - 28, t: 45, w: 28, n: 1, P: 0.625 * q * span * (Ls - 28), duration: 'medium' });
    if (nLid === 2) b.bending({ name: 'Middle bar (half of both lids, 25 cm of fresh snow)', L: D - 90, t: 70, w: 45, n: 1, P: 0.625 * q * (L / 4) * 2 * (D - 90), duration: 'medium' });
    if (p.opener === 'automatic' && kg > 7) b.message('warning', `One lid weighs ± ${kg.toFixed(1)} kg; the automatic opener lifts up to 7 kg. Make the frame smaller, or use two openers per lid.`);
    b.message('info', 'Place the frame facing south, out of the wind. Open the lids on sunny days: above ± 25 °C under the sheet seedlings burn. The lids carry 25 cm of fresh snow, not a whole winter: sweep it off, or store the lids indoors until spring. Hook them down in a storm.');
    if (p.material === 'treated') b.message('info', 'Treated timber stands in the soil for years, but line the inside with plastic sheet where it touches soil for vegetables, or choose untreated spruce and expect to renew it sooner.');
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('side', [0, yv, 0], [0, ya, 0], 'h', 'lower', 0);
    b.size('side', [0, yv, 0], [0, yv, zT(yv)], 'v', 'left', 0);
    b.size('side', [0, ya, 0], [0, ya, zT(ya)], 'v', 'right', 0);
    b.text('side', [0, 0, z0 + 40], `${deg}°`);
    b.infoLine('Outside dimension', `${L} × ${D} × ${Math.round(zT(ya) + 45 + SHEET)} mm`);
    b.infoLine('Growing area', `${(((L - 90) * (D - 90)) / 1e6).toFixed(2)} m², inside height ${Math.round(zT(yv + T))}–${Math.round(zT(ya - T))} mm`);
    b.infoLine('Lids', `${nLid} × ± ${kg.toFixed(1)} kg, slope ${deg}°`);
    b.step('Cut the boards. Saw the two upper side boards at an angle and bevel the top edge of the upper front and rear board to the same slope.');
    b.step('Screw the boards on the corner posts from inside, row by row: first the front and the rear, then the sides between them.');
    if (nLid === 2) b.step('Screw the middle bar between front and rear, with its top in the plane of the side boards.');
    b.step('Glue and screw the lid frames and check that the diagonals are equal. Screw on the sheet with the UV side up and the channels down the slope; pre-drill 2 mm larger.');
    b.step('Hang the lids on the rear board, fit the handles and the stays.');
    b.step('Dig the soil loose, set the box level on it with a slab under each corner and fill it with 150–200 mm of seed compost.');
  },
};
