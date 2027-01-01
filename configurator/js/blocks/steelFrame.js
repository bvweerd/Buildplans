// Welded steel in furniture and garden things: tubes, flat bars and round bars, their welds, the strip that holds timber, feet,
// and what every welded design needs (consumables, time, warnings). Rules: CLAUDE.md, "Welded steel".
import { add, cross, dot, inside, len, mul, norm, sub } from '../core/geo.js';
import { E_STEEL, FY, tubeSection } from '../core/steel.js';

/** Choice from [value, label] pairs. @returns {import('../types').ParameterDef} */
export const choice = (id, label, group, defaultValue, options, extra = {}) => ({ id, label, group, type: 'choice', defaultValue, options: options.map(([value, l]) => ({ value, label: l })), ...extra });
/** @returns {import('../types').ParameterDef} */
export const tick = (id, label, defaultValue, extra = {}) => ({ id, label, group: 'Options', type: 'tick', defaultValue, ...extra });

/** Height of the foot under a tube: steel never stands on the floor itself. */
export const FOOT = 4;
/** Flat bar 30 × 5 that holds the timber. */
export const STRIP = { t: 5, w: 30 };

/** Sizes of a section '40x40x2' → { t: 40, w: 40, s: 2 }. */
export const tubeSize = (/** @type {string} */ m) => { const [t, w, s] = m.split('x').map(Number); return { t, w, s }; };

export const TUBES = { light: ['30x30x1.5', '40x40x1.5', '40x40x2', '40x40x3'], table: ['40x40x1.5', '40x40x2', '40x40x3', '50x50x2', '50x50x3'], heavy: ['40x40x3', '50x50x2', '50x50x3'] };
export const tubeParameter = (defaultValue = '40x40x2', list = TUBES.table) => choice('tube', 'Steel tube', 'Material', defaultValue, list.map((m) => [m, `${m.replaceAll('x', ' × ')} mm`]), { hint: 'last number = wall; 1.5 mm burns through easily, 2 mm welds more easily' });
export const paintParameter = (outside = false) => choice('steelFinish', 'Finish of the steel', 'Material', 'blackPaint', [['blackPaint', 'Primer + black metal paint'], ...(outside ? [['bare', 'Bare: rusts brown']] : [['clearLacquer', 'Bare steel, clear lacquer']])]);

/** Runs of the weld round the end of a bar at c: u and v = half sides (vectors) of the section. `flush`: which sides are ground flat. */
export function weldRound(b, c, u, v, { a, label, sides = [0, 1, 2, 3], flush = [] }) {
  const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => add(c, add(mul(u, i), mul(v, j))));   // sides: −v, +u, +v, −u
  for (const i of sides) b.weld({ points: [q[i], q[(i + 1) % 4]], a, label, flush: flush.includes(i) ? [0] : [] });
}

/** An angle in degrees as you set it on a saw: to 0.1°. @param {number} rad */
const tenth = (rad) => Math.round((rad * 1800) / Math.PI) / 10;

/**
 * Bar from p to q (centre line) with its section square to `n` (thickness direction): butt welded at the ends named in `weld`
 * ('p', 'q'). `cut`: direction of the plane an end lies against (default: square). Works for tube, flat and round bar.
 * @param {any} b
 * @param {{ name: string, section: string, p: number[], q: number[], n: number[], weld?: string, a?: number, label?: string, cutP?: number[], cutQ?: number[], sides?: number[], flush?: number[], remark?: string }} o
 */
export function bar(b, { name, section, p, q, n, weld = '', a, label, cutP, cutQ, sides, flush, remark }) {
  const { t, w, s } = tubeSize(section), N = norm(n), U = norm(sub(q, p)), V = cross(N, U), round = t === w && !s;
  // the ends: along U until the plane through p (or q) with normal cut
  const end = (e, c, vv) => (c ? add(add(e, mul(V, vv)), mul(U, -(dot(V, norm(c)) * vv) / dot(U, norm(c)))) : add(e, mul(V, vv)));
  const poly = [end(p, cutP, -w / 2), end(q, cutQ, -w / 2), end(q, cutQ, w / 2), end(p, cutP, w / 2)].map((x) => add(x, mul(N, -t / 2)));
  const along = poly.map((x) => dot(x, U)), L = Math.max(...along) - Math.min(...along);
  const angle = (c) => (c ? tenth(Math.acos(Math.min(1, Math.abs(dot(U, norm(c)))))) : 0);
  const d = b.part({ name, section, poly, n: N, as: U, length: L, angleA: angle(cutP), angleB: angle(cutQ), ...(remark ? { remark } : {}) });
  for (const [k, e, c] of /** @type {[string, number[], number[]|undefined][]} */ ([['p', p, cutP], ['q', q, cutQ]])) if (weld.includes(k)) {
    const v = sub(end(e, c, w / 2), e);
    weldRound(b, e, v, mul(N, t / 2), { a: a ?? Math.min(s ?? 3, 3), label: label ?? name, ...(sides ? { sides } : round ? { sides: [0, 2] } : {}), ...(flush ? { flush } : {}) });
  }
  return d;
}

