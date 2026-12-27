// Hand cart with two bought pneumatic wheels on a steel axle. Two beams 45 × 95 carry cross bearers, a plank floor and fixed
// sides on bolted stakes; the end boards slide out of grooves. A sloped handle brings the grip to hand height while the floor
// stays level. The axle lies a little behind the middle, so the cart rests on its two front legs; the rear legs stop it from
// tipping back.
import { WOOD_OUTSIDE, finishParameter, fixMatParameter, number, speciesParameter } from '../../blocks/parameters.js';
import { distribution } from '../../blocks/basis.js';
import { elasticity } from '../../core/strength.js';

const R = 200, Z0 = 238, H = 95, ZF = Z0 + H + H, XA = -120, SIDE = 190;    // wheel radius, underside of the beams, top of bearers
const LOADS = {
  l100: { kg: 100, d: 20, label: '100 kg (axle Ø20)' },
  l150: { kg: 150, d: 20, label: '150 kg (axle Ø20)' },
  l200: { kg: 200, d: 25, label: '200 kg (axle Ø25)' },
};

export default {
  id: 'gardenCart', name: 'Garden hand cart', sv: 'Trädgårdskärra', category: 'Yard & outdoor living', outside: true,
  description: 'Two-wheeled hand cart with bought pneumatic wheels: a plank box with end boards that lift out, a handle at hand height and legs that keep it level and stop it tipping back.',
  parameters: [
    number('length', 'Box length (outside)', 800, 1200, 1000), number('width', 'Box width (inside)', 500, 700, 600),
    { id: 'load', label: 'Load', group: 'Load', type: 'choice', defaultValue: 'l150', options: Object.entries(LOADS).map(([value, x]) => ({ value, label: x.label })) },
    number('handle', 'Handle height', 850, 1000, 900, { hint: 'about the height of your hand with the arm hanging, plus 50 mm' }),
    speciesParameter(WOOD_OUTSIDE), fixMatParameter('hotDipGalvanised'), finishParameter('none'),
  ],
  groups: (p) => WOOD_OUTSIDE[p.material].groups,
  build(p, b) {
    const load = LOADS[p.load] ?? LOADS.l150, L = p.length, X = L / 2, yi = p.width / 2;
    // beams: under the stakes; bearers stick out 15 mm past the stakes
    const k = { b, p, load, L, X, yi, yb: yi + 22, yo: yi + 67, ye: yi + 82 };
    chassis(k);
    floorAndSides(k);
    ends(k);
    handle(k);
    legs(k);
    wheels(k);
    checks(k);
    texts(k);
  },
};

const bearerX = ({ X, L }) => (L > 1050 ? [-X, -X / 3 - 22.5, X / 3 - 22.5, X - 45] : [-X, -22.5, X - 45]);

function chassis(k) {
  const { b, X, yb, yo, ye } = k;
  b.begin('Chassis', 'two beams with cross bearers on top and a block under each for the axle');
  for (const s of [-1, 1]) {
    const y = s < 0 ? [-yo, -yb] : [yb, yo];
    b.block({ name: 'Cart beam', section: '45x95', min: [-X, y[0], Z0], max: [X + 150, y[1], Z0 + H], chamfer: { direction: [1, 0, -1], size: 30 } });
    b.block({ name: 'Axle block', section: '28x45', min: [XA - 100, (y[0] + y[1]) / 2 - 22.5, Z0 - 28], max: [XA + 100, (y[0] + y[1]) / 2 + 22.5, Z0], remark: 'under the beam, holds the axle down to the right height' });
    for (const dx of [-80, -40, 40, 80]) b.screw({ pos: [XA + dx, (y[0] + y[1]) / 2, Z0 - 28], dir: [0, 0, 1], through: 28, receive: H, insertion: 50, type: 'structuralScrew5', label: 'axle block–cart beam' });
  }
  for (const x of bearerX(k)) {
    b.block({ name: 'Cart bearer', section: '45x95', min: [x, -ye, Z0 + H], max: [x + 45, ye, ZF] });
    for (const s of [-1, 1]) for (const dy of [-10, 10]) b.screw({ pos: [x + 22.5, s * (yb + 22.5) + dy, ZF], dir: [0, 0, -1], through: H, receive: H, insertion: 60, type: 'structuralScrew6', label: 'bearer–cart beam (from above, under the floor)' });
  }
  b.end();
}

