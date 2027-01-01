// What you need round a bought chainsaw mill to make your own boards: a log bed with stops and wedges, a straight ladder as a guide for
// the first cut, and a drying stack with bearers clear of the ground and a loose roof. The part that holds the running saw is not
// designed here: that is always a bought mill.
import { rad } from '../../core/geo.js';
import { axes, cornerBlock } from '../../blocks/basis.js';
import { WOOD_OUTSIDE, finishParameter, fixMatParameter, number, speciesParameter } from '../../blocks/parameters.js';
import { spread } from '../../blocks/shelterFrame.js';

const T = 45, HB = 120, LEG = 95, YL = 400, YB = 500, STOP = 70;            // planks, bunk height, legs and their centre, half a bunk, stops above it
const RAIL = 95, BLOCK = 190, PITCH = 8, WET = 900;                         // guide rail; block and slope under and over the stack; kg/m³ of fresh spruce

export default {
  id: 'sawmillGuide', name: 'Log bed, first-cut guide and drying stack', sv: 'Stockbädd, styrstege och torkstapel', category: 'Workshop', outside: true,
  description: 'To mill your own logs with a bought chainsaw mill: a low bed that holds the log with stops and wedges, a straight ladder that guides the first cut, and a covered stack to dry the boards.',
  parameters: [
    { id: 'set', label: 'What you make', group: 'Dimensions', type: 'choice', defaultValue: 'all', options: [{ value: 'all', label: 'log bed, guide and drying stack' }, { value: 'mill', label: 'log bed and guide' }, { value: 'stack', label: 'drying stack only' }] },
    number('log', 'Longest log', 2000, 4600, 4000, { step: 100 }),
    number('diameter', 'Thickest log', 250, 500, 350, { isVisible: (p) => p.set !== 'stack' }),
    number('bed', 'Height of the log bed', 300, 500, 400, { isVisible: (p) => p.set !== 'stack', hint: 'low enough to roll the log up on two planks, high enough to keep your back straight' }),
    number('guide', 'Width of the guide', 250, 400, 300, { isVisible: (p) => p.set !== 'stack', hint: 'the rails of your mill have to run on both sides: see its manual' }),
    number('stackWidth', 'Width of the stack', 800, 1200, 1000, { isVisible: (p) => p.set !== 'mill' }),
    number('stackHeight', 'Height of the stack', 400, 1000, 800, { isVisible: (p) => p.set !== 'mill', hint: 'at most as high as the stack is wide' }),
    number('stickers', 'Distance between the stickers', 400, 600, 500, { isVisible: (p) => p.set !== 'mill', hint: '600 for boards of 50 mm, 400 for thin boards and hardwood' }),
    speciesParameter(WOOD_OUTSIDE), fixMatParameter('hotDipGalvanised'), finishParameter('none'),
  ],
  groups: (p) => WOOD_OUTSIDE[p.material].groups,
  build(p, b) {
    const mill = p.set !== 'stack', stack = p.set !== 'mill', yS = mill ? 2200 : 0;
    if (mill) { logBed(b, p); guide(b, p); }
    const top = stack ? dryingStack(b, p, yS) : 0;
    report(b, p, { mill, stack, yS, top });
  },
};

const mass = (p) => Math.PI * (p.diameter / 2000) ** 2 * (p.log / 1000) * WET;
const bunksAt = (p) => spread(-p.log / 2 + 350, p.log / 2 - 350, 1500);

