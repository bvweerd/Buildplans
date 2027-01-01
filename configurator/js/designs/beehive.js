// Beehive for low normal frames (lågnormal, LN 366 × 222): boxes of 10 frames that all stack, a mesh floor, inner cover and a
// sloping roof on a stand. Sizes after the Danish beekeeping standard for LN hives (Danmarks Biavlerforening, 1989, revised 2003,
// biavl.dk, read 2026-12-26): box inside 380 × 380, height = frame + 9, frame 5 mm below the top, rest 10 wide, walls 28.
import { axes, bevelledSurface, distribution } from '../blocks/basis.js';
import { finishParameter, number } from '../blocks/parameters.js';
import { dripEdge, roofBoarding, roofCovering } from '../blocks/roof.js';

/** Low normal frame: outside length and height, length and thickness of the top bar, distance centre to centre. */
export const LN = { L: 366, H: 222, bar: 396, barT: 10, pitch: 35, count: 10, honey: 2.33 };
const W = 28, IN = 380, X = IN / 2 + W, HB = LN.H + 9, REST = 15, SLIT = 7, FLOOR = 55, COVER = 20, S = 45, RIM = 22;
const WALL = { groups: ['deckingBoards_spruce'] }, PINE = { groups: ['planed'] }, PANEL = { groups: ['panel'] }, FRAME = { groups: ['structural'] };
const Z = [0, 0, 1];

export default {
  id: 'beehive', name: 'Beehive', sv: 'Bikupa (lågnormal)', category: 'Animals', outside: true,
  description: 'Beehive for ten low normal frames (LN) per box. Every box is the same and stacks as brood box or honey super, with a mesh floor, inner cover, insulated sloping roof and stand.',
  parameters: [
    { id: 'boxes', label: 'Boxes', group: 'Dimensions', type: 'number', min: 1, max: 5, step: 1, defaultValue: 3, hint: 'a colony winters in one or two and needs three to five in summer' },
    number('stand', 'Height of the stand', 200, 500, 350, { hint: 'higher keeps damp and mice away, lower makes a full box easier to lift' }),
    { id: 'walls', label: 'Box walls', group: 'Material', type: 'choice', defaultValue: 'boards', options: [{ value: 'boards', label: 'Boards 28 × 145, two glued edge to edge' }, { value: 'panel', label: 'Glued pine panel 28 mm' }] },
    { id: 'landing', label: 'Landing board', group: 'Layout', type: 'tick', defaultValue: true },
    finishParameter('linseedPaint'),
  ],
  groups: () => ['structural', 'panel', 'planed', 'deckingBoards_spruce', 'batten'],
  fixMat: () => 'stainless_a2',
  build(p, b) {
    const k = { b, p, zs: p.stand, zf: p.stand + FLOOR, zt: p.stand + FLOOR + p.boxes * HB };
    stand(k); floor(k);
    for (let i = 0; i < p.boxes; i++) box(k, k.zf + i * HB);
    cover(k); roof(k); report(k);
  },
};

/** Stand: two rails under the front and rear of the floor, two ties between them and four legs on the outside, for a wide base. */
function stand(k) {
  const { b, zs } = k, L = 260;
  b.begin('Stand', 'two rails under the front and rear of the hive, ties between them and legs on the outside');
  for (const s of [-1, 1]) {
    const A = axes(b, { o: [0, s * X, 0], u: [1, 0, 0], v: [0, -s, 0] });
    A.block('Stand rail', '45x95', [-L, 0, zs - 95], [L, S, zs], FRAME);
    for (const e of [-1, 1]) {
      A.block('Stand leg', '45x95', [e * L, -S, 0], [e * (L - 95), 0, zs], { ...FRAME, remark: 'on a paving slab' });
      for (const [du, z] of [[25, 25], [70, 70], [25, 70], [70, 25]]) A.screw([e * (L - du), -S, zs - z], [0, 1, 0], { through: S, receive: S, insertion: 35, type: 'structuralScrew5', label: 'leg–stand rail' });
    }
  }
  for (const e of [-1, 1]) {
    const a = e * (L - 110), c = a - e * S;
    b.block({ name: 'Stand tie', section: '45x95', ...FRAME, min: [Math.min(a, c), -X + S, zs - 95], max: [Math.max(a, c), X - S, zs] });
    for (const s of [-1, 1]) for (const z of [22, 73]) b.screw({ pos: [(a + c) / 2, s * X, zs - z], dir: [0, -s, 0], through: S, receive: 300, insertion: 55, type: 'structuralScrew5', label: 'stand rail–tie' });
  }
  b.end();
}

