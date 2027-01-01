// Home bar: a front of boards on a light frame, a bar top at standing height that reaches over the knees of the guests, and a lower work
// top with shelves (and room for a bought fridge) behind it. Straight, or an L that closes off a corner of the room.
// Local axes of a part of the bar: u along the front, v = 0 at the back of the front boards (−: the guests, +: behind the bar), z up.
import { axes, distribution, panel } from '../../blocks/basis.js';
import { boxShape } from '../../blocks/roundShape.js';
import { dowelJoint } from '../../blocks/dowel.js';
import { knee } from '../../blocks/brace.js';
import { LATH_HIGH, lathBoards, postLath } from '../../blocks/lathShelf.js';
import { finishParameter, number, sizeChoice } from '../../blocks/parameters.js';
import { parseSize } from '../../core/catalogue.js';
import { inside } from '../../core/geo.js';
import { template } from '../../language.js';

const P = 45, PW = 70, LOW = 10, BOTTOM = 100;              // posts 45 × 70 flat against the front; boards clear of the floor; lowest shelf
const MAX_BAY = 800, MIN_BAY = 330, BACK = 145;             // bar top: this far behind the face of the frame
const FOOT = { deep: 120, h: 170 };                         // blocks of the foot rail: depth in front of the boards, height
const FRIDGE = { h: 850, w: 500, d: 560, side: 50, above: 25, rear: 40 };
const BOTTLES = 0.5;                                        // N/mm: 50 kg of bottles per metre of shelf
const SHELF = '22x120';
// share of the surface that gets a finish; what is not in the list stays bare
const FINISH = { 'Front board': 0.5, 'End board': 0.5, 'Shelf board': 0.5, Cheek: 0.5, 'Corner lath': 0.5, 'Work top board': 1, 'Bar top board': 1, Arm: 1, 'Corbel brace': 1, 'Foot rail': 1, 'Foot rail block': 1 };

export default {
  id: 'homeBar', name: 'Home bar', sv: 'Hemmabar', category: 'Kitchen & dining', outside: false,
  description: 'Bar with a boarded front, a solid bar top at standing height on corbels and a lower work top with shelves for bottles and glasses behind it.',
  parameters: [
    { id: 'layout', label: 'Shape', group: 'Dimensions', type: 'choice', defaultValue: 'straight', options: [{ value: 'straight', label: 'Straight' }, { value: 'corner', label: 'L: with a side part' }] },
    number('length', 'Length of the front', 1200, 3000, 1800, { hint: 'about 600 mm per guest' }),
    number('side', 'Length of the side part', 1100, 2400, 1400, { isVisible: (p) => p.layout === 'corner' }),
    { id: 'hand', label: 'Side part', group: 'Dimensions', type: 'choice', defaultValue: 'right', options: [{ value: 'right', label: 'On the right' }, { value: 'left', label: 'On the left' }], hint: 'seen by the guests', isVisible: (p) => p.layout === 'corner' },
    number('height', 'Height of the bar top', 1050, 1150, 1100, { hint: 'bar stools with a seat at 750–800 mm' }),
    number('workHeight', 'Height of the work top', 850, 950, 900),
    number('depth', 'Depth behind the front', 400, 700, 500),
    number('overhang', 'Overhang on the guests\' side', 200, 350, 250, { hint: '250 mm gives room for knees' }),
    { id: 'shelves', label: 'Shelves above the lowest one', group: 'Layout', type: 'number', min: 0, max: 3, step: 1, defaultValue: 1 },
    { id: 'fridge', label: 'Room for a fridge', group: 'Layout', type: 'tick', defaultValue: false, hint: 'a table-top fridge 500 wide and 850 high' },
    { id: 'footRail', label: 'Foot rail', group: 'Layout', type: 'tick', defaultValue: true },
    sizeChoice('front', 'Front boards', '20x120', ['20x120', '22x145', '21x118']),
    sizeChoice('tops', 'Boards of the tops', '45x145', ['45x145', '45x120', '21x118']),
    finishParameter('furnitureOil'),
  ],
  groups: () => ['structural', 'planed', 'panel'],
  fixMat: () => 'galvanised',
  build(p0, b) {
    const p = { ...p0 }, corner = p.layout === 'corner', t = parseSize(p.tops).t;
    if (p.fridge && p.depth < 600) { p.depth = 600; b.adjusted(`Depth ${p0.depth} → 600 mm: a fridge is 560 mm deep and needs air behind it.`); }
    const least = FRIDGE.h + FRIDGE.above + t;
    if (p.fridge && p.workHeight < least) { p.workHeight = Math.ceil(least / 10) * 10; b.adjusted(`Work top ${p0.workHeight} → ${p.workHeight} mm: otherwise the fridge does not fit under it.`); }
    const first = p.fridge ? FRIDGE.w + 2 * FRIDGE.side + PW : 0, need = PW + first + MIN_BAY + PW + (corner ? p.depth : 0);
    if (p.length < need) { p.length = Math.ceil(need / 10) * 10; b.adjusted(`Length ${p0.length} → ${p.length} mm: otherwise there is no room for a bay with shelves.`); }
    if (corner && p.side < p.depth + PW + MIN_BAY) { p.side = Math.ceil((p.depth + PW + MIN_BAY) / 10) * 10; b.adjusted(`Side part ${p0.side} → ${p.side} mm: otherwise there is no room for a bay with shelves.`); }
    const m = corner && p.hand === 'left' ? -1 : 1, L = p.length, D = p.depth;
    const A = axes(b, { o: [(-m * L) / 2, 0, 0], u: [m, 0, 0] });
    const c = { b, p, t, D, L, corner, tf: parseSize(p.front).t, Hu: p.height - t, Hw: p.workHeight, zb: p.workHeight - t, spans: { shelf: 0, top: 0 } };
    const main = { A, from: 0, to: corner ? L - D : L, firstBay: p.fridge ? first - PW : 0, whole: L, name: 'front' };
    frontPart(c, main);
    if (corner) cornerPart(c, A);
    finish(c, main);
    for (const d of b.parts) { if (d.name in FINISH) d.applyFinishFactor = FINISH[d.name]; else d.finishing = false; }
  },
};

