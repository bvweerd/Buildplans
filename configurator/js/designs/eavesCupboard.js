// Built-in cupboard under a sloping roof: frames that follow the pitch, a floor and shelves of boards, inset doors between the
// posts and a casing that closes the front against roof and walls. The bays are open to each other, so skis and Christmas
// boxes can lie across. The cupboard carries only itself: nothing hangs on the roof or pierces its vapour barrier.
import { rad } from '../core/geo.js';
import { axes, distribution, layer } from '../blocks/basis.js';
import { boardedLeaf, tongueBoards } from '../blocks/boarded.js';
import { orderHouseFixings } from '../blocks/houseFixings.js';
import { finishParameter, number } from '../blocks/parameters.js';
import { handleParameter, pull } from '../blocks/pull.js';

const P = 45, F = 70, ZB = 70, TB = 21, ZF = ZB + TB, RAIL = 95, CLEAR = 10, BACK = 12, DOOR = 33, MIN_REAR = 200;

export default {
  id: 'eavesCupboard', name: 'Cupboard under a sloping roof', sv: 'Snedtaksgarderob (inbyggd)', category: 'Storage', outside: false,
  description: 'Built-in cupboard for the low side of an attic room: frames cut to the roof pitch, inset doors, a floor and shelves of solid boards, and a casing fitted to the roof.',
  parameters: [
    number('width', 'Width', 700, 4000, 2000),
    number('height', 'Height at the front', 700, 1500, 1100, { hint: 'floor to roof lining, measured where the doors come' }),
    number('depth', 'Depth', 400, 1200, 700),
    { id: 'pitch', label: 'Roof pitch', group: 'Dimensions', type: 'number', unit: '°', min: 25, max: 45, step: 1, defaultValue: 38, hint: 'measure it with a level and a rule' },
    { id: 'bays', label: 'Number of doors', group: 'Layout', type: 'number', min: 1, max: 8, step: 1, defaultValue: 3 },
    { id: 'shelves', label: 'Shelves', group: 'Layout', type: 'number', min: 0, max: 2, step: 1, defaultValue: 1 },
    finishParameter('lacquer'),
    handleParameter(),
  ],
  groups: () => ['structural', 'planed', 'tongueGroove'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const c = cupboardLayout(p, b);
    b.begin('Frames', 'one per side of a door: front post and cross rail');
    for (let j = 0; j <= c.n; j++) frame(c, j);
    b.end();
    front(c); floorAndBack(c); roofRails(c);
    for (const s of [-1, 1]) endPanel(c, s);
    shelves(c);
    for (let j = 0; j < c.n; j++) door(c, j);
    casing(c);
    info(c);
    orderHouseFixings(b);
  },
};

/** Sizes. A: u along the front, v from the front to the eaves, z up. zt(v): top of the timber, 10 mm under the lining. */
function cupboardLayout(p, b) {
  const W = p.width, H = p.height, tan = Math.tan(rad(p.pitch));
  const deepest = Math.floor((H - MIN_REAR) / tan / 10) * 10;
  let D = p.depth;
  if (D > deepest) { D = deepest; b.adjusted(`At ${p.pitch}° and ${H} mm at the front the cupboard can be ${D} mm deep: at the back 200 mm of height is left.`); }
  const least = Math.ceil((W - P) / (700 + P)), most = Math.max(1, Math.floor((W - P) / (320 + P)));
  const n = Math.max(least, Math.min(most, p.bays));
  if (n !== p.bays) b.adjusted(`${n} ${n === 1 ? 'door' : 'doors'} used: a door is 320 to 700 mm wide here.`);
  const bw = (W - (n + 1) * P) / n, zt = (v) => H - CLEAR - v * tan;
  return { p, b, A: axes(b, { o: [-W / 2, -D / 2, 0] }), W, H, D, tan, n, bw, zt, x: (j) => j * (bw + P), hb: zt(F) - P, vR: D - BACK - P };
}
/** Part of a frame seen from the side: pts = [v, z]. */
const sidePart = ({ p, b, A }, u) => (name, pts, as, extra = {}) => A.part(name, extra.size ?? '45x45', pts.map(([v, z]) => [u, v, z]), [1, 0, 0], as, { angleB: p.pitch, ...extra, size: undefined });
const pocket = (b, pos, dir, label) => b.screw({ pos, dir, through: 25, receive: P, insertion: 38, type: 'skewScrew', label: `${label} (pocket hole out of sight, + glue)` });

