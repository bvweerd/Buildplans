// Foundations of the timber-framed buildings: joists on edge beams and footings, or a concrete slab with a raised plinth.
import { distribution } from '../basis.js';
import { BRACKET, houseUplift } from '../../core/loads.js';
import { template } from '../../language.js';
import { WIND_QP } from '../parameters.js';
import { besideJoint, G_ROOF, lengths, spacing } from './common.js';

/** Design uplift (kN) on one footing under the windward long wall: wind on the house less 0.9 times roof, walls and floor. */
function footingLift(c, n) {
  const { p, L, D, ov, yw, zTop, zRidge, midBeam } = c, m = (/** @type {number} */ v) => v / 1000;
  // the joists end on the middle beam: then the outer rows carry only half the floor
  const G = G_ROOF * m(L) * m(D + 2 * ov) + 0.35 * 2 * m(L + D) * m(p.wallHeight) + 0.4 * m(L) * m(D) * (midBeam ? 0.5 : 1);
  return houseUplift({ qp: WIND_QP[p.wind] ?? 0.55, L: m(L), D: m(D), ov: m(ov), lever: m(2 * yw - 45), zTop: m(zTop), rise: m(zRidge - zTop), G }) / (n - 1);
}

/**
 * Foundation: edge beams on concrete footings, floor joists between them, floor boards on top; deep buildings get a middle beam.
 * c.chassis: no footings, the frame lies on the cross members of a trailer at these x (the design fixes it itself).
 */
export function joistFloor(c) {
  const { b, L, X, tF, ts, yw, zB0, hV, TREATED, midBeam = false, joistSpacing = 600 } = c;
  if (c.chassis) b.begin('Floor frame', 'edge beams with floor joists between them, on the chassis'); else b.begin('Foundation and joists', 'edge beams on concrete footings, floor joists between them');
  const x0 = -X + tF, x1 = X - tF;
  const xVB = [...spacing(x0, x1, ts, midBeam ? joistSpacing - ts : joistSpacing), ...(c.extraJoists ?? [])];   // positions of the floor joists
  const nP = Math.max(2, Math.ceil((L - 2 * tF) / (c.footStep ?? 1500)) + 1), xF = c.chassis ?? Array.from({ length: nP }, (_, i) => x0 + 100 + (i * (L - 2 * tF - 200)) / (nP - 1));
  // brackets per footing under the long walls by the wind; a middle beam is not lifted
  const U = c.chassis ? 0 : footingLift(c, nP), per = Math.min(2, Math.max(1, Math.ceil(U / BRACKET)));
  for (const s of midBeam ? [-1, 0, 1] : [-1, 1]) {
    const y0 = s < 0 ? -yw : s > 0 ? yw - ts : -ts / 2, runs = lengths(x0, x1, xF);
    for (const [a, e] of runs) b.block({ name: s ? 'Edge beam' : 'Middle beam', section: `45x${hV}`, ...TREATED, min: [a, y0, zB0], max: [e, y0 + ts, zB0 + hV] });
    for (const x of xF) {
      if (!c.chassis) b.cladding({ name: 'Concrete footing ø200', poly: [[x - 100, y0 + 22.5 - 100, 0], [x + 100, y0 + 22.5 - 100, 0], [x + 100, y0 + 22.5 + 100, 0], [x - 100, y0 + 22.5 + 100, 0]], n: [0, 0, 1], as: [1, 0, 0], t: zB0, colour: '#9a9a9a', kg: 0 });
      const joint = runs.length > 1 && Math.abs(x - runs[0][1]) < 1;
      if (!c.chassis) for (const dx of joint ? [-60, 60] : s && per > 1 ? [-30, 30] : [0]) b.angleBracket({ c: [x + dx, s <= 0 ? y0 + ts : y0, zB0], nA: [0, 0, 1], nB: [0, s <= 0 ? 1 : -1, 0], baseA: 'concrete', explanation: 'edge beam on the concrete footing' });
      if (joint) for (const [y, n] of s ? [[s < 0 ? y0 : y0 + ts, s]] : [[y0, -1]]) b.hardware({ id: 'nailPlate', pos: [x, y, zB0 + hV / 2], n: [0, n, 0], as: [1, 0, 0], size: [160, 100, 1.5], label: 'nail plate (joint in the beam)', explanation: 'joint in the edge beam, straight above a footing' });
    }
  }
  c.nP = nP; c.footLift = U;
  if (U > per * BRACKET * 1.02) b.message('warning', template('Uplift: the wind lifts each footing under the long walls with {U} kN, its angle brackets hold {holds} kN. Let a structural engineer choose stronger post anchors, cast in the footings.', { U: U.toFixed(1), holds: (per * BRACKET).toFixed(1) }), 'wind.uplift');
  // the joists of both halves lie side by side on the middle beam, so each can be screwed straight through it
  const halves = midBeam ? [[-yw + ts, -ts / 2, -1, 0], [ts / 2, yw - ts, 1, ts]] : [[-yw + ts, yw - ts, 0, 0]];
  const joists = [];
  for (const [i, x] of xVB.entries()) for (const [ya, ye, s0, shift] of halves) {
    const xj = x + (i === xVB.length - 1 ? -shift : shift);
    joists.push({ x: xj + 22.5, ya, ye });
    b.block({ name: 'Floor joist', section: `45x${hV}`, ...TREATED, min: [xj, ya, zB0], max: [xj + ts, ye, zB0 + hV] });
    for (const [y, dir] of s0 < 0 ? [[-yw, 1], [ts / 2, -1]] : s0 > 0 ? [[yw, -1], [-ts / 2, 1]] : [[-yw, 1], [yw, -1]]) for (const dz of [-35, 35]) b.screw({ pos: [xj + 22.5, y, zB0 + hV / 2 + dz], dir: [0, dir, 0], through: ts, receive: 100, insertion: 80, type: 'structuralScrew6', label: 'edge beam–floor joist' });
  }
  if (midBeam) endJoists(c, xVB, joists);
  b.end();
  c.floorMid = floorBoards(c, joists);
  c.joistX = joists.map((j) => j.x);
}

