// Werkplaats: zaagbok (schragen-paar).
import { parseSize } from '../core/catalogue.js';
import { rad, norm } from '../core/geo.js';
import { finishParameter, number } from '../blocks/parameters.js';
import { equalBoards, ripSize } from '../blocks/distribute.js';

export const sawhorse = { // #29 / #83
  id: 'sawhorse', name: 'Sawhorse / trestle', sv: 'Sågbock', category: 'Workshop', outside: false,
  description: 'Sturdy sawhorse: two A-frames with head rail and cross rail, beam on top. Make two for a worktop or for sawing boards.',
  parameters: [
    { id: 'height', label: 'Height', group: 'Dimensions', type: 'number', unit: 'mm', min: 500, max: 900, step: 10, defaultValue: 700 },
    { id: 'length', label: 'Beam length', group: 'Dimensions', type: 'number', unit: 'mm', min: 700, max: 1500, step: 50, defaultValue: 1000 },
    { id: 'spread', label: 'Leg splay', group: 'Dimensions', type: 'number', unit: '°', min: 10, max: 25, step: 1, defaultValue: 15 },
    { id: 'count', label: 'Number of sawhorses', group: 'Dimensions', type: 'number', min: 1, max: 2, step: 1, defaultValue: 1, hint: 'cut list and purchasing apply to 1 piece; ×2 when purchasing' },
    finishParameter('none'),
  ],
  groups: () => ['structural'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const beam = '45x95', leg = '45x70', rail = '45x95';
    const { w: wp } = parseSize(leg);
    const H = p.height, L = p.length, a = rad(p.spread), ta = Math.tan(a), ca = Math.cos(a);
    const Hk = H - 95;                                      // bovenkant poten / kopregel
    const d = wp / (2 * ca), yT = d, yF = yT + Hk * ta;
    const yc = (z) => yF + (yT - yF) * (z / Hk);
    const xf = L / 2 - 120;
    for (const s of [1, -1]) {
      b.begin('A-frame', '2 legs with head rail and cross rail');
      const x0 = s > 0 ? xf - 45 : -xf;                      // poten (buitenlaag)
      const xr = s > 0 ? xf - 90 : -xf + 45;                 // regels binnen
      for (const sy of [1, -1]) {
        const poly = [[x0, sy * (yF + d), 0], [x0, sy * (yF - d), 0], [x0, sy * (yT - d), Hk], [x0, sy * (yT + d), Hk]];
        b.part({ name: 'Leg', section: leg, poly, n: [1, 0, 0], as: norm([0, sy * (yT - yF), Hk]), length: Hk / ca + wp * ta, angleA: p.spread, angleB: p.spread, remark: 'ends parallel' });
      }
      for (const [name, z0] of /** @type {[string, number][]} */ ([['End rail', Hk - 95], ['Cross rail', 0.3 * Hk]])) {
        const ext = yc(z0) + d;
        b.block({ name, section: rail, min: [xr, -ext, z0], max: [xr + 45, ext, z0 + 95] });
        for (const sy of [1, -1]) for (const dz of [-22, 22]) b.screw({ pos: [s * xf, sy * yc(z0 + 47.5 + dz), z0 + 47.5 + dz], dir: [-s, 0, 0], through: 45, receive: 45, insertion: 40, type: 'structuralScrew5', label: 'leg–rail' });
      }
      b.end();
    }
    b.block({ name: 'Beam', section: beam, chamfer: { direction: [0, 0, -1], size: 25 },  min: [-L / 2, -22.5, Hk], max: [L / 2, 22.5, H] });
    for (const s of [1, -1]) for (const dy of [0]) b.screw({ pos: [s * (xf - 67.5), dy, H], dir: [0, 0, -1], through: 95, receive: 95, insertion: 45, type: 'structuralScrew6', label: 'beam–end rail' });
    b.bending({ name: 'Beam (100 kg in the middle)', L: 2 * (xf - 67.5), t: 95, w: 45, n: 1, P: 1000 });
    b.size('front', [-L / 2, 0, H], [L / 2, 0, H], 'h', 'upper', 0);
    b.size('front', [-L / 2, 0, 0], [-L / 2, 0, H], 'v', 'left', 0);
    b.size('side', [0, -(yF + d), 0], [0, yF + d, 0], 'h', 'lower', 0);
    b.text('side', [0, -(yF + d) - 30, 100], `${p.spread}°`);
    b.infoLine('Outside dimension', `${L} × ${Math.round(2 * (yF + d))} × ${H} mm`);
    if (p.count > 1) b.infoLine('Note', 'buy everything ×2 for 2 sawhorses');
    b.step('Cut the legs with both ends parallel at the splay angle (cut one, use that as a template).');
    b.step('Make an A-frame for each side: 2 legs + end rail + cross rail (glue + 2 screws per crossing).');
    b.step('Set the beam on the head rails and screw it on from above (structural screw 6×140, countersunk so the saw does not hit it).');
  },
};

