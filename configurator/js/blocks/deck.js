// Deck on joists (terrace, platform of an outdoor stair): decking boards – joists c/c ≤ 600 with a rim – double beams – posts on
// post bases, or footings straight under the beams (low) or under the joists (very low). Free-standing: no moisture at the house.
import { footings } from './footings.js';
import { axes } from './basis.js';
import { fits, MAXL } from './beam.js';
import { knee } from './brace.js';
import { distributeBoards } from './distribute.js';
import { moveClear } from './railing.js';
import { parseSize } from '../core/catalogue.js';
import { footingSide } from '../core/loads.js';

/** Live load in N/mm²: 3.5 kN/m² as on a balcony (EN 1991-1-1 category A, Swedish choice) + 0.35 own weight. */
const Q = 3.85e-3, SPACING = 600, PW = 95;
const line = (a, c, max) => { const n = Math.max(1, Math.ceil((c - a) / max - 1e-6)); return Array.from({ length: n + 1 }, (_, i) => a + (i * (c - a)) / n); };
const longest = (t, w, q, max) => { let L = 600; while (L < max && fits(t, w, L + 25, q)) L += 25; return L; };

/** x of the middle of the joists over a deck x0 … x1. */
export const joistLine = (x0, x1) => line(x0 + 22.5, x1 - 22.5, SPACING);

/** Levels of a deck with its top at H: section of the joists adjusted when the deck is too low. */
export function deckLevels(b, { H, board, joist }) {
  const tb = parseSize(board).t;
  let jh = parseSize(joist).w;
  if (H - tb - jh < 50) { jh = 145; if (joist !== '45x145') b.adjusted(`Joists 45 × 195 → 45 × 145 mm: otherwise they lie in the ground at a height of ${H} mm.`); }
  const zj = H - tb - jh, low = zj - jh < 50, zb = low ? zj : zj - jh, posts = zb - 50 >= 150;
  return { tb, jh, zj, zb, low, posts, zf: posts ? 50 : zb, size: `45x${jh}` };
}

/** r 100 under a post base, 150 where an angle anchor beside the beam needs concrete round its screw. */
function footing(b, x, y, z, r) {
  const poly = Array.from({ length: 16 }, (_, i) => [x + r * Math.cos((i * Math.PI) / 8), y + r * Math.sin((i * Math.PI) / 8), 0]);
  b.cladding({ name: 'Concrete footing', poly, n: [0, 0, 1], as: [1, 0, 0], t: z, colour: '#b9b6ae' });
}

