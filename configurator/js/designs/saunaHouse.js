// Sauna building (bastu): the timber-framed house of the garden house (blocks/timberHouse.js) with a partition under one of the ties.
// Left the insulated sauna room (foil, air gap, sauna panel, benches, glass door), right an unheated changing room with the outside door.
// The heater, its cable or flue are bought and installed by professionals: the design only keeps their safety zone free.
import { axes, distribution } from '../blocks/basis.js';
import { uLayers, nlU } from '../blocks/insulation.js';
import { translated } from '../blocks/moveTo.js';
import { finishParameter, snowParameter, windParameter } from '../blocks/parameters.js';
import { saunaBenches } from '../blocks/saunaBench.js';
import { doorstepMessage } from '../blocks/stairs.js';
import { bargeboards, bracing, eavesBlocks, facadeCladding, foundation, frames, houseLayout, houseRoof, houseStrength, spacing, trusses, wall, walls, STUD_ANCHORS } from '../blocks/timberHouse.js';
import { footingStep } from '../blocks/footings.js';
import { rad } from '../core/geo.js';

const S = 45, BT = 28, PT = 12, PAN = '12x85', IN = BT + PT, DU = 600, DL = 450;     // batten, panel, lining, depth of the benches
const LINING = { groups: ['saunaPanel'], works: true };
/**
 * Heaters: size and free distances as in the manuals of two common models (2026-12): Harvia Vega BC (front 30, sides 50, up 1100) and
 * Harvia M3 (front and back 300, sides 250, up 1200). The manual of the heater that is bought always goes first.
 */
const HEATERS = {
  electric: { w: 480, d: 310, h: 540, z: 200, side: 50, front: 30, back: 0, up: 1100 },
  wood: { w: 390, d: 450, h: 710, z: 0, side: 250, front: 300, back: 300, up: 1200 },
};

export default {
  id: 'saunaHouse', name: 'Sauna building with changing room', sv: 'Bastustuga / bastu', category: 'Outbuildings', outside: true,
  description: 'Timber-framed sauna building on footings: an insulated sauna room with foil, air gap and sauna panel, benches on two levels and a glass door, and a changing room at the entrance. The place and the free zone of the heater are shown; heater, electricity and flue are for professionals.',
  parameters: [
    { id: 'length', label: 'Length (front wall)', group: 'Dimensions', type: 'number', unit: 'mm', min: 4000, max: 5000, step: 100, defaultValue: 4200 },
    { id: 'depth', label: 'Depth', group: 'Dimensions', type: 'number', unit: 'mm', min: 2300, max: 2900, step: 100, defaultValue: 2500 },
    { id: 'wallHeight', label: 'Wall height (floor to top plate)', group: 'Dimensions', type: 'number', unit: 'mm', min: 2150, max: 2350, step: 10, defaultValue: 2150, hint: 'a low ceiling keeps the heat at the benches' },
    { id: 'roofPitch', label: 'Roof pitch', group: 'Dimensions', type: 'number', unit: '°', min: 14, max: 30, step: 1, defaultValue: 16, hint: 'shingles: at least 14°' },
    { id: 'overhang', label: 'Roof overhang (front and back)', group: 'Dimensions', type: 'number', unit: 'mm', min: 150, max: 400, step: 10, defaultValue: 300 },
    { id: 'room', label: 'Partition', group: 'Layout', type: 'choice', defaultValue: 'large', options: [{ value: 'large', label: 'sauna as large as possible' }, { value: 'small', label: 'sauna as small as possible' }] },
    { id: 'heater', label: 'Sauna heater (space for it)', group: 'Layout', type: 'choice', defaultValue: 'electric', options: [{ value: 'electric', label: 'electric' }, { value: 'wood', label: 'wood-burning' }] },
    { id: 'swing', label: 'Door hinge side', group: 'Door and windows', type: 'choice', defaultValue: 'right', options: [{ value: 'left', label: 'left' }, { value: 'right', label: 'right' }] },
    { id: 'windowsSide', label: 'Window in the changing room', group: 'Door and windows', type: 'choice', defaultValue: 'right', options: [{ value: 'right', label: 'in the side wall' }, { value: 'none', label: 'none' }] },
    snowParameter(), windParameter(), finishParameter('woodOil'),
  ],
  groups: () => ['structural', 'pressureTreated', 'deckingBoards', 'panel', 'joinery', 'planed', 'batten', 'saunaPanel', 'saunaRoom'],
  fixMat: () => 'hotDipGalvanised',
  build(p, b) {
    const c = house(p, b), k = room(c);
    foundation(c); walls(c); bracing(c); partition(k); trusses(c); tieToPartition(k); eavesBlocks(c); houseRoof(c); facadeCladding(c); bargeboards(c); frames(c);
    // in and around the hot room: heat and steam, so stainless
    b.fixMat = 'stainless_a2'; ceiling(k); lining(k); saunaDoor(k); benches(k); b.fixMat = 'hotDipGalvanised';
    heater(k); vents(k);
    houseStrength(c); goods(k); info(k);
  },
};

