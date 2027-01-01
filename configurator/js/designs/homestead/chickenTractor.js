// Movable chicken house with a run: a small raised house on wheels (blocks/hut.js) and a light mesh run that hooks on to its front.
// Both move to fresh grass every few days.
import { axes } from '../../blocks/basis.js';
import { hutWalls, liftOffRoof } from '../../blocks/hut.js';
import { cleaningDoor, rampDoor } from '../../blocks/hutDoors.js';
import { balance, rollInfo } from '../../blocks/moving.js';
import { meshFrame } from '../../blocks/meshFrame.js';
import { finishParameter } from '../../blocks/parameters.js';
import { FLOOR_BOARD as TB, raisedFloor } from '../../blocks/raisedFloor.js';
import { roundShape } from '../../blocks/roundShape.js';
import { smallFrame, studs } from '../../blocks/smallWall.js';
import { norm, rad } from '../../core/geo.js';
import { everyShapes } from '../../core/model.js';

const S = 45, SLOPE = 8, VENT = 55, RH = 600;               // timber; roof pitch; ventilation strip; height of the run
const JOIST = 95, WHEEL = 130, AXLE = 115, BAR = { z: 612, out: 600 }, FALL = 0.07;   // floor joists; radius of the wheels; axle in front of the rear; underside of the shafts and how far they stick out in front; their slope

export default {
  id: 'chickenTractor', name: 'Chicken tractor with night house', sv: 'Flyttbar hönsgård med hönshus', category: 'Animals', outside: true,
  description: 'Small hen house on pneumatic wheels with a mesh run on its front, moved by one person like a wheelbarrow: the hens graze, scratch and manure a fresh strip of grass every few days, safe from fox and hawk.',
  parameters: [
    { id: 'hens', label: 'Hens', group: 'Dimensions', type: 'number', min: 3, max: 6, step: 1, defaultValue: 4 },
    { id: 'run', label: 'Run', group: 'Layout', type: 'tick', defaultValue: true },
    finishParameter('linseedPaint'),
  ],
  groups: () => ['structural', 'panel', 'pressureTreated', 'batten'],
  fixMat: () => 'hotDipGalvanised',
  build(p, b) {
    const W = 900 + (p.hens - 3) * 60, D = 700, X = W / 2 + S, Y = D / 2 + S, zF = 70 + JOIST + TB, ta = Math.tan(rad(SLOPE));
    const zr = (y) => zF + 560 + (Y - y) * ta;
    const k = /** @type {any} */ ({ b, p, X, Y, zF, ta, ca: Math.cos(rad(SLOPE)), sa: Math.sin(rad(SLOPE)), zr, slope: SLOPE });
    raisedFloor(b, { X, Y, joist: JOIST, skidEnd: 65 });
    k.open = { u0: -130, u1: 130, z0: zF, z1: zF + 330, door: true };
    const wr = (Math.floor((2 * X - 338) / 97) * 97 - 62) / 2;        // the door over it takes whole boards of 95 with 2 mm between them
    k.rear = { u0: -wr, u1: wr, z0: zF, z1: zF + 430, door: true };
    hutWalls(k, { frontOpenings: [k.open], rearOpenings: [k.rear], vent: VENT, rearExplanation: 'frame 45 × 45 with the opening for eggs and cleaning' });
    vent(k);
    rampDoor(k); cleaningDoor(k); perch(k); wheels(k);
    const R = liftOffRoof(k);
    for (const x of [-X + 120, X - 120]) b.hardware({ id: 'cabinHook', pos: [x, -Y - TB, zr(-Y) - 90], n: [0, -1, 0], as: [0, 0, 1], size: [90, 20, 3], label: 'casement stay (holds the roof)', explanation: 'eye in the front roof lath, hook on the wall: the roof does not blow off' });
    const L = p.run ? run(k) : 0;
    report(k, { W, D, R, L });
  },
};

function vent({ b, X, Y, zr }) {
  const za = zr(-Y) - VENT - 30, zc = zr(-Y + S) - 8;
  b.cladding({ name: 'Ventilation mesh', poly: [[-X, -Y - 1, za], [X, -Y - 1, za], [X, -Y - 1, zc], [-X, -Y - 1, zc]], n: [0, -1, 0], as: [1, 0, 0], t: 1, colour: '#8c9196', kg: 0.3, seeThrough: 0.6, mesh: true });
}