/** Second end joist in the half where the joists are shifted inwards: flush with the gable, so wall and cladding find timber. */
function endJoists(c, xVB, joists) {
  const { b, ts, yw, zB0, hV, TREATED } = c, ya = ts / 2, ye = yw - ts;
  for (const [x, s] of [[xVB[0], 1], [xVB[xVB.length - 1], -1]]) {
    b.block({ name: 'Floor joist', section: `45x${hV}`, ...TREATED, min: [x, ya, zB0], max: [x + ts, ye, zB0 + hV], remark: 'double under the gable wall' });
    joists.push({ x: x + 22.5, ya, ye });
    for (const dz of [-35, 35]) b.screw({ pos: [x + 22.5, yw, zB0 + hV / 2 + dz], dir: [0, -1, 0], through: ts, receive: 100, insertion: 80, type: 'structuralScrew6', label: 'edge beam–floor joist' });
    for (let n = Math.ceil((ye - ya) / 600) + 1, i = 0; i < n; i++) for (const dz of [-40, 40]) b.screw({ pos: [s > 0 ? x : x + ts, ya + 60 + (i * (ye - ya - 120)) / (n - 1), zB0 + hV / 2 + dz], dir: [s, 0, 0], through: ts, receive: ts, insertion: 35, type: 'structuralScrew5', label: 'end joist–end joist' });
  }
}

/** Screws of a floor board across joist j: two in every joist or beam below, never one on either side of a joint. */
function across(midBeam, { a0, a1 }, j) {
  let lo = a0, hi = a1;
  if (midBeam) { if (Math.abs(j.ya) < 30) lo = Math.max(a0, j.ya); if (Math.abs(j.ye) < 30) hi = Math.min(a1, j.ye); }
  const w = hi - lo;
  if (midBeam !== undefined) for (const [e, s] of [[j.ye, 1], [j.ya, -1]]) if (Math.abs(e) > 30 && e > lo && e < hi) {
    // over the edge beam: two in the joist and two in the beam, or both in the beam when the board only just reaches the joist
    const [in_, out] = s > 0 ? [lo, hi] : [hi, lo];
    return s * (e - in_) >= 45 ? [in_ + s * 14, e - s * 12, e + s * 11, out - s * 13] : [e + s * 9, out - s * 14];
  }
  if (midBeam === undefined) {
    if (w < 70) return [lo + w / 2];
    const two = [lo + 0.27 * w, lo + 0.73 * w];
    // a board over the edge beam of which only one of the two screws reaches the joist: two into the joist, near its end
    for (const [e, s] of [[j.ye, 1], [j.ya, -1]]) {
      const [in_, out] = s > 0 ? two : [two[1], two[0]], edge = s > 0 ? lo : hi;
      if (s * (out - e) > 0 && s * (e - edge) >= 50) return [out, e - s * 12, e - s * 38];
    }
    return two;
  }
  return w < 30 ? [] : w >= 70 ? [lo + 0.27 * w, lo + 0.73 * w] : [lo + 12, hi - 12];
}