/** The house with fixed door and window sizes; the overhang is limited so the outside door swings open under the eaves. */
function house(p, b) {
  const dH = p.wallHeight - S - 95 >= 2100 ? 2100 : 2000, room = Math.floor((p.wallHeight - dH - 15) / Math.tan(rad(p.roofPitch)) / 10) * 10 - 30;
  const overhang = Math.min(p.overhang, room);
  if (overhang < p.overhang) b.adjusted(`Roof overhang ${overhang} mm: with more the outside door hits the eaves when it opens. Choose a lower pitch or higher walls.`);
  return houseLayout({ ...p, overhang, doorPlace: 'right', doorB: '9', doorType: 'insulated', windowsFront: '0', windowB: '7', windowH: '8', windowType: 'swinging', glass: 'double' }, b);
}

/** Place of the partition: right beside a rafter, under its tie; the sauna room has space for the benches and the zone of the heater. */
function room(c) {
  const { p, X, tP, ts, ws, yw, zV, zTop, xd, dB } = c, H = HEATERS[p.heater], xs = spacing(-X + tP, X - tP, ts), xl = -X + tP + ws, yi = yw - ws;
  const zoneW = H.w + 2 * H.side, need = Math.max(zoneW + 4, 560);
  const fit = xs.map((x) => x + ts).filter((x) => x - IN - (xl + IN) >= DU + DL + need && x + ws + 60 <= xd - dB / 2 - 2 * ts);
  const xq = p.room === 'small' ? fit[0] : fit[fit.length - 1], u0 = -yi + 190;
  // extra studs in the corners of the sauna room, behind the battens, and behind the partition
  c.extraStuds = { front: [xl, xq + 25], rear: [xl, xq + 25], left: [-yi + S, yi - 2 * S], partition: [-yi + S, yi - 2 * S] };
  c.edgeScrews = true;
  c.extraJoists = [xq];                                          // under the partition, beside the joist at the rafter
  return { c, b: c.b, p, H, zoneW, xl, xq, yi, zV, zTop, zP: zTop - IN, xIn: [xl + IN, xq - IN], yIn: yi - IN, ys: spacing(-yi, yi, ts), xs, door: { kind: 'door', u0, u1: u0 + 710, z0: 0, z1: 1910 } };
}

/** Stud wall between sauna and changing room (v = 0 on the sauna side), panel on the side of the changing room. */
function partition(k) {
  const { c, b, xq, yi, zV, zTop, door } = k, A = axes(b, { o: [xq, 0, 0], u: [0, 1, 0], v: [1, 0, 0] });
  k.A = A;
  wall(c, 'partition', A, -yi, yi, [door]);
  for (const s of [-1, 1]) for (const z of [zV + 300, (zV + zTop) / 2, zTop - 300]) b.screw({ pair: true, pos: [xq + 47.5, s * (yi - S), z], dir: [0, s, 0], through: S, receive: 95, insertion: 80, type: 'structuralScrew6', label: 'partition–stud in the front and rear wall' });
}

/** The partition hangs on the tie above it, so it stands firm at the top. */
function tieToPartition(k) {
  const { b, xq, zTop, ys } = k;
  for (let i = 0; i + 1 < ys.length; i++) for (const d of [-60, 60]) b.screw({ pos: [xq + 22.5 + Math.sign(d) * 8, (ys[i] + ys[i + 1] + S) / 2 + d, zTop - S], dir: [0, 0, 1], through: S, receive: 145, insertion: 60, type: 'structuralScrew6', label: 'top rail of the partition–tie beam (from below)' });
}

