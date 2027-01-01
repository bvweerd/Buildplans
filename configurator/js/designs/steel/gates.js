// Garden gate and field gate on a welded steel frame: the mitred corners keep the leaf square, so it needs no timber braces.
import { digIn, footing, groundPost, postConcrete, stopLath } from '../../blocks/groundPost.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { bar, beamOf, choice, evenly, mitredFrame, paintParameter, tubeParameter, tubeSize, weldingDone } from '../../blocks/steelFrame.js';

const base = { outside: true, welded: true, category: 'Decks, fences & paths', fixMat: () => 'hotDipGalvanised' };
const side = { ...choice('hingeSide', 'Hinges', 'Layout', 'left', [['left', 'left'], ['right', 'right']]) };
const CLEAR = 60;
const paint = (b) => b.step('Grind, degrease and prime on the same day, then two coats of metal paint; drill a drain hole of 6 mm at both ends of the bottom rail. Touch up every scratch.');

// ---------- garden gate ----------
const FILL = { closed: { section: '28x120', gap: 8 }, open: { section: '28x70', gap: 45 } }, PT = 50;

/** @type {import('../../types').Design} */
export const steelGardenGate = {
  ...base, id: 'steelGardenGate', name: 'Garden gate on a steel frame', sv: 'Trädgårdsgrind med stålram',
  description: 'Slim steel gate that does not sag, filled with treated boards or round bars, on steel posts in concrete. You need to be able to weld.',
  parameters: [number('width', 'Clear width between the posts', 800, 1500, 1000), number('height', 'Height', 900, 1800, 1200),
    choice('fill', 'Filling', 'Layout', 'closed', [['closed', 'Boards, nearly closed'], ['open', 'Boards with wide gaps'], ['bars', 'Round bars']]), side,
    tubeParameter('40x40x2', ['40x40x2', '40x40x3']), paintParameter(true), finishParameter('none')],
  groups: () => ['deckingBoards', 'pressureTreated', 'steelTube', 'steelFlat', 'steelRod'],
  build(p, b) {
    const T = 40, X = p.width / 2, H = p.height, dg = digIn(H) + 100, y0 = -PT / 2, h = p.hingeSide === 'left' ? -1 : 1, G = 14, L = 12, top = H + 40;
    for (const s of [-1, 1]) {
      const x = s * (X + PT / 2);
      b.newUnit();
      b.begin(s === h ? 'Hinge post' : 'Lock post', 'tube with a cap welded on, set in concrete');
      bar(b, { name: s === h ? 'Hinge post' : 'Lock post', section: '50x50x3', p: [x, 0, -dg], q: [x, 0, top], n: [0, 1, 0], remark: `${dg} mm in the ground` });
      bar(b, { name: 'Post cap', section: '8x50', p: [x - 25, 0, top + 4], q: [x + 25, 0, top + 4], n: [0, 0, 1] });
      const c = [[x - 25, -25, top], [x + 25, -25, top], [x + 25, 25, top], [x - 25, 25, top]];
      b.weld({ points: c, closed: true, a: 3, label: 'cap–post' });
      // the leaf closes against this bar
      if (s !== h) bar(b, { name: 'Stop bar', section: '5x30', p: [x - s * 40, y0 + T + 3, CLEAR + 60], q: [x - s * 40, y0 + T + 3, H - 60], n: [0, 1, 0], remark: 'stick a strip of rubber on it' });
      if (s !== h) for (const [a, e] of [[CLEAR + 62, CLEAR + 112], [H / 2, H / 2 + 50], [H - 112, H - 62]]) b.weld({ points: [[s * X, y0 + T + 3, a], [s * X, y0 + T + 3, e]], a: 3, label: 'stop bar–post' });
      b.end();
      footing(b, { x, y: 0, dg });
    }
    const [xa, xb] = h < 0 ? [-X + G, X - L] : [-X + L, X - G], z0 = CLEAR, ia = xa + T, ib = xb - T, y1 = y0 + T;
    b.newUnit();
    b.begin('Gate leaf (door)', 'mitred frame, welded all round on a flat floor; check that both diagonals are equal');
    mitredFrame(b, { pts: [[xa, y0, z0], [xa, y0, H], [xb, y0, H], [xb, y0, z0]], n: [0, 1, 0], section: p.tube, names: ['Stile', 'Top rail', 'Stile', 'Bottom rail'], label: 'corner of the leaf' });
    let kg = 2.6e-3 * 2 * (xb - xa + H - z0), n = 0;
    if (p.fill === 'bars') {
      bar(b, { name: 'Middle rail', section: p.tube, p: [ia, y0 + T / 2, (z0 + H) / 2], q: [ib, y0 + T / 2, (z0 + H) / 2], n: [0, 1, 0], weld: 'pq', label: 'middle rail–stile' });
      const xs = evenly(ia - 6, ib + 6, 105).slice(1, -1), m = (z0 + H) / 2;
      for (const x of xs) for (const [a, c] of [[z0 + T, m - T / 2], [m + T / 2, H - T]]) { bar(b, { name: 'Upright rod', section: '12x12', p: [x, y0 + T / 2, a], q: [x, y0 + T / 2, c], n: [0, 1, 0], weld: 'pq', a: 2, label: 'rod–rail' }); n++; }
      kg += n * (H - z0) * 0.5 * 0.89e-3;
    } else {
      // flat bars flush with the back; the boards stand in the frame and are screwed from behind
      const f = FILL[p.fill], { t, w } = tubeSize(f.section), zs = [z0 + T + 20, ...(H - z0 > 1000 ? [(z0 + H) / 2] : []), H - T - 20], yb = y1 - 5;
      for (const z of zs) bar(b, { name: 'Fixing bar', section: '5x40', p: [ia, yb + 2.5, z], q: [ib, yb + 2.5, z], n: [0, 1, 0], weld: 'pq', a: 3, label: 'fixing bar–stile', sides: [0, 2] });
      const span = ib - ia, edge = p.fill === 'closed' ? 4 : 30, count = Math.ceil((span - 2 * edge + f.gap) / (w + f.gap) - 1e-6), r = p.fill === 'closed' ? (span - 2 * edge - (count - 1) * f.gap) / count : w;
      const step = p.fill === 'closed' ? r + f.gap : (span - 2 * edge - w) / Math.max(1, count - 1);
      for (let i = 0; i < count; i++) {
        const x = ia + edge + i * step;
        b.block({ name: 'Gate board', section: f.section, min: [x, yb - t, z0 + T + 5], max: [x + r, yb, H - T - 5], ...(r < w - 0.01 ? { rip: r } : {}) });
        for (const z of zs) for (const u of r >= 70 ? [0.22 * r, 0.78 * r] : [r / 2]) b.screw({ pos: [x + u, y1, z], dir: [0, -1, 0], through: 5, receive: t, insertion: 22, type: 'facadeScrew', label: 'fixing bar–gate board (from behind)' });
      }
      kg += count * r * t * (H - z0 - 2 * T) * 0.55e-6;
    }
    const xl = h < 0 ? xb - T / 2 : xa + T / 2;
    b.hardware({ id: 'gateLatch', pos: [xl, y0, Math.min(1000, H - 200)], n: [0, -1, 0], as: [0, 0, 1], size: [120, 38, 5], label: 'gate latch (handle)', explanation: 'through a hole in the stile, keeper on the post' });
    b.end();
    for (const z of [z0 + 150, H - 150]) b.hardware({ id: 'weldHinge', pos: [h * (X - G / 2), y0, z], n: [0, -1, 0], as: [0, 0, 1], size: [120, 20, 16], hingeAxis: [0, 0, 1], pin: [h * (X - G / 2), y0 - 8, z], group: 'gate leaf', label: 'weld-on hinge', explanation: 'one half on the post, the other on the stile' });
    const lw = xb - xa, M = 400 * lw + kg * 9.81 * lw / 2;
    postConcrete(b, 2, { dg, size: '50x50' });
    b.bending({ name: 'Gate post (leaf with a load of 40 kg at its end)', L: H, P: M / H, kind: 'cantilever', ...beamOf(b, '50x50x3') });
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0); b.size('front', [-X - PT, 0, 0], [-X - PT, 0, top + 8], 'v', 'left', 0); b.size('front', [X + PT, 0, -dg], [X + PT, 0, 0], 'v', 'right', 0);
    b.infoLine('Outside dimension', `${p.width + 2 * PT} × ${top + 8} mm`);
    b.infoLine('Leaf', `${Math.round(lw)} × ${H - z0} mm, approx. ${Math.round(kg)} kg`);
    b.message('info', 'Go below the frost line in clay or silt (Värmland ± 1 m), and keep 60 mm clear of the ground for snow. On a drive the gate may not open over the road.');
    weldingDone(b, p, { outside: true });
    b.step('Weld the leaf flat on the floor, then the bars inside it. Weld the caps on the posts and the stop bar on the lock post.');
    b.step('Lay both posts and the leaf flat with the right gaps between them, tack the hinges on one line and try whether the leaf turns freely. Only then weld them: a hinge that is a little askew jams.');
    paint(b);
    b.step(`Dig both holes ${dg + 100} mm deep with 100 mm of gravel. Set the posts plumb in concrete with the leaf hung between them on blocks, and let the concrete harden for a week before you open it.`);
    if (p.fill !== 'bars') b.step('Screw the boards from behind through the fixing bars with a spacer.');
  },
};

