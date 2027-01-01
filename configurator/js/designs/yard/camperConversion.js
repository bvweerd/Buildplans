// Bed and kitchen for a van that go in and out in a quarter of an hour. Two modules: at the rear door three frames with two long
// drawers (one with a loose worktop on it: the kitchen, used standing outside), in front of it three lower frames with two loose slat
// panels over the luggage. Everything stands on the load floor between the wheel arches and is held by straps to the lashing eyes.
// Origin: load floor at the rear door, in the middle; x across, y forwards into the van, z up.
import { axes } from '../../blocks/basis.js';
import { dowelJoint } from '../../blocks/dowel.js';
import { drawer } from '../../blocks/drawer.js';
import { lid } from '../../blocks/lid.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { glued } from '../../blocks/pineCabinet.js';
import { boxShape, roundShape } from '../../blocks/roundShape.js';
import { ownWeight } from '../../blocks/wallHanging.js';

const P = 45, RAIL = 70, SLAT = 28, SW = 70, END = 22;       // posts 45 × 45, top rails 45 × 70, slats 28 × 70, end boards 22 × 95
const MOD = 700, NL = 600, KERB = 95;                          // depth of the rear module, drawer runners, lower rail that carries them
const STRAP = 35, PLAY = 15;                                   // width of a strap; room to the wheel arches on either side
/** Vans: length of the load floor × width between the wheel arches × inside height. */
const VANS = {
  caddy: ['VW Caddy Maxi class', 2150, 1230, 1275], transporter: ['VW Transporter short class', 2570, 1240, 1410],
  trafic: ['Renault Trafic / Opel Vivaro short class', 2530, 1260, 1380], custom: ['Ford Transit Custom short class', 2600, 1390, 1400],
  ducato: ['Fiat Ducato L2H2 class', 3120, 1420, 1930],
};
const own = (p) => p.van === 'own';

export default {
  id: 'camperConversion', name: 'Removable camper module for a van', sv: 'Lös campinginredning till skåpbil', category: 'Yard & outdoor living', outside: false,
  description: 'Bed platform with two long drawers and a pull-out kitchen for the rear door of a van. It is strapped to the lashing eyes, so nothing is drilled and it comes out again.',
  parameters: [
    { id: 'van', label: 'Van', group: 'Dimensions', type: 'choice', defaultValue: 'transporter', options: [...Object.entries(VANS).map(([value, [label, , w]]) => ({ value, label: `${label} (${w} mm between the arches)` })), { value: 'own', label: 'My own size' }] },
    number('vanWidth', 'Width between the wheel arches', 1000, 1450, 1200, { isVisible: own, hint: 'the narrowest place, lining included' }),
    number('vanLength', 'Length of the load floor', 1900, 3500, 2400, { isVisible: own, hint: 'from the closed rear door to the seats or the bulkhead' }),
    number('vanHeight', 'Inside height', 1000, 2100, 1350, { isVisible: own }),
    number('bed', 'Length of the bed', 1800, 2050, 1900, { hint: 'your own length + 100' }),
    number('height', 'Height of the slats', 340, 500, 380, { hint: 'above the load floor; the mattress comes on top. Higher gives deeper drawers and less room to sit' }),
    { id: 'kitchen', label: 'Worktop on the right-hand drawer', group: 'Options', type: 'tick', defaultValue: true },
    { id: 'mattress', label: 'Show a folding mattress of 100 mm', group: 'Options', type: 'tick', defaultValue: false },
    { id: 'pulledOut', label: 'Show the kitchen drawer pulled out', group: 'Options', type: 'tick', defaultValue: false, isVisible: (p) => p.kitchen },
    finishParameter('furnitureOil'),
  ],
  groups: () => ['structural', 'planed', 'panel', 'batten'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const k = layout(b, p);
    rearModule(k);
    frontModule(k);
    joinModules(k);
    drawers(k);
    for (const d of b.parts) if (['Post', 'Lower rail', 'Top rail', 'End board'].includes(d.name)) d.finishing = false;     // hidden, dry: bare wood will do
    if (p.kitchen && p.pulledOut) pulledOut(k);
    if (p.mattress) for (const [y0, y1] of [[0, 640], [640, 1280], [1280, k.L]]) boxShape(b, 'Mattress (not included)', [-k.X, y0 + 2, p.height], [k.X, y1 - 2, p.height + 100], '#7d8fa3');
    finish(k, ownWeight(b));
  },
};

