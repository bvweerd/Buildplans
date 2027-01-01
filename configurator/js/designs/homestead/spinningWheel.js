// Spinning wheel on one post: the drive wheel hangs in front of the post on a short axle, the flyer sits above it, the treadle in
// front. No lathe: the rim is glued from straight segments and routed round on a trammel. Only the flyer with its bobbin is bought.
import { axes } from '../../blocks/basis.js';
import { halfLap } from '../../blocks/halfLap.js';
import { finishParameter } from '../../blocks/parameters.js';
import { boxShape, roundShape } from '../../blocks/roundShape.js';

const T = 21, N = 8, SW = 69;                              // board; segments per layer of the rim; width of their boards
const XP = 22.5, YP = 78, PD = 95, GAP = 67.5;             // core of the post; front and depth of the post; inside of the runners
const YF = -470, YR = 300, BEAM = 70;                      // ends of the runners; height of the flyer beam
const PIVOT = -330, PIN = -20.5, CRANK = 35, CLEAR = 85;   // treadle axle; crank pin (y) and its radius; flyer above the beam
const WHORL = [80, 62, 47, 33];                            // grooves of the bought flyer
const STEEL = '#b9bec3', KIT = '#b98a5a', CORD = '#7d8b99';

export default {
  id: 'spinningWheel', name: 'Spinning wheel with Scotch tension', sv: 'Spinnrock med skotsk broms', category: 'Workshop', outside: false,
  description: 'Spins wool and flax to yarn for knitting or the loom: a compact upright wheel with one treadle and four speeds, made without a lathe. The flyer with its bobbin is a standard spare part you buy.',
  parameters: [
    { id: 'wheel', label: 'Drive wheel', group: 'Dimensions', type: 'choice', defaultValue: '460', options: [{ value: '400', label: 'Ø400: low, for children and thick yarn' }, { value: '460', label: 'Ø460: all-round' }, { value: '520', label: 'Ø520: faster, for thin yarn and tall people' }], hint: 'a larger wheel spins faster and lifts the yarn opening' },
    { id: 'kate', label: 'Bobbin rack for plying', group: 'Layout', type: 'tick', defaultValue: false, hint: 'with two extra bobbins: twist two threads into one yarn' },
    { id: 'niddy', label: 'Hand skein winder (niddy-noddy)', group: 'Layout', type: 'tick', defaultValue: true, hint: 'one round is 1.5 m: measures the yarn and makes a skein for washing' },
    finishParameter('furnitureOil'),
  ],
  groups: () => ['structural', 'planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const R = Number(p.wheel) / 2, za = R + 85, zb = za + R + 8 + BEAM, zo = zb + CLEAR, A = axes(b), k = { R, za, zb, zo };
    stand(b, A, k);
    driveWheel(b, A, k);
    treadle(b, A, k);
    flyer(b, A, k);
    if (p.kate) kate(b, A);
    if (p.niddy) niddyNoddy(b, A);
    b.bending({ name: 'Treadle (a foot that stamps)', L: 330, t: T, w: 118, P: 250 });
    b.tilt({ name: 'a hand that leans sideways on the flyer', P: 25, armLoad: zo, armWeight: 240 });
    b.infoLine('Outside dimension (W × D × H)', `480 × ${YR - YF} × ${zo + 45} mm`);
    b.infoLine('Height of the yarn opening', `${zo} mm`);
    b.infoLine('Turns of the flyer per treadle stroke', WHORL.map((d) => (2 * R / d).toFixed(1)).join(' / '));
    b.message('info', 'Buy the flyer first and measure its length and both bearings: they decide the holes in the maidens. The rear maiden slides in a slot of 50 mm; it fits flyers of 190 to 240 mm between the bearings.');
    b.message('info', 'Scotch tension: a cord with a spring over the bobbin brakes it, so the flyer winds the yarn on. Turn the peg only so far that the yarn is just pulled in.');
    b.message('info', 'Keep long hair, sleeves and small children away from the flyer: its hooks turn fast. Take the drive band off when you put the wheel away.');
    b.message('info', 'The wheel has to run true and balanced: turn it by hand, mark the side that always sinks and drill a few shallow holes in the rear of the rim there.');
    steps(b, p);
    b.size('front', [-240, 0, 0], [240, 0, 0], 'h', 'lower', 0);
    b.size('front', [-240, 0, 0], [-240, 0, zo], 'v', 'left', 0);
    b.size('side', [0, YF, 0], [0, YR, 0], 'h', 'lower', 0);
  },
};

