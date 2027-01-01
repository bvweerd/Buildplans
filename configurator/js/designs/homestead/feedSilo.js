// Feed silo: a gravity bin on legs. The floor slopes at 45°, so the feed slides under the front wall into a mouth by itself and
// stops at its own slope. You scoop it out under a lid, or a hen opens that lid by standing on a treadle.
import { axes, distribution } from '../../blocks/basis.js';
import { boxBoards, liftLid } from '../../blocks/boardBox.js';
import { hinge } from '../../blocks/lid.js';
import { finishParameter } from '../../blocks/parameters.js';
import { slope } from '../../blocks/slope.js';
import { parseSize } from '../../core/catalogue.js';

const P = 45, TR = 200, RHO = 0.62, AIR = 60, STRIP = 64;  // posts; depth of the mouth; kg per litre; space under the lid; fixed strip
const ARM = { t: 28, h: 45 }, TAIL = 30, AXLE = 195, PLATE = 95;   // lever arms; link behind the lid axle; treadle axle behind the front; plate board
const SIZES = { 25: [350, 350], 50: [400, 400], 100: [550, 500], 150: [700, 550], 200: [800, 600] };
const APRON = 120;                                         // front board of the mouth lid: closes on the lip
const ZINC = '#c3c8cc', G = 9.81, WOOD = 4.8e-7, OPEN = 0.8;   // kg per mm³; load on the treadle that opens the lid, kg

export default {
  id: 'feedSilo', name: 'Rat-proof feed silo with optional treadle', sv: 'Råttsäker fodersilo, även med trampa', category: 'Animals', outside: true,
  description: 'Keeps chicken feed dry and out of reach of rats and mice: fill it from above, and the feed slides down by itself to a closed mouth with steel edges. Take it out with a scoop, or let the hens open the lid with a treadle.',
  parameters: [
    { id: 'kg', label: 'Contents', group: 'Dimensions', type: 'choice', defaultValue: '50', options: Object.keys(SIZES).map((value) => ({ value, label: `${value} kg` })), hint: 'one hen eats ± 120 g a day; do not store more than you use in two months' },
    { id: 'mouth', label: 'Mouth', group: 'Layout', type: 'choice', defaultValue: 'scoop', options: [{ value: 'scoop', label: 'for a scoop, on high legs (store)' }, { value: 'treadle', label: 'with a treadle for the hens (chicken run)' }] },
    { ...boxBoards('turn the planed side inwards, so the feed slides'), defaultValue: '22x120' },
    finishParameter('none'),
  ],
  groups: () => ['structural', 'panel', 'planed', 'batten'],
  fixMat: () => 'hotDipGalvanised',
  build(p, b) {
    const kg = Number(p.kg), [W, D] = SIZES[p.kg] ?? SIZES[50], { t, w } = parseSize(p.board), treadle = p.mouth === 'treadle';
    const X = W / 2, Y = D / 2, xi = X - t, yi = Y - t, z0 = treadle ? 95 : 320, A = axes(b);
    const H = Math.ceil((kg / RHO * 1e6 / (4 * xi * yi - 4 * P * P) + yi + AIR) / 10) * 10, rows = distribution(z0, z0 + H, w, 0, 'equal');
    const k = { kg, X, Y, xi, yi, t, z0, H, top: z0 + H, rows, ct: rows[1].a1, size: p.board, treadle, lip: rows[1].a1 - APRON };
    const rear = walls(b, A, k);
    slopingFloor(b, A, k);
    rear();
    mouth(b, A, k);
    if (treadle) treadleGear(b, A, k); else { scoopLid(b, A, k); wallBrackets(b, k); }
    liftLid(A, { X, Y, xi, yi, z: k.top, size: p.board, over: 20, name: 'Filling lid' });
    b.bending({ name: 'Side board (pressure of the feed)', L: 2 * xi, t, w: rows[0].a1 - rows[0].a0, P: (0.5 * RHO * 1e-6 * G * (H - yi) * 110 * 2 * xi) / 2, duration: 'long' });
    b.infoLine('Outside dimension (W × D × H)', `${W + (treadle ? 2 * ARM.t : 40)} × ${D + 20 + TR + t + (treadle ? 30 + 2 * PLATE - t : 0)} × ${k.top + t} mm`);
    b.infoLine('Contents', `${kg} kg of pellets or ± ${Math.round(kg * 1.1)} kg of wheat`);
    b.infoLine('Lasts', `± ${Math.round(kg / 1.2)} days for 10 hens`);
    texts(b, k);
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, k.top], 'v', 'left', 0);
    b.size('side', [0, -Y - TR, 0], [0, Y, 0], 'h', 'lower', 0);
  },
};

