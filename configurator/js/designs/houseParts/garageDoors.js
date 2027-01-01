// Pair of side-hung garage doors (slagportar) in an opening that is already there: a frame of 95 × 95, two leaves with a braced frame
// 45 × 95 and upright boards, long strap hinges on hook bolts, and drop bolts that hold every leaf, open as well as closed. An open
// leaf is a sail of about 2.5 m²: without a bolt in the ground the wind tears it off or throws it against a car or a child.
import { orderHouseFixings } from './fixings.js';
import { axes, panel } from '../../blocks/basis.js';
import { framedPanelDoor } from '../../blocks/door.js';
import { finishParameter, fixMatParameter, number, WIND_QP, windParameter } from '../../blocks/parameters.js';

const PW = 95, FT = 45, FW = 95, BT = 22, CW = 120, PLAY = 5, SEAM = 5, STRAP = 600, LINING = 12, GROUND = 15;

export default {
  id: 'garageDoors', name: 'Garage doors (pair, side-hung)', sv: 'Slagportar till garage', category: 'Doors & windows', outside: true,
  description: 'Two timber doors with their own frame for a garage or barn: braced leaves on long strap hinges, a real lock, and drop bolts that hold them in the wind, open and closed.',
  parameters: [
    number('width', 'Clear width between the posts', 1900, 3000, 2500, { hint: 'the car with its mirrors plus 400 mm' }),
    number('height', 'Clear height under the head', 1900, 2400, 2100),
    { id: 'insulated', label: 'Insulated leaves', group: 'Version', type: 'tick', defaultValue: false, hint: '45 mm of insulation, plywood inside and a draught strip: for a heated workshop' },
    windParameter(), fixMatParameter('hotDipGalvanised'), finishParameter('paint'),
  ],
  groups: () => ['structural', 'panel', 'batten', 'planed'],
  build(p, b) {
    const X = p.width / 2, H = p.height, vb = FT + (p.insulated ? LINING : 0), c = { p, b, A: axes(b), X, H, vb, z0: GROUND, z1: H - 5, lw: X - PLAY - SEAM / 2 };
    frame(c); for (const s of [-1, 1]) leaf(c, s); stops(c);
    surroundings(c); orderHouseFixings(b); strength(c); info(c);
  },
};

function frame({ b, A, X, H }) {
  b.begin('Frame', 'posts and head in the opening, casing on the front');
  for (const s of [-1, 1]) {
    const [a, e] = s < 0 ? [-X - PW, -X] : [X, X + PW];
    A.block('Frame post', '95x95', [a, 0, 0], [e, PW, H], { remark: 'on a piece of bitumen felt or a plastic packer, so it does not stand in water; paint the end grain twice' });
    for (const [i, z] of [250, H / 2, H - 250].entries()) A.hole([s * X, PW / 2 + (i % 2 ? 14 : -14), z], [s, 0, 0], { d: 11, L: PW, label: 'frame bolt M10 × 180 through the post into the wall (plug or stud)' });
  }
  A.block('Frame head', '95x95', [-X - PW, 0, H], [X + PW, PW, H + PW], { remark: 'crown upwards; the lintel of the house above it carries the wall, not this head' });
  for (const u of [-X * 0.6, 0, X * 0.6]) A.hole([u, PW / 2, H], [0, 0, 1], { d: 11, L: PW, label: 'frame bolt M10 × 180 through the head into the lintel' });
  for (const s of [-1, 1]) {
    for (const v of [26, 69]) A.screw([s * (X + PW / 2), v, H + PW], [0, 0, -1], { through: PW, receive: 400, insertion: 65, type: 'structuralScrew6', label: 'frame head–frame post' });
    A.block('Casing', '22x120', [Math.min(s * X, s * (X + CW)), -BT, 0], [Math.max(s * X, s * (X + CW)), 0, H], { groups: ['panel'], remark: 'covers the joint with the wall' });
    for (let i = 0, n = Math.ceil((H - 200) / 450) + 1; i < n; i++) for (const u of [18, 78]) A.screw([s * (X + u), -BT, 100 + (i * (H - 200)) / (n - 1) + (u > 50 ? 25 : 0)], [0, 1, 0], { through: BT, receive: PW, insertion: 35, type: 'deckScrew', label: 'casing–frame' });
  }
  A.block('Casing (top)', '22x120', [-X - CW, -BT, H], [X + CW, 0, H + CW], { groups: ['panel'], remark: 'over the uprights, with drip flashing on top' });
  for (let i = 0, n = Math.ceil((2 * X - 200) / 400) + 1; i < n; i++) for (const z of [25, 70]) A.screw([-X + 100 + (i * (2 * X - 200)) / (n - 1) + (z > 50 ? 20 : -20), -BT, H + z], [0, 1, 0], { through: BT, receive: PW, insertion: 35, type: 'deckScrew', label: 'casing–frame' });
  b.end();
}