/** Places of the frames of a part between `from` and `to`: left faces of the posts. */
function framesOf({ from, to, firstBay }, first = true) {
  const out = first ? [from] : [], s = (first ? from + PW : from) + firstBay;
  if (firstBay) out.push(s);
  const a = firstBay ? s + PW : s, n = Math.max(1, Math.ceil((to - a) / (MAX_BAY + PW))), w = (to - a) / n - PW;
  for (let i = 1; i <= n; i++) out.push(a + i * (w + PW) - PW);
  return out;
}

/** The whole front part: frames, rails, boards, shelves and tops. */
function frontPart(c, r) {
  const { b, p, D, L, corner, tf, Hw } = c, { A } = r, us = framesOf(r);
  for (const u of us) frame(c, A, u);
  if (corner) cornerFrame(c, A);
  const posts = corner ? [...us, L - PW] : us;
  frontFrame(c, A, { a: 0, e: L, posts });
  boards(c, A, { a: 0, e: L, lathStart: true });
  endPanel(c, A, 0, 1);
  if (!corner) endPanel(c, A, L, -1);
  us.slice(1).forEach((u, i) => bay(c, A, us[i] + PW, u, i === 0 && p.fridge));
  const work = corner ? 0 : 20;
  corbels(c, A, posts);
  top(c, A, 'Bar top board', [-tf - 30, -p.overhang, p.height], [corner ? L + p.overhang : L + tf + 30, BACK, p.height], c.t, null);
  barTopScrews(c, A, posts);
  frontRails(c, A, posts);
  top(c, A, 'Work top board', [-tf, P, Hw], [corner ? L - P : L + tf, D + work, Hw], c.t, { u: [...us, ...(corner ? [L - PW] : [])], v: [P + 60, D - 70] });
  footRail(c, A, posts, [0, L]);
}

