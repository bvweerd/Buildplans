// Night house for ducks or a few geese on the ground: the frame of a small house (blocks/hut.js) on a raised floor, a low wide
// door in the front that folds down as the ramp, a mesh strip high in the front for ventilation, a large cleaning door in the
// rear and a fixed felt roof falling to the rear.
// Floor area: SJVFS 2019:23 chapter 6, table 15 (lagen.nu, read 2026-12-27), breeding birds kept indoors only: at most 2 ducks
// or 1 goose per m². The table is written for farm poultry; the figure for birds that also go out is twice as high. We size for
// indoors only, so the birds still fit when they have to stay in (bird flu).
import { axes, bevelledSurface, distribution } from '../blocks/basis.js';
import { distributeBoards } from '../blocks/distribute.js';
import { framedDoor } from '../blocks/door.js';
import { hutWalls } from '../blocks/hut.js';
import { finishParameter, number, snowParameter } from '../blocks/parameters.js';
import { FLOOR_BOARD as TB, raisedFloor } from '../blocks/raisedFloor.js';
import { dripEdge, roofArticles, roofCovering } from '../blocks/roof.js';
import { rad } from '../core/geo.js';
import { template } from '../language.js';

const S = 45, SLOPE = 8, VENT = 130;
const BIRDS = {
  ducks: { area: 0.5, most: 6, height: 600, door: 500, doorH: 450, kg: 4, nest: '40 × 40' },
  geese: { area: 1, most: 3, height: 800, door: 700, doorH: 650, kg: 8, nest: '60 × 60' },
};

export default {
  id: 'duckHouse', name: 'Duck and goose house', sv: 'Ankhus', category: 'Garden & patio', outside: true,
  description: 'Night house for ducks or a few geese on the ground: a low wide door that folds down as the ramp, ventilation high under the roof, a wide door in the rear to muck out and latches a fox cannot open.',
  parameters: [
    { id: 'birds', label: 'Birds', group: 'Dimensions', type: 'choice', defaultValue: 'ducks', options: [{ value: 'ducks', label: 'ducks' }, { value: 'geese', label: 'geese' }] },
    number('count', 'Number of birds', 2, 6, 4, { unit: '', step: 1, hint: 'geese: at most 3 in this house' }),
    snowParameter(),
    finishParameter('linseedPaint'),
  ],
  groups: () => ['structural', 'panel', 'pressureTreated', 'deckingBoards', 'batten'],
  fixMat: () => 'hotDipGalvanised',
  build(p, b) {
    const bird = BIRDS[p.birds] ?? BIRDS.ducks;
    let n = Math.round(p.count);
    if (n > bird.most) { b.adjusted(template('{n} geese is more than this house holds: sized for {most}.', { n, most: bird.most })); n = bird.most; }
    const area = n * bird.area, D = Math.min(area <= 1.2 ? 900 : area <= 2.2 ? 1000 : 1100, Number(p.snow) >= 4.5 ? 1000 : 1100);   // shorter roof span in heavy snow
    const W = Math.max(1100, Math.ceil(area * 1e5 / D) * 10);
    const X = W / 2 + S, Y = D / 2 + S, zF = 70 + 70 + TB, ta = Math.tan(rad(SLOPE)), ca = Math.cos(rad(SLOPE)), sa = Math.sin(rad(SLOPE));
    const zr = (y) => zF + bird.height + (Y - y) * ta;
    const k = { b, p, bird, n, area, W, D, X, Y, zF, ta, ca, sa, zr, slope: SLOPE };
    raisedFloor(b, { X, Y });
    walls(k); ramp(k); cleaningDoor(k); roof(k); report(k);
  },
};