/** Laths the leaves shut against from outside: fitted last, with the doors hung and shut. */
function stops({ p, b, A, X, H, vb }) {
  const lath = (lo, hi) => A.block('Stop lath', '28x45', lo, hi, { groups: ['batten'], remark: 'the leaf closes against it' });
  const screw = (pos, dir) => A.screw(pos, dir, { through: 28, receive: PW, insertion: 42, type: 'structuralScrew5', label: 'stop lath–frame' }), v = Math.min(vb + 24, 75);
  for (const s of [-1, 1]) {
    lath([Math.min(s * X, s * (X - 28)), vb + 2, GROUND], [Math.max(s * X, s * (X - 28)), vb + 47, H - 28]);
    for (let i = 0, n = Math.ceil((H - 240) / 400) + 1; i < n; i++) screw([s * (X - 28), v, GROUND + 100 + (i * (H - 260)) / (n - 1)], [s, 0, 0]);
  }
  lath([-X, vb + 2, H - 28], [X, vb + 47, H]);
  for (let i = 0, n = Math.ceil((2 * X - 200) / 400) + 1; i < n; i++) {
    const x = -X + 100 + (i * (2 * X - 200)) / (n - 1);
    screw([Math.abs(x) < 60 ? 70 : x, v, H - 28], [0, 0, 1]);          // clear of the closing batten, which is already on the leaf
  }
  if (p.insulated) b.article('sealStrip', Math.ceil((2 * X + 3 * H) / 6000), 'on the stop laths and behind the seam of the leaves');
}

/** One leaf; local u runs from its hinge edge to the middle. The left one is passive: it shuts first and stays bolted. */
function leaf({ p, b, X, H, vb, z0, z1, lw }, s) {
  const A = axes(b, { o: [s * (X - PLAY), 0, 0], u: [-s, 0, 0] }), passive = s < 0;
  b.newUnit();
  b.begin(`Garage door ${passive ? 'left' : 'right'}`, 'braced frame, boards on the front');
  const { rails } = framedPanelDoor(A, { u0: 0, u1: lw, z0, z1, v: 0, size: '45x95', screws: (i) => (i === 1 ? [12, 37] : [-26, 26]) });     // above and below the hinge bolts
  const boards = panel(A, { name: 'Door board', size: '22x95', s: [z0, z1], r: [0, lw], surface: 0, side: -1, direction: 'upright', distribution: 'equal', gap: 2, outside: true, label: 'door board–frame', extra: { groups: ['panel'], remark: 'tongue and groove or lap boards also do; paint all sides before assembly' } });
  if (p.insulated) lining(A, { lw, z0, z1, rails });
  for (const [i, [a, e]] of rails.entries()) {
    const z = (a + e) / 2 - (i === 1 ? 20 : 0);                       // clear of the joint in the lining
    b.hardware({ id: 'strapHinge', pos: A.p(STRAP / 2 - 5, -BT, z), n: A.d(0, -1, 0), as: A.d(1, 0, 0), hingeAxis: [0, 0, 1], pin: A.p(-PLAY / 2, -BT, z), size: [STRAP, 40, 5], crop: true, label: 'strap hinge', explanation: 'on all three rails, bolted through boards and frame; turn the top hook upside down, so nobody can lift the leaf off' });
    // through the middle of a board, so none of them splits
    const mid = boards.map((d) => (A.extent(d, 'u')[0] + A.extent(d, 'u')[1]) / 2), near = (u) => mid.reduce((m, x) => (Math.abs(x - u) < Math.abs(m - u) ? x : m));
    for (const u of [50, 290, 470].map(near)) b.bolt({ pos: A.p(u, -BT - 5, z), dir: A.d(0, 1, 0), clamp: 5 + BT + vb, d: 10, label: 'strap hinge–leaf' });
    b.hole({ pos: A.p(-PLAY - 48, -BT, z), dir: A.d(0, 1, 0), d: 17, L: BT + PW, label: 'hook bolt M16 × 180 through casing and frame post' });
  }
  const bolt = (z, turn, label, explanation) => b.hardware({ id: 'dropBolt', pos: A.p(lw - 62, vb, z), n: A.d(0, 1, 0), as: [0, 0, turn], size: [495, 40, 16], label, explanation });
  bolt(z0 + 262, 1, 'drop bolt', passive ? 'into the sleeve in the middle when shut, and into the sleeve at the side when open' : 'into the sleeve at the side when the leaf stands open');
  if (passive) {
    b.hardware({ id: 'towerBolt', pos: A.p(lw - 62, vb, z1 - 100), n: A.d(0, 1, 0), as: [0, 0, 1], size: [100, 30, 3], label: 'sliding bolt', explanation: 'passive leaf at the top, into the stop lath of the head' });
    // behind the seam, on the leaf that shuts first: the other one shuts against it
    A.block('Closing batten', '28x45', [lw - 20, vb, z0 + 20], [lw + 25, vb + 28, H - 34], { groups: ['batten'], remark: 'on this leaf only: the other one closes against it' });
    for (let i = 0, n = Math.ceil((H - 260) / 350) + 1; i < n; i++) A.screw([lw - 10, vb + 28, z0 + 90 + (i * (H - 260)) / (n - 1)], [0, -1, 0], { through: 28, receive: FT, insertion: 42, type: 'structuralScrew5', label: 'closing batten–door' });
  } else {
    b.hardware({ id: 'rimLock', pos: A.p(lw - 45, -BT, 1060), n: A.d(0, -1, 0), as: [0, 0, 1], size: [200, 45, 8], label: 'lock with handle', explanation: 'mortise case in the stile, cylinder outside and a turn knob inside, so nobody gets locked in; strike plate in the other leaf' });
    b.hole({ pos: A.p(lw, FT / 2, 1015), dir: A.d(-1, 0, 0), d: 16, L: 82, label: 'lock mortise 180 × 16, 82 deep: drill a row of holes Ø16 and chisel out' });
  }
  b.end();
}