function texts(b, k) {
  b.step(k.treadle ? 'Screw the sides and the front on the four posts from inside. Leave the rear open.' : 'Screw the sides, the front and the leg boards on the four posts from inside. Leave the rear open and nail the steel collars round the legs.');
  b.step('Make the sloping floor from behind: screw the cleats to the sides, the boards on their ledges and the floor on the cleats. Line it with one sheet of steel that runs on over the bottom of the mouth, its sharp edges broken with a file, and screw the rear boards on.');
  b.step('Screw the bottom of the mouth on from below, then the lip and the fixed strip. Make the two lids: the one of the mouth turns on the fixed strip, the filling lid lies loose on the bin.');
  b.step('Nail the steel strips over every edge a rat can get its teeth on: the lip, the cheeks, the lid and the lower edge of the front wall.');
  b.message('info', 'Rats gnaw at edges, not at flat faces: the steel strips and the sheet on the floor belong to the design. Leave no gap wider than 6 mm, a young mouse gets through it.');
  b.message('info', 'Put the silo under a roof and off wet ground. Damp or mouldy feed makes hens ill: empty the silo completely before you fill it again and brush the corners clean.');
  b.message('info', 'Pellets and whole grain slide by themselves; fine mash can stick. Then tap the side, never reach in from above with your whole arm.');
  if (!k.treadle) return b.message('info', 'Fix the silo to the wall with the two brackets before you fill it: empty and with an open lid it is top-heavy.');
  b.message('info', 'Teach the hens: block the lid wide open for a week, then half open, then let go. Chicks and bantams are too light for the treadle and need a feeder of their own.');
  b.message('info', 'Screw the feeder to a post or a wall, so a rush of hens does not tip it, and stand it on a level slab: the treadle stops on the ground.');
}

/**
 * Boards on four posts inside the corners; the two lowest side boards run on to the front and are the cheeks of the mouth. Returns what closes
 * the rear: that comes after the sloping floor, which nobody could screw at the bottom of a closed bin.
 */
