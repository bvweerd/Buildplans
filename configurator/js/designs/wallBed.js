// Wall bed (Murphy bed) on a bought fitting with gas springs: folds up lengthwise (tall cabinet) or sideways (low cabinet).
//  - cabinet: a post 45 × 95 on each side carries the pivot down to the floor, boards against it, rails at the back into the studs;
//  - bed: frame with slats level with its top, a skin of tongue-and-groove boards underneath, which is the front when folded up;
//  - the leg is a panel over the whole foot end: folded out it stands under the foot board, folded back it lies flat against it.
// Sizes compared with the plans of Wilding P-100 (mattress up to 305 mm, cabinet 406 deep), Create-A-Bed and Rockler side mount
// (depth 403, one end lower), read 2026-12-31. A kit has its own drilling plan: that one goes before this drawing.
import { axes, cornerBlock, cornerCleat, clearAlong, distribution, layer } from '../blocks/basis.js';
import { tongueBoards } from '../blocks/boarded.js';
import { dowelJoint } from '../blocks/dowel.js';
import { finishParameter, number } from '../blocks/parameters.js';
import { parseSize } from '../core/catalogue.js';
import { volume } from '../core/geo.js';
import { isWood } from '../core/model.js';

const LONG = 2000, GAP = 12, T = 21, SKIN = 12, RAIL = 95, POST = 95;   // mattress; bed to post; boards; skin; bed rails; pivot post
const ZP = 300, HEAD = 200, VP = SKIN + RAIL / 2;            // height of the pivot; pivot to the head end; pivot behind the front
const TOP = SKIN + RAIL, LEG = 236, FOLD = 10;               // level of the slats; leg panel; room for the bolts between foot board and leg

export default {
  id: 'wallBed', name: 'Folding wall bed', sv: 'Väggsäng, fällbar', category: 'Bedroom & kids\' room', outside: false,
  description: 'Wall bed in solid pine that folds up into a slim cabinet with a closed panelled front, lengthwise or sideways, on a bought fitting with gas springs. The cabinet is screwed to the studs.',
  parameters: [
    { id: 'folding', label: 'Folds up', group: 'Layout', type: 'choice', defaultValue: 'long', options: [{ value: 'long', label: 'lengthwise (tall cabinet, 2.25 m high)' }, { value: 'side', label: 'sideways (low cabinet, 2.2 m wide)' }], hint: 'lengthwise you get in from both sides; sideways the bed comes less far into the room' },
    { id: 'mattress', label: 'Mattress width', group: 'Dimensions', type: 'choice', defaultValue: '140', options: ['90', '120', '140', '160'].map((m) => ({ value: m, label: `${m} × 200 cm` })) },
    number('thickness', 'Mattress thickness', 120, 250, 180, { hint: 'foam of 160 to 200 is light and stays in shape; most fittings allow 150 to 250' }),
    { id: 'show', label: 'Show the bed', group: 'Layout', type: 'choice', defaultValue: 'open', options: [{ value: 'open', label: 'folded out' }, { value: 'closed', label: 'folded up' }] },
    { id: 'sides', label: 'Boards of the sides', group: 'Material', type: 'choice', defaultValue: '22x120', hint: 'baspanel costs about a third: planed side out, sand it; fine for paint or in a niche', options: [{ value: '22x120', label: '22 × 120 baspanel' }, { value: '21x118', label: '21 × 118 planed pine' }] },
    finishParameter('furnitureOil'),
  ],
  groups: () => ['planed', 'structural', 'tongueGroove', 'panel'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const M = Number(p.mattress) * 10, side = p.folding === 'side', U = side ? LONG + 10 : M, S = (side ? M : LONG) + 10;
    const reach = Math.hypot(TOP - VP + p.thickness, HEAD), D = Math.ceil((VP + reach + 30) / 10) * 10;   // the head end swings past the wall
    const X = U / 2 + GAP, ts = parseSize(p.sides).t, z0 = ZP - HEAD, zi = z0 + S + 2 * T + FOLD + 15;                              // top of the folded bed + room to turn
    const c = { p, b, A: axes(b), M, side, U, S, D, X, ts, Xo: X + 45 + ts, H: zi + 45, zi, open: p.show === 'open', z0 };
    cabinet(c); cabinetTop(c);
    const first = b.parts.length;
    bed(c); footBoard(c); slats(c); legPanel(c);
    c.kg = b.parts.slice(first).reduce((t, d) => t + (isWood(d) ? volume(d) * 1e-9 * b.cat.density(d.group) : 0), 0);
    lying(c); checks(c); finish(c);
  },
};

