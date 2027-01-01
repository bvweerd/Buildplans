// Welded things for the garden: firewood rack, rose arch, obelisk for climbers, planter in a steel frame, boot scraper, hay rack.
import { footing, postConcrete } from '../../blocks/groundPost.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { FOOT, bar, beamOf, choice, evenly, feet, floorScrew, mitredFrame, paintParameter, tubeParameter, tubeSize, wallScrew, weldingDone } from '../../blocks/steelFrame.js';
import { E_STEEL } from '../../core/steel.js';

const STEEL = () => ['steelTube', 'steelFlat', 'steelRod'];
const base = { outside: true, welded: true, category: 'Yard & outdoor living', groups: STEEL, fixMat: () => 'hotDipGalvanised' };
const sizeLine = (b, l, w, h) => b.infoLine('Outside dimension (L × W × H)', `${Math.round(l)} × ${Math.round(w)} × ${Math.round(h)} mm`);
const paintStep = (b) => b.step('Take off the mill scale, grind, degrease and prime on the same day; then two coats of metal paint. Touch up every scratch: rust starts there.');

// ---------- firewood rack ----------
/** @type {import('../../types').Design} */
export const weldedFirewoodRack = {
  ...base, id: 'weldedFirewoodRack', name: 'Firewood rack of steel tube', sv: 'Vedställ av stålrör',
  description: 'Two closed steel frames with rails between them that keep a stack of firewood upright and off the ground, against a wall under the eaves. You need to be able to weld.',
  parameters: [number('length', 'Length', 800, 2800, 1600), number('height', 'Height', 800, 1800, 1300), number('depth', 'Depth', 280, 450, 320), tubeParameter('40x40x2', ['40x40x2', '40x40x3', '50x50x3']), paintParameter(true)],
  build(p, b) {
    const T = tubeSize(p.tube).t, X = p.length / 2, Y = p.depth / 2, H = p.height, xi = X - T, yi = Y - T, st = beamOf(b, p.tube), zr = FOOT + T / 2;
    for (const e of [-1, 1]) {
      b.begin('End frame', 'four mitred tubes, welded all round; check that both diagonals are equal');
      const P = (y, z) => [e * X, y, z];
      mitredFrame(b, { pts: [P(-Y, FOOT), P(-Y, H), P(Y, H), P(Y, FOOT)], n: [-e, 0, 0], section: p.tube, names: ['Post', 'Top rail', 'Post', 'Floor rail'], label: 'corner of the end frame' });
      b.end();
    }
    for (const y of [-1, 1]) bar(b, { name: 'Bottom rail', section: p.tube, p: [-xi, y * (Y - T / 2), zr], q: [xi, y * (Y - T / 2), zr], n: [0, 0, 1], weld: 'pq', label: 'bottom rail–end frame' });
    const cross = evenly(-xi, xi, 700).slice(1, -1);
    for (const x of cross) bar(b, { name: 'Cross rail', section: p.tube, p: [x, -yi, zr], q: [x, yi, zr], n: [0, 0, 1], weld: 'pq', label: 'cross rail–bottom rail' });
    bar(b, { name: 'Rear rail', section: p.tube, p: [-xi, Y - T / 2, H - T / 2], q: [xi, Y - T / 2, H - T / 2], n: [0, 0, 1], weld: 'pq', label: 'rear rail–end frame' });
    // a piece of tube behind the rear rail keeps the whole rack, and so the wood, off the wall
    for (const x of [-xi + 120, xi - 120]) {
      bar(b, { name: 'Wall spacer', section: p.tube, p: [x, Y, H - T / 2], q: [x, Y + AIRGAP, H - T / 2], n: [0, 0, 1], weld: 'p', label: 'wall spacer–rear rail' });
      wallScrew(b, { pos: [x, yi, H - T / 2], dir: [0, 1, 0], through: T, id: 'wallScrew200', label: 'wall screw 6 × 200 through the spacer' });
    }
    feet(b, [-X + T / 2, ...cross, X - T / 2].flatMap((x) => [[x, -Y + T / 2, FOOT], [x, Y - T / 2, FOOT]]), { size: T, outside: true });
    // stacked split wood: ± 450 kg/m³; a third of its weight pushes sideways at the bottom, nothing at the top
    const h = H - T, g = 450 * 9.81e-9, bay = xi * 2 / (cross.length + 1), push = 0.33 * g * h * h * p.depth / 2;
    b.bending({ name: 'Bottom rail (full of firewood)', L: bay, P: 0.625 * g * h * p.depth / 2 * bay, ...st });
    const I = st.tube.I, d = (push / 2) * h ** 3 / (15 * E_STEEL * I), sigma = (1.5 * 0.83 * (push / 2) * h / 3) / st.tube.W;
    b.steelCase({ name: 'Post (firewood leaning against it)', L: h, kind: 'cantilever', P: push, n: 2, deflection: d, max: h / 100, sigma, fmd: st.fmd, ok: sigma <= st.fmd && d <= h / 100 });
    b.size('front', [-X, 0, H], [X, 0, H], 'h', 'upper', 0); b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0); b.size('side', [0, -Y, H], [0, Y, H], 'h', 'upper', 0);
    sizeLine(b, p.length, p.depth, H);
    b.infoLine('Firewood', `${((2 * xi) * h * p.depth * 1e-9).toFixed(2)} m³ stacked, ± ${Math.round(2 * xi * h * p.depth * 450e-9)} kg`);
    b.message('info', 'Screw the rack to the wall through the rear rail: a high, narrow stack falls over. The two spacers keep 50 mm of air behind it; wood against a house wall draws damp and insects.');
    weldingDone(b, p, { outside: true, timber: false });
    b.step('Weld the two end frames flat on the floor, then the bottom rails, the cross rails and the rear rail between them, and the two spacers behind the rear rail. Check that both end frames stand plumb and parallel.');
    paintStep(b);
    b.step('Stand the rack level on paving or tiles with its spacers against the wall, and screw it to the wall through them. Stack the wood with the bark up.');
  },
};

