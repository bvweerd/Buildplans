// Hen house – night house: walls of lying boards on the inside of the posts (front and rear wall over the posts, side walls between
// them on corner blocks), a strip of mesh at the top of front and rear wall for ventilation, the door at the rear for cleaning
// and collecting eggs, nests against the right wall and perches on supports.
import { distributeBoards, screwsAcross } from '../../blocks/distribute.js';
import { axes } from '../../blocks/basis.js';
import { framedDoor } from '../../blocks/door.js';
import { doorTrim } from '../../blocks/doorTrim.js';
import { clip } from '../../core/geo.js';
import { mesh } from './substructure.js';

/** @typedef {import('./index.js').Hok} Hok */

const DOOR = 500, OVERLAY = 30, NEST = 300, NEST_DEEP = 300, NEST_FRONT = 300, NEST_SLOPE = 40;

/**
 * Walls: boards 28 × 120 with a 2 mm gap. Front and rear wall lie against the inside of the posts and run to their outside; the side
 * walls lie between them against the posts and are screwed to a corner block 45 × 45 in the corners (from the inside). In front and
 * at the rear a strip of 100 mm stays open for mesh (ventilation above the perches, without draught on the hens).
 * @param {Hok} c
 */
export function walls(c) {
  const { b, h, P, tw, zv, He, vent } = c;
  const yF = -h + P, yB = h - P, xw = h - P;                            // inside of the posts
  // rear door: so far to the left that the nests (rear right) stay clear of it
  const xd1 = Math.min(DOOR / 2, xw - tw - NEST_DEEP - 125), xd0 = xd1 - DOOR;
  c.door = { xd0, xd1 };
  const rowsVA = distributeBoards(zv, He - vent, 120, 2, 60), rowsZ = distributeBoards(zv, He, 120, 2, 60);
  const cleats = [];
  b.begin('Walls', 'horizontal boards screwed from inside to the posts and corner blocks');
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const x0 = sx < 0 ? -xw + tw : xw - tw - 45, y0 = sy < 0 ? yF + tw : yB - tw - 45;
    cleats.push({ sx, sy, x0, y0 });
    b.block({ name: 'Corner block', section: '45x45', min: [x0, y0, zv], max: [x0 + 45, y0 + 45, He], remark: 'in the corner: the side wall is screwed to it from inside' });
  }
  for (const sy of [-1, 1]) {
    const yw = sy < 0 ? yF : yB - tw, yBin = sy < 0 ? yF + tw : yB - tw;
    const pieces = sy < 0 ? [[-h, h]] : [[-h, xd0], [xd1, h]];
    for (const r of rowsVA) for (const [xa, xc] of pieces) {
      const zm = (r.a0 + r.a1) / 2;
      b.block({ name: sy < 0 ? 'Front wall board' : 'Back wall board', section: '28x120', rip: r.rip, ripCuts: 1, min: [xa, yw, r.a0], max: [xc, yw + tw, r.a1], remark: 'to the outside of the posts' });
      for (const k of c.corners.filter((q) => q.sy === sy && q.cx > xa && q.cx < xc)) b.screw({ pair: true, pos: [k.cx, yBin, zm], dir: [0, sy, 0], through: tw, receive: P, insertion: 40, type: 'structuralScrew5', label: 'wall board–post (from inside)' });
      for (const k of cleats.filter((q) => q.sy === sy && q.x0 > xa && q.x0 + 45 < xc)) for (const z of screwsAcross(r.a0, r.a1)) b.screw({ pos: [k.x0 + 22.5, sy < 0 ? k.y0 + 45 : k.y0, z], dir: [0, sy, 0], through: 45, receive: tw, insertion: 20, type: 'structuralScrew5', label: 'corner block–wall board (from inside)' });
    }
  }
  for (const sx of [-1, 1]) {
    const xp0 = sx < 0 ? -xw : xw - tw;
    for (const r of rowsZ) {
      const zm = (r.a0 + r.a1) / 2;
      b.block({ name: 'Side wall board', section: '28x120', rip: r.rip, ripCuts: 1, min: [xp0, yF + tw, r.a0], max: [xp0 + tw, yB - tw, r.a1], remark: 'between front and back wall' });
      for (const k of cleats.filter((q) => q.sx === sx)) b.screw({ pair: true, pos: [sx < 0 ? k.x0 + 45 : k.x0, k.y0 + 22.5, zm], dir: [sx, 0, 0], through: 45, receive: tw, insertion: 20, type: 'structuralScrew5', label: 'corner block–wall board (from inside)' });
    }
  }
  // door studs next to the door, behind the wall boards (for the hinges and the hasp)
  for (const x0 of [xd0 - 45, xd1]) {
    b.block({ name: 'Wall door post', section: '45x70', min: [x0, yB - tw - 70, zv], max: [x0 + 45, yB - tw, He], remark: 'the wall boards and the hinges are fixed to it' });
    for (const r of rowsVA) for (const z of screwsAcross(r.a0, r.a1)) b.screw({ pos: [x0 + 22.5, yB - tw - 70, z], dir: [0, 1, 0], through: 70, receive: tw, insertion: 20, type: 'structuralScrew5', label: 'door stile–wall board (from inside)' });
  }
  b.end();
  // ventilation mesh at the top of front and rear wall (outside), at the rear across above the door
  const zg = He - vent;
  mesh(b, 'Ventilation mesh', [[-xw, yF - 1, zg], [xw, yF - 1, zg], [xw, yF - 1, He], [-xw, yF - 1, He]]);
  mesh(b, 'Ventilation mesh', [[-xw, yB, zg], [xw, yB, zg], [xw, yB, He], [-xw, yB, He]]);
  b.article('chickenWire', Math.ceil((4 * xw * vent) / 1e5) / 10, 'ventilation strip at the top of the front and back walls');
}

