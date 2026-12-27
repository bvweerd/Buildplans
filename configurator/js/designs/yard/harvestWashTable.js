// Outdoor table for washing vegetables: a bought inset sink or tub in a framed opening at one end, slats to drain on at
// the other, a slatted shelf and, if wanted, a post with a hose tap. Cold water from the garden hose only.
import { axes, cornerCleat, distribution } from '../../blocks/basis.js';
import { template } from '../../language.js';
import { WOOD_OUTSIDE, finishParameter, fixMatParameter, number, speciesParameter } from '../../blocks/parameters.js';

const T = 28, RH = 95, RT = 45, LEG = 70, SLAT = 70, SHELF = 230, SH = 70;
// opening in the top and the basin that goes in it
const BASINS = {
  sink: { article: 'inletSink', ox: 410, oy: 410, rx: 440, ry: 440, deep: 180, bx: 400, by: 400, colour: '#c3c8cc', label: 'stainless inset sink 440 × 440 mm' },
  tub: { article: 'mortarTub', ox: 560, oy: 360, rx: 600, ry: 400, deep: 220, bx: 540, by: 340, colour: '#3c4043', label: 'plastic tub 600 × 400 mm that hangs by its rim' },
};

export default {
  id: 'harvestWashTable', name: 'Vegetable washing table', sv: 'Sköljbänk för skörden', category: 'Garden & patio', outside: true,
  description: 'Table for washing the harvest outdoors: a bought sink or tub at one end, slats to drain on, a shelf for crates and a hose tap on a post. Cold water from the garden hose only, nothing to plumb.',
  parameters: [
    number('length', 'Length', 1300, 2000, 1500, { step: 50 }), number('depth', 'Depth', 600, 700, 600), number('height', 'Working height', 850, 950, 900, { hint: 'about 100 mm below your elbow' }),
    { id: 'basin', label: 'Basin', group: 'Layout', type: 'choice', defaultValue: 'sink', options: Object.entries(BASINS).map(([value, x]) => ({ value, label: x.label })), hint: 'buy it first and measure its rim' },
    { id: 'side', label: 'Basin on the', group: 'Layout', type: 'choice', defaultValue: 'left', options: [{ value: 'left', label: 'left' }, { value: 'right', label: 'right' }] },
    { id: 'tapPost', label: 'Post with a hose tap', group: 'Layout', type: 'tick', defaultValue: true },
    speciesParameter(WOOD_OUTSIDE), fixMatParameter('stainless_a2'), finishParameter('none'),
  ],
  groups: (p) => WOOD_OUTSIDE[p.material].groups,
  build(p, b) {
    const B = BASINS[p.basin] ?? BASINS.sink, depth = Math.min(p.depth, B.oy + 290), X = p.length / 2, Y = depth / 2, H = p.height, s = p.side === 'right' ? -1 : 1;
    // local axes with the basin always at low u
    const A = axes(b, { u: [s, 0, 0], v: [0, 1, 0] }), END = 120, zone = B.ox + 2 * END;
    if (depth < p.depth) b.adjusted(template('Depth set to {d} mm: beside the opening for this basin one board of 145 mm has to be enough.', { d: depth }));
    const k = { p, b, A, B, X, Y, H, s, END, zone, c0: -X + END, c1: -X + END + B.ox, yi: Y - RT, legU: X - RT - LEG, post: p.tapPost };
    b.begin('Base', 'four legs, rails bolted outside the legs, end rails and the shelf rails');
    base(k);
    b.end();
    top(k);
    shelf(k);
    if (p.tapPost) tapPost(k);
    basin(k);
    strength(k);
    texts(k);
  },
};

/** Two rails along the front and rear and two across the ends, at height z (underside); the legs stand inside them. */
function railRing({ b, A, X, Y, yi, legU }, z, h, name) {
  const section = h > 70 ? '45x95' : '45x70';
  for (const d of [-1, 1]) {
    const v0 = d < 0 ? -Y : yi;
    A.block(`${name} rail`, section, [-X, v0, z], [X, v0 + RT, z + h]);
    for (const e of [-1, 1]) {
      const u = e * (legU + LEG / 2), zs = h > 70 ? [z + 23, z + 53] : [z + 22, z + 48];
      for (const [i, zb] of zs.entries()) b.bolt({ pos: A.p(u + (h > 70 ? 0 : i ? 14 : -14), d * Y, zb), dir: A.d(0, -d, 0), clamp: RT + LEG, d: 8, label: 'rail–leg' });
    }
  }
  for (const e of [-1, 1]) {
    A.block(`${name} end rail`, section, [e < 0 ? -X : X - RT, -yi, z], [e < 0 ? -X + RT : X, yi, z + h]);
    for (const d of [-1, 1]) for (const zb of [z + h * 0.3, z + h * 0.7]) A.screw([e * X, d * (yi - LEG / 2), zb], [-e, 0, 0], { through: RT, receive: LEG, insertion: 50, type: 'structuralScrew5', label: 'end rail–leg' });
  }
}

