// Dressing table: legs and aprons with dowels, one or two shallow drawers (blocks/drawer.js) between the front legs and an optional mirror
// panel on two uprights behind the top.
//  - drawer runners on bearers against the inside of the legs and, with two drawers, against a beam in the middle;
//  - drawer fronts lie flush between the legs, under a slim front rail; no rail below them, so the knees stay free.
import { axes, cornerCleat, cornerBlock, distribution, layer } from '../blocks/basis.js';
import { dowelJoint } from '../blocks/dowel.js';
import { drawer, runnerHeight, runnerLength } from '../blocks/drawer.js';
import { finishParameter, number } from '../blocks/parameters.js';
import { handleParameter } from '../blocks/pull.js';

const LEG = 45, T = 21, FRONT = 95, SEAM = 3, OV = 20, KG = 6;   // KG: full drawer
const MIRROR = { b: 450, h: 600, t: 4 };                    // sold size

export default {
  id: 'dressingTable', name: 'Dressing table with mirror', sv: 'Sminkbord med spegel', category: 'Bedroom & kids\' room', outside: false,
  description: 'Slim dressing table in solid pine with one or two shallow drawers on full-extension runners, flush between the legs, and a mirror on a solid panel behind the top.',
  parameters: [
    number('width', 'Width', 700, 1400, 1000),
    number('depth', 'Depth', 400, 550, 450),
    number('height', 'Height', 720, 800, 760, { hint: '760 leaves 620 mm for the knees under the drawer' }),
    { id: 'drawers', label: 'Drawers side by side', group: 'Layout', type: 'number', min: 1, max: 2, step: 1, defaultValue: 2 },
    { id: 'mirror', label: 'Mirror', group: 'Layout', type: 'tick', defaultValue: true, hint: '45 × 60 cm, with safety film' },
    finishParameter('furnitureOil'),
    handleParameter(),
  ],
  groups: () => ['planed', 'structural'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const A = axes(b), xo = p.width / 2 - OV, yF = -p.depth / 2 + 15, yR = p.depth / 2, hp = p.height - T;
    let n = p.drawers;
    const bay = (k) => (2 * (xo - LEG) - (k - 1) * LEG) / k;
    if (n === 1 && bay(1) > 850) { n = 2; b.adjusted('Two drawers instead of one: a single drawer wider than 850 mm sags and sticks.'); }
    if (n === 2 && bay(2) < 230) { n = 1; b.adjusted('One drawer instead of two: they would be narrower than 230 mm.'); }
    const c = { p, b, A, xo, xi: xo - LEG, yF, yR, hp, n, H: p.height };
    frame(c);
    tabletop(c);
    drawers(c);
    if (p.mirror) mirrorPanel(c);
    finish(c);
  },
};

