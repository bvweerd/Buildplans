// Sewing table with the machine sunk into the top: its bed lies level with the wood, so the fabric glides on.
//  - the top is glued from a front strip, two short pieces beside the machine and a rear strip: the opening comes by itself;
//  - two beams beside the opening carry a shelf that hangs on laths with bolts in slots: ± 6 mm to set the machine level;
//  - an insert plate in a rebate closes the gap around the machine; the drawer sits on the right, clear of the knees.
// Machines differ and makers rarely give the height of the bed: the person measures their own machine.
import { axes, cornerBlock, cornerCleat, distribution, layer } from '../blocks/basis.js';
import { dowelJoint } from '../blocks/dowel.js';
import { drawer, runnerHeight, runnerLength } from '../blocks/drawer.js';
import { finishParameter, number } from '../blocks/parameters.js';
import { handleParameter } from '../blocks/pull.js';

const LEG = 45, T = 21, OV = 25, FRONT = 95, RAIL = 70, SEAM = 3, KG = 6;  // KG: full drawer
const STRIP = 118, PLAY = 30, LATH = 43, PLATE = { ply: 9, acrylic: 5 }, REBATE = 10;  // front strip; room around the machine
const LEAF = 350, MACHINE = 15;                              // folding leaf; heaviest usual machine (kg)

export default {
  id: 'sewingTable', name: 'Sewing table with sunken machine', sv: 'Sybord med nedsänkt maskin', category: 'Living room', outside: false,
  description: 'Solid pine table with the sewing machine sunk level into the top, on a shelf you can adjust, with an insert plate around the machine, a drawer and a folding leaf.',
  parameters: [
    number('width', 'Width', 1000, 1600, 1200),
    number('depth', 'Depth', 500, 750, 600),
    number('height', 'Height', 700, 800, 750, { hint: 'the bed of the machine gets this height; most sewing tables are 710 to 760' }),
    number('machineWidth', 'Machine: length of the foot', 340, 500, 420, { group: 'Your machine', step: 5, hint: 'measure your own machine, without the handwheel' }),
    number('machineDepth', 'Machine: depth of the foot', 150, 230, 180, { group: 'Your machine', step: 5 }),
    number('bedHeight', 'Machine: table to sewing bed', 85, 140, 100, { group: 'Your machine', step: 1, hint: 'from the rubber feet to the needle plate; with a free arm: measure with the extension table on' }),
    { id: 'insert', label: 'Insert plate', group: 'Options', type: 'choice', defaultValue: 'ply', options: [{ value: 'ply', label: 'birch plywood 9 mm' }, { value: 'acrylic', label: 'clear acrylic 5 mm (you see the bobbin)' }] },
    { id: 'drawer', label: 'Drawer', group: 'Options', type: 'tick', defaultValue: true, hint: 'on the right, for thread and scissors' },
    { id: 'leaf', label: 'Folding leaf on the left', group: 'Options', type: 'tick', defaultValue: true, hint: '350 mm more table for a quilt or curtain' },
    { id: 'show', label: 'Show the leaf', group: 'Options', type: 'choice', defaultValue: 'up', options: [{ value: 'up', label: 'folded out' }, { value: 'down', label: 'hanging down' }], isVisible: (p) => p.leaf },
    { id: 'cable', label: 'Cable hole in the top', group: 'Options', type: 'tick', defaultValue: true, hint: 'for a lamp; the cable of the machine goes down through the opening' },
    finishParameter('furnitureOil'),
    handleParameter(),
  ],
  groups: () => ['planed', 'structural'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const A = axes(b), X = p.width / 2, Y = p.depth / 2, H = p.height, xi = X - OV - LEG, ow = p.machineWidth + 2 * PLAY, od = p.machineDepth + 2 * PLAY;
    const rest = 2 * xi - ow - 2 * (T + LEG);                // free width beside the two beams
    let bay = Math.round(Math.min(420, Math.max(230, rest * 0.68))), drawerOn = p.drawer;
    if (drawerOn && rest - bay < 50) { drawerOn = false; b.adjusted('No drawer: beside this machine it would be narrower than 230 mm. Make the table wider.'); }
    if (!drawerOn) bay = Math.round(rest * 0.4);
    const oR = xi - bay - LEG - T, oL = oR - ow, oF = -Y + STRIP, c = { p, b, A, X, Y, H, hp: H - T, xi, xo: X - OV, yF: -Y + 15, yR: Y, ow, od, oL, oR, oF, oB: oF + od, drawerOn, bL: oL - T - LEG, bR: oR + T };
    frame(c); beams(c); shelf(c); tabletop(c); insert(c);
    if (drawerOn) drawerRight(c);
    if (p.leaf) leaf(c);
    checks(c); finish(c);
  },
};