const AIRGAP = 50;                                             // between the wood and the wall

// ---------- rose arch ----------
/** @type {import('../../types').Design} */
export const steelRoseArch = {
  ...base, id: 'steelRoseArch', name: 'Rose arch of steel tube', sv: 'Rosenbåge av stålrör',
  description: 'Slender arch over a garden path with rungs for roses or clematis, its legs set in concrete. The curve is made of straight pieces with mitred corners: no bending machine needed. You need to be able to weld.',
  parameters: [number('width', 'Clear width', 900, 1800, 1200), number('height', 'Clear height', 2000, 2400, 2100), number('depth', 'Depth', 300, 800, 500),
    choice('shape', 'Shape', 'Layout', 'arch', [['arch', 'Arch of straight pieces'], ['point', 'Point']]), tubeParameter('40x40x2', ['40x40x2', '40x40x3']), paintParameter(true)],
  build(p, b) {
    const T = tubeSize(p.tube).t, X = p.width / 2 + T, H = p.height + T, Y = p.depth / 2, DG = 400, rise = p.shape === 'arch' ? X * 0.75 : X * 0.8, zs = H - rise;
    // half ellipse in five straight pieces, or two pieces to a point
    const top = p.shape === 'arch' ? [180, 144, 108, 72, 36, 0].map((a) => [X * Math.cos((a * Math.PI) / 180), zs + (rise / Math.sin((72 * Math.PI) / 180)) * Math.sin((a * Math.PI) / 180)]) : [[-X, zs], [0, H], [X, zs]];
    const line = [[-X, -DG], ...top, [X, -DG]], names = line.slice(1).map((_, i, all) => (i === 0 || i === all.length - 1 ? 'Post' : 'Arch piece'));
    let inner = [];
    for (const s of [-1, 1]) {
      b.begin('Arch', 'posts and arch pieces mitred to one flat frame; check it on a full-size drawing on the floor');
      inner = mitredFrame(b, { pts: line.map(([x, z]) => [x, s * Y, z]), n: [0, -s, 0], section: p.tube, closed: false, names, label: 'corner of the arch' }).inner;
      b.end();
    }
    const yi = Y - T, rung = (x, z, n) => bar(b, { name: 'Rung', section: '12x12', p: [x, -yi, z], q: [x, yi, z], n, weld: 'pq', a: 3, label: 'rung–arch' });
    for (const s of [-1, 1]) for (const z of evenly(250, zs - 60, 260)) rung(s * (X - T / 2), z, [0, 0, 1]);
    for (let i = 1; i + 2 < line.length; i++) {
      const [a, c] = [line[i], line[i + 1]].map((q, k) => [(q[0] + inner[i + k][0]) / 2, (q[1] + inner[i + k][2]) / 2]), L = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(L / 260));
      for (let k = 0; k < n; k++) { const f = (k + 0.5) / n; rung(a[0] + f * (c[0] - a[0]), a[1] + f * (c[1] - a[1]), [c[0] - a[0], 0, c[1] - a[1]]); }
    }
    for (const x of [-1, 1]) for (const y of [-1, 1]) footing(b, { x: x * (X - T / 2), y: y * (Y - T / 2), dg: DG + 20, r: 100 });
    postConcrete(b, 4, { dg: DG + 20, r: 100, size: p.tube });
    // wind on a full-grown arch: 0.5 kN/m² on half its face, carried by four posts from the ground
    const F = 0.5e-3 * 0.5 * (2 * X * rise * 0.8 + 2 * T * 2 * zs), st = beamOf(b, p.tube);
    b.bending({ name: 'Post (wind on the overgrown arch)', L: H * 0.7, P: F, n: 4, kind: 'cantilever', ...st });
    b.size('front', [-X, 0, H], [X, 0, H], 'h', 'upper', 0); b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0); b.size('front', [-X, 0, 0], [-X, 0, zs], 'v', 'left', 1);
    b.size('front', [X, 0, -DG], [X, 0, 0], 'v', 'right', 0); b.size('side', [0, -Y, H], [0, Y, H], 'h', 'upper', 0);
    sizeLine(b, 2 * X, p.depth, H);
    b.infoLine('Clear opening', `${p.width} × ${p.height} mm`);
    weldingDone(b, p, { outside: true, timber: false });
    b.step('Draw one arch full size on the floor or a sheet, lay the tubes on it and tack all corners. Make the second arch on top of the first, so they are the same.');
    b.step('Stand both arches parallel, weld the rungs between them from the bottom up, and check that the legs stay parallel.');
    paintStep(b);
    b.step(`Dig four holes of ${DG + 100} mm, put gravel at the bottom, prop the arch plumb and fill with concrete. Let it harden for a week before you tie up the plants.`);
  },
};

