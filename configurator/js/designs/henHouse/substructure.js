// Kippenhok hooiberg – onderbouw: palen op poeren, vloer van het nachthok (balken tegen de palen gebout, balkjes
// ertussen, raveling voor het luik), het luik in de vloer met de loopplank naar de ren, en de ren van volièregaas.
import { distributeBoards } from '../../blocks/distribute.js';
import { axes } from '../../blocks/basis.js';
import { lid, gripHole, hinge } from '../../blocks/lid.js';
import { stileFrameDoor } from '../../blocks/door.js';

/** @typedef {import('./index.js').Hok} Hok */

/** Palen 95 × 95 in een paalvoet op een betonpoer, tot onder de muurplaten. @param {Hok} c */
export function posts(c) {
  const { b, h, P, He } = c;
  c.corners = [];
  for (const sy of [-1, 1]) for (const sx of [-1, 1]) {
    const cx = sx * (h - P / 2), cy = sy * (h - P / 2);
    c.corners.push({ sx, sy, cx, cy });
    b.block({ name: 'Post', section: '95x95', min: [cx - P / 2, cy - P / 2, 0], max: [cx + P / 2, cy + P / 2, He], remark: 'in a post base on the concrete footing; above the wall plate' });
    b.hardware({ id: 'postShoe96', pos: [cx, cy, 0], n: [0, 0, -1], as: [1, 0, 0], size: [95, 95, 6], colour: '#555', label: 'post base', explanation: 'with the anchor rod in the wet concrete footing, post 50 mm above ground' });
  }
  b.article('concreteFooting', 4, 'footings under the posts, below frost depth (Värmland ± 1 m)');
}

/**
 * Vloer: vloerbalken 45 × 145 voor en achter tegen de binnenkant van de palen (2 slotbouten M10 per paal),
 * balkjes 45 × 145 ertussen (h.o.h. ≤ 600, T-verbinding met schroeven ≤ 100), een raveling (twee balkjes en een
 * raveelbalk) voor het luik, en vloerplanken 28 × 120 met 2 mm spleet, van boven geschroefd.
 * @param {Hok} c
 */