/** Side part of the L: starts at the back of the front part; its first frame is made of posts of the front part. */
function cornerPart(c, A0) {
  const { b, p, D, L, tf, Hw } = c, A = A0.sub({ o: [L, D, 0], u: [0, 1, 0], v: [-1, 0, 0] }), len = p.side - D, us = framesOf({ from: 0, to: len, firstBay: 0 }, false);
  for (const u of us) frame(c, A, u);
  frontFrame(c, A, { a: P - D, e: len, posts: [-PW, ...us] });
  A0.screw([L - P / 2, 0, c.Hu - P / 2], [0, 1, 0], { pair: true, through: P, receive: 200, insertion: 55, type: 'structuralScrew5', label: 'plate–plate at the corner' });
  boards(c, A, { a: -D, e: len, lathStart: false });
  endPanel(c, A, len, -1);
  [0, ...us.map((u) => u + PW)].slice(0, -1).forEach((u, i) => bay(c, A, u, us[i], false, i === 0));
  // the work top starts on a lath across the corner
  const S = back(A);
  b.begin('Corner lath', 'carries the edge of the work top across the corner');
  postLath(S, { name: 'Work top lath', size: '22x95', u: 0, s: 1, z: c.zb, v: [-D - PW + 8, 0], at: [-D - PW / 2, -P / 2], receive: P, label: 'work top lath–post' });
  b.end();
  corbels(c, A, [-PW, ...us]);
  top(c, A, 'Bar top board', [BACK - D, -p.overhang, p.height], [len + tf + 30, BACK, p.height], c.t, null);
  const vs = [-p.overhang + 60, -p.overhang / 2 + 20, 30, BACK - 40], zj = p.height - c.t / 2;
  dowelJoint(b, { at: vs.map((v) => A.p(BACK - D, v, zj)), dir: A.d(-1, 0, 0), d: 10, L: 60, seam: [A.p(BACK - D, -p.overhang + 10, zj), A.p(BACK - D, BACK - 10, zj)], label: 'bar top at the corner' });
  barTopScrews(c, A, [-PW, ...us]);
  frontRails(c, A, [-PW, ...us], PW - D);
  top(c, A, 'Work top board', [0, P, Hw], [len + tf, D, Hw], c.t, { u: us, v: [P + 60, D - 70] });
  footRail(c, A, [-PW, ...us], [-D - tf - FOOT.deep + PW, len]);
}

/** Axes seen from behind the bar: laths and shelves have their front there. */
const back = (A) => A.sub({ u: [-1, 0, 0], v: [0, -1, 0] });

/** Frame: tall post at the front, short post behind, bearer under the work top. */
function frame(c, A, u) {
  const { b, D, Hu, zb } = c;
  b.begin('Frame', 'tall front post, rear post and bearer under the work top; screw it together flat on the floor');
  A.block('Front post', '45x70', [u, 0, 0], [u + PW, P, Hu - P]);
  A.block('Rear post', '45x70', [u, D - P, 0], [u + PW, D, zb - P]);
  A.block('Bearer', '45x70', [u, P, zb - P], [u + PW, D, zb]);
  for (const k of [-20, 20]) {
    A.screw([u + PW / 2 + k, D - P / 2, zb], [0, 0, -1], { through: P, receive: 200, insertion: 60, type: 'structuralScrew5', label: 'bearer–rear post (from above)' });
    A.screw([u + PW / 2 + k, 0, zb - P / 2], [0, 1, 0], { through: P, receive: 200, insertion: 55, type: 'structuralScrew5', label: 'front post–bearer (behind the boards)' });
  }
  b.end();
}

/** Frame in the corner of an L: two tall posts, the second one turned to the side part. */
function cornerFrame(c, A) {
  const { b, D, L, Hu, zb } = c;
  b.begin('Corner frame', 'two tall posts with a bearer between them');
  A.block('Front post', '45x70', [L - PW, 0, 0], [L, P, Hu - P]);
  A.block('Front post', '45x70', [L - P, D - PW, 0], [L, D, Hu - P]);
  A.block('Bearer', '45x70', [L - PW, P, zb - P], [L, D - PW, zb]);
  for (const k of [-10, 10]) {
    A.screw([L - P / 2 + k, 0, zb - P / 2], [0, 1, 0], { through: P, receive: 200, insertion: 55, type: 'structuralScrew5', label: 'front post–bearer (behind the boards)' });
    A.screw([L - P / 2 + k, D, zb - P / 2], [0, -1, 0], { through: PW, receive: 200, insertion: 50, type: 'structuralScrew5', label: 'post–bearer' });
  }
  b.end();
}