/** Two sides, each a pivot post, a rear post and glued boards; rails between them, three of them against the wall. */
function cabinet(c) {
  const { p, b, A, X, ts, D, H, zi } = c, n = Math.ceil((H - 200) / 450);
  const zs = Array.from({ length: n + 1 }, (_, i) => 100 + (i * (H - 200)) / n);
  // the posts with the rails between them first: the side boards cover the heads of these screws
  for (const s of [-1, 1]) {
    const [p0, p1] = s > 0 ? [X, X + 45] : [-X - 45, -X];
    A.block('Pivot post', '45x95', [p0, 0, 0], [p1, POST, H], { remark: 'front planed and sanded; plugs over the screws inside; carries the pivot of the bed' });
    A.block('Rear post', '45x45', [p0, D - 45, 0], [p1, D, H]);
  }
  const rail = (name, size, y, z, remark) => {
    const [w, h] = size.split('x').map(Number);
    A.block(name, size, [-X, y, z], [X, y + w, z + h], { remark });
    for (const s of [-1, 1]) for (const f of h > 60 ? [0.25, 0.75] : [0.3, 0.7]) A.screw([s * (X + 45), y + w / 2 + (h > 60 ? 0 : (f - 0.5) * 20), z + f * h], [-s, 0, 0], { through: 45, receive: 200, insertion: 75, type: 'structuralScrew6', label: 'post–cabinet rail (before the side boards go on)' });
  };
  rail('Front top rail', '45x45', 0, zi, 'front planed');
  c.wall = [H - 95, ZP + 200];
  for (const z of c.wall) rail('Wall rail', '45x95', D - 45, z, 'screwed to every stud');
  rail('Floor rail', '45x95', D - 45, 0, 'against the wall, on the floor');
  for (const s of [-1, 1]) {
    b.begin('Cabinet side', 'boards glued to one panel, screwed on from inside through both posts');
    const [q0, q1] = s > 0 ? [X + 45, X + 45 + ts] : [-X - 45 - ts, -X - 45];
    const rows = distribution(0, D, parseSize(p.sides).w, 0, 'equal');
    for (const q of rows) {
      const d = A.block('Side board', p.sides, [q0, q.a0, 0], [q1, q.a1, H], { visible: 'front', rip: q.rip, ripCuts: q.rip ? 1 : 0, remark: 'round over the front edge' });
      d.glued = true;
      for (const [y0, y1] of [[0, POST], [D - 45, D]]) {
        const lo = Math.max(q.a0, y0), hi = Math.min(q.a1, y1);
        if (hi - lo < 24) continue;
        for (const z of zs) for (const f of hi - lo > 60 ? [0.25, 0.75] : [0.5]) A.screw([s * X, lo + f * (hi - lo), clearAlong(z + (f - 0.5) * 60, y0 ? c.wall.map((q) => [q - 12, q + 107]) : [], H / 2)], [s, 0, 0], { through: 45, receive: ts, insertion: 14, type: 'structuralScrew5', label: 'post–side board (from inside)' });
      }
    }
    b.glue(rows.length + 1);
    b.end();
  }
  const m = Math.max(3, Math.floor((2 * X - 100) / 600) + 1);
  c.studs = m;
  for (const z of c.wall) for (let i = 0; i < m; i++) for (const dz of [25, 70]) A.hole([-X + 50 + (i * (2 * X - 100)) / (m - 1), D - 45, z + dz], [0, 1, 0], { d: 7, L: 45, label: 'wall: screw 8 × 100 into a stud (concrete or brick: with plug)' });
  b.article('wallScrew8', 4 * m, 'wall rails to the studs, two per stud and rail');
}

