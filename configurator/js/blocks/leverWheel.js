// Lever wheels: a pair of loose levers with a pneumatic wheel each. A pin goes through lever and board; pull the handle up past the
// middle and the wheel comes under the load, `past` degrees beyond dead centre, where a stop holds it and the weight keeps it there.
//
// Side view: t along the way of travel (the rope pulls towards dir), z up. On the lever: s from the pin towards the handle, q across it
// (towards dir). Two kinds of stop: `top`, a block on the lever that comes down on the end of an upright board, and `pegZ`, a second pin in a
// board that lies level; that pin goes in first.
import { boundsOf, deg, norm, rad } from '../core/geo.js';
import { everyShapes } from '../core/model.js';
import { ONE } from './moving.js';
import { roundShape } from './roundShape.js';

const T = 45, WHEEL = 130, STOP = 60, TAIL = 62, FRONT = 52, REAR = 93, GRIP = 45, STEEL = '#8a8f94';   // lever 45 × 145; the pin sits 52 mm from its front edge
/** What one lever with its wheel weighs (kg). */
const EACH = 6;

/** The two settings of a design with lever wheels. */
export const leverParameters = (/** @type {string} */ standing, defaultValue = 'none') => [
  { id: 'wheels', label: 'Wheels for moving', group: 'Options', type: 'choice', defaultValue, options: [{ value: 'none', label: 'None' }, { value: 'lever', label: 'Two loose lever wheels' }], hint: 'you put them on, pull the handles up and the wheels lift it; take them off again after moving' },
  { id: 'position', label: 'Show as', group: 'Options', type: 'choice', defaultValue: 'standing', options: [{ value: 'standing', label: standing }, { value: 'moving', label: 'On its wheels' }] },
];

/**
 * Sizes of a pair. along: 0 = x, 1 = y; dir: side of the rope; faces: [[place, outward]] of the two boards; pivot: [t, z] of the pin;
 * past: degrees beyond dead centre (further = axle further from the rope, steadier); through: timber behind the lever that the pin passes.
 * @param {{along: 0 | 1, dir: 1 | -1, faces: number[][], pivot: [number, number], lift?: number, handle?: number, past?: number, through?: number, top?: number, pegZ?: number, width?: number, rope?: boolean}} o
 */
export function leverGeometry(o) {
  const lift = o.lift ?? 85, handle = o.handle ?? 900, past = rad(o.past ?? 10), through = o.through ?? T, arm = (o.pivot[1] + lift - WHEEL) / Math.cos(past);
  return { ...o, lift, handle, past, through, arm, start: deg(Math.acos((o.pivot[1] - WHEEL) / arm)), axle: o.pivot[0] - o.dir * arm * Math.sin(past) };
}

/** Peg of a level board: the front edge of the lever rests against it at the end of the swing. */
function pegPlace(g) {
  const a = g.past, z = g.pegZ - g.pivot[1], q = -FRONT - 10;
  return [g.pivot[0] + g.dir * ((q + z * Math.sin(a)) / Math.cos(a)), g.pegZ];
}

/**
 * Draws the levers and drills the boards. moving: on the wheels, with everything but `ground` lifted; else the levers lie apart at
 * `store` ([x, y] of the first one). Call it last, after the sizes.
 */
export function leverWheels(b, g, { moving = false, store = [0, 0], ground = /** @type {any[]} */ ([]) }) {
  const at = (/** @type {number} */ t, /** @type {number} */ c, /** @type {number} */ z) => (g.along ? [c, t, z] : [t, c, z]), peg = g.pegZ ? pegPlace(g) : null;
  for (const [c, out] of g.faces) for (const [t, z] of [g.pivot, ...(peg ? [peg] : [])]) b.hole({ pos: at(t, c, z), dir: at(0, -out, 0), d: 20, L: g.through, label: 'hole Ø20 for the pin of the lever wheel' });
  const n = g.faces.length * (peg ? 2 : 1);
  b.article(g.through > T ? 'leverPin20' : 'leverPin19', n, 'pins of the lever wheels');
  b.article('holePlug20', 2 * n, 'close the pin holes on both sides while the wheels are off');
  b.article('axleBolt20', g.faces.length, 'axle of a lever wheel: head let in on the inside, clamped to the lever with a nut; the wheel turns between that nut and the locknut');
  if (g.rope !== false) b.article('pullRope', 1, 'loop to lift and pull with');
  if (moving) raise(b, g.lift, new Set(ground));
  g.faces.forEach(([c, out], i) => {
    if (moving) return lever(b, g, { along: g.along, dir: g.dir, face: c, out, pivot: [g.pivot[0], g.pivot[1] + g.lift], turn: g.past, peg: peg && [peg[0], peg[1] + g.lift] });
    // lying on wheel and handle, the two back to back; the hand of the lever stays the same
    const sink = Math.asin((WHEEL - REAR) / (g.arm + g.handle)), hand = (g.along ? 1 : -1) * g.dir * out;
    lever(b, g, { along: 0, dir: 1, face: store[1] + i * 110, out: -hand, pivot: [store[0] + g.arm * Math.cos(sink), WHEEL - g.arm * Math.sin(sink)], turn: Math.PI / 2 + sink, peg: null });
  });
}

