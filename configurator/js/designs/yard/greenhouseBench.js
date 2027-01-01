// Staging for a greenhouse or polytunnel: slatted top (and shelf) that lies 20 mm below the long rails, so pots do not
// slide off and water runs through. Legs outside the rails, the slats on corner cleats, screwed from below.
import { axes, cornerCleat, distribution } from '../../blocks/basis.js';
import { brace } from '../../blocks/brace.js';
import { WOOD_OUTSIDE, finishParameter, fixMatParameter, number, speciesParameter } from '../../blocks/parameters.js';

const RH = 95, RT = 45, SLAT = 70, T = 28, LIP = 20, LOWER = 370, Q = 150;       // Q: kg per m² of wet soil in trays and pots

export default {
  id: 'greenhouseBench', name: 'Greenhouse staging', sv: 'Planteringsbord för växthus', category: 'Kitchen garden', outside: true,
  description: 'Potting and growing bench for a greenhouse or polytunnel: slatted top with a raised edge, one or two tiers, made for trays full of wet soil.',
  parameters: [
    number('length', 'Length', 1000, 2400, 2000, { step: 50, hint: 'greenhouse bay: 1070 mm; two bays: ± 2100' }), number('depth', 'Depth', 450, 700, 600), number('height', 'Working height (top of the rim)', 750, 950, 850),
    { id: 'tiers', label: 'Tiers', group: 'Layout', type: 'choice', defaultValue: '2', options: [{ value: '1', label: 'top only' }, { value: '2', label: 'top and lower shelf' }] },
    speciesParameter(WOOD_OUTSIDE), fixMatParameter('stainless_a2'), finishParameter('none'),
  ],
  groups: (p) => WOOD_OUTSIDE[p.material].groups,
  build(p, b) {
    const L = p.length, X = L / 2, Y = p.depth / 2, H = p.height, two = p.tiers === '2', yi = Y - RT;    // yi: inside of the legs
    const bays = Math.max(1, Math.ceil((L - 70) / 1100)), legX = Array.from({ length: bays + 1 }, (_, i) => -X + (i * (L - 70)) / bays);
    const k = { b, p, L, X, Y, H, two, yi, legX, bays };
    legs(k);
    tier(k, H, 'Top');
    if (two) tier(k, LOWER, 'Lower');
    // racking: a diagonal at the back between the lower ties or shelf and the top rail; over the end piece of the shelf, which hides the screws
    const v0 = two ? LOWER + 28 : 195, v1 = H - RH;
    if (v1 - v0 >= 180) diagonal(k, v0, v1);
    checks(k);
  },
};

/** Diagonal against the inner face of the rear legs, screwed from the front. */
function diagonal({ b, yi, legX }, v0, v1) {
  const A = axes(b), surface = yi - 22, u0 = legX[0], u1 = legX.at(-1) + 70;
  b.begin('Diagonal', 'on the inner face of the rear legs');
  const { centre } = brace(A, { name: 'Rear brace', size: '22x95', u0, v0, u1, v1, surface });
  for (const [i, x] of legX.entries()) {
    const u = x + 35, zs = i === 0 ? [v0 + 14, v0 + 40] : i === legX.length - 1 ? [v1 - 14, v1 - 40] : [centre(u) - 22, centre(u) + 22];
    for (const z of zs) A.screw([u, surface, z], [0, 1, 0], { through: 22, receive: RT, insertion: 28, type: 'woodScrew', label: 'diagonal–rear leg' });
  }
  b.end();
}

function legs({ b, two, yi, Y, H, legX }) {
  b.begin('Leg pairs', 'two legs with a cross tie');
  for (const x of legX) {
    for (const s of [-1, 1]) b.block({ name: 'Bench leg', section: '45x70', min: [x, s < 0 ? -Y : yi, 0], max: [x + 70, s < 0 ? -yi : Y, H], chamfer: { direction: [0, s, 1], size: 10 }, remark: 'treat the foot with end-grain preservative' });
    const z = two ? 200 : 125;
    b.block({ name: 'Cross tie', section: '45x70', min: [x + 12, -yi, z], max: [x + 57, yi, z + 70] });
    for (const s of [-1, 1]) for (const dz of [18, 52]) b.screw({ pos: [x + 35, s * Y, z + dz], dir: [0, -s, 0], through: RT, receive: 2 * yi, insertion: 55, type: 'structuralScrew5', label: 'leg–cross tie' });
  }
  b.end();
}