/** Battens under the ties and sauna panel under them. The ends of the battens rest on the wall battens. */
function ceiling(k) {
  const { b, xl, xq, yi, xs, zTop } = k, ys = battenY(k);
  b.begin('Sauna ceiling', 'battens under the foil, panel fixed through the tongue');
  for (const y of ys) {
    b.block({ name: 'Ceiling batten', section: '28x45', groups: ['batten'], min: [xl, y, zTop - BT], max: [xq, y + S, zTop], remark: 'over the foil; tape the screw holes' });
    for (const x of xs.map((v) => v + S).filter((v) => v > xl && v < xq - S)) for (const d of [-9, 9]) b.screw({ pos: [x + 22.5 + d, y + 22.5 + d, zTop - BT], dir: [0, 0, 1], through: BT, receive: 145, insertion: 45, type: 'structuralScrew5', label: 'ceiling batten–tie beam (from below)' });
  }
  for (const r of distribution(xl + BT, xq - BT, 85, 0, 'full')) {
    b.block({ name: 'Ceiling panel', section: PAN, ...LINING, rip: r.rip, ripCuts: r.rip ? 1 : 0, min: [r.a0, -yi + BT, zTop - IN], max: [r.a1, yi - BT, zTop - BT] });
    for (const y of ys) b.screw({ pos: [r.a1, y + 22.5, zTop - BT - PT / 2], dir: [-0.707, 0, 0.707], through: 9, receive: 39, insertion: 22, type: 'woodScrew', label: 'panel–batten (hidden, through the tongue)' });
  }
  b.end();
}

/** Lower edge of the battens on the side walls: 45 mm from the corner, on the second stud. */
const battenY = ({ yi, ys }) => [-yi + S, ...ys.slice(1, -1), yi - 2 * S];

/** Battens and horizontal panel on the four walls of the sauna room, and panel on the other side of the partition. */
function lining(k) {
  const { b, c, xl, xq, yi, xs, zV, zTop, door, A } = k, z0 = zV + 15, z1 = zTop - BT, ys = battenY(k), xb = [xl, ...xs.filter((x) => x > xl + S && x < xq - 2 * S), xq - S];
  const one = (name, W, us, ends, open) => {
    b.begin('Sauna wall lining', `${name}: battens over the foil, panel fixed through the tongue`);
    const at = us.filter((u) => !open || u + S <= open.u0 - 2 * S - 5 || u >= open.u1 + 2 * S + 5), zd = open ? zV + open.z1 : 0;
    const batten = (/** @type {number} */ u, /** @type {number} */ za, top = zTop - S) => {
      W.block('Wall batten', '28x45', [u, 0, za], [u + S, BT, z1], { groups: ['batten'], remark: 'air gap behind the panel, open at top and bottom' });
      const a = Math.max(za, zV + S) + 60, e = top - (top < zTop - S ? 25 : 60), n = Math.max(2, Math.ceil((e - a) / 500) + 1);
      for (let i = 0; i < n; i++) W.screw([u + 22.5, BT, a + (i * (e - a)) / (n - 1)], [0, -1, 0], { through: BT, receive: 95, insertion: 40, type: 'structuralScrew5', label: 'wall batten–stud' });
    };
    for (const u of at) batten(u, z0);
    if (open) {
      for (const u of [open.u0 - S, open.u1]) batten(u, z0, zd + c.hOv(open.u1 - open.u0));
      W.block('Wall batten', '28x70', [open.u0, 0, zd], [open.u1, BT, zd + 70], { groups: ['batten'], remark: 'over the door' });
      for (const f of [0.1, 0.37, 0.63, 0.9]) for (const dz of [20, 50]) W.screw([open.u0 + f * (open.u1 - open.u0) + dz / 3, BT, zd + dz], [0, -1, 0], { through: BT, receive: 90, insertion: 40, type: 'structuralScrew5', label: 'batten–header over the door' });
    }
    boards(W, { u0: ends[0], u1: ends[1], v: BT, z0, z1: zTop - IN - 1, at: [...at, ...(open ? [open.u0 - S, open.u1] : [])], open, zd, receive: 39 });
    b.end();
  };
  one('front', axes(b, { o: [0, -yi, 0], u: [1, 0, 0], v: [0, 1, 0] }), xb, [xl, xq]);
  one('rear', axes(b, { o: [0, yi, 0], u: [1, 0, 0], v: [0, -1, 0] }), xb, [xl, xq]);
  one('side wall', axes(b, { o: [xl, 0, 0], u: [0, 1, 0], v: [1, 0, 0] }), ys, [-yi + IN, yi - IN]);
  one('partition', axes(b, { o: [xq, 0, 0], u: [0, 1, 0], v: [-1, 0, 0] }), ys, [-yi + IN, yi - IN], door);
  // changing room: panel straight on the studs of the partition
  b.begin('Partition panel', 'on the side of the changing room, straight on the studs');
  const studs = c.members.get('partition').filter((m) => !m.h && m.z1 - m.z0 > 1000);
  boards(A, { u0: -yi, u1: yi, v: 95, z0, z1: zTop - 2, at: studs.map((m) => m.u0), tops: studs.map((m) => m.z1), open: door, zd: zV + door.z1, receive: 95 });
  b.end();
}