/** Mesh floor: frame with the entrance slit in front, mesh on ledges at the height of the entrance and an insert under it. */
function floor(k) {
  const { b, p, zs, zf } = k, side = { section: '28x70', groups: ['batten'] }, ze = zf - SLIT, i = IN / 2;
  b.begin('Mesh floor', `the front piece is ${SLIT} mm lower: that is the entrance`);
  for (const s of [-1, 1]) {
    b.block({ name: 'Floor side piece', ...side, rip: FLOOR, ripCuts: 1, min: [s > 0 ? i : -X, -X, zs], max: [s > 0 ? X : -i, X, zf] });
    b.block({ name: 'Mesh ledge', section: '15x27', ...PINE, glued: true, min: [s > 0 ? i - 15 : -i, -i, ze - 27], max: [s > 0 ? i : -i + 15, i, ze], remark: 'the mesh is stapled on it' });
    for (const y of [-150, 0, 150]) b.screw({ pos: [s * (i - 15), y, ze - 13.5], dir: [s, 0, 0], through: 15, receive: W, insertion: 20, type: 'woodScrew', label: 'mesh ledge–side piece (+ glue)' });
    b.glue(1);
    const ends = (y, zs2) => { for (const z of zs2) b.screw({ pos: [s * X, y, z], dir: [-s, 0, 0], through: W, receive: 300, insertion: 32, type: 'woodScrew', label: 'floor side piece–front and rear piece' }); };
    ends(-X + W / 2, [zs + 14, zs + 36]); ends(X - W / 2, [zs + 27, zs + 45]);
  }
  b.block({ name: 'Floor front piece', ...side, rip: FLOOR - SLIT, ripCuts: 1, min: [-i, -X, zs], max: [i, -i, ze], remark: `${SLIT} mm lower than the sides: entrance over the full width` });
  b.block({ name: 'Floor rear piece', ...side, rip: 38, ripCuts: 1, min: [-i, i, zf - 38], max: [i, X, zf], remark: 'the insert slides out under it' });
  b.cladding({ name: 'Hive mesh 3 mm', poly: [[-i, -i, ze], [i, -i, ze], [i, i, ze], [-i, i, ze]], n: Z, as: [1, 0, 0], t: 1, colour: '#8f9499', seeThrough: 0.5, kg: 0.2 });
  b.article('hiveMesh', 0.2, '390 × 400 mm, over the ledges, the edge of the front piece and against the rear piece');
  b.article('meshStaples', 1, 'hive mesh to ledges and front piece, every 40 mm');
  b.sheet({ name: 'Insert', kind: 'plywood', thickness: 9, min: [-i + 4, -i + 4, zs], max: [i - 4, X + 25, zs + 9], loose: 'slides in from the rear, on the stand rails', remark: 'to count mites or keep out the cold; out in summer' });
  if (p.landing) {
    b.block({ name: 'Landing board', section: '21x69', ...PINE, min: [-i, -X - 69, ze - 21], max: [i, -X, ze], remark: 'round the front edge' });
    for (const x of [-150, -50, 50, 150]) b.screw({ pos: [x, -i, ze - 10.5], dir: [0, -1, 0], through: W, receive: 69, insertion: 30, type: 'woodScrew', label: 'floor front piece–landing board' });
  }
  b.end();
}

