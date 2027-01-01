// Blanket chest as a bench at the foot of the bed: frames of posts and rails with tongue-and-groove boards behind them. The lid
// hangs on a fixed strip at the rear, so it opens in front of the mattress, and two soft-close stays hold it.
import { axes, cornerCleat, distribution } from '../../blocks/basis.js';
import { dowelRail } from '../../blocks/dowelRail.js';
import { gripHole, jointHinge, lid } from '../../blocks/lid.js';
import { finishParameter, number } from '../../blocks/parameters.js';

const P = 45, R = 21, BACK = 6, B = 12, T = 21;             // posts, rails (6 mm back from the posts), boards behind them, lid
const FOOT = 60, LOW = 95, UP = 69, STRIP = 95, OV = 18;
const IN = BACK + R + B;                                    // inside of the boards, from the outside of the posts
const BOTTOM = FOOT + 68;                                   // underside of the bottom, on corner cleats

export default {
  id: 'blanketChest', name: 'Blanket chest for the foot of the bed', sv: 'Filtkista vid fotändan', category: 'Bedroom & kids\' room', outside: false,
  description: 'Framed chest that is also a bench to put on your socks. The lid opens in front of the mattress, stays open on two soft-close stays and carries two adults.',
  parameters: [
    number('length', 'Length', 800, 1800, 1300, { hint: 'a little narrower than the bed' }),
    number('depth', 'Depth', 380, 550, 440),
    number('height', 'Height', 400, 550, 460, { hint: 'not above the mattress' }),
    { id: 'cedar', label: 'Cedar blocks', group: 'Options', type: 'tick', defaultValue: false, hint: 'against clothes moths' },
    finishParameter('furnitureOil'),
  ],
  groups: () => ['structural', 'planed', 'tongueGroove'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const k = { p, b, A: axes(b), X: p.length / 2, Y: p.depth / 2, zl: p.height - T, n: Math.max(1, Math.ceil((p.length - P) / 680)) };
    k.at = Array.from({ length: k.n - 1 }, (_, i) => -k.X + P / 2 + ((i + 1) * (p.length - P)) / k.n);   // middle of the stiles and bearers
    body(k); bottom(k); bearers(k); top(k); finish(k);
  },
};

/** Four frames with boards screwed on from inside: the long ones flat on the table, then the short rails between them. */
function body(k) {
  const { A, X, Y, zl, at, b } = k, rows = /** @type {[number, number, string][]} */ ([[FOOT, LOW, '21x95'], [zl - UP, UP, '21x69']]), v0 = BACK, v1 = BACK + R;
  // one face: u along it, v from the outside inwards
  const rail = (F, half, name, [z, h, size]) => dowelRail(F, { name, size, from: [-half, v0, z], to: [half, v1, z + h], label: 'rail–post', edge: h === LOW ? 30 : 0, extra: { visible: 'front' } });
  const boards = (F, half, name) => {
    for (const q of distribution(-half, half, 85, 0, 'equal')) {
      F.block(name, '12x85', [q.a0, v1, FOOT], [q.a1, v1 + B, zl], { groups: ['tongueGroove'], rip: q.rip, ripCuts: q.rip ? 1 : 0, remark: 'the good side out; do not glue the tongues' });
      for (const [z, h] of rows) for (const e of [-1, 1]) F.screw([(q.a0 + q.a1) / 2 + e * ((q.a1 - q.a0) / 2 - 14), v1 + B, h === LOW ? z + 16 + e * 5 : z + h / 2 + e * 8], [0, -1, 0], { through: B, receive: R, insertion: 13, type: 'woodScrew', label: 'panel board–rail (from inside)' });
    }
  };
  // in the order of the glue-up: stiles between the rails, the posts pushed on from both ends
  for (const s of [-1, 1]) {
    const F = A.sub({ o: [0, s * Y, 0], v: [0, -s, 0] }), half = X - P;
    b.begin('Long frame', 'two posts with rails and stiles, dowels and glue; then the tongue-and-groove boards, screwed on from inside');
    rail(F, half, 'Long bottom rail', rows[0]);
    for (const u of at) dowelRail(F, { name: 'Stile', size: '21x69', from: [u - 34.5, v0, FOOT + LOW], to: [u + 34.5, v1, zl - UP], along: 'z', label: 'stile–rail', extra: { visible: 'front' } });
    rail(F, half, 'Long top rail', rows[1]);
    for (const x of [-X, X - P]) A.block('Post', '45x45', [x, s < 0 ? -Y : Y - P, 0], [x + P, s < 0 ? P - Y : Y, zl], { remark: 'round the edges lightly' });
    boards(F, half, 'Long panel board');
    b.end();
  }
  b.begin('Ends', 'short rails between the front and the rear frame, all at once, then the boards');
  const ends = [-1, 1].map((s) => A.sub({ o: [s * X, 0, 0], u: [0, 1, 0], v: [-s, 0, 0] }));
  for (const F of ends) { rail(F, Y - P, 'Short rail (bottom)', rows[0]); rail(F, Y - P, 'Short rail (top)', rows[1]); }
  for (const F of ends) boards(F, Y - P, 'Short panel board');
  b.end();
}

