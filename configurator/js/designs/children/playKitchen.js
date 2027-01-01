// Indoor play kitchen: a small cabinet of edge-glued pine with a hob, an oven door with a window, a cupboard, a splashback with a
// shelf. No electrics. Finger safety: the doors stand 13 mm clear all round and turn on steel pins inside their own thickness, with
// the edge at the pins rounded half round, so the gap stays 13 mm while they move (rule of thumb: a gap that takes a 5 mm rod has to take
// a 12 mm rod in every position). Tipping: screwed to the wall.
import { axes, cornerBlock, cornerCleat } from '../../blocks/basis.js';
import { finishParameter, number } from '../../blocks/parameters.js';

const T = 18, GAP = 13, PIN = T / 2, TB = 9, BASE = 60, RAIL = 69;
const SHEET = 'gluedPanel_pine';

export default {
  id: 'playKitchen', name: 'Play kitchen', sv: 'Barnkök', category: 'Play',
  description: 'Indoor play kitchen of edge-glued pine with a painted hob, knobs, an oven door with a window, a cupboard and a splashback with a shelf. The doors cannot trap fingers. Screwed to the wall.',
  parameters: [
    number('width', 'Width', 600, 900, 700),
    number('height', 'Worktop height', 450, 620, 540, { hint: '2–3 years: 450–480; 3–5 years: 500–560; 5–7 years: 580–620' }),
    number('depth', 'Depth', 300, 400, 350),
    { id: 'splash', label: 'Splashback with a shelf', group: 'Layout', type: 'tick', defaultValue: true },
    finishParameter('lacquer'),
  ],
  groups: () => ['planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const W = p.width, H = p.height, D = p.depth, xi = W / 2 - T, top = H - T;    // xi: inner face of the sides; top: under the worktop
    const k = { b, p, W, H, D, xi, top, railZ: top - RAIL };
    carcass(k); doors(k); worktop(k); front(k); if (p.splash) splash(k); report(k);
  },
};

/** Sheet of edge-glued pine between two corners. */
const panel = (b, name, min, max, extra = {}) => b.sheet({ name, kind: SHEET, thickness: T, min, max, ...extra });
/** Corner cleat under a horizontal part, against a side or the divider: s = side of the face (+1: the cleat lies at +x of it). */
function cleatUnder(b, x, s, z, y0, y1, receive = 17) {
  return cornerCleat(axes(b, { u: [0, 1, 0], v: [1, 0, 0] }), { name: 'Cleat', u0: y0, u1: y1, v: x, side: s, z, outside: false, receive, label: 'cleat–side (+ glue)', remark: 'against the side, under the shelf' });
}