/** Side frames, front rail, rear apron and a low rear stretcher against swaying, with dowels and glue. */
function frame(c) {
  const { b, A, xo, xi, yF, yR, hp } = c, za = hp - 95, zs = [za + 18, hp - 45];
  for (const s of [-1, 1]) {
    b.begin('Side frame', 'front leg, rear leg and side apron with 2 dowels and glue per end');
    for (const y of [yF, yR - LEG]) A.block('Leg', '45x45', [s > 0 ? xi : -xo, y, 0], [s > 0 ? xo : -xi, y + LEG, hp], { chamfer: { direction: [0, 0, -1], size: 3 } });
    const xm = s * (xo - 5 - T / 2);
    A.block('Side apron', '21x95', [xm - T / 2, yF + LEG, za], [xm + T / 2, yR - LEG, hp], { remark: '5 mm back from the outside of the legs' });
    for (const [y, e] of [[yF + LEG, -1], [yR - LEG, 1]]) dowelJoint(b, { at: zs.map((z) => [xm, y, z]), dir: [0, e, 0], seam: [[xm, y, za + 3], [xm, y, hp - 3]], label: 'side apron–leg' });
    b.end();
  }
  b.begin('Long rails', 'front rail, rear apron and rear stretcher between the two side frames, glued in one go', { together: true });
  A.block('Front rail', '45x70', [-xi, yF, hp - RAIL], [xi, yF + 45, hp], { visible: 'front', remark: 'under the front strip of the top' });
  A.block('Rear apron', '21x118', [-xi, yR - T, hp - 118], [xi, yR, hp], { remark: 'flush with the back of the legs' });
  A.block('Rear stretcher', '21x95', [-xi, yR - 33, 150], [xi, yR - 12, 245], { remark: 'stops the table from swaying when the machine runs' });
  for (const s of [-1, 1]) {
    dowelJoint(b, { at: [hp - 52, hp - 18].map((z) => [s * xi, yF + 22.5, z]), dir: [s, 0, 0], into: 22, seam: [[s * xi, yF + 22.5, hp - RAIL + 3], [s * xi, yF + 22.5, hp - 3]], label: 'front rail–leg' });
    dowelJoint(b, { at: [hp - 90, hp - 28].map((z) => [s * xi, yR - T / 2, z]), dir: [s, 0, 0], into: 22, seam: [[s * xi, yR - T / 2, hp - 115], [s * xi, yR - T / 2, hp - 3]], label: 'rear apron–leg' });
    dowelJoint(b, { at: [175, 220].map((z) => [s * xi, yR - 22.5, z]), dir: [s, 0, 0], into: 22, seam: [[s * xi, yR - 22.5, 153], [s * xi, yR - 22.5, 242]], label: 'rear stretcher–leg' });
  }
  b.end();
}

/** Beam on both sides of the opening, on corner blocks at the front rail and the rear apron. */
function beams(c) {
  const { A, yF, yR, hp, bL, bR, drawerOn } = c, y0 = yF + 45, y1 = yR - T;
  for (const [x, s] of [[bL, -1], [bR, 1]]) {
    const deep = s > 0 && drawerOn ? 145 : 120, out = s > 0 ? x + LEG : x, z0 = hp - deep;
    A.block('Shelf beam', `45x${deep}`, [x, y0, z0], [x + LEG, y1, hp], { remark: s > 0 && drawerOn ? 'carries the shelf and one drawer runner' : 'carries the shelf' });
    cornerBlock(A, { from: [out, y0, hp - 43], to: [out + s * 43, y0 + T, hp], size: '21x43', targets: [{ dir: [0, -1, 0], thickness: 45, label: 'beam–front rail' }, { dir: [-s, 0, 0], thickness: LEG, label: 'block–beam' }] });
    cornerBlock(A, { from: [out, y1 - 43, hp - 115], to: [out + s * T, y1, hp - 36], size: '21x43', targets: [{ dir: [0, 1, 0], thickness: T, label: 'beam–rear apron' }, { dir: [-s, 0, 0], thickness: LEG, label: 'block–beam' }] });
  }
}