export function floor(c) {
  const { b, h, P, zb, zv } = c;
  const yF = -h + P, yB = h - P, z0 = zb - 145, zm = zb - 72.5;
  b.begin('Floor', 'floor beams bolted to the posts, joists between, trimming for the hatch, floor boards');
  for (const [y0, sy] of /** @type {[number, number][]} */ ([[yF, -1], [yB - 45, 1]])) {
    b.block({ name: 'Floor joist', section: '45x145', min: [-h, y0, z0], max: [h, y0 + 45, zb], remark: 'against the inside of the posts, 2 carriage bolts per post' });
    for (const k of c.corners.filter((q) => q.sy === sy)) for (const z of [zb - 40, z0 + 40]) b.bolt({ pos: [k.cx, sy * h, z], dir: [0, -sy, 0], clamp: P + 45, d: 10, label: 'post–floor joist' });
  }
  // balkjes: tegen de zijkanten, twee trimmers naast het luik (links achter), de rest h.o.h. ≤ 600
  const xo0 = -h + P + 45 + 60, xo1 = xo0 + 300;
  const xs = [-h + P, xo0 - 45, xo1];
  const end = h - P - 45, nBetw = Math.max(0, Math.ceil((end - xo1) / 600) - 1);
  for (let i = 1; i <= nBetw; i++) xs.push(xo1 + (i * (end - xo1)) / (nBetw + 1));
  xs.push(end);
  for (const x of xs) {
    b.block({ name: 'Floor joist', section: '45x145', min: [x, yF + 45, z0], max: [x + 45, yB - 45, zb], remark: x === xo0 - 45 || x === xo1 ? 'trimmer beside the hatch' : undefined });
    for (const [y, d] of [[yF, 1], [yB, -1]]) b.screw({ pair: true, pos: [x + 22.5, y, zm], dir: [0, d, 0], through: 45, receive: 2 * h, insertion: 55, type: 'structuralScrew5', label: 'floor joist–joist' });
  }
  // luik: drie planken breed, zo ver naar achter als de scharnierlat toelaat (de loopplank loopt naar voren)
  const rows = distributeBoards(yF, yB, 120, 2, 60);
  let i0 = rows.length - 4;
  while (i0 > 1 && rows[i0 + 2].a1 + 83 > yB - 28 - 70 - 5) i0--;   // scharnierlat vrij van achterwand en deurstijlen
  const yo0 = rows[i0].a0, yo1 = rows[i0 + 2].a1;
  b.block({ name: 'Header', section: '45x145', min: [xo0, yo1, z0], max: [xo1, yo1 + 45, zb], remark: 'between the trimmers, behind the hatch; carries the ramp' });
  for (const [x, d] of [[xo0 - 45, 1], [xo1 + 45, -1]]) b.screw({ pair: true, pos: [x, yo1 + 22.5, zm], dir: [d, 0, 0], through: 45, receive: 300, insertion: 55, type: 'structuralScrew5', label: 'trimmer–header' });
  for (const [i, r] of rows.entries()) {
    const pieces = i >= i0 && i <= i0 + 2 ? [[-h + P, xo0], [xo1, h - P]] : [[-h + P, h - P]];
    for (const [xa, xc] of pieces) {
      b.block({ name: 'Floor board', section: '28x120', rip: r.rip, ripCuts: 1, min: [xa, r.a0, zb], max: [xc, r.a1, zv], remark: '2 mm gap' });
      const ym = (Math.max(r.a0, yF + 45) + Math.min(r.a1, yB - 45)) / 2;   // midden van het stuk boven de balkjes
      for (const x of xs) if (x >= xa - 1 && x + 45 <= xc + 1) b.screw({ pair: true, pos: [x + 22.5, ym, zv], dir: [0, 0, -1], through: 28, receive: 145, insertion: 40, type: 'deckScrew', label: 'floor board–beam' });
    }
  }
  b.end();
  c.hatch = { xo0, xo1, yo0, yo1 };
  c.floorX = xs;
}

/**
 * Luik in de vloer (op de vloer, klampen in de opening, scharnieren op een scharnierlat erachter) en de loopplank:
 * twee planken 28 × 145 met sporten 28 × 45, boven op een draaglat tegen de raveelbalk, onder op een tegel.
 * @param {Hok} c
 */
export function hatchAndRamp(c) {
  const { b, h, P, zb, zv } = c, { xo0, xo1, yo0, yo1 } = c.hatch;
  const A = axes(b);
  b.begin('Hatch', 'boards on two battens that drop into the opening, hinges at the back on a batten');
  lid(A, { name: 'Hatch board', size: '28x120', s: [xo0 - 20, xo1 + 20], boards: distributeBoards(yo0 - 20, yo1 + 10, 120, 2, 60), surface: zv, ledges: [xo0 + 10, xo1 - 55], kv: [yo0 + 5, yo1 - 5], ledgeName: 'Hatch batten', ledgeSize: '28x45', flat: true, outside: true, extra: { remark: 'overlaps the opening by 20 mm; round the edges' } });
  b.block({ name: 'Hatch hinge batten', section: '28x70', min: [xo0 - 20, yo1 + 13, zv], max: [xo1 + 20, yo1 + 83, zv + 28], remark: 'level with the hatch: the hinges lie flat' });
  for (const x of [xo0 - 10, xo1 + 10]) b.screw({ pos: [x, yo1 + 48, zv + 28], dir: [0, 0, -1], through: 28, receive: 28 + 145, insertion: 50, type: 'structuralScrew5', label: 'hinge batten–floor (into the joist)' });
  for (const x of [xo0 + 50, xo1 - 50]) hinge(b, { kind: 'hinge75', pos: [x, yo1 + 11.5, zv + 28], n: [0, 0, 1], as: [0, 1, 0], hingeAxis: [1, 0, 0], group: 'hatch', explanation: 'hatch in the floor (opens upwards)' });
  gripHole(A, { pos: [(xo0 + xo1) / 2, yo0 + 40, zv + 28], L: 28, double: false });
  b.end();

  // loopplank: onderkant rust op de voorste bovenrand C van de draaglat, helling ≥ 30°, voet binnen de ren
  const tp = 28, sTop = 30;
  let a = (30 * Math.PI) / 180;
  const zl0 = (q) => zb - 35 - sTop * Math.sin(q) - tp * Math.cos(q);         // bovenste punt 35 mm onder de vloerbalken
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
    for (const x of [(xa + xm) / 2, (xm + xc) / 2]) b.screw({ pos: Q(s + 22.5, x, 2 * tp), dir: [0, sa, -ca], through: tp, receive: tp, insertion: 20, type: 'deckScrew', label: 'rung–ramp' });
  }
  b.end();
}

