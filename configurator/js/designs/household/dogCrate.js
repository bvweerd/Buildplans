// Dog den as a side table or sideboard: corner posts with rails and upright bars behind them, a board floor with a threshold that
// keeps the blanket in, a glued top, and an opening that is always open. A barred door on lift-off hinges is an option.
// Axes: x = length (middle 0), y = 0 in the middle (front at −Y), z up. Each side is drawn in its own axes: u along it, v inwards.
// Sources: SJVFS 2020:8 (official text read 2026-12-31): chapter 10 section 8 table 4 (place to lie), chapter 2 section 1 (a
// smaller space only for a short time: transport, shows, care); länsstyrelsen, "Att ha hund": a dog may not be kept in a cage.
import { axes, cornerCleat, CORNER_CLEAT } from '../../blocks/basis.js';
import { distributeBoards } from '../../blocks/distribute.js';
import { DOG_SIZES, lyingPlace } from '../../blocks/dogSizes.js';
import { dowelJoint } from '../../blocks/dowel.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { buildTop } from '../../blocks/top.js';
import { template } from '../../language.js';

const P = 45, T = 21, BAR = 33, RB = 95, ST = 69, LIFT = 40, CH = CORNER_CLEAT.inside.h, OVER = 15, LAP = 15;
const ZF = LIFT + CH + T;                                   // top of the floor; the bottom rail is a threshold above it
const own = (/** @type {any} */ p) => p.dog === 'own';

export default {
  id: 'dogCrate', name: 'Dog den as a side table', sv: 'Hundkoja som sidobord', category: 'Animals', outside: false,
  description: 'Side table or sideboard with a den for your dog: pine frame with upright bars all round, so there is fresh air and a view, a board floor and an opening that stays open. Sized by the height of your dog.',
  parameters: [
    { id: 'dog', label: 'Dog', group: 'Dimensions', type: 'choice', defaultValue: 'w45', options: [...Object.entries(DOG_SIZES).map(([value, d]) => ({ value, label: d.label })), { value: 'own', label: 'measure my own dog' }] },
    number('withers', 'Height at the withers', 200, 850, 450, { isVisible: own, hint: 'from the floor to the highest point of the shoulders' }),
    number('body', 'Length from nose to tail base', 350, 1400, 770, { isVisible: own, hint: 'standing, without the tail' }),
    { id: 'side', label: 'Opening', group: 'Layout', type: 'choice', defaultValue: 'left', options: [{ value: 'left', label: 'at the left of the front' }, { value: 'right', label: 'at the right of the front' }] },
    { id: 'door', label: 'Front of the opening', group: 'Layout', type: 'choice', defaultValue: 'none', options: [{ value: 'none', label: 'always open' }, { value: 'barred', label: 'barred door that the dog pushes open and that lifts off' }] },
    number('extra', 'Longer than the dog needs', 0, 600, 0, { step: 50, hint: 'for a sideboard of the length you want' }),
    finishParameter('lacquer'),
  ],
  groups: () => ['planed', 'structural'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const dog = own(p) ? { withers: p.withers, body: p.body, kg: Math.min(80, Math.max(10, (p.withers / 90) ** 2)) } : DOG_SIZES[p.dog] ?? DOG_SIZES.w45;
    const need = lyingPlace(dog), up = (/** @type {number} */ v) => Math.ceil(v / 10) * 10;
    const ow = up(Math.max(260, dog.withers * 0.75)), L = up(Math.max(need[0], ow + 180)) + p.extra + 2 * P, rt = L > 1250 ? 95 : 69, D = up(need[1]) + 2 * P, h = up(Math.max(need[2], dog.withers * 0.9 + rt + RB - CH - T)), zt = ZF + h;
    const k = { b, p, dog, need, L, D, rt, tt: D > 700 ? 34 : T, mid: D > 700, X: L / 2, Y: D / 2, h, zt, gap: dog.withers >= 400 ? 50 : 35, ow, m: p.side === 'left' ? 1 : -1 };
    const end = (/** @type {number} */ s) => side(k, 'End', axes(b, { o: [s * k.X, -s * k.Y, 0], u: [0, s, 0], v: [-s, 0, 0] }), D, 0, () => posts(k, s));
    // the second end closes the frame: before that the floor boards slide in between the corner laths and the bars
    side(k, 'Front', axes(b, { o: [-k.m * k.X, -k.Y, 0], u: [k.m, 0, 0], v: [0, 1, 0] }), L, k.ow);
    side(k, 'Rear side', axes(b, { o: [k.X, k.Y, 0], u: [-1, 0, 0], v: [0, -1, 0] }), L);
    end(-1); floor(k); end(1); if (k.mid) bearer(k);
    top(k); if (p.door === 'barred') door(k); report(k);
  },
};