/** Double beam in the x direction over posts or footings, with splice boards and knee braces. */
function beamRow(b, { yc, x0, x1, xs, K, out, end, sr }) {
  const { zb, jh, zf, size, posts } = K, ya = out < 0 ? yc - 45 : yc - 50;
  b.begin('Beam', `two planks ${size.replace('x', ' × ')} screwed together`);
  for (const y of [yc - 45, yc]) b.block({ name: 'Beam plank', section: size, min: [x0, y, zb], max: [x1, y + 45, zb + jh] });
  for (const x of line(x0 + 80, x1 - 80, 500)) for (const dz of [30, jh - 30]) b.screw({ pos: [x, yc - 45, zb + dz], dir: [0, 1, 0], through: 45, receive: 45, insertion: 35, type: 'structuralScrew5', label: 'beam plank–beam plank' });
  b.end();
  for (const [i, x] of xs.entries()) {
    footing(b, x, yc, zf, posts ? 100 : 150);
    if (!posts) {
      for (const s of [-1, 1]) b.hardware({ id: 'footingAnchor65', pos: [x, yc + s * 45, zb + 45], n: [0, s, 0], as: [0, 0, 1], size: [90, 65, 2.5], label: 'anchor beam on footing', explanation: 'both sides of the beam: 6 anchor screws 5 × 35, 1 concrete screw 10 × 80 in the footing' });
      b.article('concreteScrew', 2, 'angle anchors of the beams');
      continue;
    }
    b.block({ name: 'Deck post', section: '95x95', min: [x - PW / 2, ya, zf], max: [x + PW / 2, ya + PW, zb], remark: 'sawn square; brush the cut ends with preservative' });
    b.hardware({ id: 'postShoe96', pos: [x, ya + PW / 2, zf], n: [0, 0, -1], as: [1, 0, 0], size: [95, 95, 6], colour: '#555', label: 'post base', explanation: 'cast in the concrete footing, top 50 mm above ground' });
    // splice board on the outside: post and beam lie flush there
    const yo = out < 0 ? yc - 90 : yc + 45, z0 = Math.max(zf + 10, zb - 220), face = out < 0 ? yo : yo + 45;
    b.block({ name: 'Splice board', section: '45x95', min: [x - PW / 2, yo, z0], max: [x + PW / 2, yo + 45, zb + jh - 5], remark: 'joins beam and post' });
    for (const z of [zb - 40, Math.max(z0 + 35, zb - 150), zb + 35, zb + jh - 40]) for (const d of [-25, 25]) b.screw({ pos: [x + d, face, z + (d > 0 ? 8 : 0)], dir: [0, -out, 0], through: 45, receive: 90, insertion: 45, type: 'structuralScrew5', label: 'splice board–post and beam' });
    if (zb - zf < 600) continue;
    // free-standing and high: knee braces along the beam (end posts) and up to the outer joists (front and rear row)
    const s = i === 0 ? 1 : i === xs.length - 1 ? -1 : 0;
    if (!s) continue;
    const r = Math.min(500, zb - zf - 60, (xs[1] - xs[0] - PW) / (xs.length > 2 ? 1 : 2) - 10);
    knee(b, { name: 'Knee brace', size: '45x95', corner: [x + (s * PW) / 2, yc - 22.5, zb], post: [0, 0, -1], beam: [s, 0, 0], r, n: [0, 1, 0], remark: 'both ends 45°, against post and beam', fastening: { a: 60, k: 45, spread: [-10, 10], post: { receive: 90, insertion: 45, type: 'structuralScrew5', label: 'knee brace–post' }, beam: { receive: 90, insertion: 45, type: 'structuralScrew5', label: 'knee brace–beam' } } });
    // no room for two transverse braces between the rows: one, at the front row
    if (!end || (sr - PW < 2 * (jh + 220) && out > 0)) continue;
    const yf = out < 0 ? ya + PW : ya, xk = s > 0 ? x0 : x1 - 45;
    knee(b, { name: 'Transverse knee brace', size: '45x95', corner: [xk, yf, zb + jh], post: [0, 0, -1], beam: [0, -out, 0], r: jh + 210, n: [1, 0, 0], remark: 'both ends 45°, against post and outer joist', fastening: { a: 60, k: 45, spread: [-10, 10], post: { receive: 90, insertion: 45, type: 'structuralScrew5', label: 'knee brace–post' }, beam: { receive: 90, insertion: 45, type: 'structuralScrew5', label: 'knee brace–outer joist' } } });
  }
}

/** Joists, rims and (with a railing) noggings beside the posts of the side railing. */
function joistFrame(b, { x0, x1, y0, y1, xj, K, noggings }) {
  const { zj, jh, size } = K, zs = jh > 150 ? [22, jh / 2, jh - 58] : [22, jh - 58];      // clear of the railing bolts at 40 from both edges
  b.begin('Joist frame', `joists ${size.replace('x', ' × ')} between the rims, crown upwards`);
  for (const [y, d, name] of /** @type {[number, number, string][]} */ ([[y0, 1, 'Front rim'], [y1 - 45, -1, 'Rear rim']])) {
    b.block({ name, section: size, min: [x0, y, zj], max: [x1, y + 45, zj + jh] });
    for (const x of xj) for (const [i, z] of zs.entries()) b.screw({ pos: [x + (i % 2 ? 7 : -7), d > 0 ? y : y + 45, zj + z], dir: [0, d, 0], through: 45, receive: 500, insertion: 75, type: 'structuralScrew6', label: 'rim–joist' });
  }
  for (const x of xj) b.block({ name: 'Joist', section: size, min: [x - 22.5, y0 + 45, zj], max: [x + 22.5, y1 - 45, zj + jh] });
  for (const { side, y } of noggings) {
    const [xo, xi] = side < 0 ? [xj[0], xj[1]] : [xj.at(-1), xj.at(-2)], s = Math.sign(xi - xo);
    b.block({ name: 'Nogging', section: size, min: [xo + s * 22.5, y, zj], max: [xi - s * 22.5, y + 45, zj + jh], remark: 'keeps the outer joist upright beside a railing post' });
    for (const [x, d] of [[xo - s * 22.5, s], [xi + s * 22.5, -s]]) for (const z of [45, jh - 45]) b.screw({ pos: [x, y + 22.5, zj + z], dir: [d, 0, 0], through: 45, receive: 400, insertion: 75, type: 'structuralScrew6', label: 'joist–nogging' });
  }
  b.end();
}