/**
 * Flat frame with mitred corners. pts: outer corners (3D, in order round the frame, all in one plane), n: normal of that plane;
 * the frame lies from pts to pts + n·t. closed: false → open between the last and the first corner, the ends cut in the plane with
 * normal `foot`. names: per side. flush(i): runs of corner i that are ground flat
 * (0 = face at pts, 1 = inner corner, 2 = face at pts + n·t, 3 = outer corner).
 */
export function mitredFrame(b, { pts, n, section, names, closed = true, foot = [0, 0, 1], label = 'corner of the frame', flush = (/** @type {number} */ _i) => /** @type {number[]} */ ([]) }) {
  const { t, w, s } = tubeSize(section), N = norm(n), m = pts.length, sides = closed ? m : m - 1;
  const centre = mul(pts.reduce((x, y) => add(x, y)), 1 / m);
  const side = (i) => { const p = pts[i], q = pts[(i + 1) % m], U = norm(sub(q, p)); let inw = norm(cross(N, U)); if (dot(sub(centre, p), inw) < 0) inw = mul(inw, -1); return { p, q, U, inw }; };
  const S = Array.from({ length: sides }, (_, i) => side(i));
  // inner corner: where the two inner lines cross
  const inner = pts.map((p, i) => {
    const A = S[(i + sides - 1) % sides], B = S[i % sides];
    if (!closed && (i === 0 || i === m - 1)) { const Q = i === 0 ? S[0] : S[sides - 1], x = add(p, mul(Q.inw, w)); return add(x, mul(Q.U, dot(sub(p, x), foot) / dot(Q.U, foot))); }
    const c = dot(A.inw, B.inw), k = w / (1 + c);
    return add(p, mul(add(A.inw, B.inw), k));
  });
  const parts = S.map(({ p, q, U, inw }, i) => {
    const j = (i + 1) % m, angle = (o, x) => { const d = sub(x, o); return tenth(Math.atan2(Math.abs(dot(d, U)), Math.abs(dot(d, inw)))); };
    const poly = [p, q, inner[j], inner[i]], along = poly.map((x) => dot(x, U));
    return b.part({ name: names[i], section, poly, n: N, as: U, length: Math.max(...along) - Math.min(...along), angleA: angle(p, inner[i]), angleB: angle(q, inner[j]) });
  });
  for (let i = closed ? 0 : 1; i < (closed ? m : m - 1); i++) {
    const o = pts[i], q = inner[i], T = mul(N, t);
    b.weld({ points: [o, q, add(q, T), add(o, T)], closed: true, a: s, label, flush: flush(i) });
  }
  return { parts, inner };
}

/** Feet that a tube stands on: a felt or rubber glide under each point (the steel starts at FOOT). */
export function feet(b, points, { size = 40, outside = false } = {}) {
  for (const p of points) b.hardware({ id: outside ? 'rubberFoot' : 'feltGlide', pos: p, n: [0, 0, -1], as: [1, 0, 0], size: [size - 6, size - 6, FOOT], label: outside ? 'rubber foot' : 'felt glide', colour: '#1c1c1c' });
}

/**
 * Fixing strip: flat bar 30 × 5 flat against the side of a tube, flush with its top, stitch welded underneath. Timber on top is
 * screwed from below through slots, so it can swell and shrink. p, q: ends of the strip on the edge of the tube (top), out: the
 * side the strip sticks out to. across: direction the timber moves in. screws: distances along the strip.
 */
