// Narrow hall table: four legs tapered on the side faces, aprons with dowels, a glued top on corner cleats, a shallow drawer
// on runners and a slatted lower shelf. Shallow and tall for its depth: fixed to the wall.
import { axes, cornerCleat, distribution } from '../blocks/basis.js';
import { dowelJoint } from '../blocks/dowel.js';
import { drawer, runnerLength } from '../blocks/drawer.js';
import { finishParameter, number } from '../blocks/parameters.js';
import { handleParameter } from '../blocks/pull.js';

const T = 21, LEG = 45, TOE = 28, FRONT = 130, APRON = FRONT + 3 + 45, OV = 20, DRAWER_KG = 3, SHELF = 140;   // SHELF: underside of the slats of the lower shelf

export default {
  id: 'consoleTable', name: 'Narrow hall table', sv: 'Hallbord, smalt', category: 'Living room', outside: false,
  description: 'Slim console table for the hall, only 25–35 cm deep: tapered legs, a shallow drawer for keys and a slatted shelf underneath. It is fixed to the wall.',
  parameters: [
    number('length', 'Length', 600, 1400, 900),
    number('depth', 'Depth', 250, 350, 300),
    number('height', 'Height', 750, 900, 800),
    { id: 'drawers', label: 'Drawers', group: 'Layout', type: 'number', min: 0, max: 2, step: 1, defaultValue: 1 },
    { id: 'shelf', label: 'Lower shelf', group: 'Options', type: 'tick', defaultValue: true },
    { id: 'taper', label: 'Tapered legs', group: 'Options', type: 'tick', defaultValue: true },
    finishParameter('furnitureOil'),
    handleParameter(undefined, { isVisible: (p) => p.drawers > 0 }),
  ],
  groups: () => ['planed', 'structural'],
  fixMat: () => 'galvanised',
  build,
};

function build(p, b) {
  const X = p.length / 2, D = p.depth, H = p.height, zu = H - T;
  // the top overhangs the legs at the front and the ends; at the back it is flush with the legs, against the wall
  const xo = X - OV, yf = -D / 2 + OV, yb = D / 2, za = zu - APRON;
  let n = p.drawers;
  if (n === 2 && p.length < 800) { b.adjusted('One drawer: two need a table of at least 800 mm.'); n = 1; }
  if (n === 1 && p.length > 1100) { b.adjusted('Two drawers: one wider than 1000 mm runs badly.'); n = 2; }
  const k = { p, b, A: axes(b), X, D, H, zu, xo, yf, yb, za, n };
  for (const s of [-1, 1]) endFrame(k, s);
  aprons(k);
  const boxes = n ? drawers(k) : [];
  top(k);
  for (const box of boxes) box();
  if (p.shelf) shelf(k);
  finish(k);
}

/** End: two legs with the end apron and the shelf rail dowelled between them in one go. */
function endFrame(k, sx) {
  const { p, b, A, xo, yf, yb, za, zu } = k;
  b.begin('End frame', 'two legs, end apron of glued boards and shelf rail, with dowels and glue', { together: true });
  for (const y0 of [yf, yb - LEG]) {
    const out = sx * xo, inner = sx * (xo - LEG), toe = sx * (xo - TOE);
    // straight along the apron, tapering below it: two pieces of one stick
    if (!p.taper) { A.block('Leg', '45x45', [inner, y0, 0], [out, y0 + LEG, zu]); continue; }
    b.part({ name: 'Leg', section: '45x45', poly: [A.p(out, y0, 0), A.p(toe, y0, 0), A.p(inner, y0, za), A.p(inner, y0, zu), A.p(out, y0, zu)], n: [0, 1, 0], as: [0, 0, 1], length: zu, remark: `taper the inner face from ${LEG} to ${TOE} mm below the apron; chamfer the edges` });
  }
  const x0 = sx > 0 ? xo - T - 5 : -xo + 5;
  panelRail(k, 'End apron', x0, x0 + T, yf + LEG, yb - LEG, za, zu, 'v', 'front');
  if (p.shelf) shelfRail(k, sx);
  b.end();
}