function walls(b, A, { X, Y, xi, yi, t, z0, top, rows, size, treadle }) {
  const drive = (pos, dir, label) => A.screw(pos, dir, { through: P, receive: t, insertion: 15, type: 'structuralScrew5', label });
  b.begin('Bin', 'boards screwed from the inside through the corner posts, which are the legs too; the rear stays open for the sloping floor');
  for (const e of [-1, 1]) for (const d of [-1, 1]) A.block('Leg post', '45x45', [e * xi, d * yi, 0], [e * (xi - P), d * (yi - P), top - 50], { remark: 'treat the foot with end-grain preservative' });
  const heights = (/** @type {{ a0: number, a1: number }} */ q, f) => [0.5 - f, 0.5 + f].map((g) => Math.min(q.a0 + g * (q.a1 - q.a0), top - 64));
  const side = (q, e, v0, extra) => {
    A.block(extra ? 'Leg board' : 'Side board', size, [e * X, v0, q.a0], [e * xi, yi, q.a1], { rip: q.rip, ripCuts: q.rip ? 1 : 0, visible: 'front' });
    for (const d of [-1, 1]) for (const z of heights(q, 0.17)) drive([e * (xi - P), d * (yi - P / 2 - 8), z], [e, 0, 0], 'leg post–side (from inside)');
  };
  const long = (q, d, name, half = X) => {
    A.block(name, size, [-half, d * Y, q.a0], [half, d * yi, q.a1], { rip: q.rip, ripCuts: q.rip ? 1 : 0, ...(q === rows[2] && d < 0 ? { remark: 'the fixed strip is screwed on through this board from inside' } : { visible: 'front' }) });
    for (const e of [-1, 1]) for (const z of heights(q, 0.32)) drive([e * (xi - P / 2 + 8), d * (yi - P), z], [0, d, 0], 'leg post–front or rear (from inside)');
  };
  for (const [i, q] of rows.entries()) {
    for (const e of [-1, 1]) side(q, e, i < 2 ? -Y - TR : -yi, false);
    if (i >= 1) long(q, -1, 'Front board', i === 1 ? xi : X);   // the lowest one lies between the cheeks
  }
  if (!treadle) {
    const q = { a0: 60, a1: 60 + parseSize(size).w };
    for (const e of [-1, 1]) side(q, e, -yi, true);
    for (const d of [-1, 1]) long(q, d, 'Leg board');
    for (const e of [-1, 1]) for (const d of [-1, 1]) {
      const c = [e * (xi - P / 2), d * (yi - P / 2)], r = P / 2 + 1;
      b.cladding({ name: 'Rat collar', poly: [[c[0] - r, c[1] - r, q.a1 + 5], [c[0] + r, c[1] - r, q.a1 + 5], [c[0] + r, c[1] + r, q.a1 + 5], [c[0] - r, c[1] + r, q.a1 + 5]], n: [0, 0, 1], as: [1, 0, 0], t: z0 - q.a1 - 35, colour: ZINC, kg: 0.1 });
    }
    b.article('zincSheet', 0.2, 'four smooth collars round the legs: rats cannot climb on');
  }
  b.end();
  return () => {
    b.begin('Rear wall', 'boards screwed on the posts from behind, after the sloping floor');
    // below the sloping floor it stays open: nothing can nest there
    for (const q of rows) if (q.a1 > z0 + 2 * yi - 60) {
      A.block('Rear board', size, [-X, Y, q.a0], [X, yi, q.a1], { rip: q.rip, ripCuts: q.rip ? 1 : 0 });
      for (const e of [-1, 1]) for (const z of heights(q, 0.32)) A.screw([e * (xi - P / 2 + 8), Y, z], [0, -1, 0], { through: t, receive: P, insertion: 33, type: 'deckScrew', label: 'rear board–leg post (from behind)' });
    }
    b.end();
  };
}