/** Bunks of two planks on legs, joined by two long rails; stops stand in the slot between the planks. */
function logBed(b, p) {
  const h = p.bed, r = p.diameter / 2, xs = bunksAt(p), A = axes(b), L = p.log / 2 - 200;
  b.newUnit();
  b.begin('Log bed', 'low bunks joined by two long rails');
  for (const x of xs) {
    b.begin('Bunk', 'two planks on edge on both sides of the legs, with a slot for the stops between them');
    for (const s of [-1, 1]) {
      A.block('Bunk leg', '95x95', [x - LEG / 2, s * YL - LEG / 2, 0], [x + LEG / 2, s * YL + LEG / 2, h], { remark: 'on a paving slab or a plank on firm ground' });
      for (const [dy, dz] of [[-8, 45], [8, 86]]) b.bolt({ pos: [x - LEG / 2 - T, s * YL + dy, h - dz], dir: [1, 0, 0], clamp: LEG + 2 * T, d: 10, label: 'bunk planks–leg' });
    }
    for (const s of [-1, 1]) {
      A.block('Bunk plank', '45x120', [x + s * (LEG / 2), -YB, h - HB], [x + s * (LEG / 2 + T), YB, h], { remark: 'the log lies on it' });
      A.block('Foot plank', '45x95', [x + s * (LEG / 2), -YL - LEG / 2, 40], [x + s * (LEG / 2 + T), YL + LEG / 2, 135]);
      for (const e of [-1, 1]) for (const [dy, z] of [[-24, 53], [24, 91]]) b.screw({ pos: [x + s * (LEG / 2 + T), e * YL + dy, z], dir: [-s, 0, 0], through: T, receive: LEG, insertion: 35, type: 'structuralScrew5', label: 'foot plank–leg' });
    }
    stops(b, A, x, h, r);
    // wedge on one plank, its top touches the log
    const k = 0.24, t = k * r / Math.hypot(1, k), up = (y) => h + r - Math.sqrt(r * r - t * t) + k * (y - t), y0 = t + 30;
    A.part('Log wedge', '45x95', [[y0, h], [y0 + 250, h], [y0 + 250, up(y0 + 250)], [y0, up(y0)]].map(([y, z]) => [x + LEG / 2, y, z]), [1, 0, 0], [0, 1, 0], { length: 250, loose: 'hammered in under the log from the free side', remark: 'sawn at 13.5°' });
    b.end();
  }
  for (const s of [-1, 1]) {
    const y = s * (YL + LEG / 2);
    A.block('Bed rail', '45x120', [-L, y, 30], [L, y + s * T, 150], { chamfer: [{ direction: [-1, 0, 1], size: 30 }, { direction: [1, 0, 1], size: 30 }] });
    for (const x of xs) for (const [dx, z] of [[-22, 72], [22, 110]]) b.bolt({ pos: [x + dx, y + s * T, z], dir: [0, -s, 0], clamp: T + LEG, d: 10, label: 'bed rail–leg' });
  }
  b.end();
  const G = mass(p) * 9.81;
  b.bending({ name: 'Bunk under the thickest log', L: 2 * YL, t: HB, w: T, n: 2, P: Math.max(G / 2, (1.25 * G) / Math.max(1, xs.length - 1)), duration: 'medium' });
  b.tilt({ name: 'a log rolls against the stops', P: 500, armLoad: h + STOP, armWeight: YL + LEG / 2, kg: 45 * xs.length, extraKg: mass(p) / 2, advice: 'Choose a lower bed.' });
}

/** Two stops per bunk, moved per hole, and a wedge that presses the log against the first one. */
function stops(b, A, x, h, r) {
  const touch = Math.sqrt(r * r - (r - STOP) ** 2), y0 = touch + 6, rows = [115, 165, 215, 265];
  const c = rows.map((q) => q + LEG / 2 - 20).find((q) => q - LEG / 2 >= y0) ?? rows[3] + LEG / 2 - 20;
  for (const s of [-1, 1]) {
    A.block('Log stop', '95x95', [x - LEG / 2, s * (c - LEG / 2), h - 125], [x + LEG / 2, s * (c + LEG / 2), h + STOP], { chamfer: { direction: [0, -s, 1], size: 30 }, remark: 'in the slot; always lower than the cut' });
    for (const dz of [34, 78]) b.bolt({ pos: [x - LEG / 2 - T, s * c, h - dz], dir: [1, 0, 0], clamp: LEG + 2 * T, d: 10, label: 'log stop (moves along the row of holes)' });
    for (const q of rows) { const y = q + LEG / 2 - 20; if (Math.abs(y - c) > 5) for (const dz of [34, 78]) b.hole({ pos: [x - LEG / 2 - T, s * y, h - dz], dir: [1, 0, 0], d: 11, L: 2 * T + LEG, label: 'hole Ø11 for another place of the stop' }); }
  }
}