function floorAndSides(k) {
  const { b, X, yi, yb } = k, top = ZF + 28;
  b.begin('Floor', 'planks along the cart on the bearers');
  for (const q of distribution(-yb, yb, 120, 4, 'equal')) {
    b.block({ name: 'Cart floor plank', section: '28x120', min: [-X, q.a0, ZF], max: [X, q.a1, top], rip: q.a1 - q.a0 < 119.9 ? q.a1 - q.a0 : undefined, ripCuts: 1 });
    for (const x of bearerX(k)) for (const y of q.a1 - q.a0 >= 70 ? [q.a0 + 22, q.a1 - 22] : [(q.a0 + q.a1) / 2]) b.screw({ pos: [x + 22.5, y, top], dir: [0, 0, -1], through: 28, receive: H, insertion: 40, type: 'deckScrew', label: 'floor plank–bearer' });
  }
  b.end();
  // stakes beside the bearers, side boards inside them
  const posts = bearerX(k).map((x, i, all) => (i === all.length - 1 ? x - 45 : x + 45));
  b.begin('Sides', 'stakes bolted to the bearers, two boards inside them and laths for the end boards');
  for (const s of [-1, 1]) {
    const y = (a, c) => (s < 0 ? [-c, -a] : [a, c]);
    for (const x of posts) {
      const [y0, y1] = y(yb, yb + 45);
      b.block({ name: 'Side stake', section: '45x45', min: [x, y0, Z0 + H], max: [x + 45, y1, top + SIDE], chamfer: { direction: [0, 0, 1], size: 8 }, remark: 'bolted to the side of the bearer' });
      const face = x > (bearerX(k).at(-1) ?? 0) - 60 ? x : x + 45, dir = face === x ? 1 : -1;
      for (const z of [Z0 + H + 37, ZF - 25]) b.bolt({ pos: [face, s * (yb + 22.5), z], dir: [dir, 0, 0], clamp: 90, d: 8, label: 'side stake–bearer' });
    }
    for (const z of [top, top + 95]) {
      const [y0, y1] = y(yi, yb);
      b.block({ name: 'Side board', section: '22x95', min: [-X, y0, z], max: [X, y1, z + 95] });
      for (const x of posts) for (const dz of [24, 71]) b.screw({ pos: [x + 22.5, s * yi, z + dz], dir: [0, s, 0], through: 22, receive: 45, insertion: 28, type: 'deckScrew', label: 'side board–stake (from inside)' });
    }
    const [l0, l1] = y(yi - 28, yi);
    for (const [x0] of /** @type {[number][]} */ ([[-X], [-X + 69], [X - 45], [X - 114]])) {
      b.block({ name: 'Groove lath', section: '28x45', min: [x0, l0, top], max: [x0 + 45, l1, top + SIDE] });
      for (const z of [top + 30, top + SIDE - 30]) b.screw({ pos: [x0 + 22.5, s * (yi - 28), z], dir: [0, s, 0], through: 28, receive: 22, insertion: 16, type: 'deckScrew', label: 'groove lath–side board' });
    }
  }
  b.end();
}

/** End boards with two battens: they drop into the grooves and lift out. */
function ends(k) {
  const { b, X, yi } = k, top = ZF + 28;
  for (const [x0, out] of /** @type {[number, number][]} */ ([[-X + 46, -1], [X - 68, 1]])) {
    b.begin('End board', 'two boards on two battens, lifts out of the grooves');
    for (const z of [top, top + 95]) b.block({ name: 'End board plank', section: '22x95', min: [x0, -yi + 2, z], max: [x0 + 22, yi - 2, z + 95], loose: 'slides in the grooves of the sides' });
    const xi = out < 0 ? x0 + 22 : x0 - 28;
    for (const s of [-1, 1]) {
      const y0 = s < 0 ? -yi + 40 : yi - 85;
      b.block({ name: 'End board batten', section: '28x45', min: [xi, y0, top + 8], max: [xi + 28, y0 + 45, top + SIDE - 8], loose: 'on the end board' });
      for (const z of [top + 35, top + 75, top + 120, top + 160]) b.screw({ pos: [out < 0 ? xi + 28 : xi, y0 + 22.5, z], dir: [out, 0, 0], through: 28, receive: 22, insertion: 16, type: 'deckScrew', label: 'batten–end board' });
    }
    b.hole({ pos: [x0, -45, top + 150], dir: [1, 0, 0], d: 30, L: 22, to: [x0, 45, top + 150], label: 'hand hole 30 × 120 (2× Ø30 centre to centre 90, cut out in between)' });
    b.end();
  }
}

