// Hen house – substructure: posts on footings, floor of the night house (beams bolted to the posts, joists between them, trimming for
// the hatch), the hatch with the ramp to the run, and the run of aviary mesh.
import { distributeBoards, screwsAcross } from '../../blocks/distribute.js';
import { axes } from '../../blocks/basis.js';
import { lid, gripHole, hinge } from '../../blocks/lid.js';
import { framedPanelDoor } from '../../blocks/door.js';

/** @typedef {import('./index.js').Hok} Hok */

/** Posts 95 × 95 in a post base on a concrete footing, up to the wall plates. @param {Hok} c */
export function posts(c) {
  const { b, h, P, He } = c;
  c.corners = [];
  for (const sy of [-1, 1]) for (const sx of [-1, 1]) {
    const cx = sx * (h - P / 2), cy = sy * (h - P / 2);
    c.corners.push({ sx, sy, cx, cy });
    b.block({ name: 'Post', section: '95x95', min: [cx - P / 2, cy - P / 2, 0], max: [cx + P / 2, cy + P / 2, He], remark: 'in a post base on the concrete footing; above the wall plate' });
    b.hardware({ id: 'postShoe96', pos: [cx, cy, 0], n: [0, 0, -1], as: [1, 0, 0], size: [95, 95, 6], colour: '#555', label: 'post base', explanation: 'with the anchor rod in the wet concrete footing, post 50 mm above ground' });
  }
}

/**
 * Floor: beams 45 × 145 front and rear against the inside of the posts (2 carriage bolts M10 per post), joists 45 × 145 between them
 * (≤ 600 centres, T-joint with screws ≤ 100), trimming (two joists and a trimmer) for the hatch, and floor boards 28 × 120
 * with a 2 mm gap, screwed from above.
 * @param {Hok} c
 */
export function floor(c) {
  const { b, h, P, zb, zv } = c;
  const yF = -h + P, yB = h - P, z0 = zb - 145, zm = zb - 72.5;
  b.begin('Floor', 'floor beams bolted to the posts, joists between, trimming for the hatch, floor boards');
  for (const [y0, sy] of /** @type {[number, number][]} */ ([[yF, -1], [yB - 45, 1]])) {
    b.block({ name: 'Floor beam', section: '45x145', min: [-h, y0, z0], max: [h, y0 + 45, zb], remark: 'against the inside of the posts, 2 carriage bolts per post' });
    for (const k of c.corners.filter((q) => q.sy === sy)) for (const z of [zb - 40, z0 + 40]) b.bolt({ pos: [k.cx, sy * h, z], dir: [0, -sy, 0], clamp: P + 45, d: 10, label: 'post–floor joist' });
  }
  // joists: against the sides, two trimmers next to the hatch (rear left), the rest ≤ 600 centres
  const xo0 = -h + P + 45 + 60, xo1 = xo0 + 300;
  const xs = [-h + P, xo0 - 45, xo1];
  const end = h - P - 45, nBetw = Math.max(0, Math.ceil((end - xo1) / 600) - 1);
  for (let i = 1; i <= nBetw; i++) xs.push(xo1 + (i * (end - xo1)) / (nBetw + 1));
  xs.push(end);
  const isTrimmer = (/** @type {number} */ x) => x === xo0 - 45 || x === xo1;
  // hatch: three boards wide, as far to the rear as the hinge lath allows (the ramp runs to the front)
  const rows = distributeBoards(yF, yB, 120, 2, 60);
  let i0 = rows.length - 4;
  while (i0 > 1 && rows[i0 + 2].a1 + 83 > yB - 28 - 70 - 5) i0--;   // hinge lath clear of rear wall and door studs
  const yo0 = rows[i0].a0, yo1 = rows[i0 + 2].a1;
  const header = () => {
    b.block({ name: 'Header', section: '45x145', min: [xo0, yo1, z0], max: [xo1, yo1 + 45, zb], remark: 'between the trimmers, behind the hatch; carries the ramp' });
    for (const [x, d] of [[xo0 - 45, 1], [xo1 + 45, -1]]) b.screw({ pair: true, pos: [x, yo1 + 22.5, zm], dir: [d, 0, 0], through: 45, receive: 300, insertion: 55, type: 'structuralScrew5', label: 'trimmer–header' });
  };
  // the trimmers and the header between them first: 15 mm beside the outer joist no drill fits any more
  for (const [i, x] of [...xs].sort((p, q) => Number(isTrimmer(q)) - Number(isTrimmer(p))).entries()) {
    if (i === 2) header();
    b.block({ name: isTrimmer(x) ? 'Hatch trimmer' : 'Floor joist', section: '45x145', min: [x, yF + 45, z0], max: [x + 45, yB - 45, zb], remark: x === xo0 - 45 || x === xo1 ? 'trimmer beside the hatch' : undefined });
    for (const [y, d] of [[yF, 1], [yB, -1]]) b.screw({ pair: true, pos: [x + 22.5, y, zm], dir: [0, d, 0], through: 45, receive: 2 * h, insertion: 55, type: 'structuralScrew5', label: 'floor joist–joist' });
  }
  for (const [i, r] of rows.entries()) {
    const pieces = i >= i0 && i <= i0 + 2 ? [[-h + P, xo0], [xo1, h - P]] : [[-h + P, h - P]];
    for (const [xa, xc] of pieces) {
      b.block({ name: 'Floor board', section: '28x120', rip: r.rip, ripCuts: 1, min: [xa, r.a0, zb], max: [xc, r.a1, zv], remark: '2 mm gap' });
      const ym = (Math.max(r.a0, yF + 45) + Math.min(r.a1, yB - 45)) / 2;   // middle of the piece above the joists
      for (const x of xs) if (x >= xa - 1 && x + 45 <= xc + 1) b.screw({ pair: true, pos: [x + 22.5, ym, zv], dir: [0, 0, -1], through: 28, receive: 145, insertion: 40, type: 'deckScrew', label: 'floor board–beam' });
    }
  }
  b.end();
  c.hatch = { xo0, xo1, yo0, yo1 };
  c.floorX = xs;
}