// ---------- obelisk for climbers ----------
/** @type {import('../../types').Design} */
export const plantSupports = {
  ...base, id: 'plantSupports', name: 'Steel obelisk for climbing plants', sv: 'Växtstöd, obelisk av rundjärn',
  description: 'Tall pyramid of round bar for sweet peas, beans or clematis, simply pushed into the soil. A good first welding job. You need to be able to weld.',
  parameters: [number('base', 'Width at the bottom', 250, 500, 350), number('height', 'Height above the ground', 900, 2000, 1500), { id: 'hoops', label: 'Number of hoops', group: 'Layout', type: 'number', min: 2, max: 6, step: 1, defaultValue: 4 }, choice('steelFinish', 'Finish of the steel', 'Material', 'bare', [['bare', 'Bare: rusts brown'], ['blackPaint', 'Primer + black metal paint']])],
  build(p, b) {
    const B = p.base / 2 - 6, H = p.height, DG = 250, zt = H - 5, g = 14, half = (z) => B - ((B - g) * z) / zt, R = 6;
    for (const x of [-1, 1]) for (const y of [-1, 1]) {
      const c = (/** @type {number} */ z) => [x * half(z), y * half(z), z];
      bar(b, { name: 'Leg', section: '12x12', p: c(-DG), q: c(zt - 0.6), n: [0, 1, (y * (B - g)) / zt], cutQ: [0, 0, 1], remark: 'grind the lower end to a point' });
      b.weld({ points: [[x * g - 6, y * g, zt], [x * g + 6, y * g, zt]], a: 3, label: 'leg–top plate' });
    }
    bar(b, { name: 'Top plate', section: '5x40', p: [-20, 0, zt + 2.5], q: [20, 0, zt + 2.5], n: [0, 0, 1], remark: 'round the corners' });
    for (const z of evenly(120, H * 0.86, (H * 0.86 - 120) / (p.hoops - 1) + 0.01, p.hoops - 1)) for (const s of [-1, 1]) {
      // one pair lies on the outside of the legs, the other pair just above it
      const c1 = half(z - R) + R + 0.2, c2 = half(z + 13 - R) + R + 0.2;
      bar(b, { name: 'Hoop rod', section: '12x12', p: [-c1 - 14, s * (c1 + R), z], q: [c1 + 14, s * (c1 + R), z], n: [0, 0, 1] });
      bar(b, { name: 'Hoop rod', section: '12x12', p: [s * (c2 + R), -c2 - 14, z + 13], q: [s * (c2 + R), c2 + 14, z + 13], n: [0, 0, 1] });
      for (const e of [-1, 1]) {
        b.weld({ points: [[e * (c1 - R) - 5, s * c1, z - 5], [e * (c1 - R) + 5, s * c1, z - 5]], a: 3, label: 'hoop–leg' });
        b.weld({ points: [[s * c2, e * (c2 - R) - 5, z + 8], [s * c2, e * (c2 - R) + 5, z + 8]], a: 3, label: 'hoop–leg' });
      }
    }
    b.size('front', [-p.base / 2, 0, 0], [p.base / 2, 0, 0], 'h', 'lower', 0); b.size('front', [-p.base / 2, 0, 0], [-p.base / 2, 0, H], 'v', 'left', 0); b.size('front', [B, 0, -DG], [B, 0, 0], 'v', 'right', 0);
    sizeLine(b, p.base, p.base, H);
    b.infoLine('In the soil', `${DG} mm`);
    b.message('info', 'Grind the ends of all rods round: they are at eye height when you bend over the plants.');
    weldingDone(b, p, { timber: false });
    b.step('Make two flat ladders first: two legs with their hoop rods. Check them against each other.');
    b.step('Stand the ladders opposite each other, weld the other hoop rods just above the first ones, and the plate on top.');
    b.step('Push the obelisk into loose soil, or drive four holes with a bar first. Tie the plants loosely.');
  },
};