/** One lever with stop block, wheel and axle. */
function lever(b, g, { along, dir, face, out, pivot, turn, peg }) {
  const S = Math.sin(turn), C = Math.cos(turn);
  const P = (/** @type {number} */ q, /** @type {number} */ s, c = 0) => { const t = pivot[0] + dir * (s * S + q * C), z = pivot[1] + s * C - q * S; return along ? [face + out * c, t, z] : [t, face + out * c, z]; };
  const side = (/** @type {number} */ k) => (along ? [k * out, 0, 0] : [0, k * out, 0]), as = (/** @type {number} */ q, /** @type {number} */ s) => { const u = P(q, s), o = P(0, 0); return norm([u[0] - o[0], u[1] - o[1], u[2] - o[2]]); };
  const low = -g.arm - TAIL;
  b.newUnit();
  b.begin('Lever wheel', 'lever with a wheel, one left and one right; loose');
  b.part({ name: 'Wheel lever', section: '45x145', groups: ['pressureTreated'], poly: [[-FRONT, low + 35], [-FRONT + 35, low], [REAR - 35, low], [REAR, low + 35], [REAR, g.handle], [REAR - GRIP, g.handle], [-FRONT, 110]].map(([q, s]) => P(q, s)), n: side(1), as: as(0, 1), remark: 'tapers to a handle of 45 mm; round over all edges 10 mm' });
  if (g.top !== undefined) {
    // comes down on the end of the upright board when the lever has swung far enough; grain upright, like the board
    const S0 = Math.sin(g.past), C0 = Math.cos(g.past), L = (/** @type {number} */ t, /** @type {number} */ z) => P(t * C0 - z * S0, t * S0 + z * C0), z0 = g.top - g.pivot[1];
    b.part({ name: 'Stop block', section: '45x45', groups: ['pressureTreated'], poly: [L(STOP, z0), L(STOP + T, z0), L(STOP + T, z0 + 100), L(STOP, z0 + 100)], n: side(-1), as: as(-S0, C0), remark: 'on the inside of the lever; its end rests on the foot board in the end position' });
    for (const [t, z] of [[14, 24], [31, 42], [14, 60], [31, 78]]) b.screw({ pos: L(STOP + t, z0 + z).map((v, k) => v + side(-T)[k]), dir: side(1), through: T, receive: T, insertion: 35, type: 'structuralScrew6', label: 'stop block–lever' });
  }
  const axis = /** @type {0 | 1} */ (along ? 0 : 1);
  const round = (name, q, s, c0, c1, r, colour, extra = {}) => { const p = P(q, s, out > 0 ? c0 : c1); roundShape(b, name, p, axis, r, c1 - c0, colour, extra); };
  for (const [s, d, label] of /** @type {[number, number, string][]} */ ([[0, 20, 'hole Ø20 for the pin'], [-g.arm, 21, 'hole Ø21 for the axle bolt; on the inside a recess Ø50, 15 mm deep']])) b.hole({ pos: P(0, s, T), dir: side(-1), d, L: T, label });
  b.hardware({ id: 'trolleyWheel260', pos: P(0, -g.arm, T + 22), n: side(1), as: as(0, 1), size: [60, 60, 6], colour: '#c3c7ca', shape: false, label: 'wheel hub', explanation: 'on the axle bolt beside the lever, with a washer on both sides' });
  round('Pneumatic wheel', 0, -g.arm, T + 22, T + 107, WHEEL, '#33383c', { kg: 2.2 });
  round('Rim', 0, -g.arm, T + 20, T + 109, 62, '#c3c7ca');
  round('Axle bolt', 0, -g.arm, 2, T + 130, 10, STEEL);
  const pin = (/** @type {number[]} */ [t, z]) => { const c = face + (out > 0 ? -g.through - 24 : -T - 14); roundShape(b, 'Pin', along ? [c, t, z] : [t, c, z], axis, 9.5, T + g.through + 38, STEEL); };
  if (turn < 1) pin(pivot);
  if (peg) pin(peg);
  b.end();
}

/** Design value (N) of one dowel in single shear between two pieces of timber (EN 1995-1-1, 8.2.2, load across the grain, no rope effect). */
function shear({ d, t1, t2, fh, My }) {
  const k = t2 / t1, c = 2 / 3, a = (4 * My) / (fh * d * t1 * t1), e = (4 * My) / (fh * d * t2 * t2);   // same timber: beta = 1
  const Rk = Math.min(fh * t1 * d, fh * t2 * d, (fh * t1 * d * (Math.sqrt(1 + 2 * (1 + k + k * k) + k * k) - (1 + k))) / 2, 1.05 * ((fh * t1 * d) / 3) * (Math.sqrt(4 + 3 * a) - 1), 1.05 * ((fh * t2 * d) / 3) * (Math.sqrt(4 + 3 * e) - 1), 1.15 * Math.sqrt(2 * My * fh * d));
  return Rk * c;                                                                                       // kmod 0.9 (short), gamma 1.3, rounded down
}