/** Top of glued boards on corner cleats. */
function cabinetTop(c) {
  const { b, A, X, Xo, D, H, ts } = c, AY = A.sub({ u: [0, 1, 0], v: [1, 0, 0] });
  cornerCleat(A, { name: 'Front corner cleat', u0: -X + 2, u1: X - 2, v: 45, side: 1, z: H, outside: false, receive: 45, label: 'corner cleat–front top rail (+ glue)' });
  cornerCleat(A, { name: 'Rear corner cleat', u0: -X + 2, u1: X - 2, v: D - 45, side: -1, z: H, outside: false, receive: 45, label: 'corner cleat–wall rail (+ glue)' });
  for (const s of [-1, 1]) cornerCleat(AY, { name: 'Side corner cleat', u0: POST + 2, u1: D - 47, v: s * (X + 45), side: -s, z: H, outside: false, receive: ts, label: 'corner cleat–side board (+ glue)' });
  b.begin('Cabinet top', 'boards glued to one panel, screwed on from below through the corner cleats');
  const top = layer(A, { name: 'Cabinet top board', size: '21x118', s: [-Xo - 15, Xo + 15], r: [-20, D], surface: H, distribution: 'equal', glued: true, label: 'cabinet top–corner cleat', filter: /corner cleat/, extra: { remark: 'round over the front and side edges' } });
  b.glue(top.boards.length - 1);
  b.end();
}

/** Axes of the bed: u across, v from the front into the bed, z from the head to the foot; folded up or folded out. */
const bedAxes = ({ b, open, z0 }) => (open ? axes(b, { o: [0, VP + HEAD, ZP - VP], v: [0, 0, 1], w: [0, -1, 0] }) : axes(b, { o: [0, 0, z0] }));