/** Side frames, front rail and rear apron, all with dowels and glue; middle beam for two drawers. */
function frame(c) {
  const { b, A, xo, xi, yF, yR, hp, n } = c, za = hp - 95, zs = [za + 18, hp - 45];
  for (const s of [-1, 1]) {
    b.begin('Side frame', 'front leg, rear leg and side apron with 2 dowels and glue per end');
    for (const y of [yF, yR - LEG]) A.block('Leg', '45x45', [s > 0 ? xi : -xo, y, 0], [s > 0 ? xo : -xi, y + LEG, hp], { chamfer: { direction: [0, 0, -1], size: 3 } });
    const xm = s * (xo - 5 - T / 2);
    A.block('Side apron', '21x95', [xm - T / 2, yF + LEG, za], [xm + T / 2, yR - LEG, hp], { remark: '5 mm back from the outside of the legs' });
    for (const [y, e] of [[yF + LEG, -1], [yR - LEG, 1]]) dowelJoint(b, { at: zs.map((z) => [xm, y, z]), dir: [0, e, 0], seam: [[xm, y, za + 3], [xm, y, hp - 3]], label: 'side apron–leg' });
    b.end();
  }
  b.begin('Front rail and rear apron', 'dowelled between the two side frames in one go', { together: true });
  A.block('Front rail', '21x43', [-xi, yF, hp - T], [xi, yF + 43, hp], { remark: 'flat under the top, above the drawers' });
  A.block('Rear apron', '21x95', [-xi, yR - T, za], [xi, yR, hp], { remark: 'flush with the back of the legs' });
  for (const s of [-1, 1]) {
    dowelJoint(b, { at: [12, 31].map((dy) => [s * xi, yF + dy, hp - T / 2]), dir: [s, 0, 0], L: 50, into: 22, seam: [[s * xi, yF + 3, hp - T / 2], [s * xi, yF + 40, hp - T / 2]], label: 'front rail–leg' });
    dowelJoint(b, { at: zs.map((z) => [s * xi, yR - T / 2, z + 15]), dir: [s, 0, 0], seam: [[s * xi, yR - T / 2, za + 3], [s * xi, yR - T / 2, hp - 3]], label: 'rear apron–leg' });
  }
  b.end();
  if (n === 2) {
    const y0 = yF + 43, h = 110, x = LEG / 2;
    A.block('Middle beam', '45x120', [-x, y0, hp - h], [x, yR - T, hp], { rip: h, ripCuts: 1, remark: 'carries the runners between the two drawers' });
    for (const s of [-1, 1]) {
      cornerBlock(A, { from: [s * x, y0, hp - T], to: [s * (x + 43), y0 + T, hp], size: '21x43', targets: [{ dir: [0, -1, 0], thickness: 43, label: 'beam–front rail', aside: 4.5 }, { dir: [-s, 0, 0], thickness: 27, label: 'block–beam', aside: -4.5 }] });
      cornerBlock(A, { from: [s * x, yR - T - 43, za], to: [s * (x + 21), yR - T, hp - 33], size: '21x43', targets: [{ dir: [0, 1, 0], thickness: T, label: 'beam–rear apron', at: [0.2, 0.6] }, { dir: [-s, 0, 0], thickness: 27, label: 'block–beam', at: [0.4, 0.8] }] });
    }
  }
}

/** Glued top on corner cleats against the aprons (and the middle beam). */
function tabletop(c) {
  const { b, A, xo, xi, yF, yR, hp, n, H, p } = c, xa = xo - 5 - T, yb = yR - T, AY = A.sub({ u: [0, 1, 0], v: [1, 0, 0] });
  for (const s of [-1, 1]) cornerCleat(AY, { name: 'Side corner cleat', u0: yF + LEG, u1: yR - LEG, v: s * xa, side: -s, z: hp, outside: false, receive: T, label: 'corner cleat–side apron (+ glue)' });
  for (const [x0, x1] of n === 2 ? [[-xi + 2, -LEG / 2 - T - 2], [LEG / 2 + T + 2, xi - 2]] : [[-xi + 2, xi - 2]]) cornerCleat(A, { name: 'Rear corner cleat', u0: x0, u1: x1, v: yb, side: -1, z: hp, outside: false, receive: T, label: 'corner cleat–rear apron (+ glue)' });
  if (n === 2) for (const s of [-1, 1]) cornerCleat(AY, { name: 'Beam corner cleat', u0: yF + 64, u1: yb - 45, v: (s * LEG) / 2, side: s, z: hp, outside: false, receive: LEG, label: 'corner cleat–middle beam (+ glue)' });
  b.begin('Top', 'boards glued into one panel; screwed on from below through the corner cleats');
  const top = layer(A, { name: 'Top board', visible: 'upper', size: '21x118', s: [-p.width / 2, p.width / 2], r: [-p.depth / 2, yR], surface: hp, distribution: 'equal', glued: true, label: 'top–corner cleat', filter: /corner cleat/, extra: { remark: 'round over the front and side edges' } });
  // front board: from below through the front rail, clear of the middle beam and its blocks
  for (const x of n === 2 ? [-xi + 60, -xi / 2, -75, 75, xi / 2, xi - 60] : [-xi + 60, -xi / 2, 0, xi / 2, xi - 60]) for (const d of [-10, 10]) A.screw([x + d, yF + 21.5 + d, hp - T], [0, 0, 1], { through: T, receive: T, insertion: 14, type: 'woodScrew', label: 'top–front rail (from below)' });
  b.glue(2 * (top.boards.length - 1));
  b.end();
  b.bending({ name: 'Top (someone leaning on it with 75 kg)', L: n === 2 ? xi : 2 * xi, t: T, w: 300, P: 750 });
  b.size('front', [-p.width / 2, 0, H], [p.width / 2, 0, H], 'h', 'upper', 0);
}