/** Horizontal panel from the floor up, one hidden screw per batten or stud. */
function boards(W, { u0, u1, v, z0, z1, at, tops = [], open = null, zd = 0, receive }) {
  for (const r of distribution(z0, z1, 85, 0, 'full')) {
    const through = open && r.a0 < zd, over = through && r.a1 > zd + 20;
    // the board over the door: in practice one board with a notch, here two pieces beside the door and a strip over it
    if (over) {
      W.block('Wall panel', PAN, [open.u0, v, zd], [open.u1, v + PT, r.a1], { ...LINING, rip: r.a1 - zd, ripCuts: 1, visible: 'front', remark: 'over the door; or one long board with a notch' });
      for (const f of [0.07, 0.36, 0.64, 0.93]) W.screw([open.u0 + f * (open.u1 - open.u0), v + PT / 2, r.a1], [0, -0.707, -0.707], { through: 9, receive, insertion: 22, type: 'woodScrew', label: 'panel–batten (hidden, through the tongue)' });
    }
    for (const [a, e] of through ? [[u0, open.u0], [open.u1, u1]] : [[u0, u1]]) {
      W.block('Wall panel', PAN, [a, v, r.a0], [e, v + PT, r.a1], { ...LINING, rip: r.rip, ripCuts: r.rip ? 1 : 0, visible: 'front'});
      // into the studs that reach this high, or into the top rail
      for (const [i, u] of at.entries()) if (((tops[i] ?? Infinity) > r.a1 || r.a1 > Math.max(...tops) + 8) && u + 10 > a && u + S - 10 < e) W.screw([u + 22.5, v + PT / 2, r.a1], [0, -0.707, -0.707], { through: 9, receive, insertion: 22, type: 'woodScrew', label: 'panel–batten (hidden, through the tongue)' });
    }
  }
}