/** Machine shelf: boards screwed up into two laths, which are bolted to the beams through slots. The machine for orientation. */
function shelf(c) {
  const { p, b, A, H, oL, oR, oF, oB, bL, bR } = c, zs = H - p.bedHeight, zb = zs + LATH / 2;
  b.begin('Machine shelf', 'boards screwed from below to two laths with slots, so the machine can be set level with the top');
  for (const s of [-1, 1]) A.block('Shelf lath', '21x43', [s > 0 ? oR : oL - T, oF, zs], [s > 0 ? oR + T : oL, oB, zs + LATH], { remark: 'two slots 8.5 × 20 mm, upright, for the bolts' });
  for (const q of distribution(oF, oB, 118, 0, 'equal')) {
    A.block('Shelf board', '21x118', [oL - T + 1, q.a0, zs - T], [oR + T - 1, q.a1, zs], { visible: 'upper', rip: q.rip, ripCuts: q.rip ? 1 : 0 });
    for (const x of [oL - T / 2, oR + T / 2]) for (const f of [0.22, 0.78]) A.screw([x, q.a0 + f * (q.a1 - q.a0), zs - T], [0, 0, 1], { through: T, receive: LATH, insertion: 29, type: 'structuralScrew5', label: 'shelf board–lath (from below)' });
  }
  b.end();
  for (const [x, s] of [[oL, -1], [oR, 1]]) for (const y of [oF + 45, oB - 45]) b.bolt({ pos: A.p(x, y, zb), dir: [s, 0, 0], clamp: T + LEG, d: 8, label: 'shelf lath–beam, in a slot; washer on both sides' });
  const mx = (oL + oR) / 2, w = p.machineWidth, d = p.machineDepth, ym = (oF + oB) / 2;
  const box = (x0, x1, y0, y1, z0, z1, colour) => b.cladding({ name: 'Sewing machine (yours)', poly: [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], n: [0, 0, 1], as: [1, 0, 0], t: z1 - z0, colour, kg: 3 });
  box(mx - w / 2, mx + w / 2, ym - d / 2, ym + d / 2, zs, H + 1, '#e9ecef');
  box(mx + w / 2 - 110, mx + w / 2, ym - 45, ym + 60, H + 1, H + 200, '#dfe4e8');
  box(mx - w / 2, mx + w / 2 - 110, ym - 40, ym + 55, H + 115, H + 200, '#dfe4e8');
  box(mx - w / 2 + 35, mx - w / 2 + 60, ym - 12, ym + 12, H + 30, H + 115, '#9aa1a8');
  Object.assign(c, { zs, under: zs - T, beam: [bL, bR] });
}