function base(k) {
  const { A, yi, legU, H } = k;
  for (const e of [-1, 1]) for (const d of [-1, 1]) A.block('Leg', '70x70', [e < 0 ? -legU - LEG : legU, d < 0 ? -yi : yi - LEG, 0], [e < 0 ? -legU : legU + LEG, d < 0 ? -yi + LEG : yi, H - T], { remark: 'treat the foot with end-grain preservative; stand it on a slab' });
  railRing(k, H - T - RH, RH, 'Top');
  railRing(k, SHELF, SH, 'Shelf');
}

/** Lying cleats 28 × 45 inside the long rails, in the free stretches between legs and bearer; returns them per side. */
function longCleats({ A, yi }, z, stretches) {
  return [-1, 1].map((d) => stretches.map(([u0, u1]) => ({ u0, u1, c: cornerCleat(A, { name: 'Long rail cleat', u0, u1, v: d * yi, side: -d, z, receive: RT, label: 'corner cleat–long rail (+ glue)' }) })));
}

function top(k) {
  const { b, A, B, X, Y, H, yi, legU, c0, c1, zone } = k, zt = H - T, legI = legU;
  // bearer under the inner edge of the opening: the side strip and the first cleat behind it rest on it
  A.block('Basin bearer', '45x95', [c1, -yi, zt - RH], [c1 + RT, yi, zt], { remark: 'carries the inner edge of the opening' });
  for (const d of [-1, 1]) for (const dz of [25, 70]) A.screw([c1 + RT / 2, d * Y, zt - dz], [0, -d, 0], { through: RT, receive: yi, insertion: 55, type: 'structuralScrew5', label: 'long rail–basin bearer' });
  const long = longCleats(k, zt, [[-legI, c1], [c1 + RT, legI]].filter(([a, c]) => c - a > 60));
  const end = cornerCleat(axes(b, { u: A.d(0, 1, 0), v: A.d(1, 0, 0) }), { name: 'End rail cleat', u0: -yi + LEG, u1: yi - LEG, v: -X + RT, side: 1, z: zt, receive: RT, label: 'corner cleat–end rail (+ glue)' });
  const far = cornerCleat(axes(b, { u: A.d(0, 1, 0), v: A.d(1, 0, 0) }), { name: 'End rail cleat', u0: -yi + LEG, u1: yi - LEG, v: X - RT, side: -1, z: zt, receive: RT, label: 'corner cleat–end rail (+ glue)' });
  const mid = cornerCleat(axes(b, { u: A.d(0, 1, 0), v: A.d(1, 0, 0) }), { name: 'Bearer cleat', u0: -yi + 45, u1: yi - 45, v: c1 + RT, side: 1, z: zt, receive: RT, label: 'corner cleat–bearer (+ glue)' });
  /** screws from below through the long cleats under [u0, u1]; returns how many places were found */
  const fromBelow = (u0, u1, d, label) => {
    let n = 0;
    for (const { u0: a, u1: c, c: cl } of long[d < 0 ? 0 : 1]) {
      const lo = Math.max(u0 + 12, a + 10), hi = Math.min(u1 - 12, c - 10);
      if (hi < lo) continue;
      for (const u of hi - lo >= 30 ? [lo, hi] : [(lo + hi) / 2]) { cl.lower(u, { receive: T, label }); n++; }
    }
    return n;
  };
  b.begin('Counter', 'boards round the opening, screwed from below through the cleats');
  const strip = (name, u0, u1, v0, v1) => A.block(name, '28x145', [u0, v0, zt], [u1, v1, H], { rip: Math.min(u1 - u0, v1 - v0) < 144.9 ? Math.min(u1 - u0, v1 - v0) : undefined, ripCuts: 1, visible: 'upper' });
  for (const d of [-1, 1]) {
    strip('Counter board (front and rear)', -X, -X + zone, d < 0 ? -Y : B.oy / 2, d < 0 ? -B.oy / 2 : Y);
    fromBelow(-X, -X + zone, d, 'counter board–cleat (from below)');
  }
  strip('Counter board (side)', -X, c0, -B.oy / 2, B.oy / 2);
  for (const v of [-B.oy / 2 + 40, B.oy / 2 - 40]) end.lower(v, { receive: T, label: 'counter board–cleat (from below)', dv: 8 });
  strip('Counter board (side)', c1, -X + zone, -B.oy / 2, B.oy / 2);
  for (const v of [-B.oy / 2 + 40, B.oy / 2 - 40]) mid.lower(v, { receive: T, label: 'counter board–cleat (from below)' });
  b.end();
  b.begin('Draining slats', 'slats from front to rear with gaps, screwed from below');
  const rows = distribution(-X + zone + 8, X, SLAT, 8, 'equal');
  for (const q of rows) {
    A.block('Draining slat', '28x70', [q.a0, -Y, zt], [q.a1, Y, H], { rip: q.a1 - q.a0 < SLAT - 0.01 ? q.a1 - q.a0 : undefined, ripCuts: 1, visible: 'upper', remark: 'round over the top edges' });
    let n = 0;
    for (const d of [-1, 1]) n += fromBelow(q.a0, q.a1, d, 'slat–cleat (from below)');
    // the last slats lie over the legs: there the end rail cleat holds them
    if (!n) for (const v of [-80, 80]) far.lower(v, { receive: T, label: 'slat–cleat (from below)', dv: Math.max(-12, Math.min(12, (q.a0 + q.a1) / 2 - (X - RT - 22.5))) });
  }
  b.end();
}

