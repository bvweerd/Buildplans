// Stand for a dome oven: a cast concrete slab on lost boarding, joists at most 300 mm apart, double beams on four posts and knee
// braces in both directions. The oven stands on it for ever, so everything counts as a permanent load outdoors.
import { axes, cornerCleat, distribution, layer } from '../../../blocks/basis.js';
import { knee } from '../../../blocks/brace.js';
import { boxShape, roundShape } from '../../../blocks/roundShape.js';

const P = 95, SHOE = 50, C = 100, DECK = 28, JH = 145, BH = 145, IN = 60, G = 9.81;
const CONCRETE = '#b9b8b3', OVEN = '#c9b79c', TREATED = { groups: ['pressureTreated'] };

export function heavyStand(p, b) {
  const W = p.slabWidth, D = p.slabDepth, H = p.hearth, zs = H - C, zj = zs - DECK, zb = zj - JH, zp = zb - BH;
  const xp = W / 2 - IN, yo = D / 2 - 75, A = axes(b), xe = W / 2 + 10 + p.shelfWidth;
  const n = Math.ceil((2 * xp) / 300) + 1, xs = Array.from({ length: n }, (_, i) => -xp + (i * 2 * xp) / (n - 1));
  const k = { b, p, A, W, D, H, zs, zj, zb, zp, xp, yo, xe, xs };
  frame(k); wood(k); joists(k); shelf(k); concrete(k); checks(k); texts(k);
}

/** Two frames of posts and a double beam, joined by the wood shelf below and the joists above. */
function frame({ b, A, zp, zb, xp, yo, xe }) {
  const r = 300;
  for (const s of [-1, 1]) {
    const y = (/** @type {number} */ a, /** @type {number} */ c) => (s > 0 ? [yo - c, yo - a] : [-yo + a, -yo + c]);     // a, c from the outside
    b.begin('Beam frame', 'two posts, a double beam that lies on them, splice boards and knee braces');
    for (const e of [-1, 1]) {
      const [y0, y1] = y(0, P), x = e * xp;
      A.block('Post', '95x95', [x - P / 2, y0, SHOE], [x + P / 2, y1, zp], { ...TREATED, remark: 'saw the top exactly square: the beam bears on it; preservative on both ends' });
      b.hardware({ id: 'postShoe96', pos: [x, (y0 + y1) / 2, SHOE], n: [0, 0, -1], as: [1, 0, 0], size: [95, 95, 6], colour: '#555', label: 'post base', explanation: 'cast in the ground slab, post 50 mm above it' });
      const [c0, c1] = y(-45, 0);
      A.block('Splice board', '45x95', [x - P / 2, c0, zp - 190], [x + P / 2, c1, zb], { ...TREATED, chamfer: { direction: [0, 0, -1], size: 20 } });
      for (const dx of [-22, 22]) {
        for (const z of [zp - 150, zp - 90, zp - 35]) A.screw([x + dx, s * (yo + 45), z], [0, -s, 0], { through: 45, receive: P, insertion: 55, type: 'structuralScrew5', label: 'splice board–post' });
        for (const z of [zp + 35, zp + 75, zp + 112]) A.screw([x + dx, s * (yo + 45), z], [0, -s, 0], { through: 45, receive: 90, insertion: 55, type: 'structuralScrew5', label: 'splice board–beam' });
      }
      const [n0] = y(0, 45);
      knee(b, { size: '45x95', corner: [x - e * P / 2, n0, zp], post: [0, 0, -1], beam: [-e, 0, 0], r, n: [0, 1, 0], extra: TREATED, fastening: { a: 70, k: 45, spread: [-11, 11], post: { receive: P, insertion: 55, type: 'structuralScrew5', label: 'knee brace–post' }, beam: { receive: BH, insertion: 55, type: 'structuralScrew5', label: 'knee brace–beam' } } });
    }
    const x0 = -xp - P / 2, x1 = xe - 10;
    for (const [i, q] of [y(0, 45), y(45, 90)].entries()) A.block(i ? 'Inner beam' : 'Outer beam', '45x145', [x0, q[0], zp], [x1, q[1], zb], { ...TREATED, chamfer: { direction: [1, 0, 0], size: 45 }, remark: 'one piece, no joint; crown up' });
    const m = Math.ceil((x1 - x0 - 120) / 300) + 1;
    for (let i = 0; i < m; i++) A.screw([x0 + 60 + (i * (x1 - x0 - 120 - 45)) / (m - 1), s * (yo - 90), zp + (i % 2 ? 40 : 105)], [0, s, 0], { through: 45, receive: 45, insertion: 36, type: 'structuralScrew5', label: 'inner beam–outer beam' });
    b.end();
  }
}