function walls(k) {
  const { b, X, Y, zF, zr, bird } = k;
  k.open = { u0: -bird.door / 2, u1: bird.door / 2, z0: zF, z1: zF + bird.doorH, door: true };
  const w = Math.min(800, 2 * X - 300);
  k.rear = { u0: -w / 2, u1: w / 2, z0: zF, z1: zF + bird.height - 95, door: true };
  hutWalls(k, { frontOpenings: [k.open], rearOpenings: [k.rear], vent: VENT, rearExplanation: 'frame 45 × 45 with the cleaning door opening, boards screwed from the inside' });
  // aviary mesh on the frame, behind the top of the front boards
  const za = zr(-Y) - VENT - 30, zc = zr(-Y + S) - 8;
  b.cladding({ name: 'Ventilation mesh', poly: [[-X, -Y - 1, za], [X, -Y - 1, za], [X, -Y - 1, zc], [-X, -Y - 1, zc]], n: [0, -1, 0], as: [1, 0, 0], t: 1, colour: '#8c9196', kg: 0.3, seeThrough: 0.6, mesh: true });
  b.article('chickenWire', Math.ceil((2 * X * (zc - za)) / 1e5 + 1) / 10, 'ventilation strip high in the front wall, stapled every 5 cm to the frame');
  b.article('meshStaples', 1, 'ventilation mesh');
}

/** The front door folds down on two hinges and is the ramp: upright boards with rungs on the side that faces up. */
function ramp(k) {
  const { b, Y, zF, open } = k;
  const u0 = open.u0 - 25, u1 = open.u1 + 25, z1 = open.z1 + 30, y0 = -Y - TB - 22, y1 = -Y - TB;
  const boards = distributeBoards(u0, u1, 120, 2, 60);
  b.begin('Ramp door', 'boards with rungs inside; hinged at the bottom, it folds down as the ramp');
  for (const r of boards) b.block({ name: 'Ramp door board', section: '22x120', groups: ['panel'], rip: r.rip, ripCuts: r.rip ? 1 : 0, min: [r.a0, y0, zF], max: [r.a1, y1, z1], remark: 'untreated inside' });
  const c0 = open.u0 + 5, c1 = open.u1 - 5;
  for (let z = zF + 50; z + 45 < open.z1 - 10; z += 110) {
    b.block({ name: 'Ramp rung', section: '28x45', groups: ['batten'], min: [c0, y1, z], max: [c1, y1 + 28, z + 45], remark: 'on the inside face' });
    for (const r of boards) {
      const a = Math.max(r.a0, c0) + 9, c = Math.min(r.a1, c1) - 9;
      for (const x of c - a >= 25 ? [a, c] : c >= a ? [(a + c) / 2] : []) b.screw({ pos: [x, y1 + 28, z + 22.5], dir: [0, -1, 0], through: 28, receive: 22, insertion: 14, type: 'deckScrew', label: 'rung–ramp door' });
    }
  }
  for (const s of [-1, 1]) {
    const x = s * (open.u1 - 70);
    b.hardware({ id: 'teeHinge', pos: [x, y0, zF + 150], n: [0, -1, 0], as: [0, 0, 1], hingeAxis: [1, 0, 0], group: 'ramp', pin: [x, y0, zF], size: [300, 40, 3], label: 'T-hinge', explanation: 'long leaf up the ramp door, short leaf on the threshold boards below it' });
    b.hardware({ id: 'hasp', pos: [s * (open.u1 - 20), y0, open.z1 - 40], n: [0, -1, 0], as: [0, 0, 1], size: [100, 35, 4], label: 'hasp', explanation: 'two hasps hold the ramp door closed, each with a carabiner (a fox opens a simple hook)' });
  }
  b.article('carabiner', 2, 'through the eyes of the two hasps of the ramp door');
  b.hardware({ id: 'pullHandle', pos: [0, y0, open.z1 - 40], n: [0, -1, 0], as: [1, 0, 0], size: [150, 25, 4], label: 'handle', explanation: 'to lift the ramp door' });
  b.end();
}

/** Door over most of the rear wall, to muck out straight from the floor. */
function cleaningDoor(k) {
  const { b, Y, zF, rear } = k;
  const A = axes(b, { o: [0, Y + TB, 0], u: [-1, 0, 0], v: [0, -1, 0] });
  const u0 = rear.u0 - 30, u1 = rear.u1 + 30, z0 = zF - 20, z1 = rear.z1 + 30;
  b.begin('Cleaning door', 'overlay door with the frame on the inside, T-hinges at one side, a hasp at the other');
  const boards = distributeBoards(u0, u1, 95, 2, 40).map((r) => /** @type {[number, number]} */ ([r.a0, r.a1]));
  framedDoor(A, { u0, u1, z0, z1, v: 0, size: '22x95', boards, casing: 'inside', casingU: [rear.u0 + 4, rear.u1 - 4], casingZ: [zF + 8, rear.z1 - 8], hingeLeft: true, hingeExplanation: 'on the rails; short leaf on the wall boards beside the door' });
  const zm = (z0 + z1) / 2;
  b.hardware({ id: 'hasp', pos: A.p(u1 - 40, -22, zm), n: A.d(0, -1, 0), as: A.d(1, 0, 0), size: [70, 35, 4], label: 'hasp', explanation: 'cleaning door closed with a carabiner' });
  b.hardware({ id: 'pullHandle', pos: A.p(u1 - 45, -22, zm + 90), n: A.d(0, -1, 0), as: A.d(0, 0, 1), size: [130, 25, 4], label: 'handle' });
  b.article('carabiner', 1, 'through the eye of the hasp of the cleaning door');
  b.end();
}