function shelf(k) {
  const { b, A, Y, yi, legU } = k, zt = SHELF + SH, u1 = legU - 6;
  const cleats = longCleats(k, zt, [[-legU, legU]]);
  b.begin('Shelf', 'slats from front to rear between the legs, screwed from below');
  for (const q of distribution(-u1, u1, SLAT, 18, 'equal')) {
    A.block('Shelf slat', '28x70', [q.a0, -Y, zt], [q.a1, Y, zt + T], { rip: q.a1 - q.a0 < SLAT - 0.01 ? q.a1 - q.a0 : undefined, ripCuts: 1, visible: 'upper' });
    for (const side of cleats) for (const u of [q.a0 + 17, q.a1 - 17]) side[0].c.lower(u, { receive: T, label: 'slat–cleat (from below)' });
  }
  b.end();
}

/** Post of 70 × 70 behind the basin, bolted to the rear rails, with a tap that hangs over the basin. */
function tapPost(k) {
  const { b, A, Y, H, c0, c1 } = k, u = (c0 + c1) / 2, top = H + 420;
  A.block('Tap post', '70x70', [u - 35, Y, 0], [u + 35, Y + 70, top], { chamfer: { direction: [0, 0, 1], size: 10 }, remark: 'bevel the top so water runs off' });
  for (const [z, du] of [[H - T - 62, 0], [H - T - 32, 0], [SHELF + 22, -14], [SHELF + 48, 14]]) b.bolt({ pos: A.p(u + du, Y + 70, z), dir: A.d(0, -1, 0), clamp: 70 + RT, d: 8, label: 'tap post–rail' });
  b.hardware({ id: 'gardenTap', pos: A.p(u, Y, H + 300), n: A.d(0, -1, 0), as: [0, 0, 1], size: [90, 60, 12], label: 'hose tap', explanation: 'on the front of the post; the garden hose is clipped on behind the post', colour: '#b08d3a' });
  const tube = (u0, u1, v0, v1, z0, z1) => b.cladding({ name: 'Tap spout', poly: [A.p(u0, v0, z0), A.p(u1, v0, z0), A.p(u1, v1, z0), A.p(u0, v1, z0)], n: [0, 0, 1], as: A.d(1, 0, 0), t: z1 - z0, colour: '#b08d3a', kg: 0.3 });
  tube(u - 10, u + 10, Y - 160, Y - 12, H + 305, H + 325);
  tube(u - 10, u + 10, Y - 160, Y - 140, H + 265, H + 305);
}

