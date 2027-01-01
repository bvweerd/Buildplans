// Garage for a robot mower and its charging station: open front, three walls, roof that hinges up at the rear.
import { axes, bevelledSurface } from '../blocks/basis.js';
import { hinge } from '../blocks/lid.js';
import { WOOD_OUTSIDE_PANEL, finishParameter, fixMatParameter, number, speciesParameter } from '../blocks/parameters.js';
import { lathWall, postFrame, smallRoof } from '../blocks/postBox.js';

// inside sizes; the outside ends up close to Husqvarna's own houses (71 × 87, 71 × 94, 82 × 108 cm, 43–47 high)
const SIZES = {
  small: { b: 640, d: 820, h: 340, label: 'small mower: 640 × 820 inside' },
  medium: { b: 660, d: 900, h: 350, label: 'medium mower (e.g. Husqvarna 430X): 660 × 900 inside' },
  large: { b: 760, d: 1040, h: 390, label: 'large mower: 760 × 1040 inside' },
  own: { label: 'custom size (see below)' },
};
const own = (p) => p.mower === 'own';

export default {
  id: 'mowerGarage', name: 'Robot mower garage', sv: 'Garage till robotgräsklippare', category: 'Yard & outdoor living', outside: true,
  description: 'Small house over the charging station of a robot mower. The mower drives in at the front; the roof hinges up to reach the mower and the station.',
  parameters: [
    { id: 'mower', label: 'Mower', group: 'Dimensions', type: 'choice', defaultValue: 'medium', options: Object.entries(SIZES).map(([value, m]) => ({ value, label: m.label })), hint: 'measure the charging station with the mower in it' },
    number('ownB', 'Inside width', 500, 1000, 700, { isVisible: own }), number('ownD', 'Inside depth', 600, 1300, 950, { isVisible: own }), number('ownH', 'Inside height (lowest)', 280, 550, 360, { isVisible: own }),
    speciesParameter(WOOD_OUTSIDE_PANEL), fixMatParameter('hotDipGalvanised'), finishParameter('linseedPaint'),
  ],
  groups: (p) => WOOD_OUTSIDE_PANEL[p.material].groups,
  build(p, b) {
    const m = own(p) ? { b: p.ownB, d: p.ownD, h: p.ownH } : SIZES[p.mower] ?? SIZES.medium;
    // posts and rails stand inside the walls: the free width is between the posts
    const X = m.b / 2 + 45, D = m.d + 45, yv = -D / 2, ya = D / 2, h = 45, board = '22x95';
    const pitch = (5 * Math.PI) / 180, tan = Math.tan(pitch), ca = Math.cos(pitch), sa = Math.sin(pitch);
    // the ledges of the roof lid lie on the frame, inside the wall boards: the frame ends 45 mm lower than the walls
    const zT = (y) => m.h + 45 + 45 / ca + (ya - y) * tan, zF = (y) => zT(y) - 45 / ca;      // falls to the rear, away from the entrance
    postFrame(b, { X, yv, ya, zT: zF, rail: '45x45', sides: [40], front: { top: true }, rear: { top: true, z: [40] } });
    for (const s of [-1, 1]) lathWall(axes(b, { o: [s * X, 0, 0], u: [0, 1, 0], v: [s, 0, 0] }), { name: 'Side board', size: board, u0: yv, u1: ya + 22, z0: 15, top: zT, rows: (y) => [62, zF(Math.min(y, ya)) - 23], gap: 5 });
    lathWall(axes(b, { o: [0, ya, 0], u: [1, 0, 0], v: [0, 1, 0] }), { name: 'Rear board', size: board, u0: -X, u1: X, z0: 15, top: () => zT(ya + 22), rows: () => [62, zF(ya) - 23], gap: 5 });
    // roof as a lid: boards down the slope on cross ledges, the front one carries the handle
    const dir = [0, ca, -sa], n = [0, sa, ca], y0 = yv - 45, y1 = ya + 22 + 50, Ls = (y1 - y0) / ca, xR = X + 22 + 15;
    const Q = bevelledSurface([0, y0, zT(y0)], dir, n), sOf = (y) => (y - y0) / ca;
    b.begin('Roof lid', 'boards on ledges, EPDM, hinges at the rear');
    const nK = Math.max(3, Math.ceil(D / 550) + 1), s0 = sOf(yv) + 6, s1 = sOf(ya) - 53, sk = Array.from({ length: nK }, (_, i) => s0 + (i * (s1 - s0)) / (nK - 1));
    sk.forEach((s, i) => b.part({ name: i ? 'Lid ledge' : 'Lid front ledge', section: '45x45', poly: [Q(s, -X + 4, -45), Q(s, X - 4, -45), Q(s, X - 4), Q(s, -X + 4)], n: dir, as: [1, 0, 0], length: 2 * X - 8, remark: i ? 'rests on the side frames' : 'rests on the front rail, carries the handle' }));
    smallRoof(b, Q, { Ls, x0: -xR, x1: xR, n, dir, supports: sk.map((s) => s + 22.5), from: -X + 4, to: X - 4, down: true, label: 'roof boarding–lid ledge' });
    b.hardware({ id: 'pullHandle', pos: Q(s0, 0, -22.5), n: dir.map((v) => -v), as: [1, 0, 0], size: [150, 25, 4], label: 'lid handle' });
    // hinge in the corner between the rear wall and the overhang: opened, the overhang turns down against the wall
    const zPin = zT(ya + 22);
    for (const s of [-1, 1]) hinge(b, { pos: [s * (X - 120), ya + 22, zPin - 17.5], n: [0, 1, 0], as: [1, 0, 0], hingeAxis: [1, 0, 0], explanation: 'one leaf on the rear wall, the other under the roof overhang; the overhang shelters it' });
    b.end();
    for (const s of [-1, 1]) b.hardware({ id: 'lidStay', count: s > 0 ? 1 : 0, pos: [s * (X - 45), 0, zF(0) - 23], n: [-s, 0, 0], as: [0, 1, 0], size: [140, 25, 4], label: 'lid stay (gas strut)', explanation: 'holds the roof open' });
    b.bending({ name: 'Roof boarding (hand or foot 50 kg, between ledges)', L: sk[1] - sk[0], t: 20, w: 95, n: 2, P: 500 });
    const opening = zF(yv + 45) - 45;
    if (p.mower === 'own' && m.h < 330) b.message('warning', `Inside height ${m.h} mm: a mower is up to 310 mm high and lifts a little when it drives in. Measure yours.`);
    b.message('info', 'Keep 3 m free in front of the charging station and 1.5 m on both sides of its centre (Husqvarna). A mower on satellite signal (EPOS, RTK) also needs an open sky in front of it.');
    b.article('groundPeg', 4, 'one beside every post, driven in and screwed on');
    b.message('info', 'There is no floor: the station stands on the lawn or on slabs with its own pegs, and the cable goes out under the rear wall. Fix the posts with a ground peg each, so wind and mower do not move the garage. No sitting or standing on the roof.');
    b.size('front', [-X - 22, 0, 0], [X + 22, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X + 45, 0, 0], [X - 45, 0, 0], 'h', 'lower', 1);
    b.size('front', [X - 45, 0, 0], [X - 45, 0, opening], 'v', 'right', 0);
    b.size('side', [0, yv, 0], [0, ya + 22, 0], 'h', 'lower', 0);
    b.size('side', [0, yv, 0], [0, yv, zT(yv)], 'v', 'left', 0);
    b.infoLine('Outside dimension', `${Math.round(2 * xR)} × ${Math.round(y1 - y0)} × ${Math.round(zT(y0) + 25)} mm`);
    b.infoLine('Entrance', `${m.b} × ${Math.round(opening)} mm`);
    b.infoLine('Inside depth', `${m.d} mm, at least ${m.h} mm high`);
    b.step('Cut posts, rails and wall boards; the tops of the posts and side boards are cut at 5°.');
    b.step('Make two side frames: front and rear post with the bottom rail and the sloping top rail. Join them with the front top rail and the two rear rails.');
    b.step('Screw on the wall boards from inside, with 5 mm spacers; keep them 15 mm above the ground.');
    b.step('Make the roof: boards on the cross ledges, EPDM in one piece, drip edge. The ledges lie on the side frames, with 4 mm play inside the wall boards.');
    b.step('Hang the roof on the hinges under the rear overhang and fit the two stays. Paint everything before the station goes in.');
    b.step('Place the garage over the charging station, guide the cable out at the rear and let the mower dock a few times as a test.');
  },
};