function steps(b, p) {
  b.step('Saw sixteen segments with 22.5° on both ends. Glue eight to a ring on a flat board with paper under it, and the second ring on top with the joints shifted by half a segment.');
  b.step('Glue and screw the spoke boards and the hub block on the ring. Drill the centre hole, put the router on a trammel on that hole and rout the outside round; then a V-groove of 4 mm deep in the edge for the drive band.');
  b.step('Glue the post from three layers: the middle one is shorter, so a slot stays open at the top for the flyer beam. Drill the axle hole square to the post on a drill press and press in the two bearings.');
  b.step('Notch the feet and the runners half and half, glue them, and bolt the runners to the post.');
  b.step('Clamp the wheel between washers and two lock nuts on the axle and slide it through the bearings. It has to turn for a minute after one push.');
  b.step('Hang the treadle on its rod, tie the connecting rod to it with leather or cord and put its bearing on the crank pin.');
  b.step('Bolt the flyer beam in the slot, screw the front maiden on and fit the flyer, the drive band and the brake cord.');
  if (p.niddy) b.step('Skein winder: hollow the ends of the two arms, round the grip and glue and screw an arm on each end, at right angles to each other.');
}

/** Post of three layers, two runners, two half-lapped feet and the beam that carries the flyer. */
function stand(b, A, { za, zb }) {
  b.begin('Post', 'three layers glued; the slot at the top takes the flyer beam');
  A.block('Post core', '45x95', [-XP, YP, 0], [XP, YP + PD, zb - BEAM], { glued: true });
  for (const s of [-1, 1]) A.block('Post side', '45x95', [s * XP, YP, 0], [s * GAP, YP + PD, zb + 15], { glued: true, chamfer: { direction: [0, 0, 1], size: 10 } });
  for (const z of [120, za - 90, za + 90]) for (const e of [-1, 1]) A.screw([XP, YP + PD / 2 + e * 25, z + e * 8], [-1, 0, 0], { through: 45, receive: 45, insertion: 35, type: 'structuralScrew5', label: 'post core–left post side (+ glue); the right side is glued over the heads' });
  b.glue(4);
  for (const [y, d] of [[YP, 1], [YP + PD, -1]]) A.hole([0, y, za], [0, d, 0], { d: 28, L: 8, label: 'bearing seat Ø28, 8 deep' });
  A.hole([0, YP, za], [0, 1, 0], { d: 14, L: PD, label: 'axle hole Ø14' });
  b.end();
  for (const [y, n] of [[YP, -1], [YP + PD, 1]]) b.hardware({ id: 'bearing6001', pos: [0, y, za], n: [0, n, 0], as: [1, 0, 0], size: [28, 28, 1], colour: STEEL, label: 'ball bearing 6001', explanation: 'pressed in the post, flush' });
  b.begin('Base', 'two runners bolted to the post, two cross feet half-lapped into them');
  const runs = [-1, 1].map((s) => A.block('Runner', '45x70', [s * GAP, YF, 0], [s * (GAP + 45), YR, 70], { chamfer: [{ direction: [0, -1, 0], size: 15 }, { direction: [0, 1, 0], size: 15 }] }));
  for (const y of [YF + 50, YR - 95]) {
    const foot = A.block('Cross foot', '45x70', [-240, y, 0], [240, y + 45, 70], { chamfer: [{ direction: [-1, 0, 0], size: 15 }, { direction: [1, 0, 0], size: 15 }] });
    for (const [i, r] of runs.entries()) halfLap(b, r, foot, [(i ? 1 : -1) * (GAP + 22.5), y + 22.5, 35]);
  }
  for (const y of [YP + 33, YP + PD - 33]) b.bolt({ pos: [-GAP - 45, y, 35], dir: [1, 0, 0], clamp: 2 * GAP + 90, d: 8, label: 'runners–post' });
  b.end();
}