/** Top in four fields around the opening, on corner cleats and the front rail. */
function tabletop(c) {
  const { p, b, A, X, Y, hp, xi, xo, yF, yR, oL, oR, oF, oB, bL, bR } = c, AY = A.sub({ u: [0, 1, 0], v: [1, 0, 0] }), yb = yR - T, t = PLATE[p.insert];
  for (const s of [-1, 1]) cornerCleat(AY, { name: 'Side corner cleat', u0: yF + LEG, u1: yR - LEG, v: s * (xo - 5 - T), side: -s, z: hp, outside: false, receive: T, label: 'corner cleat–side apron (+ glue)' });
  for (const [v, s] of [[bL, -1], [bR + LEG, 1]]) cornerCleat(AY, { name: 'Beam corner cleat', u0: yF + 45 + T + 1, u1: yb - 45, v, side: s, z: hp, outside: false, receive: LEG, label: 'corner cleat–shelf beam (+ glue)' });
  for (const [x0, x1] of [[-xi + 2, bL - 24], [bL + LEG + 1, bR - 1], [bR + LEG + 24, xi - 2]]) if (x1 - x0 > 60) cornerCleat(A, { name: 'Rear corner cleat', u0: x0, u1: x1, v: yb, side: -1, z: hp, outside: false, receive: T, label: 'corner cleat–rear apron (+ glue)' });
  for (const [x0, x1] of [[-xi + 2, bL - 44], [bL + LEG + 1, bR - 1], [bR + LEG + 44, xi - 2]]) if (x1 - x0 > 60) cornerCleat(A, { name: 'Front corner cleat', u0: x0, u1: x1, v: yF + 45, side: 1, z: hp, outside: false, receive: 45, label: 'corner cleat–front rail (+ glue)' });
  b.begin('Top', 'glued in one go: front strip, two short pieces beside the machine, rear strip');
  const rebate = `rebate ${REBATE} × ${t} mm along the opening for the insert plate`;
  const field = (name, s, r, remark) => layer(A, { name, visible: 'upper', size: '21x118', s, r, surface: hp, distribution: 'equal', glued: true, label: 'top–corner cleat', filter: /corner cleat/, extra: { remark } });
  field('Top front board', [-X, X], [-Y, oF], `round over the front edge; ${rebate}`);
  const mid = [field('Top board left', [-X, oL], [oF, oB], rebate), field('Top board right', [oR, X], [oF, oB], rebate)];
  const back = field('Top rear board', [-X, X], [oB, Y], rebate);
  b.glue(2 * (mid[0].boards.length + back.boards.length + 1));
  if (p.cable) b.hole({ pos: [bL - 45, yb - 65, c.H], dir: [0, 0, -1], d: 60, L: T, label: 'cable hole Ø60 (with a cable grommet)' });
  b.end();
}

/** Plate around the machine, loose in the rebate. */
function insert(c) {
  const { p, b, H, oL, oR, oF, oB } = c, t = PLATE[p.insert], remark = `goes ${REBATE} mm into the rebate all round; cut out the shape of the sewing bed with 2 mm play`;
  if (p.insert === 'ply') {
    b.newUnit();
    b.sheet({ name: 'Insert plate', kind: 'plywood', thickness: t, min: [oL + 0.5, oF + 0.5, H - t], max: [oR - 0.5, oB - 0.5, H], loose: true, visible: 'upper', remark });
  } else b.hardware({ id: 'acrylicSheet5', pos: [(oL + oR) / 2, (oF + oB) / 2, H - t], n: [0, 0, 1], as: [1, 0, 0], size: [oR - oL + 2 * REBATE, oB - oF + 2 * REBATE, t], colour: '#cfe3ea', label: 'insert plate', explanation: remark });
}

/** One drawer between the right beam and the right legs. */
function drawerRight(c) {
  const { b, A, xi, yF, yR, hp, bR } = c, a = bR + LEG, e = xi, y0 = yF + T, z1 = hp - RAIL - SEAM, z0 = z1 - FRONT, NL = runnerLength(yR - T - 44 - y0);
  const zr = runnerHeight(z0, z0 + 12);      // the bearers first: with the drawer in, no drill reaches them
  b.begin('Runner bearer', 'pine 21 × 69 from front to back, carries one runner');
  for (const [xb, s] of [[a, -1], [e - T, 1]]) {
    const leg = s > 0, ya = leg ? y0 + 2 : yF + 45, y1 = leg ? yR - T - 1 : yR - T - 45;
    A.block('Runner bearer', '21x69', [xb, ya, zr - 34.5], [xb + T, y1, zr + 34.5], { remark: 'draw the centre line of the runner on it' });
    for (const y of leg ? [yF + LEG - 11, yR - LEG + 11] : [ya + 45, (ya + y1) / 2, y1 - 45]) for (const dz of [-14, 17])
      A.screw([leg ? xb : xb + T, y, zr + dz], [s, 0, 0], { through: T, receive: LEG, insertion: 25, type: 'woodScrew', label: leg ? 'runner bearer–leg (+ glue)' : 'runner bearer–shelf beam (+ glue)' });
    b.glue(1);
  }
  b.end();
  b.newUnit();
  const d = drawer(A, { u0: a + T, u1: e - T, y0, NL, front: { x0: a - LEG, x1: xi - SEAM, z0, z1 }, low: z0 + 12, high: z1 - 10, frontSize: '21x95' });
  Object.assign(c, { NL, z0, drawer: d });
}