/** Floor at 45° from the rear wall to the mouth: boards on two ledges, resting on cleats along the sides, lined with sheet. */
function slopingFloor(b, A, { xi, yi, t, z0, size }) {
  const R2 = Math.SQRT2, V = slope(b, { o: [-yi, z0], angle: 45 }), w = parseSize(size).w, n = 21;
  const s1 = P * R2, s2 = (2 * yi - P) * R2 - t, s3 = 2 * yi * R2 - t;
  const rows = [{ a0: 0, a1: s1, x: xi - P }, ...distribution(s1, s2, w, 0, 'equal').map((q) => ({ ...q, x: xi })), { a0: s2, a1: s3, x: xi - P }];
  b.begin('Sloping floor', 'boards on two ledges, laid on cleats along the sides and lined with sheet');
  for (const [i, q] of rows.entries()) {
    V.along('Floor board', size, [-q.x, q.x], [q.a0, q.a1], -t);
    for (const e of [-1, 1]) for (const f of i === 0 ? [0.4, 0.8] : i === rows.length - 1 ? [0.2, 0.55] : [0.25, 0.75]) V.screw(e * (xi - P - 40) + (f < 0.5 ? -9 : 9), q.a0 + f * (q.a1 - q.a0), 0, V.n.map((c) => -c), { through: t, receive: n, insertion: 15, type: 'woodScrew', label: 'floor board–ledge (+ glue, under the sheet)' });
  }
  for (const e of [-1, 1]) {
    const x = e * (xi - P - 40);
    // cleats along the side walls between the posts
    const c0 = s1 + 75, c1 = s2 + t - 3;
    V.edge('Floor cleat', '21x43', e > 0 ? xi - n : -xi, [c0, c1], [-t - 43, -t], { angleA: 45, angleB: 45 });
    const m = Math.max(2, Math.ceil((c1 - c0) / 120));
    for (let i = 0; i <= m; i++) V.screw(e * (xi - n), c0 + 12 + (i * (c1 - c0 - 90)) / m, -t - (i % 2 ? 30 : 15), [e, 0, 0], { through: n, receive: t, insertion: 15, type: 'woodScrew', label: 'floor cleat–side (from inside, + glue)' });
    V.down('Floor ledge', '21x43', [x - 21.5, x + 21.5], [6, s3 - 22], -t - n);
    for (const q of rows.slice(1, -1)) {
      const lo = Math.max(q.a0 + 16, c0 - t + 8), hi = Math.min(q.a1 - 16, c1 - 62);
      for (const m of hi - lo > 24 ? [lo, hi] : hi > lo ? [(lo + hi) / 2] : []) V.screw(e * (xi - n / 2), m, 0, V.n.map((c) => -c), { through: t, receive: 43, insertion: 33, type: 'deckScrew', label: 'floor–cleat (under the sheet)' });
    }
  }
  b.glue(rows.length + 2);
  b.end();
  const poly = [V.point(-xi + 1, 0, 0.5), V.point(xi - 1, 0, 0.5), V.point(xi - 1, s3, 0.5), V.point(-xi + 1, s3, 0.5)];
  b.cladding({ name: 'Floor lining', poly, n: V.n, as: [1, 0, 0], t: 1, colour: ZINC, kg: 1 });
  b.article('zincSheet', Math.ceil((2 * xi + 60) * (s3 + TR + t) / 1e5) / 10, 'on the sloping floor and the bottom of the mouth, bent up 30 mm along the sides and cut out round the posts');
}

/** Bottom and front lip of the mouth, and the fixed strip behind its lid. */
function mouth(b, A, { X, Y, xi, yi, t, z0, ct, lip, size }) {
  const yf = -Y - TR, w = parseSize(size).w;
  b.begin('Mouth', 'bottom screwed on from below, lip in front, fixed strip against the front wall');
  for (const q of distribution(yf - t, -yi, w, 0, 'equal')) {
    A.block('Mouth bottom', size, [-X, q.a0, z0 - t], [X, q.a1, z0], { rip: q.rip, ripCuts: q.rip ? 1 : 0 });
    for (const e of [-1, 1]) for (const f of [0.25, 0.75]) A.screw([e * (X - t / 2), Math.max(yf + 12, q.a0 + f * (q.a1 - q.a0)), z0 - t], [0, 0, 1], { through: t, receive: 100, insertion: 33, type: 'deckScrew', label: 'mouth bottom–cheek (from below)' });
  }
  A.block('Mouth lip', size, [-X, yf - t, z0], [X, yf, lip], { rip: lip - z0, ripCuts: 1, visible: 'front', remark: 'the steel strip goes over its top edge' });
  const n = Math.ceil((2 * X) / 150);
  for (let i = 0; i <= n; i++) A.screw([-X + 40 + (i * (2 * X - 80)) / n, yf - t / 2, z0 - t], [0, 0, 1], { through: t, receive: lip - z0, insertion: 33, type: 'deckScrew', label: 'mouth bottom–lip (from below, + glue)' });
  for (const e of [-1, 1]) A.block('Lip lath', '21x33', [e * xi, yf, z0], [e * (xi - 21), yf + 33, lip - 2], { groups: ['planed'] });
  for (const e of [-1, 1]) for (const f of [0.25, 0.75]) {
    const z = z0 + f * (lip - z0);
    A.screw([e * (xi - 10.5), yf + 33, z], [0, -1, 0], { through: 33, receive: t, insertion: 15, type: 'woodScrew', label: 'lip lath–lip (from inside, + glue)' });
    A.screw([e * (xi - 21), yf + 20, z + 8], [e, 0, 0], { through: 21, receive: t, insertion: 15, type: 'woodScrew', label: 'lip lath–cheek (from inside, + glue)' });
  }
  A.block('Fixed strip', '21x69', [-X, -Y - STRIP, ct], [X, -Y, ct + 21], { rip: STRIP, ripCuts: 1, groups: ['planed'], visible: 'upper' });
  const m = Math.ceil((2 * xi) / 150);
  for (let i = 0; i <= m; i++) A.screw([-xi + 60 + (i * (2 * xi - 120)) / m, -yi, ct + 10.5], [0, -1, 0], { through: t, receive: STRIP, insertion: 33, type: 'deckScrew', label: 'front board–fixed strip (from inside, + glue)' });
  b.glue(6);
  b.end();
  b.article('steelEdge', Math.ceil((6 * X + 4 * TR + 4 * X) / 1000), 'over the lip, the cheeks, the lid and the lower edge of the front wall, nailed every 80 mm');
  b.cladding({ name: 'Steel edge', poly: [[-X, yf - t - 1, lip], [X, yf - t - 1, lip], [X, yf + 1, lip], [-X, yf + 1, lip]], n: [0, 0, 1], as: [1, 0, 0], t: 1, colour: ZINC });
}