/** Insulation in the bays on both sides of the brace, plywood on the inside with its joint on the middle rail. */
function lining(A, { lw, z0, z1, rails }) {
  const b = A.b, zm = (rails[1][0] + rails[1][1]) / 2 + 21, a = FW + 3, e = lw - FW - 3;
  let m2 = 0;
  for (let i = 0; i < 2; i++) {
    const lo = rails[i][1] + 3, hi = rails[i + 1][0] - 3, phi = Math.atan2(hi - lo, e - a), dz = FW / 2 / Math.cos(phi) + 14, du = FW / 2 / Math.sin(phi) + 14;
    for (const tri of [[[a, lo + dz], [e - du, hi], [a, hi]], [[a + du, lo], [e, lo], [e, hi - dz]]]) b.cladding({ name: 'Insulation PIR 45', poly: tri.map(([u, z]) => A.p(u, 0, z)), n: A.d(0, 1, 0), as: A.d(1, 0, 0), t: FT, colour: '#e9e3b8', kg: 0.8 });
    m2 += ((e - a) * (hi - lo)) / 1e6;
  }
  b.article('pir45', Math.ceil(m2 * 10) / 10, 'between the frame; close the joints with foam');
  for (const [i, [c, d]] of [[z0, zm - 1], [zm + 1, z1]].entries()) {
    const q = [A.p(1, FT, c), A.p(lw - 1, FT + LINING, d)];
    b.sheet({ name: 'Inner lining', kind: 'plywood', thickness: LINING, min: q[0].map((x, j) => Math.min(x, q[1][j])), max: q[0].map((x, j) => Math.max(x, q[1][j])), remark: 'paint the edges twice' });
    const n = Math.ceil((lw - 120) / 250) + 1, k = Math.ceil((d - c - 260) / 250) + 1, put = (u, z) => A.screw([u, FT + LINING, z], [0, -1, 0], { through: LINING, receive: FT, insertion: 28, type: 'deckScrew', label: 'inner lining–frame' });
    for (let j = 0; j < n; j++) for (const z of i ? [c + 14, d - 30] : [c + 30, d - 14]) put(60 + 23 * (j === 0 ? 1 : j === n - 1 ? -1 : 0) + (j * (lw - 120)) / (n - 1), z);
    for (let j = 0; j < k; j++) for (const u of [35, lw - 35]) put(u, c + 130 + (j * (d - c - 260)) / (k - 1));
  }
}