/** Plywood bottom on corner cleats, 6 mm clear of the boards all round: that airs the chest. */
function bottom(k) {
  const { b, A, X, Y, zl } = k, xi = X - P, yi = Y - P, z = BOTTOM;
  b.begin('Bottom', 'plywood on corner cleats, 6 mm clear all round for air');
  const cleats = [-1, 1].map((s) => cornerCleat(A, { u0: -xi, u1: xi, v: s * (Y - IN), side: -s, z, outside: false, receive: B + R, label: 'corner cleat–bottom rail (+ glue)' }));
  b.sheet({ name: 'Bottom', kind: 'plywood', thickness: 12, min: [-xi, -yi, z], max: [xi, yi, z + 12], visible: 'upper' });
  const n = Math.max(3, Math.ceil((2 * xi) / 300));
  for (const c of cleats) for (let i = 0; i < n; i++) c.lower(-xi + 40 + (i * (2 * xi - 80)) / (n - 1), { receive: 12, label: 'corner cleat–bottom (from below)' });
  b.end();
  k.inside = zl - z - 12;
}

/** Behind every stile a bearer from front to rear on two short posts: it carries the lid where you sit. */
function bearers(k) {
  const { b, A, Y, zl, at } = k, yi = Y - IN, z0 = BOTTOM + 12;
  for (const u of at) {
    b.begin('Bearer', 'short posts behind the stile with a bearer on top, carries the lid', { perKind: true });
    for (const s of [-1, 1]) {
      const y0 = s < 0 ? -yi : yi - P;
      A.block('Inner post', '45x45', [u - P / 2, y0, z0], [u + P / 2, y0 + P, zl - 70]);
      for (const z of [FOOT + LOW + 25, zl - UP - 25]) A.screw([u, y0 + (s < 0 ? P : 0), z], [0, s, 0], { through: P + B, receive: R, insertion: 13, type: 'structuralScrew5', label: 'inner post–stile (from inside)' });
      A.screw([u, y0 + P / 2, zl], [0, 0, -1], { through: 70, receive: zl - 70 - z0, insertion: 30, type: 'structuralScrew5', label: 'bearer–inner post (from above)' });
    }
    A.block('Bearer', '45x70', [u - P / 2, -yi, zl - 70], [u + P / 2, yi, zl], { remark: 'round the top edges: the blankets slide over it' });
    b.end();
  }
}