const lidBoards = (/** @type {number} */ Y) => distribution(-Y - TR - 30, -Y - STRIP - 6, 118, 0, 'equal');

/** A bracket on each side near the top: one leg on the silo, the other on the wall behind it. */
function wallBrackets(b, { X, Y, rows }) {
  const q = rows[rows.length - 2], z = (q.a0 + q.a1) / 2;
  for (const e of [-1, 1]) b.hardware({ id: 'bracket70', pos: [e * X, Y - 35, z], n: [e, 0, 0], as: [0, 1, 0], size: [70, 40, 3], label: 'angle bracket 70', explanation: 'from the side of the silo to the wall behind it' });
  b.article('wallScrew5', 4, 'two in the wall leg of every bracket');
}

/** Front board under the lid, on a lath in the corner; it closes on the lip and swings forward and up with the lid. */
function apron(b, A, { X, Y, xi, t, ct, lip, size }) {
  const yf = -Y - TR, n = Math.ceil((2 * xi) / 180);
  A.block('Lid front board', size, [-X, yf - t, lip + 2], [X, yf, ct], { rip: ct - lip - 2, ripCuts: 1, visible: 'front' });
  A.block('Lid corner lath', '21x33', [-xi + 30, yf, ct - 33], [xi - 30, yf + 21, ct], { groups: ['planed'] });
  for (let i = 0; i <= n; i++) {
    const u = -xi + 55 + (i * (2 * xi - 110)) / n;
    A.screw([u, yf + 21, ct - 20], [0, -1, 0], { through: 21, receive: t, insertion: 15, type: 'woodScrew', label: 'corner lath–lid front board (from inside, + glue)' });
    A.screw([u + (i === n ? -12 : 12), yf + 10.5, ct - 33], [0, 0, 1], { through: 33, receive: 21, insertion: 14, type: 'woodScrew', label: 'corner lath–mouth lid (from below, + glue)' });
  }
  b.glue(2);
}