/** Frame with head board and panelled skin; pivots, bolts and handles. */
function bed(c) {
  const { b, U, S } = c, B = bedAxes(c), x = U / 2, v0 = SKIN, v1 = TOP;
  c.B = B;
  b.newUnit();
  b.begin('Bed frame', 'glued and dowelled frame; the panelled underside is the front of the cabinet when the bed is folded up');
  for (const s of [-1, 1]) B.block('Bed side rail', '45x95', [s > 0 ? x - 45 : -x, v0, 0], [s > 0 ? x : -x + 45, v1, S], { remark: 'round over the edges; hole for the pivot as in the drilling plan of the fitting' });
  for (const z of [0, S - 45]) {
    B.block(z ? 'Foot rail' : 'Head rail', '45x95', [-x + 45, v0, z], [x - 45, v1, z + 45]);
    for (const s of [-1, 1]) {
      const u = s * (x - 45), e = z ? -1 : 1, zb = z ? S - 45 : 45;
      dowelJoint(b, { at: [v0 + 25, v0 + 70].map((v) => B.p(u, v, z + 22.5)), dir: B.d(s, 0, 0), d: 10, L: 60, into: 30, seam: [B.p(u, v0 + 5, z + 22.5), B.p(u, v1 - 5, z + 22.5)], label: 'bed rails' });
      cornerBlock(B, { from: [u, v0, zb], to: [u - s * 45, v0 + 60, zb + e * 45], size: '45x45', targets: [{ dir: [s, 0, 0], thickness: 45, label: 'corner block–side rail' }, { dir: [0, 0, -e], thickness: 45, label: 'corner block–end rail' }] });
    }
  }
  const cross = [S / 3, (2 * S) / 3];
  for (const z of cross) {
    B.block('Cross rail', '21x69', [-x + 45, v0, z - 34.5], [x - 45, v0 + T, z + 34.5], { remark: 'behind the panelling' });
    for (const s of [-1, 1]) dowelJoint(b, { at: [-20, 20].map((d) => B.p(s * (x - 45), v0 + T / 2, z + d)), dir: B.d(s, 0, 0), into: 25, seam: [B.p(s * (x - 45), v0 + T / 2, z - 32), B.p(s * (x - 45), v0 + T / 2, z + 32)], label: 'cross rail–side rail' });
  }
  const F = axes(b, { o: B.p(0, SKIN, 0), u: B.d(1, 0, 0), v: B.d(0, -1, 0), w: B.d(0, 0, 1) });   // seen from inside: the face is at + v
  tongueBoards(F, { name: 'Front board', size: '12x85', u: [-x, x], s: [0, S], v: 0, supports: [22, ...cross, S - 22], depth: T, L: 30, edgeLabel: 'filled', remark: 'smooth side out; do not glue: the boards have to move' });
  for (const q of distribution(v0, v1 + 70, 118, 0, 'equal')) {
    const d = B.block('Head board', '21x118', [-x, q.a0, -T], [x, q.a1, 0], { rip: q.rip, ripCuts: q.rip ? 1 : 0, remark: 'the mattress stands on it when the bed is folded up; round over the edges' });
    d.glued = true;
    const v = (Math.max(q.a0, v0) + Math.min(q.a1, v1)) / 2;
    if (v < v1 - 8) for (let i = 0, n = Math.ceil(U / 350); i <= n; i++) B.screw([-x + 70 + (i * (U - 140)) / n, v + (i % 2 ? 9 : -9), -T], [0, 0, 1], { through: T, receive: 45, insertion: 29, type: 'woodScrew', label: 'head board–head rail' });
  }
  b.glue(2);
  for (const s of [-1, 1]) {
    b.hardware({ id: 'springBolt80', pos: B.p(s * (x - 34), 0, cross[1]), n: B.d(0, -1, 0), as: B.d(s, 0, 0), size: [62, 34, 9], label: 'spring bolt', explanation: 'one on each side, keeper on the pivot post: the bed stays up until somebody draws both' });
    b.hardware({ id: 'barHandle', pos: B.p(s * (x - 280), 0, cross[1]), n: B.d(0, -1, 0), as: B.d(1, 0, 0), size: [180, 12, 30], label: 'handle 160', explanation: 'screwed into the cross rail' });
  }
  b.end();
}

/** Slats over the short side, level with the top of the frame, on cleats. */
function slats(c) {
  const { b, B, U, S, side } = c, x = U / 2 - 45, zc = TOP - 34;
  // local axes with u along the rails that carry the slats, v towards the other rail, z = away from the front
  const at = side ? axes(b, { o: B.p(0, 0, 0), u: B.d(1, 0, 0), v: B.d(0, 0, 1), w: B.d(0, 1, 0) }) : axes(b, { o: B.p(0, 0, 0), u: B.d(0, 0, 1), v: B.d(1, 0, 0), w: B.d(0, 1, 0) });
  const [r0, r1, l0, l1] = side ? [45, S - 45, -x, x] : [-x, x, 45, S - 45];
  for (const [v, s] of [[r0, 1], [r1, -1]]) cornerCleat(at, { name: 'Slat cleat', u0: l0 + 46, u1: l1 - 46, v, side: s, z: zc, outside: false, receive: 45, label: 'slat cleat–bed rail (+ glue)', remark: 'glue and screw; 34 mm below the top of the rail' });
  // foam wants gaps of 60 mm at most; over a wide bed the slats lie closer, so the mattress brings a person on more of them
  const gap = r1 - r0 > 1200 ? 40 : 60, n = Math.ceil((l1 - l0 - 92 + gap) / (70 + gap)), pitch = (l1 - l0 - 92 - 70) / (n - 1);
  for (let i = 0; i < n; i++) {
    const u = l0 + 46 + i * pitch;
    at.block('Slat', '34x70', [u, r0 + 1, zc], [u + 70, r1 - 1, TOP], { groups: ['structural'], remark: 'round over the edges' });
    for (const [v, s] of [[r0, 1], [r1, -1]]) for (const d of [-18, 18]) at.screw([u + 35 + d, v + s * 11, TOP], [0, 0, -1], { through: 34, receive: 33, insertion: 25, type: 'structuralScrew5', label: 'slat–slat cleat' });
  }
  Object.assign(c, { n, pitch, span: r1 - r0, carry: gap < 60 ? 4 : 3 });
}

