// Drum and concave of welded steel, for somebody who can weld. The bars of the drum go through slots in the discs: the rim outside
// every slot still holds a bar when its weld breaks. The concave is a loose rack, bolted through upright slots in the end walls:
// it sets the clearance, comes out as a whole, and sinks away from the drum when a bolt works loose.
import { bar, flatBar } from '../../../blocks/steelFrame.js';
import { DRUM, GRAVITY, OUT, PLY, RC, ROD, TOP_SPEED } from './sizes.js';

const T = 8, W = 50, PLATE = 8, RA = DRUM.tip - 62, RI = RA - T, RO = RA + 11, T22 = Math.tan(Math.PI / 8);   // bar; its outer and inner face; half the disc across the flats
const END = 44, PITCH = 95, SHIFT = 20, FREE = 18, CUT = '8x240', GREY = '#a7aeb4';                     // disc from the end wall; pegs; a washer beside a disc
const RING = { in: RC - ROD, out: 213, ear: 228, hole: 217 }, RIB = { in: RC + ROD + 0.4, out: 223 }, STEP = 6;
/** The rack moves this far up and down from the middle. */
export const ADJUST = 10;
const rad = (/** @type {number} */ g) => (g * Math.PI) / 180;

/** Shapes of one laser-cut plate: the first counts as the part, the rest belongs to it. */
function plate(b, name, x, shapes, length, remark, outline, openings = []) {
  /** @type {any} */ let head;
  for (const s of shapes) {
    const d = b.part({ name, section: CUT, poly: s.map((q) => [x, ...q]), n: [1, 0, 0], as: [0, 1, 0], length, ...(head ? {} : { remark }) });
    if (head) d.continuationFrom = head; else head = d;
  }
  const loop = (/** @type {number[][]} */ l) => l.map((q) => [x, ...q]);
  head.cut = { outline: loop(outline), openings: openings.map(loop) };
}

/** Discs along the drum, and the pegs of bar i: a helix of four patterns, clear of the discs. */
function layout(s) {
  const e = s.XI - END, n = Math.ceil((2 * e) / 300), discs = Array.from({ length: n + 1 }, (_, i) => -e + (i * 2 * e) / n), x0 = -s.XI + 100, last = s.XI - OUT - 6;
  const pegs = (/** @type {number} */ i) => {
    const out = [-s.XI + 24];
    for (let x = x0 + (i % 4) * SHIFT; x <= last; x += PITCH) { const c = discs.find((d) => Math.abs(d - x) < FREE); out.push(c === undefined ? x : c + (x < c ? -FREE : FREE)); }
    return [...out, s.XI - 24];
  };
  return { discs, span: (2 * e) / n, pegs };
}

/** Point in the plane across the drum: radius R along the middle of bar i, v across it. */
const across = (s, /** @type {number} */ i) => { const f = (i * Math.PI) / 4; return (/** @type {number} */ R, v = 0) => [R * Math.cos(f) - v * Math.sin(f), s.za + R * Math.sin(f) + v * Math.cos(f)]; };

function disc(b, s, x) {
  const shapes = [Array.from({ length: 8 }, (_, i) => across(s, i)(RI, RI * T22))], h = W / 2;
  for (let i = 0; i < 8; i++) {
    const at = across(s, i);
    shapes.push([at(RA, -h), at(RO, -h), at(RO, h), at(RA, h)]);
    for (const q of [-1, 1]) shapes.push([at(RI, q * h), at(RO, q * h), at(RO, q * RO * T22), at(RI, q * RI * T22)]);
  }
  plate(b, 'Drum disc of steel', x - PLATE / 2, shapes, 2 * RO, `octagon ${Math.round(2 * RO)} mm across the flats, laser-cut: eight slots 8.5 × 51 mm, their outer edge ${Math.round(RO - RA)} mm from the flat; hole Ø25 in the centre`,
    Array.from({ length: 8 }, (_, i) => across(s, i)(RO, RO * T22)), Array.from({ length: 8 }, (_, i) => [[RI, -h], [RA, -h], [RA, h], [RI, h]].map(([R, v]) => across(s, i)(R, v))));
  b.hole({ pos: [x - PLATE / 2, 0, s.za], dir: [1, 0, 0], d: 25, L: PLATE, label: 'shaft Ø25' });
}