/** Fixed strip at the rear with the lid hinged to it, grip hole and stays. */
function top(k) {
  const { b, A, X, Y, H = k.p.height, zl, at } = k, yh = Y - STRIP, xi = X - P, x = X + OV;
  b.begin('Rear strip', 'fixed strip at the rear, the lid hangs on it');
  const edges = [-xi, ...at.flatMap((u) => [u - P / 2, u + P / 2]), xi], cleats = [];
  for (let i = 0; i < edges.length; i += 2) {
    const a = edges[i] + (i ? 0 : 8), e = edges[i + 1] - (i + 2 < edges.length ? 0 : 8);   // screws clear of the dowels in the rail
    cleats.push([a, e, cornerCleat(A, { u0: a, u1: e, v: Y - IN, side: -1, z: zl, outside: false, receive: B + R, label: 'corner cleat–top rail (+ glue)' })]);
  }
  A.block('Rear strip', '21x95', [-x, yh, zl], [x, Y, H], { visible: 'upper', remark: 'round the edges' });
  for (const [a, e, c] of cleats) {
    const n = Math.max(3, Math.ceil((e - a) / 250));
    for (let j = 0; j < n; j++) c.lower(a + 30 + (j * (e - a - 60)) / (n - 1), { receive: T, label: 'corner cleat–rear strip (from below)' });
  }
  b.end();
  b.begin('Lid', 'boards on ledges, grip hole, hinged on the rear strip');
  const boards = distribution(-Y - OV, yh - 1, 118, 0, 'equal'), bays = [-X + IN, ...at.flatMap((u) => [u - P / 2, u + P / 2]), X - IN];
  const ledges = []; for (let i = 0; i < bays.length; i += 2) ledges.push(Math.max(bays[i], -xi) + 20, Math.min(bays[i + 1], xi) - 20 - 69);
  lid(A, { size: '21x118', s: [-x, x], boards, surface: zl, ledges, ledgeSize: '21x69', flat: true, kv: [-Y + IN + 8, yh - 26] });
  for (const u of at.length ? bays.slice(0, -1).filter((_, i) => i % 2 === 0).map((a, i) => (a + bays[2 * i + 1]) / 2) : [0]) gripHole(A, { pos: [u, (boards[0].a0 + boards[0].a1) / 2 + 16, H], L: T });
  for (let i = 0; i < ledges.length; i += 2) for (const u of [ledges[i] + 69 + 60, ledges[i + 1] - 60]) jointHinge(b, { pos: [u, yh - 0.5, H], out: [0, 1, 0], as: [1, 0, 0], explanation: 'let into the joint between rear strip and lid, knuckle on top' });
  b.end();
  for (const s of [-1, 1]) b.hardware({ id: 'lidStay', count: s < 0 ? 1 : 0, pos: [s * (X - IN), yh - 110, zl - 35], n: [-s, 0, 0], as: [0, 1, 0], size: [140, 30, 12], label: 'lid stay (soft close)', explanation: 'on both ends: holds the lid at ± 90° and lets it close slowly' });
  k.bay = (2 * X - P) / k.n;
}

/** Strength, sizes, safety and steps. */
function finish(k) {
  const { p, b, X, Y, inside, bay } = k, H = p.height, L = p.length + 2 * OV, D = p.depth + OV;
  b.bending({ name: 'Lid boards (person of 100 kg sitting in the middle)', L: bay, t: T, w: 118, n: 3, P: 1000 });
  if (p.cedar) b.article('cedarBlocks', 1, 'between the blankets; sand them every year, then they smell again');
  b.size('front', [-X - OV, 0, H], [X + OV, 0, H], 'h', 'upper', 0);
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [-X - OV, 0, 0], [-X - OV, 0, H], 'v', 'left', 0);
  b.size('side', [0, -Y - OV, H], [0, Y, H], 'h', 'upper', 0);
  b.size('side', [0, Y - STRIP, H], [0, Y, H], 'h', 'upper', 1);
  b.infoLine('Outside dimension (L × D × H)', `${L} × ${D} × ${H} mm`);
  b.infoLine('Storage', `± ${Math.round(((2 * (X - IN)) * (2 * (Y - IN)) * inside) / 1e6)} litres, ${Math.round(inside)} mm high inside: four to six blankets or two duvets`);
  b.infoLine('Opening of the lid', `hinged ${STRIP} mm in front of the rear: it stands upright without touching the bed`);
  b.message('info', 'Children climb into chests: the lid stays have to be soft-close ones of the right force, so the lid never drops on a head or fingers. Choose no catch or lock, and keep the gap of 6 mm round the bottom and the grip holes open: that is the air inside.');
  b.message('info', 'Set the stays so the lid stops just past upright. Too light a stay lets the lid fall, too strong a one opens it by itself: weigh the lid first.');
  b.message('info', 'Put blankets away clean and dry. Raw or waxed wood inside; linseed oil smells for months in a closed chest.');
  b.step('Cut posts, rails, stiles, boards and lid to length (cut-list). Sand everything before assembly.');
  b.step('Drill two dowel holes Ø8 in every end of the rails and stiles and in the posts. Glue the front and the rear frame flat on the table and check the diagonals. When they are dry, screw the tongue-and-groove boards on from inside, without glue in the tongues, so the wood can move.');
  b.step('Glue the four short rails between the two frames at once, check the diagonals again and screw their boards on from inside.');
  b.step('Glue and screw the corner cleats for the bottom to the rails, lay the plywood on them and screw it on from below.');
  if (k.at.length) b.step('Set the short posts behind the stiles, screw them on from inside and screw the bearer on top of them.');
  b.step('Glue and screw the corner cleat to the rear top rail and screw the rear strip on from below.');
  b.step('Screw the lid together on its ledges. Let the hinges into the joint, one leaf in the edge of the rear strip and one in the edge of the lid, with the knuckle just above the top: only then does the lid open all the way. Leave 1 mm between the boards.');
  b.step('Fit both stays. Try them with the lid half open before the first blanket goes in.');
}