/** Runner bearers against legs and beam, then the drawers. */
function drawers(c) {
  const { b, A, xi, yF, yR, hp, n } = c, y0 = yF + T, z0 = hp - T - SEAM - FRONT, w = (2 * xi - (n - 1) * LEG) / n;
  const yEnd = n === 2 ? yR - T - 45 : yR - T - 2, NL = runnerLength(yR - T - 44 - y0);
  c.list = [];
  const zR = runnerHeight(z0, z0 + 12);
  for (let j = 0; j < n; j++) {
    const a = -xi + j * (w + LEG), e = a + w, x0 = j ? SEAM / 2 : -xi + SEAM, x1 = j === n - 1 ? xi - SEAM : -SEAM / 2;
    b.begin('Runner bearer', 'pine 21 × 69 from front to back, carries one runner');
    for (const [xb, s, leg] of /** @type {[number, number, boolean][]} */ ([[a, -1, j === 0], [e - T, 1, j === n - 1]])) {
      const y1 = leg ? yR - T - 1 : yEnd, ya = leg ? y0 + 2 : yF + 43;
      A.block('Runner bearer', '21x69', [xb, ya, zR - 34.5], [xb + T, y1, zR + 34.5], { remark: 'draw the centre line of the runner on it' });
      for (const y of leg ? [yF + LEG - 11, yR - LEG + 11] : [ya + 45, (ya + y1) / 2, y1 - 45]) for (const dz of [-17, 17])
        A.screw([s > 0 ? xb : xb + T, y, zR + dz], [s, 0, 0], { through: T, receive: LEG, insertion: 25, type: 'woodScrew', label: leg ? 'runner bearer–leg (+ glue)' : 'runner bearer–middle beam (+ glue)' });
      b.glue(1);
    }
    b.end();
    b.newUnit();                                           // the drawer hangs in its runners only, clear of all timber
    const d = drawer(A, { u0: a + T, u1: e - T, y0, NL, front: { x0, x1, z0, z1: z0 + FRONT }, low: z0 + 12, high: hp - 37, frontSize: '21x95' });
    c.list.push(d);
  }
  Object.assign(c, { NL, z0 });
}

/** Mirror on a panel of glued boards, carried by two uprights behind the rear apron. */
function mirrorPanel(c) {
  const { b, A, yR, hp, H } = c, W = MIRROR.b + 80, h = MIRROR.h + 80, zp = H + 2, xu = W / 2 - 90;
  b.begin('Mirror panel', 'boards glued into one panel on two uprights, screwed on from behind; the mirror in its clips on the front');
  for (const s of [-1, 1]) {
    A.block('Mirror upright', '21x69', [s * xu - 34.5, yR, hp - 95], [s * xu + 34.5, yR + T, zp + h - 30], { chamfer: { direction: [0, 0, 1], size: 12 } });
  }
  const boards = distribution(zp, zp + h, 118, 0, 'equal').map((q) => ({ q, d: A.block('Mirror panel board', '21x118', [-W / 2, yR - T, q.a0], [W / 2, yR, q.a1], { visible: 'front', glued: true, rip: q.rip, ripCuts: q.rip ? 1 : 0, remark: 'round over the edges' }) }));
  for (const { q } of boards) for (const s of [-1, 1]) for (const dz of [-25, 25]) {
    const z = Math.min((q.a0 + q.a1) / 2 + dz, zp + h - 48);
    A.screw([s * xu + dz / 2, yR + T, z], [0, -1, 0], { through: T, receive: T, insertion: 14, type: 'woodScrew', label: 'upright–mirror panel (from behind, slotted holes, no glue)' });
  }
  b.glue(boards.length - 1);
  b.hardware({ id: 'mirror45x60', pos: [0, yR - T, zp + h / 2], n: [0, -1, 0], as: [0, 0, 1], size: [MIRROR.h, MIRROR.b, MIRROR.t], colour: '#c6d7dc', label: 'mirror 450 × 600', explanation: 'with safety film, in the clips that come with it' });
  b.end();
  for (const s of [-1, 1]) for (const [dx, dz] of [[-22, 14], [22, 14], [-22, 44], [22, 44]]) A.screw([s * xu + dx, yR - T, hp - 95 + dz], [0, 1, 0], { through: T, receive: T, insertion: 14, type: 'woodScrew', label: 'rear apron–mirror upright (from inside)' });
  // to the wall: from under the top through rear apron and upright, out of sight
  for (const s of [-1, 1]) A.hole([s * xu, yR - T, hp - 66], [0, 1, 0], { d: 8, L: 2 * T, label: 'wall: screw 8 × 100 + plug, from under the top' });
  b.article('wallScrew8', 2, 'through the rear apron and the mirror uprights', { withPlace: true });
  b.size('front', [c.xo, 0, 0], [c.xo, 0, zp + h], 'v', 'right', 0);
  c.top = zp + h;
}