export function steelDrum(k) {
  const { b, s, cylinder } = k, L = layout(s), end = s.XI - DRUM.play, xa = s.XI - OUT + 10, xb = s.XI - 72;
  let pegs = 0;
  b.newUnit();
  b.begin('Steel drum', 'eight bars through slots in the discs, welded with the shaft in place; the pegs are bolted', { perKind: true });
  for (const x of L.discs) disc(b, s, x);
  for (let i = 0; i < 8; i++) {
    const at = across(s, i), r = [0, Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)], t = [0, -r[2], r[1]], row = L.pegs(i);
    bar(b, { name: `Drum bar ${'ABCD'[i % 4]}`, section: '8x50', p: [-end, ...at(RA - T / 2)], q: [end, ...at(RA - T / 2)], n: r, remark: 'drill the holes for the pegs before welding; order round the drum: A B C D A B C D' });
    for (const x of L.discs) for (const e of [-1, 1]) b.weld({ points: [[x + (e * PLATE) / 2, ...at(RA, -W / 2)], [x + (e * PLATE) / 2, ...at(RA, W / 2)]], a: 4, label: 'drum bar–disc' });
    for (const x of row) {
      b.hole({ pos: [x, ...at(RA)], dir: r.map((v) => -v), d: 10.5, L: T, label: 'peg M10 × 70, head inside' });
      cylinder('Threshing peg', [x, ...at(RA)], r, 5, DRUM.tip - RA, GREY);
      cylinder('Threshing peg', [x, ...at(RA)], r, 9, 12, '#6f777d');
    }
    pegs += row.length;
    if (i % 2) continue;
    bar(b, { name: 'Steel throwing paddle', section: '5x40', p: [xa, ...at(RA + 20)], q: [xb, ...at(RA + 20)], n: t, remark: 'round the outer corners' });
    for (const e of [-1, 1]) b.weld({ points: [[xa, ...at(RA, e * 2.5)], [xb, ...at(RA, e * 2.5)]], a: 3, label: 'paddle–drum bar' });
  }
  for (const e of [-1, 1]) b.hardware({ id: 'shaftHub25steel', pos: [e * (s.XI - END + PLATE / 2), 0, s.za], n: [e, 0, 0], as: [0, 1, 0], size: [60, 60, 3], label: 'hub', explanation: 'bolted on the outer discs: fixes the drum to the shaft' });
  b.end();
  b.article('drumPegSteel', pegs, 'the teeth of the drum: head inside, washer and lock nut outside');
  // centrifugal force on a bar with its pegs at top speed, between two discs
  const w = (TOP_SPEED * 1000) / DRUM.tip, perM = T * W * 7.85e-3 + (pegs / 8) * 0.07 / ((2 * end) / 1000), q = (perM * w * w * (RA / 1000)) / 1000;
  b.bending({ name: 'Drum bar at top speed', L: L.span, P: (q * L.span) / 2, ...flatBar(T, W - 10.5) });
  const kg = 8 * 2 * end * T * W * 7.85e-6 + L.discs.length * 3 + pegs * 0.07 + 7;
  return { pegs, hoop: 0, weight: kg * GRAVITY };
}