/** Lid over the mouth with two ledges inside, hinged on the fixed strip. */
function scoopLid(b, A, k) {
  const { X, Y, xi, t, ct, lip } = k;
  const q = lidBoards(Y), v1 = -Y - STRIP - 6, L = xi - 30;
  b.newUnit();
  const leafId = b.begin('Mouth lid', 'boards on two ledges, hinged on the fixed strip');
  for (const r of q) {
    A.block('Mouth lid board', '21x118', [-X, r.a0, ct], [X, r.a1, ct + 21], { rip: r.rip, ripCuts: r.rip ? 1 : 0, groups: ['planed'], visible: 'upper' });
    for (const e of [-1, 1]) for (const f of r.a1 - r.a0 < 90 ? [0.35, 0.8] : [0.3, 0.8]) A.screw([e * (L - 21.5) + (f < 0.5 ? -8 : 8), Math.max(r.a0 + f * (r.a1 - r.a0), -Y - TR + 40), ct - 21], [0, 0, 1], { through: 21, receive: 21, insertion: 14, type: 'woodScrew', label: 'ledge–mouth lid (from below, + glue)' });
  }
  for (const e of [-1, 1]) A.block('Mouth lid ledge', '21x43', [e * L, -Y - TR + 23, ct - 21], [e * (L - 43), v1 - 4, ct], { groups: ['planed'] });
  b.glue(2);
  apron(b, A, k);
  b.hardware({ id: 'pullHandle', pos: [0, -Y - TR - t, (ct + lip) / 2], n: [0, -1, 0], as: [1, 0, 0], size: [150, 30, 30], label: 'lid handle' });
  b.end();
  for (const e of [-1, 1]) hinge(b, { pos: [e * (X - 80), v1 + 3, ct + 21], n: [0, 0, 1], as: [1, 0, 0], hingeAxis: [1, 0, 0], group: 'mouth', leafId, explanation: 'mouth lid on the fixed strip, across the joint' });
}

