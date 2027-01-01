// Garden cart: a welded frame with a timber box, two bought pneumatic wheels and legs that keep it level.
import { cartAxle, cartWheels, WHEEL_R } from '../../blocks/cartWheels.js';
import { balance, rollInfo } from '../../blocks/moving.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { bar, beamOf, evenly, mitredFrame, paintParameter, tubeParameter, tubeSize, weldingDone } from '../../blocks/steelFrame.js';
import { E_STEEL, FY } from '../../core/steel.js';

const Z0 = 270, XA = -110, D = 20, FT = 8;   // underside of the frame, axle, axle diameter, foot plate

/** @type {import('../../types').Design} */
export const steelCart = {
  id: 'steelCart', name: 'Garden cart on a welded steel frame', sv: 'Trädgårdskärra med svetsad stålram', category: 'Yard & outdoor living', outside: true, welded: true,
  description: 'Two-wheeled cart for soil, firewood and stones up to 150 kg: a welded frame with a handle at hand height and a treated timber box. You need to be able to weld.',
  parameters: [number('length', 'Box length', 800, 1300, 1000), number('width', 'Box width', 500, 700, 600), number('sides', 'Height of the sides', 120, 360, 240, { step: 120 }), number('handle', 'Handle height', 850, 1000, 900, { hint: 'about the height of your hand with the arm hanging, plus 50 mm' }),
    tubeParameter('40x40x2', ['40x40x2', '40x40x3']), paintParameter(true), finishParameter('none')],
  groups: () => ['deckingBoards', 'pressureTreated', 'steelTube', 'steelFlat'],
  fixMat: () => 'hotDipGalvanised',
  build(p, b) {
    const T = tubeSize(p.tube).t, X = p.length / 2, Y = p.width / 2, zf = Z0 + T, xi = X - T, yi = Y - T, t = 28, zs = zf + t + p.sides, st = beamOf(b, p.tube);
    b.begin('Frame', 'mitred frame with cross rails, welded all round; check that both diagonals are equal');
    mitredFrame(b, { pts: [[-X, -Y, Z0], [X, -Y, Z0], [X, Y, Z0], [-X, Y, Z0]], n: [0, 0, 1], section: p.tube, names: ['Long rail', 'End rail', 'Long rail', 'End rail'], label: 'corner of the frame', flush: () => [2] });
    const cross = evenly(-X + T / 2, X - T / 2, 420);
    for (const x of cross.slice(1, -1)) bar(b, { name: 'Cross rail', section: p.tube, p: [x, -yi, Z0 + T / 2], q: [x, yi, Z0 + T / 2], n: [0, 0, 1], weld: 'pq', label: 'cross rail–long rail', flush: [2] });
    b.end();
    // axle plates under the long rails, legs with foot plates; the rear pair hangs free and stops it tipping back
    const zp = WHEEL_R - 30, leg = (x, z) => { for (const s of [-1, 1]) {
      const y = s * (Y - T / 2);
      bar(b, { name: z ? 'Rear leg' : 'Front leg', section: p.tube, p: [x, y, z + FT], q: [x, y, Z0], n: [1, 0, 0], weld: 'pq', label: 'leg–frame' });
      bar(b, { name: 'Foot plate', section: '8x50', p: [x - 30, y, z + FT / 2], q: [x + 30, y, z + FT / 2], n: [0, 0, 1], remark: 'round the corners' });
    } };
    for (const s of [-1, 1]) {
      const y = s * (Y - T / 2);
      bar(b, { name: 'Axle plate', section: '10x100', p: [XA, y, zp], q: [XA, y, Z0], n: [0, 1, 0], weld: 'q', a: 3, label: 'axle plate–long rail', sides: [0, 2], remark: `drill a hole Ø21 at ${WHEEL_R - zp} mm from the lower end, both plates clamped together` });
      b.hole({ pos: [XA, y - 5, WHEEL_R], dir: [0, 1, 0], d: 21, L: 10, label: 'hole Ø21 for the axle' });
    }
    leg(X - 60, 0); leg(-X + 60, 45);
    const yw = Y + 65;
    cartWheels(b, { xa: XA, yw, id: 'cartWheel400' });
    cartAxle(b, { xa: XA, z: WHEEL_R, d: D, half: yw + 60 });
    b.article('cartAxle20', 1, `cut to ${Math.round(2 * yw + 140)} mm`);
    // handle: two arms from the front of the frame up to hand height
    const hy = Y - 50, z1 = p.handle - 15, zm = Z0 + T / 2, run = Math.ceil((z1 - zm) / 0.92), l = Math.hypot(run, z1 - zm), U = [run / l, 0, (z1 - zm) / l];
    b.begin('Handle', 'two arms with the grip between them; check that it is square');
    for (const s of [-1, 1]) bar(b, { name: 'Handle arm', section: '30x30x1.5', p: [X, s * hy, zm], q: [X + run, s * hy, z1], n: [0, 1, 0], cutP: [1, 0, 0], weld: 'p', label: 'handle arm–frame' });
    bar(b, { name: 'Grip', section: '30x30x1.5', p: [X + run - 15 * U[0], -hy + 15, z1 - 15 * U[2]], q: [X + run - 15 * U[0], hy - 15, z1 - 15 * U[2]], n: [-U[2], 0, U[0]], weld: 'pq', label: 'grip–arm', remark: 'slide a rubber grip or old hose over it' });
    b.end();
    // floor boards along the cart, screwed from below through the upper wall of the rails
    const wall = tubeSize(p.tube).s;
    const n = Math.ceil((2 * Y + 4) / 124 - 1e-6), w = (2 * Y - (n - 1) * 4) / n;
    for (let i = 0; i < n; i++) {
      const y = -Y + i * (w + 4), yy = [y + 0.22 * w, y + 0.78 * w];
      b.block({ name: 'Floor board', section: '28x120', min: [-X, y, zf], max: [X, y + w, zf + t], ...(w < 119.9 ? { rip: w } : {}) });
      for (const x of cross) for (const v of yy) b.screw({ pos: [x, v, zf - wall], dir: [0, 0, 1], through: wall, receive: t, insertion: 22, type: 'facadeScrew', label: 'rail–floor board (from below, hole Ø12 in the lower wall)' });
    }
    // sides on the floor, inside flat uprights welded to the outside of the frame
    const rows = Math.round(p.sides / 120), ups = evenly(-X + 90, X - 90, 560), ends = evenly(-Y + 90, Y - 90, 560), zb = zf + t, F = 5;
    for (const s of [-1, 1]) {
      const up = (n2, c, weld) => { bar(b, { name: 'Side upright', section: '5x40', p: [...c, Z0 + 4], q: [...c, zs - 10], n: n2, remark: 'round the top corners' }); for (const l of weld) b.weld({ points: l, a: 3, label: 'side upright–frame' }); };
      for (const x of ups) up([0, 1, 0], [x, s * (Y + F / 2)], [-1, 1].map((e) => [[x + e * 20, s * Y, Z0 + 6], [x + e * 20, s * Y, zf - 4]]));
      for (const y of ends) up([1, 0, 0], [s * (X + F / 2), y], [-1, 1].map((e) => [[s * X, y + e * 20, Z0 + 6], [s * X, y + e * 20, zf - 4]]));
      for (let r = 0; r < rows; r++) {
        const a = zb + r * 120, zz = [a + 28, a + 92];
        b.block({ name: 'Side board', section: '28x120', min: [-X, s > 0 ? Y - t : -Y, a], max: [X, s > 0 ? Y : -Y + t, a + 120] });
        b.block({ name: 'End board', section: '28x120', min: [s > 0 ? X - t : -X, -Y + t, a], max: [s > 0 ? X : -X + t, Y - t, a + 120] });
        for (const z of zz) {
          for (const x of ups) b.screw({ pos: [x, s * (Y + F), z], dir: [0, -s, 0], through: F, receive: t, insertion: 22, type: 'facadeScrew', label: 'side upright–side board (from outside)' });
          for (const y of ends) b.screw({ pos: [s * (X + F), y, z], dir: [-s, 0, 0], through: F, receive: t, insertion: 22, type: 'facadeScrew', label: 'side upright–end board (from outside)' });
        }
      }
    }
    // 150 kg; ×1.5 for bumps on the axle
    const F0 = 1500, arm = 65 + T / 2 - 5;
    b.bending({ name: `Steel axle Ø${D} (full load on a bump)`, L: arm, t: D, w: D, round: true, n: 1, P: ((F0 + 350) / 2) * 1.5, kind: 'cantilever', E: E_STEEL, fmd: FY.S235, duration: 'short', limit: 50 });
    b.bending({ name: 'Long rail (full load between axle and leg)', L: X - 60 - XA, n: 2, P: 0.625 * F0, ...st });
    b.bending({ name: 'Handle arm (lifting the full load)', L: run, n: 2, P: 300, kind: 'cantilever', ...beamOf(b, '30x30x1.5') });
    b.size('front', [-X, 0, zs], [X, 0, zs], 'h', 'upper', 0); b.size('front', [-X, 0, 0], [-X, 0, zs], 'v', 'left', 0); b.size('front', [X + run, 0, 0], [X + run, 0, p.handle], 'v', 'right', 0); b.size('side', [0, -Y, zs], [0, Y, zs], 'h', 'upper', 0); b.size('side', [0, -yw - 40, 0], [0, yw + 40, 0], 'h', 'lower', 0);
    b.infoLine('Outside dimension (L × W × H)', `${Math.round(p.length + run + 15)} × ${Math.round(2 * yw + 140)} × ${Math.max(zs, p.handle)} mm`);
    b.infoLine('Load', `at most 150 kg; the box holds ${Math.round((p.length - 2 * t) * (p.width - 2 * t) * p.sides * 1e-6)} litres`);
    rollInfo(b, balance(b, { extra: [{ kg: 6, at: [XA, 0, WHEEL_R] }, { kg: 150, at: [0, 0, 400] }] }), { axle: XA, grip: X + run }, 'Moving it with full load');
    b.message('info', 'Only for pulling and pushing by hand in the garden: not behind a car, tractor or quad bike.');
    weldingDone(b, p, { outside: true });
    b.step('Weld the frame flat on the floor. Clamp both axle plates together, drill the hole for the axle through both at once, and weld them under the long rails with the axle in them, so they line up.');
    b.step('Weld on the legs, the uprights and the handle. Close the ends of the handle arms and the legs.');
    b.step('Grind, degrease, prime and paint with two coats of metal paint.');
    b.step('Screw the floor boards from below and the sides from outside. Fit the wheels with a washer and a split pin on both sides.');
  },
};