function frame(c, j) {
  const { p, b, A, D, zt, x } = c, u = x(j);
  sidePart(c, u)('Front post', [[0, 0], [F, 0], [F, zt(F)], [0, zt(0)]], [0, 0, 1], { size: '45x70', remark: `top sawn at ${p.pitch}°, along the roof` });
  A.block('Cross rail', '45x70', [u, F, 0], [u + P, D - BACK, ZB], { remark: 'on the floor; pack out where it is not level' });
  for (const z of [20, 50]) pocket(b, A.p(u + P / 2, F + 25, z), A.d(0, -1, 0), 'cross rail–front post');
  for (const v of [F + 60, D - 140]) b.hole({ pos: A.p(u + P / 2, v, ZB), dir: [0, 0, -1], d: 6, L: ZB, label: 'structural screw 6 × 120 into the floor (look for pipes first)' });
  b.glue(1);
}

/**
 * The back stands on the floorboards, so it comes after the floor; only then is there something to fix the roof rails to. All
 * screws go in from inside the cupboard: behind it is the eaves, and below the floor.
 */
function roofRails(c) {
  const { p, b, n, A, tan, zt, x, vR } = c, h = P / Math.cos(rad(p.pitch)), co = Math.cos(rad(p.pitch)), si = Math.sin(rad(p.pitch));
  b.begin('Roof rails', 'between the posts, along the roof, when the back stands; the rear posts are screwed down too');
  for (let j = 0; j <= n; j++) {
    const u = x(j);
    sidePart(c, u)('Roof rail', [[F, zt(F) - h], [vR, zt(vR) - h], [vR, zt(vR)], [F, zt(F)]], [0, 1, -tan], { angleA: p.pitch, remark: 'along the roof, between the posts; not fixed to the lining' });
    for (const du of [13, 32]) {
      pocket(b, A.p(u + du, vR + P / 2, ZF + 25), [0, 0, -1], 'rear post–floorboard and cross rail');
      pocket(b, A.p(u + du, F + 20, zt(F + 20) - h / 2), A.d(0, -co, si), 'roof rail–front post');
      pocket(b, A.p(u + du, vR - 20, zt(vR - 20) - h / 2), A.d(0, co, -si), 'roof rail–rear post');
    }
    b.glue(2);
  }
  b.end();
}

/** Bottom rail and head rail between the front posts, with the stop for the doors. */
function front({ b, A, n, bw, x, hb }) {
  b.begin('Front', 'rails between the front posts');
  for (let j = 0; j < n; j++) {
    const a = x(j) + P, c = a + bw;
    A.block('Bottom front rail', '45x95', [a, 0, 0], [c, P, RAIL], { visible: 'front', remark: 'plinth and threshold in one, 4 mm above the floorboards' });
    A.block('Head rail', '45x70', [a, 0, hb], [c, F, hb + P], { remark: 'flat, under the roof' });
    for (const [u, s] of [[a, -1], [c, 1]]) {
      for (const z of [25, 70]) pocket(b, A.p(u - s * 25, P / 2, z), A.d(s, 0, 0), 'front rail–front post');
      for (const v of [20, 50]) pocket(b, A.p(u - s * 25, v, hb + P / 2), A.d(s, 0, 0), 'head rail–front post');
    }
    b.glue(4);
    A.block('Floor strip', '21x43', [a, P, ZB], [c, F, ZF], { rip: F - P, ripCuts: 1, remark: 'closes the floor between the front posts, 4 mm below the bottom rail' });
    for (let i = 0, k = Math.max(2, Math.ceil(bw / 300)); i < k; i++) b.screw({ pos: A.p(a + 40 + (i * (bw - 80)) / (k - 1), F, ZB + TB / 2), dir: A.d(0, -1, 0), through: F - P, receive: P, insertion: 25, type: 'woodScrew', label: 'floor strip–bottom front rail (from behind, + glue)' });
    b.glue(1);
    A.block('Door stop', '15x27', [a, DOOR + 2, hb - 27], [c, DOOR + 17, hb], { remark: 'behind the top of the door' });
    const m = Math.max(2, Math.ceil(bw / 300));
    for (let i = 0; i < m; i++) b.screw({ pos: A.p(a + 40 + (i * (bw - 80)) / (m - 1), DOOR + 9.5, hb - 27), dir: [0, 0, 1], through: 27, receive: P, insertion: 23, type: 'woodScrew', label: 'door stop–head rail (from below)' });
  }
  b.end();
}

