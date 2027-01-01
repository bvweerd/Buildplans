// Outhouse (utedass): raised floor on skids, framed walls with upright boards, lean-to roof that falls to the rear, a seat box with
// a container or urine-separating insert, emptied from outside through a hatch, and a vent pipe above the roof.
import { axes, distribution, layer } from '../blocks/basis.js';
import { fits } from '../blocks/beam.js';
import { footings } from '../blocks/footings.js';
import { finishParameter, number, snowParameter, WIND_QP } from '../blocks/parameters.js';
import { reportPermit } from '../blocks/permit.js';
import { raisedFloor } from '../blocks/raisedFloor.js';
import { inBoards, shellDoor, shellGables, shellRoof, shellWalls } from '../blocks/smallShell.js';
import { studs } from '../blocks/smallWall.js';
import { strapCrosses } from '../blocks/strapBracing.js';
import { rad } from '../core/geo.js';
import { GAMMA, rafterLoad } from '../core/loads.js';

const TB = 20, S = 45, JOIST = 95, BENCH = 560, BOX = 21, KV = { groups: ['structural'] }, PLANED = { groups: ['planed'] };
/** Opening in the seat: Separett Privy 501 asks for 243 × 322 mm (separett.com and berger-camping.com, read 2026-12-26). */
const HOLE = { w: 250, d: 330 };

export default {
  id: 'outhouse', name: 'Outhouse (privy)', sv: 'Utedass', category: 'Outbuildings', outside: true,
  description: 'Outhouse with a wooden floor, a wide seat box and a boarded door. The container is emptied from outside through a hatch at the rear; a vent pipe above the roof takes the smell away. For a container or a urine-separating insert.',
  parameters: [
    number('width', 'Width (outside of the walls)', 1100, 1800, 1300, { step: 50 }),
    number('depth', 'Depth (outside of the walls)', 1350, 2000, 1500, { step: 50 }),
    number('frontHeight', 'Height inside at the front', 2080, 2400, 2150),
    { id: 'pitch', label: 'Roof pitch', group: 'Dimensions', type: 'number', unit: '°', min: 6, max: 16, step: 1, defaultValue: 10, hint: 'roofing felt: at least 5°' },
    number('seatHeight', 'Seat height', 400, 500, 440, { hint: '420–450 mm suits most people; 480–500 mm is easier to rise from' }),
    { id: 'toilet', label: 'Toilet', group: 'Layout', type: 'choice', defaultValue: 'separating', options: [{ value: 'separating', label: 'urine-separating insert (hardly any smell)' }, { value: 'container', label: 'seat with a closed container under it' }] },
    snowParameter(), finishParameter('linseedPaint'),
  ],
  groups: () => ['structural', 'panel', 'planed', 'pressureTreated'],
  fixMat: () => 'hotDipGalvanised',
  build(p, b) {
    const X = p.width / 2 - TB, Y = p.depth / 2 - TB, a = rad(p.pitch), ta = Math.tan(a), ca = Math.cos(a);
    const zF = raisedFloor(b, { X, Y, joist: JOIST }), ZF = zF + p.frontHeight;
    const zR = (y) => ZF - (y + Y) * ta;                                      // underside of the rafters, on the front rail
    const xs = studs(-X, X, 600), sp = (xs[1] - xs[0]) / 1000, q = rafterLoad({ sk: +p.snow, pitch: p.pitch, g: 0.35, spacing: sp });
    const hS = [95, 120, 145].find((h) => fits(h, S, 2 * Y, (q * ca * ca) / GAMMA.q)) ?? 145;
    const k = { b, p, pitch: p.pitch, X, Y, ta, ca, zF, ZF, ZR: zR(Y - S), zR, xs, sp, q, hS, zb: 82, dw: 650, dh: Math.min(1950, p.frontHeight - S - 70 - 25) };
    shellWalls(k, { front: doorHole(k), rear: hatchHole(k) }); straps(k); shellRoof(k); shellGables(k); doors(k); seat(k); vent(k); report(k);
  },
};

