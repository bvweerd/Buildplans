// Roof finish: drip edge (droppkantsplåt) along the edges of a roof plane. Q(s, x, h) gives a point in the roof plane: s along
// the slope (0 = high side), x across, h square to the plane. The profile is an L: a lip over the edge and a flap over the
// end grain of the boarding, so water drips clear of the fascia or bargeboard.
import { norm } from '../core/geo.js';

/**
 * @param {any} b      Builder
 * @param {any} Q      (s, x, h) → point
 * @param {any} opt    { s0, s1, x0, x1, hTop, flap, edges: ['begin','end','left','right'], dir, article }
 * begin = edge at s0, end = edge at s1 (which one is low depends on the design)
 * dir: direction along the slope (unit vector, from s0 to s1), for the normal of the low edge
 */
export function dripEdge(b, Q, { s0, s1, x0, x1, hTop, flap = 45, edges = ['end', 'left', 'right'], dir, article = true, label = 'Drip edge (droppkantsplåt)' }) {
  const colour = '#1f2022', t = 1.5;
  const strip = (pts, n) => b.cladding({ name: label, poly: pts, n, as: norm(pts[1].map((v, i) => v - pts[0][i])), t, colour, kg: 0.5 });
  let length = 0;
  for (const r of edges) {
    if (r === 'begin' || r === 'end') {
      const s = r === 'end' ? s1 : s0, sgn = r === 'end' ? 1 : -1;
      strip([Q(s, x0, hTop), Q(s, x1, hTop), Q(s, x1, hTop - flap), Q(s, x0, hTop - flap)], dir.map((v) => sgn * v));
      length += Math.abs(x1 - x0);
    } else {
      const x = r === 'left' ? x0 : x1, sgn = r === 'left' ? -1 : 1;
      strip([Q(s0, x, hTop), Q(s1, x, hTop), Q(s1, x, hTop - flap), Q(s0, x, hTop - flap)], [sgn, 0, 0]);
      length += Math.abs(s1 - s0);
    }
  }
  if (article) b.article('dripEdge', Math.ceil(length / 1900), `${edges.map((r) => ({ begin: 'front', end: 'back', left: 'left side', right: 'right side' })[r]).join(', ')} of the roof (${(length / 1000).toFixed(1)} m, 2 m pieces with 100 mm overlap)`);
  return length;
}

/**
 * Roof boarding: rows across the slope, each one part along x from x0 to x1 in plane Q. `rows` come from `distribution` or are
 * made by the design ({a0, a1, rip}); `attach(sm, q)` is called right after each part (sm = middle of the row along the
 * slope), so the order stays the same.
 * @param {any} b
 * @param {(s: number, x: number, h?: number) => number[]} Q
 * @param {{ rows: {a0: number, a1: number, rip?: number}[], x0: number, x1: number, n: number[], part: any,
 * attach?: (sm: number, q: {a0: number, a1: number, rip?: number}) => void }} o
 * @returns {any[]} the parts made
 */
export function roofBoarding(b, Q, { rows, x0, x1, n, part, attach }) {
  const parts = [];
  for (const q of rows) {
    parts.push(b.part({ ...part, poly: [Q(q.a0, x0), Q(q.a0, x1), Q(q.a1, x1), Q(q.a1, x0)], n, as: [1, 0, 0], length: x1 - x0, rip: q.rip, ripCuts: q.rip ? 1 : 0 }));
    if (attach) attach((q.a0 + q.a1) / 2, q);
  }
  return parts;
}

/** Kinds of roof covering: name, thickness and weight per m² (when the design gives no kg). */
const COVERING = {
  shingles: { name: 'Shingles on underlay', t: 5, kgM2: 11 },
  capSheet: { name: 'Roofing felt (ytpapp)', t: 3, kgM2: 4 },
  roofingFelt: { name: 'Roofing felt', t: 2, kgM2: 0 },
  seamSteel: { name: 'Standing seam steel sheet on underlay', t: 5, kgM2: 6 },
};

/**
 * Roof covering as cladding at height h above plane Q, from s0 to s1 along the slope and x0 to x1 across. `articles` also adds
 * the articles to order (`roofArticles`), based on `m2` (default: the area of the plane). A roof with two planes calls
 * `roofArticles` once with the total.
 * @param {any} b
 * @param {(s: number, x: number, h?: number) => number[]} Q
 * @param {{ kind: 'shingles'|'capSheet'|'roofingFelt'|'seamSteel', s0: number, s1: number, x0: number, x1: number, h: number,
 * n: number[], kg?: number, m2?: number, articles?: boolean }} o
 * @returns {number} the area in m² (as used for the articles)
 */