/** Two sloped uprights bolted to the inside of the beams, with the grip on their rear face. */
function handle(k) {
  const { b, p, X, yb } = k, a = (60 * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  const x0 = X + 75, z0 = Z0 + H / 2, top = p.handle + 22;
  const at = (z, o) => x0 + (z - z0) / Math.tan(a) + o / s;         // x on the upright: o = offset square to it, forwards
  const zb = Z0 - 30;
  b.begin('Handle', 'two sloped uprights, a brace and the grip');
  for (const e of [-1, 1]) {
    const y = e < 0 ? -yb : yb - 45;
    b.part({ name: 'Handle upright', section: '45x70', poly: [[at(zb, -35), y, zb], [at(zb, 35), y, zb], [at(top, 35), y, top], [at(top, -35), y, top]], n: [0, 1, 0], as: [c, 0, s], length: (top - zb) / s + 40, angleA: 30, angleB: 30, remark: 'both ends sawn level' });
    for (const z of [Z0 + 25, Z0 + 70]) b.bolt({ pos: [at(z, 0), e * (yb - 45), z], dir: [0, e, 0], clamp: 90, d: 10, label: 'handle upright–cart beam' });
  }
  const zm = 560;
  b.block({ name: 'Handle brace', section: '45x70', min: [at(zm, 0) - 22, -yb + 45, zm - 35], max: [at(zm, 0) + 23, yb - 45, zm + 35] });
  for (const e of [-1, 1]) for (const dz of [-18, 18]) b.screw({ pos: [at(zm + dz, 0), e * yb, zm + dz], dir: [0, -e, 0], through: 45, receive: 2 * yb - 90, insertion: 55, type: 'structuralScrew5', label: 'upright–handle brace' });
  // the grip lies against the rear face of the uprights: pulling presses it on, the screws only hold it in place
  const zg = p.handle, n = [-s, 0, c], u = [c, 0, s];
  const G = (t, o, y) => [at(zg, -35) + u[0] * t + n[0] * o, y, zg + u[2] * t + n[2] * o];
  b.part({ name: 'Grip', section: '45x45', poly: [G(-22, 0, -yb - 40), G(23, 0, -yb - 40), G(23, 0, yb + 40), G(-22, 0, yb + 40)], n, as: [0, 1, 0], length: 2 * yb + 80, remark: 'round all four edges well (radius 10 mm)' });
  for (const e of [-1, 1]) for (const t of [0, 14]) b.screw({ pos: G(t, 45, e * (yb - 22.5)), dir: n.map((v) => -v), through: 45, receive: 70, insertion: 35, type: 'structuralScrew5', label: 'grip–upright' });
  b.end();
}

function legs(k) {
  const { b, X, yb } = k;
  b.begin('Legs', 'front legs that the cart rests on, shorter rear legs against tipping');
  for (const [name, x0, z0] of /** @type {[string, number, number][]} */ ([['Front leg', X - 115, 0], ['Rear leg', -X + 45, 60]])) {
    for (const s of [-1, 1]) {
      const y = s < 0 ? [-yb, -yb + 45] : [yb - 45, yb];
      b.block({ name, section: '45x70', min: [x0, y[0], z0], max: [x0 + 70, y[1], Z0 + H], chamfer: { direction: [0, 0, -1], size: 12 } });
      for (const [dx, z] of [[20, Z0 + 24], [50, Z0 + 52]]) b.bolt({ pos: [x0 + dx, s * (yb - 45), z], dir: [0, s, 0], clamp: 90, d: 10, label: 'leg–cart beam' });
    }
    const zr = z0 + 60;
    b.block({ name: 'Leg rail', section: '45x70', min: [x0 + 12, -yb + 45, zr], max: [x0 + 57, yb - 45, zr + 70] });
    for (const s of [-1, 1]) for (const dz of [18, 52]) b.screw({ pos: [x0 + 35, s * yb, zr + dz], dir: [0, -s, 0], through: 45, receive: 2 * yb - 90, insertion: 55, type: 'structuralScrew5', label: 'leg–leg rail' });
  }
  b.end();
}

function wheels(k) {
  const { b, load, yb, ye } = k, d = load.d, yc = (yb * 2 + 45) / 2, yw = ye + 60;
  const disc = (name, y, r, t, colour) => b.cladding({ name, poly: Array.from({ length: 24 }, (_, i) => [XA + r * Math.cos((i * Math.PI) / 12), y, R + r * Math.sin((i * Math.PI) / 12)]), n: [0, 1, 0], as: [1, 0, 0], t, colour, kg: 0 });
  for (const s of [-1, 1]) {
    disc('Wheel (bought)', s * yw - 40, R, 80, '#26272a');
    disc('Wheel rim', s > 0 ? yw + 40 : -yw - 44, 95, 4, '#b9bcc0');
    b.hardware({ id: d > 20 ? 'cartWheel25' : 'cartWheel400', pos: [XA, s * (yw + 44), R], n: [0, s, 0], as: [1, 0, 0], size: [70, 70, 10], shape: false, label: 'wheel hub', explanation: 'pneumatic wheel 400 mm with a washer and split pin on both sides' });
    for (const dx of [-60, 60]) b.hardware({ id: 'axleClamp', pos: [XA + dx, s * yc, Z0 - 28], n: [0, 0, -1], as: [0, 1, 0], size: [55, 25, 4], label: 'axle clamp', explanation: 'screwed into the axle block' });
  }
  const len = 2 * (yw + 70);
  b.cladding({ name: `Axle Ø${d}`, poly: Array.from({ length: 12 }, (_, i) => [XA + (d / 2) * Math.cos((i * Math.PI) / 6), -yw - 60, Z0 - 28 - d / 2 + (d / 2) * Math.sin((i * Math.PI) / 6)]), n: [0, 1, 0], as: [1, 0, 0], t: len - 20, colour: '#8d9095', kg: (Math.PI * d * d / 4) * len * 7850e-9 });
  b.article(d > 20 ? 'cartAxle25' : 'cartAxle20', 1, `cut to ${Math.round(len)} mm`);
}

function checks(k) {
  const { b, p, load, L, X, yb, ye } = k, F = load.kg * 9.81, d = load.d;
  const empty = 30;                                     // kg of the cart itself (box, beams, wheels)
  // per wheel: half of load and cart, ×1.5 for bumps; the axle sticks out from the clamp to the middle of the wheel
  const arm = ye + 60 - (yb + 22.5);
  b.bending({ name: `Steel axle Ø${d} (full load on a bump)`, L: arm, t: d, w: d, round: true, n: 1, P: ((F + empty * 9.81) / 2) * 1.5, kind: 'cantilever', E: 210000, fmd: 235, duration: 'short', limit: 50 });
  const span = X - 45 - XA;                             // beam: from the axle to the front leg
  b.bending({ name: 'Cart beam (full load between axle and leg)', L: span, t: H, w: 45, n: 2, P: 0.625 * F * (span / L) * 1.5, E: elasticity({ t: H, w: 45, outdoor: true }) });
  b.bending({ name: 'Cart bearer (full load)', L: 2 * yb + 45, t: H, w: 45, n: 2, P: 0.625 * F });
  const bx = bearerX(k), field = bx[1] - bx[0];
  b.bending({ name: 'Floor planks (full load)', L: field, t: 28, w: 2 * yb, n: 1, P: 0.625 * F * (field / L) });
  b.tilt({ name: 'a sack of 40 kg set on the rear edge of the empty cart', P: 400, armLoad: X - (X - 80), armWeight: X - 80 + XA + 60, kg: empty });
  const onHandle = (F * -XA) / (X + 300 - XA);
  b.infoLine('Load', `${load.kg} kg`);
  b.infoLine('Lift at the grip with full load', `± ${Math.round(onHandle / 9.81)} kg`);
  b.infoLine('Handle height', `${p.handle} mm`);
}

function texts(k) {
  const { b, p, load, X, ye, yi } = k, top = ZF + 28, wide = Math.round(2 * (ye + 100 + 10));
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [-X, 0, 0], [-X, 0, top + SIDE], 'v', 'left', 0);
  b.size('front', [-X, 0, 0], [-X, 0, p.handle], 'v', 'left', 1);
  b.size('front', [XA, 0, 0], [XA, 0, R], 'v', 'right', 0);
  b.size('side', [0, -wide / 2, 0], [0, wide / 2, 0], 'h', 'lower', 0);
  b.size('side', [0, -yi, top], [0, yi, top], 'h', 'upper', 0);
  // from the rear of the box to the grip, over the wheels
  const front = Math.round(X + 75 + (p.handle - Z0 - H / 2) / Math.tan((60 * Math.PI) / 180));
  b.infoLine('Outside dimension', `${front + X} × ${wide} × ${p.handle + 40} mm`);
  b.infoLine('Box inside', `${p.length - 228} × ${p.width} × ${SIDE} mm`);
  b.infoLine('Total width over the wheels', `${wide} mm`);
  b.message('info', 'Lay the heaviest load in the middle and towards the front: the axle lies behind the middle, so the cart stays on its front legs. Never carry people in it.');
  b.message('info', `Keep the tyres at the pressure printed on them. The load of ${load.kg} kg is for firm ground at walking pace; it is not a trailer and must not be pulled by a vehicle.`);
  b.step('Screw the bearers on the two beams, square to each other, and the axle blocks under the beams.');
  b.step('Bolt the legs and the leg rails to the inside of the beams, then the handle uprights with their brace and the grip.');
  b.step('Screw the floor on the bearers. Bolt the stakes to the sides of the bearers and screw the side boards and groove laths to them from inside.');
  b.step('Make the two end boards with their battens and saw the hand holes.');
  b.step('Cut the axle to length and drill the split-pin holes. Clamp the axle under the blocks, then fit washer, wheel, washer and split pin on each side.');
  b.step('Oil or paint the sawn ends before the cart goes outdoors.');
}