/** n places along the foot end, e from its corners. */
const alongFoot = (c, i, n, e) => -c.U / 2 + e + (i * (c.U - 2 * e)) / (n - 1);

/** Foot board, before the slats: they would stand in the way of its upper screws. */
function footBoard(c) {
  const { b, B, U, S } = c, x = U / 2, z1 = S + T;
  b.begin('Foot board', 'covers the edge of the panelling; the leg panel stands under it');
  B.block('Foot board', '21x118', [-x, 0, S], [x, TOP, z1], { rip: TOP, ripCuts: 1, visible: 'upper', remark: 'round over the upper edge' });
  for (let i = 0, k = Math.ceil(U / 350) + 1; i < k; i++) for (const v of [35, 80]) B.screw([alongFoot(c, i, k, 110), v, S - 45], [0, 0, 1], { through: 45, receive: T, insertion: 14, type: 'structuralScrew5', label: 'foot rail–foot board (from inside)' });
  b.end();
}

/** The hinged leg panel: straight under the foot board when folded out, flat against it when folded up. */
function legPanel(c) {
  const { b, B, U, S, open } = c, x = U / 2, z1 = S + T, m = U > 1500 ? 4 : 3, along = (i, n, e) => alongFoot(c, i, n, e);
  const [lo, z] = open ? [-LEG, S] : [0, z1 + FOLD];
  b.newUnit();
  b.begin('Leg panel', 'two boards glued to one panel over the whole width; felt pads underneath');
  for (const i of [0, 1]) {
    const d = B.block('Leg board', '21x118', [-x, lo + (i * LEG) / 2, z], [x, lo + ((i + 1) * LEG) / 2, z + T], { remark: 'round over the free edges' });
    d.glued = true;
  }
  b.glueSeamLine(B.p(-x + 10, lo + LEG / 2, z + T / 2), B.p(x - 10, lo + LEG / 2, z + T / 2));
  b.glue(1);
  for (let i = 0; i < m; i++) b.hardware({ id: 'hinge75', pos: B.p(along(i, m, 90), 0, z1), n: B.d(0, 0, 1), as: B.d(1, 0, 0), hingeAxis: [1, 0, 0], pin: B.p(along(i, m, 90), 0, z1 + 5), size: [75, 35, 3], label: 'hinge 75', explanation: 'across the joint of foot board and leg panel, on the outside; the knuckle proud, so 10 mm is left for the bolts when it is folded back' });
  for (const s of [-1, 1]) b.hardware({ id: 'towerBolt', pos: B.p(s * (x - 200), 55, z1), n: B.d(0, 0, 1), as: B.d(0, 1, 0), size: [90, 32, 9], label: 'leg bolt', explanation: 'on the foot board, slides into its keeper on the leg panel: locks the leg when it stands' });
  b.end();
  b.article('feltPads', 1, 'under the leg panel');
  for (const s of [-1, 1]) b.hardware({ id: 'wallBedFitting', count: s < 0 ? 1 : 0, pos: [s * c.X, VP, ZP], n: [-s, 0, 0], as: [0, 0, 1], size: [260, 80, 8], label: 'pivot of the wall-bed fitting', explanation: 'on the pivot post, bolted through; gas spring or springs as in the manual of the kit' });
}