function carcass(k) {
  const { b, D, xi, top, W } = k;
  b.begin('Cabinet', 'two sides, bottom shelf, divider and two cupboard shelves on corner cleats, plywood back and the front rail for the knobs');
  for (const s of [-1, 1]) panel(b, 'Side', [s * xi, 0, 0], [s * (W / 2), D, top], { visible: 'front', remark: 'round the front edge and the lower corners' });
  panel(b, 'Bottom shelf', [-xi, 0, BASE - T], [xi, D, BASE], { visible: 'upper' });
  for (const s of [-1, 1]) {
    const cl = cleatUnder(b, s * xi, -s, BASE - T, 10, D - 10);
    for (const y of [40, D / 2, D - 40]) cl.lower(y, { receive: T, label: 'bottom shelf–cleat (from below)' });
  }
  panel(b, 'Divider', [-T / 2, 0, BASE], [T / 2, D, k.railZ], { remark: 'front edge rounded' });
  for (const y of [40, D / 2, D - 40]) b.screw({ pos: [0, y, BASE - T], dir: [0, 0, 1], through: T, receive: 80, insertion: 27, type: 'woodScrew', label: 'bottom shelf–divider (from below)' });
  const zm = Math.round((BASE + k.railZ) / 2);
  for (const s of [-1, 1]) {
    const [a, c] = s < 0 ? [-xi, -T / 2] : [T / 2, xi];
    panel(b, 'Cupboard shelf', [a, 45, zm], [c, D, zm + T], { visible: 'upper' });
    for (const [x, side] of [[s * xi, -s], [s * T / 2, s]]) {
      // the divider is 18 thick: the cleats on its two faces sit at different depths, so their screws do not meet
      const cl = cleatUnder(b, x, side, zm, x === s * xi ? 45 : s < 0 ? 45 : 65, x === s * xi ? D - 10 : s < 0 ? D - 30 : D - 10);
      for (const y of [80, D - 60]) cl.lower(y, { receive: T, label: 'cupboard shelf–cleat (from below)' });
    }
  }
  b.sheet({ name: 'Back panel', kind: 'plywood', thickness: TB, min: [-W / 2, D, BASE - T], max: [W / 2, D + TB, k.H], remark: 'covers the back edges of sides, shelves and worktop' });
  const screw = (x, z) => b.screw({ pos: [x, D + TB, z], dir: [0, -1, 0], through: TB, receive: 100, insertion: 21, type: 'woodScrew', label: 'back panel–cabinet (from behind)' });
  for (const s of [-1, 1]) for (const z of [BASE + 30, zm - 40, top - 60]) screw(s * (W / 2 - T / 2), z);
  for (const x of [-xi + 30, 0, xi - 30]) screw(x, BASE - T / 2);
  screw(0, zm - 40);
  // the front rail is fixed to the sides, before the worktop: the upper pins of the doors go through it
  b.block({ name: 'Front rail', section: '21x69', visible: 'front', min: [-xi, 0, k.railZ], max: [xi, 21, top], remark: 'for the knobs; lower edge rounded' });
  for (const s of [-1, 1]) cornerBlock(axes(b), { name: 'Front rail block', size: '21x33', from: [s * xi, 21, k.railZ], to: [s * (xi - 33), 42, top], targets: [{ dir: [s, 0, 0], thickness: T, label: 'side' }, { dir: [0, -1, 0], thickness: 21, label: 'front rail' }] });
  k.railCleat = cornerCleat(axes(b), { name: 'Rail cleat', u0: 34 - xi, u1: xi - 34, v: 21, side: 1, z: top, outside: false, receive: 21, label: 'rail cleat–front rail (+ glue)' });
  for (const x of [-xi + 55, -xi + 125, -xi + 195]) b.hardware({ id: 'woodKnob', pos: [x, 0, k.railZ + RAIL / 2], n: [0, -1, 0], as: [1, 0, 0], size: [40, 40, 2], colour: '#c9a267', label: 'knob', explanation: 'hob knobs on the front rail, screwed tight from behind' });
  k.topCleats = [-1, 1].map((s) => cleatUnder(b, s * xi, -s, top, 45, D - 10));
  b.end();
}

function worktop(k) {
  const { b, W, D, H, xi, top } = k;
  b.begin('Worktop', 'on the cabinet when the doors hang, screwed from below through the cleats');
  panel(b, 'Worktop', [-W / 2, -10, top], [W / 2, D, H], { visible: 'upper', remark: 'round the front edge and corners' });
  for (const cl of k.topCleats) for (const y of [75, D / 2, D - 40]) cl.lower(y, { receive: T, label: 'worktop–cleat (from below)' });
  for (const u of [-xi + 60, -60, 60, xi - 60]) k.railCleat.lower(u, { receive: T, label: 'worktop–rail cleat (from below)' });
  b.end();
}

/** The two rings of the hob, painted on. */
function front(k) {
  const { b, H, D, xi } = k;
  for (const [x, r] of [[-xi / 2 - 70, 55], [-xi / 2 + 70, 45]]) {
    const ring = (rad, colour, z) => b.cladding({ name: 'Hob ring (painted)', poly: Array.from({ length: 16 }, (_, i) => [x + rad * Math.cos((i * Math.PI) / 8), D / 2 - 15 + rad * Math.sin((i * Math.PI) / 8), z]), n: [0, 0, 1], as: [1, 0, 0], t: 0.3, colour, kg: 0 });
    ring(r, '#232323', H); ring(r - 18, '#8d8d8d', H + 0.3);
  }
}