/** Rail between two legs: dowels + glue at both ends. */
function rail(k, name, size, a, c, along, h) {
  const { b, A } = k;
  const i = along === 'u' ? 0 : 1, mid = (a[1 - i] + c[1 - i]) / 2;
  for (const [end, dir] of /** @type {[number, number][]} */ ([[a[i], -1], [c[i], 1]])) {
    const P = (z) => (i === 0 ? A.p(end, mid, z) : A.p(mid, end, z));
    const zs = h < 40 ? [(a[2] + c[2]) / 2] : [a[2] + Math.min(20, h * 0.25), c[2] - Math.min(20, h * 0.25)];
    dowelJoint(b, { at: zs.map(P), dir: i === 0 ? [dir, 0, 0] : [0, dir, 0], d: 8, L: 40, into: 20, seam: [P(a[2] + 3), P(c[2] - 3)], label: 'rail–leg' });
  }
  return name && size;
}

/** Glued apron panel of boards. */
function panelRail(k, name, x0, x1, y0, y1, z0, z1, along, visible) {
  const { b, A } = k, rows = distribution(z0, z1, 95, 0, 'equal');
  for (const q of rows) A.block(name, '21x95', [x0, y0, q.a0], [x1, y1, q.a1], { rip: q.rip, ripCuts: q.rip ? 2 : 0, ...(visible ? { visible } : {}) }).glued = true;
  b.glue(rows.length - 1);
  rail(k, name, '21x95', [x0, y0, z0], [x1, y1, z1], along, z1 - z0);
}

function aprons(k) {
  const { b, A, xo, yf, yb, za, zu, n } = k, xi = xo - LEG, back = yb - LEG / 2 - T / 2;
  b.begin('Back and front', 'back apron of glued boards and the front rails, dowelled between the two ends in one go', { together: true });
  panelRail(k, 'Back apron', -xi, xi, back, back + T, za, zu, 'u');
  if (n) {
    // above and below the drawer fronts
    A.block('Top front rail', '21x43', [-xi, yf, zu - T], [xi, yf + 43, zu]);
    rail(k, '', '', [-xi, yf, zu - T], [xi, yf + 43, zu], 'u', T);
    A.block('Drawer rail', '21x43', [-xi, yf, za], [xi, yf + 43, za + T], { visible: 'front' });
    rail(k, '', '', [-xi, yf, za], [xi, yf + 43, za + T], 'u', T);
  } else panelRail(k, 'Front apron', -xi, xi, yf + 5, yf + 5 + T, za, zu, 'u', 'front');
  b.end();
}