/** One box: ends between the sides, with a glued strip on the outside of their top edge, so the frames hang on a rest of 10 mm. */
function box(k, z0) {
  const { b, p } = k, i = IN / 2, zr = z0 + HB - REST, panel = p.walls === 'panel';
  const wall = (name, x0, x1, y0, y1, h) => {
    if (panel) { b.sheet({ name, kind: 'gluedPanel_pine', thickness: W, min: [x0, y0, z0], max: [x1, y1, z0 + h], remark: 'grain horizontal' }); return; }
    for (const a of [0, h / 2]) b.block({ name, section: '28x145', ...WALL, glued: true, rip: h / 2, ripCuts: 2, min: [x0, y0, z0 + a], max: [x1, y1, z0 + a + h / 2], remark: 'rip both rounded edges off, glue edge to edge' });
    b.glue(1);
    const out = Math.abs(x0 + x1) > Math.abs(y0 + y1), m = [(x0 + x1) / 2, (y0 + y1) / 2];
    b.glueSeamLine(out ? [m[0], y0, z0 + h / 2] : [x0, m[1], z0 + h / 2], out ? [m[0], y1, z0 + h / 2] : [x1, m[1], z0 + h / 2]);
  };
  b.begin('Box', `inside ${IN} × ${IN}, ${HB} high: ten frames, brood box and super are the same`);
  for (const s of [-1, 1]) {
    wall('Box side', s > 0 ? i : -X, s > 0 ? X : -i, -X, X, HB);
    wall('Box end', -i, i, s > 0 ? i : -X, s > 0 ? X : -i, HB - REST);
    b.block({ name: 'Frame rest strip', section: '15x27', ...PINE, glued: true, rip: W - 10, ripCuts: 1, min: [-i, s > 0 ? i + 10 : -X, zr], max: [i, s > 0 ? X : -i - 10, zr + REST], remark: 'leaves a rest of 10 mm for the ears of the frames' });
    b.glue(1); b.glueSeamLine([-i, s * (i + 19), zr], [i, s * (i + 19), zr]);
    for (const e of [-1, 1]) for (const z of [25, 80, 135, 190]) b.screw({ pos: [e * X, s * (i + W / 2), z0 + z], dir: [-e, 0, 0], through: W, receive: 300, insertion: 45, type: 'deckScrew', label: 'box side–box end (+ glue)' });
    b.glue(2);
    b.block({ name: 'Hand grip', section: '21x43', ...PINE, glued: true, min: [s > 0 ? X : -X - 21, -130, z0 + 130], max: [s > 0 ? X + 21 : -X, 130, z0 + 173], chamfer: undefined, remark: 'bevel the top edge outwards, so rain runs off' });
    for (const y of [-105, -35, 35, 105]) b.screw({ pos: [s * i, y, z0 + 151 + (y > 0 ? 9 : -9)], dir: [-0 + s, 0, 0], through: W, receive: 21, insertion: 17, type: 'woodScrew', label: 'box side–hand grip, from inside (+ glue)' });
    b.glue(1);
  }
  frames(k, z0);
  b.end();
}

/** The frames in the box (bought): top bar with ears and the comb. */
function frames({ b }, z0) {
  const zt = z0 + HB - 5;
  for (let j = 0; j < LN.count; j++) {
    const x = (j - (LN.count - 1) / 2) * LN.pitch, slab = (name, w, L, za, h, colour) => b.cladding({ name, poly: [[x - w / 2, -L / 2, za], [x + w / 2, -L / 2, za], [x + w / 2, L / 2, za], [x - w / 2, L / 2, za]], n: Z, as: [0, 1, 0], t: h, colour, kg: 0.1 });
    slab('Top bar of the frame (LN)', 25, LN.bar, zt - LN.barT, LN.barT, '#e9cf9c');
    slab('Frame with foundation (LN)', 22, LN.L, zt - LN.H, LN.H - LN.barT, '#e3b04b');
  }
}

/** Inner cover: boards on two ledges, with insulation between the ledges. */
function cover(k) {
  const { b, zt } = k, c = X - 2.5, z1 = zt + COVER;
  b.begin('Inner cover', '5 mm smaller than the box, flat on it');
  for (const q of distribution(-c, c, 95, 0, 'full')) {
    b.block({ name: 'Cover board', section: '20x95', ...PANEL, works: true, rip: q.rip, ripCuts: q.rip ? 1 : 0, min: [q.a0, -c, zt], max: [q.a1, c, z1], loose: 'lies on the top box', remark: 'tongue and groove, planed side down' });
    const a = Math.max(q.a0, -165) + 10, e = Math.min(q.a1, 165) - 10;
    for (const s of [-1, 1]) for (const x of e - a > 25 ? [a, e] : [(a + e) / 2]) b.screw({ pos: [x, s * (c - 21.5), z1 + 21], dir: [0, 0, -1], through: 21, receive: COVER, insertion: 13, type: 'woodScrew', label: 'cover ledge–cover board' });
  }
  for (const s of [-1, 1]) b.block({ name: 'Cover ledge', section: '21x43', ...PINE, min: [-165, s > 0 ? c - 43 : -c, z1], max: [165, s > 0 ? c : -c + 43, z1 + 21] });
  const y = c - 45;
  b.cladding({ name: 'Insulation EPS 30 mm', poly: [[-165, -y, z1], [165, -y, z1], [165, y, z1], [-165, y, z1]], n: Z, as: [1, 0, 0], t: 30, colour: '#f4f4f0', kg: 0.05 });
  b.article('eps30', 0.2, 'loose between the ledges, on the inner cover');
  b.end();
}