/** Straight ladder on the log: two selected rails on edge with flat rungs between them that are screwed to the log. */
function guide(b, p) {
  const L = p.log + 600, w = p.guide / 2, z = p.bed + p.diameter, A = axes(b), n = Math.ceil((L - T * 2 - 95) / 600), S = { groups: ['structural'] };
  b.newUnit();
  b.begin('First-cut guide', 'ladder of two straight rails with flat rungs; the mill slides on the rails');
  for (const s of [-1, 1]) A.block('Guide rail', '45x95', [-L / 2, s * w, z], [L / 2, s * (w - T), z + RAIL], { ...S, visible: 'upper', remark: 'pick the straightest, dry; plane the top edge straight and wax it' });
  for (let i = 0; i <= n; i++) {
    const x = -L / 2 + 95 / 2 + T + (i * (L - 95 - 2 * T)) / n;
    A.block('Guide rung', '45x95', [x - 47.5, -w + T, z], [x + 47.5, w - T, z + T], { ...S, remark: 'flat, flush with the underside of the rails' });
    for (const s of [-1, 1]) for (const dx of [-24, 24]) b.screw({ pos: [x + dx, s * w, z + T / 2], dir: [0, -s, 0], through: T, receive: 200, insertion: 55, type: 'structuralScrew5', label: 'guide rail–rung (+ glue)' });
    if (Math.abs(x) < p.log / 2 - 100) for (const s of [-1, 1]) b.hole({ pos: [x, s * (w - T - 40), z + T], dir: [0, 0, -1], d: 7, L: T, label: 'hole Ø7: screw 6 × 90 into the log, 45 mm deep' });
  }
  b.glue(n + 1);
  b.end();
  b.bending({ name: 'Guide rail between two rungs (mill and saw, 25 kg on one rail)', L: 600, t: RAIL, w: T, P: 250 });
  const r = p.diameter / 2, poly = Array.from({ length: 16 }, (_, i) => [-p.log / 2, r * Math.sin((i * Math.PI) / 8), p.bed + r - r * Math.cos((i * Math.PI) / 8)]);
  b.cladding({ name: 'Log (for orientation)', poly, n: [1, 0, 0], as: [0, 1, 0], t: p.log, colour: '#8b6a45', kg: 0, seeThrough: 0.6 });
}