/** Fixed roof: thick boards down the slope on the top rails of the front and rear wall, felt and drip edges. */
function roof(k) {
  const { b, p, X, Y, ca, sa, zr } = k;
  // thicker decking boards where the snow is heavy
  const RT = Number(p.snow) >= 4.5 ? 34 : 28, RW = RT === 34 ? 145 : 120;
  k.RT = RT; k.RW = RW;
  const front = 120, rear = 100, side = 60;
  const ya = -Y - TB - front, ye = Y + TB + rear, L = (ye - ya) / ca, d = [0, ca, -sa], n = [0, sa, ca], down = n.map((v) => -v);
  const Q = bevelledSurface([0, ya, zr(ya)], d, n), x1 = X + TB + side, sOf = (y) => (y - ya) / ca;
  b.begin('Roof', 'boards down the slope screwed to the top rails, roofing felt and drip edges');
  for (const q of distribution(-x1, x1, RW, 0, 'full')) {
    b.part({ name: 'Roof board', section: `${RT}x${RW}`, groups: ['deckingBoards'], rip: q.rip, ripCuts: q.rip ? 1 : 0, poly: [Q(0, q.a0), Q(0, q.a1), Q(L, q.a1), Q(L, q.a0)], n, as: d, length: L, remark: 'push the joints tight' });
    const lo = Math.max(q.a0, -X) + 12, hi = Math.min(q.a1, X) - 12;
    const xs = hi - lo >= 16 ? [lo, hi] : hi >= lo ? [(lo + hi) / 2] : [];
    for (const y of [-Y + 30, Y - 22]) for (const x of xs) b.screw({ pos: Q(sOf(y), x, RT), dir: down, through: RT, receive: S, insertion: 35, type: 'structuralScrew5', label: 'roof board–top rail' });
  }
  // a lath under each side overhang holds boards that do not reach over a wall
  for (const s of [-1, 1]) {
    const xa = s > 0 ? X + TB + 2 : -x1 + 2, xc = s > 0 ? x1 - 2 : -X - TB - 2, s0 = sOf(-Y), se = sOf(Y);
    b.part({ name: 'Edge lath', section: '28x45', groups: ['batten'], rip: xc - xa < 44.99 ? xc - xa : undefined, ripCuts: xc - xa < 44.99 ? 1 : 0, poly: [Q(s0, xa, -28), Q(s0, xa + Math.min(45, xc - xa), -28), Q(se, xa + Math.min(45, xc - xa), -28), Q(se, xa, -28)], n, as: d, length: se - s0, remark: 'under the side overhang, beside the wall' });
    for (const q of distribution(-x1, x1, RW, 0, 'full')) {
      const a = Math.max(q.a0, xa) + 8, c = Math.min(q.a1, xa + Math.min(45, xc - xa)) - 8;
      if (c >= a) for (const f of [0.15, 0.85]) b.screw({ pos: Q(s0 + f * (se - s0), (a + c) / 2, -28), dir: n, through: 28, receive: RT, insertion: 20, type: 'deckScrew', label: 'edge lath–roof board (from below)' });
    }
  }
  const m2 = (2 * x1 * L) / 1e6;
  roofCovering(b, Q, { kind: 'capSheet', s0: -5, s1: L + 5, x0: -x1 - 5, x1: x1 + 5, h: RT, n });
  roofArticles(b, 'capSheet', m2);
  dripEdge(b, Q, { s0: -5, s1: L + 5, x0: -x1 - 5, x1: x1 + 5, hTop: RT + 3, flap: 40, edges: ['begin', 'end', 'left', 'right'], dir: d });
  b.end();
  Object.assign(k, { m2, L, x1, ya, ye });
}