// ---------- planter in a steel frame ----------
/** @type {import('../../types').Design} */
export const steelPlanter = {
  ...base, id: 'steelPlanter', name: 'Planter in a welded steel frame', sv: 'Planteringslåda i stålram',
  description: 'Slim steel frame with treated boards inside, a wide timber rim and a liner, for a terrace or beside the front door. You need to be able to weld.',
  parameters: [number('length', 'Length', 500, 1800, 1000), number('width', 'Width', 350, 600, 420), number('height', 'Height', 350, 700, 500), tubeParameter('40x40x2', ['40x40x2', '40x40x3']), paintParameter(true), finishParameter('none')],
  groups: () => ['pressureTreated', 'deckingBoards', 'steelTube', 'steelFlat'],
  build(p, b) {
    const T = tubeSize(p.tube).t, t = 28, tr = 28, X = p.length / 2, Y = p.width / 2, zt = p.height - tr, z0 = FOOT;
    const flat = (z) => [[-X, -Y, z], [X, -Y, z], [X, Y, z], [-X, Y, z]], ring = (z, name) => mitredFrame(b, { pts: flat(z), n: [0, 0, 1], section: p.tube, names: [`Long ${name}`, `Short ${name}`, `Long ${name}`, `Short ${name}`], label: 'corner of the frame', flush: () => [2] });
    const xi = X - T, yi = Y - T, zb = z0 + T, F = 5, xo = xi - F, yo = yi - F;
    b.begin('Bottom frame', 'mitred frame with bars that carry the bottom boards');
    ring(z0, 'bottom rail');
    const bars = evenly(-xi + 30, xi - 30, 400);
    for (const x of bars) bar(b, { name: 'Bottom bar', section: '8x50', p: [x, -yi, zb - 4], q: [x, yi, zb - 4], n: [0, 0, 1], weld: 'pq', a: 3, label: 'bottom bar–frame', flush: [2] });
    b.end();
    b.begin('Top frame', 'mitred frame, the same size as the bottom one');
    ring(zt - T, 'top rail');
    b.end();
    for (const x of [-1, 1]) for (const y of [-1, 1]) bar(b, { name: 'Post', section: p.tube, p: [x * (X - T / 2), y * (Y - T / 2), zb], q: [x * (X - T / 2), y * (Y - T / 2), zt - T], n: [1, 0, 0], weld: 'pq', label: 'post–frame' });
    // flat bars that the wall boards are screwed to; flush with the inside of the frame
    const xs = evenly(-xi + 60, xi - 60, 500), ys = evenly(-yi + 45, yi - 45, 500), za = zb, zc = zt - T;
    for (const s of [-1, 1]) {
      for (const x of xs) bar(b, { name: 'Wall bar', section: '5x40', p: [x, s * (yi + F / 2), za], q: [x, s * (yi + F / 2), zc], n: [0, 1, 0], weld: 'pq', a: 3, label: 'wall bar–frame', sides: [0, 2] });
      for (const y of ys) bar(b, { name: 'Wall bar', section: '5x40', p: [s * (xi + F / 2), y, za], q: [s * (xi + F / 2), y, zc], n: [1, 0, 0], weld: 'pq', a: 3, label: 'wall bar–frame', sides: [0, 2] });
    }
    // bottom boards along X on the bars, wall boards standing on them up to the top of the frame
    const rip = (a, c, w) => { const n = Math.ceil((c - a) / w - 1e-6), r = (c - a) / n; return Array.from({ length: n }, (_, i) => [a + i * r, a + (i + 1) * r]); };
    const dim = (r, w) => (r < w - 0.01 ? { rip: r } : {});
    for (const [a, c] of rip(-yi + 1, yi - 1, 120)) {
      b.block({ name: 'Bottom board', section: '28x120', min: [-xi + 1, a + 2, zb], max: [xi - 1, c - 2, zb + t], ...dim(c - a - 4, 120) });
      for (const x of bars) for (const y of c - a >= 74 ? [a + 22, c - 22] : [(a + c) / 2]) b.screw({ pos: [x, y, zb - 8], dir: [0, 0, 1], through: 8, receive: t, insertion: 22, type: 'facadeScrew', label: 'bottom bar–bottom board (from below)' });
    }
    const zw = zb + t;
    for (const [a, c] of rip(zw, zt, 120)) for (const s of [-1, 1]) {
      const yb = s > 0 ? [yi - t, yi] : [-yi, -yi + t], xb = s > 0 ? [xi - t, xi] : [-xi, -xi + t], h = c - a, zz = h >= 70 ? [a + 0.22 * h, c - 0.22 * h] : [(a + c) / 2];
      const free = zz.map((z) => Math.min(z, zc - 12));
      b.block({ name: 'Long wall board', section: '28x120', min: [-xi, yb[0], a], max: [xi, yb[1], c], ...dim(h, 120) });
      b.block({ name: 'Short wall board', section: '28x120', min: [xb[0], -yi + t, a], max: [xb[1], yi - t, c], ...dim(h, 120) });
      for (const z of new Set(free)) {
        for (const x of xs) b.screw({ pos: [x, s * (yi + F), z], dir: [0, -s, 0], through: F, receive: t, insertion: 22, type: 'facadeScrew', label: 'wall bar–long wall board' });
        for (const y of ys) b.screw({ pos: [s * (xi + F), y, z], dir: [-s, 0, 0], through: F, receive: t, insertion: 22, type: 'facadeScrew', label: 'wall bar–short wall board' });
      }
    }
    // rim: mitred boards over the frame and the wall
    const o = 12, ob = 120, Xo = X + o, Yo = Y + o;
    for (const s of [-1, 1]) {
      b.part({ name: 'Rim board, long', section: '28x120', poly: [[-Xo, s * Yo, zt], [Xo, s * Yo, zt], [Xo - ob, s * (Yo - ob), zt], [-Xo + ob, s * (Yo - ob), zt]], n: [0, 0, 1], as: [1, 0, 0], length: 2 * Xo, angleA: 45, angleB: 45, visible: 'upper' });
      b.part({ name: 'Rim board, short', section: '28x120', poly: [[s * Xo, -Yo, zt], [s * Xo, Yo, zt], [s * (Xo - ob), Yo - ob, zt], [s * (Xo - ob), -Yo + ob, zt]], n: [0, 0, 1], as: [0, 1, 0], length: 2 * Yo, angleA: 45, angleB: 45, visible: 'upper' });
      const wall = tubeSize(p.tube).s, up = (x, y, name) => b.screw({ pos: [x, y, zt - wall], dir: [0, 0, 1], through: wall, receive: tr, insertion: 22, type: 'facadeScrew', label: `top rail–${name} (from below, hole Ø12 in the lower wall)` });
      for (const x of evenly(-xi + 15, xi - 15, 450)) up(x, s * (Y - T / 2), 'rim board, long');
      for (const y of [-yi + 15, yi - 15]) up(s * (X - T / 2), y, 'rim board, short');
    }
    // liner in one piece
    const li = (poly, n, as) => b.cladding({ name: 'EPDM liner', poly, n, as, t: 1.2, colour: '#2a2a2a', kg: 0 }), a = xi - t, c = yi - t;
    for (const s of [-1, 1]) {
      li([[-a, s * c, zw], [a, s * c, zw], [a, s * c, zt], [-a, s * c, zt]], [0, -s, 0], [1, 0, 0]);
      li([[s * a, -c, zw], [s * a, c, zw], [s * a, c, zt], [s * a, -c, zt]], [-s, 0, 0], [0, 1, 0]);
    }
    li([[-a, -c, zw], [a, -c, zw], [a, c, zw], [-a, c, zw]], [0, 0, 1], [1, 0, 0]);
    const lL = 2 * a + 2 * (zt - zw + 45), lW = 2 * c + 2 * (zt - zw + 45);
    b.article('epdm', Math.ceil(lL * lW * 1e-5) / 10, 'planter liner, 1 piece to size');
    b.article('roofingNail', 1, 'roofing nails every 150 mm through the liner into the top of the wall boards, under the rim');
    for (const x of evenly(-a + 90, a - 90, 250)) b.hole({ pos: [x, 6, zw + 1.2], dir: [0, 0, -1], d: 10, L: t + 1.2, label: 'drain hole Ø10 in liner and bottom' });
    const supports = evenly(-X + T / 2, X - T / 2, 700), st = beamOf(b, p.tube), kg = 4 * a * c * (zt - zw) * 1.7e-6, bay = supports[1] - supports[0];
    feet(b, supports.flatMap((x) => [[x, -Y + T / 2, FOOT], [x, Y - T / 2, FOOT]]), { size: T, outside: true });
    b.bending({ name: 'Bottom rail (wet soil)', L: bay, P: 0.625 * kg * 9.81 * bay / (2 * X) / 2, consequence: 'high', ...st });
    b.size('front', [-Xo, 0, p.height], [Xo, 0, p.height], 'h', 'upper', 0); b.size('front', [-Xo, 0, 0], [-Xo, 0, p.height], 'v', 'left', 0); b.size('side', [0, -Yo, p.height], [0, Yo, p.height], 'h', 'upper', 0);
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);

    sizeLine(b, 2 * Xo, 2 * Yo, p.height);
    b.infoLine('Soil', `± ${Math.round(4 * a * c * (zt - zw) * 1e-6)} litres, ± ${Math.round(kg)} kg when wet`);
    b.infoLine('Liner', `EPDM 1.14 mm in 1 piece ${Math.round(lL)} × ${Math.round(lW)} mm: bottom and walls, corners folded (do not cut)`);
    b.message('info', 'Put it in its place before you fill it: with wet soil it cannot be moved. A balcony carries at most what the owner of the building allows.');
    weldingDone(b, p, { outside: true });
    b.step('Weld the bottom frame with its bars and the top frame flat on the floor. Join them with the four posts, check square, and weld the wall bars in, their inside flush with the frame.');
    paintStep(b);
    b.step('Screw the bottom boards from below, then the wall boards through the bars from outside.');
    b.step('Lay the liner in one piece with folded corners, nail it on top of the wall boards every 150 mm and cut it off. Drill the drain holes Ø10 from above through the liner and the bottom boards. Screw the rim from below through the top rail.');
  },
};