/** The two posts of one end. */
function posts({ b, X, Y, zt }, sx) {
  for (const sy of [-1, 1]) {
    const x0 = sx > 0 ? X - P : -X, y0 = sy > 0 ? Y - P : -Y;
    b.block({ name: 'Corner post', section: '45x45', groups: ['structural'], visible: 'front', min: [x0, y0, 0], max: [x0 + P, y0 + P, zt], remark: 'sand smooth; felt pad under it' });
  }
  if (sx > 0) b.article('feltPads', 1, 'under the four posts');
}

/** Bars between u0 and u1 with equal gaps of at most `gap`, on the inside of two rails, one screw and glue per crossing. */
function bars(k, A, { u0, u1, z0, z1, zs, v }) {
  /** @type {number[]} */ const at = [];
  const n = Math.max(1, Math.ceil((u1 - u0 - k.gap) / (BAR + k.gap) - 1e-6)), g = (u1 - u0 - n * BAR) / (n + 1);
  for (let i = 0; i < n; i++) {
    const u = u0 + g + i * (BAR + g);
    at.push(u + BAR / 2);
    A.block('Bar', '21x33', [u, v, z0], [u + BAR, v + T, z1], { groups: ['planed'], remark: 'round all edges (R3) and sand smooth' });
    for (const z of zs) { A.screw([u + BAR / 2, v + T, z], [0, -1, 0], { through: T, receive: T, insertion: 14, type: 'woodScrew', label: 'bar–rail (from inside, + glue)' }); k.b.glue(1); }
  }
  return { g, at };
}

/** One side: bottom and top rail dowelled between the posts, corner laths, bars behind them; `opening`: free width at the start. */
function side(k, name, A, len, opening = 0, before = () => {}) {
  const { b, zt, rt } = k, a = P, e = len - P, zb = LIFT + RB, zr = zt - rt;
  b.begin(name, opening ? 'two rails, a stile beside the opening and bars behind them' : name === 'End' ? 'two posts with rails between them, bars behind them and a strip that closes the floor' : 'two rails with bars behind them, screwed from the inside');
  before();
  for (const [nm, size, z0, z1] of /** @type {[string, string, number, number][]} */ ([['Bottom rail', '21x95', LIFT, zb], ['Top rail', `21x${rt}`, zr, zt]])) {
    A.block(nm, size, [a, 0, z0], [e, T, z1], { visible: 'front' });
    for (const [u, d] of [[a, -1], [e, 1]]) dowelJoint(b, { at: [0.25, 0.75].map((f) => A.p(u, T / 2, z0 + f * (z1 - z0))), dir: A.d(d, 0, 0), L: 50, into: 22, seam: [A.p(u, T / 2, z0 + 4), A.p(u, T / 2, z1 - 4)], label: 'rail–post' });
  }
  let from = a;
  if (opening) {
    const u = a + opening;
    A.block('Stile', '21x69', [u, 0, zb], [u + ST, T, zr], { visible: 'front', remark: 'beside the opening; round the edges the dog walks past' });
    for (const [z, d] of [[zb, -1], [zr, 1]]) dowelJoint(b, { at: [18, 51].map((du) => A.p(u + du, T / 2, z)), dir: A.d(0, 0, d), L: 50, into: 25, seam: [A.p(u + 4, T / 2, z), A.p(u + ST - 4, T / 2, z)], label: 'stile–rail' });
    from = u + ST;
  }
  const B = bars(k, A, { u0: from, u1: e, z0: ZF + 2, z1: zt - CH - 2, zs: [ZF + 20, zr + (rt - CH - 2) / 2], v: T });
  k.g = Math.max(k.g ?? 0, B.g);
  const cleat = (z) => cornerCleat(A, { u0: a, u1: e, v: T, z, outside: false, receive: T, label: 'corner cleat–rail (+ glue)' });
  const c = { A, low: cleat(LIFT + CH), high: cleat(zt), bars: B.at };
  if (name !== 'End') k[name === 'Front' ? 'front' : 'rear'] = c;
  else {
    A.block('Floor edge strip', '21x33', [P, T, ZF - T], [len - P, P - 1, ZF], { rip: P - 1 - T, ripCuts: 1, visible: 'upper', remark: 'between the posts, closes the floor at the end' });
    for (const f of [0.1, 0.5, 0.9]) c.low.lower(P + f * (len - 2 * P), { receive: T, label: 'floor board–corner cleat (from below)' });
  }
  b.end();
}