function layout(b, p) {
  const [, vl, vw, vh] = own(p) ? ['', p.vanLength, p.vanWidth, p.vanHeight] : (VANS[p.van] ?? VANS.transporter);
  const L = Math.min(p.bed, vl - 40), W = vw - 2 * PLAY, X = W / 2, H = p.height;
  if (L < p.bed) b.adjusted(`Bed ${L} mm long: the load floor is ${vl} mm.`);
  return { b, p, box: /** @type {any} */ (null), A: axes(b), vl, vh, L, W, X, H, zr: H - SLAT, zp: H - SLAT - RAIL, xs: [-X, -P / 2, X - P] };
}

/** Frame along the van: lower rail between two posts, top rail over them; dowels and glue. y0…y1 = posts, r0…r1 = top rail. */
function sideFrame({ b, A, zp, zr }, x, y0, y1, r0, r1, low) {
  b.begin('Frame', 'lower rail between two posts and a top rail over them, dowels and glue');
  A.block('Lower rail', `45x${low}`, [x, y0 + P, 0], [x + P, y1 - P, low], { remark: 'on the load floor' });
  A.block('Top rail', '45x70', [x, r0, zp], [x + P, r1, zr], { remark: 'on edge, round the ends' });
  const m = x + P / 2;
  for (const [y, s] of [[y0, 1], [y1 - P, -1]]) {
    A.block('Post', '45x45', [x, y, 0], [x + P, y + P, zp]);
    const yc = y + P / 2, yj = s > 0 ? y + P : y;
    dowelJoint(b, { at: [-11, 11].map((d) => A.p(m, yc + d, zp)), dir: [0, 0, 1], d: 10, L: 60, into: 28, seam: [A.p(m, y + 4, zp), A.p(m, y + P - 4, zp)], label: 'post–top rail' });
    dowelJoint(b, { at: [low * 0.27, low * 0.73].map((z) => A.p(m, yj, z)), dir: [0, -s, 0], d: 10, L: 60, into: 28, seam: [A.p(m, yj, 4), A.p(m, yj, low - 4)], label: 'lower rail–post' });
  }
  b.end();
}

/** Two boards over the ends of the three frames, against the posts: they keep the module square. Between them is room for the straps. */
function endBoards({ A, X, xs, zp }, y, s) {
  for (const z of [6, zp - 97]) {
    A.block('End board', '22x95', [-X, y, z], [X, y + END, z + 95], { remark: 'keeps the module square' });
    for (const x of xs) for (const [dx, dz] of [[11, 22], [34, 73]]) A.screw([x + dx, s > 0 ? y + END : y, z + dz], [0, -s, 0], { through: END, receive: P, insertion: 33, type: 'woodScrew', label: 'end board–post' });
  }
}

/** Slats across the van over [a, b], ± 35 mm apart. */
function slatPlaces(a, c) {
  const n = Math.max(2, Math.round((c - a + 35) / (SW + 35))), step = (c - a - SW) / (n - 1);
  return Array.from({ length: n }, (_, i) => ({ a0: a + i * step, a1: a + i * step + SW, rip: undefined }));
}

function rearModule(k) {
  const { b, A, X, xs, zr, H } = k;
  b.begin('Rear module', 'three frames joined by the slats and the end boards');
  for (const x of xs) sideFrame(k, x, 0, MOD, 0, MOD + END, KERB);
  endBoards(k, MOD, 1);
  for (const q of slatPlaces(0, MOD)) {
    A.block('Slat', '28x70', [-X, q.a0, zr], [X, q.a1, H], { remark: 'sand well, round the edges' });
    for (const x of xs) for (const d of [16, 54]) A.screw([x + (d === 16 ? 15 : 30), q.a0 + d, H], [0, 0, -1], { through: SLAT, receive: RAIL, insertion: 32, type: 'woodScrew', label: 'slat–top rail (from above, countersunk, under the mattress)' });
  }
  b.end();
}

function frontModule(k) {
  const { b, A, X, xs, L, zr } = k, y0 = MOD + END, a = y0 + 30, mid = (a + L) / 2;
  b.begin('Front module', 'three frames joined by the end boards; the slat panels lie loose on it');
  for (const x of xs) sideFrame(k, x, y0 + END, L - END, y0, L, RAIL);
  endBoards(k, y0, -1);
  endBoards(k, L - END, 1);
  b.end();
  // ledges just inside the outer frames: they keep the panel in its place across the van
  for (const [c, d] of [[a, mid - 16], [mid + 16, L]]) {
    b.begin('Slat panel', 'slats on two ledges; lies loose, lift it out to reach the luggage');
    lid(A, { name: 'Panel slat', size: '28x70', s: [-X, X], boards: slatPlaces(c, d), surface: zr, ledges: [-X + P + 4, X - P - 4 - 43], kv: [Math.max(c, y0 + 4), Math.min(d, L - 4)], ledgeName: 'Panel ledge', ledgeSize: '21x43', flat: true, label: 'panel ledge–slat (from below)', extra: { remark: 'sand well, round the edges' } });
    b.end();
  }
}