/** One level: two long rails inside the legs, a cleat on each, slats across. zt: top of the rails. */
function tier(k, zt, name) {
  const { b, X, Y, yi, legX } = k, A = axes(b);
  b.begin(`${name} shelf`, 'two long rails bolted to the legs, cleats, slats screwed from below');
  const zs = zt - LIP, yr = yi - RT;
  for (const s of [-1, 1]) {
    b.block({ name: 'Long rail', section: '45x95', min: [-X, s < 0 ? -yi : yr, zt - RH], max: [X, s < 0 ? -yr : yi, zt], chamfer: { direction: [0, 0, 1], size: 8 } });
    for (const x of legX) for (const [dx, dz] of [[32, 38], [38, 70]]) b.bolt({ pos: [x + dx, s * Y, zt - dz], dir: [0, -s, 0], clamp: 2 * RT, d: 8, label: 'leg–long rail' });
  }
  const cleats = [-1, 1].map((s) => cornerCleat(A, { name: 'Long rail cleat', u0: -X, u1: X, v: s * yr, side: -s, z: zs - T, receive: RT, label: 'corner cleat–long rail (+ glue)' }));
  // end rails close the frame, so the outer slats and the rim are held
  for (const e of [-1, 1]) {
    const x0 = e < 0 ? -X : X - RT;
    b.block({ name: 'Rim end piece', section: '45x45', min: [x0, -yr, zs], max: [x0 + RT, yr, zs + RT], remark: 'on the slats, closes the rim' });
  }
  const slats = distribution(-X, X, SLAT, 12, 'equal');
  for (const [i, q] of slats.entries()) {
    b.block({ name: 'Bench slat', section: '28x70', min: [q.a0, -yr, zs - T], max: [q.a1, yr, zs], rip: q.a1 - q.a0 < SLAT - 0.01 ? q.a1 - q.a0 : undefined, ripCuts: 1, visible: 'upper' });
    for (const c of cleats) for (const u of q.a1 - q.a0 >= 60 ? [q.a0 + 17, q.a1 - 17] : [(q.a0 + q.a1) / 2]) c.lower(u, { receive: T, label: 'slat–cleat (from below)' });
    if (i === 0 || i === slats.length - 1) for (const f of [-0.6, 0, 0.6]) b.screw({ pos: [i === 0 ? -X + 22 : X - 22, f * yr, zs - T], dir: [0, 0, 1], through: T, receive: RT, insertion: 30, type: 'deckScrew', label: 'slat–rim end piece (from below)' });
  }
  b.end();
}

function checks({ b, p, X, Y, H, two, yi, legX, bays }) {
  const span = legX[1] - legX[0], depth = 2 * (yi - RT), kgm = (Q * depth) / 1000 / 2;          // kg per m on one long rail
  const load = 0.625 * kgm * (span / 1000) * 9.81;
  b.bending({ name: 'Long rail (wet soil, 150 kg per m²)', L: span, t: RH, w: RT, n: 1, P: load, duration: 'long', limit: 200 });
  b.bending({ name: 'Slat (wet soil, 150 kg per m²)', L: depth, t: T, w: SLAT, n: 1, P: (0.625 * Q * 9.81 * depth * 82) / 1e6, duration: 'long' });
  b.bending({ name: 'Long rail (someone leans on it, 80 kg)', L: span, t: RH, w: RT, n: 1, P: 800 });
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [legX[0], 0, 0], [legX[1], 0, 0], 'h', 'lower', 1);
  b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
  if (two) b.size('front', [-X, 0, 0], [-X, 0, LOWER], 'v', 'left', 1);
  b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
  const area = ((2 * X - 2 * RT) * depth) / 1e6;
  b.infoLine('Outside dimension', `${p.length} × ${p.depth} × ${H} mm`);
  b.infoLine('Growing area', `${(area * (two ? 2 : 1)).toFixed(1)} m²`);
  b.infoLine('Load', `${Math.round((area * Q) / 10) * 10} kg per shelf (150 kg per m²)`);
  b.infoLine('Legs', `${2 * (bays + 1)}`);
  // where the arch of a polytunnel of 5 m comes at the height of pots on the bench (semicircle, radius 2.5 m)
  const z = H + 150, inset = 2500 - Math.sqrt(2500 ** 2 - z ** 2);
  b.infoLine('Distance from the sill in a 5 m polytunnel', `± ${Math.ceil(inset / 10) * 10} mm`);
  b.message('info', 'Fits along the long wall of the greenhouse design: at 3600 mm wide two benches of 600 mm leave a path of 2100 mm. In a polytunnel the arch comes in: stand the bench away from the sill.');
  b.message('info', 'Stand the legs on slabs or boards, not in wet soil, and level the bench: water then drains evenly. Hose it down and check the screws each spring.');
  b.step('Cut all parts. Screw the cross ties between the legs to make the leg pairs.');
  b.step('Bolt the long rails inside the legs, first the top ones, on a flat floor; check the diagonals and stand the bench up.');
  b.step('Glue and screw the cleats inside the rails, 48 mm below their top edge.');
  b.step('Lay the slats on the cleats with 12 mm gaps and screw them from below; the two end pieces close the raised edge.');
  if (H - RH - (two ? LOWER : 195) >= 180) b.step('Screw the diagonal on the inner face of the rear legs, from the front.');
}