/** Crossed straps on the closed side walls and on the rear wall above the seat; the boarded roof ties the front with the door to them. */
function straps(k) {
  const { b, X, Y, ca, zF, p, zR } = k, ya = -Y + S + 22, yc = Y - S - 22, top = (/** @type {number} */ y) => zR(y) - S / ca / 2;
  strapCrosses(b, [{ a: [-X + 22, Y - S], c: [X - 22, Y - S], z0: zF + p.seatHeight + 30, za: zR(Y - S) - 22, n: [0, -1, 0] },
    ...[-1, 1].map((s) => ({ a: [s * (X - S), ya], c: [s * (X - S), yc], z0: zF + 22, za: top(ya), zc: top(yc), n: [-s, 0, 0] }))]);
}

/** Clear openings in the frame: door in the front, hatch for the container in the rear wall. */
const doorHole = (k) => ({ u0: -k.dw / 2, u1: k.dw / 2, z0: k.zF, z1: k.zF + k.dh, door: true });
const hatchHole = (k) => ({ u0: -240, u1: 240, z0: k.zF, z1: k.zF + k.p.seatHeight - BOX - S, door: true });

/** Front door and rear hatch: boards with a frame, closing against the studs. */
function doors(k) {
  const { b, zF } = k;
  const D = shellDoor(b, k.AF, inBoards(doorHole(k)), 'opens outwards; bolt inside, hook outside', 'Door', 'door on the casing'), A = k.AF;
  b.hardware({ id: 'pullHandle', pos: A.p(D.u1 - 47, D.yF, zF + 1000), n: A.d(0, -1, 0), as: A.d(0, 0, 1), size: [150, 30, 30], label: 'door handle' });
  b.hardware({ id: 'pullHandle', pos: A.p(D.u1 - 110, 0, zF + 900), n: A.d(0, 1, 0), as: A.d(0, 0, 1), size: [150, 30, 30], label: 'door handle (inside)' });
  b.hardware({ id: 'towerBolt', pos: A.p(D.u1 - 85, 0, zF + 1100), n: A.d(0, 1, 0), as: A.d(1, 0, 0), size: [100, 30, 12], label: 'sliding bolt (inside)', explanation: 'slides behind a staple on the door stud' });
  b.hardware({ id: 'hasp', pos: A.p(D.u1 + 2, D.yF, zF + 1180), n: A.d(0, -1, 0), as: A.d(1, 0, 0), size: [110, 35, 4], label: 'hasp', explanation: 'keeps the door shut in the wind when nobody is inside; no padlock' });
  b.end();
  const o = inBoards(hatchHole(k)), H = shellDoor(b, k.AB, o, 'for changing the container from outside', 'Rear hatch', 'hatch on the casing'), B = k.AB;
  b.hardware({ id: 'hasp', pos: B.p(H.u1 + 2, H.yF, (H.z0 + H.z1) / 2), n: B.d(0, -1, 0), as: B.d(1, 0, 0), size: [110, 35, 4], label: 'hasp', explanation: 'with a hook, so animals stay out' });
  b.hardware({ id: 'pullHandle', pos: B.p(H.u1 - 47, H.yF, (H.z0 + H.z1) / 2 + 0), n: B.d(0, -1, 0), as: B.d(0, 0, 1), size: [120, 25, 30], label: 'hatch handle' });
  b.end();
}