/**
 * Ren onder het hok: grondregels 45 × 95 op hun kant tegen de palen, volièregaas 13 × 13 aan de buitenkant van
 * grondregels en vloerbalken, een gaasdeur (raamwerkdeur 45 × 70) tussen twee renstijlen voor, en een strook gaas van
 * 400 mm plat op de grond rondom tegen graven.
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
    b.screw({ pos: [x0 + 35, yF + 22.5, 0], dir: [0, 0, 1], through: hr, receive: zr - hr, insertion: 60, type: 'structuralScrew6', label: 'ground rail–run post (from below)' });
    b.screw({ pos: [x0 + 35, yF + 22.5, zb], dir: [0, 0, -1], through: 145, receive: zr - hr, insertion: 50, type: 'structuralScrew6', label: 'floor joist–run post (from above, before the floor)' });
  }
  b.end();
  // gaasdeur: opdekdeur aan de buitenkant, 40 mm over de renstijlen; aanslag = de renstijl zelf
  const A = axes(b), zd0 = hr + 5, zd1 = zr - 5, u0 = xd0 - 40, u1 = xd1 + 40, yd = yF - 45;
  b.begin('Mesh door', '45 × 70 frame with braces, aviary mesh on the outside, 40 mm over the run posts');
  const { rails } = stileFrameDoor(A, { u0, u1, z0: zd0, z1: zd1, v: yd, size: '45x70' });
  for (const [r0, r1] of rails) b.hardware({ id: 'teeHinge', pos: [u0 + 150, yd, (r0 + r1) / 2], n: [0, -1, 0], as: [1, 0, 0], hingeAxis: [0, 0, 1], pin: [u0, yd, (r0 + r1) / 2], size: [300, 40, 3], label: 'T-hinge', explanation: 'mesh door: short leaf around the corner on the run stud' });
  b.hardware({ id: 'overfallshake', pos: [u1 - 20, yd, (zd0 + zd1) / 2], n: [0, -1, 0], as: [1, 0, 0], size: [120, 40, 4], label: 'hasp', explanation: 'mesh door closed (with a carabiner: foxes and raccoons open a loose bolt)' });
  mesh(b, 'Mesh door netting', [[u0, yd - 1, zd0], [u1, yd - 1, zd0], [u1, yd - 1, zd1], [u0, yd - 1, zd1]]);
  b.end();
  // gaas rondom (buitenkant van grondregels en vloerbalken) en de graafrand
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

/** Gaas als bekleding (alleen in 3D en op de tekening; het materiaal komt via b.artikel). @param {any} b @param {string} name @param {number[][]} poly */
export function mesh(b, name, poly) {
  const e1 = poly[1].map((v, i) => v - poly[0][i]), e2 = poly[2].map((v, i) => v - poly[1][i]);
  const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = Math.hypot(...n);
  const le = Math.hypot(...e1);
  b.cladding({ name, poly, n: n.map((v) => v / l), as: e1.map((v) => v / le), t: 1, colour: '#8c9196', kg: 0.5, seeThrough: 0.6 });
}