/** Mattress with its straps. */
function lying(c) {
  const { p, b, B, side, U, S } = c, w = U / 2, l = S - 10, t = p.thickness;
  b.cladding({ name: 'Mattress (yours)', poly: [B.p(-w, TOP, 0), B.p(w, TOP, 0), B.p(w, TOP, l), B.p(-w, TOP, l)], n: B.d(0, 1, 0), as: B.d(0, 0, 1), t, colour: '#f1efe9', kg: 0 });
  for (const f of [0.25, 0.75]) {
    const z = f * l, q = side ? [[-w + f * U - 20, 5], [-w + f * U + 20, 5], [-w + f * U + 20, l - 5], [-w + f * U - 20, l - 5]] : [[-w, z - 20], [w, z - 20], [w, z + 20], [-w, z + 20]];
    b.cladding({ name: 'Mattress strap', poly: q.map(([u, s]) => B.p(u, TOP + t, s)), n: B.d(0, 1, 0), as: side ? B.d(0, 0, 1) : B.d(1, 0, 0), t: 2, colour: '#46505a', kg: 0 });
  }
  b.article('mattressStrap', 2, 'round the mattress and through the slats');
  c.mkg = (c.M / 1000) * 2 * (t / 1000) * 45 + 2;            // foam 45 kg/m³ with its cover
}

/** Strength of the bed, the pull on the wall and the lifting force the fitting has to give. */
function checks(c) {
  const { b, S, H, n, span, carry, side, U, kg, mkg, M } = c, G = (kg + mkg) * 9.81;
  // a slat under a mattress may give more than a shelf: L/130 instead of L/200
  b.bending({ name: 'Slat (two people, 200 kg)', L: span, t: 34, w: 70, P: (2000 / n) * 1.5, duration: 'medium', limit: 130 });
  b.bending({ name: `Slat (someone sitting down, 100 kg, the mattress spreads it over ${carry} slats)`, L: span, t: 34, w: 70, n: carry, P: 1000, limit: 130 });
  b.bending({ name: 'Bed rail (two people, 200 kg)', L: side ? U - 90 : S - HEAD, t: RAIL, w: 45, P: 1000, duration: 'medium' });
  // half open, the leg not down yet: weight of the bed and somebody pulling at the foot end with 30 kg
  const arm = S / 2 - HEAD - VP, edge = S - HEAD - VP, moment = G * Math.max(0, arm) + 300 * edge;
  c.pull = moment / (H - 50); c.lift = (G * (S / 2 - HEAD)) / 1000; c.edge = edge;
  const hold = 800 * 2 * Math.max(2, c.studs - 1);            // two screws 8 × 100 per stud in the top rail, 55 mm in the stud
  if (c.pull > hold / 1.5) b.message('error', `The bed pulls with ${Math.round(c.pull)} N on the top wall rail, the screws hold ${Math.round(hold / 1.5)} N. Choose a narrower mattress.`);
  c.kit = M <= 900 ? 20 : M <= 1200 ? 26 : 31;                // mattress limits of a cheap kit (VEVOR twin / full / queen)
}