/** Bearer on feet under the middle of a deep floor. */
function bearer(k) {
  const { b, X } = k;
  b.begin('Floor bearer', 'on feet under the middle of the floor boards, screwed from below');
  const z = ZF - T, zb = z - P;
  const x1 = X - T - CORNER_CLEAT.inside.b - 2, n = Math.ceil((2 * x1 - 200) / 520), F = 95;
  b.block({ name: 'Floor bearer', section: '45x45', groups: ['structural'], min: [-x1, -P / 2, zb], max: [x1, P / 2, z], remark: 'halves the span of the floor boards; on feet' });
  for (let i = 0; i <= n; i++) {
    const x = -x1 + 100 + (i * (2 * x1 - 200)) / n;
    b.block({ name: 'Foot', section: '45x45', groups: ['structural'], rip: zb, ripCuts: 1, min: [x - F / 2, -P / 2, 0], max: [x + F / 2, P / 2, zb], remark: 'glued and screwed under the bearer, felt pad under it' });
    for (const d of [-25, 25]) b.screw({ pos: [x + d, 0, 0], dir: [0, 0, 1], through: zb, receive: P, insertion: 30, type: 'woodScrew', label: 'foot–bearer (from below, + glue)' });
    b.glue(1);
  }
  k.feet = (2 * x1 - 200) / n;
  for (const q of k.boards) for (const f of q.a1 - q.a0 > 60 ? [0.25, 0.75] : [0.5]) b.screw({ pos: [q.a0 + f * (q.a1 - q.a0), 0, ZF - T - P], dir: [0, 0, 1], through: P, receive: T, insertion: 14, type: 'woodScrew', label: 'bearer–floor board (from below)' });
  b.end();
}

/** Floor boards from front to rear on the corner laths, slid in from the open end and screwed from below. */
function floor(k) {
  const { b, X, Y, front, rear } = k, x0 = -X + P;
  b.begin('Floor', 'boards slid in over the corner laths from the open end, screwed from below');
  k.boards = distributeBoards(x0, X - P, 95, 2, 50);
  for (const q of k.boards) {
    b.block({ name: 'Floor board', section: '21x95', rip: q.rip, ripCuts: q.rip ? 1 : 0, visible: 'upper', min: [q.a0, -Y + T, ZF - T], max: [q.a1, Y - T, ZF], remark: 'lacquer it well: it can be wiped clean' });
    const w = q.a1 - q.a0;
    for (const c of [front, rear]) for (const f of w > 60 ? [0.25, 0.75] : [0.5]) {
      const x = q.a0 + f * w, u = Math.abs(x - c.A.p(0, 0, 0)[0]);
      c.low.lower(u, { receive: T, label: 'floor board–corner cleat (from below)' });
    }
  }
  b.end();
}