/** Bought glass door in the partition: opens into the changing room; reveal and casings of panel boards. */
function saunaDoor(k) {
  const { b, A, door, zV } = k, { u0, u1 } = door, z1 = zV + door.z1, W = 85, G = { groups: ['saunaPanel'] };
  const box = (/** @type {string} */ name, /** @type {number[]} */ a, /** @type {number[]} */ e, extra) => b.cladding({ name, poly: [[a[0], a[2]], [e[0], a[2]], [e[0], e[2]], [a[0], e[2]]].map(([u, z]) => A.p(u, a[1], z)), n: A.d(0, 1, 0), as: [0, 0, 1], t: e[1] - a[1], ...extra });
  b.begin('Frame of the sauna door', 'bought door in its frame, reveal and casings');
  const J = { colour: '#c79a68', kg: 1 }, f0 = u0 + 10, f1 = u1 - 10, zt = z1 - 10;
  box('Door frame (bought)', [f0, 15, zV + 10], [f0 + 35, 107, zt], J); box('Door frame (bought)', [f1 - 35, 15, zV + 10], [f1, 107, zt], J);
  box('Door frame (bought)', [f0 + 35, 15, zt - 35], [f1 - 35, 107, zt], J);
  box('Glass door (bought)', [f0 + 37, 97, zV + 18], [f1 - 37, 105, zt - 37], { colour: '#8a6f55', seeThrough: 0.45, kg: 22 });
  for (const v of [80, 105]) box('Door handle (bought)', [f1 - 85, v, zV + 850], [f1 - 60, v + 17, zV + 1150], { colour: '#c79a68', kg: 0.2 });
  // reveal on the sauna side
  for (const [a, e, d] of [[u0, u0 + PT, -1], [u1 - PT, u1, 1]]) {
    A.block('Door reveal', PAN, [a, -IN, zV + 15], [e, 0, z1], { ...G, rip: IN, ripCuts: 1 });
    for (const z of [0.1, 0.37, 0.63, 0.9]) A.screw([d < 0 ? e : a, -BT / 2, zV + z * door.z1], [d, 0, 0], { through: PT, receive: S, insertion: 22, type: 'woodScrew', label: 'reveal–batten' });
  }
  A.block('Door reveal', PAN, [u0 + PT, -IN, z1 - PT], [u1 - PT, 0, z1], { ...G, rip: IN, ripCuts: 1 });
  for (const f of [0.12, 0.5, 0.88]) A.screw([u0 + f * (u1 - u0), -BT / 2, z1 - PT], [0, 0, 1], { through: PT, receive: S, insertion: 22, type: 'woodScrew', label: 'reveal–batten' });
  // casings on both sides
  for (const [va, dir, deep] of /** @type {[number, number, number][]} */ ([[-IN - PT, 1, 2 * PT], [95 + PT, -1, 2 * PT]])) {
    const head = dir > 0 ? va : va + PT, i0 = u0 + (dir > 0 ? 0 : 15), i1 = u1 - (dir > 0 ? 0 : 15), zi = z1 - (dir > 0 ? 0 : 15), fix = (/** @type {number} */ u, /** @type {number} */ z, du, dz) => { for (const e of [-1, 1]) A.screw([u + e * du, head, z + e * dz], [0, dir, 0], { through: deep, receive: S, insertion: 25, type: 'woodScrew', label: 'casing–frame of the wall' }); };
    for (const [a, u] of [[i0 - W, u0 - 22], [i1, u1 + 22]]) {
      A.block('Door casing', PAN, [a, va, zV + 15], [a + W, va + PT, zi + W], { ...G, remark: 'round the edges' });
      for (const f of [0.06, 0.35, 0.65, 0.94]) fix(u, zV + 15 + f * (door.z1 - 15), 0, 18);
    }
    A.block('Door casing', PAN, [i0, va, zi], [i1, va + PT, zi + W], { ...G, remark: 'round the edges' });
    for (const f of [0.12, 0.5, 0.88]) fix(i0 + f * (i1 - i0), z1 + 22, 18, 0);
  }
  b.end();
  b.article('saunaDoor', 1, 'opening 710 × 1910 mm; opens into the changing room, so you can always push it open');
}

function benches(k) {
  const { b, xl, yIn, zV } = k, B = { length: 2 * yIn - 20, heightUpper: 1000, depthUpper: DU, lowerBench: true, heightLower: 480, depthLower: DL, back: true };
  const n = saunaBenches(translated(b, { o: [xl + IN, 0, zV], rot: 90 }), B, 'Bench frame');
  b.bending({ name: 'Seat slat (person 100 kg on 2 slats)', L: (B.length - 85) / (n - 1), t: 28, w: 90, n: 2, P: 1000, consequence: 'high' });
}

/** The heater as a box with its free zone (see-through red): nothing of wood comes inside it. */
function heater(k) {
  const { b, p, H, xIn, yIn, zV } = k, x1 = xIn[1] - H.side - 2, y1 = yIn - H.back;
  const box = (name, x0, xe, y0, ye, z0, z1, extra) => b.cladding({ name, poly: [[x0, y0, z0], [xe, y0, z0], [xe, ye, z0], [x0, ye, z0]], n: [0, 0, 1], as: [1, 0, 0], t: z1 - z0, kg: 0, ...extra });
  box(p.heater === 'wood' ? 'Wood-burning sauna stove (not included)' : 'Electric sauna heater (not included)', x1 - H.w, x1, y1 - H.d, y1, zV + H.z, zV + H.z + H.h, { colour: '#4a4c50' });
  box('Free zone of the heater', x1 - H.w - H.side, xIn[1] - 2, y1 - H.d - H.front, yIn - 1, zV + H.z, Math.min(zV + H.z + H.h + H.up, k.zP - 2), { colour: '#d23c2a', seeThrough: 0.16 });
  k.hx = x1 - H.w / 2;
}