/** Two doors on pins: oven (left, with a window) and cupboard (right). */
function doors(k) {
  const { b, xi, railZ } = k, z0 = BASE + GAP, z1 = railZ - GAP;
  for (const [name, s] of /** @type {[string, number][]} */ ([['Oven door', -1], ['Cupboard door', 1]])) {
    const x0 = s < 0 ? -xi + GAP : T / 2 + GAP, x1 = s < 0 ? -T / 2 - GAP : xi - GAP;
    const xp = s < 0 ? x0 + PIN : x1 - PIN, xk = s < 0 ? x1 - 32 : x0 + 32, zk = z1 - 40;
    b.newUnit();                                  // the door stands clear of the cabinet on its two pins
    b.begin(name, 'one panel, turns on two steel pins; the edge at the pins rounded half round (radius 9)');
    panel(b, name, [x0, 0, z0], [x1, T, z1], { visible: 'front', remark: 'edge on the pin side rounded half round (radius 9); other edges rounded 3 mm' });
    b.hole({ pos: [xp, PIN, z0], dir: [0, 0, 1], d: 6, L: 15, label: 'pivot hole Ø6' });
    b.hole({ pos: [xp, PIN, z1], dir: [0, 0, -1], d: 6, L: 15, label: 'pivot hole Ø6' });
    b.hardware({ id: 'woodKnob', pos: [xk, 0, zk], n: [0, -1, 0], as: [1, 0, 0], size: [40, 40, 2], colour: '#c9a267', label: 'knob', explanation: 'on the door, screwed tight from behind' });
    if (s < 0) {
      // the window: a slot sawn out between two large holes, open (no pane that could come loose)
      const c = (x0 + x1) / 2, half = Math.max(0, (x1 - x0) / 2 - 90), zw = (z0 + z1) / 2 - 20;
      b.hole({ pos: [c - half, 0, zw], dir: [0, 1, 0], d: 100, L: T, to: [c + half, 0, zw], label: 'oven window' });
    }
    b.end();
    for (const [z, dir] of /** @type {[number, number][]} */ ([[BASE, 1], [z1 + GAP, -1]])) {
      // the upper hole runs right through the front rail: the pin drops in from above and comes to rest in the door
      b.hole({ pos: [xp, PIN, dir > 0 ? z : z + RAIL], dir: [0, 0, -1], d: 6, L: dir > 0 ? 12 : RAIL, label: 'pivot hole Ø6' });
      b.hardware({ id: 'pivotPin', pos: [xp, PIN, dir > 0 ? BASE - 12 : z1 + GAP - 28], n: [0, 0, 1], as: [1, 0, 0], size: [6, 6, 1], label: 'pivot pin', explanation: dir > 0 ? 'glued into the bottom shelf, the door turns on it' : 'dropped through the front rail into the top of the door' });
    }
    // stop with a small magnet catch behind the free edge of the door, on the divider
    const xs = s * T / 2, xe = s * (T / 2 + 33), zc = Math.round((z0 + z1) / 2) + 60;
    b.begin('Door stop', 'block on the divider with a magnet catch');
    b.block({ name: 'Stop block', section: '21x33', min: [Math.min(xs, xe), T + 2, zc - 10], max: [Math.max(xs, xe), T + 23, zc + 11] });
    b.screw({ pos: [xe, T + 12.5, zc], dir: [-s, 0, 0], through: 33, receive: T, insertion: 12, type: 'woodScrew', label: 'stop block–divider' });
    b.hardware({ id: 'magnetCatchSmall', pos: [(xs + xe) / 2 + s * 5, T + 2, zc], n: [0, -1, 0], as: [1, 0, 0], size: [20, 14, 2], label: 'magnetic catch', explanation: 'on the front of the stop block; the steel plate on the back of the door' });
    b.end();
  }
}