/**
 * Hatch in the floor (on the floor, ledges in the opening, hinges on a lath behind it) and the ramp: two boards 28 × 145 with rungs
 * 28 × 45, at the top on a ledger against the trimmer, at the bottom on a tile.
 * @param {Hok} c
 */
export function hatchAndRamp(c) {
  const { b, h, P, zb, zv } = c, { xo0, xo1, yo0, yo1 } = c.hatch;
  const A = axes(b);
  const leafId = b.begin('Hatch', 'boards on two battens that drop into the opening');
  lid(A, { name: 'Hatch board', size: '28x120', s: [xo0 - 20, xo1 + 20], boards: distributeBoards(yo0 - 20, yo1 + 10, 120, 2, 60), surface: zv, ledges: [xo0 + 10, xo1 - 55], kv: [yo0 + 5, yo1 - 5], ledgeName: 'Hatch batten', ledgeSize: '28x45', flat: true, outside: true, extra: { remark: 'overlaps the opening by 20 mm; round the edges' } });
  gripHole(A, { pos: [(xo0 + xo1) / 2, yo0 + 40, zv + 28], L: 28, double: false });
  b.end();
  b.begin('Hinge batten on the floor', 'behind the opening; the hinges of the hatch lie on it');
  b.block({ name: 'Hatch hinge batten', section: '28x70', min: [xo0 - 20, yo1 + 13, zv], max: [xo1 + 20, yo1 + 83, zv + 28], remark: 'level with the hatch: the hinges lie flat' });
  for (const x of [xo0 - 10, xo1 + 10]) for (const y of screwsAcross(yo1 + 13, yo1 + 83)) b.screw({ pos: [x, y, zv + 28], dir: [0, 0, -1], through: 28, receive: 28 + 145, insertion: 50, type: 'structuralScrew5', label: 'hinge batten–floor (into the joist)' });
  for (const x of [xo0 + 50, xo1 - 50]) hinge(b, { kind: 'hinge75', pos: [x, yo1 + 11.5, zv + 28], n: [0, 0, 1], as: [0, 1, 0], hingeAxis: [1, 0, 0], group: 'hatch', leafId, explanation: 'hatch in the floor (opens upwards)' });
  b.end();

  // ramp: underside rests on the front upper edge C of the ledger, slope ≥ 30°, foot inside the run
  const tp = 28, sTop = 30;
  let a = (30 * Math.PI) / 180;
  const zl0 = (q) => zb - 35 - sTop * Math.sin(q) - tp * Math.cos(q);         // highest point 35 mm below the floor beams
  const yC = yo1 - 45, space = yC - (-h + P + 80);
  for (let k = 0; k < 3; k++) a = Math.max((30 * Math.PI) / 180, Math.atan(zl0(a) / space));
  const zl = zl0(a), ca = Math.cos(a), sa = Math.sin(a), nn = [0, -sa, ca], as = [0, ca, sa];
  if (a > (45 * Math.PI) / 180) b.message('warning', 'The ramp becomes steeper than 45°: choose a lower floor or a larger coop.');
  const Q = (s, x, hh = 0) => [x, yC + s * ca + hh * nn[1], zl + s * sa + hh * nn[2]];
  const sBottomZ = -zl / sa, xa = xo0 + 5, xc = xo1 - 5, xm = (xa + xc) / 2;
  b.begin('Ramp', 'two boards with cleats, at the top on a ledger against the header');
  b.block({ name: 'Ramp ledger', section: '45x45', min: [xa, yC, zl - 45], max: [xc, yo1, zl], remark: 'against the header' });
  for (const x of [xa + 40, xm, xc - 40]) b.screw({ pos: [x, yC, zl - 22.5], dir: [0, 1, 0], through: 45, receive: 45, insertion: 40, type: 'structuralScrew5', label: 'support batten–header' });
  for (const [x0, x1] of [[xa, xm], [xm, xc]]) {
    b.part({ name: 'Ramp', section: '28x145', rip: x1 - x0 < 144.99 ? x1 - x0 : undefined, ripCuts: 1, poly: [Q(sBottomZ, x0), Q(sTop, x0), Q(sTop, x1), Q(sBottomZ, x1)], n: nn, as, length: sTop - sBottomZ, remark: 'bottom on a tile' });
    b.screw({ pair: true, pos: Q(0, (x0 + x1) / 2, tp), dir: [0, sa, -ca], through: tp, receive: 45, insertion: 35, type: 'structuralScrew5', label: 'ramp–support batten' });
  }
  for (let s = sBottomZ + 120; s < sTop - 60; s += 150) {
    b.part({ name: 'Ramp cleat', section: '28x45', poly: [Q(s, xa, tp), Q(s + 45, xa, tp), Q(s + 45, xc, tp), Q(s, xc, tp)], n: nn, as: [1, 0, 0], length: xc - xa });
    for (const x of [...screwsAcross(xa, xm), ...screwsAcross(xm, xc)]) b.screw({ pos: Q(s + 22.5, x, 2 * tp), dir: [0, sa, -ca], through: tp, receive: tp, insertion: 20, type: 'deckScrew', label: 'rung–ramp' });
  }
  b.end();
}