/** Screws [dx, y] of a deck board at a joist: over the rim (45) and the joist two in each, else two in the joist. */
function rimSpots({ a0, a1 }, e, y0, y1) {
  const s = a0 < y0 + 45 ? 1 : a1 > y1 - 45 ? -1 : 0;
  if (!s) return [[0, a0 + e], [0, a1 - e]];
  const [in_, seam] = s > 0 ? [a1, y0 + 45] : [a0, y1 - 45], room = s * (in_ - seam);
  return [[-14, seam - s * 22], [14, seam - s * 22], ...(room >= 42 ? [[0, seam + s * 14], [0, in_ - s * 14]] : room >= 24 ? [[-12, seam + s * 12], [12, seam + s * 12]] : [])];
}

/** Screws [dx, y] of an edge board at a joist: one into the rim as above it lies, two into the joist behind the seam. */
function edgeSpots({ a0, a1 }, e, y0, y1) {
  const s = a0 < y0 + 45 ? 1 : a1 > y1 - 45 ? -1 : 0;
  if (!s) return [[0, a0 + e], [0, a1 - e]];
  const [rim, in_, seam] = s > 0 ? [a0 + e, a1, y0 + 45] : [a1 - e, a0, y1 - 45], room = s * (in_ - seam);
  if (room < 24) return [[0, a0 + e], [0, a1 - e]];          // the board lies almost wholly on the rim
  const joist = room >= 60 ? [[0, seam + s * 20], [0, in_ - s * 20]] : [[-10, seam + s * 12], [10, seam + s * 12]];
  return [[0, rim], ...joist];
}

/**
 * The deck x0 … x1, y0 (front) … y1 (rear) with its top at H. K = deckLevels(…); xj = joistLine(x0, x1).
 * beforeBoards: makes what has to reach the inside of the rim: railing posts with their nuts, stairs hung from behind.
 * edgePairs: the first and last board lie on rim and joist, two screws in each. Returns { footings, load } (kN on the busiest footing).
 */