/** Perch over the width between two ledges, higher than the nest boxes. */
function perch({ b, X, zF }) {
  const z = zF + 260, y = 60;
  b.begin('Perch', 'perch on two uprights, lifts out for cleaning');
  for (const s of [-1, 1]) {
    const x = s * (X - 130);
    b.block({ name: 'Perch upright', section: '45x45', min: [x - 22.5, y - 22.5, zF], max: [x + 22.5, y + 22.5, z] });
    for (const d of [-1, 1]) b.screw({ pos: [x + d * 9, y + 22.5, zF + 20], dir: [0, -0.7, -0.714], through: 28, receive: TB, insertion: 12, type: 'woodScrew', label: 'perch upright–floor (at an angle)' });
    for (const d of [-9, 9]) b.screw({ pos: [x + d, y, z + 45], dir: [0, 0, -1], through: 45, receive: 200, insertion: 55, type: 'structuralScrew5', label: 'perch–upright' });
  }
  b.block({ name: 'Perch', section: '45x45', min: [-X + 70, y - 22.5, z], max: [X - 70, y + 22.5, z + 45], remark: 'round over the top edges; untreated' });
  b.end();
}

/** Pneumatic wheels on an axle through the floor joists, near the centre of gravity, and two shafts with a bar in front: one person lifts the bar and pulls, as with a wheelbarrow turned round. */
function wheels(k) {
  const { b, X, Y } = k, xo = X + TB, ya = Y - AXLE, x1 = xo + 30, half = x1 + 105;
  b.begin('Wheels and pulling bar', 'axle through the floor joists, two shafts along the sides with a bar between them');
  roundShape(b, 'Axle Ø20', [-half, ya, WHEEL], 0, 10, 2 * half, '#8d9095');
  b.article(2 * half > 1200 ? 'cartAxle20Long' : 'cartAxle20', 1, `in one piece, sawn to ${Math.round(2 * half)} mm`);
  for (const d of b.parts.filter((q) => q.name === 'Floor joist')) b.hole({ pos: [d.middle[0] - S / 2, ya, WHEEL], dir: [1, 0, 0], d: 22, L: S, label: 'hole Ø22 for the axle' });
  for (const s of [-1, 1]) {
    roundShape(b, 'Wheel Ø260', [s > 0 ? x1 : -x1 - 85, ya, WHEEL], 0, WHEEL, 85, '#33383c');
    b.hardware({ id: 'trolleyWheel260', pos: [s * (x1 + 88), ya, WHEEL], n: [s, 0, 0], as: [0, 0, 1], size: [60, 60, 6], shape: false, label: 'wheel hub', explanation: 'sack truck wheel with a washer and split pin on both sides' });
    // shaft: bolted to the corner studs of front and rear wall, tapered towards the bar
    const x0 = s > 0 ? xo : -xo - S, yb = -Y - TB - BAR.out, yr = Y + TB, up = norm([0, 1, -FALL]), cf = up[1];
    const top = (/** @type {number} */ y) => BAR.z + 70 - (y - yb) * FALL, low = (/** @type {number} */ y) => top(y) - 70 / cf;
    b.part({ name: 'Shaft', section: '45x70', groups: ['structural'], poly: [[x0, yb, top(yb) - 45], [x0, yb, top(yb)], [x0, yr, top(yr)], [x0, yr, low(yr)], [x0, -Y - TB, low(-Y - TB)]], n: [1, 0, 0], as: up, length: (yr - yb) / cf, remark: 'ends plumb, slopes down to the rear; underside tapered from 70 to 45 mm in front of the house; round the edges' });
    for (const y of [-Y + S / 2, Y - S / 2]) b.bolt({ pos: [s * (xo + S), y, top(y) - 35], dir: [-s, 0, 0], clamp: S + TB + S, d: 8, label: 'shaft–corner stud' });
    for (const d of [-9, 9]) b.screw({ pos: [s * (xo + S), yb + 32 + d, BAR.z + 46.5 + d], dir: [-s, 0, 0], through: S, receive: 400, insertion: 55, type: 'structuralScrew5', label: 'shaft–pulling bar' });
  }
  b.block({ name: 'Pulling bar', section: '45x45', groups: ['structural'], min: [-xo, -Y - TB - BAR.out + 10, BAR.z + 20], max: [xo, -Y - TB - BAR.out + 55, BAR.z + 65], remark: 'round all edges well: this is the grip' });
  b.end();
}