/** Seat box over the full width: bearers on a front frame and a rear rail, planed boards round the opening, front of boards. */
function seat(k) {
  const { b, p, X, Y, zF } = k, zS = zF + p.seatHeight, zb = zS - BOX, xi = X - S, yr = Y - S, y0 = yr - BENCH, A = axes(b, {}), yf = y0 + BOX;
  b.begin('Seat box', 'bearers, boards screwed from below; the front from the inside');
  b.block({ name: 'Seat front rail', section: '45x70', ...KV, min: [-xi, yf, zb - 70], max: [xi, yf + S, zb] });
  b.block({ name: 'Seat rear rail', section: '45x45', ...KV, min: [-xi, yr - S, zb - S], max: [xi, yr, zb], remark: 'against the studs of the rear wall' });
  const xw = xi - S, xh = HOLE.w / 2 + S + 12, H = hatchHole(k);
  for (const s of [-1, 1]) {
    // into the hatch studs and the corner studs of the rear wall
    for (const x of [s * (H.u1 + S / 2)]) for (const d of [-10, 10]) b.screw({ pos: [x + d, yr - S, zb - S / 2 + d], dir: [0, 1, 0], through: S, receive: S, insertion: 38, type: 'structuralScrew5', label: 'seat rear rail–stud' });
    for (const d of [-10, 10]) b.screw({ pos: [s * (xi - 35), yr - S, zb - S / 2 + d], dir: [0.88 * s, 0.475, 0], through: 40, receive: S, insertion: 28, type: 'structuralScrew5', label: 'seat rear rail–side stud (at an angle)' });
  }
  for (const x of [-xi, -xh, xh - S, xw]) {
    b.block({ name: 'Seat bearer', section: '45x45', ...KV, min: [x, yf + S, zb - S], max: [x + S, yr - S, zb] });
    for (const e of [-9, 9]) b.screw({ pos: [x + S / 2 + e, yf, zb - S / 2 + e / 2], dir: [0, 1, 0], through: S, receive: BENCH, insertion: 55, type: 'structuralScrew5', label: 'seat rail–bearer' });
    for (const e of [-9, 9]) b.screw({ pos: [x + S / 2 + e, yr - S - 30, zb - S], dir: [0, 0.8, 0.6], through: 32, receive: S, insertion: 28, type: 'woodScrew', label: 'bearer–seat rear rail (from below, at an angle)' });
    b.block({ name: 'Seat leg', section: '45x45', ...KV, min: [x, yf, zF], max: [x + S, yf + S, zb - 70] });
    for (const e of [-10, 10]) b.screw({ pos: [x + S / 2 + e, yf + S / 2, zb], dir: [0, 0, -1], through: 70, receive: 200, insertion: 50, type: 'structuralScrew5', label: 'seat front rail–leg (from above, under the seat)' });
  }
  // top: whole boards in front and behind, short ones beside the opening
  const yh = y0 - 12 + 118, yh1 = yh + HOLE.d, top = (s, r) => layer(A, { name: 'Seat board', size: '21x118', s, r, surface: zb, gap: 0, label: 'bearer–seat board', sink: 5, extra: PLANED, visible: 'upper' });
  top([-xi, xi], [y0 - 12, yh]); top([-xi, xi], [yh1, yr]);
  top([-xi, -HOLE.w / 2], [yh, yh1]); top([HOLE.w / 2, xi], [yh, yh1]);
  // front boards, screwed from behind through the legs
  for (const q of distribution(zF, zb, 118, 0, 'full')) {
    const w = q.a1 - q.a0;
    b.block({ name: 'Seat front board', section: '21x118', ...PLANED, rip: q.rip, ripCuts: q.rip ? 1 : 0, visible: 'front', min: [-xi, y0, q.a0], max: [xi, yf, q.a1] });
    for (const x of [-xi, -xh, xh - S, xw]) for (const f of w >= 70 ? [0.25, 0.75] : [0.5]) b.screw({ pos: [x + S / 2, yf + S, q.a0 + f * w], dir: [0, -1, 0], through: S, receive: BOX, insertion: 15, type: 'woodScrew', label: 'seat front board (from behind)' });
  }
  b.end();
  const yc = (yh + yh1) / 2, oval = (/** @type {number} */ a, /** @type {number} */ c) => Array.from({ length: 20 }, (_, i) => [a * Math.cos((i * Math.PI) / 10), yc + c * Math.sin((i * Math.PI) / 10), zS]);
  b.cladding({ name: 'Toilet seat with lid', poly: oval(190, 225), n: [0, 0, 1], as: [1, 0, 0], t: 45, colour: '#e9e9e4', kg: 2 });
  const rc = 170, ring = Array.from({ length: 20 }, (_, i) => [rc * Math.cos((i * Math.PI) / 10), yc + 20 + rc * Math.sin((i * Math.PI) / 10), zF]);
  b.cladding({ name: 'Container', poly: ring, n: [0, 0, 1], as: [1, 0, 0], t: Math.min(330, zb - S - zF - 20), colour: '#3d4a3f', kg: 2 });
  if (p.toilet === 'separating') b.article('separatingInsert', 1, 'in the opening of the seat; the urine hose falls all the way to a can or an approved soakaway');
  else b.article('toiletSeatOuthouse', 1, 'on the seat boards');
  b.article('latrineContainer', 2, 'one in use, one resting with the lid on');
  k.yc = yc; k.free = zb - S - zF; k.bay = Math.max(xh - S, xi - xh);
}