/** Plate over the tall posts. */
function frontFrame(c, A, { a, e, posts }) {
  const { Hu } = c;
  A.block('Top plate', '45x45', [a, 0, Hu - P], [e, P, Hu]);
  for (const u of posts) for (const k of [-20, 20]) A.screw([u + PW / 2 + k, P / 2, Hu], [0, 0, -1], { through: P, receive: 200, insertion: 60, type: 'structuralScrew5', label: 'top plate–post (from above, under the bar top)' });
}

/** Rails between the tall posts, which close the gap behind the work top. They come after the bar top: that is screwed from below. */
function frontRails(c, A, posts, from = undefined) {
  const { b, zb, tf } = c, front = b.parts.filter((d) => d.name === 'Front board');
  const faces = [...(from === undefined ? [] : [from]), ...posts.slice(0, -1).map((u) => u + PW)], ends = from === undefined ? posts.slice(1) : posts;
  faces.forEach((u, i) => {
    A.block('Front rail', '45x45', [u, 0, zb], [ends[i], P, zb + P], { remark: 'closes the gap behind the work top; screwed to the front boards' });
    const n = Math.max(2, Math.ceil((ends[i] - u) / 400) + 1);
    for (let k = 0; k < n; k++) {
      const x = u + 30 + (k * (ends[i] - u - 60)) / (n - 1);
      // high and low in turn, clear of the joint between two boards
      const z = [11, 34, 16, 29, 22].slice(k % 2).map((q) => zb + q).find((q) => [-7, 7].every((h) => front.some((d) => inside(d, A.p(x, -tf / 2, q + h), 0) && inside(d, A.p(x, -tf / 2, q), 0)))) ?? zb + P / 2;
      A.screw([x, P, z], [0, -1, 0], { through: P, receive: tf, insertion: tf - 6, type: 'woodScrew', label: 'front rail–front board (from behind)' });
    }
  });
}

/** Front boards, screwed on from inside, with a lath over the end grain at the outer corners. */
function boards(c, A, { a, e, lathStart }) {
  const { b, p, tf, Hu } = c, list = lathStart ? [[-tf, a], [e - P + tf, e - P]] : [[e - P + tf, e - P]];
  for (const [u, at] of list) {
    A.block('Corner lath', p.front, [u, -tf, LOW], [u + P, 0, Hu], { rip: P, visible: 'front', remark: 'covers the end grain of the boards; round over the corner' });
    const n = 5, x = at === a ? a + 12 : e - 12;
    for (let i = 0; i < n; i++) A.screw([x, P, 45 + (i * (Hu - 190)) / (n - 1)], [0, -1, 0], { through: P, receive: tf, insertion: tf - 6, type: 'woodScrew', label: 'post–corner lath (from inside)' });
  }
  b.begin('Front', 'boards along the front, screwed on from inside');
  panel(A, { name: 'Front board', size: p.front, s: [lathStart ? P - tf : a, e - P + tf], r: [LOW, Hu], surface: 0, side: -1, gap: 0, label: 'frame–front board', filter: /Front post|Top plate/, visible: 'front', pairFrom: 15, narrow: 0 });
  b.end();
}

/** Boards on an end of the bar up to the work top, and a cheek above it. inward = 1 at the left end, −1 at the right end. */
function endPanel(c, A, u, inward) {
  const { b, p, D, tf, zb, Hw, Hu } = c, B = A.sub({ o: [u, 0, 0], u: [0, 1, 0], v: [inward, 0, 0] });
  b.begin('End panel', 'boards on the end, screwed on from inside');
  panel(B, { name: 'End board', size: p.front, s: [0, D], r: [LOW, zb], surface: 0, side: -1, gap: 0, label: 'frame–end board', filter: /post|Bearer/, visible: 'front', pairFrom: 15, narrow: 0 });
  b.end();
  for (const q of distribution(Hw, Hu, parseSize(p.front).w, 0, 'equal')) {
    B.block('Cheek', p.front, [0, -tf, q.a0], [BACK, 0, q.a1], { ...(q.rip ? { rip: q.rip, ripCuts: 1 } : {}), visible: 'front', remark: 'closes the end between work top and bar top' });
    const z1 = Math.min(q.a1, Hu - P) - 10, z0 = q.a0 + 12;
    for (const [v, z] of z1 - z0 > 20 ? [[14, z0 + 3], [31, z1 - 3]] : [[12, (z0 + z1) / 2], [33, (z0 + z1) / 2]]) B.screw([v, PW, z], [0, -1, 0], { through: PW, receive: tf, insertion: tf - 6, type: 'structuralScrew5', label: 'front post–cheek (from inside)' });
  }
}