/** Wood store on two rails between the posts, 170 mm above the ground slab. */
function wood({ b, A, xp, yo }) {
  const yi = yo - P, z = 170, x1 = xp + P / 2;
  b.begin('Wood shelf', 'two rails bolted inside the posts with slats across');
  for (const s of [-1, 1]) {
    A.block('Shelf rail', '45x95', [-x1, s > 0 ? yi - 45 : -yi, z - 95], [x1, s > 0 ? yi : -yi + 45, z], TREATED);
    for (const e of [-1, 1]) for (const [dx, dz] of [[-12, -62], [12, -33]]) b.bolt({ pos: [e * xp + dx, s * (yi - 45), z + dz], dir: [0, s, 0], clamp: 45 + P, d: 8, label: 'shelf rail–post' });
  }
  for (const q of distribution(-x1, x1, 70, 25, 'equal')) {
    A.block('Wood shelf slat', '28x70', [q.a0, -yi, z], [q.a1, yi, z + 28], { ...TREATED, rip: q.rip, ripCuts: q.rip ? 1 : 0 });
    for (const s of [-1, 1]) for (const d of [-1, 1]) A.screw([(q.a0 + q.a1) / 2 + d * 18, s * (yi - 22 - d * 6), z + 28], [0, 0, -1], { through: 28, receive: 95, insertion: 32, type: 'deckScrew', label: 'slat–shelf rail' });
  }
  b.end();
}

function joists({ b, A, W, D, zj, zb, xp, yo, xe, xs, p }) {
  const r = Math.min(400, yo - P - 10), y1 = D / 2 - 55, all = [...xs, W / 2 + 32.5, xe - 32.5];
  b.begin('Joists', 'joists on the beams, a rim board across the ends and knee braces from the posts');
  for (const x of all) {
    A.block('Joist', '45x145', [x - 22.5, -y1, zb], [x + 22.5, y1, zj], { ...TREATED, remark: 'crown up' });
    for (const s of [-1, 1]) {
      for (const dz of [35, 110]) A.screw([x, s * (D / 2 - 10), zb + dz], [0, -s, 0], { through: 45, receive: 2 * y1, insertion: 75, type: 'structuralScrew5', label: 'rim board–joist' });
      b.angleBracket({ c: [x + (x > W / 2 + 40 ? -22.5 : 22.5), s * (yo - 45), zb], nA: [0, 0, 1], nB: [x > W / 2 + 40 ? -1 : 1, 0, 0], explanation: 'joist on the beam, out of sight behind the rim board' });
    }
  }
  for (const s of [-1, 1]) {
    A.block('Rim board', '45x145', [-xp - 22.5, s > 0 ? y1 : -y1 - 45, zb], [xe - 10, s > 0 ? y1 + 45 : -y1, zj], { ...TREATED, remark: 'keeps the joists upright and hides their ends' });
    for (const e of [-1, 1]) knee(b, { size: '45x95', corner: [e * xp - 22.5, s * (yo - P), zb], post: [0, 0, -1], beam: [0, -s, 0], r, n: [1, 0, 0], extra: TREATED, fastening: { a: 70, k: 45, spread: [-11, 11], post: { receive: P, insertion: 55, type: 'structuralScrew5', label: 'knee brace–post' }, beam: { receive: JH, insertion: 55, type: 'structuralScrew5', label: 'knee brace–joist' } } });
  }
  layer(A, { name: 'Lost boarding', size: '28x120', s: [-xp - 22.5, xp + 22.5], r: [-D / 2 + 10, D / 2 - 10], surface: zj, distribution: 'equal', gap: 3, fastening: 'outside', filter: /^(Joist|Rim board)$/, label: 'boarding–joist', outside: true, extra: { groups: ['deckingBoards'], remark: 'stays in place under the concrete; one layer of plastic sheet over it' } });
  b.end();
  void p;
}