// ---------- field gate ----------
const GP = 145, GX = 45, LX = 25;

/** @type {import('../../types').Design} */
export const steelFarmGate = {
  ...base, id: 'steelFarmGate', name: 'Field gate of steel tube', sv: 'Hagegrind av stålrör', category: 'Animals',
  description: 'Light, strong field gate of welded tube with a tie from the top hinge to the far corner, on treated posts 145 × 145 in concrete. You need to be able to weld.',
  parameters: [number('width', 'Clear width between the posts', 1800, 2800, 2600), number('height', 'Height', 1000, 1400, 1200),
    { id: 'rails', label: 'Rails', group: 'Layout', type: 'number', min: 4, max: 7, step: 1, defaultValue: 5, hint: 'horses 5, sheep 6 or 7: no gap that a head fits in' }, side,
    tubeParameter('40x40x2', ['40x40x2', '40x40x3', '50x50x2']), paintParameter(true)],
  groups: () => ['pressureTreated', 'steelTube', 'steelFlat'],
  build(p, b) {
    const T = tubeSize(p.tube).t, X = p.width / 2, H = p.height, z0 = 100, dg = digIn(H) + 300, h = p.hingeSide === 'left' ? -1 : 1, y0 = -T / 2;
    for (const s of [-1, 1]) {
      b.newUnit();
      groundPost(b, { x: s * (X + GP / 2), y0: -GP / 2, dg, top: H + 100, size: '145x145', r: 200, name: s === h ? 'Hinge post' : 'Lock post', chamfer: { direction: [0, 1, 1], size: 50 }, remark: `${dg} mm in the ground; top bevelled, so water runs off` });
    }
    stopLath(b, { x: -h * X, s: h, y0: T / 2 + 2, z0: z0 + 40, z1: H });
    const [xa, xb] = h < 0 ? [-X + GX, X - LX] : [-X + LX, X - GX], ia = xa + T, ib = xb - T, lw = xb - xa, mid = (ia + ib) / 2;
    b.newUnit();
    b.begin('Gate leaf (door)', 'mitred frame, welded all round on a flat floor; check that both diagonals are equal');
    mitredFrame(b, { pts: [[xa, y0, z0], [xa, y0, H], [xb, y0, H], [xb, y0, z0]], n: [0, 1, 0], section: p.tube, names: ['Stile', 'Top rail', 'Stile', 'Bottom rail'], label: 'corner of the leaf' });
    const zs = evenly(z0 + T / 2, H - T / 2, (H - z0 - T) / (p.rails - 1) + 0.01, p.rails - 1);
    for (const z of zs.slice(1, -1)) bar(b, { name: 'Rail', section: p.tube, p: [ia, 0, z], q: [ib, 0, z], n: [0, 1, 0], weld: 'pq', label: 'rail–stile' });
    // flat bar on the back: middle strap and the tie, that pulls the far bottom corner up to the top hinge
    const yb = T / 2 + 2.5;
    bar(b, { name: 'Middle strap', section: '5x40', p: [mid, yb, z0 + 4], q: [mid, yb, H - 4], n: [0, 1, 0] });
    for (const z of zs) for (const e of [-1, 1]) b.weld({ points: [[mid + e * 20, T / 2, z - 14], [mid + e * 20, T / 2, z + 14]], a: 3, label: 'strap–rail' });
    const P = h < 0 ? [xa + T, H - T] : [xb - T, H - T], Q = h < 0 ? [xb - T, z0 + T] : [xa + T, z0 + T], du = [Q[0] - P[0], Q[1] - P[1]], dl = Math.hypot(du[0], du[1]), ty = -T / 2 - 2.5;
    // the tie lies on the front, so it does not cross the strap
    bar(b, { name: 'Tie', section: '5x40', p: [P[0] - du[0] / dl * 25, ty, P[1] - du[1] / dl * 25], q: [Q[0] + du[0] / dl * 25, ty, Q[1] + du[1] / dl * 25], n: [0, 1, 0], remark: 'pull it straight with a clamp before you weld it' });
    const cross = (z) => P[0] + (du[0] * (z - P[1])) / du[1], half = 20 * dl / Math.abs(du[1]);
    for (const z of zs.slice(1, -1)) { const x = cross(z); for (const e of [-1, 1]) { const xe = x + e * half, sl = (du[0] / du[1]) * 8; b.weld({ points: [[xe - sl, -T / 2, z - 8], [xe + sl, -T / 2, z + 8]], a: 3, label: 'tie–rail' }); } }
    for (const [x, z] of [P, Q]) b.weld({ points: [[x - 12, -T / 2, z - 0], [x + 12, -T / 2, z - 0]].map(([x1, y1, z1]) => [x1 + (x === P[0] ? -Math.sign(du[0]) * 14 : Math.sign(du[0]) * 14), y1, z1]), a: 3, label: 'tie–frame' });
    const xl = h < 0 ? xb - 130 : xa + 130, zl = zs[zs.length - 2];
    b.hardware({ id: 'towerBolt', pos: [xl, y0, zl], n: [0, -1, 0], as: [1, 0, 0], size: [200, 36, 6], label: 'sliding bolt (handle)', explanation: 'on the rail, into a hole in the lock post; use one that a horse cannot open' });
    b.end();
    b.hole({ pos: [-h * X, y0 - 3, zl], dir: [-h, 0, 0], d: 16, L: 60, label: 'hole for the sliding bolt' });
    for (const z of [z0 + 150, H - 150]) b.hardware({ id: 'gateHook20', pos: [h * (X - GX / 2), y0, z], n: [0, -1, 0], as: [0, 0, 1], size: [60, 36, 20], hingeAxis: [0, 0, 1], pin: [h * (X - GX / 2), y0 - 10, z], group: 'gate leaf', label: 'gate eye on hook bolt M20 (hinge)', explanation: 'eye welded on the stile, hook bolt right through the post' });
    for (const z of [z0 + 150, H - 150]) b.hole({ pos: [h * X, 0, z], dir: [h, 0, 0], d: 21, L: GP, label: 'hole Ø21 for the hook bolt M20' });
    const kg = b.parts.filter((d) => d.material === 'steel').reduce((t, d) => t + d.length * (d.wall ? 4 * (T - d.wall) * d.wall : d.t * d.w) * 7.85e-6, 0), M = 1000 * lw + (kg * 9.81 * lw) / 2, st = beamOf(b, p.tube);
    b.article('concreteBag', Math.ceil(2 * ((Math.PI * 0.2 ** 2 - (GP / 1000) ** 2) * dg / 1000) / 0.0115), `two holes of 400 mm, ${dg} mm deep on 100 mm of gravel, filled round the posts`);
    b.bending({ name: 'Gate post (somebody of 100 kg hanging on the end)', L: H, t: GP, w: GP, P: M / H, kind: 'cantilever' });
    // the leaf as a truss: rails and tie; the top rail carries somebody climbing in the middle of a bay
    b.bending({ name: 'Top rail (100 kg in the middle of a bay)', L: (ib - ia) / 2, P: 1000, ...st });
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0); b.size('front', [-X - GP, 0, 0], [-X - GP, 0, H + 100], 'v', 'left', 0); b.size('front', [X + GP, 0, -dg], [X + GP, 0, 0], 'v', 'right', 0);
    b.infoLine('Outside dimension', `${p.width + 2 * GP} × ${H + 100} mm`);
    b.infoLine('Leaf', `${Math.round(lw)} × ${H - z0} mm, approx. ${Math.round(kg)} kg`);
    b.infoLine('Gap between the rails', `${Math.round(zs[1] - zs[0] - T)} mm`);
    b.message('info', 'Go below the frost line in clay or silt (Värmland ± 1 m) and let the concrete harden for two weeks before the leaf hangs on the posts.');
    weldingDone(b, p, { outside: true, timber: false });
    b.step('Weld the frame flat on the floor, then the rails from the middle outwards. Weld the strap on the back, and the tie on the front from the top corner on the hinge side to the bottom corner on the lock side.');
    paint(b);
    b.step(`Dig both holes 400 mm wide and ${dg + 100} mm deep with 100 mm of gravel. Set the posts plumb in concrete, exactly ${p.width} mm apart.`);
    b.step('Drill the posts for the hook bolts, turn the upper hook down so nobody can lift the gate off, hang the leaf and adjust it with the nuts until it stays open by itself.');
  },
};