/** Leaf at the left end, hinged under the joint, on two folding brackets against the legs. */
function leaf(c) {
  const { p, b, A, X, Y, H, hp, xo, yF, yR } = c, up = p.show === 'up', ys = [yF + LEG / 2, yR - LEG / 2];
  b.newUnit();
  b.begin('Folding leaf', 'short boards glued to one panel, kept flat by two battens');
  const rows = distribution(-Y, Y, 118, 0, 'equal'), at = [60, LEAF - 90];
  for (const q of rows) {
    A.block('Leaf board', '21x118', up ? [-X - LEAF, q.a0, hp] : [-X - T, q.a0, hp - LEAF], up ? [-X, q.a1, H] : [-X, q.a1, hp], { rip: q.rip, ripCuts: q.rip ? 1 : 0, glued: true, visible: up ? 'upper' : undefined, remark: 'round over the free edges' });
  }
  for (const s of at) {
    const y0 = yF + LEG + 25, y1 = yR - LEG - 25;
    A.block('Leaf batten', '21x43', up ? [-X - s - 43, y0, hp - T] : [-X, y0, hp - s - 43], up ? [-X - s, y1, hp] : [-X + T, y1, hp - s], { groups: ['planed'], remark: 'no glue: slotted holes, so the leaf can move' });
    for (const q of rows) {
      const lo = Math.max(q.a0, y0), hi = Math.min(q.a1, y1);
      if (hi - lo < 50) continue;
      for (const f of [0.2, 0.8]) {
        const y = lo + f * (hi - lo), z = s + (f < 0.5 ? 12 : 31);
        A.screw(up ? [-X - z, y, hp - T] : [-X + T, y, hp - z], up ? [0, 0, 1] : [-1, 0, 0], { through: T, receive: T, insertion: 14, type: 'woodScrew', label: 'batten–leaf (from below)' });
      }
    }
  }
  b.glue(rows.length - 1);
  for (const y of [-Y + 95, 0, Y - 95]) b.hardware({ id: 'hinge75', pos: [-X, y, hp], n: [0, 0, -1], as: [0, 1, 0], hingeAxis: [0, 1, 0], size: [75, 35, 2], label: 'hinge 75', explanation: 'under the joint between top and leaf' });
  b.end();
  for (const y of ys) {
    const arm = up ? b.begin('Folding bracket', 'on the leg; its arm folds away sideways before the leaf goes down') : undefined;
    b.hardware({ id: 'foldingConsole', ...(up ? { hingeAxis: [0, 0, 1], leafId: arm } : {}), pos: [-xo, y, hp - 95], n: [-1, 0, 0], as: [0, 0, 1], size: [180, 30, 20], label: 'folding bracket', explanation: 'on the leg, the arm level with the underside of the top' });
    if (up) b.cladding({ name: 'Folding bracket', poly: [[-xo - 20, y, hp - 2], [-X - 280, y, hp - 2], [-X - 280, y, hp - 22], [-xo - 20, y, hp - 130]], n: [0, 1, 0], as: [1, 0, 0], t: 4, colour: '#2b2b2b', kg: 0 });
    if (up) b.end();
  }
  b.tilt({ name: 'leaf folded out, leaning on it with 20 kg', P: 200, armLoad: LEAF + X - xo - 60, armWeight: xo, advice: 'Wider table.' });
}

/** Strength and stability. */
function checks(c) {
  const { p, b, xi, yF, yR, ow, od, drawer: d, NL } = c;
  // someone leaning with 75 kg: front rail and front strip bend together, their stiffness side by side
  const share = 45 * RAIL ** 3 / (45 * RAIL ** 3 + STRIP * T ** 3), L = 2 * xi;
  b.bending({ name: 'Front rail (someone leaning on the table with 75 kg)', L, t: RAIL, w: 45, P: 750 * share });
  b.bending({ name: 'Shelf beam (75 kg)', L: yR - yF - 66, t: 120, w: LEG, P: 750 });
  b.bending({ name: `Shelf under the machine (${MACHINE} kg, × 2 for the knocking)`, L: ow + 2 * T, t: T, w: od, P: 2 * MACHINE * 9.81 });
  if (d) {
    b.bending({ name: `Drawer bottom (${KG} kg)`, L: Math.min(d.inside, d.deep), t: 9, w: Math.max(d.inside, d.deep), P: 0.625 * KG * 9.81, E: 6000, fmd: 12, duration: 'long' });
    b.tilt({ name: 'full drawer pulled out', P: (KG + 3) * 9.81, armLoad: Math.max(1, NL / 2), armWeight: p.depth / 2, advice: 'Deeper table.' });
  }
}