/** Vent pipe Ø110 on the side wall: from under the seat, straight up to 500 mm above the roof. */
function vent(k) {
  const { b, X, Y, R, zF, p } = k, x0 = X + TB, xp = x0 + 100, y = Y - 190, z0 = zF + p.seatHeight - 150, z1 = R.zMax + 350, r = 55;
  const pipe = (o, u, v, n, t, name) => b.cladding({ name, poly: Array.from({ length: 16 }, (_, i) => o.map((c, j) => c + r * Math.cos((i * Math.PI) / 8) * u[j] + r * Math.sin((i * Math.PI) / 8) * v[j])), n, as: u, t, colour: '#26272a', kg: 0.5 });
  pipe([x0, y, z0], [0, 1, 0], [0, 0, 1], [1, 0, 0], 45, 'Vent pipe Ø110 (bend)');
  pipe([xp, y, z0 - 55], [1, 0, 0], [0, 1, 0], [0, 0, 1], z1 - z0 + 55, 'Vent pipe Ø110');
  b.hole({ pos: [x0, y, z0], dir: [-1, 0, 0], d: 114, L: TB, label: 'hole Ø114 for the vent pipe, sealed with a collar' });
  b.article('ventPipe110', 1, `black pipe on the sunny side, ${Math.round((z1 - z0) / 10) * 10} mm long, two wall brackets, rain cap with fly mesh`);
}