/** Air in beside the heater, air out under the upper bench: valve inside, grille outside. */
function vents(k) {
  const { b, c, xl, xs, yIn, zV, hx } = k, mid = (/** @type {number} */ x) => { const bay = [xl, ...xs.filter((v) => v > xl)].map((v, i, a) => (v + S + (a[i + 1] ?? v + 600)) / 2); return bay.reduce((m, v) => (Math.abs(v - x) < Math.abs(m - x) ? v : m)); };
  for (const [name, x, s, z, why] of /** @type {[string, number, number, number, string][]} */ ([['air in', mid(hx), 1, zV + 120, 'low behind the heater'], ['air out', mid(xl + IN + DU / 2), -1, zV + 420, 'under the upper bench, on the other side of the room']])) {
    b.hardware({ id: 'saunaVent', pos: [x, s * yIn, z], n: [0, -s, 0], as: [1, 0, 0], size: [140, 140, 12], colour: '#d9b98a', label: `valve Ø100, ${name}`, explanation: `${why}; pipe Ø100 through the wall, foil taped to the pipe` });
    b.hardware({ id: 'wallGrille', pos: [x, s * c.Y, z], n: [0, s, 0], as: [1, 0, 0], size: [130, 130, 10], colour: '#3a3d40', label: `outside grille, ${name}`, explanation: 'with insect mesh, sloping slats downwards' });
  }
}

/** Insulation, foil and wind barrier. */
function goods(k) {
  const { b, c, xl, xq, yi, zV, zTop } = k, h = (zTop - zV) / 1000, L = (xq - xl) / 1000, D = (2 * yi) / 1000, walls4 = 2 * (L + D) * h - 1.4, top = L * D, r1 = (/** @type {number} */ v) => Math.ceil(v * 10) / 10;
  b.article('mineralWool70', r1(walls4), 'between the studs of the sauna room, tight, against the wind barrier');
  b.article('mineralWool145', r1(top), 'between the ties above the ceiling');
  b.article('windBarrier', r1((2 * L + D) * h * 1.15), 'in the outside walls of the sauna room, 25 mm behind the cladding');
  b.article('stopLath', Math.ceil((2 * L + D) / 0.55 * 2 * h), 'on both sides of the studs, against the cladding: keeps 25 mm of air behind the wind barrier');
  b.article('saunaFoil', Math.ceil(((walls4 + top) * 1.15) / 30), 'walls and ceiling in one closed layer, shiny side to the room, seams overlap 100 mm');
  b.article('foilTape', Math.ceil((walls4 + top) / 25), 'all seams, screw holes, pipes and the frame of the door');
  k.U = uLayers([[70, 0.037], [12, 0.13], { R: 0.16 }]);
}