export function roofCovering(b, Q, { kind, s0, s1, x0, x1, h, n, kg, m2, articles = false }) {
  const s = COVERING[kind];
  const opp = m2 ?? ((x1 - x0) * (s1 - s0)) / 1e6;
  b.cladding({ name: s.name, poly: [Q(s0, x0, h), Q(s0, x1, h), Q(s1, x1, h), Q(s1, x0, h)], n, as: [1, 0, 0], t: s.t, colour: '#2f3033', kg: kg ?? opp * s.kgM2 });
  if (articles) roofArticles(b, kind, opp);
  return opp;
}

/**
 * Articles to order for `m2` m² of roof (one gable roof of length `long` mm for the ridge flashing of steel): shingles → underlay, shingles, nails; ytpapp → rolls of felt and nails. Felt on small
 * roofs (strips) is in the design itself.
 * @param {any} b @param {'shingles'|'capSheet'|'roofingFelt'|'seamSteel'} kind @param {number} m2
 */
export function roofArticles(b, kind, m2, long = 0) {
  const text = m2.toFixed(1);
  if (kind === 'shingles') {
    b.article('underlayFelt', Math.ceil((m2 * 1.15) / 10), `${text} m² roof + overlap; strips parallel to the roof edge, 10 cm overlap`);
    b.article('shingle', Math.ceil((m2 * 1.1) / 2), `${text} m² + 10 % cutting waste, starter row and ridge strips`);
    b.article('roofingNail', Math.max(1, Math.ceil(m2 / 15)), '± 4 nails per shingle strip + underlay');
  } else if (kind === 'seamSteel') {
    b.article('underlayFelt', Math.ceil((m2 * 1.15) / 10), `${text} m² roof + overlap; strips parallel to the roof edge, 10 cm overlap`);
    b.article('seamSteel', Math.ceil(m2 * 1.1), `${text} m² + 10 %, cut to length, straight on the underlay and the boarding`);
    b.article('ridgeFlashing', Math.ceil(long / 1900), 'over the ridge, 2 m pieces with 100 mm overlap');
  } else if (kind === 'capSheet') {
    b.article('capSheet', Math.ceil((m2 * 1.15) / 8), `${text} m² + overlap, strips parallel to the low edge`);
    b.article('roofingNail', 1, 'nail down roofing felt and drip edge');
  }
}

/**
 * Bargeboard along the sloping edge of a gable: a board in plane x (thickness along n), from y0 to y1, with its top at
 * zTop(y) (under the boarding) and h high vertically. The direction follows the slope.
 * bargeboard(b, { x, y0, y1, zTop, h: 145 / cos, section: '22x145', length, angleA, angleB, remark })
 */
export function bargeboard(b, { name = 'Bargeboard', x, y0, y1, zTop, h, n = [1, 0, 0], section, extra = {}, length, angleA, angleB, remark }) {
  const P = (y, z) => [x, y, z];
  const as = norm([0, y1 - y0, zTop(y1) - zTop(y0)]);
  return b.part({ name, section, ...extra, poly: [P(y0, zTop(y0) - h), P(y1, zTop(y1) - h), P(y1, zTop(y1)), P(y0, zTop(y0))], n, as, length, angleA, angleB, remark });
}

/**
 * Underside of a rafter tail as [y, z] points, from the end inwards, cut so the fascia (underside zF) covers the whole plumb end.
 * yE: rafter end; yW: outside of the wall; zU(y): underside of the rafter. Cut level where the underside falls outwards far
 * enough, else tapered from 30 mm outside the wall. A few mm (`least`) are not worth a saw cut: then only the end itself.
 */
export function tailCut({ yE, yW, zU, zF, least = 8 }) {
  const d = zF - zU(yE), reach = Math.abs(yE - yW), fall = (zU(yW) - zU(yE)) / reach;
  if (d < least) return [[yE, zU(yE)]];
  const y = yE - Math.sign(yE - yW) * Math.min(Math.max(reach - 30, 60), fall > 0 ? d / fall : Infinity);
  return [[yE, zF], [y, zU(y)]];
}