/** Splashback standing on the worktop with a narrow shelf, both screwed from hidden sides. */
function splash(k) {
  const { b, W, H, D } = k, hs = 250, zs = H + 170;
  b.begin('Splashback', 'panel on the back of the worktop (screwed from below) with a shelf (screwed from behind)');
  panel(b, 'Splashback', [-W / 2, D - T, H], [W / 2, D, H + hs], { visible: 'front', remark: 'round the top corners (radius 30)' });
  for (const x of [-W / 2 + 40, -W / 6, W / 6, W / 2 - 40]) b.screw({ pos: [x, D - T / 2, H - T], dir: [0, 0, 1], through: T, receive: 120, insertion: 32, type: 'woodScrew', label: 'worktop–splashback (from below)' });
  b.block({ name: 'Shelf', section: '21x95', visible: 'upper', min: [-W / 2 + 20, D - T - 95, zs], max: [W / 2 - 20, D - T, zs + 21], remark: 'round the front corners' });
  for (const x of [-W / 2 + 60, -W / 6, W / 6, W / 2 - 60]) b.screw({ pos: [x, D, zs + 10.5], dir: [0, -1, 0], through: T, receive: 90, insertion: 32, type: 'woodScrew', label: 'splashback–shelf (from behind, + glue)' });
  b.glue(1);
  b.end();
}

function report(k) {
  const { b, p, W, H, D, xi, top } = k, high = p.splash ? H + 250 : H;
  b.wallAnchor({ side: 1, explanation: 'screw the kitchen to the wall, so a child cannot pull it over' });
  b.bending({ name: 'Worktop (child of 25 kg sitting on it)', L: xi, t: T, w: D, n: 1, P: 250 });
  b.bending({ name: 'Bottom shelf (child of 25 kg standing in it)', L: xi, t: T, w: D, n: 1, P: 250 });
  b.infoLine('Outside dimension (W × D × H)', `${W} × ${D + TB + 10} × ${high} mm`);
  b.infoLine('Worktop height', `${H} mm`);
  b.infoLine('Gap round the doors', `${GAP} mm (more than 12 mm: a finger is not caught)`);
  b.message('info', 'For children from 3 years (from 2 with an adult). Screw it to the wall: an unfixed kitchen tips when a child hangs on it.');
  b.message('info', 'Keep the 13 mm round the doors and round the edge at the pins: as a rule of thumb, fingers are caught in gaps between 5 and 12 mm. No strings, no loose small parts; check now and then that the knobs sit tight.');
  b.message('info', 'Use a finish that is safe for toys (EN 71-3). The finger gaps and the stability rest on rules of thumb; this drawing is not a certified toy and is meant for private use.');
  b.size('front', [-W / 2, 0, high], [W / 2, 0, high], 'h', 'upper', 0);
  b.size('front', [-W / 2, 0, 0], [-W / 2, 0, H], 'v', 'left', 0);
  if (p.splash) b.size('front', [-W / 2, 0, 0], [-W / 2, 0, high], 'v', 'left', 1);
  b.size('front', [T / 2 + GAP, 0, BASE + GAP], [xi - GAP, 0, BASE + GAP], 'h', 'lower', 0);
  b.size('side', [0, -10, 0], [0, D + TB, 0], 'h', 'lower', 0);
  b.size('side', [0, D + TB, 0], [0, D + TB, top + T], 'v', 'right', 0);
  b.step('Cut the panels and the plywood; round the edges, and round the pin side of both doors half round with a router (radius 9 mm).');
  b.step('Drill the pivot holes Ø6 with a drill stand or a jig: 9 mm from the front and 22 mm from the face of side or divider, right through the front rail. Glue the lower pins into the bottom shelf.');
  b.step('Screw cleats on sides and divider, build bottom, divider and shelves between the sides and screw on the back panel. Glue and screw the front rail between the sides on a block in each corner, and fit its knobs from behind.');
  b.step('Set each door on its lower pin and drop the upper pin through the front rail into the door: the worktop covers the hole later. Then fit the stops and catches.');
  b.step('Screw on the worktop from below, the splashback and the shelf, and paint the hob rings. Screw the kitchen to the wall.');
}