/**
 * Rear door (Z door with the frame inside, upright boards 22 × 95): for cleaning and collecting eggs. Hinges on the left on the wall
 * boards with the door stud behind them, on the right a hasp with padlock eye.
 * @param {Hok} c
 */
export function backDoor(c) {
  const { b, h, P, zv, He } = c, { xd0, xd1 } = c.door, yB = h - P;
  const A = axes(b, { o: [0, yB, 0], u: [1, 0, 0], v: [0, -1, 0] });
  const z0 = zv + 10, z1 = He - c.vent - 10, u0 = xd0 - OVERLAY, u1 = xd1 + OVERLAY;
  b.begin('Trim beside the opening', 'as thick as the door, screwed from inside');
  for (const [a, e] of [[u0 - 98, u0 - 3], [u1 + 3, u1 + 98]]) doorTrim(A, { u0: a, u1: e, z0, z1, wall: c.tw, heights: Array.from({ length: 5 }, (_, i) => z0 + 50 + (i * (z1 - z0 - 100)) / 4) });
  b.end();
  b.begin('Door', 'overlay door with the frame on the inside (in the opening), T-hinges left, hasp right');
  const boards = distributeBoards(u0, u1, 95, 2, 40).map((r) => /** @type {[number, number]} */ ([r.a0, r.a1]));
  framedDoor(A, { u0, u1, z0, z1, v: 0, size: '22x95', boards, casing: 'inside', casingU: [xd0 + 3, xd1 - 3], casingZ: [z0 + 10, z1 - 10], hingeLeft: true, hingeExplanation: 'on the rails; short leaf on the trim beside the door' });
  b.hardware({ id: 'hasp', pos: [u1 - 20, yB + 22, (z0 + z1) / 2], n: [0, 1, 0], as: [1, 0, 0], size: [120, 40, 4], label: 'hasp', explanation: 'with a padlock or snap hook (marten, fox)' });
  b.end();
}

/**
 * Nests against the right wall, at the rear (reached through the door): partitions of lying boards 22 × 120 with a sloping top (40°, so
 * no hen sits on it), a front board 22 × 95 that keeps the nesting material in, and a sloping roof of boards. Inside 300 × 300
 * per nest.
 * @param {Hok} c
 */
