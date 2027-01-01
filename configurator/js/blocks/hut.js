// Small animal house with a lean-to roof (dog house, duck house, cat house): four walls of a 45 × 45 frame with upright
// tongue-and-groove boards on a raised floor, high at the front (−y), low at the rear; and a roof in one piece that lifts off.
// k holds what both need: b, X, Y (outside of the frame), zF (top of the floor), zr(y) (underside of the roof boards) and
// ta, ca, sa (tangent, cosine and sine of the roof pitch).
import { axes, bevelledSurface, distribution } from './basis.js';
import { screwType } from './parameters.js';
import { dripEdge, roofArticles, roofCovering } from './roof.js';
import { FLOOR_BOARD as TB } from './raisedFloor.js';
import { smallFrame, studs, uprightBoards } from './smallWall.js';

const S = 45, KV = { groups: ['structural'] }, PANEL = { groups: ['panel'] };
const CLAD = { size: '20x120', z0: 82 };

/**
 * Front and rear wall with their openings, and two ends under the slope of the roof.
 * frontAt: stud positions of the front wall; frontOpenings / rearOpenings: see smallFrame; vent: the front boards stop this far
 * below the roof, on a rail between the studs (the design closes the strip with mesh).
 * inner: makes what is screwed on through the outside of the frames (an inner wall).
 * First the four frames, then the boards: those of the front and rear wall lie over the corner screws and the edges of the end boards.
 * Returns the frame heights zFt (front) and zBt (rear) and the studs of both walls.
 */
export function hutWalls(k, { frontAt = studs(-k.X, k.X, 700), frontOpenings = [], rearOpenings = [], vent = 0, rearExplanation = 'frame 45 × 45, screwed on the floor', inner = undefined }) {
  const { b, X, Y, zF, zr, ta } = k;
  const zFt = zr(-Y + S), zBt = zr(Y);                          // top of the front and rear frame
  b.begin('Front wall', 'frame 45 × 45 with the opening, screwed on the floor');
  const AF = axes(b, { o: [0, -Y, 0], u: [1, 0, 0], v: [0, 1, 0] });
  const front = smallFrame(AF, { u0: -X, u1: X, z0: zF, z1: zFt, at: frontAt, openings: frontOpenings, headerH: 45, floor: 90 }).main;
  if (vent) {
    const zt = zr(-Y) - vent;
    front.slice(1).forEach((u, i) => {
      const p = front[i] + S;
      if (u - p < 40) return;
      AF.block('Vent rail', '45x45', [p, 0, zt - S], [u, S, zt], KV);
      for (const [e, d] of [[p - S, 1], [u + S, -1]]) for (const dz of [-10, 10]) AF.screw([e, S / 2 + dz / 2, zt - S / 2 + dz], [d, 0, 0], { through: S, receive: u - p, insertion: 50, type: 'structuralScrew5', label: 'stud–vent rail' });
    });
  }
  b.end();
  b.begin('Rear wall', rearExplanation);
  const AB = axes(b, { o: [0, Y, 0], u: [-1, 0, 0], v: [0, -1, 0] });
  const rear = smallFrame(AB, { u0: -X, u1: X, z0: zF, z1: zBt, at: studs(-X, X, 700), openings: rearOpenings, headerH: 45, floor: 90 }).main;
  b.end();
  for (const s of [1, -1]) endWall(k, s, zFt, zBt);
  inner?.();
  b.begin('Wall boards', 'upright, screwed from the inside; the two ends first, then the front and the rear over their edges');
  for (const s of [1, -1]) uprightBoards(axes(b, { o: [s * X, 0, 0], u: [0, 1, 0], v: [-s, 0, 0] }), { ...CLAD, u0: -Y, u1: Y, top: zr, under: S / k.ca });
  uprightBoards(AF, { ...CLAD, u0: -X - TB, u1: X + TB, top: () => zr(-Y) - vent, openings: frontOpenings, boardsMeet: true });
  uprightBoards(AB, { ...CLAD, u0: -X - TB, u1: X + TB, top: () => zr(Y + TB), openings: rearOpenings, boardsMeet: true });
  b.end();
  return { zFt, zBt, front: /** @type {number[]} */ (front), rear: /** @type {number[]} */ (rear) };
}