/** Messages, sizes, info and steps. */
function finish(c) {
  const { p, b, D, H, Xo, X, S, U, side, kg, mkg, pull, lift, edge, open, n, pitch, wall } = c, r = Math.round, total = H + T;
  b.message('warning', `Danger of crushing: a wall bed that is not screwed to the wall tips over as soon as you pull it down. Fix both wall rails to every stud, or to brick or concrete, before the bed goes in. Plasterboard alone does not hold it. The bed pulls with ${r(pull / 10)} kg on the top rail when someone hangs on it.`);
  b.message('warning', 'Buy the fitting first and follow its drilling plan: the place of the pivot, the play beside the bed and the depth differ from kit to kit. Gas springs and springs are under tension and can break fingers: fit them last, with two people, the bed held as the manual says.');
  b.message('info', `The bed weighs ${r(kg)} kg and the mattress ± ${r(mkg)} kg. Choose a fitting that lifts this weight: ask for ${r(lift)} Nm around the pivot. Too weak and the bed falls, too strong and it does not stay down.`);
  if (mkg > c.kit) b.message('info', `Cheap kits stop at a mattress of about ${c.kit} kg for this width. Take a thinner foam mattress or a heavier fitting.`);
  b.message('info', 'Never let children fold the bed or play with it, and never fold it with someone in it. Nothing goes on the front or in the 12 mm beside the bed. Both bolts shut when it is up.');
  b.size('front', [-Xo, 0, 0], [Xo, 0, 0], 'h', 'lower', 0);
  b.size('front', [-Xo, 0, 0], [-Xo, 0, total], 'v', 'left', 0);
  b.size('front', [X, 0, 0], [X, 0, ZP], 'v', 'right', 0);
  b.size('side', [0, 0, total], [0, D, total], 'h', 'upper', 0);
  if (open) b.size('side', [0, -(edge + T), 0], [0, D, 0], 'h', 'lower', 0);
  b.infoLine('Outside dimension (W × D × H)', `${r(2 * Xo + 30)} × ${D + 20} × ${r(total)} mm folded up`);
  b.infoLine('Folded out', `${r(D + edge + T)} mm from the wall, top of the mattress ${r(ZP - VP + TOP + p.thickness)} mm high`);
  b.infoLine('Weight that folds', `${r(kg)} kg bed + ${r(mkg)} kg mattress; ${r(lift)} Nm around the pivot`);
  b.infoLine('Slats', `${n} pieces 34 × 70, ${r(pitch - 70)} mm apart`);
  b.step('Buy the fitting and the mattress first. Lay the drilling plan of the kit beside this drawing and change the holes, the play and the depth where they differ.');
  b.step('Look for the studs and mark them down to the floor. Check for cables and pipes. No stud where a rail ends? Then screw a board across the studs first.');
  b.step('Glue the boards of the sides, the top and the head board to panels, let them dry 24 hours and sand them flat.');
  b.step('Drill the pivot holes in both posts clamped together, so they are at exactly the same height. Screw the rails between the posts, lying on the floor, then the side panels on from inside.');
  b.step(`Set the cabinet up with two people, plumb and square, and screw the rails at ${r(wall[1] + 47)} and ${r(wall[0] + 47)} mm high to every stud with 8 × 100. Pull hard at the top: nothing may move. Only then screw the top on.`);
  b.step('Glue the bed frame with dowels and corner blocks. Both diagonals must be the same: 5 mm out of square and the bed rubs against the posts.');
  b.step('Glue and screw the slat cleats, then turn the frame over, lay the boards of the front from one side to the other and fix them through the tongue. Screw the head board and the foot board on, then the slats.');
  b.step('Hang the leg panel on its hinges with the knuckles outside. It has to stand square under the foot board. Screw on the two leg bolts and the felt pads.');
  b.step('Hang the bed in its pivots with two people, without springs, and let it go up and down slowly by hand. The play has to be the same on both sides.');
  b.step('Lay the mattress in and fasten the straps. Only now fit the gas springs or springs, as in the manual of the kit, and set them until the bed stays where you leave it at half height.');
  b.step('Screw the spring bolts on the front and the keepers on the posts. Try it ten times: pull the bed down by both handles, fold the leg out before it reaches the floor, bolt the leg.');
  if (S > U) return;
  b.step('Sideways: the long side of the mattress stands on the head board when the bed is folded up. Check that the straps hold it upright.');
}