export function nestBoxes(c) {
  const { b, p, h, P, tw, zv } = c;
  const xw = h - P, xn1 = xw - tw, xn0 = xn1 - NEST_DEEP, ts = 22;
  const yTop = xw - tw - 45, yMin = -xw + tw + 45 + 5;
  const space = Math.floor((yTop - yMin - ts) / (NEST + ts));
  let n = p.nestBoxes;
  if (n > space) { b.adjusted(`${space} nest boxes fit against the side wall: ${space} used.`); n = space; }
  c.nNest = n;
  const tan = Math.tan((NEST_SLOPE * Math.PI) / 180), zf = zv + NEST_FRONT;
  const roofZ = (x) => zf + (x - xn0) * tan;                             // underside of the nest roof
  const zMax = roofZ(xn1);
  b.begin('Nest boxes', `${n} nests of 300 × 300, sloping roof, front board`);
  const yPartition = Array.from({ length: n + 1 }, (_, k) => yTop - k * (NEST + ts));      // rear side (+y) of partition k
  const rows = distributeBoards(zv, zMax, 120, 0, 40);
  for (const y1 of yPartition) {
    for (const r of rows) {
      const poly = clip([[xn0, r.a0], [xn1, r.a0], [xn1, r.a1], [xn0, r.a1]], [-tan, 1], zf - xn0 * tan);
      if (poly.length < 3) continue;
      const zs = poly.map((q) => q[1]), tall = Math.max(...zs) - r.a0;
      if (tall < 15) continue;
      b.part({ name: 'Nest box divider', section: '22x120', rip: tall < 119.99 ? tall : undefined, ripCuts: 1, poly: poly.map(([x, z]) => [x, y1 - ts, z]), n: [0, 1, 0], as: [1, 0, 0], length: NEST_DEEP, remark: poly.length > 4 || Math.max(...zs) > r.a1 - 0.5 ? undefined : 'top sloped 40°' });
      const zm = r.a0 + Math.min(tall, 120) / 2;
      b.screw({ pair: true, pos: [xw, y1 - ts / 2, zm], dir: [-1, 0, 0], through: tw, receive: NEST_DEEP, insertion: 40, type: 'structuralScrew5', label: 'side panel–divider (from outside)' });
    }
  }
  const yBottomZ = yPartition[n] - ts;
  b.block({ name: 'Nest box front board', section: '22x95', min: [xn0 - ts, yBottomZ, zv], max: [xn0, yTop, zv + 95], remark: 'holds the nesting material in; round over the top' });
  for (const y1 of yPartition) for (const z of [26, 68]) b.screw({ pos: [xn0 - ts, y1 - ts / 2, zv + z], dir: [1, 0, 0], through: ts, receive: NEST_DEEP, insertion: 35, type: 'deckScrew', label: 'front board–divider' });
  // nest roof: boards along y on the sloping top of the partitions, 50 mm overhang in front
  const a = Math.atan(tan), ca = Math.cos(a), sa = Math.sin(a), nn = [-sa, 0, ca];
  const xs = xn0 - ts - 30, L = (xn1 - xs) / ca;
  const R = (s, y, hh = 0) => [xs + s * ca + hh * nn[0], y, roofZ(xs) + s * sa + hh * nn[2]];
  for (const r of distributeBoards(0, L, 120, 2, 40)) {
    b.part({ name: 'Nest box roof', section: '22x120', rip: r.rip, ripCuts: 1, poly: [R(r.a0, yBottomZ), R(r.a0, yTop), R(r.a1, yTop), R(r.a1, yBottomZ)], n: nn, as: [0, 1, 0], length: yTop - yBottomZ, remark: 'sloping 40°: no place to perch' });
    // over the partitions: from xn0 to xn1 (along the slope). Both screws of a crossing in the same board of the partition (its boards
    // lie on top of each other, `rows`), so the longest stretch above one board counts; the screw leans, its point stays short of the side wall
    const o0 = Math.max(r.a0, (xn0 - xs) / ca) + 6, o1 = Math.min(r.a1 - 6, (xn1 - 4 - 30 * sa - xs) / ca);
    const under = rows.map((q) => [Math.max(o0, (q.a0 + 33 * ca + 2 - roofZ(xs)) / sa), Math.min(o1, (q.a1 - 3 - roofZ(xs)) / sa)]);
    const [u0, u1] = under.reduce((m, u) => (u[1] - u[0] > m[1] - m[0] ? u : m), [0, 0]), len = u1 - u0;
    const ss = len >= 40 ? [u0 + len / 4, u1 - len / 4] : len >= 18 ? [u0, u1] : len > 0 ? [(u0 + u1) / 2] : [];
    for (const sm of ss) for (const y1 of yPartition) b.screw({ pos: R(sm, y1 - ts / 2, ts), dir: [sa, 0, -ca], through: ts, receive: 120, insertion: 30, type: 'deckScrew', label: 'roof–divider' });
  }
  b.end();
  c.nest = { xn0, xn1, yBottomZ, yTop, zMax };
}

/**
 * Two perches 45 × 45 (rounded, removable for cleaning), 300 mm apart, higher than the nests, on supports 28 × 70 against the side walls.
 * @param {Hok} c
 */
export function perches(c) {
  const { b, h, P, tw, zv } = c;
  const xw = h - P - tw, zp = Math.max(zv + 660, c.nest.zMax + 22 / Math.cos((NEST_SLOPE * Math.PI) / 180) + 80);
  const ys = [-h + P + tw + 250, -h + P + tw + 550];
  b.begin('Perches', 'two perches on supports against the side walls');
  for (const sx of [-1, 1]) {
    const x0 = sx < 0 ? -xw : xw - tw;
    b.block({ name: 'Perch support', section: '28x70', min: [x0, ys[0] - 80, zp - 70], max: [x0 + tw, ys[1] + 125, zp], remark: 'against the side wall' });
    for (const y of [ys[0] - 40, (ys[0] + ys[1]) / 2 + 22, ys[1] + 85]) b.screw({ pos: [sx * (h - P), y, zp - 35], dir: [-sx, 0, 0], through: tw, receive: tw, insertion: 22, type: 'deckScrew', label: 'side panel–support (from outside)' });
  }
  for (const y of ys) b.block({ name: 'Perch', section: '45x45', min: [-xw + 2, y, zp], max: [xw - 2, y + 45, zp + 45], loose: 'lies on the bearers, removable for cleaning', remark: 'round the edges (r 10)' });
  b.end();
  c.perchL = 2 * xw - 4;
}