/** Drying stack: blocks, two long beams, a bearer under every row of stickers, and a loose roof strapped to the beams. */
function dryingStack(b, p, y0) {
  const A = axes(b, { o: [0, y0, 0] }), L = p.log, W = p.stackWidth, n = Math.max(2, Math.ceil((L - 100) / p.stickers)), xs = Array.from({ length: n + 1 }, (_, i) => -L / 2 + 50 + (i * (L - 100)) / n);
  const yb = W / 2 - 150, z1 = BLOCK + HB, z2 = z1 + HB;
  b.newUnit();
  b.begin('Base of the stack', 'two long beams on concrete blocks with a bearer under every row of stickers');
  const feet = spread(-L / 2 + 150, L / 2 - 150, 1200);
  for (const s of [-1, 1]) {
    A.block('Long beam', '45x120', [-L / 2, s * yb - T / 2, BLOCK], [L / 2, s * yb + T / 2, z1], { remark: 'level in both directions: a crooked base makes crooked boards' });
    for (const x of feet) b.cladding({ name: 'Concrete block', poly: [[x - 95, s * yb - 295, 0], [x + 95, s * yb - 295, 0], [x + 95, s * yb + 295, 0], [x - 95, s * yb + 295, 0]].map((q) => A.p(...q)), n: [0, 0, 1], as: [0, 1, 0], t: BLOCK, colour: '#a9a9a6', kg: 0 });
  }
  b.article('hollowBlock', 2 * feet.length, 'under the long beams, on level gravel');
  for (const x of xs) {
    A.block('Stack bearer', '45x120', [x - T / 2, -W / 2, z1], [x + T / 2, W / 2, z2]);
    const e = x > L / 2 - 100 ? -1 : 1;
    for (const s of [-1, 1]) {
      // a block in the corner keeps the bearer upright: screwed to the bearer and down into the long beam
      cornerBlock(A, { from: [x + e * T / 2, s * yb - T / 2, z1], to: [x + e * (T / 2 + 95), s * yb + T / 2, z1 + T], size: '45x45', name: 'Bearer block', targets: [{ dir: [0, 0, -1], thickness: HB, label: 'bearer block–long beam' }] });
      for (const dz of [-9, 9]) A.screw([x - e * T / 2, s * yb + dz, z1 + T / 2 + dz], [e, 0, 0], { through: T, receive: 95, insertion: 45, type: 'structuralScrew5', label: 'bearer–bearer block' });
    }
  }
  b.end();
  const zt = layers(b, A, p, xs, z2);
  roof(b, A, p, zt);
  const q = ((W / 1000) * (L / 1000) * (p.stackHeight / 1000) * 0.62 * WET * 9.81), each = q / n;
  b.bending({ name: 'Bearer under a stack of fresh boards', L: 2 * yb, t: HB, w: T, P: Math.max(each * 0.5, 0.625 * each * (2 * yb / W)), duration: 'long' });
  b.bending({ name: 'Long beam between two blocks', L: feet[1] - feet[0] - 190, t: HB, w: T, P: 0.625 * (q / 2) * ((feet[1] - feet[0]) / L), duration: 'long' });
  b.infoLine('Drying stack', `${(W * L * p.stackHeight * 0.62 / 1e9).toFixed(1)} m³ of boards, ± ${Math.round(q / 9.81 / 10) * 10} kg when fresh; underside ${z2} mm above the ground`);
  b.infoLine('Stickers', `${xs.length} per layer, ${Math.round(xs[1] - xs[0])} mm apart, 25 × 50 × ${W} mm: saw them from the first slabs`);
  return zt;
}

/** Boards with stickers between them, only to show how the stack is built. */
function layers(b, A, p, xs, z0) {
  const W = p.stackWidth, L = p.log, n = Math.max(3, Math.round(p.stackHeight / 75)), box = (name, x0, x1, z, t, colour) => b.cladding({ name, poly: [[x0, -W / 2, z], [x1, -W / 2, z], [x1, W / 2, z], [x0, W / 2, z]].map((q) => A.p(...q)), n: [0, 0, 1], as: [1, 0, 0], t, colour, kg: 0 });
  for (let i = 0; i < n; i++) {
    for (const x of xs) box('Sticker (from your own slabs)', x - 25, x + 25, z0 + i * 75, 25, '#b98d57');
    box('Boards drying (for orientation)', -L / 2, L / 2, z0 + i * 75 + 25, 50, '#e6cfa3');
  }
  for (const x of xs) box('Sticker (from your own slabs)', x - 25, x + 25, z0 + n * 75, 25, '#b98d57');
  return z0 + n * 75 + 25;
}