/** Shelves between two frames, or room for the fridge. cornerStart: the left frame is the corner, its rear post stands outside the bay. */
function bay(c, A, u0, u1, fridge, cornerStart = false) {
  const { b, p, D, zb } = c;
  c.spans.top = Math.max(c.spans.top, u1 - u0 + PW);
  if (fridge) {
    const q = [A.p(u0 + FRIDGE.side, FRIDGE.rear, 5), A.p(u1 - FRIDGE.side, FRIDGE.rear + FRIDGE.d, FRIDGE.h)];
    boxShape(b, 'Fridge (bought)', q[0].map((x, i) => Math.min(x, q[1][i])), q[0].map((x, i) => Math.max(x, q[1][i])), '#dfe3e6');
    return;
  }
  const S = back(A), n = p.shelves, st = parseSize(SHELF).t;
  for (let i = 0; i <= n; i++) {
    const z = BOTTOM + (i * (zb - BOTTOM)) / (n + 1);
    b.begin('Shelf with its laths', 'screw the laths to the posts first, then the boards from below');
    for (const [u, s, out] of /** @type {[number, number, boolean][]} */ ([[-u1, -1, false], [-u0, 1, cornerStart]])) postLath(S, { rip: LATH_HIGH, u, s, z: z - st, v: [out ? -D - PW + 8 : -D + 8, 0], at: [out ? -D - PW / 2 : -D + P / 2 + 3, -P / 2], receive: P, remark: 'end 8 mm back and bevelled' });
    b.glue(1);
    lathBoards(S, { size: SHELF, u: [-u1, -u0], rows: distribution(-D, 0, parseSize(SHELF).w, 2, 'equal'), z, clear: [-D + P + 10, -P - 10] });
    b.end();
  }
  c.spans.shelf = Math.max(c.spans.shelf, u1 - u0);
}

/** Glued top of boards along u; lo/hi with z = upper side. On bearers (u: left faces, v: screws) or, for the bar top, on the plate. */
function top(c, A, name, lo, hi, t, on) {
  const { b, p } = c, { w } = parseSize(p.tops), rows = distribution(lo[1], hi[1], w - 6, 0, 'equal');
  b.begin(name.replace(' board', ''), 'rip the edges straight, glue the boards to one panel, sand it flat and round over the edges');
  for (const q of rows) A.block(name, p.tops, [lo[0], q.a0, hi[2] - t], [hi[0], q.a1, hi[2]], { rip: q.a1 - q.a0, ripCuts: 2, glued: true, visible: 'upper' });
  b.glue(Math.ceil(((rows.length - 1) * t * (hi[0] - lo[0]) * 2e-4) / 5));
  b.end();
  if (on) for (const u of on.u) for (const v of on.v) for (const k of [-22, 22]) A.screw([Math.max(lo[0] + 20, Math.min(hi[0] - 20, u + PW / 2 + k)), Math.min(v, c.D - 85), c.zb - P], [0, 0, 1], { through: P, receive: t, insertion: Math.min(30, t - 7), type: t > 30 ? 'structuralScrew5' : 'woodScrew', label: 'bearer–work top (from below, slotted hole)' });
}