function report(k) {
  const { b, p, X, Y, ca, zF, ZR, hS, q, R } = k, span = (2 * Y - 2 * S) / ca, pW = 2 * (X + TB), D = 2 * (Y + TB);
  b.bending({ name: 'Rafter (roof + snow)', L: span, t: hS, w: S, P: ((0.625 * q * ca * ca) / GAMMA.q) * span, grade: 'C24', duration: 'medium', serviceClass: 2, consequence: 'high' });
  b.bending({ name: 'Seat board (person of 120 kg)', L: k.bay, t: BOX, w: 118, n: 2, P: 1200 });
  b.bending({ name: 'Floor joist (adult of 100 kg)', L: 2 * Y - 2 * S, t: JOIST, w: S, P: 1000 });
  const F = Math.round(WIND_QP.garden * 1000 * 1.1 * ((D * R.zMax) / 1e6) * 0.8);
  // footings heavy enough to hold the narrow building: the two on the lifting side work at twice the lever arm
  const own = b.parts.reduce((t, d) => t + (d.length * d.t * d.w) / 1e9, 0) * 450 + R.m2 * 5, kg = Math.max(60, Math.ceil(((1.6 * F * R.zMax * 0.52) / X / 9.81 - own) / 4 / 10) * 10);
  const f = footings(b, 4, { N: 2, U: (0.9 * 9.81 * kg) / 1000 });
  b.infoLine('Footings', `4 pieces, ${f.text}, together with the soil on it at least ${kg} kg each, against wind on the side`);
  b.tilt({ name: 'wind on the side (garden)', P: F, armLoad: R.zMax * 0.52, armWeight: X, extraKg: Math.round(R.m2 * 5) + 2 * 2 * kg, advice: 'Heavier footings or a wider outhouse.' });
  for (const s of [1, -1]) for (const e of [1, -1]) b.hardware({ id: 'postIron', pos: [s * (X - S), e * (Y - 90), 80], n: [-s, 0, 0], as: [0, 0, 1], size: [160, 40, 8], colour: '#555', label: 'ground anchor', explanation: 'on the inside of the outer skids and the joist above, 4 anchor screws each; 340 mm in the concrete' });
  b.anchorScrews(16);
  b.infoLine('Outside dimension (W × D × H)', `${Math.round(pW)} × ${Math.round(D)} × ${Math.round(R.zMax)} mm, roof ${Math.round(R.width)} × ${Math.round(R.depth)} mm`);
  b.infoLine('Inside (W × D)', `${2 * (X - S)} × ${2 * (Y - S)} mm, ${Math.round(2 * (Y - S) - BENCH)} mm in front of the seat box`);
  b.infoLine('Height inside', `${p.frontHeight} mm at the front, ${Math.round(ZR - zF)} mm at the rear`);
  b.infoLine('Doorway (W × H)', `${k.dw} × ${Math.round(k.dh)} mm`);
  b.infoLine('Room for the container', `${HOLE.w + 230} mm wide, ${Math.round(k.free)} mm high under the bearers`);
  b.message('warning', 'Before you build: ask the environmental office (miljökontoret) of your municipality. A dry toilet, and above all composting or spreading the waste yourself, needs a notification or permit in most municipalities, and each has its own rules.', 'permit.toilet');
  b.message('info', 'Place: at least 20 m from a drinking-water well, yours or a neighbour\'s, never uphill of it, and not on ground that floods; municipalities ask for a tight container and often for more distance. Keep it away from the boundary and the neighbour\'s terrace: closer than 4.5 m needs their written consent.');
  b.message('info', 'No pit: everything stays in a tight container. Separated solids compost in a closed, animal-proof bin for at least a year without fresh additions. Lead urine to a can or to a place your municipality approves. Wash your hands: hang a water can and soap at the door.');
  reportPermit(b, { m2: (pW * D) / 1e6, ridge: R.zMax });
  b.message('info', 'Door: the bolt inside must be easy to open for a child and from outside in an emergency (a slot for a coin or a long nail). Lay a flat stone or step in front of it: the floor is 185 mm above the ground.');
  b.size('front', [-X - TB, 0, 0], [X + TB, 0, 0], 'h', 'lower', 0);
  b.size('front', [-k.dw / 2, -Y, zF], [k.dw / 2, -Y, zF], 'h', 'lower', 1);
  b.size('front', [-X - TB, -Y, zF], [-X - TB, -Y, zF + k.dh], 'v', 'left', 0);
  b.size('side', [0, -Y - TB, 0], [0, Y + TB, 0], 'h', 'lower', 0);
  b.size('side', [0, Y + TB, 0], [0, Y + TB, k.zR(Y)], 'v', 'right', 0);
  b.size('side', [0, -Y - TB, 0], [0, -Y - TB, R.zMax], 'v', 'left', 0);
  b.size('side', [0, Y - S - BENCH, zF], [0, Y - S - BENCH, zF + p.seatHeight], 'v', 'left', 1);
  b.step('Level the ground, cast four footings, foot and tube in one, with ground anchors and lay slabs under the skids. Screw the joist frame together, fix it on the skids and lay the floor.');
  b.step('Build the front and rear frame flat on the floor with the tops planed along the roof slope. Stand them up, screw the side frames between them and check the diagonals. Nail the straps crosswise on the inside of side and rear walls and pull them tight.');
  b.step('Screw on the rafters and the blocking, then the boards from the inside: tongue and groove tight, the tops of the side boards cut along the roof. Fix the casings.');
  b.step('Screw down the råspont, nail fascias, bargeboards and drip edges, and lay the roofing felt from the low edge up. Staple insect mesh over the slits.');
  b.step('Build the seat box: legs and rails, bearers, the front boards from behind and the seat boards from below. Sand and oil the seat boards three times, also underneath.');
  b.step('Hang the door and the hatch, fit bolts and handles.');
  b.step('Drill the hole for the vent pipe under the seat, fix the pipe to the wall and seal the collar. Put in the container and test the draught with a smoking match: the smoke must go down through the seat.');
}