/** `edgeScrews`: the first and last board lie on edge beam and joist, two screws in each. Returns [[dx, y], …]. */
function edgeSpots({ a0, a1 }, yw) {
  const low = a0 < -yw + 1, w = a1 - a0, g = (/** @type {number} */ d) => (low ? a0 + d : a1 - d);
  return [[-14, g(22)], [14, g(22)], ...(w > 95 ? [[0, g(63)], [0, g(w - 16)]] : [])];
}

/** Floor boards along x over the joists; returns the middles of the rows (the screws of the bottom rails go there). */
function floorBoards(c, joists) {
  const { b, X, tF, yw, hV, zV } = c, floorMid = [], xs = [...new Set(joists.map((j) => j.x))];
  for (const [row, q] of distribution(-yw, yw, 120, 4, 'full').entries()) {
    const ym = (q.a0 + q.a1) / 2;
    floorMid.push(ym);
    const under = joists.filter((j) => ym > j.ya - 23 && ym < j.ye + 23);
    const edge = c.edgeScrews && (q.a0 < -yw + 1 || q.a1 > yw - 1);
    for (const run of lengths(-X + tF, X - tF, xs.filter((x) => under.some((j) => j.x === x)), row)) {
      b.block({ name: 'Floorboard', section: '28x120', groups: ['deckingBoards', 'pressureTreated'], rip: q.rip, ripCuts: q.rip ? 1 : 0, min: [run[0], q.a0, zV - 28], max: [run[1], q.a1, zV] });
      for (const j of under) if (j.x > run[0] - 1 && j.x < run[1] + 1) for (const [dx, y] of edge ? edgeSpots(q, yw) : across(c.midBeam, q, j).map((v) => [0, v])) b.screw({ pos: [besideJoint(j.x, run) + dx, y, zV], dir: [0, 0, -1], through: 28, receive: hV, insertion: 40, type: 'deckScrew', label: 'floor board–beam' });
    }
  }
  return floorMid;
}

/**
 * Concrete slab with a raised plinth under the walls, interrupted at doors down to the slab. Only drawn: the foundation is not in
 * the lists, a structural engineer designs it for the ground.
 */
export function slab(c) {
  const { b, X, tF, yw, ws, zV, zSlab, openings } = c, x = X - tF, w = ws + 30, colour = '#a9a7a1';
  const plate = (name, x0, x1, y0, y1, z0, z1) => { if (x1 - x0 > 1 && y1 - y0 > 1) b.cladding({ name, poly: [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], n: [0, 0, 1], as: [1, 0, 0], t: z1 - z0, colour, kg: 0 }); };
  plate('Concrete slab (by others)', -x, x, -yw, yw, 0, zSlab);
  const gaps = (list, a, e) => { let at = a; const out = []; for (const o of list.filter((q) => q.z0 < 0).sort((p, q) => p.u0 - q.u0)) { out.push([at, o.u0]); at = o.u1; } out.push([at, e]); return out; };
  for (const [a, e] of gaps(openings.front, -x, x)) plate('Concrete plinth (by others)', a, e, -yw, -yw + w, zSlab, zV);
  for (const [a, e] of gaps(openings.rear, -x, x)) plate('Concrete plinth (by others)', a, e, yw - w, yw, zSlab, zV);
  for (const [a, e] of gaps(openings.left, -yw + w, yw - w)) plate('Concrete plinth (by others)', -x, -x + w, a, e, zSlab, zV);
  for (const [a, e] of gaps(openings.right, -yw + w, yw - w)) plate('Concrete plinth (by others)', x - w, x, a, e, zSlab, zV);
}