/** Four bolts with wing nuts through both pairs of end boards; the nuts are reached from the luggage space. */
function joinModules({ b, A, X, zp }) {
  const y = MOD, x = (X - P * 1.5) / 2 + P / 2;
  for (const s of [-1, 1]) for (const z of [6 + 47, zp - 97 + 47]) {
    b.bolt({ pos: A.p(s * x, y, z), dir: [0, 1, 0], clamp: 2 * END, d: 8, nut: false, label: 'rear module–front module (M8 with wing nut)' });
    b.hardware({ id: 'wingNut8', pos: A.p(s * x, y + 2 * END, z), n: [0, 1, 0], as: [1, 0, 0], size: [32, 10, 12], label: 'wing nut M8', explanation: 'instead of the nut: undo by hand to take the modules apart' });
  }
}

function drawers(k) {
  const { b, p, A, X, zr, zp } = k, z1 = zr - 6, high = zr - 38;
  for (const s of [-1, 1]) {
    const [u0, u1] = s < 0 ? [-X + P, -P / 2] : [P / 2, X - P], front = s < 0 ? { x0: -X, x1: -1.5, z0: 8, z1 } : { x0: 1.5, x1: X, z0: 8, z1 };
    const d = drawer(A, { u0, u1, y0: 0, NL, front, low: 0, high });
    k.box = d;
    // hanger bolt in the outer post, star knob in front: the drawer cannot run out while driving
    const x = s * (X - P / 2), z = zp * 0.62;
    b.hole({ pos: [x, -21, z], dir: [0, 1, 0], d: 10, L: 21, label: 'hole for the drawer lock' });
    b.hardware({ id: 'starKnob', pos: [x, -21, z], n: [0, -1, 0], as: [1, 0, 0], size: [40, 40, 25], label: 'star knob M8', explanation: 'locks the drawer while driving, on a hanger bolt in the post' });
    if (s < 0 || !p.kitchen) continue;
    const zt = 20 + d.h, u = [u0 + 13, u1 - 13];
    b.begin('Worktop', 'boards glued into one panel with two ledges; lies loose on the drawer sides');
    glued(b, { name: 'Worktop board', min: [u[0], 230, zt], max: [u[1], NL, zt + 21], along: 'x', extra: { visible: 'upper' } });
    for (const y of [270, 520]) {
      A.block('Worktop ledge', '21x43', [u[0] + 19, y, zt - 21], [u[1] - 19, y + 43, zt], { remark: 'fits between the drawer sides, so the worktop cannot slide off' });
      for (const f of [0.08, 0.36, 0.64, 0.92]) for (const dy of [12, 31]) A.screw([u[0] + f * (u[1] - u[0]), y + dy, zt - 21], [0, 0, 1], { through: 21, receive: 21, insertion: 14, type: 'woodScrew', label: 'worktop ledge–worktop (from below)' });
    }
    b.end();
  }
  b.article('hangerBolt80', 2, 'in the outer front posts, for the star knobs of the drawers');
}

/** The kitchen drawer 550 mm out, with a stove and a water can (display only). */
function pulledOut({ b, X, zr, box }) {
  const u0 = P / 2 + 13, u1 = X - P - 13, y0 = -550, z1 = 20 + box.h, wood = '#d8b27a', pale = { seeThrough: 0.7 };
  boxShape(b, 'Drawer front, pulled out', [1.5, y0 - 21, 8], [X, y0, zr - 6], wood, pale);
  for (const u of [u0, u1 - 15]) boxShape(b, 'Drawer side, pulled out', [u, y0, 20], [u + 15, -22, z1], wood, pale);
  boxShape(b, 'Worktop, pulled out', [u0, y0 + 230, z1], [u1, -22, z1 + 21], wood, pale);
  boxShape(b, 'Water can 10 l (not included)', [u0 + 30, y0 + 30, 45], [u0 + 230, y0 + 200, Math.min(z1 + 60, 345)], '#e7eef2', pale);
  roundShape(b, 'Spirit stove (not included)', [(u0 + u1) / 2, y0 + 380, z1 + 21], 2, 105, 95, '#8d9297');
}