/** Lid on two arms that turn on the front posts; a link pulls their tails down when a hen stands on the treadle. */
function treadleGear(b, A, k) {
  const { X, Y, xi, yi, t, z0, ct, lip } = k;
  const va = -yi + P / 2, zl = ct - ARM.h / 2, zt = z0 + ARM.h / 2, vp = -Y + AXLE, vf = -Y - TR - 30 - 2 * PLATE, xo = X + ARM.t, back = va + TAIL + 25;
  const q = lidBoards(Y), vLid = -Y - TR - 30;
  b.newUnit();
  b.begin('Lid with arms', 'boards screwed on two arms from below; the arms turn on bolts in the front posts');
  for (const e of [-1, 1]) A.block('Lid arm', '28x45', [e * X, vLid, ct - ARM.h], [e * xo, back, ct], { groups: ['batten'], remark: 'round the rear end' });
  for (const r of q) {
    A.block('Mouth lid board', '21x118', [-xo, r.a0, ct], [xo, r.a1, ct + 21], { rip: r.rip, ripCuts: r.rip ? 1 : 0, groups: ['planed'], visible: 'upper' });
    for (const e of [-1, 1]) for (const f of [0.3, 0.7]) A.screw([e * (X + ARM.t / 2), r.a0 + f * (r.a1 - r.a0), ct - ARM.h], [0, 0, 1], { through: ARM.h, receive: 21, insertion: 14, type: 'structuralScrew5', label: 'lid arm–mouth lid (from below, + glue)' });
  }
  apron(b, A, k);
  b.glue(2);
  b.end();
  b.newUnit();
  b.begin('Treadle', 'two arms and a plate of two boards, screwed from below');
  for (const e of [-1, 1]) A.block('Treadle arm', '28x45', [e * X, vf, z0], [e * xo, vp + 35, z0 + ARM.h], { groups: ['batten'] });
  for (const i of [0, 1]) {
    A.block('Treadle plate', '21x95', [-xo, vf + i * PLATE, z0 + ARM.h], [xo, vf + (i + 1) * PLATE, z0 + ARM.h + 21], { groups: ['planed'], remark: 'saw shallow grooves across: grip for the claws' });
    for (const e of [-1, 1]) for (const f of [0.25, 0.75]) A.screw([e * (X + ARM.t / 2), vf + (i + f) * PLATE, z0], [0, 0, 1], { through: ARM.h, receive: 21, insertion: 14, type: 'structuralScrew5', label: 'treadle arm–plate (from below, + glue)' });
  }
  b.glue(2);
  b.end();
  for (const e of [-1, 1]) {
    A.block('Axle block', '45x45', [e * xi, vp - 35, z0], [e * (xi - P), Math.min(vp + 115, yi - P), z0 + P], { remark: 'inside the side wall, behind the treadle axle' });
    for (const [dv, dz] of [[30, 14], [50, 31], [70, 14]]) A.screw([e * (xi - P), vp + dv, z0 + dz], [e, 0, 0], { through: P, receive: t, insertion: 15, type: 'structuralScrew5', label: 'axle block–side (from inside)' });
    b.bolt({ pos: [e * xo, va, zl], dir: [-e, 0, 0], clamp: ARM.t + t + P, d: 8, nut: 'nutLock', label: 'axle of the lid: lock nut, washers between, turns freely' });
    b.bolt({ pos: [e * xo, vp, zt], dir: [-e, 0, 0], clamp: ARM.t + t + P, d: 8, nut: 'nutLock', label: 'axle of the treadle: lock nut, washers between, turns freely' });
    for (const z of [zl, zt]) A.hole([e * xo, va + TAIL, z], [-e, 0, 0], { d: 6, L: ARM.t, label: 'link, bolt M6' });
    b.hardware({ id: 'treadleLink', pos: [e * xo, va + TAIL, (zl + zt) / 2], n: [e, 0, 0], as: [0, 0, 1], size: [zl - zt + 20, 20, 3], colour: ZINC, label: 'link', explanation: 'steel strip with a bolt M6 in the lid arm and in the treadle arm' });
  }
  // balance: the lid has to stay shut under its own weight until OPEN kg stands on the treadle
  const wide = 2 * xo, plate = vp - (vf + PLATE), bar = ARM.t * ARM.h, mid = vp - (va + TAIL), v1 = q[q.length - 1].a1;
  const lidNmm = G * WOOD * (wide * 21 * (v1 - vLid) * (va - (vLid + v1) / 2) + 2 * bar * (back - vLid) * (va - (back + vLid) / 2) + 2 * X * t * (ct - lip) * (va + Y + TR + t / 2) + 2 * xi * 21 * 33 * (va + Y + TR - 10));
  const ownNmm = G * WOOD * (wide * 21 * 2 * PLATE * plate + 2 * bar * (vp + 35 - vf) * (vp - (vp + 35 + vf) / 2));
  // the lid is the heavier one at every size: a weight on the treadle brings the load that opens it down to OPEN
  const weight = Math.round(((lidNmm * mid) / TAIL - ownNmm - OPEN * G * plate) / (vp - vf - 30) / G * 10) / 10;
  if (weight >= 0.1) {
    const half = Math.min(weight * 130, X - 10), z = z0 + ARM.h - 10;
    b.article('lidWeight', Math.ceil(weight), 'screwed under the front edge of the treadle plate');
    b.cladding({ name: 'Steel weight', poly: [[-half, vf + 5, z], [half, vf + 5, z], [half, vf + 55, z], [-half, vf + 55, z]], n: [0, 0, 1], as: [1, 0, 0], t: 10, colour: '#6f767c', kg: weight });
    b.infoLine('Steel weight under the treadle plate', `± ${weight.toFixed(1)} kg`);
  }
  b.infoLine('The lid opens at', `± ${OPEN} kg on the treadle; a brown rat weighs up to 0.5 kg, a hen 1.5–3 kg`);
  b.message('info', 'Try the balance with a bag of sand before you trust it: 0.6 kg on the treadle must not open the lid, 1.2 kg must. Add or move a steel weight until it does.');
  b.step('Bolt the lid arms and the treadle arms on with washers between the wood, so they turn freely, and hang the links.');
}