/** One rack: two end rings and a rib with round bars every `step` degrees, its axis at o. bolted: in the machine. */
function rack(k, { step, name, what, o, bolted }) {
  const { b, s } = k, X = s.XI - 0.5, bars = Math.floor(180 / step) + 1, first = 180 + (180 - (bars - 1) * step) / 2;
  const at = (/** @type {number} */ r, /** @type {number} */ g) => [o[1] + r * Math.cos(rad(g)), o[2] + r * Math.sin(rad(g))];
  const arc = (R, from, to) => { const f = 1 / Math.cos(rad(STEP / 2)), out = []; for (let g = from; g < to - 1e-6; g += STEP) out.push([at(R.in * (R === RIB ? f : 1), g), at(R.out, g), at(R.out, g + STEP), at(R.in * (R === RIB ? f : 1), g + STEP)]); return out; };
  /** Outline of an arc: along the outside with the ears in it, back along the inside. */
  const contour = (R, from, to, ears = /** @type {[number, number[][]][]} */ ([])) => {
    const g = Array.from({ length: Math.round((to - from) / STEP) + 1 }, (_, i) => from + i * STEP), out = [];
    for (const v of g) { const near = ears.find(([m]) => Math.abs(m - v) < STEP); if (!near) out.push(at(R.out, v)); else if (v < near[0]) out.push(...near[1]); }
    return [...out, ...g.reverse().map((v) => at(R.in, v))];
  };
  b.begin(name, what);
  for (const e of [-1, 1]) {
    // the ring just past half round, with two ears for the bolts
    const ear = [240, 300].map((g) => { const u = [Math.cos(rad(g)), Math.sin(rad(g))], v = [-u[1], u[0]], p = (r, m) => [o[1] + r * u[0] + m * v[0], o[2] + r * u[1] + m * v[1]]; return [p(RING.out, -20), p(RING.ear, -12), p(RING.ear, 12), p(RING.out, 20)]; });
    plate(b, 'Rack ring', o[0] + (e > 0 ? X - PLATE : -X), [...arc(RING, 177, 363), ...ear], 2 * RING.out, `laser-cut half ring, radius ${Math.round(RING.in)} inside and ${RING.out} outside; two ears 30° from the lowest point, out to radius ${RING.ear}, with a hole Ø9 on radius ${RING.hole}`, contour(RING, 177, 363, [[240, ear[0]], [300, ear[1]]]));
  }
  plate(b, 'Rack rib', o[0] - PLATE / 2, arc(RIB, 198, 342), 425, `laser-cut arc of 144°, radius ${Math.round(RIB.in)} inside and ${RIB.out} outside`, contour(RIB, 198, 342));
  for (let i = 0; i < bars; i++) {
    const g = first + i * step, c = at(RC, g), n = [0, Math.cos(rad(g)), Math.sin(rad(g))];
    bar(b, { name: 'Rack bar', section: '12x12', p: [o[0] - X + PLATE, ...c], q: [o[0] + X - PLATE, ...c], n, weld: 'pq', a: 3, label: 'rack bar–ring' });
    if (g > 199 && g < 341) b.weld({ points: [[o[0] - PLATE / 2 + 0.5, ...at(RC + ROD, g)], [o[0] + PLATE / 2 - 0.5, ...at(RC + ROD, g)]], a: 3, label: 'rack bar–rib' });
  }
  b.end();
  if (!bolted) return;
  for (const e of [-1, 1]) for (const g of [240, 300]) {
    const [y, z] = at(RING.hole, g), x = e * (s.XI + PLY);
    b.hole({ pos: [x, y, z - ADJUST], to: [x, y, z + ADJUST], dir: [-e, 0, 0], d: 9, L: PLY, label: 'upright slot 9 × 29 for the rack' });
    b.hole({ pos: [e * X, y, z], dir: [-e, 0, 0], d: 9, L: PLATE, label: 'hole Ø9 in the ring' });
    b.hardware({ id: 'rackBolt', pos: [x, y, z], n: [e, 0, 0], as: [0, 1, 0], size: [24, 24, 9], label: 'rack bolt M8', explanation: 'head inside on the ring, large washer and lock nut outside: loosen all four to set the clearance' });
  }
}

export function steelConcave(k) {
  const { s, p } = k, beans = p.crop === 'beans';
  rack(k, { step: s.crop.step, name: beans ? 'Concave rack for beans' : 'Concave rack', what: 'round bars welded between two half rings, with a rib in the middle', o: [0, 0, s.za], bolted: true });
}
/** With beans the machine gets a second rack for grain; it stands beside the machine. */
export function spareRack(k) {
  if (k.p.crop !== 'beans') return;
  k.b.newUnit();
  rack(k, { step: 6, name: 'Concave rack for grain', what: 'the second rack, with the bars closer together; it changes places with the other one', o: [-300, 900, RIB.out + 1], bolted: false });
}