function basin(k) {
  const { b, A, B, H, c0, c1 } = k, u = (c0 + c1) / 2;
  const slab = (name, u0, u1, v0, v1, z0, z1) => b.cladding({ name, poly: [A.p(u0, v0, z0), A.p(u1, v0, z0), A.p(u1, v1, z0), A.p(u0, v1, z0)], n: [0, 0, 1], as: A.d(1, 0, 0), t: z1 - z0, colour: B.colour, kg: 0.4 });
  const bx = B.bx / 2, by = B.by / 2, rx = B.rx / 2, ry = B.ry / 2;
  for (const d of [-1, 1]) {
    slab('Basin rim (bought)', u - rx, u + rx, d < 0 ? -ry : by, d < 0 ? -by : ry, H, H + 4);
    slab('Basin rim (bought)', d < 0 ? u - rx : u + bx, d < 0 ? u - bx : u + rx, -by, by, H, H + 4);
    slab('Basin wall', u - bx, u + bx, d < 0 ? -by : by - 3, d < 0 ? -by + 3 : by, H - B.deep, H);
    slab('Basin wall', d < 0 ? u - bx : u + bx - 3, d < 0 ? u - bx + 3 : u + bx, -by + 3, by - 3, H - B.deep, H);
  }
  slab('Basin bottom', u - bx, u + bx, -by, by, H - B.deep - 3, H - B.deep);
  b.article(B.article, 1, 'lies in the opening of the counter');
  b.article('sealant', 1, 'bead under the rim of the sink or tub, so no water runs into the wood');
}

function strength({ b, p, B, X, Y, H, zone }) {
  const litres = Math.round((B.bx * B.by * (B.deep - 30)) / 1e6);
  b.bending({ name: 'Long rail (full basin and someone leaning on it)', L: 2 * (X - RT - LEG / 2), t: RH, w: RT, n: 1, P: 600 + (litres * 10) / 2, duration: 'short' });
  b.bending({ name: 'Draining slats (two full crates)', L: 2 * Y - RT, t: T, w: SLAT, n: 4, P: 600 });
  b.bending({ name: 'Counter board beside the opening (leaning on it)', L: B.ox, t: T, w: Y - B.oy / 2, n: 1, P: 600 });
  b.tilt({ name: 'leaning with 40 kg on the front edge', P: 400, armLoad: 45, armWeight: Y - RT, extraKg: 5 });
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
  b.size('front', [-X, 0, 0], [-X, 0, SHELF + SH + T], 'v', 'left', 1);
  b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
  b.size('side', [0, Y, 0], [0, Y, H], 'v', 'right', 0);
  const s = p.side === 'right' ? -1 : 1;
  b.size('upper', [s * (-X + (zone - B.ox) / 2), -B.oy / 2, H], [s * (-X + (zone + B.ox) / 2), -B.oy / 2, H], 'h', 'lower', 0);
  b.infoLine('Outside dimension', `${p.length} × ${2 * Y + (p.tapPost ? 70 : 0)} × ${p.tapPost ? H + 420 : H} mm`);
  b.infoLine('Opening in the counter', `${B.ox} × ${B.oy} mm`);
  b.infoLine('Draining area', `${p.length - zone} × ${2 * Y} mm`);
  b.infoLine('Basin content', `± ${litres} l`);
}

function texts({ b, p }) {
  b.message('info', 'Measure the sink or tub before you saw: the opening must be 15–20 mm smaller than its rim on every side. A rim smaller than that falls through.');
  b.message('info', 'Cold water from the garden hose only, and only soil and vegetables in it, no soap: greywater has rules of its own. Let the drain hose end in a bucket or in a pit filled with stones, well away from the house and from a well.');
  b.message('info', 'Before the first frost: close the water inside, uncouple the hose, open the tap and empty the basin and its drain.');
  b.step('Cut all parts. Stand two legs with the long rails on a flat floor, clamp, check for square and drill for the carriage bolts; do the same at the rear.');
  b.step('Stand the two sides up and screw on the end rails and the shelf end rails; check the diagonals seen from above.');
  b.step('Fit the basin bearer between the long rails, then glue and screw the corner cleats flush with the top of rails and bearer.');
  b.step('Lay the counter boards upside down in place, mark the opening, turn the table over your head or lie under it and screw up through the cleats. Do the same with the draining slats, with a spacer of 8 mm.');
  b.step('Screw on the shelf slats from below.');
  if (p.tapPost) b.step('Bolt the tap post to the two rear rails, screw the tap on it and couple the hose behind the post.');
  b.step('Run a bead of sealant round the opening and set the sink or tub in it. Fit the waste and a drain hose.');
}