/** Floorboards on the cross rails, along the front; back boards on the rear posts, screwed from the eaves side. */
function floorAndBack(c) {
  const { p, b, A, W, D, n, x, zt, vR } = c;
  b.begin('Floor', 'boards along the front, on the cross rails');
  layer(A, { name: 'Floorboard', size: '21x118', s: [0, W], r: [F + 2, D - BACK], surface: ZB, gap: 2, filter: /cross rail/i, fastening: 'outside', label: 'floorboard–cross rail (inside the cupboard)' });
  b.end();
  b.begin('Back', 'rear posts with tongue-and-groove boards, screwed on flat on the floor before you raise them');
  for (let j = 0; j <= n; j++) sidePart(c, x(j))('Rear post', [[vR, ZF], [vR + P, ZF], [vR + P, zt(vR + P)], [vR, zt(vR)]], [0, 0, 1], { remark: `top sawn at ${p.pitch}°, stands on the floorboards` });
  const B = axes(b, { o: A.p(0, D - BACK, 0), u: [0, 0, 1], v: A.d(0, 1, 0), w: [1, 0, 0] });
  tongueBoards(B, { name: 'Back board', size: '12x85', u: [ZB, zt(D) - 3], s: [0, W], v: 0, supports: Array.from({ length: n + 1 }, (_, j) => x(j) + P / 2), depth: P, L: 40, visible: undefined, edge: 34, edgeLabel: 'at the back', remark: 'smooth side to the room, groove down' });
  b.end();
}

/** Upright boards on the inside of both end frames; their tops follow the roof. */
function endPanel({ b, A, W, D, zt, p }, s) {
  b.begin('End panel', 'upright boards inside the end frame, tops along the roof');
  const u0 = s < 0 ? P : W - P - 12, face = s < 0 ? P + 12 : W - P - 12, v1 = D - BACK, rows = distribution(F, v1, 85, 0, 'full');
  const h = P / Math.cos(rad(p.pitch));
  for (const q of rows) {
    A.part('End board', '12x85', [[q.a0, ZF], [q.a1, ZF], [q.a1, zt(q.a1)], [q.a0, zt(q.a0)]].map(([v, z]) => [u0, v, z]), [1, 0, 0], [0, 0, 1], { groups: ['tongueGroove'], rip: q.rip, ripCuts: q.rip ? 1 : 0, angleB: p.pitch, works: true, remark: 'stands on the floorboards' });
    // nails near the top into the roof rail or the posts, and at the bottom into the floorboard behind the board: in the corner
    const v = Math.min(Math.max((q.a0 + q.a1) / 2, F + 12), v1 - 12);
    for (const dv of [-14, 14]) if (v + dv > q.a0 + 5 && v + dv < q.a1 - 5) b.hole({ pos: A.p(face, v + dv, zt(v + dv) - h * 0.5), dir: A.d(s, 0, 0), d: 1.6, L: 40, label: 'finishing nail (dyckert) into roof rail or post' });
    b.glueSeamLine(A.p(face - s * -6, q.a0 + 4, ZF), A.p(face - s * -6, q.a1 - 4, ZF));
  }
  b.glue(1);
  b.end();
}