/** De ontwerpen in dit bestand (voor het register in index.js). */
// ===================================================================== afkortzaagtafel
export const mitreSawTable = { // #81
  id: 'mitreSawTable', name: 'Mitre saw table with extensions', sv: 'Kapsågsbänk', category: 'Workshop', outside: false,
  description: 'Workbench with a lowered middle section for the mitre saw, so the saw table is level with the wings left and right (long boards supported). Lower shelf for storage.',
  parameters: [number('length', 'Length', 1800, 3000, 2400), number('depth', 'Depth', 500, 750, 600), number('height', 'Working height (wings)', 850, 950, 900), number('sawHeight', 'Saw table height above the base', 60, 150, 100, { hint: 'measure your saw: base → table' }), number('sawWidth', 'Saw bay width', 450, 800, 600), finishParameter('none')],
  groups: () => ['structural'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const L = p.length, D = p.depth, H = p.height, Wz = p.sawWidth, X = L / 2, xm = Wz / 2;
    const tb = 45, zp = H - p.sawHeight;                  // bovenkant platform
    if ((X - xm) < 400) { b.message('error', 'Wings too short: make the table longer or the saw bay narrower.'); b.abort(); return; }
    const leg = '45x70', reg = '45x95', pl = '45x145';
    const yv = -D / 2, ya = D / 2;
    const legsX = [-X, -xm - 45, xm, X - 45];             // linkerkant van elke poot
    for (const x0 of legsX) for (const y0 of [yv, ya - 70]) b.block({ name: 'Leg', section: leg, min: [x0, y0, 0], max: [x0 + 45, y0 + 70, H - tb] });
    // dwarsregels (in de diepte) tussen voor- en achterpoot; bij het zaagvak een extra lagere regel binnen het vak
    for (const [i, x0] of legsX.entries()) {
      for (const [z, name] of /** @type {[number, string][]} */ ([[H - tb - 95, 'Wing cross rail'], [150, 'Lower cross rail']])) {
        b.block({ name, section: reg, min: [x0, yv + 70, z], max: [x0 + 45, ya - 70, z + 95] });
        for (const [y, d] of [[yv, 1], [ya, -1]]) b.screw({ pos: [x0 + 22.5, y, z + 47.5], dir: [0, d, 0], through: 70, receive: D - 140, insertion: 80, type: 'structuralScrew6', label: 'leg–cross rail' });
      }
      if (i === 1 || i === 2) {
        const xx = i === 1 ? x0 + 45 : x0 - 45, z = zp - tb - 95;
        b.block({ name: 'Saw bay cross rail', section: reg, min: [xx, yv, z], max: [xx + 45, ya, z + 95] });
        for (const y of [yv + 35, ya - 35]) b.screw({ pair: true, pos: [i === 1 ? xx + 45 : xx, y, z + 47.5], dir: [i === 1 ? -1 : 1, 0, 0], through: 45, receive: 45, insertion: 35, type: 'structuralScrew5', label: 'saw bay cross rail–leg' });
      }
    }
    // langsregels voor/achter onder de vleugels (stijfheid)
    for (const [a, c] of [[-X + 45, -xm - 45], [xm + 45, X - 45]]) for (const y0 of [yv, ya - 45]) {
      b.block({ name: 'Long rail', section: reg, min: [a, y0, H - tb - 95], max: [c, y0 + 45, H - tb] });
      for (const [x, d] of [[a - 45, 1], [c + 45, -1]]) for (const z of [H - tb - 70, H - tb - 25]) b.screw({ pos: [x, y0 + 22.5, z], dir: [d, 0, 0], through: 45, receive: c - a, insertion: 80, type: 'structuralScrew6', label: 'leg–long rail' });
    }
    // bladen: vleugels en verlaagd platform, planken 45×145 in de lengte
    for (const [a, c, z, name] of /** @type {[number, number, number, string][]} */ ([[-X, -xm, H - tb, 'Wing board'], [xm, X, H - tb, 'Wing board'], [-xm, xm, zp - tb, 'Platform board']])) {
      for (const [y0, y1] of equalBoards(yv, ya, 145, 3)) {
        b.block({ name, visible: 'upper', section: pl, min: [a, y0, z], max: [c, y1, z + tb], rip: ripSize(y1 - y0, 145), ripCuts: 1 });
        const xsch = name === 'Platform board' ? [a + 22.5, c - 22.5] : a < 0 ? [-X + 22.5, -xm - 22.5] : [xm + 22.5, X - 22.5];
        for (const x of xsch) for (const dx of [-11, 11]) b.screw({ fromRear: true, pos: [x + dx, Math.min(Math.max((y0 + y1) / 2, yv + 70 + 12), ya - 70 - 12), z + tb], dir: [0, 0, -1], through: tb, receive: 95, insertion: 50, type: 'structuralScrew5', label: 'board–cross rail' });
      }
    }
    // onderplank over de hele lengte
    for (const [y0, y1] of equalBoards(yv + 70, ya - 70, 145, 10)) {
      // onderplanken liggen op de onderste dwarsregels (tot over de regels heen)
      for (const [a, c] of [[-X, -xm], [xm, X]]) {
        b.block({ name: 'Lower shelf', visible: 'upper', section: pl, min: [a, y0, 245], max: [c, y1, 290], rip: ripSize(y1 - y0, 145), ripCuts: 1 });
        for (const x of [a + 22.5, c - 22.5]) for (const dy of (y1 - y0 >= 70 ? [-0.25, 0.25] : [0])) b.screw({ fromRear: true, pos: [x, (y0 + y1) / 2 + dy * (y1 - y0), 290], dir: [0, 0, -1], through: 45, receive: 95, insertion: 50, type: 'structuralScrew5', label: 'lower shelf–cross rail' });
      }
    }
    b.bending({ name: 'Wing board (board + leaning 40 kg)', L: X - xm - 45, t: tb, w: 145, n: 2, P: 400 });
    b.bending({ name: 'Platform board (saw 25 kg)', L: Wz, t: tb, w: 145, n: 2, P: 250 });
    b.message('info', `Fix the saw to the platform with 4 screws; the saw table then comes out exactly at ${H} mm, level with the wings. A fence with a measuring tape on one wing finishes it off.`);
    b.size('front', [-X, 0, H], [X, 0, H], 'h', 'upper', 0);
    b.size('front', [-xm, 0, zp], [xm, 0, zp], 'h', 'upper', 1);
    b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
    b.size('front', [xm, 0, zp], [xm, 0, H], 'v', 'right', 0);
    b.infoLine('Saw bay', `${Wz} mm wide, ${p.sawHeight} mm lowered`);
    b.step('Cut the legs, rails and boards (cut-list). Measure your mitre saw first: height from the base to the saw table.');
    b.step('Make four leg pairs with cross rails (at the saw bay also the lower cross rail) and join them with the long rails.');
    b.step('Screw the wing boards and platform boards onto the cross rails; lay the lower shelf boards.');
    b.step('Fix the saw, check with a straightedge that saw table and wings are level (shim if necessary).');
  },
};

/** De ontwerpen in dit bestand (voor het register in index.js). */

export const designs = [sawhorse, mitreSawTable];