export function fixingStrip(b, { p, q, out, across, screws, receive, name = 'Fixing strip', what = 'top', type = 'woodScrew', slot = 14, minimum = 1 }) {
  const U = norm(sub(q, p)), O = norm(out), D = [0, 0, -1], L = len(sub(q, p)), at = (u, v, z) => add(p, add(mul(U, u), add(mul(O, v), mul(D, z))));
  b.part({ name, section: '5x30', poly: [at(0, 0, STRIP.t), at(L, 0, STRIP.t), at(L, STRIP.w, STRIP.t), at(0, STRIP.w, STRIP.t)], n: [0, 0, 1], as: U, length: L, remark: `drill ${screws.length} slots 6 × ${6 + slot} before welding` });
  const m = Math.max(2, Math.ceil(L / 200)), run = Math.min(30, L / 4);
  for (let i = 0; i < m; i++) { const u = 5 + (i * (L - run - 10)) / (m - 1); b.weld({ points: [at(u, 0, STRIP.t), at(u + run, 0, STRIP.t)], a: 3, label: 'fixing strip (stitches)' }); }
  for (const u of screws) {
    const c = at(u, STRIP.w / 2 + 1, STRIP.t), A = mul(norm(across), slot / 2);
    b.hole({ pos: sub(c, A), to: add(c, A), dir: [0, 0, 1], d: 6, L: STRIP.t, label: `slot 6 × ${6 + slot}` });
    b.screw({ pos: c, dir: [0, 0, 1], through: STRIP.t, receive, insertion: Math.max(minimum, Math.min(35, receive - 6)), type, label: `fixing strip–${what} (from below, washer under the head)` });
    b.article('washer5', 1, 'under the screw heads in the slots');
  }
}

/**
 * Flat bar laid flat that carries timber: welded at its ends, the timber screwed from below through holes in it.
 * p, q: centre line on the TOP of the bar; screws: distances from p.
 */
export function bearer(b, { name, p, q, section = '8x50', screws, receive, what, weld = 'pq', label, type = 'woodScrew', shift = 0 }) {
  const { t } = tubeSize(section), D = [0, 0, -1], U = norm(sub(q, p)), O = cross([0, 0, 1], U), low = (x, k) => add(x, mul(D, k));
  bar(b, { name, section, p: low(p, t / 2), q: low(q, t / 2), n: [0, 0, 1], weld, label: label ?? `${name.toLowerCase()}–frame`, ...(screws.length ? { remark: `drill ${screws.length} holes Ø6 before welding` } : {}) });
  for (const u of screws) b.screw({ pos: add(add(low(p, t), mul(U, u)), mul(O, shift)), dir: [0, 0, 1], through: t, receive, insertion: Math.min(35, receive - 6), type, label: `${name.toLowerCase()}–${what} (from below)` });
}

/** Boards glued to one panel (shelf), as its own assembly; along X between x0 and x1. */
export function gluedPanel(b, { name, section, x0, x1, y0, y1, z, title = 'Shelf' }) {
  const { t, w } = tubeSize(section), n = Math.ceil((y1 - y0) / (w - 6) - 1e-6), r = (y1 - y0) / n;
  if (n > 1) b.begin(title, `${n} boards glued edge to edge; sand flat after 24 hours`);
  const rows = Array.from({ length: n }, (_, i) => {
    const a0 = y0 + i * r, d = b.block({ name, section, min: [x0, a0, z], max: [x1, a0 + r, z + t], rip: r < w - 0.01 ? r : undefined, ripCuts: 2, visible: 'upper' });
    if (n > 1) d.glued = true;
    return { a0, a1: a0 + r };
  });
  if (n > 1) { b.glue(Math.ceil(((n - 1) * t * (x1 - x0) * 1e-6 * 200) / 5)); b.end(); }
  return rows;
}

/** Hole through a steel tube with a screw into the wall. pos: on the face away from the wall, dir: to the wall. */
export function wallScrew(b, { pos, dir, through, id = 'wallScrew8', label = 'wall screw 8 mm with washer' }) {
  b.hole({ pos, dir, d: 9, L: through, label: 'hole Ø9 for the wall screw' });
  b.hardware({ id, pos, n: mul(dir, -1), as: [1, 0, 0], size: [16, 16, 5], label, explanation: 'into a stud, or with a plug in masonry' });
}

/** Hole through a steel foot plate with an anchor into a concrete floor. pos: top of the plate. */
export function floorScrew(b, { pos, through }) {
  b.hole({ pos, dir: [0, 0, -1], d: 11, L: through, label: 'hole Ø11 for the floor anchor' });
  b.hardware({ id: 'concreteScrew', pos, n: [0, 0, 1], as: [1, 0, 0], size: [17, 17, 8], label: 'concrete screw 10 × 80', explanation: 'foot plate to the concrete floor' });
}

/** n + 1 even positions from a to c, at most `max` apart. */
export const evenly = (a, c, max, least = 1) => { const n = Math.max(least, Math.ceil((c - a) / max - 1e-6)); return Array.from({ length: n + 1 }, (_, i) => a + (i * (c - a)) / n); };