function surroundings({ b, X, H }) {
  // wall round the opening and the floor, only to show the place
  const plate = (x0, x1, z0, z1) => b.cladding({ name: 'Wall (for orientation)', poly: [[x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1]], n: [0, 1, 0], as: [1, 0, 0], t: 150, colour: '#cfcfcf', kg: 0 });
  const e = X + PW + 2, top = H + PW + 2;
  plate(-e - 350, -e, 0, top + 300); plate(e, e + 350, 0, top + 300); plate(-e, e, top, top + 300);
  b.article('groundSleeve', 3, 'one in the middle and one beside the garage for each open leaf, cast in concrete');
  b.article('concreteFooting', 3, 'small footings for the three sleeves of the drop bolts');
}

function strength({ p, b, H, lw }) {
  const q = WIND_QP[p.wind] * 1e-3, stile = FW * FT ** 3 / 12, boards = (lw * BT ** 3) / 12;
  // shut: the leaf is held at top and bottom in the middle of the opening; stile and upright boards bend together
  b.bending({ name: 'Middle stile of a leaf (wind on the shut doors)', L: H, t: FT, w: FW, P: (0.625 * 1.1 * q * (lw / 2) * H * stile) / (stile + boards), duration: 'instantaneous' });
  const F = (q * 1.4 * lw * H) / 2;                                   // open leaf: half at the hinges, half on the drop bolt (N)
  b.bending({ name: 'Rails of an open leaf (wind, held by the hinges and the drop bolt)', L: lw, t: FT, w: FW, n: 2, P: 0.625 * 2 * F, duration: 'instantaneous' });
  b.infoLine('Wind on an open leaf', `up to ${Math.round((2 * F) / 9.81)} kg: half on the hinges, half on the drop bolt`);
}

function info({ p, b, X, H, vb, lw, z0, z1 }) {
  const kg = Math.round((lw * (z1 - z0) * 1e-9 * (BT + (p.insulated ? LINING * 1.1 : 0)) + (2 * H + 3 * lw + 2 * Math.hypot(lw, H / 2)) * FT * FW * 1e-9) * 480 + 8);
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [-X - PW, 0, H + PW], [X + PW, 0, H + PW], 'h', 'upper', 0);
  b.size('front', [X, 0, 0], [X, 0, H], 'v', 'right', 0);
  b.size('side', [0, -BT, H], [0, PW, H], 'h', 'upper', 0);
  b.infoLine('Hole in the wall', `${2 * (X + PW) + 20} × ${H + PW + 10} mm`);
  b.infoLine('Clear way for the car', `${2 * X - 56} × ${H - 28} mm between the stop laths; the open leaves stand outside it`);
  b.infoLine('Each leaf', `${Math.round(lw)} × ${z1 - z0} × ${BT + vb} mm, ± ${kg} kg`);
  b.infoLine('Room in front', `${Math.round(lw + 100)} mm to swing, ${GROUND} mm clear of the ground`);
  b.message('info', 'Danger in the wind: never let go of an open leaf. Drop its bolt in the sleeve before you walk away, and leave the doors shut in a storm. Keep children away while they turn.');
  b.message('info', 'The opening has to be there, with a lintel that carries the wall above it. Making a wider opening changes the bearing structure: that needs a structural engineer and often a notification (bygganmälan).');
  b.message('info', `Snow and ground: the leaves turn outwards and need ${GROUND} mm of clearance over their whole sweep. Pave the area level or falling away, clear the snow first, and raise the doors on a rebated threshold where water runs towards the garage.`);
  b.message('info', p.insulated ? 'Insulated leaves only help in a building that is insulated itself. Keep the ventilation of the garage open, and close the gap below with a brush strip.' : 'An unheated garage should have air: the gap below helps to dry a wet car. Never run an engine inside, not even with the doors open.');
  b.step('Measure the opening at three places in both directions. Make the frame on the floor, check the diagonals and paint it, with the end grain twice.');
  b.step('Set the frame plumb and flush in the opening on packers, bolt it to the wall and screw the casing on. Fill the joint with sealing strip.');
  b.step(`Glue and screw both leaves on a flat floor. The braces run up from the hinge side to the middle.${p.insulated ? ' Screw the boards on, turn the leaf, fit the insulation and close it with plywood.' : ' Turn the leaf and screw the boards on from the inside. Screw the closing batten on the inside of the left leaf.'}`);
  b.step('Bolt the strap hinges to the leaves. Stand each leaf in the opening on packers of 15 mm, mark the hooks, drill the posts and fit the hook bolts.');
  b.step('With both leaves shut and level: screw on the stop laths, then fit the lock and the bolts.');
  b.step('Turn each leaf fully open and mark where its bolt comes down. Cast a sleeve there and one in the middle, flush with the ground, open at the bottom so water runs out.');
}