// ---------- boot scraper ----------
/** @type {import('../../types').Design} */
export const bootScraper = {
  ...base, id: 'bootScraper', name: 'Boot scraper with brushes', sv: 'Skoskrapa med borstar',
  description: 'Steel blade for the worst mud and three stiff brushes for the rest, bolted down beside the door. Made of offcuts of flat bar. You need to be able to weld.',
  parameters: [number('width', 'Clear width for the boot', 140, 200, 160), number('height', 'Height', 130, 180, 150), choice('steelFinish', 'Finish of the steel', 'Material', 'blackPaint', [['blackPaint', 'Primer + black metal paint'], ['bare', 'Bare: rusts brown']])],
  build(p, b) {
    const BR = 45, X = p.width / 2 + BR, t = 10, H = p.height, xf = X + t, D = 200;
    // two foot bars right through with the anchors outside; the sides stand on them
    b.begin('Base', 'two bars side by side with the anchor holes outside the sides');
    for (const s of [-1, 1]) bar(b, { name: 'Foot bar', section: '10x100', p: [-xf - 50, s * 50, t / 2], q: [xf + 50, s * 50, t / 2], n: [0, 0, 1], remark: 'drill a hole Ø11 at 22 mm from both ends' });
    b.weld({ points: [[-xf - 50, 0, t], [xf + 50, 0, t]], a: 3, label: 'seam of the base' });
    b.end();
    for (const e of [-1, 1]) {
      for (const s of [-1, 1]) bar(b, { name: 'Side bar', section: '10x100', p: [e * (X + t / 2), s * 50, t], q: [e * (X + t / 2), s * 50, H], n: [1, 0, 0], weld: 'p', a: 3, label: 'side–base', remark: 'round the top corner' });
      b.weld({ points: [[e * xf, 0, t], [e * xf, 0, H]], a: 3, label: 'seam of the side' });
      for (const s of [-1, 1]) floorScrew(b, { pos: [e * (xf + 28), s * 50, t], through: t });
    }
    bar(b, { name: 'Scraper blade', section: '5x40', p: [-X, -D / 2 + 10, H - 24], q: [X, -D / 2 + 10, H - 24], n: [0, 1, 0], weld: 'pq', a: 3, label: 'blade–side', remark: 'grind the top edge straight, not sharp' });
    const brush = (pos, n, as) => b.hardware({ id: 'scrubBrush', pos, n, as, size: [D - 50, 55, BR - 5], colour: '#c9a56b', label: 'scrubbing brush', explanation: 'screwed on from the other side through two holes Ø5' });
    brush([0, 20, t], [0, 0, 1], [0, 1, 0]);
    for (const e of [-1, 1]) brush([e * X, 20, H - 36], [-e, 0, 0], [0, 1, 0]);
    b.size('front', [-X, 0, H], [X, 0, H], 'h', 'upper', 0); b.size('front', [-xf - 50, 0, 0], [xf + 50, 0, 0], 'h', 'lower', 0); b.size('front', [-xf - 50, 0, 0], [-xf - 50, 0, H], 'v', 'left', 0); b.size('side', [0, -D / 2, 0], [0, D / 2, 0], 'h', 'lower', 0);
    sizeLine(b, 2 * xf + 100, D, H);
    b.message('info', 'Put it beside the walking line, not in it, and grind all edges round: a low steel edge is easy to trip over in the dark.');
    weldingDone(b, p, { timber: false });
    b.step('Weld the bars of the base and of each side together, grind the seams flat, and weld the sides upright on the base with a square.');
    b.step('Weld the blade between the sides, grind and paint. Screw the brushes on last; they wear out and can be replaced.');
  },
};