/** Glued top, boards from front to rear, held from below through the corner laths. */
function top(k) {
  const { b, X, Y, zt } = k;
  const t = buildTop(b, { topType: 'glued', topSection: k.tt > T ? '34x70' : '21x118', topRipping: k.tt > T }, { x0: -X - OVER, x1: X + OVER, y0: -Y - OVER, y1: Y + OVER, z: zt, direction: 'width' });
  for (const c of [k.front, k.rear]) for (const q of t.boards) {
    // beside a bar: the screwdriver comes from below
    const o = c.A.p(0, 0, 0)[0], m = Math.min(X - P - 15, Math.max(-X + P + 15, (q.a0 + q.a1) / 2)), free = (x) => x > q.a0 + 12 && x < q.a1 - 12 && Math.abs(x) < X - P - 12 && c.bars.every((u) => Math.abs(Math.abs(x - o) - u) > BAR / 2 + 8);
    const x = [0, 8, -8, 16, -16, 24, -24, 32, -32, 40, -40].map((d) => m + d).find(free) ?? m;
    c.high.lower(Math.abs(x - o), { receive: k.tt, label: 'top–corner cleat (from below, in a slot)' });
  }
}

/** Door in front of the opening: a dowelled frame with bars behind it, on two lift-off hinges, held by a small magnet. */
function door(k) {
  const { b, X, Y, zt, rt, ow, m, gap } = k, A = axes(b, { o: [-m * X, -Y, 0], u: [m, 0, 0], v: [0, 1, 0] });
  const u0 = P - LAP, u1 = P + ow + LAP, z0 = LIFT + RB - LAP, z1 = zt - rt + LAP, W = 43, v = -T;
  const id = b.begin('Door', 'dowelled frame with bars behind it; it lifts off its hinges');
  for (const u of [u0, u1 - W]) A.block('Door stile', '21x43', [u, v, z0], [u + W, 0, z1], { visible: 'front' });
  for (const z of [z0, z1 - W]) {
    A.block('Door rail', '21x43', [u0 + W, v, z], [u1 - W, 0, z + W], { visible: 'front' });
    for (const [u, d] of [[u0 + W, -1], [u1 - W, 1]]) dowelJoint(b, { at: [12, 31].map((dz) => A.p(u, v / 2, z + dz)), dir: A.d(d, 0, 0), L: 50, into: 25, seam: [A.p(u, v / 2, z + 3), A.p(u, v / 2, z + W - 3)], label: 'door rail–stile' });
  }
  bars({ b, gap }, A, { u0: u0 + W, u1: u1 - W, z0: z0 + LAP + 3, z1: z1 - LAP - 3, zs: [z0 + (LAP + 3 + W) / 2, z1 - (LAP + 3 + W) / 2], v: 0 });
  b.hardware({ id: 'woodKnob', pos: A.p(u1 - W / 2, v, (z0 + z1) / 2), n: [0, -1, 0], as: [0, 0, 1], size: [40, 40, 30], label: 'wooden knob' });
  b.end();
  for (const z of [z0 + 70, z1 - 70]) b.hardware({ id: 'liftOffHingeSmall', leafId: id, pos: A.p(u0, v / 2, z), n: A.d(-1, 0, 0), as: [0, 0, 1], hingeAxis: [0, 0, 1], pin: A.p(u0, 0, z), size: [60, 18, 2], label: 'lift-off hinge', explanation: 'one leaf on the edge of the door, the bent one on the front of the post; lift the door to take it off' });
  b.hardware({ id: 'magnetCatchSmall', pos: A.p(P + ow, T / 2, (z0 + z1) / 2), n: A.d(-1, 0, 0), as: [0, 0, 1], size: [40, 15, 14], label: 'magnetic catch', explanation: 'on the edge of the stile, plate on the door: so weak that the dog pushes the door open itself' });
}