/** Pin, timber round it, stop and lever for a bump: twice the load on the wheel and half of it along the ground. each: kg on a wheel. */
function check(b, g, each) {
  const W = each * 9.81, off = g.arm * Math.sin(g.past), M = 2 * W * off + 0.5 * W * g.arm * Math.cos(g.past), rho = 320;
  const peg = g.pegZ ? pegPlace(g) : null, h = peg ? (g.pivot[1] - g.pegZ) / Math.cos(g.past) - FRONT * Math.tan(g.past) : STOP + 12, stop = M / h;
  const pinLoad = peg ? Math.hypot(2 * W, stop + 0.5 * W) : Math.hypot(2 * W + stop, 0.5 * W);
  const pin = shear({ d: 19, t1: T, t2: g.through, fh: (0.082 * 0.81 * rho) / 1.64, My: 0.3 * 360 * 19 ** 2.6 });
  const screws = 4 * shear({ d: 4.3, t1: T, t2: 35, fh: 0.082 * rho * 4.3 ** -0.3, My: 9500 }), hold = peg ? pin : screws;
  const press = stop / (T * 28), part = Math.max(pinLoad / pin, stop / hold, peg ? 0 : press / 9);
  b.bending({ name: 'Wheel lever (bump under one wheel)', L: g.arm, t: 125, w: T, P: M / g.arm, kind: 'cantilever', duration: 'short' });
  b.infoLine('Pins and stops of the lever wheels', `${Math.round(pinLoad / 10) * 10} N on a pin and ${Math.round(stop / 10) * 10} N on a stop when a wheel hits a bump: ${Math.ceil(part * 100)} % of what they hold`);
  if (part > 1) b.message('error', 'The pins or stops of the lever wheels are overloaded: this design is too heavy for two wheels.');
  return part;
}

/** Step: making the levers. */
export function leverStep(b, g) {
  b.step(g.pegZ ? 'Saw the two levers, drill them and let the head of the axle bolt in on the inside: one lever for the left and one for the right. Tighten the axle bolt with its nut, slide the wheel on and fit the locknut so that the wheel still turns.'
    : 'Saw the two levers, drill them, let the head of the axle bolt in on the inside and screw the stop block on: one lever for the left and one for the right. Tighten the axle bolt with its nut, slide the wheel on and fit the locknut so that the wheel still turns.');
}

/** Lifts all that was built so far, except `keep` (what stays in the ground). */
function raise(b, lift, keep) {
  const points = new Set();
  const add = (/** @type {any[]} */ ...list) => { for (const q of list) if (q) points.add(q); };
  for (const d of everyShapes(b)) if (!keep.has(d)) { const z = boundsOf(d)[2]; z[0] += lift; z[1] += lift; add(d.origin, d.middle, ...d.lower, ...d.upper); for (const f of d.surfaces) add(f.c, ...f.pts); }
  for (const h of b.hardwareItems ?? []) if (!keep.has(h.part)) add(h.pos);
  for (const f of [...b.fastening, ...b.holes]) add(f.pos, f.to);
  for (const m of [...b.sizes, ...b.texts]) add(m.p1, m.p2, m.pos, m.p);
  for (const q of points) q[2] += lift;
}

/**
 * Info line and messages; m: balance of the design without the levers, grip: where the rope sits along the way of travel.
 * Returns { hand, lift, each } in kg.
 */
export function leverInfo(b, g, m, grip) {
  const lift = (m.kg * Math.abs(m.at[g.along] - g.axle)) / Math.abs(grip - g.axle), each = (m.kg - lift) / 2, hand = (1.2 * each * g.arm * Math.sin(rad(g.start))) / g.handle, r = (/** @type {number} */ v) => Math.ceil(v);
  const two = lift > ONE || m.kg > 100;
  b.infoLine('Moving with the lever wheels', `${Math.round(m.kg)} kg: ± ${r(hand)} kg on each handle, ± ${r(each)} kg on each wheel (max. 130), ± ${r(lift)} kg to lift at the end: ${two ? 'two people' : 'one person'}; it comes up ${Math.round(g.lift)} mm`);
  check(b, g, each);
  b.infoLine('Gate for moving', `at least ${Math.ceil(Math.max(g.width ?? 0, Math.abs(g.faces[0][0] - g.faces[1][0]) + 2 * (T + 140)) / 50) * 50} mm wide; two levers of ± ${EACH} kg each`);
  return { hand, lift, each };
}