/** Shelves per bay on cleats against the frames; as deep as the roof allows. */
function shelves(c) {
  const { p, b, A, H, tan, n, bw, x, hb, vR } = c, m = p.shelves;
  let made = 0, deep = 0;
  for (let i = 1; i <= m; i++) {
    const z = Math.round(ZF + (i * (hb - ZF)) / (m + 1)), vs = Math.min(vR + P, (H - CLEAR - z - TB) / tan);
    if (vs < 180) { b.adjusted('The upper shelf is left out: under this roof it would be less than 140 mm deep.'); continue; }
    made++; deep = Math.max(deep, vs - 40);
    b.begin(`Shelf ${i}`, 'boards on two cleats per bay');
    for (let j = 0; j < n; j++) {
      const a = x(j) + P + (j === 0 ? 12 : 0), e = x(j + 1) - (j === n - 1 ? 12 : 0);
      for (const [u, s, clad] of [[a, 1, j === 0], [e, -1, j === n - 1]]) {
        if (clad) A.block('Packing piece', '12x85', [u - s * 12, 40, z - 43], [u, F, z], { groups: ['tongueGroove'], rip: F - 40, ripCuts: 1, remark: 'between post and shelf cleat, as thick as the end boards' });
        A.block('Shelf cleat', '21x43', [u, 40, z - 43], [u + s * TB, vs, z], { remark: 'level, from the front post to the roof rail or rear post' });
        const th = TB + (clad ? 12 : 0), atPost = vs > vR + 30;
        const rear = atPost ? [[vR + 22, z - 12], [vR + 22, z - 31]] : [[vs - 10, z - 16], [vs - 24, z - 9]];
        for (const [v, zz] of [[48, z - 12], [59, z - 31], ...rear]) b.screw({ pos: A.p(u + s * TB, v, zz), dir: A.d(-s, 0, 0), through: th, receive: P, insertion: 27, type: th + 27 > 60 ? 'structuralScrew5' : 'woodScrew', label: 'shelf cleat–frame (+ glue)' });
        b.glue(1);
      }
      layer(A, { name: 'Shelf board', size: '21x118', s: [a, e], r: [40, vs], surface: z, gap: 2, filter: /shelf cleat/i, visible: 'upper', label: 'shelf cleat–shelf board' });
    }
    b.end();
  }
  if (made) b.bending({ name: 'Shelf (20 kg in the middle)', L: bw, t: TB, w: 118, n: Math.max(1, Math.floor(deep / 120)), P: 200, duration: 'long' });
}

function door({ b, A, n, bw, x, hb }, j) {
  const a = x(j) + P, z0 = RAIL + 2, z1 = hb - 2, left = n === 1 || (j % 2 === 0 && j < n - 1), ul = a + 2, ur = a + bw - 2;
  const asm = b.begin(`Door ${Math.round(ur - ul)} × ${Math.round(z1 - z0)}`, 'flat frame with boards behind it, between the posts');
  b.newUnit();
  const { rails, w } = boardedLeaf(A, { u0: ul, u1: ur, z0, z1, v: 0, size: '21x69', mid: z1 - z0 > 900 ? (z0 + z1) / 2 : null });
  const zs = [rails[0], rails.at(-1)].map(([c, d]) => (c + d) / 2), us = left ? a + 1 : a + bw - 1;
  for (const z of zs) b.hardware({ id: 'hinge75', leafId: asm, group: `door ${j + 1}`, pos: A.p(us, 0, z), n: A.d(0, -1, 0), as: [0, 0, 1], size: [75, 35, 2], label: 'hinge 75', explanation: `door ${j + 1}: hinge on post and stile` });
  const uk = left ? ur - w / 2 : ul + w / 2;
  pull(b, { pos: A.p(uk, 0, z1 - 200), n: A.d(0, -1, 0), as: [0, 0, 1], steel: { size: [170, 12, 30], label: 'bar handle', explanation: 'on the stile, high: you reach it without bending' } });
  b.hardware({ id: 'magnetCatch', pos: A.p(left ? ur - 60 : ul + 60, DOOR + 9.5, hb - 27), n: [0, 0, -1], as: A.d(1, 0, 0), size: [45, 14, 13], label: 'magnetic catch', explanation: 'under the door stop, the plate on the back of the door' });
  b.end();
}