function report(k) {
  const { b, p, dog, need, L, D, h, zt, X, Y, ow, g, rt, tt, mid } = k, H = zt + tt, mm = (/** @type {number} */ v) => Math.round(v);
  b.bending({ name: 'Floor boards (the dog lies down)', L: mid ? D / 2 - T : D - 2 * T, t: T, w: 95, n: 2, P: dog.kg * 15 });
  b.bending({ name: 'Top (someone sits on it, 100 kg)', L: D - 2 * T, t: tt, w: 300, P: 1000 });
  if (mid) b.bending({ name: 'Floor bearer (the dog between two feet)', L: k.feet, t: P, w: P, P: dog.kg * 15 });
  b.bending({ name: 'Top rail (someone sits on the edge, 100 kg on two boards)', L: L - 2 * P, t: rt, w: T, P: 500 });
  b.tilt({ name: 'someone sits on the front edge', P: 1000, armLoad: OVER, armWeight: D / 2, advice: 'Do not sit on it.' });
  b.infoLine('Outside dimension (W × D × H)', `${L + 2 * OVER} × ${D + 2 * OVER} × ${H} mm`);
  b.infoLine('Place to lie (L × W × H)', template('{l} × {w} × {h} mm; the rules ask {a} × {c} × {e} mm for a place to lie', { l: L - 2 * P, w: D - 2 * P, h, a: mm(need[0]), c: mm(need[1]), e: mm(need[2]) }));
  b.infoLine('Opening (W × H)', template('{w} × {h} mm, threshold {t} mm above the floor of the den', { w: ow, h: zt - rt - LIFT - RB, t: LIFT + RB - ZF }));
  b.infoLine('Bars', template('gaps of up to {g} mm: no head fits through', { g: mm(g) }));
  b.message('warning', p.door === 'barred'
    ? 'In Sweden you may not keep a dog in a cage at home: never lock this door. The magnet is so weak that the dog pushes it open; take the door off when you go out or when the dog does not open it itself. Exceptions are short: travel, shows, care (SJVFS 2020:8).'
    : 'This is a place to lie that is always open, not a cage. In Sweden you may not keep a dog locked in a cage at home; exceptions are short: travel, shows, care (SJVFS 2020:8). So do not add a door with a lock.', 'dogCrate.law');
  b.message('info', 'Measure your dog at the withers and from nose to tail base; it has to stand, turn round and lie stretched out. Is it longer than the body we built for, choose the next size up or "measure my own dog".', 'dogCrate.measure');
  b.message('info', 'Put it in a quiet corner with a view of the room, not against a radiator or in full sun. Take off the collar: it can catch on a bar. Lay a washable cushion on the floor; a dog that chews wood needs another bed.');
  if (p.door === 'none') b.step('Mark the dowel holes of all rails with a jig, so the sides come out equal, and glue each side on a flat floor: rails, bars behind them, corner laths.');
  else b.step('Mark the dowel holes of all rails and of the door with a jig, and glue each side and the door on a flat floor: rails, bars behind them, corner laths.');
  b.step('Glue the rails of both ends between their posts and let them dry. Glue one end on the front and the rear and let the other end wait.');
  b.step('Slide the floor boards in from the open end, over the corner laths and under the bars. Glue the second end on, check that both diagonals are equal, lay it on its rear side and screw the floor on from below.');
  b.step('Glue the top, sand it and round its edges. Screw it on from below through the corner laths, in slotted holes, so it can move.');
  b.step('Round every edge the dog or a child touches, sand it smooth and lacquer it, the floor twice. Let it air for a week before the dog moves in.');
  if (p.door === 'barred') b.step('Hang the door on its two hinges, with the pins up so it lifts off, and fit knob and magnet.');
  b.size('front', [-X - OVER, 0, 0], [X + OVER, 0, 0], 'h', 'lower', 0);
  b.size('front', [X + OVER, 0, 0], [X + OVER, 0, H], 'v', 'right', 0);
  b.size('front', [-X, 0, 0], [-X, 0, ZF], 'v', 'left', 0);
  b.size('side', [0, -Y - OVER, 0], [0, Y + OVER, 0], 'h', 'lower', 0);
}