/** Loose roof: triangular frames with battens and steel sheet, strapped down over the stack. */
function roof(b, A, p, zt) {
  const Y = p.stackWidth / 2 + 200, X = p.log / 2 + 250, tan = Math.tan(rad(PITCH)), cos = Math.cos(rad(PITCH)), H = 70, low = (y) => zt + 4 + (Y - y) * tan, hv = H / cos;
  b.newUnit();
  b.begin('Roof of the stack', 'loose frames with battens and steel sheet; lift it off to fill the stack');
  const xs = spread(-X + 300, X - 390, 1100);
  for (const x of xs) {
    A.block('Roof chord', '45x70', [x, -Y, zt], [x + T, Y, zt + H], { remark: 'lies on the top stickers' });
    A.part('Stack rafter', '45x70', [[-Y, low(-Y)], [Y, low(Y)], [Y, low(Y) + hv], [-Y, low(-Y) + hv]].map(([y, z]) => [x + T, y, z]), [1, 0, 0], [0, 1, -tan], { angleA: PITCH, angleB: PITCH, remark: 'ends cut plumb' });
    A.block('Roof strut', '45x70', [x, -Y, zt + H], [x + T, -Y + H, low(-Y + H) + hv - 4]);
    for (const dy of [16, 52]) A.screw([x + T / 2, -Y + dy, zt], [0, 0, 1], { through: H, receive: 150, insertion: 60, type: 'structuralScrew6', label: 'roof chord–strut (from below)' });
    for (const [dy, k] of [[18, 0.3], [50, 0.7]]) A.screw([x, -Y + dy, low(-Y + dy) + k * hv - 2], [1, 0, 0], { through: T, receive: T, insertion: 33, type: 'structuralScrew5', label: 'strut–rafter' });
    for (const [dy, dz] of [[60, 30], [130, 42]]) A.screw([x, Y - dy, zt + dz], [1, 0, 0], { through: T, receive: T, insertion: 33, type: 'structuralScrew5', label: 'roof chord–rafter' });
  }
  const m = Math.ceil((2 * Y - 60) / cos / 500), at = (i) => -Y + 30 + (i * (2 * Y - 60)) / m, B = axes(b, { o: A.p(0, 0, 0), v: [0, cos, -Math.sin(rad(PITCH))], w: [0, Math.sin(rad(PITCH)), cos] });
  for (let i = 0; i <= m; i++) {
    const [, v, w] = [0, B.vOf(A.p(0, at(i), low(at(i)) + hv)), B.zOf(A.p(0, at(i), low(at(i)) + hv))];
    B.part('Roof batten', '45x45', [[-X, v - T / 2, w], [X, v - T / 2, w], [X, v + T / 2, w], [-X, v + T / 2, w]], [0, 0, 1], [1, 0, 0]);
    for (const x of xs) B.screw([x + 1.5 * T, v, w + T], [0, 0, -1], { through: T, receive: H, insertion: 45, type: 'structuralScrew5', label: 'batten–rafter' });
  }
  const zs = (y) => low(y) + hv + T / cos, e = Y + 40, m2 = (2 * (X + 40) * 2 * e) / cos / 1e6;
  b.cladding({ name: 'Profiled steel sheet', poly: [[-X - 40, -e, zs(-e)], [X + 40, -e, zs(-e)], [X + 40, e, zs(e)], [-X - 40, e, zs(e)]].map((q) => A.p(...q)), n: [0, Math.sin(rad(PITCH)), cos], as: [1, 0, 0], t: 20, colour: '#5b6168', kg: m2 * 4.5 });
  b.article('roofSheet', Math.ceil(m2 * 10) / 10, 'roof of the stack, profile running down the slope');
  b.article('roofSheetScrew', 1, 'into every batten');
  b.article('trailerStrap', xs.length, 'over every roof frame and round both long beams: the wind lifts a loose roof');
  b.end();
}