/** Drawer bays between a middle divider and the runner bearers on the legs. */
function drawers(k) {
  const { b, A, xo, yf, yb, za, zu, n } = k, xi = xo - LEG, back = yb - LEG / 2 - T / 2;
  const y0 = yf + T, NL = runnerLength(back - y0), zLo = za + T, zHi = zu - T;
  const boxes = [];                                        // the drawers themselves go in after the top
  const edges = n === 2 ? [-xi, -10.5, 10.5, xi] : [-xi, xi];
  if (n === 2) {
    b.begin('Middle divider', 'boards on edge between the two drawers, screwed through the front rails and the back apron');
    for (const q of distribution(zLo, zHi, 95, 0, 'equal')) A.block('Divider', '21x95', [-10.5, yf, q.a0], [10.5, back, q.a1], { rip: q.rip, ripCuts: q.rip ? 2 : 0, visible: 'front' }).glued = true;
    b.glue(1);
    for (const [z, dz] of [[za, 1], [zu, -1]]) for (const y of [yf + 14, yf + 31]) A.screw([0, y, z], [0, 0, dz], { through: T, receive: 95, insertion: 35, type: 'woodScrew', label: 'front rail–divider (+ glue)' });
    b.screw({ pos: [0, back + T, (zLo + zHi) / 2], dir: [0, -1, 0], through: T, receive: 95, insertion: 30, type: 'woodScrew', label: 'back apron–divider (from behind, + glue)' });
    b.end();
  }
  for (let i = 0; i < n; i++) {
    const a = i === 0 ? edges[0] : edges[2], c = i === n - 1 ? edges[edges.length - 1] : edges[1];
    b.begin('Runner bearers', 'pine 21 × 69 from the front to the back apron, one for each runner');
    for (const [x, s] of /** @type {[number, number][]} */ ([[a, 1], [c, -1]])) {
      const x0 = s > 0 ? x : x - T, onLeg = Math.abs(x) > 20;
      A.block('Runner bearer', '21x69', [x0, y0, zLo], [x0 + T, back, zLo + 69], { remark: 'glue and screw level' });
      const sx = s > 0 ? x0 + T : x0;
      // into the front leg (or the divider) from inside the bay, into the back apron through the bearer end by a corner block
      for (const z of [zLo + 18, zLo + 52]) if (onLeg) A.screw([sx, yf + 33, z], [-s, 0, 0], { through: T, receive: LEG, insertion: 25, type: 'woodScrew', label: 'runner bearer–leg (+ glue)' });
      else A.screw([sx, yf + 40 + (z - zLo), z], [-s, 0, 0], { through: T, receive: T, insertion: 15, type: 'woodScrew', label: 'runner bearer–divider (+ glue)' });
      dowelJoint(b, { at: [A.p(x0 + T / 2, back, zLo + 35)], dir: [0, 1, 0], d: 8, L: 30, into: 12, seam: [A.p(x0 + 3, back, zLo + 35), A.p(x0 + T - 3, back, zLo + 35)], label: 'runner bearer–back apron' });
    }
    b.end();
    boxes.push(() => {
      const fx0 = i === 0 ? -xi : 10.5, fx1 = i === n - 1 ? xi : -10.5;
      k.box = drawer(A, { u0: a + T, u1: c - T, y0, NL, front: { x0: fx0 + 2, x1: fx1 - 2, z0: zLo + 2, z1: zHi - 2 }, low: zLo + 2, high: zHi });
    });
  }
  k.NL = NL;
  return boxes;
}

/** Glued top on corner cleats inside the aprons. */
function top(k) {
  const { b, A, X, D, H, zu, xo, yf, yb, n } = k, back = yb - LEG / 2 - T / 2, xi = xo - LEG;
  const rows = distribution(-D / 2, D / 2, 118, 0, 'equal');
  const boards = () => {
    b.begin('Table top', 'boards glued to one panel, screwed on from below');
    for (const q of rows) A.block('Top board', '21x118', [-X, q.a0, zu], [X, q.a1, H], { rip: q.rip, ripCuts: q.rip ? 2 : 0, visible: 'upper', remark: 'round over the edges' }).glued = true;
    b.glue(2 * (rows.length - 1));
    b.end();
  };
  // the back cleat stops at a middle divider
  for (const [a, c] of n === 2 ? [[-xi, -10.5], [10.5, xi]] : [[-xi, xi]]) {
    const cb = cornerCleat(A, { name: 'Back cleat', u0: a, u1: c, v: back, side: -1, z: zu, outside: false, receive: T });
    // clear of the runner bearers, whose ends stand under the ends of the cleat
    const e = n ? T + 24 : 20, m = Math.max(2, Math.ceil((c - a - 2 * e) / 250) + 1);
    for (let i = 0; i < m; i++) cb.lower(a + e + (i * (c - a - 2 * e)) / (m - 1), { receive: T, label: 'corner cleat–top (from below)' });
  }
  const count = Math.ceil((2 * xi - 40) / 250) + 1;
  if (n) boards();
  if (n) for (let i = 0; i < count; i++) A.screw([-xi + 30 + (i * (2 * xi - 60)) / (count - 1), yf + 22 + (i % 2 ? 8 : -8), zu - T], [0, 0, 1], { through: T, receive: T, insertion: 15, type: 'woodScrew', label: 'front rail–top (from below)' });
  else {
    const cf = cornerCleat(A, { name: 'Front cleat', u0: -xi, u1: xi, v: yf + 5 + T, side: 1, z: zu, outside: false, receive: T });
    boards();
    for (let i = 0; i < count; i++) cf.lower(-xi + 20 + (i * (2 * xi - 40)) / (count - 1), { receive: T, label: 'corner cleat–top (from below)' });
  }
  b.wallAnchor({ side: 1, explanation: 'fix the table to the wall' });
}