/** Strength, tipping, sizes, info and steps. */
function finish(c) {
  const { p, b, yF, yR, H, n, NL, z0, list } = c, D = p.depth;
  b.bending({ name: `Drawer bottom (${KG} kg)`, L: Math.min(list[0].inside, list[0].deep), t: 9, w: Math.max(list[0].inside, list[0].deep), P: 0.625 * KG * 9.81, E: 6000, fmd: 12, duration: 'long' });
  b.tilt({ name: n === 2 ? 'both drawers pulled out and full' : 'full drawer pulled out', P: n * (KG + 2) * 9.81, armLoad: Math.max(1, NL / 2), armWeight: D / 2, advice: 'Deeper table.' });
  if (p.mirror) {
    b.message('warning', 'Put the dressing table with its back against the wall and fix the uprights of the mirror to it: then the mirror cannot be pulled over. Use a mirror with safety film, which holds the pieces together when it breaks.');
  }
  b.size('front', [-c.xo, 0, 0], [-c.xo, 0, H], 'v', 'left', 0);
  b.size('front', [-c.xo, 0, 0], [-c.xo, 0, z0], 'v', 'left', 1);
  b.size('side', [0, -D / 2, H], [0, D / 2, H], 'h', 'upper', 0);
  b.size('side', [0, yF, 0], [0, yR, 0], 'h', 'lower', 0);
  b.infoLine('Outside dimension (W × D × H)', `${p.width} × ${D + (p.mirror ? T : 0)} × ${p.mirror ? c.top : H} mm`);
  b.infoLine('Knee room', `${Math.round(z0)} mm high under the drawers, ${Math.round(2 * c.xi)} mm between the legs`);
  b.infoLine('Drawers', `${n}: inside ${Math.round(list[0].inside)} × ${Math.round(list[0].deep)} mm, 57 mm deep, runners ${NL} mm`);
  b.step('Cut everything to length (cut list). Glue the top from boards: rip the edges straight, clamp, let dry 24 hours and sand flat.');
  b.step('Drill the dowel holes with a dowel jig: side aprons first. Glue the two side frames (front leg, rear leg, side apron) and let them dry flat.');
  b.step(`Glue the front rail and the rear apron between the side frames in one go${n === 2 ? ', and set the middle beam between them with corner blocks' : ''}. Check the diagonals before the glue sets.`);
  b.step('Glue and screw the corner cleats against the aprons, flush with the top. Lay the top on them and screw it on from below; make the holes in the cleats oval across the grain, so the top can move.');
  b.step('Glue and screw the runner bearers level and square to the front. Use one spacer, so left and right are the same.');
  b.step(`Drawer boxes: mill the groove 9 × 7 for the bottom, 12 mm above the lower edge; glue and screw the box together. Screw on the runners (${NL} mm), hang the boxes, set the fronts flush between the legs with ${SEAM} mm spacers and screw them on from inside.`);
  if (p.mirror) b.step('Glue the mirror panel and screw it to the uprights from behind, without glue and through slotted holes, so that the panel can move. Take out the drawers and screw the uprights to the rear apron from inside. Oil the wood before you hang the mirror in its clips. Put the table in its place and, with the drawers still out, drive a screw 8 × 100 from under the top through apron and upright into the wall, on both sides.');
}