/** Roof: two tapered bearers on the inner cover, a rim that grips over the top box, boards and roofing felt. */
function roof(k) {
  const { b, zt } = k, z1 = zt + COVER, R = X + 5, O = R + RIM, hf = 70, hr = 48, sl = (hf - hr) / (2 * R), low = zt - 25;
  const top = (y) => z1 + hr + (R - y) * sl, an = (Math.atan(sl) * 180) / Math.PI, ca = Math.cos(Math.atan(sl)), sa = Math.sin(Math.atan(sl));
  b.newUnit();
  b.begin('Roof', 'one loose piece: slopes to the rear, away from the entrance');
  const slope = (name, section, x, t, y0, y1, zl, extra) => b.part({ name, section, ...extra, poly: [[x, y0, zl], [x, y1, zl], [x, y1, top(y1)], [x, y0, top(y0)]], n: [1, 0, 0], as: [0, 1, 0], length: y1 - y0, remark: `top sawn sloping: ${Math.round(top(y0) - zl)} high in front, ${Math.round(top(y1) - zl)} at the rear` });
  for (const s of [-1, 1]) {
    slope('Roof bearer', '45x70', s > 0 ? R - S : -R, S, -R, R, z1, FRAME);
    slope('Rim side board', '22x120', s > 0 ? R : -O, RIM, -R, R, low, PANEL);
    for (const y of [-170, -60, 60, 170]) b.screw({ pos: [s * (R - S), y, z1 + 24 + (y < 0 ? 14 : 0)], dir: [s, 0, 0], through: S, receive: RIM, insertion: 15, type: 'woodScrew', label: 'roof bearer–rim board (from inside)' });
    const yo = s * R, h = top(s > 0 ? O : -R);
    b.block({ name: s < 0 ? 'Rim front board' : 'Rim rear board', section: '22x120', ...PANEL, rip: h - low < 119.9 ? h - low : undefined, ripCuts: 1, min: [-O, s > 0 ? R : -O, low], max: [O, s > 0 ? O : -R, h] });
    for (const e of [-1, 1]) for (const z of [62, 84]) b.screw({ pos: [e * (R - S / 2), s * O, low + z], dir: [0, -s, 0], through: RIM, receive: 300, insertion: 33, type: 'deckScrew', label: 'rim board–roof bearer' });
    void yo;
  }
  const d = [0, ca, -sa], n = [0, sa, ca], y0 = -O - 20, Ls = (2 * O + 40) / ca, x1 = O + 20;
  const Q = bevelledSurface([0, y0, top(y0)], d, n);
  roofBoarding(b, Q, { rows: distribution(0, Ls, 120, 0, 'full'), x0: -x1, x1, n, part: { name: 'Roof boarding', section: '20x120', ...PANEL, works: true, remark: 'tongue and groove' }, attach: (sm, q) => {
    const a = Math.max(q.a0, 45) + 12, e = Math.min(q.a1, Ls - 45) - 12;
    for (const s of [-1, 1]) for (const m of e - a > 25 ? [a, e] : [(a + e) / 2]) b.screw({ pos: Q(m, s * (R - S / 2), 20), dir: n.map((v) => -v), through: 20, receive: hr, insertion: 33, type: 'deckScrew', label: 'roof board–bearer (under the felt)' });
  } });
  roofCovering(b, Q, { kind: 'roofingFelt', s0: -3, s1: Ls + 3, x0: -x1 - 3, x1: x1 + 3, h: 20, n });
  dripEdge(b, Q, { s0: -3, s1: Ls + 3, x0: -x1 - 3, x1: x1 + 3, hTop: 22, flap: 26, edges: ['begin', 'end', 'left', 'right'], dir: d, article: false, label: 'Roofing felt, folded down' });
  b.article('roofingFeltStrip', 1, `one piece of ${Math.round(2 * x1 + 60)} × ${Math.round(Ls + 60)} mm, folded down over the edges and nailed under them`);
  b.article('roofingNail', 1, 'roofing felt, along the edges only');
  b.end();
  Object.assign(k, { x1, zTop: top(y0) + 22, y0, yr: O + 20, an });
}