/** Ring of two layers of segments, boards as spokes behind it and a hub block in front of them. */
function driveWheel(b, A, { R, za }) {
  const di = R - 58, half = Math.floor(Math.sqrt(R * R - 34.5 ** 2)) - 1, step = Math.PI / N;
  const at = (/** @type {number} */ r, /** @type {number} */ a, /** @type {number} */ y) => [r * Math.sin(a), y, za + r * Math.cos(a)];
  b.newUnit();
  b.begin('Drive wheel', 'two rings of eight segments, spoke boards behind them and a hub block');
  for (const layer of [0, 1]) for (let i = 0; i < N; i++) {
    const m = (2 * i + (layer ? 0 : 1)) * step, y = layer * T, arc = [-1, -0.5, 0, 0.5, 1].map((f) => at(R, m + f * step, y));
    b.part({ name: 'Rim segment', section: '21x69', poly: [...arc, at(di / Math.cos(step), m + step, y), at(di / Math.cos(step), m - step, y)], n: [0, 1, 0], as: [Math.cos(m), 0, -Math.sin(m)], length: Math.ceil(2 * Math.tan(step) * (di + SW)), angleA: 22.5, angleB: 22.5, glued: true, remark: 'rout the circle when the ring is glued' });
  }
  b.glue(3 * N);
  const spoke = { glued: true, remark: 'round the ends with the rim' };
  A.block('Spoke board', '21x69', [-half, 2 * T, za - 34.5], [half, 3 * T, za + 34.5], spoke);
  for (const s of [-1, 1]) A.block('Short spoke board', '21x69', [-34.5, 2 * T, za + s * 34.5], [34.5, 3 * T, za + s * half], spoke);
  A.block('Hub block', '45x145', [-72.5, -3, za - 72.5], [72.5, 42, za + 72.5], { glued: true, chamfer: [{ direction: [1, 0, 0], size: 40 }, { direction: [-1, 0, 0], size: 40 }], remark: 'eight-sided; counterbore Ø35 × 16 for the axle nut' });
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const e of [-1, 1]) {
    const w = e * 20;
    A.screw([dx * 55 + dz * w, 3 * T, za + dz * 55 + dx * w], [0, -1, 0], { through: T, receive: 45, insertion: 29, type: 'woodScrew', label: 'spoke board–hub block (from behind, + glue)' });
    A.screw([dx * (R - 32) + dz * w, 3 * T, za + dz * (R - 32) + dx * w], [0, -1, 0], { through: T, receive: 2 * T, insertion: 29, type: 'woodScrew', label: 'spoke board–rim (from behind, + glue)' });
  }
  b.glue(6);
  A.hole([0, 3 * T, za], [0, -1, 0], { d: 12, L: 66, label: 'axle hole Ø12' });
  A.hole([0, -3, za], [0, 1, 0], { d: 35, L: 16, label: 'counterbore Ø35 for the axle nut' });
  A.hole([0, 42, za + CRANK], [0, -1, 0], { d: 8, L: 45, label: 'crank pin M8, head let in at the rear' });
  b.hardware({ id: 'spinAxle', pos: [0, 3 * T, za], n: [0, 1, 0], as: [1, 0, 0], size: [36, 36, 3], colour: STEEL, label: 'axle M12 with washers and lock nuts', explanation: 'clamps the wheel; runs in the two bearings' });
  b.end();
  roundShape(b, 'Axle', [0, 10, za], 1, 6, YP + PD + 12, STEEL);
  roundShape(b, 'Axle nut', [0, YP + PD + 2, za], 1, 10, 10, STEEL);
}