export function deck(b, { x0, x1, y0, y1, H, board, gap = 5, K, xj, noggings = [], edgePairs = false, beforeBoards = () => {} }) {
  const { tb, jh, zj, low, zf } = K, { w } = parseSize(board), s = xj[1] - xj[0], L = x1 - x0;
  const over = Math.min(250, (y1 - y0) / 6), ya = y0 + 45 + over, yb = y1 - 45 - over;
  const span = longest(jh, 45, Q * s, 3600), rows = line(ya, yb, span), sr = rows[1] - rows[0];
  let xs = xj;
  if (!low) {
    const trib = Math.max(sr / 2 + over + 45, rows.length > 2 ? sr * 1.25 : 0), qb = Q * trib, a = longest(jh, 90, qb, 1800);
    xs = line(x0 + PW / 2, x1 - PW / 2, a);
    for (const [i, y] of rows.entries()) beamRow(b, { yc: y, x0, x1, xs, K, sr, out: i === 0 ? -1 : 1, end: i === 0 || i === rows.length - 1 });
    b.bending({ name: 'Beam (350 kg/m² on the deck)', L: xs[1] - xs[0], t: jh, w: 45, n: 2, P: 0.625 * qb * (xs[1] - xs[0]), duration: 'medium', consequence: 'high' });
  } else for (const y of rows) for (const x of xj) footing(b, x, y, zf, 150);
  joistFrame(b, { x0, x1, y0, y1, xj, K, noggings });
  if (!low) for (const x of xj) for (const y of rows) for (const d of [-1, 1]) b.screw({ pos: [x + d * 22.5, y + d * 20, zj + 40], dir: [-d * 0.4, 0, -1], through: 43, receive: 100, insertion: 57, type: 'structuralScrew5', label: 'joist–beam (at an angle)' });
  else for (const x of xj) for (const y of rows) b.hardware({ id: 'footingAnchor40', pos: [x + (x > (x0 + x1) / 2 ? -22.5 : 22.5), y, zj + 45], n: [x > (x0 + x1) / 2 ? -1 : 1, 0, 0], as: [0, 0, 1], size: [90, 40, 2.5], label: 'anchor joist on footing', explanation: '4 anchor screws 5 × 35 in the joist, 1 concrete screw 10 × 80 in the footing' });
  if (low) b.article('concreteScrew', xs.length * rows.length, 'angle anchors of the joists');
  beforeBoards();
  // boards along the front, the last one ripped at the rear
  b.begin('Decking', `boards ${board.replace('x', ' × ')}, ${gap} mm apart, 2 deck screws per joist`);
  for (const q of distributeBoards(y0, y1, w, gap, 60)) {
    b.block({ name: 'Deck board', section: board, min: [x0, q.a0, H - tb], max: [x1, q.a1, H], rip: q.rip, ripCuts: q.rip ? 1 : 0, remark: q.rip ? 'at the rear' : undefined });
    const e = Math.min(30, (q.a1 - q.a0) / 4);
    const spots = (edgePairs ? rimSpots : edgeSpots)(q, e, y0, y1);
    for (const x of xj) for (const [dx, y] of spots) b.screw({ pos: [x + dx, y, H], dir: [0, 0, -1], through: tb, receive: jh, insertion: 27, type: 'deckScrew', label: 'deck board–joist' });
  }
  b.end();
  const n = xs.length * rows.length, tribX = low ? s : xs.length > 2 ? 1.25 * (xs[1] - xs[0]) : L / 2, load = (Q * 1000 * tribX * (rows.length > 2 ? 1.25 * sr : sr / 2 + over + 45)) / 1e6;
  let base = `base plate at least ${footingSide(load)} × ${footingSide(load)} mm`;
  if (K.posts && !low) base = footings(b, n, { N: load }).text;
  else {
    b.article('concreteFooting300', n, `footings under the ${low ? 'joists' : 'beams'}; 600 mm deep, longer tubes and more concrete where the frost goes deeper`);
    b.article('footingPlate', n, 'under every footing; larger when the info asks for it');
  }
  b.article('geotextile', Math.ceil((L * (y1 - y0)) / 1e6), 'weed cloth under the deck, with 50 mm of gravel on it');
  b.bending({ name: 'Deck board (foot of 100 kg, over several joists)', L: s - 45, t: tb, w, n: 1, P: 800 });
  b.bending({ name: 'Joist (350 kg/m² on the deck)', L: sr, t: jh, w: 45, n: 1, P: 0.625 * Q * s * sr, duration: 'medium', consequence: 'high' });
  b.infoLine('Joists', `45 × ${jh} c/c ${Math.round(s)} mm, ${rows.length} rows of support, ${n} footings`);
  b.infoLine('Footings', `up to ${load.toFixed(1)} kN each: ${base} on firm ground`);
  return { rows, xs, load };
}

/** Makes axes for the railing without an import cycle between the blocks. */
export const axesOf = (b) => (/** @type {number[]} */ o, /** @type {number[]} */ u, /** @type {number[]} */ v) => axes(b, { o, u, v });
export { MAXL };

/** Permit rule for a deck (altan): PBL chapter 9 section 19, as amended by Lag (2025:974); Boverket, read 2026-12-26. */
export function deckPermit(b, H) {
  if (H > 1200) b.message('warning', 'Sweden, inside a detailed plan (detaljplan): a deck (altan) higher than 1.2 m needs a building permit (bygglov) when it lies more than 3.6 m from a building; near the house the limit is 1.8 m.', 'permit.plan');
  b.message('info', 'Permit in Sweden: a deck (altan) up to 1.8 m above the ground within 3.6 m of a building, or up to 1.2 m elsewhere, needs no building permit (bygglov); an open railing does not count. Closer than 4.5 m to the boundary only with the neighbours\' written consent; stricter rules apply in areas of special value. Ask your municipality.', 'permit.info');
}

/** Stairs hung on the front rim: the bearer screwed from behind, between the joists xj. x0 … x1: inside of the stringers. */
export function hangStairs(b, { x0, x1, yRim, K, xj, zB }) {
  const n = Math.max(2, Math.ceil((x1 - x0 - 120) / 300) + 1), [za, zc] = [Math.max(K.zj, zB) + 22, K.zj + K.jh - 22];
  for (let i = 0; i < n; i++) for (const z of [za, zc]) b.screw({ pos: [moveClear(x0 + 60 + (i * (x1 - x0 - 120)) / (n - 1), xj, 34), yRim + 45, z], dir: [0, -1, 0], through: 45, receive: 45, insertion: 35, type: 'structuralScrew5', label: 'rim–stair bearer (from behind)' });
}