/** Rail of the lower shelf between the two legs of an end, on their tapered inner face. */
function shelfRail(k, s) {
  const { p, A, b, xo, yf, yb } = k, z = SHELF, xr = xo - (p.taper ? TOE + 2 : LEG), y0 = yf + LEG, y1 = yb - LEG, x0 = s > 0 ? xr - T : -xr;
  A.block('Shelf rail', '21x43', [x0, y0, z - 43], [x0 + T, y1, z]);
  for (const [e, dir] of [[y0, -1], [y1, 1]]) dowelJoint(b, { at: [A.p(x0 + T / 2, e, z - 21)], dir: [0, dir, 0], d: 8, L: 40, into: 20, seam: [A.p(x0 + 3, e, z - 40), A.p(x0 + 3, e, z - 3)], label: 'shelf rail–leg' });
}

/** Slats on the two shelf rails low down; they stay between the front and back legs. */
function shelf(k) {
  const { p, b, A, xo, yf, yb } = k, z = SHELF, xr = xo - (p.taper ? TOE + 2 : LEG), y0 = yf + LEG, y1 = yb - LEG;
  b.begin('Lower shelf', 'slats, screwed on from below through the shelf rails');
  const depth = y1 - y0, count = Math.max(2, Math.floor((depth + 12) / (43 + 12))), gap = (depth - count * 43) / (count - 1);
  for (let i = 0; i < count; i++) {
    const y = y0 + i * (43 + gap);
    A.block('Shelf slat', '21x43', [-xr, y, z], [xr, y + 43, z + T], { visible: 'upper', remark: 'round over the edges' });
    for (const s of [-1, 1]) for (const dy of i === 0 ? [10] : i === count - 1 ? [-10] : [-10, 10]) A.screw([s * (xr - T / 2), y + 21.5 + dy, z - 43], [0, 0, 1], { through: 43, receive: T, insertion: 15, type: 'woodScrew', label: 'shelf rail–slat (from below)' });
  }
  b.end();
}

function finish(k) {
  const { p, b, X, D, H, xo, yf, za, n, NL, box } = k;
  b.bending({ name: 'Table top (leaning with 30 kg)', L: 2 * (xo - LEG), t: T, w: D, P: 300 });
  if (n) b.tilt({ name: 'a drawer pulled out, a hand with 10 kg on it', P: 100 + DRAWER_KG * 9.81, armLoad: NL * 0.6, armWeight: D / 2 - OV, extraKg: 6, advice: 'Deeper table.' });
  b.message('info', 'Fix the table to the wall: it is narrow, and a child pulling on the top or a drawer would tip it over.');
  b.size('front', [-X, 0, H], [X, 0, H], 'h', 'upper', 0);
  b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
  b.size('front', [-X, 0, za], [-X, 0, H - T], 'v', 'left', 1);
  b.size('side', [0, -D / 2, H], [0, D / 2, H], 'h', 'upper', 0);
  b.size('side', [0, yf, 0], [0, D / 2, 0], 'h', 'lower', 0);
  b.infoLine('Outside dimension (L × D × H)', `${p.length} × ${p.depth} × ${p.height} mm`);
  if (n && box) b.infoLine('Drawers', `${n}: inside ${Math.round(box.inside)} × ${Math.round(box.deep)} × ${Math.round(box.h - 21)} mm, runners ${NL} mm`);
  b.step('Cut legs, boards and rails to length (cut-list). Saw the taper on the inner face of each leg (circular saw with a guide, or a hand plane).');
  b.step('Glue the apron boards edge to edge and the top; sand flat after 24 hours.');
  b.step('Drill the dowel holes with a jig. Glue the two ends first (legs, end apron, shelf rail), then the back apron and the front rails between them, all in one go; check that the diagonals are equal.');
  if (n) b.step('Glue and screw the runner bearers level, from the front to the back apron.');
  b.step('Screw the corner cleats to the aprons, then the top and the shelf slats on from below, through the corner cleats and the shelf rails.');
  if (n) b.step('Build the drawers, screw the runners on and hang them with 2 mm around each front.');
  b.step('Stand the table in its place and screw it to the wall through the back apron; put a slip of wood in the gap behind the apron, so it does not bend.');
}