function shelf({ b, W, D, zj, xe }) {
  const A = axes(b, { u: [0, 1, 0], v: [-1, 0, 0] }), B = axes(b), x0 = W / 2 + 10, y1 = D / 2 - 60;
  b.begin('Side shelf', 'boards on the last two joists, screwed from below through cleats');
  const cleats = [[x0 + 45, 1], [xe - 55, -1]].map(([x, s]) => cornerCleat(A, { u0: -y1, u1: y1, v: -x, side: -s, z: zj, label: 'corner cleat–joist (+ glue)' }));
  for (const q of distribution(-D / 2, D / 2, 95, 5, 'equal')) {
    B.block('Shelf board', '45x95', [x0, q.a0, zj], [xe, q.a1, zj + 45], { ...TREATED, rip: q.rip, ripCuts: q.rip ? 1 : 0, visible: 'upper', remark: 'round over the edges' });
    const lo = Math.max(q.a0 + 18, -y1 + 12), hi = Math.min(q.a1 - 18, y1 - 12);
    for (const c of cleats) for (const u of [lo, hi]) c.lower(u, { receive: 45, label: 'shelf board–corner cleat (from below)' });
  }
  b.end();
}

function concrete({ b, W, D, H, zs, p, xe }) {
  boxShape(b, 'Concrete slab', [-W / 2, -D / 2, zs], [W / 2, D / 2, H], CONCRETE, { kg: (W * D * C * 2400) / 1e9 });
  const gx0 = -W / 2 - 50, gx1 = W / 2 + 50, gy = D / 2 + 50, T = 120, m2 = ((gx1 - gx0) * 2 * gy) / 1e6;
  boxShape(b, 'Ground slab', [gx0, -gy, -T], [gx1, gy, 0], '#a7a7a3');
  const m3 = (W * D * C) / 1e9 + (m2 * T) / 1000, bars = (/** @type {number} */ a, /** @type {number} */ c, /** @type {number} */ at) => 2 * Math.ceil(Math.max(a, c) / at) * Math.min(a, c);
  b.article('concrete', Math.ceil(m3 * 21) / 20, `ground slab ${T} mm and oven slab ${C} mm: ${(m3).toFixed(2)} m³ + 5 %, about ${Math.ceil((m3 * 2200) / 25)} bags of 25 kg`);
  b.article('reinforcement10', Math.ceil((bars(W, D, 150) + bars(gx1 - gx0, 2 * gy, 200)) / 5600), 'a net in both slabs: every 150 mm both ways in the oven slab, every 200 mm in the ground slab, 30 mm above the underside on spacers');
  b.article('crushedRock', Math.ceil(m2 * 0.2 * 19) / 10, '200 mm under the ground slab, compacted in two layers');
  b.article('formwork', Math.ceil((2 * (W + D) + 4 * (gx1 - gx0)) / 1000), 'round both slabs; take it away after a week');
  // outline of the oven: a dome in steps, an arch and a flue
  const R = Math.min(W, D) / 2 - 60, name = 'Oven (not included)', S = 8, hd = R * 0.95;
  roundShape(b, name, [0, 30, H], 2, R, 110, OVEN);
  for (let i = 0; i < S; i++) roundShape(b, name, [0, 30, H + 110 + (i * hd) / S], 2, R * Math.sqrt(1 - ((i + 0.5) / S) ** 2), hd / S, OVEN);
  boxShape(b, name, [-260, -D / 2 + 20, H + 100], [260, -R / 2, H + 440], OVEN);
  boxShape(b, 'Oven mouth', [-190, -D / 2 + 15, H + 110], [190, -D / 2 + 20, H + 340], '#e08a3c');
  roundShape(b, 'Flue (not included)', [0, -D / 2 + 130, H + 440], 2, 80, 600, '#55585b');
  void p; void xe;
}