/** Mesh run in front of the house: two side panels, two ends, cross rails and a hatch. */
function run({ b, p, X, Y }) {
  const L = Math.max(1500, Math.ceil((p.hens * 0.75e6) / (2 * X) / 100) * 100), y1 = -Y - TB - 5, y0 = y1 - L, G = { groups: ['structural'] };
  b.newUnit();
  b.begin('Run', 'two side panels, two ends and cross rails; mesh on the outside');
  for (const s of [-1, 1]) smallFrame(axes(b, { o: [s * X, 0, 0], u: [0, 1, 0], v: [-s, 0, 0] }), { u0: y0, u1: y1, z0: 0, z1: RH, at: studs(y0, y1, 700), floor: 0 });
  const cross = (name, y, z) => {
    b.block({ name, section: '45x45', ...G, min: [-X + S, y, z], max: [X - S, y + S, z + S] });
    for (const s of [-1, 1]) for (const d of [-9, 9]) b.screw({ pos: [s * X, y + S / 2 + d, z + S / 2 + d], dir: [-s, 0, 0], through: S, receive: 400, insertion: 55, type: 'structuralScrew5', label: 'run side–cross rail' });
  };
  const yh = y0 + 620, zt = RH - S;
  for (const [y, z] of [[y0 + S, 0], [y0 + S, zt], [y1 - 2 * S, 0], [y1 - 2 * S, zt], [yh, zt]]) cross('Run cross rail', y, z);
  const mesh = (poly, n) => b.cladding({ name: 'Run mesh', poly, n, as: [0, 0, 1].map((v, i) => (n[2] ? [0, 1, 0][i] : v)), t: 1, colour: '#8c9196', mesh: true, seeThrough: 0.5, kg: 0.8 });
  for (const s of [-1, 1]) mesh([[s * (X + 1), y0, 0], [s * (X + 1), y1, 0], [s * (X + 1), y1, RH], [s * (X + 1), y0, RH]], [s, 0, 0]);
  mesh([[-X, y0 - 1, 0], [X, y0 - 1, 0], [X, y0 - 1, RH], [-X, y0 - 1, RH]], [0, -1, 0]);
  mesh([[-X, yh + 20, RH + 1], [X, yh + 20, RH + 1], [X, y1, RH + 1], [-X, y1, RH + 1]], [0, 0, 1]);
  const m2 = (2 * L * RH + 2 * X * RH + 2 * X * L) / 1e6;
  b.article('weldedMesh', Math.ceil(m2 * 11) / 10, 'run, on the outside of the frame; a fox bites through chicken netting');
  b.article('fenceStaples', 1, 'mesh to the frame: every 100 mm');
  // hatch over the first part, to put in food and water; lies on the frame
  const H = axes(b, { o: [0, 0, RH], u: [1, 0, 0], v: [0, 0, -1], w: [0, 1, 0] });
  meshFrame(H, { u: [-X, X], z: [y0, yh + 15], v: 0, name: 'Run hatch', bolt: 'into the top rail; also the grip' });
  // two small wheels at the far end: one person lifts the other end and rolls the run away
  for (const s of [-1, 1]) {
    b.hardware({ id: 'wheelBracket', pos: [s * (X - S / 2), y0 - 2, 110], n: [0, -1, 0], as: [0, 0, 1], size: [90, 40, 5], label: 'wheel with bracket', explanation: 'on the corner stud of the run, 5 mm clear of the ground' });
    roundShape(b, 'Wheel Ø200', [s * (X - S / 2) - 20, y0 - 112, 105], 0, 100, 40, '#33383c');
  }
  b.end();
  // one eye on the top rail of the run, one right above it in the corner stud of the house, a carabiner through both
  for (const s of [-1, 1]) {
    const x = s * (X - S / 2);
    b.hardware({ id: 'eyeScrew', pos: [x, y1 - 25, RH], n: [0, 0, 1], as: [1, 0, 0], size: [16, 16, 3], label: 'eye screw for the carabiner', explanation: 'on the top rail of the run' });
    b.hardware({ id: 'eyeScrew', pos: [x, -Y - TB, RH + 45], n: [0, -1, 0], as: [1, 0, 0], size: [16, 16, 3], label: 'eye screw for the carabiner', explanation: 'through the wall board into the corner stud of the house' });
  }
  b.article('carabiner', 2, 'run to the eyes on the house');
  b.size('side', [0, y0, 0], [0, y1, 0], 'h', 'lower', 1);
  b.size('side', [0, y0, 0], [0, y0, RH], 'v', 'left', 0);
  return L;
}

