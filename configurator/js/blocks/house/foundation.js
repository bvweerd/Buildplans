// Foundations of the timber-framed buildings: joists on edge beams and footings, or a concrete slab with a raised plinth.
import { distribution } from '../basis.js';
import { besideJoint, lengths, spacing } from './common.js';

/** Foundation: edge beams on concrete footings, floor joists between them, floor boards on top; deep buildings get a middle beam. */
export function joistFloor(c) {
  const { b, L, X, tF, ts, yw, zB0, hV, TREATED, midBeam = false, joistSpacing = 600 } = c;
  b.begin('Foundation and joists', 'edge beams on concrete footings, floor joists between them');
  const x0 = -X + tF, x1 = X - tF;
  const xVB = spacing(x0, x1, ts, midBeam ? joistSpacing - ts : joistSpacing);   // positions of the floor joists
  const nP = Math.max(2, Math.ceil((L - 2 * tF) / 1500) + 1), xF = Array.from({ length: nP }, (_, i) => x0 + 100 + (i * (L - 2 * tF - 200)) / (nP - 1));
  for (const s of midBeam ? [-1, 0, 1] : [-1, 1]) {
    const y0 = s < 0 ? -yw : s > 0 ? yw - ts : -ts / 2, runs = lengths(x0, x1, xF);
    for (const [a, e] of runs) b.block({ name: s ? 'Edge beam' : 'Middle beam', section: `45x${hV}`, ...TREATED, min: [a, y0, zB0], max: [e, y0 + ts, zB0 + hV] });
    for (const x of xF) {
      b.cladding({ name: 'Concrete footing ø200', poly: [[x - 100, y0 + 22.5 - 100, 0], [x + 100, y0 + 22.5 - 100, 0], [x + 100, y0 + 22.5 + 100, 0], [x - 100, y0 + 22.5 + 100, 0]], n: [0, 0, 1], as: [1, 0, 0], t: zB0, colour: '#9a9a9a', kg: 0 });
      const joint = runs.length > 1 && Math.abs(x - runs[0][1]) < 1;
      for (const dx of joint ? [-60, 60] : [0]) b.angleBracket({ c: [x + dx, s <= 0 ? y0 + ts : y0, zB0], nA: [0, 0, 1], nB: [0, s <= 0 ? 1 : -1, 0], explanation: 'edge beam on the concrete footing (expansion bolt)' });
      if (joint) for (const [y, n] of s ? [[s < 0 ? y0 : y0 + ts, s]] : [[y0, -1]]) b.hardware({ id: 'nailPlate', pos: [x, y, zB0 + hV / 2], n: [0, n, 0], as: [1, 0, 0], size: [160, 100, 1.5], label: 'nail plate (joint in the beam)', explanation: 'joint in the edge beam, straight above a footing' });
    }
  }
  c.nP = nP;
  b.article('concreteFooting', (midBeam ? 3 : 2) * nP, 'footings under the edge beams, dug in below frost depth, on a base plate (size in the info)');
  // the joists of both halves lie side by side on the middle beam, so each can be screwed straight through it
  const halves = midBeam ? [[-yw + ts, -ts / 2, -1, 0], [ts / 2, yw - ts, 1, ts]] : [[-yw + ts, yw - ts, 0, 0]];
  const joists = [];
  for (const [i, x] of xVB.entries()) for (const [ya, ye, s0, shift] of halves) {
    const xj = x + (i === xVB.length - 1 ? -shift : shift);
    joists.push({ x: xj + 22.5, ya, ye });
    b.block({ name: 'Floor joist', section: `45x${hV}`, ...TREATED, min: [xj, ya, zB0], max: [xj + ts, ye, zB0 + hV] });
    for (const [y, dir] of s0 < 0 ? [[-yw, 1], [ts / 2, -1]] : s0 > 0 ? [[yw, -1], [-ts / 2, 1]] : [[-yw, 1], [yw, -1]]) for (const dz of [-35, 35]) b.screw({ pos: [xj + 22.5, y, zB0 + hV / 2 + dz], dir: [0, dir, 0], through: ts, receive: 100, insertion: 80, type: 'structuralScrew6', label: 'edge beam–floor joist' });
  }
  b.end();
  c.floorMid = floorBoards(c, joists);
  c.joistX = joists.map((j) => j.x);
}

/** Floor boards along x over the joists; returns the middles of the rows (the screws of the bottom rails go there). */
function floorBoards(c, joists) {
  const { b, X, tF, yw, hV, zV } = c, floorMid = [], xs = [...new Set(joists.map((j) => j.x))];
  for (const [row, q] of distribution(-yw, yw, 120, 4, 'full').entries()) {
    const ym = (q.a0 + q.a1) / 2, bw = q.a1 - q.a0;
    floorMid.push(ym);
    const under = joists.filter((j) => ym > j.ya - 23 && ym < j.ye + 23);
    for (const run of lengths(-X + tF, X - tF, xs.filter((x) => under.some((j) => j.x === x)), row)) {
      b.block({ name: 'Floorboard', section: '28x120', groups: ['deckingBoards', 'pressureTreated'], rip: q.rip, ripCuts: q.rip ? 1 : 0, min: [run[0], q.a0, zV - 28], max: [run[1], q.a1, zV] });
      for (const j of under) if (j.x > run[0] - 1 && j.x < run[1] + 1) for (const f of bw >= 70 ? [0.27, 0.73] : [0.5]) b.screw({ pos: [besideJoint(j.x, run), q.a0 + f * bw, zV], dir: [0, 0, -1], through: 28, receive: hV, insertion: 40, type: 'deckScrew', label: 'floor board–beam' });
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