/** Treadle on a rod between the runners; a lath with a bearing turns the wheel. */
function treadle(b, A, { za }) {
  const zp = 40, top = zp + 22.5, zc = za + CRANK;
  b.newUnit();
  b.begin('Treadle', 'board on two cross battens, screwed from below; turns on a steel rod');
  A.block('Treadle board', '21x118', [-59, PIVOT - 30, top], [59, -4, top + T], { visible: 'upper', loose: true, remark: 'round over all edges; cord holes Ø5 at the rear' });
  A.block('Treadle pivot batten', '45x45', [-59, PIVOT - 22.5, zp - 22.5], [59, PIVOT + 22.5, top], { loose: true });
  A.block('Treadle end batten', '21x43', [-59, -50, top - T], [59, -7, top], { loose: true });
  for (const x of [-38, 38]) {
    A.screw([x, PIVOT + Math.sign(x) * 11, zp - 22.5], [0, 0, 1], { through: 45, receive: T, insertion: 15, type: 'woodScrew', label: 'pivot batten–treadle board (from below, + glue)' });
    for (const y of [-40, -18]) A.screw([x + (y === -18 ? 8 : -8), y, top - T], [0, 0, 1], { through: T, receive: T, insertion: 14, type: 'woodScrew', label: 'end batten–treadle board (from below, + glue)' });
  }
  b.glue(2);
  b.end();
  for (const s of [-1, 1]) A.hole([s * (GAP + 45), PIVOT, zp], [-s, 0, 0], { d: 12, L: 45, label: 'treadle rod Ø12' });
  A.hole([-59, PIVOT, zp], [1, 0, 0], { d: 13, L: 118, label: 'treadle rod Ø12, turns' });
  roundShape(b, 'Treadle rod Ø12', [-GAP - 40, PIVOT, zp], 0, 6, 2 * GAP + 80, STEEL);
  b.article('roundBar12', 0.3, 'treadle rod, sawn to 215 mm');
  b.newUnit();
  b.begin('Connecting rod', 'lath with a small bearing on the crank pin');
  A.block('Connecting rod', '21x43', [-21.5, PIN - T / 2, top + T + 25], [21.5, PIN + T / 2, zc + 30], { loose: true, remark: 'taper to 25 mm below the bearing; cord hole Ø5 at the lower end' });
  A.hole([0, PIN - T / 2, zc], [0, 1, 0], { d: 22, L: 7, label: 'bearing seat Ø22, 7 deep' });
  A.hole([0, PIN - T / 2, zc], [0, 1, 0], { d: 10, L: T, label: 'crank pin' });
  b.hardware({ id: 'bearing608', pos: [0, PIN - T / 2, zc], n: [0, -1, 0], as: [1, 0, 0], size: [22, 22, 1], colour: STEEL, label: 'ball bearing 608', explanation: 'on the crank pin M8 × 90 with a lock nut' });
  b.end();
  roundShape(b, 'Crank pin', [0, PIN - T / 2 - 8, zc], 1, 4, 30, STEEL);
  for (const x of [-10, 10]) b.cladding({ name: 'Leather cord', poly: [[x - 2, PIN - 2, top + T], [x + 2, PIN - 2, top + T], [x + 2, PIN - 2, top + T + 40], [x - 2, PIN - 2, top + T + 40]], n: [0, 1, 0], as: [0, 0, 1], t: 4, colour: '#7a4a2a' });
}

/** Beam in the slot of the post with two maidens; the bought flyer turns between them in the plane of the wheel. */
function flyer(b, A, { R, za, zb, zo }) {
  const yr = 200, W = 47.5;
  b.begin('Flyer beam', 'lies in the slot of the post, two bolts');
  A.block('Flyer beam', '45x70', [-XP, -95, zb - BEAM], [XP, YR, zb], { visible: 'upper', chamfer: [{ direction: [0, -1, 0], size: 20 }, { direction: [0, 1, 0], size: 20 }] });
  for (const y of [YP + 30, YP + PD - 30]) b.bolt({ pos: [-GAP, y, zb - 35], dir: [1, 0, 0], clamp: 2 * GAP, d: 8, label: 'post–flyer beam' });
  b.end();
  const maiden = (/** @type {string} */ name, /** @type {number} */ y, /** @type {number} */ s, /** @type {number} */ d) => {
    b.begin(name, 'upright screwed and glued on a block');
    A.block('Maiden block', '45x45', [-W, y + s * T, zb], [W, y + s * (T + 45), zb + 45]);
    A.block('Maiden', '21x95', [-W, y, zb], [W, y + s * T, zo + 35], { visible: 'upper', chamfer: [{ direction: [0, 0, 1], size: 25 }], remark: 'round over the top' });
    for (const [x, z] of [[-33, 14], [33, 14], [-20, 32], [20, 32]]) A.screw([x, y, zb + z], [0, s, 0], { through: T, receive: 45, insertion: 29, type: 'woodScrew', label: 'maiden–block (+ glue)' });
    b.glue(1);
    A.hole([0, y, zo], [0, s, 0], { d, L: T, label: d > 15 ? 'seat for the front bearing of the flyer, after its size' : 'seat for the rear bearing of the flyer, after its size' });
    b.end();
  };
  maiden('Front maiden', -14, -1, 19);
  for (const dy of [-11, 11]) A.screw([dy / 2, -57.5 + dy, zb - BEAM], [0, 0, 1], { through: BEAM, receive: 45, insertion: 30, type: 'structuralScrew5', label: 'flyer beam–front maiden (from below, + glue)' });
  b.glue(1);
  maiden('Rear maiden', yr, 1, 10);
  b.bolt({ pos: [0, yr + T + 22.5, zb + 45], dir: [0, 0, -1], clamp: BEAM + 45, d: 8, label: 'rear maiden, slides and turns: wing nut below, slot 9 × 58 in the beam', nut: 'nutWing' });
  // the bought flyer
  b.article('flyerKit', 1, 'between the maidens');
  b.article('spinningSet', 1, 'drive band over the wheel and the flyer, brake cord with spring over the bobbin');
  roundShape(b, 'Flyer tube', [0, -48, zo], 1, 8, 56, STEEL);
  for (const [i, d] of WHORL.entries()) roundShape(b, 'Flyer pulley', [0, 4 + i * 10, zo], 1, d / 2, 10, KIT);
  for (const s of [-1, 1]) boxShape(b, 'Flyer arm', [s > 0 ? 54 : -62, 44, zo - 8], [s > 0 ? 62 : -54, 190, zo + 8], KIT);
  boxShape(b, 'Flyer arm', [-62, 44, zo - 8], [62, 54, zo + 8], KIT);
  roundShape(b, 'Bobbin', [0, 58, zo], 1, 42, 8, KIT); roundShape(b, 'Bobbin', [0, 66, zo], 1, 30, 100, '#efe6d2'); roundShape(b, 'Bobbin', [0, 166, zo], 1, 42, 12, KIT);
  roundShape(b, 'Flyer spindle', [0, 178, zo], 1, 4, 46, STEEL);
  // drive band: tangent to the rim and the pulley
  const r = WHORL[1] / 2, D = zo - za, c = (R - r) / D, s0 = Math.sqrt(1 - c * c);
  for (const s of [-1, 1]) b.cladding({ name: 'Drive band', poly: [[s * R * s0, 19, za + R * c], [s * (R * s0 + 3), 19, za + R * c], [s * (r * s0 + 3), 19, zo + r * c], [s * r * s0, 19, zo + r * c]], n: [0, 1, 0], as: [0, 0, 1], t: 3, colour: CORD });
  A.hole([XP, 275, zb - 30], [-1, 0, 0], { d: 8, L: 45, label: 'tension peg of the brake cord Ø8' });
  roundShape(b, 'Tension peg', [-XP - 8, 275, zb - 30], 0, 4, 90, KIT);
}