/** Corbels under the bar top at every tall post. */
function corbels(c, A, posts) {
  const { b, p, tf, Hu } = c, la = p.overhang - 30, r = Math.min(170, la - tf - 75);
  for (const u of posts) {
    const m = u + PW / 2, h45 = 45 * Math.SQRT2, k = r - h45 + 12;
    b.begin('Corbel', 'arm with a brace at 45°; screw it on from inside, before the bar top is on');
    A.block('Arm', '45x70', [m - 22.5, -la, Hu - 70], [m + 22.5, -tf, Hu], { chamfer: { direction: A.d(0, -1, -1), size: 30 }, visible: 'front' });
    knee(b, { name: 'Corbel brace', size: '45x45', corner: A.p(m - 22.5, -tf, Hu - 70), post: [0, 0, -1], beam: A.d(0, -1, 0), r, n: A.d(1, 0, 0) });
    for (const [q, dz] of [[0, 20], [-12, 57], [12, 57]]) A.screw([m + q, P, Hu - dz], [0, -1, 0], { through: P + tf, receive: 200, insertion: 60, type: 'structuralScrew6', label: 'post and front–arm (from inside)' });
    for (const q of [-11, 11]) {
      A.screw([m + q, -tf - k, Hu], [0, 0, -1], { through: 70, receive: 50, insertion: 40, type: 'structuralScrew5', label: 'arm–brace (from above, under the bar top)' });
      A.screw([m + q, P, Hu - 70 - k], [0, -1, 0], { through: P + tf, receive: 50, insertion: 40, type: 'structuralScrew5', label: 'post and front–brace (from inside)' });
    }
    b.glue(1);
    b.end();
  }
}

/** Screws from below into the bar top: through the arms and through the plate. */
function barTopScrews(c, A, posts) {
  const { p, t, Hu } = c, la = p.overhang - 30, ins = Math.min(30, t - 7), kind = t > 30 ? 'structuralScrew5' : 'woodScrew';
  for (const u of posts) for (const q of [-11, 11]) A.screw([u + PW / 2 + q, -la + 42, Hu - 70], [0, 0, 1], { through: 70, receive: t, insertion: ins, type: 'structuralScrew5', label: 'arm–bar top (from below, slotted hole)' });
  for (let i = 1; i < posts.length; i++) {
    const u0 = posts[i - 1] + PW, w = posts[i] - u0, n = Math.max(2, Math.ceil(w / 300));
    for (let j = 0; j < n; j++) A.screw([u0 + (w * (j + 0.5)) / n, P / 2, Hu - P], [0, 0, 1], { through: P, receive: t, insertion: ins, type: kind, label: 'top plate–bar top (from below)' });
  }
}

/** Foot rail on blocks in front of the boards. */
function footRail(c, A, posts, [a, e]) {
  const { b, p, tf } = c;
  if (!p.footRail) return;
  const v0 = -tf - FOOT.deep, corner = c.corner && a === 0;
  for (const u of posts) {
    const m = u + PW / 2;
    A.block('Foot rail block', '45x120', [m - 22.5, v0, 0], [m + 22.5, -tf, FOOT.h], { visible: 'front' });
    for (const z of [45, 125]) A.screw([m, P, z], [0, -1, 0], { through: P + tf, receive: 120, insertion: 55, type: 'structuralScrew6', label: 'post and front–foot rail block (from inside)' });
    dowelJoint(b, { at: [v0 + 18, v0 + 52].map((v) => A.p(m, v, FOOT.h)), dir: [0, 0, 1], d: 10, L: 50, into: 25, seam: [A.p(m, v0 + 4, FOOT.h), A.p(m, v0 + 66, FOOT.h)], label: 'foot rail on its block' });
  }
  A.block('Foot rail', '45x70', [a, v0, FOOT.h], [corner ? e + tf + FOOT.deep : e, v0 + 70, FOOT.h + 45], { visible: 'upper', remark: 'round over the edges (r 10)' });
  if (c.corner && a !== 0) dowelJoint(b, { at: [v0 + 18, v0 + 52].map((v) => A.p(a, v, FOOT.h + 22.5)), dir: A.d(-1, 0, 0), d: 10, L: 60, seam: [A.p(a, v0 + 4, FOOT.h + 22.5), A.p(a, v0 + 66, FOOT.h + 22.5)], label: 'foot rail at the corner' });
}