/** Straps round the four outer posts, and what the van and the people have to know. */
function finish(k, kg) {
  const { b, p, L, W, X, H, vl, vh, box } = k, load = 80, m = kg + load;
  const loops = [];
  for (const s of [-1, 1]) for (const y of [MOD - P, L - END - P]) loops.push([s < 0 ? -X : X - P, y]);
  for (const [x, y] of loops) for (const [a, c] of [[[-3, -3], [0, P + 3]], [[P, -3], [P + 3, P + 3]], [[0, -3], [P, 0]], [[0, P], [P, P + 3]]]) boxShape(b, 'Ratchet strap', [x + a[0], y + a[1], KERB + 10], [x + c[0], y + c[1], KERB + 10 + STRAP], '#d9822b');
  b.article('trailerStrap', 4, 'round each outer post of the rear module (inner end) and the front module (far end), both hooks in lashing eyes');
  // EN 12195-1: 0.8 g forwards, 0.5 g to the sides and rearwards; friction left out, two straps working in one direction, at 45°
  const force = 0.8 * 9.81 * m, eye = force / 2 / Math.SQRT1_2;
  b.bending({ name: 'Slat (person of 100 kg over 3 slats)', L: W / 2 - P / 2, t: SLAT, w: SW, P: 1000 / 3 });
  b.bending({ name: 'Middle top rail (person of 100 kg kneeling)', L: L - MOD - 2 * END - 2 * P, t: RAIL, w: P, P: 1000 });
  if (eye > 4000) b.message('error', `Straps: ${Math.round(eye / 10)} daN per lashing eye, more than the 400 daN of a light van.`, 'camper.lashing');
  b.infoLine('Outside dimension (W × D × H)', `${Math.round(W)} × ${Math.round(L + 21)} × ${H} mm`);
  b.infoLine('Left in the van', `${vl - L - 21} mm of floor in front of the bed, ${vh - H - 100} mm between a mattress of 100 mm and the roof`);
  b.infoLine('Drawer inside', `${Math.round(box.inside)} × ${Math.round(box.deep)} × ${Math.round(box.h - 21)} mm, up to 45 kg with the runners`);
  b.infoLine('Straps', `± ${Math.round(eye / 10)} daN per lashing eye when you brake hard (0.8 g) with ${load} kg of luggage; an eye in a light van usually holds 400 daN (ISO 27956)`);
  b.message('warning', 'Nobody sits or lies on the module while driving: it has no belts and no approved seats. Straps hold it when you brake hard, not in a collision. Put it against the bulkhead or the backs of the seats, with the heavy things low.', 'camper.driving');
  b.message('warning', 'Cook only outside at the open rear door, never in the closed van and never as a heater: a gas or spirit burner makes carbon monoxide, which you do not smell. Pull the drawer right out and stand the stove on a steel tray, clear of the bed and the door seal. Turn the gas off at the cylinder afterwards and let it cool down before you push it in.', 'camper.fire');
  b.message('warning', 'Sleep with fresh air: a window or roof vent open on two sides. Hang a carbon monoxide alarm (EN 50291) beside your head and keep a 2 kg extinguisher and a fire blanket where you reach them from the bed and from outside. The doors must open from inside.', 'camper.air');
  b.message('info', 'Rules differ per country and change: a loose module usually counts as load and the van stays what it is on paper. Fixing a bed and a kitchen for good can mean a new inspection and registration, in Sweden and the Netherlands too. Ask the vehicle authority and your insurer first, and stay below the permitted total weight.', 'camper.law');
  b.message('info', 'Measure your own van before you saw: linings, wheel arches and lashing eyes differ per year. The drawers need 650 mm of free room behind the van.');
  b.article('coAlarm', 1, 'beside the bed, with a test button');
  b.article('extinguisher2', 1, 'within reach from the bed and from outside');
  b.size('front', [-X, 0, H], [X, 0, H], 'h', 'upper', 0);
  b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
  b.size('side', [0, 0, 0], [0, MOD + END, 0], 'h', 'lower', 0);
  b.size('side', [0, 0, H], [0, L, H], 'h', 'upper', 0);
  b.step('Measure the van: between the wheel arches, the length of the floor and the place of the lashing eyes.');
  b.step('Drill the dowel holes with a jig and glue the six frames flat on the floor. The three with the high lower rail go to the rear door.');
  b.step('Screw the end boards on the frames, check the diagonals and screw the slats on the rear module.');
  b.step('Glue the drawer boxes and the fronts, fix the runners to the lower rails and hang the drawers.');
  b.step('Turn the hanger bolts into the outer posts, drill the fronts and lock the drawers with the star knobs.');
  if (p.kitchen) b.step('Glue the worktop and screw the ledges under it, so it drops between the drawer sides.');
  b.step('Screw the two slat panels together. Sand everything the mattress and your hands touch and oil the wood.');
  b.step('Slide the front module in first, then the rear module; join them with the four bolts and wing nuts.');
  b.step('Lay a strap round each of the four outer posts, hook both ends in lashing eyes, one forwards and one to the rear, and tighten. Check them after the first ten kilometres.');
}