/**
 * Run under the house: ground rails 45 × 95 on edge against the posts, aviary mesh 13 × 13 on the outside of ground rails and floor
 * beams, a mesh door (frame 45 × 70) between two studs in front, and a strip of mesh 400 mm wide flat on the ground all round
 * against digging.
 * @param {Hok} c
 */
export function run(c) {
  const { b, h, P, zb } = c;
  const yF = -h + P, yB = h - P, zr = zb - 145, hr = 95;
  b.begin('Run', 'ground rails, run posts and aviary mesh under the coop');
  for (const [y0, sy] of /** @type {[number, number][]} */ ([[yF, -1], [yB - 45, 1]])) {
    b.block({ name: 'Ground rail', section: '45x95', min: [-h, y0, 0], max: [h, y0 + 45, hr], remark: 'on edge, against the inside of the posts' });
    for (const k of c.corners.filter((q) => q.sy === sy)) b.bolt({ pos: [k.cx, sy * h, hr / 2], dir: [0, -sy, 0], clamp: P + 45, d: 10, label: 'post–ground rail' });
  }
  for (const x0 of [-h + P, h - P - 45]) {
    b.block({ name: 'Side ground rail', section: '45x95', min: [x0, yF + 45, 0], max: [x0 + 45, yB - 45, hr], remark: 'between the front and back ground rails' });
    for (const [y, d] of [[yF, 1], [yB, -1]]) b.screw({ pair: true, pos: [x0 + 22.5, y, hr / 2], dir: [0, d, 0], through: 45, receive: 2 * h, insertion: 55, type: 'structuralScrew5', label: 'ground rail–ground rail' });
  }
  const xd0 = -300, xd1 = 300;
  for (const x0 of [xd0 - 70, xd1]) {
    b.block({ name: 'Run post', section: '45x70', min: [x0, yF, hr], max: [x0 + 70, yF + 45, zr], remark: 'between ground rail and floor beam' });
    // at an angle from the front: the floor is closed above it and the ground rail lies on the ground
    for (const dx of [16, 54]) for (const [z, d] of [[hr, -1], [zr, 1]]) b.screw({ pos: [x0 + dx, yF, z - d * 40], dir: [0, 0.5, d * 0.866], through: 46, receive: 90, insertion: 34, type: 'structuralScrew5', label: d < 0 ? 'run post–ground rail (at an angle)' : 'run post–floor joist (at an angle)' });
  }
  b.end();
  // mesh door: overlay door on the outside, 20 mm over the studs, which are its stop
  const A = axes(b), zd0 = hr + 5, zd1 = zr - 5, u0 = xd0 - 20, u1 = xd1 + 20, yd = yF - 45;
  b.begin('Battens beside the opening', 'beside the mesh door, as thick as the door: for the hinges and the hasp');
  for (const s of [-1, 1]) {
    const a = s < 0 ? u0 - 75 : u1 + 5, x = s < 0 ? xd0 - 47 : xd1 + 47, n = Math.ceil((zd1 - zd0 - 100) / 300);
    b.block({ name: 'Door batten', section: '45x70', min: [a, yd, zd0], max: [a + 70, yF, zd1], remark: 'as thick as the door, over the mesh' });
    for (let i = 0; i <= n; i++) b.screw({ pos: [x + (i % 2 ? 10 : -10), yF + 45, zd0 + 50 + (i * (zd1 - zd0 - 100)) / n], dir: [0, -1, 0], through: 45, receive: 45, insertion: 35, type: 'structuralScrew5', label: 'run post–door batten (from inside)' });
  }
  b.end();
  b.begin('Mesh door', '45 × 70 frame with braces, aviary mesh on the outside, 20 mm over the run posts');
  const { rails } = framedPanelDoor(A, { u0, u1, z0: zd0, z1: zd1, v: yd, size: '45x70' });
  for (const [r0, r1] of rails) b.hardware({ id: 'teeHinge', pos: [u0 + 150, yd, (r0 + r1) / 2], n: [0, -1, 0], as: [1, 0, 0], hingeAxis: [0, 0, 1], pin: [u0, yd, (r0 + r1) / 2], size: [300, 40, 3], label: 'T-hinge', explanation: 'mesh door: short leaf on the batten beside it' });
  b.hardware({ id: 'hasp', pos: [u1 - 20, yd, (zd0 + zd1) / 2], n: [0, -1, 0], as: [1, 0, 0], size: [120, 40, 4], label: 'hasp', explanation: 'mesh door closed (with a carabiner: foxes and raccoons open a loose bolt)' });
  mesh(b, 'Mesh door netting', [[u0, yd - 1, zd0], [u1, yd - 1, zd0], [u1, yd - 1, zd1], [u0, yd - 1, zd1]]);
  b.end();
  // mesh all round (outside of ground rails and floor beams) and the digging strip
  const vl = [[-h + P, xd0 - 70], [xd1 + 70, h - P]];
  for (const [x0, x1] of vl) mesh(b, 'Mesh run', [[x0, yF - 1, 0], [x1, yF - 1, 0], [x1, yF - 1, zb], [x0, yF - 1, zb]]);
  mesh(b, 'Mesh run', [[-h + P, yB, 0], [h - P, yB, 0], [h - P, yB, zb], [-h + P, yB, zb]]);
  for (const x of [-h + P - 1, h - P]) mesh(b, 'Mesh run', [[x, yF, 0], [x, yB, 0], [x, yB, zb], [x, yF, zb]]);
  const R = h + 400;
  mesh(b, 'Dig guard (mesh flat on the ground)', [[-R, -R, -2], [R, -R, -2], [R, R, -2], [-R, R, -2]]);
  const m2 = (4 * (2 * h - 2 * P) * zb + (xd1 - xd0 + 80) * (zd1 - zd0) + 4 * (2 * h + 400) * 400) / 1e6;
  b.article('chickenWire', Math.ceil(m2 * 1.1 * 10) / 10, 'run, mesh door and dig guard (10 % overlap)');
  b.article('meshStaples', 2, 'staple the mesh to the wood every 100 mm');
}

/** Mesh as cladding (only in 3D and on the drawing; the material comes through b.article). @param {any} b @param {string} name @param {number[][]} poly */
export function mesh(b, name, poly) {
  const e1 = poly[1].map((v, i) => v - poly[0][i]), e2 = poly[2].map((v, i) => v - poly[1][i]);
  const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = Math.hypot(...n);
  const le = Math.hypot(...e1);
  b.cladding({ name, poly, n: n.map((v) => v / l), as: e1.map((v) => v / le), t: 1, colour: '#8c9196', kg: 0.5, seeThrough: 0.6 });
}