/** Frame of one end: bottom rail and sloping top rail between front and rear wall. */
function endWall(k, s, zFt, zBt) {
  const { b, X, Y, zF, zr, ta } = k;
  b.begin('End wall', 'bottom rail and sloping top rail between front and rear wall');
  const x0 = s > 0 ? X - S : -X, yi = Y - S, h = S / k.ca;
  b.block({ name: 'Bottom rail', section: '45x45', ...KV, min: [x0, -yi, zF], max: [x0 + S, yi, zF + S] });
  b.part({ name: 'Sloping top rail', section: '45x45', ...KV, poly: [[x0, -yi, zr(-yi) - h], [x0, yi, zr(yi) - h], [x0, yi, zr(yi)], [x0, -yi, zr(-yi)]], n: [1, 0, 0], as: [0, k.ca, -k.sa], length: (2 * yi) / k.ca + S * ta, angleA: k.slope, angleB: k.slope, remark: 'both ends plumb' });
  for (const e of [1, -1]) {
    for (const dz of [-10, 10]) b.screw({ pos: [x0 + 22.5 + dz, e * Y, zF + 22.5 + dz], dir: [0, -e, 0], through: S, receive: 200, insertion: 50, type: 'structuralScrew5', label: 'corner: front/rear wall–end wall' });
    const zc = zr(e * yi) - h / 2 - (e > 0 ? 3 : 0);
    for (const [dx, dz] of [[-12, -5], [4, 5]]) b.screw({ pos: [x0 + 22.5 + dx, e * Y, zc + dz], dir: [0, -e, 0], through: S, receive: 200, insertion: 50, type: 'structuralScrew5', label: 'corner: front/rear wall–sloping rail' });
  }
  // halfway a rail when the boards are long
  if (zFt - zF > 750) {
    const zn = (zF + zBt) / 2;
    b.block({ name: 'Nogging', section: '45x45', ...KV, min: [x0, -yi, zn], max: [x0 + S, yi, zn + S] });
    for (const e of [1, -1]) b.screw({ pos: [x0 + 22.5, e * Y, zn + 30], dir: [0, -e, 0], through: S, receive: 200, insertion: 50, type: 'structuralScrew5', label: 'stud–nogging' });
  }
  b.end();
}

/**
 * Roof in one piece: boards down the slope on two laths that grip round the walls, with roofing felt and drip edge.
 * inset: room between the end walls and the inner laths (a lining fits in it); extra(roof): more parts of the same assembly.
 * Returns { m2, L, x1, ya, ye, Q, n, d, inner (left side of the inner laths), sa0, sa1 (their ends along the slope) }.
 */
export function liftOffRoof(k, { inset = 6, extra = undefined } = {}) {
  const { b, X, Y, ca, sa, zr } = k;
  const front = 110, rear = 80, side = 70;
  const ya = -Y - TB - front, ye = Y + TB + rear, L = (ye - ya) / ca, d = [0, ca, -sa], n = [0, sa, ca];
  const Q = bevelledSurface([0, ya, zr(ya)], d, n), x1 = X + TB + side, sOf = (y) => (y - ya) / ca;
  b.begin('Lift-off roof', 'one piece: boards on laths outside the front and rear wall and inside the end walls');
  // laths under the boards, square to the slope, 4 mm clear of the walls
  const lath = (name, s0, x) => b.part({ name, section: '45x45', ...KV, poly: [Q(s0, -x, -S), Q(s0, x, -S), Q(s0 + S, x, -S), Q(s0 + S, -x, -S)], n, as: [1, 0, 0], length: 2 * x });
  const s1 = sOf(-Y - TB) - 4 - S, s2 = sOf(Y + TB) + 4 + S * (sa / ca);
  lath('Front roof lath', s1, x1 - 5); lath('Rear roof lath', s2, x1 - 5);
  const inner = [], sa0 = sOf(-Y + S) + 12, sa1 = sOf(Y - S) - 12;
  for (const s of [1, -1]) {
    const x0 = s > 0 ? X - S - inset - S : -X + S + inset;
    inner.push(x0);
    b.part({ name: 'Inner roof lath', section: '45x45', ...KV, poly: [Q(sa0, x0, -S), Q(sa0, x0 + S, -S), Q(sa1, x0 + S, -S), Q(sa1, x0, -S)], n, as: d, length: sa1 - sa0, remark: 'keeps the roof in place sideways' });
  }
  for (const q of distribution(-x1, x1, 120, 0, 'full')) {
    b.part({ name: 'Roof boarding (råspont)', section: '20x120', ...PANEL, works: true, rip: q.rip, ripCuts: q.rip ? 1 : 0, poly: [Q(0, q.a0), Q(0, q.a1), Q(L, q.a1), Q(L, q.a0)], n, as: d, length: L, remark: 'tongue and groove, down the slope' });
    const w = q.a1 - q.a0, lo = Math.max(q.a0, -x1 + 5) + 10, hi = Math.min(q.a1, x1 - 5) - 10;
    for (const s0 of [s1, s2]) for (const x of w >= 70 ? [lo + 8, hi - 8] : [(lo + hi) / 2]) b.screw({ pos: Q(s0 + S / 2, x, -S), dir: n, through: S, receive: TB, insertion: 13, type: screwType(58, true), label: 'roof lath–roof board (from below)' });
    for (const x0 of inner) {
      const a = Math.max(q.a0, x0) + 8, c = Math.min(q.a1, x0 + S) - 8;
      if (c - a >= 0) for (const f of [0.15, 0.5, 0.85]) b.screw({ pos: Q(sa0 + f * (sa1 - sa0), (a + c) / 2, -S), dir: n, through: S, receive: TB, insertion: 13, type: screwType(58, true), label: 'roof lath–roof board (from below)' });
    }
  }
  const m2 = (2 * x1 * L) / 1e6;
  roofCovering(b, Q, { kind: 'capSheet', s0: -5, s1: L + 5, x0: -x1 - 5, x1: x1 + 5, h: TB, n });
  roofArticles(b, 'capSheet', m2);
  dripEdge(b, Q, { s0: -5, s1: L + 5, x0: -x1 - 5, x1: x1 + 5, hTop: TB + 3, flap: 40, edges: ['begin', 'end', 'left', 'right'], dir: d });
  const roof = { m2, L, x1, ya, ye, Q, n, d, inner, sa0, sa1 };
  extra?.(roof);
  b.end();
  return roof;
}