function checks({ b, p, W, D, xs, xp, yo, xe, H, zp }) {
  const slab = (W * D * C * 2400) / 1e9, kg = p.ovenKg + slab, span = 2 * yo - 90;
  // the oven presses mostly on the middle joists: 1.25 × the average
  b.bending({ name: 'Joist (oven and concrete, for ever)', L: span, t: JH, w: 45, P: (0.625 * 1.25 * kg * G) / (xs.length - 1), duration: 'permanent', limit: 300 });
  b.bending({ name: 'Double beam between the posts (oven and concrete, for ever)', L: 2 * xp, t: BH, w: 45, n: 2, P: 0.625 * (kg / 2) * G, duration: 'permanent', limit: 300 });
  b.bending({ name: 'Double beam past the post (side shelf, somebody sits on it)', L: xe - xp - 100, t: BH, w: 45, n: 2, P: 1000, kind: 'cantilever' });
  b.bending({ name: 'Side shelf (somebody leans on it)', L: p.shelfWidth - 65, t: 45, w: 95, P: 1000 });
  b.bending({ name: 'Boarding under the wet concrete', L: xs[1] - xs[0], t: DECK, w: 120, P: (0.625 * (xs[1] - xs[0]) * 120 * (C * 24.5e-6 + 0.0015)) });
  b.infoLine('Weight on the posts', `about ${Math.round(kg / 10) * 10} kg: ${Math.round(p.ovenKg)} kg oven and ${Math.round(slab / 10) * 10} kg concrete, ± ${Math.round(kg / 40) * 10} kg per post`);
  b.infoLine('Stress across the grain on the posts', `${((1.35 * kg * G) / 4 / (90 * P)).toFixed(2)} N/mm² (at most 1.2 for a permanent load outdoors)`);
  b.infoLine('Outside dimension (L × W × H)', `${W / 2 + xe} × ${D} × ${H} mm`);
  void zp;
}

function texts({ b, p, W, D, H, xe, zp }) {
  b.message('warning', `Order the oven first and check its weight with insulation, render and flue: this stand is made for ${p.ovenKg} kg. The oven has to have its own insulation under the floor, at least 75 mm; without it the concrete gets so hot that the timber below chars.`);
  b.message('warning', 'Keep walls, hedges and roofs at the distance the maker of the oven asks for, at least 1 m, and let the flue end free in the open air. Do not build a roof over it without a chimney made for wood fires. In dry weather there can be a fire ban, and smoke can bother your neighbours: ask the municipality.');
  b.message('info', 'A base of concrete blocks or bricks is the usual choice for a dome oven: it lasts longer, does not mind heat or damp. Choose this one when you want the look of timber, and look at the posts and beams every year.');
  b.message('info', 'During the first long fires, feel the boarding under the slab: it may get hand-warm, not hot. Keep only a day of firewood below, and never ash.');
  b.size('front', [-W / 2, 0, 0], [W / 2, 0, 0], 'h', 'lower', 0); b.size('front', [-W / 2, 0, 0], [xe, 0, 0], 'h', 'lower', 1); b.size('front', [0, 0, 0], [0, 0, H], 'v', 'left', 0); b.size('front', [0, 0, 0], [0, 0, zp], 'v', 'left', 1);
  b.size('side', [0, -D / 2, 0], [0, D / 2, 0], 'h', 'lower', 0);
  b.step('Dig 320 mm deep, compact the crushed stone in two layers and cast the ground slab with its reinforcement. Set the four post bases in the wet concrete with a template and let it harden for a week. On clay that heaves in frost, dig deeper or lay insulation under the slab.');
  b.step('Make the two beam frames flat on the ground: saw the posts equal, lay the double beam on them and fix the splice boards and the knee braces.');
  b.step('Set the frames in the post bases, plumb and level, and bolt the rails of the wood shelf between them.');
  b.step('Lay the joists on the beams with a bracket at every crossing, screw on the rim boards and the last four knee braces, and then the boarding.');
  b.step('Lay plastic sheet over the boarding, set up the formwork and the reinforcement on spacers, and prop the joists in the middle. Cast the slab in one go, level it and keep it damp for a week. Take the prop away after four weeks and only then build the oven.');
  b.step('Screw the boards of the side shelf from below. Build the oven after its own manual and dry it with small fires for a week.');
}