function report(k) {
  const { b, p, zs, zf, zt, x1 } = k, i = IN / 2, frames10 = LN.count * p.boxes;
  b.article('hiveFrame', frames10, 'low normal (LN) 366 × 222 with spacers (Hoffman, 35 mm), wired, with foundation');
  b.article('hiveStrap', 1, 'round stand and hive: holds it together when it is pushed');
  b.anchorScrews(8); b.article('groundPeg', 2, 'one on each side, screwed to the stand rail: a storm tips an empty hive over');
  b.bending({ name: 'Stand rail (five full boxes)', L: 330, t: 95, w: S, P: 1000 });
  b.infoLine('Outside dimension (W × D × H)', `${Math.round(2 * x1)} × ${Math.round(k.yr - k.y0)} × ${Math.round(k.zTop)} mm`);
  b.infoLine('Frame', `low normal (LN) ${LN.L} × ${LN.H} mm, top bar ${LN.bar} mm, ${LN.count} per box, ${LN.pitch} mm centre to centre`);
  b.infoLine('Bee space', `${(IN - LN.L) / 2} mm beside the frames, ${HB - LN.H} mm between the frames of two boxes`);
  b.infoLine('Entrance', `${IN} × ${SLIT} mm: too low for a mouse`);
  b.infoLine('Weight', `full honey box approx. ${Math.round(LN.count * LN.honey + 9)} kg: lift with a straight back or take the frames out one by one`);
  b.message('info', 'Accuracy matters here: bees fill a gap under 6 mm with propolis and build comb in one over 9 mm. Rip all walls in one go and measure the inside with a real frame before the glue sets.');
  b.message('info', 'Paint or oil only the outside, and let it dry for weeks before the bees move in. The inside stays bare; use no preservative, pressure-treated timber or insecticide in or on the hive.');
  b.message('info', 'Beekeepers in Sweden report where their colonies stand to the county administrative board (länsstyrelsen), when they start and when they move them (lansstyrelsen.se, read 2026-12-26). Ask the bee inspector (bitillsynsman) before you buy or move bees.');
  b.message('info', 'Sizes follow the Danish standard for LN hives. We did not check boxes of every Swedish maker: compare the outside size (436 × 436 mm) before you mix them with bought ones.');
  b.size('front', [-X, 0, zf], [X, 0, zf], 'h', 'lower', 0);
  b.size('front', [-i, 0, zf], [i, 0, zf], 'h', 'lower', 1);
  b.size('front', [x1, 0, 0], [x1, 0, zs], 'v', 'right', 0);
  b.size('front', [x1, 0, zf], [x1, 0, zf + HB], 'v', 'right', 0);
  b.size('front', [-x1, 0, 0], [-x1, 0, k.zTop], 'v', 'left', 0);
  b.size('side', [0, -X, 0], [0, X, 0], 'h', 'lower', 0);
  b.size('side', [0, k.yr, zt - 25], [0, k.yr, k.zTop], 'v', 'right', 0);
  b.step('Rip the wall boards from 28 × 145: both edges off, two of the same width for each wall. Glue them edge to edge under clamps on a flat table and plane them flat.');
  b.step('Cut all sides and all ends in one go against a stop. Glue the rest strip on the outer half of the top edge of each end, flush with its outside.');
  b.step('Glue and screw the ends between the sides: equal diagonals and flat on the table, so the boxes stack without a gap. Glue the hand grips on and screw them from inside. Hang a frame in it: 7 mm on both sides.');
  b.step('Make the floor: sides on the front and rear piece, ledges flush with the front piece, mesh on top. Screw the landing board on from inside, if you make one. Slide the insert in from the rear; it lies on the rails of the stand.');
  b.step('Screw the boards of the inner cover on the two ledges and lay the insulation between them.');
  b.step('Saw the slope on the bearers and rim sides, screw them together, close the front and rear and screw the roof boards on. Fold the roofing felt over the edges like a parcel.');
  b.step('Set the stand level on paving slabs, the entrance to the south-east and out of the wind. Stack floor, boxes, cover and roof and pull the strap tight. Drive the pegs in and screw them to the stand.');
}