function info(k) {
  const { b, p, c, H, xIn, yIn, xq, zV, zP, U } = k, { L, D, X, Y, zRidge, zTop } = c, l = xIn[1] - xIn[0], w = 2 * yIn, h = zP - zV, m3 = (l * w * h) / 1e9, wood = p.heater === 'wood';
  b.infoLine('Outside dimension', `${L} × ${D} mm (${((L * D) / 1e6).toFixed(1)} m²), ridge at ${Math.round(zRidge)} mm`);
  b.infoLine('Sauna room', `${Math.round(l)} × ${Math.round(w)} mm, ${Math.round(h)} mm high: ${m3.toFixed(1)} m³`);
  b.infoLine('Changing room', `${Math.round(X - 117 - xq - 107)} × ${Math.round(2 * k.yi)} mm, not insulated`);
  b.infoLine('Heater', `for at least ${(m3 + 1.4).toFixed(1)} m³ (room + 1.2 m³ per m² of glass)`);
  b.infoLine('Free zone of the heater', `front ${H.front}, sides ${H.side}, back ${H.back}, above ${H.up} mm; ceiling at least 1900 mm (Harvia ${wood ? 'M3' : 'Vega BC'} as example)`);
  b.infoLine('Sauna wall from inside', `panel 12, air gap 28, aluminium foil, mineral wool 70, wind barrier, air 25, cladding 22 mm: U ± ${nlU(U)} W/m²K`);
  b.infoLine('Benches', `upper ${DU} deep at 1000 mm, lower ${DL} deep at 480 mm, aspen slats screwed from below`);
  b.message('warning', 'Heater: the manual of the heater you buy decides the distances to wood, the guard rail and the size of the room. The red zone is an example; keep benches, panel and door outside the zone of your own heater.');
  if (wood) b.message('warning', 'Wood stove and flue (rökkanal): not designed here. A new fireplace needs a notification (anmälan) to the building committee and a start clearance (startbesked) before you begin. Let the chimney sweep (sotare) advise on stove, flue, distance to rafters and roof, and the plate under and in front of the stove; have it inspected before the first fire.');
  else b.message('warning', 'Electric heater: a fixed connection, only by a registered electrician, with the switch and the cable the manual asks for. The sensor goes where the manual says.');
  doorstepMessage(b, zV);
  b.message('info', 'Safety: both doors open outwards. The sauna door has no lock; fit a thumb turn on the inside of the outside door and never lock it while the sauna is in use, so you can always push your way out. Never dry laundry above the heater, keep a smoke alarm in the changing room and a fire extinguisher at the door.');
  b.message('info', 'Ventilation: air in low at the heater, air out under the upper bench. Leave both open for an hour after the sauna, with the door ajar, so panel and benches dry.');
  b.message('info', 'Floor: water runs through the 4 mm gaps between the boards to gravel under the building; use buckets, no shower. The sauna needs no floor drain this way; with a shower you do need one and a permit for the waste water.');
  b.message('info', 'The changing room is dry and windproof but unheated. To use it in winter, insulate and line it in the same way.');
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [-X, 0, 0], [-X, 0, zRidge], 'v', 'left', 0);
  b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
  b.size('side', [0, -Y, 0], [0, -Y, zTop], 'v', 'left', 0);
  b.size('upper', [xIn[0], 0, 0], [xIn[1], 0, 0], 'h', 'lower', 1);
  steps(b, p, c, wood);
}

function steps(b, p, c, wood) {
  b.step('Remove the topsoil and lay 150 mm of gravel. Footings: dig the holes to frost-free depth, ' + footingStep(c) + ' Lay the edge beams level on them and fix them with angle brackets and concrete screws.');
  b.step('Joists between the edge beams, check the diagonals, then the floor boards with 4 mm gaps.');
  b.step('Make the outside walls flat on the floor, with the extra studs in the corners of the sauna room. Raise, plumb and screw them together. Nail the bracing straps crosswise on the inside of the closed walls' + (p.windowsSide === 'none' ? '.' : ' and screw the bracing sheets beside the window.'));
  b.step('Raise the partition, then the trusses; the partition hangs on the tie beside its rafter. Put a storm anchor at both ends of every truss.' + (c.studAnchors ? ' ' + STUD_ANCHORS : ''));
  b.step('Close the eaves: a block between every two trusses on the top rail, insect mesh over the gap above it. The roof needs that gap for ventilation, so keep the insulation clear of it.');
  b.step('Roof boarding, underlay, drip edge and shingles, then the fascias.');
  b.step('Nail the 25 × 25 battens and staple the wind barrier in the bays of the sauna room, then the horizontal cladding and corner boards outside. Last the bargeboards on the gables, over the top boards and pushed up behind the drip edge. Set the outside door and the window.');
  b.step(wood ? 'Have the sweep and the installer look at the place of stove and flue before you insulate.' : 'Let the electrician lay the cable in its pipe before you insulate.');
  b.step('Press the mineral wool between studs and ties. Cover walls and ceiling with foil, shiny side to the room, 100 mm overlap; tape every seam, pipe and screw.');
  b.step('Battens over the foil: walls first, then the ceiling battens on top of them. Panel on the ceiling, then on the walls from the bottom up, 15 mm clear of the floor. Fix it hidden through the tongue.');
  b.step('Set the glass door in the partition, opening into the changing room. Fit reveals and casings, valves and grilles.');
  b.step('Make the bench frames outside the room, set them against the wall and screw them through the panel into the studs. Make the backrest flat, set it on the frames and fix it with its brackets, then the seat slats from below.');
  b.step('Paint or oil the outside. Leave the panel untreated or use sauna oil. Heat the empty sauna once with the valves open before you use it.');
}