function report(k) {
  const { b, p, bird, n, area, W, D, X, Y, zF, zr, open, rear, x1, ya, ye } = k;
  const sk = Number(p.snow), q = sk * 0.8 * 1e-3, span = D + 2 * S;
  b.bending({ name: 'Roof boards (snow)', L: span, t: k.RT, w: k.RW, P: 0.625 * q * k.RW * span, duration: 'medium', serviceClass: 3, consequence: 'low' });
  b.bending({ name: 'Floor boards (a knee on the floor while mucking out)', L: 480, t: TB, w: 120, n: 2, P: 600 });
  const rise = zF, len = open.z1 + 30 - zF, angle = Math.round((Math.asin(Math.min(1, rise / len)) * 180) / Math.PI);
  b.infoLine('Outside dimension (W × D × H)', `${Math.round(2 * x1)} × ${Math.round(ye - ya)} × ${Math.round(zr(ya) + k.RT + 7)} mm`);
  b.infoLine('Inside dimension', template('{w} × {d} mm ({m2} m²), {h} mm high at the rear', { w: W, d: D, m2: ((W * D) / 1e6).toFixed(1), h: bird.height }));
  b.infoLine('Room', template('{n} birds, {each} m² each (at least {need} m² when they are kept indoors)', { n, each: ((W * D) / 1e6 / n).toFixed(2), need: area.toFixed(1) }));
  b.infoLine('Door and ramp (W × H)', template('{w} × {h} mm, ramp {len} mm at {angle}°', { w: open.u1 - open.u0, h: open.z1 - zF, len, angle }));
  b.infoLine('Cleaning door (W × H)', `${rear.u1 - rear.u0} × ${rear.z1 - zF} mm`);
  b.message('info', 'Rules: SJVFS 2019:23 (table 15) allows at most 2 breeding ducks or 1 goose per m² indoors, written for farm poultry; give more when you can. Ducks and geese need litter, and should have bathing water outside (general advice). Every keeping of poultry, also a few hobby birds, must be registered with Jordbruksverket.');
  b.message('info', template('Ducks and geese do not perch and lay on the floor: deep straw or shavings, and a corner of about {nest} cm per nest behind a loose board. No food or water inside at night: it makes the litter wet and draws rats.', { nest: bird.nest }));
  b.message('info', 'Fox and marten: close both doors every evening and clip the carabiners in. Put the house on slabs or gravel so nothing digs under it unseen, and fence the run with welded mesh, not chicken netting.');
  b.message('info', 'Keep the ventilation strip open, also in winter: damp air is worse for the birds than cold. Turn the front away from the wind.');
  b.size('front', [-x1, 0, zr(ya) + 40], [x1, 0, zr(ya) + 40], 'h', 'upper', 0);
  b.size('front', [-X - TB, 0, 0], [X + TB, 0, 0], 'h', 'lower', 0);
  b.size('front', [open.u0, -Y, open.z0], [open.u1, -Y, open.z0], 'h', 'lower', 1);
  b.size('front', [open.u1, -Y, open.z0], [open.u1, -Y, open.z1], 'v', 'right', 1);
  b.size('front', [x1, 0, 0], [x1, 0, zr(ya)], 'v', 'right', 0);
  b.size('side', [0, -Y - TB, 0], [0, Y + TB, 0], 'h', 'lower', 0);
  b.size('side', [0, ye, 0], [0, ye, zr(ye)], 'v', 'right', 0);
  b.step('Screw rim joists and floor joists together, lay them on the treated skids and screw the floor boards on.');
  b.step('Build the frames of the front and rear wall flat, stand them on the floor and connect them with the bottom rails and sloping top rails of the two ends.');
  b.step('Screw the boards on from the inside, sawing the door openings first. Staple the ventilation mesh to the front frame before the last rail is covered.');
  b.step('Screw the roof boards to the top rails, the edge laths under the overhangs, then the roofing felt and drip edges.');
  b.step('Screw the rungs on the ramp door and hang it on the two hinges at the bottom. Build the cleaning door and hang it in the rear. Fit the hasps and handles.');
}