function report(b, p, { mill, stack, yS, top }) {
  if (mill) b.infoLine('Outside dimension (L × W × H)', `log bed ${p.log - 400} × ${2 * YB} × ${p.bed + STOP} mm, guide ${p.log + 600} × ${p.guide} × ${RAIL} mm`);
  if (stack) b.infoLine(mill ? 'Outside dimension of the stack' : 'Outside dimension (L × W × H)', `${p.log + 580} × ${p.stackWidth + 480} × ${Math.round(top + (p.stackWidth + 440) * Math.tan(rad(PITCH)) + 140)} mm`);
  if (mill) {
    const rungs = b.parts.filter((d) => d.name === 'Guide rung').filter((d) => Math.abs((Math.min(...d.lower.map((v) => v[0])) + Math.max(...d.lower.map((v) => v[0]))) / 2) < p.log / 2 - 100).length;
    b.article('houseScrew6', 2 * rungs, 'through the rungs of the guide into the log: 6 × 90');
    b.article('timberDog', 4, 'two per end bunk, driven into the log and the bunk plank below the cut');
    b.infoLine('Log', `up to ${p.diameter} mm thick and ${p.log} mm long: ± ${Math.round(mass(p) / 10) * 10} kg of fresh spruce`);
    b.infoLine('First cut', `at least ${RAIL + 60} mm below the top of the guide rails: 15 mm clear of the screw points in the log`);
    b.message('warning', 'The saw itself has to run in a bought chainsaw mill made for your saw and bar. Never build that part yourself and never saw a log lengthwise freehand on this guide.');
    b.message('warning', 'Wear a helmet with visor and ear protection, chainsaw trousers, gloves and boots. Stand beside the line of the bar, never behind or in front of it: a broken chain or a kickback goes that way. Nobody else within 5 m, and do not saw alone.');
    b.message('info', 'Use a ripping chain (10° top angle) and a saw of at least 60 cc. Put the chain brake on every time you move the mill or set a wedge, let the saw cool down idling and keep the bar oil topped up.');
    b.message('info', 'Not in the price: the mill (a small one costs from about 2200 kr), the ripping chain and the saw. A mill that clamps to the bar needs a guide as wide as its own rails.');
    b.message('info', 'Check every log with a metal detector: a nail or barbed wire breaks the chain. A log of this weight rolls: chock it before you walk past, and lift with a cant hook, not with your back.');
    b.size('front', [-p.log / 2, 0, p.bed], [p.log / 2, 0, p.bed], 'h', 'upper', 0);
    b.size('front', [-p.log / 2, 0, 0], [-p.log / 2, 0, p.bed], 'v', 'left', 0);
    b.step('Bolt the bunks together on a flat floor: planks on both sides of the legs with the slot between them. Drill the holes for the stops through both planks at once.');
    b.step('Join the bunks with the bed rails, set the bed level on paving slabs and check with a string that all bunks are at one height.');
    b.step('Choose two straight, dry rails for the guide. Lay them side by side, plane the top edges straight against a string, glue and screw the rungs between them and check the diagonals.');
    b.step('Roll the log up on two planks, against the stops. Set the other stops close to it, hammer a wedge under the log from the free side at every bunk and drive in the timber dogs.');
    b.step('Lay the guide on the log, pack it up until both rails are level at both ends and straight along a string, and screw the rungs to the log with screws 6 × 90. Set the depth of the mill below the screw points, with 15 mm to spare.');
    b.step('Make the first cut, take the guide off and turn the log with the flat side against the stops or down. From the second cut on, the mill runs on the sawn face. Set the stops lower than every cut.');
  }
  if (stack) {
    b.message('info', 'Stack on the day you saw: paint the ends of the boards, lay the stickers exactly above each other and above the bearers, and put weight on top. Count on about a year per 25 mm of thickness; spruce boards of 25 mm are ready for outdoor use after a summer.');
    b.message('info', 'Put the stack where the wind blows through it, not in the full sun, and keep grass away from under it. Lay a dry sticker between treated bearers and the first boards: the treatment stains fresh wood.');
    b.size('front', [-p.log / 2, yS, 0], [-p.log / 2, yS, top], 'v', 'left', 1);
    b.size('side', [0, yS - p.stackWidth / 2, 0], [0, yS + p.stackWidth / 2, 0], 'h', 'lower', 0);
    b.step('Level a bed of gravel, set the concrete blocks and lay the two long beams on them, dead level. Screw the bearers on with their blocks, one under every row of stickers.');
    b.step('Stack the boards by thickness with 20 mm between them and a sticker above every bearer. '
      + 'Do not lift the roof on in one piece: set the loose frames on the top stickers, with the low side towards the sun and the rain, screw the battens across them and then the sheets on, one by one. Strap every frame down to the long beams.');
  }
}