/** House and run apart: weight with what is not drawn (wheels and bolts; hinges and staples of the run), and what to lift. */
function weights(b, Y) {
  const inRun = (/** @type {any} */ d) => d.middle[1] < -Y - TB - 20 && !/Shaft|Pulling bar|Roof|Drip/.test(d.name), all = everyShapes(b), axle = Y - AXLE;
  const house = balance(b, { parts: all.filter((d) => !inRun(d)), extra: [{ kg: 6, at: [0, axle, WHEEL] }, { kg: 2, at: [0, 0, BAR.z] }] });
  const run = balance(b, { parts: all.filter(inRun), extra: [{ kg: 3, at: [0, 0, 0] }] });
  return { house, run, place: { along: 1, axle, grip: -Y - TB - BAR.out + 32 } };
}

function report({ b, p, X, Y, zr, open }, { W, D, R, L }) {
  b.bending({ name: 'Floor boards (a knee on the floor while cleaning)', L: 480, t: TB, w: 120, n: 2, P: 600 });
  b.article('chickenWire', Math.ceil((2 * X * 0.12) / 100) / 10, 'ventilation strip high in the front wall, stapled every 5 cm to the frame');
  b.infoLine('House (W × D × H)', `${Math.round(2 * R.x1)} × ${Math.round(R.ye - R.ya)} × ${Math.round(zr(R.ya) + 25)} mm`);
  b.infoLine('Room in the house', `${((W * D) / 1e6).toFixed(2)} m² for ${p.hens} hens, ${Math.round((W * 2 - 90) / 2 / p.hens)} mm of perch each`);
  if (L) b.infoLine('Run', `${2 * X} × ${L} mm = ${((2 * X * L) / 1e6).toFixed(1)} m²`);
  const kg = weights(b, Y);
  rollInfo(b, kg.house, kg.place, 'Moving the house');
  if (L) { const lift = Math.ceil(kg.run.kg / 2); b.infoLine('Moving the run', `± ${Math.round(kg.run.kg)} kg, of which ± ${lift} kg to lift at the house end: one person`); }
  b.message('info', 'Move house and run every two to four days, before the grass is bare. One person can do it: close the ramp, unhook the run, lift it at the house end and roll it on; then lift the bar of the house about 200 mm and pull it after. On a slope or in long wet grass do it with two.');
  b.message('info', 'Meant for the season. In winter hens need a larger, dry house; keep them near the home. The keeping of hens, also a few, has to be registered with Jordbruksverket in Sweden; in the Netherlands ask your municipality.');
  b.message('info', 'Fox and marten dig: lay the run flat on the ground without gaps, close the ramp every evening and clip the carabiners in. Give shade over a third of the run and water at both ends in summer.');
  b.message('info', 'Set two nest boxes of 300 × 300 mm with straw on the floor, lower than the perch, or hens will sleep in them. Collect the eggs through the rear door.');
  b.size('front', [-X - TB, 0, 0], [X + TB, 0, 0], 'h', 'lower', 0);
  b.size('front', [R.x1, 0, 0], [R.x1, 0, zr(R.ya)], 'v', 'right', 0);
  b.size('front', [open.u0, -Y, open.z0], [open.u1, -Y, open.z0], 'h', 'lower', 1);
  b.size('side', [0, -Y - TB, 0], [0, Y + TB, 0], 'h', 'lower', 0);
  b.step('Clamp the floor joists together and drill the hole Ø22 for the axle through all of them. Screw them between the rim joists, lay the frame on the treated skids with the bevelled ends at the rear and screw the floor boards on.');
  b.step('Build the frames of the front and rear wall flat, stand them on the floor and connect them with the bottom rails and sloping top rails of the two ends.');
  b.step('Screw the boards on from the inside, sawing the door openings first. Staple the ventilation mesh to the front frame.');
  b.step('Screw the trim as thick as the doors on: a board under the ramp opening, boards beside both openings. Screw the rungs on the ramp door and hang it on the two hinges at the bottom. Build the cleaning door and hang it in the rear.');
  b.step('Fit the perch. Push the axle through the holes in the floor joists and fix the wheels with washers and split pins. Bolt the shafts to the corner studs and screw the bar between them. Build the roof on the finished walls, lay it on and hook it.');
  if (L) b.step('Build the two side panels of the run flat, join them with the cross rails and staple the mesh on the outside. Hang the hatch. Turn two eye screws in the top rails and two in the corner studs of the house just above them, and clip run and house together with the carabiners.');
}