// ---------- hay rack ----------
/** @type {import('../../types').Design} */
export const steelHayRack = {
  ...base, id: 'steelHayRack', name: 'Steel hay rack for the wall', sv: 'Höhäck av stål för vägg', category: 'Animals',
  description: 'Sloping rack of round bar that sheep, goats, ponies or horses cannot chew through, screwed to the wall of a stable or shelter. You need to be able to weld.',
  parameters: [number('length', 'Length', 600, 2000, 1000), number('height', 'Height', 450, 700, 550), number('depth', 'Depth at the top', 250, 400, 320), choice('animal', 'For', 'Layout', 'sheep', [['sheep', 'Sheep and goats (gap 50 mm)'], ['horse', 'Horses and ponies (gap 45 mm)']]), tubeParameter('30x30x1.5', ['30x30x1.5', '40x40x1.5', '40x40x2']), paintParameter(true)],
  build(p, b) {
    const T = tubeSize(p.tube).t, X = p.length / 2, H = p.height, D = p.depth, gap = p.animal === 'horse' ? 45 : 50, xi = X - T / 2;
    const yb = -T / 2, yt = -D + T / 2;
    bar(b, { name: 'Bottom rail', section: p.tube, p: [-X, yb, T / 2], q: [X, yb, T / 2], n: [0, 0, 1] });
    bar(b, { name: 'Top rail', section: p.tube, p: [-X, yt, H - T / 2], q: [X, yt, H - T / 2], n: [0, 0, 1] });
    const rods = evenly(-X + 12, X - 12, gap + 12);
    for (const x of rods) bar(b, { name: 'Rod', section: '12x12', p: [x, yb, T], q: [x, yt, H - T], n: [1, 0, 0], cutP: [0, 0, 1], cutQ: [0, 0, 1], weld: 'pq', a: 2, label: 'rod–rail' });
    // wall bars between the rods (they start on the same rail), with an arm to the top rail
    const free = (x) => { const g = rods.slice(1).map((r, i) => (r + rods[i]) / 2).slice(1, -1); return g.reduce((m, q) => (Math.abs(q - x) < Math.abs(m - x) ? q : m)); };
    const at = evenly(-xi + 60, xi - 60, 700).map(free);
    for (const x of at) {
      bar(b, { name: 'Wall bar', section: '8x50', p: [x, -4, T], q: [x, -4, H + 40], n: [0, 1, 0], weld: 'p', a: 3, label: 'wall bar–bottom rail', sides: [0], remark: 'drill two holes Ø9' });
      bar(b, { name: 'Arm', section: T < 40 ? '5x30' : '5x40', p: [x, -8, H - T / 2], q: [x, -D + T, H - T / 2], n: [1, 0, 0], weld: 'pq', a: 3, label: 'arm', sides: [0, 2] });
      for (const z of [T + 60, H + 22]) wallScrew(b, { pos: [x, -8, z], dir: [0, 1, 0], through: 8 });
    }
    // ends: an upright strip at the wall and rods from it to the front, as close together as those in front: no muzzle, hoof or halter gets in
    const rise = evenly(T - 6, H - T + 6, gap + 12).slice(1, -1);
    for (const e of [-1, 1]) {
      const x = e * (X - 15);
      bar(b, { name: 'End strip', section: '5x30', p: [x, -2.5, T], q: [x, -2.5, rise[rise.length - 1] + 6], n: [0, 1, 0], weld: 'p', a: 2, label: 'end strip–bottom rail', sides: [0] });
      for (const z of rise) {
        const U = [0, yt - yb, H - 2 * T], uz = U[2] / Math.hypot(U[1], U[2]), y = yb + ((yt - yb) * (z - T)) / (H - 2 * T), xr = e * (X - 12);
        bar(b, { name: 'End rod', section: '12x12', p: [xr, -5, z], q: [xr, y + 6 / uz, z], n: [1, 0, 0], cutQ: [0, U[2], -U[1]], weld: 'pq', a: 2, label: 'end rod–rod and strip' });
      }
    }
    const st = beamOf(b, p.tube);
    b.bending({ name: 'Top rail (an animal of 80 kg leaning on it)', L: at[1] - at[0], P: 800, ...st });
    b.size('front', [-X, 0, H], [X, 0, H], 'h', 'upper', 0); b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0); b.size('side', [0, -D, H], [0, 0, H], 'h', 'upper', 0);
    sizeLine(b, p.length, D, H + 40);
    b.infoLine('Gap between the rods', `${Math.round(rods[1] - rods[0] - 12)} mm in front, ${Math.round(rise[1] - rise[0] - 12)} mm in the ends`);
    b.infoLine('Height on the wall', p.animal === 'horse' ? 'bottom at the height of the withers minus 300 mm, so no hoof gets in' : 'bottom at ± 500 mm for sheep and goats');
    b.message('info', 'No sharp ends and no gap that a hoof, head or halter can get stuck in. Never leave a head collar on at the rack.');
    weldingDone(b, p, { outside: true, timber: false });
    b.step('Lay the two rails parallel at the right distance, tack the outer rods, check both diagonals and weld the others in with a spacer.');
    b.step('Weld the wall bars and their arms on it, then the strip at both ends and the short rods between it and the front, with the same spacer. Close the ends of both rails with a small plate and grind everything round.');
    paintStep(b);
    b.step('Screw the rack to the studs or a masonry wall with a screw in every hole; hang on it with your full weight before the animals do.');
  },
};