/** Loose rack with three rods for bobbins. */
function kate(b, A) {
  const u = 420, v = -150;
  b.newUnit();
  b.begin('Bobbin rack', 'heavy board with three steel rods');
  A.block('Rack board', '45x95', [u, v, 0], [u + 95, v + 340, 45], { visible: 'upper', remark: 'round over the edges' });
  for (const i of [0, 1, 2]) {
    const y = v + 60 + i * 110;
    A.hole([u + 47.5, y, 45], [0, 0, -1], { d: 6, L: 30, label: 'rod Ø6, glued in' });
    roundShape(b, 'Bobbin rod', [u + 47.5, y, 15], 2, 3, 190, STEEL);
    if (i < 2) { roundShape(b, 'Bobbin', [u + 47.5, y, 50], 2, 42, 10, KIT); roundShape(b, 'Bobbin', [u + 47.5, y, 60], 2, 30, 100, '#efe6d2'); roundShape(b, 'Bobbin', [u + 47.5, y, 160], 2, 42, 10, KIT); }
  }
  b.end();
  b.article('spareBobbin', 2, 'for the bobbin rack');
  b.article('steelRod6', 1, 'three pieces of 190 mm for the bobbin rack');
}

/** Niddy-noddy: two arms at right angles on a grip; the yarn runs four times from arm to arm, 1.5 m a round. */
function niddyNoddy(b, A) {
  const u = -420, a = 120, L = 334, z = 130, v = -L / 2 - 21.5;    // 4 · √(L² + 2a²) = 1500
  b.newUnit();
  b.begin('Skein winder', 'two arms at right angles on a grip, screwed and glued');
  A.block('Skein winder grip', '21x43', [u - 10.5, v, z - 21.5], [u + 10.5, v + L + 43, z + 21.5], { loose: true, remark: 'round over well: you hold it in the middle' });
  A.block('Skein winder arm', '21x43', [u - a, v, z + 21.5], [u + a, v + 43, z + 42.5], { loose: true, remark: 'hollow out the ends a little, so the yarn stays on' });
  A.block('Skein winder arm', '21x43', [u + 10.5, v + L, z - a], [u + 31.5, v + L + 43, z + a], { loose: true, remark: 'hollow out the ends a little, so the yarn stays on' });
  for (const e of [-1, 1]) {
    A.screw([u + e * 3, v + 21.5 + e * 12, z + 42.5], [0, 0, -1], { through: T, receive: 43, insertion: 29, type: 'woodScrew', label: 'arm–grip (+ glue)' });
    A.screw([u + 31.5, v + L + 21.5 + e * 12, z + e * 10], [-1, 0, 0], { through: T, receive: T, insertion: 14, type: 'woodScrew', label: 'arm–grip (+ glue)' });
  }
  b.glue(2);
  b.end();
}