/** Messages, sizes, info and steps. */
function finish(c) {
  const { p, b, X, Y, H, xo, oL, oR, oF, oB, ow, od, under, drawer: d, NL } = c, r = Math.round;
  b.message('info', 'Measure your own machine before you saw: length and depth of the foot, and the height from the rubber feet to the needle plate. Makers often leave that height out, and the number for the whole machine is of no use here.');
  if (under < 600) b.message('info', `Knee room under the machine is ${r(under)} mm. For more, make the table higher.`);
  b.message('info', 'Pull the plug before you lift the machine out or change the needle, and leave the air slots in the machine clear.');
  b.size('front', [-X, 0, H], [X, 0, H], 'h', 'upper', 0);
  b.size('front', [oL, 0, H], [oR, 0, H], 'h', 'upper', 1);
  b.size('front', [xo, 0, 0], [xo, 0, H], 'v', 'right', 0);
  b.size('front', [xo, 0, 0], [xo, 0, under], 'v', 'right', 1);
  b.size('side', [0, -Y, H], [0, Y, H], 'h', 'upper', 0);
  b.size('side', [0, -Y, H], [0, oF, H], 'h', 'upper', 1);
  b.size('side', [0, oF, H], [0, oB, H], 'h', 'upper', 1);
  b.infoLine('Outside dimension (W × D × H)', `${p.width}${p.leaf ? ` + ${LEAF}` : ''} × ${p.depth} × ${H} mm`);
  b.infoLine('Opening for the machine', `${ow} × ${od} mm, shelf ${p.bedHeight} mm below the top, adjustable ± 6 mm`);
  b.infoLine('Knee room', `${r(under)} mm high under the machine`);
  if (d) b.infoLine('Drawer', `inside ${r(d.inside)} × ${r(d.deep)} mm, 57 mm deep, runners ${NL} mm`);
  b.step('Measure the machine and fill in the sizes. Cut everything to length (cut list).');
  b.step(`Glue the top in one go: front strip, the two short pieces with ${ow} mm between them, rear strip. Lay a batten of ${ow} mm in the opening as a spacer, clamp, let dry 24 hours and sand flat.`);
  b.step(`Mill a rebate of ${REBATE} mm wide and ${PLATE[p.insert]} mm deep along the opening with a router and a rebate bit; square the corners with a chisel or round the corners of the plate.`);
  b.step('Drill the dowel holes with a dowel jig. Glue the two side frames and let them dry flat, then glue the front rail, the rear apron and the rear stretcher between them. Check the diagonals before the glue sets.');
  b.step('Set the two shelf beams between front rail and rear apron with corner blocks. Drill the holes Ø8 for the bolts.');
  b.step('Make the slots in the shelf laths: two holes Ø8.5 above each other and a jigsaw or file between them. Screw the shelf boards on from below.');
  b.step('Glue and screw the corner cleats, flush with the top. Lay the top on them and screw it on from below; make the holes in the cleats oval across the grain, so the top can move.');
  if (d) b.step(`Glue and screw the runner bearers level. Build the drawer, screw on the runners (${NL} mm) and set the front ${SEAM} mm under the rail; screw it on from inside.`);
  if (p.leaf) b.step('Glue the leaf and screw the battens on without glue. Lay top and leaf upside down against each other, screw on the hinges, then fix the folding brackets to the legs with the arms level.');
  b.step('Bolt the shelf in loosely, put the machine on it and lay a straight ruler across the needle plate and the top. Set the shelf until the ruler lies flat on both, then tighten the bolts.');
  b.step('Make a template of cardboard around the sewing bed, with room for the bobbin cover and the lever of the free arm. Transfer it to the insert plate, saw it out with a jigsaw and sand the edge smooth: fabric catches on every splinter.');
  b.step('Oil the table and let it dry for a few days before the first white fabric lies on it.');
}