/**
 * The chosen tube, or a heavier one when the longest piece is not for sale in it (thin tube from the DIY store: 2 m).
 * @param {any} b @param {string} tube @param {number} longest
 */
export function tubeFor(b, tube, longest) {
  if (b.cat.lengthOptions('steelTube', tube).some((/** @type {any} */ o) => o.length >= longest)) return tube;
  b.adjusted(`Tube 40 × 40 × 2 instead of ${tube.replaceAll('x', ' × ')}: that one is not for sale in a length of ${Math.round(longest)} mm.`);
  return '40x40x2';
}

/** Open ends of tubes: no other steel part and no plate against them. They get a plastic plug. */
function openEnds(steel) {
  let n = 0;
  for (const d of steel) if (d.wall) for (const [i, j, k] of [[0, 3, -1], [1, 2, 1]]) {
    const p = add(add(mul(add(d.lower[i], d.lower[j]), 0.5), mul(d.n, d.t / 2)), mul(d.U, k * 1.5));
    if (!steel.some((o) => o !== d && inside(o, p, 0.6))) n++;
  }
  return n;
}

/** Strength of a flat bar on its flat side (t thick, w wide) for b.bending. */
export const flatBar = (t, w) => ({ t, w, tube: { I: (w * t ** 3) / 12, W: (w * t ** 2) / 6 }, E: E_STEEL, fmd: FY.S235 });
/** Strength of a tube for b.bending. */
export const beamOf = (b, tube) => { const s = tubeStrength(b, tube); return { t: s.t, w: s.w, tube: s.tube, E: E_STEEL, fmd: FY[s.grade] }; };

export const isTight = (m) => tubeSize(m).s < 2;

/** What every welded design ends with: wire, discs, time, and the warnings. Call it last. */
export function weldingDone(b, p, { outside = false, timber = true } = {}) {
  const welds = b.welds ?? [], m = welds.reduce((t, w) => t + len(sub(w.p2, w.p1)), 0) / 1000, steel = b.parts.filter((d) => d.material === 'steel' && !d.continuationFrom);
  const flush = welds.filter((w) => w.flush).reduce((t, w) => t + len(sub(w.p2, w.p1)), 0) / 1000;
  // wire: a² × length × 7.85 with 100 % for the bead, spatter and tacks
  const kg = welds.reduce((t, w) => t + w.a ** 2 * len(sub(w.p2, w.p1)) * 7.85e-6 * 2, 0);
  b.article('weldWire', Math.max(1, Math.ceil(kg / 0.9)), 'or stick electrodes 2.0–2.5 mm of the same weight');
  b.article('cutDisc', Math.max(1, Math.ceil(steel.length / 25)), 'for the angle grinder');
  b.article('flapDisc', Math.max(1, Math.ceil(m / 8)), 'for the welds and the burrs');
  const plugs = openEnds(steel);
  if (plugs) b.article('tubePlug', plugs, 'in the open ends of the tubes, after painting');
  b.extraTime.push({ label: `Welding ${m.toFixed(1)} m, with tacking and checking square`, min: 20 + m * 14 + steel.length * 3 }, { label: 'Grinding, degreasing and painting the steel', min: 20 + m * 6 + flush * 10 + steel.length * 2 });
  b.infoLine('Welding', `${steel.length} steel parts, ${m.toFixed(1)} m of weld`);
  b.message('info', 'You need to be able to weld for this design (MIG/MAG or stick). Practise on offcuts of the same tube first; a weld that only lies on top breaks without warning.', 'welding');
  if (p.tube && isTight(p.tube)) b.message('info', 'Wall 1.5 mm: weld short runs at low current and let it cool in between, otherwise you burn through.', 'welding');
  b.step('Cut all steel to length and take off the burrs. Grind the mill scale, oil and any paint off to bare metal for 20 mm beside every weld. Never weld galvanised steel (the zinc gives poisonous fumes) or anything that was a closed can or tank.');
  b.step(`Weld outdoors or with good ventilation, away from timber, sawdust and solvents, with a mask, gloves and cotton clothes. Keep a fire extinguisher at hand and look back at the place an hour later.${timber ? ' The timber comes on only after welding and painting.' : ''}`);
  if (outside) b.step('Close every tube all round, or drill a drain hole of 6 mm at its lowest point: water that stays inside rusts it through from within.');
}

/** Strength data of a tube for b.bending and sway(). */
export function tubeStrength(b, section) {
  const { t, w } = tubeSize(section);
  return { t, w, tube: tubeSection(section), grade: b.cat.item('steelTube', section)?.grade ?? 'S195' };
}