/** Casing on the front: closes the joint against roof lining and side walls; scribed to them. */
function casing({ b, A, W, H, hb }) {
  b.begin('Casing', 'closes the front against the roof and the walls');
  const zc = hb + 8, h = H - 2 - zc;
  A.block('Top casing', '21x118', [-21, -TB, zc], [W + 21, 0, zc + h], { rip: h, ripCuts: 1, visible: 'front', remark: 'plane the top edge to the roof pitch and scribe it to the lining' });
  const row = (a, c, d) => { const n = Math.max(2, Math.ceil((c - a) / d) + 1); return Array.from({ length: n }, (_, i) => a + (i * (c - a)) / (n - 1)); };
  for (const u of row(20, W - 20, 500)) for (const z of [hb + 18, hb + 34]) b.hole({ pos: A.p(u + (z > hb + 20 ? 8 : 0), -TB, z), dir: A.d(0, 1, 0), d: 1.6, L: 50, label: 'finishing nail (dyckert) into head rail and posts, filled' });
  for (const [u, s] of [[0, -1], [W, 1]]) {
    A.block('Side casing', '21x43', [u + s * 21, -TB, 0], [u - s * 22, 0, zc], { visible: 'front', remark: 'scribe to the wall or skirting' });
    for (const z of row(60, zc - 40, 350)) b.hole({ pos: A.p(u - s * 10, -TB, z), dir: A.d(0, 1, 0), d: 1.6, L: 50, label: 'finishing nail (dyckert) into head rail and posts, filled' });
    b.glueSeamLine(A.p(u + s * 19, -TB / 2, zc), A.p(u - s * 20, -TB / 2, zc)); b.glue(1);
  }
  b.article('panelPin', 1, 'casing and end panels');
  b.end();
}

function info({ p, b, A, W, H, D, tan, bw, hb }) {
  const e = 260, R = (v, z) => [v, z + 3];
  b.cladding({ name: 'Roof lining (for orientation)', poly: [R(-e, H + e * tan), R(D, H - D * tan), R(D, H - D * tan + 25), R(-e, H + e * tan + 25)].map(([v, z]) => A.p(-120, v, z)), n: [1, 0, 0], as: A.d(0, -1, 0).map((q, i) => (i === 2 ? tan : q)), t: W + 240, colour: '#cfcfcf', kg: 0, seeThrough: 0.45 });
  b.size('front', A.p(0, 0, 0), A.p(W, 0, 0), 'h', 'lower', 0);
  b.size('front', A.p(-21, 0, 0), A.p(-21, 0, H), 'v', 'left', 0);
  b.size('side', A.p(0, 0, 0), A.p(0, D, 0), 'h', 'lower', 0);
  b.size('side', A.p(0, D, 0), A.p(0, D, H - D * tan), 'v', 'right', 0);
  b.text('side', A.p(0, D * 0.45, H - D * 0.3 * tan), `${p.pitch}°`);
  b.infoLine('Doors', `${p.bays && Math.round(bw - 4)} × ${Math.round(hb - 4 - RAIL)} mm, open to the room, where the roof is higher`);
  b.infoLine('Width with the casing', `${W + 42} mm: leave 21 mm to each side wall`);
  b.infoLine('Height at the back', `${Math.round(H - D * tan)} mm`);
  b.message('info', 'The roof is not touched: 10 mm of air between the timber and the lining. Do not screw into the roof lining, because behind it are the vapour barrier and the insulation, and never fill the ventilated gap above the insulation.');
  b.message('info', 'An open eaves space behind the lining is cold: put the cupboard only where floor, back and roof are insulated and airtight. Keep a hatch free when you need to reach pipes or cables behind it.');
  b.step(`Measure the height where the doors come and the roof pitch at both ends: old roofs are seldom straight. Make a cardboard template of the slope (${p.pitch}° here) and saw all frames from it.`);
  b.step('Glue and screw the front posts to the cross rails. Drill the pocket holes in the rear posts and the roof rails now; then screw the back boards to the rear posts, flat on the floor.');
  b.step('Stand the frames in place, join them with the front rails and head rails, pack the cross rails level and screw them to the floor. Lay the floorboards.');
  b.step('Stand the back on the floorboards, slide it into the eaves and screw the rear posts down from inside. Then put the roof rails between the front and rear posts, with glue and pocket screws.');
  b.step('Nail the end panels inside the outer frames, screw on the shelf cleats and lay the shelves.');
  b.step('Glue and screw the doors flat on a table. Hang them with 2 mm of play all round on hinges, fit the handles and set the catches.');
  b.step('Scribe the casing to the roof and the walls and nail it on. Fill, sand and paint.');
}