/** Strength, tipping, sizes, information and steps. */
function finish(c, r) {
  const { b, p, t, D, L, corner, tf, Hu, Hw, spans } = c, { A } = r, { w } = parseSize(p.tops), out = Math.max(p.overhang, p.footRail ? tf + FOOT.deep : 0);
  b.bending({ name: 'Shelf full of bottles (50 kg/m)', L: spans.shelf, t: 22, w: 120, P: (0.625 * BOTTLES * spans.shelf * 120) / D, duration: 'long' });
  b.bending({ name: 'Bar top between the corbels (person sitting on it)', L: spans.top, t, w: 2 * (w - 6), P: 1000 });
  b.bending({ name: 'Work top (person standing on it)', L: spans.top, t, w: Math.min(300, 2 * (w - 6)), P: 1000 });
  if (!corner) b.tilt({ name: 'someone leaning on the edge of the bar top with 40 kg', P: 400, armLoad: p.overhang - (p.footRail ? tf + FOOT.deep : 0), armWeight: D / 2 + (p.footRail ? tf + FOOT.deep : 0), extraKg: 20, advice: 'Choose the foot rail, a smaller overhang, or screw the bar to the floor.' });
  if (!corner) b.message('info', 'Do not let children climb on the overhang. On a smooth floor, or with a busy party, screw the rear posts to the floor or the end of the bar to a wall.');
  if (p.fridge) b.message('info', 'Fridge: leave 50 mm of air beside it and 40 mm behind it, and keep the bay open at the floor and at the front; the maker\'s manual may ask for more. Lead the cable away behind the lowest shelf.');
  if (Hu - Hw < 130) b.message('info', template('Only {h} mm between the work top and the underside of the bar top: bottles stand in front of it, not under it.', { h: Math.round(Hu - Hw) }));

  const x = (u, v, z) => A.p(u, v, z), total = (corner ? p.side : D + 20) + p.overhang;
  b.size('front', x(-tf - 30, 0, p.height), x(corner ? L + p.overhang : L + tf + 30, 0, p.height), 'h', 'upper', 0);
  b.size('front', x(-tf, 0, 0), x(-tf, 0, p.height), 'v', 'left', 0);
  b.size('side', [0, 0, 0], [0, 0, Hw], 'v', 'right', 0);
  b.size('side', [0, -p.overhang, p.height], [0, 0, p.height], 'h', 'upper', 0);
  b.size('side', [0, -out, 0], [0, D, 0], 'h', 'lower', 0);
  b.infoLine('Outside dimension (W × D × H)', `${Math.round(corner ? L + p.overhang + tf + 30 : L + 2 * tf + 60)} × ${Math.round(total)} × ${p.height} mm`);
  b.infoLine('Places', `${Math.max(1, Math.floor(L / 600)) + (corner ? Math.max(1, Math.floor((p.side - 300) / 600)) : 0)} bar stools at 600 mm each`);
  b.infoLine('Heights', `bar top ${p.height} mm, work top ${Hw} mm, ${Math.round(Hu - Hw)} mm between them`);

  b.step('Rip the edges of the top boards straight and glue the work top and the bar top first, each to one panel: they dry while you build the rest. Sand them flat and round over the edges.');
  b.step('Screw the frames together flat on the floor: front post, rear post and bearer. Draw the heights of the shelf laths on all posts at once and screw the laths on (+ glue).');
  b.step('Stand the frames up with the lowest shelves between them, screw the plate on the tall posts and check that everything is level and square.');
  b.step('Fit the corner laths, then the front boards and the end boards from below, screwed on from inside.');
  b.step('Corbels: screw the brace to the arm from above, hold the corbel against the front at each post and screw it on from inside.');
  b.step('Lay the bar top on the plate and the corbels and screw it on from below, with slotted holes in the arms so that the wood can move. Do this before the rails and the work top: they take the room for the screwdriver.');
  b.step('Fit the rails between the tall posts, flush with the underside of the work top, and screw them to the front boards from behind. Lay the work top on the bearers and screw it on from below, through slotted holes.');
  if (p.footRail) b.step('Foot rail: screw the blocks on from inside, mark the dowel holes with centre points and glue the rail on the blocks.');
  if (corner) b.step('At the corner the two bar tops meet in a glued joint with dowels: make that joint on the bar, with the tops lying on the plates.');
}
