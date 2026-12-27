// Outhouse (utedass): raised floor on skids, framed walls with upright boards, lean-to roof that falls to the rear, a seat box with
// a container or urine-separating insert, emptied from outside through a hatch, and a vent pipe above the roof.
import { axes, distribution, layer } from '../blocks/basis.js';
import { fits } from '../blocks/beam.js';
import { framedDoor } from '../blocks/door.js';
import { leanRoof } from '../blocks/leanRoof.js';
import { finishParameter, number, snowParameter, WIND_QP } from '../blocks/parameters.js';
import { reportPermit } from '../blocks/permit.js';
import { raisedFloor } from '../blocks/raisedFloor.js';
import { casingBoards, smallFrame, studs, uprightBoards } from '../blocks/smallWall.js';
import { rad } from '../core/geo.js';
import { GAMMA, rafterLoad } from '../core/loads.js';

const TB = 20, S = 45, OV = 280, OVR = 120, JOIST = 95, BENCH = 560, BOX = 21, KV = { groups: ['structural'] }, PLANED = { groups: ['planed'] };
/** Opening in the seat: Separett Privy 501 asks for 243 × 322 mm (separett.com and berger-camping.com, read 2026-12-26). */
const HOLE = { w: 250, d: 330 };

export default {
  id: 'outhouse', name: 'Outhouse (privy)', sv: 'Utedass', category: 'Garden & patio', outside: true,
  description: 'Outhouse with a wooden floor, a wide seat box and a boarded door. The container is emptied from outside through a hatch at the rear; a vent pipe above the roof takes the smell away. For a container or a urine-separating insert.',
  parameters: [
    number('width', 'Width (outside of the walls)', 1100, 1800, 1300, { step: 50 }),
    number('depth', 'Depth (outside of the walls)', 1350, 2000, 1500, { step: 50 }),
    number('frontHeight', 'Height inside at the front', 2080, 2400, 2150),
    { id: 'pitch', label: 'Roof pitch', group: 'Dimensions', type: 'number', unit: '°', min: 6, max: 16, step: 1, defaultValue: 10, hint: 'roofing felt: at least 5°' },
    number('seatHeight', 'Seat height', 400, 500, 440, { hint: '420–450 mm suits most people; 480–500 mm is easier to rise from' }),
    { id: 'toilet', label: 'Toilet', group: 'Layout', type: 'choice', defaultValue: 'separating', options: [{ value: 'separating', label: 'urine-separating insert (hardly any smell)' }, { value: 'container', label: 'seat with a closed container under it' }] },
    snowParameter(), finishParameter('linseedPaint'),
  ],
  groups: () => ['structural', 'panel', 'planed', 'pressureTreated'],
  fixMat: () => 'hotDipGalvanised',
  build(p, b) {
    const X = p.width / 2 - TB, Y = p.depth / 2 - TB, a = rad(p.pitch), ta = Math.tan(a), ca = Math.cos(a);
    const zF = raisedFloor(b, { X, Y, joist: JOIST }), ZF = zF + p.frontHeight;
    const zR = (y) => ZF - (y + Y) * ta;                                      // underside of the rafters, on the front rail
    const xs = studs(-X, X, 600), sp = (xs[1] - xs[0]) / 1000, q = rafterLoad({ sk: +p.snow, pitch: p.pitch, g: 0.35, spacing: sp });
    const hS = [95, 120, 145].find((h) => fits(h, S, 2 * Y, (q * ca * ca) / GAMMA.q)) ?? 145;
    const k = { b, p, X, Y, ta, ca, zF, ZF, ZR: zR(Y - S), zR, xs, sp, q, hS, zb: 82, dw: 650, dh: Math.min(1950, p.frontHeight - S - 70 - 25) };
    walls(k); roof(k); gables(k); doors(k); seat(k); vent(k); report(k);
  },
};

/** Clear openings in the frame: door in the front, hatch for the container in the rear wall. */
const doorHole = (k) => ({ u0: -k.dw / 2, u1: k.dw / 2, z0: k.zF, z1: k.zF + k.dh, door: true });
const hatchHole = (k) => ({ u0: -240, u1: 240, z0: k.zF, z1: k.zF + k.p.seatHeight - BOX - S, door: true });
/** The boards leave 20 mm of the studs free: the leaf closes against them. */
const inBoards = (o) => ({ ...o, u0: o.u0 - 20, u1: o.u1 + 20, z1: o.z1 + 20 });

function walls(k) {
  const { b, X, Y, ta, ca, zF, ZF, ZR, zR, zb } = k, D = doorHole(k), H = hatchHole(k), drop = S * ta;
  k.AF = axes(b, { o: [0, -Y, 0], u: [1, 0, 0], v: [0, 1, 0] });
  k.AB = axes(b, { o: [0, Y, 0], u: [-1, 0, 0], v: [0, -1, 0] });
  for (const [name, A, o, z1, bevel, top] of /** @type {[string, any, any, number, number, number][]} */ ([['Front wall', k.AF, D, ZF, -drop, zR(-Y) - 2], ['Rear wall', k.AB, H, ZR, drop, zR(Y + TB) - 2]])) {
    b.begin(name, 'frame 45 × 45, boards screwed from the inside');
    smallFrame(A, { u0: -X, u1: X, z0: zF, z1, at: studs(-X, X, 600), openings: [o], headerH: 70, floor: 115, bevel });
    uprightBoards(A, { size: '20x120', u0: -X - TB, u1: X + TB, z0: zb, top: () => top, openings: [inBoards(o)], boardsMeet: true });
    casingBoards(A, inBoards(o), true, o.z1 - o.z0 < 600 ? { heights: [0.32, 0.72] } : {});
    b.end();
  }
  // side walls: studs under a sloping top rail, between front and rear wall
  const yi = Y - S, hv = S / ca, zu = (y) => zR(y) - hv;
  for (const s of [1, -1]) {
    b.begin('Side wall', 'studs between the bottom rail and a sloping top rail');
    const A = axes(b, { o: [s * X, 0, 0], u: [0, 1, 0], v: [-s, 0, 0] });
    A.block('Bottom rail', '45x45', [-yi, 0, zF], [yi, S, zF + S], KV);
    for (const f of [0.06, 0.5, 0.94]) A.screw([-yi + f * 2 * yi, S / 2, zF + S], [0, 0, -1], { through: S, receive: 115, insertion: 70, type: 'structuralScrew5', label: 'bottom rail–floor' });
    A.part('Sloping top rail', '45x45', [[-yi, 0, zu(-yi)], [yi, 0, zu(yi)], [yi, 0, zR(yi)], [-yi, 0, zR(-yi)]], [0, 1, 0], [0, 0, 0].map((_, i) => [1, 0, -ta][i]), { ...KV, angleA: k.p.pitch, angleB: k.p.pitch, remark: 'both ends plumb' });
    const at = [-yi, -S / 2, yi - S];
    for (const u of at) {
      A.part('Stud', '45x45', [[u, 0, zF + S], [u + S, 0, zF + S], [u + S, 0, zu(u + S)], [u, 0, zu(u)]], [0, 1, 0], [0, 0, 1], { ...KV, angleB: k.p.pitch, remark: 'top sawn along the roof' });
      for (const d of [-10, 10]) {
        A.screw([u + S / 2 + d, S / 2, zF], [0, 0, 1], { through: S, receive: 200, insertion: 50, type: 'structuralScrew5', label: 'bottom rail–stud (from below)' });
        A.screw([u + S / 2 + d, S / 2, zR(u + S / 2 + d)], [0, 0, -1], { through: hv, receive: 200, insertion: 50, type: 'structuralScrew5', label: 'sloping top rail–stud (from above)' });
      }
    }
    // noggings in thirds: upright boards held every ≤ 750
    const nZ = Math.ceil((ZR - zF) / 750);
    for (let i = 1; i < nZ; i++) for (const [j, [u0, u1]] of [[at[0] + S, at[1]], [at[1] + S, at[2]]].entries()) {
      const z = zF + (i * (ZR - zF)) / nZ - S / 2 + (j ? S : 0);
      A.block('Nogging', '45x45', [u0, 0, z], [u1, S, z + S], KV);
      for (const [u, d] of [[u0 - S, 1], [u1 + S, -1]]) A.screw([u, S / 2, z + S / 2], [d, 0, 0], { through: S, receive: u1 - u0, insertion: 50, type: 'structuralScrew5', label: 'stud–nogging' });
    }
    for (const e of [1, -1]) for (let i = 0; i < 4; i++) b.screw({ pos: [s * (X - S / 2), e * (yi - S), zF + 130 + (i * (ZR - zF - 330)) / 3], dir: [0, e, 0], through: S, receive: S, insertion: 40, type: 'structuralScrew5', label: 'corner: side wall–front/rear wall' });
    b.end();
  }
}

function roof(k) {
  const { b, p, X, Y, ca, zR, xs, hS, ZF, ZR } = k, W = Y + TB, hv = hS / ca;
  k.R = leanRoof(b, { xs, X: X + TB, tc: TB, hS, y0: -W - OV, y1: W + OVR, Y: W, zR, pitch: p.pitch, cover: 'capSheet', fascia: '22x120' });
  for (const x of xs) for (const s of [-1, 1]) for (const e of [-9, 9]) { const y = s * (Y - S / 2) + e; b.screw({ pos: [x + S / 2 + e, y, zR(y) + hv], dir: [0, 0, -1], through: hv, receive: S, insertion: 38, type: 'structuralScrew6', label: 'rafter–top rail (from above)' }); }
  // end rafters also on the sloping rails of the side walls
  for (const x of [xs[0], xs.at(-1)]) for (const f of [-0.5, 0.5]) { const y = f * Y; b.screw({ pos: [x + S / 2, y, zR(y) + hv], dir: [0, 0, -1], through: hv, receive: S / ca, insertion: 38, type: 'structuralScrew6', label: 'end rafter–sloping top rail (from above)' }); }
  for (let i = 0; i + 1 < xs.length; i++) for (const [s, z] of [[-1, ZF], [1, ZR]]) {
    const a = xs[i] + S, c = xs[i + 1], y = s * (Y - S / 2);
    const ya = y - S / 2, zt = z + 70 - S * k.ta, up = [0, 0, -S * k.ta], o = [0, 0, 0];   // underside planed like the top of the rail
    b.part({ name: 'Eaves blocking', section: '45x70', ...KV, poly: [[a, ya, zR(ya)], [c, ya, zR(ya)], [c, ya, zt], [a, ya, zt]], translate: [up, up, o, o], n: [0, 1, 0], as: [1, 0, 0], w: 70, remark: 'between the rafters on the top rail; staple insect mesh over the slit above it' });
    for (const f of [0.2, 0.8]) b.screw({ pos: [a + f * (c - a), y, zt], dir: [0, 0, -1], through: zt - zR(y), receive: S, insertion: 32, type: 'structuralScrew5', label: 'blocking–top rail' });
    // the slit above the block, on its outer face
    const yo = s * Y, zo = zt - (s > 0 ? S * k.ta : 0), zr = zR(yo) + hv - 1;
    b.cladding({ name: 'Insect mesh', poly: [[a, yo, zo - 15], [c, yo, zo - 15], [c, yo, zr], [a, yo, zr]], n: [0, s, 0], as: [1, 0, 0], t: 1, colour: '#8b8f92', kg: 0 });
  }
  b.article('insectMesh', Math.ceil(4 * X * 0.15 / 1e2) / 10, 'over the slits under the roof at the front and rear');
}

function gables(k) {
  const { b, X, Y, R } = k;
  for (const s of [1, -1]) {
    b.begin('Side cladding', 'boards cut along the roof, screwed from the inside');
    uprightBoards(axes(b, { o: [s * X, 0, 0], u: [0, 1, 0], v: [-s, 0, 0] }), { size: '20x120', u0: -Y, u1: Y, z0: k.zb, top: (y) => R.zB(y) - 2, under: k.hS / k.ca, boardsMeet: true });
    b.end();
  }
}

/** Front door and rear hatch: boards with a frame, closing against the studs. */
function doors(k) {
  const { b, zF } = k;
  const leaf = (A, o, note, name, text) => {
    const u0 = o.u0 + 4, u1 = o.u1 - 5, z0 = o.z0 + 10, z1 = o.z1 - 6;
    b.begin(name, note);
    const { yF } = framedDoor(A, { u0, u1, z0, z1, v: 0, size: '20x95', boards: distribution(u0, u1, 95, 2, 'equal').map((q) => [q.a0, q.a1]), hingeExplanation: text });
    return { u0, u1, z0, z1, yF };
  };
  const D = leaf(k.AF, inBoards(doorHole(k)), 'opens outwards; bolt inside, hook outside', 'Door', 'door on the casing'), A = k.AF;
  b.hardware({ id: 'pullHandle', pos: A.p(D.u1 - 47, D.yF, zF + 1000), n: A.d(0, -1, 0), as: A.d(0, 0, 1), size: [150, 30, 30], label: 'door handle' });
  b.hardware({ id: 'pullHandle', pos: A.p(D.u1 - 110, 0, zF + 900), n: A.d(0, 1, 0), as: A.d(0, 0, 1), size: [150, 30, 30], label: 'door handle (inside)' });
  b.hardware({ id: 'towerBolt', pos: A.p(D.u1 - 85, 0, zF + 1100), n: A.d(0, 1, 0), as: A.d(1, 0, 0), size: [100, 30, 12], label: 'sliding bolt (inside)', explanation: 'slides behind a staple on the door stud' });
  b.hardware({ id: 'hasp', pos: A.p(D.u1 + 2, D.yF, zF + 1180), n: A.d(0, -1, 0), as: A.d(1, 0, 0), size: [110, 35, 4], label: 'hasp', explanation: 'keeps the door shut in the wind when nobody is inside; no padlock' });
  b.end();
  const o = inBoards(hatchHole(k)), H = leaf(k.AB, o, 'for changing the container from outside', 'Rear hatch', 'hatch on the casing'), B = k.AB;
  b.hardware({ id: 'hasp', pos: B.p(H.u1 + 2, H.yF, (H.z0 + H.z1) / 2), n: B.d(0, -1, 0), as: B.d(1, 0, 0), size: [110, 35, 4], label: 'hasp', explanation: 'with a hook, so animals stay out' });
  b.hardware({ id: 'pullHandle', pos: B.p(H.u1 - 47, H.yF, (H.z0 + H.z1) / 2 + 0), n: B.d(0, -1, 0), as: B.d(0, 0, 1), size: [120, 25, 30], label: 'hatch handle' });
  b.end();
}

/** Seat box over the full width: bearers on a front frame and a rear rail, planed boards round the opening, front of boards. */
function seat(k) {
  const { b, p, X, Y, zF } = k, zS = zF + p.seatHeight, zb = zS - BOX, xi = X - S, yr = Y - S, y0 = yr - BENCH, A = axes(b, {}), yf = y0 + BOX;
  b.begin('Seat box', 'bearers, boards screwed from below; the front from the inside');
  b.block({ name: 'Seat front rail', section: '45x70', ...KV, min: [-xi, yf, zb - 70], max: [xi, yf + S, zb] });
  b.block({ name: 'Seat rear rail', section: '45x45', ...KV, min: [-xi, yr - S, zb - S], max: [xi, yr, zb], remark: 'against the studs of the rear wall' });
  const xw = xi - S, xh = HOLE.w / 2 + S + 12, H = hatchHole(k);
  for (const s of [-1, 1]) {
    // into the hatch studs and the corner studs of the rear wall
    for (const x of [s * (H.u1 + S / 2)]) for (const d of [-10, 10]) b.screw({ pos: [x + d, yr - S, zb - S / 2 + d], dir: [0, 1, 0], through: S, receive: S, insertion: 38, type: 'structuralScrew5', label: 'seat rear rail–stud' });
    for (const d of [-10, 10]) b.screw({ pos: [s * (xi - 35), yr - S, zb - S / 2 + d], dir: [0.88 * s, 0.475, 0], through: 40, receive: S, insertion: 28, type: 'structuralScrew5', label: 'seat rear rail–side stud (at an angle)' });
  }
  for (const x of [-xi, -xh, xh - S, xw]) {
    b.block({ name: 'Seat bearer', section: '45x45', ...KV, min: [x, yf + S, zb - S], max: [x + S, yr - S, zb] });
    for (const e of [-9, 9]) b.screw({ pos: [x + S / 2 + e, yf, zb - S / 2 + e / 2], dir: [0, 1, 0], through: S, receive: BENCH, insertion: 55, type: 'structuralScrew5', label: 'seat rail–bearer' });
    for (const e of [-9, 9]) b.screw({ pos: [x + S / 2 + e, yr - S - 30, zb - S], dir: [0, 0.8, 0.6], through: 32, receive: S, insertion: 28, type: 'woodScrew', label: 'bearer–seat rear rail (from below, at an angle)' });
    b.block({ name: 'Seat leg', section: '45x45', ...KV, min: [x, yf, zF], max: [x + S, yf + S, zb - 70] });
    for (const e of [-10, 10]) b.screw({ pos: [x + S / 2 + e, yf + S / 2, zb], dir: [0, 0, -1], through: 70, receive: 200, insertion: 50, type: 'structuralScrew5', label: 'seat front rail–leg (from above, under the seat)' });
  }
  // top: whole boards in front and behind, short ones beside the opening
  const yh = y0 - 12 + 118, yh1 = yh + HOLE.d, top = (s, r) => layer(A, { name: 'Seat board', size: '21x118', s, r, surface: zb, gap: 0, label: 'bearer–seat board', extra: PLANED, visible: 'upper' });
  top([-xi, xi], [y0 - 12, yh]); top([-xi, xi], [yh1, yr]);
  top([-xi, -HOLE.w / 2], [yh, yh1]); top([HOLE.w / 2, xi], [yh, yh1]);
  // front boards, screwed from behind through the legs
  for (const q of distribution(zF, zb, 118, 0, 'full')) {
    const w = q.a1 - q.a0;
    b.block({ name: 'Seat front board', section: '21x118', ...PLANED, rip: q.rip, ripCuts: q.rip ? 1 : 0, visible: 'front', min: [-xi, y0, q.a0], max: [xi, yf, q.a1] });
    for (const x of [-xi, -xh, xh - S, xw]) for (const f of w >= 70 ? [0.25, 0.75] : [0.5]) b.screw({ pos: [x + S / 2, yf + S, q.a0 + f * w], dir: [0, -1, 0], through: S, receive: BOX, insertion: 15, type: 'woodScrew', label: 'seat front board (from behind)' });
  }
  b.end();
  const yc = (yh + yh1) / 2, oval = (/** @type {number} */ a, /** @type {number} */ c) => Array.from({ length: 20 }, (_, i) => [a * Math.cos((i * Math.PI) / 10), yc + c * Math.sin((i * Math.PI) / 10), zS]);
  b.cladding({ name: 'Toilet seat with lid', poly: oval(190, 225), n: [0, 0, 1], as: [1, 0, 0], t: 45, colour: '#e9e9e4', kg: 2 });
  const rc = 170, ring = Array.from({ length: 20 }, (_, i) => [rc * Math.cos((i * Math.PI) / 10), yc + 20 + rc * Math.sin((i * Math.PI) / 10), zF]);
  b.cladding({ name: 'Container', poly: ring, n: [0, 0, 1], as: [1, 0, 0], t: Math.min(330, zb - S - zF - 20), colour: '#3d4a3f', kg: 2 });
  if (p.toilet === 'separating') b.article('separatingInsert', 1, 'in the opening of the seat; the urine hose falls all the way to a can or an approved soakaway');
  else b.article('toiletSeatOuthouse', 1, 'on the seat boards');
  b.article('latrineContainer', 2, 'one in use, one resting with the lid on');
  k.yc = yc; k.free = zb - S - zF; k.bay = Math.max(xh - S, xi - xh);
}

/** Vent pipe Ø110 on the side wall: from under the seat, straight up to 500 mm above the roof. */
function vent(k) {
  const { b, X, Y, R, zF, p } = k, x0 = X + TB, xp = x0 + 100, y = Y - 190, z0 = zF + p.seatHeight - 150, z1 = R.zMax + 350, r = 55;
  const pipe = (o, u, v, n, t, name) => b.cladding({ name, poly: Array.from({ length: 16 }, (_, i) => o.map((c, j) => c + r * Math.cos((i * Math.PI) / 8) * u[j] + r * Math.sin((i * Math.PI) / 8) * v[j])), n, as: u, t, colour: '#26272a', kg: 0.5 });
  pipe([x0, y, z0], [0, 1, 0], [0, 0, 1], [1, 0, 0], 45, 'Vent pipe Ø110 (bend)');
  pipe([xp, y, z0 - 55], [1, 0, 0], [0, 1, 0], [0, 0, 1], z1 - z0 + 55, 'Vent pipe Ø110');
  b.hole({ pos: [x0, y, z0], dir: [-1, 0, 0], d: 114, L: TB, label: 'hole Ø114 for the vent pipe, sealed with a collar' });
  b.article('ventPipe110', 1, `black pipe on the sunny side, ${Math.round((z1 - z0) / 10) * 10} mm long, two wall brackets, rain cap with fly mesh`);
}

function report(k) {
  const { b, p, X, Y, ca, zF, ZR, hS, q, R } = k, span = (2 * Y - 2 * S) / ca, pW = 2 * (X + TB), D = 2 * (Y + TB);
  b.bending({ name: 'Rafter (roof + snow)', L: span, t: hS, w: S, P: ((0.625 * q * ca * ca) / GAMMA.q) * span, grade: 'C24', duration: 'medium', serviceClass: 2, consequence: 'high' });
  b.bending({ name: 'Seat board (person of 120 kg)', L: k.bay, t: BOX, w: 118, n: 2, P: 1200 });
  b.bending({ name: 'Floor joist (adult of 100 kg)', L: 2 * Y - 2 * S, t: JOIST, w: S, P: 1000 });
  const F = Math.round(WIND_QP.garden * 1000 * 1.1 * ((D * R.zMax) / 1e6) * 0.8);
  // footings heavy enough to hold the narrow building: the two on the lifting side work at twice the lever arm
  const own = b.parts.reduce((t, d) => t + (d.length * d.t * d.w) / 1e9, 0) * 450 + R.m2 * 5, kg = Math.max(60, Math.ceil(((1.6 * F * R.zMax * 0.52) / X / 9.81 - own) / 4 / 10) * 10);
  b.infoLine('Footings', `4 pieces, at least ${kg} kg of concrete each (${Math.ceil(kg / 25)} bags of 25 kg), against wind on the side`);
  b.tilt({ name: 'wind on the side (garden)', P: F, armLoad: R.zMax * 0.52, armWeight: X, extraKg: Math.round(R.m2 * 5) + 2 * 2 * kg, advice: 'Heavier footings or a wider outhouse.' });
  for (const s of [1, -1]) for (const e of [1, -1]) b.hardware({ id: 'postIron', pos: [s * (X - S), e * (Y - 90), 80], n: [-s, 0, 0], as: [0, 0, 1], size: [160, 40, 8], colour: '#555', label: 'ground anchor', explanation: 'on the inside of the outer skids and the joist above, 4 anchor screws each; 340 mm in the concrete' });
  b.article('anchorBolt', 1, 'the ground anchors on skid and joist');
  b.article('concreteFooting', 4, 'one under each corner, with the ground anchor cast in');
  b.infoLine('Outside dimension (W × D × H)', `${Math.round(pW)} × ${Math.round(D)} × ${Math.round(R.zMax)} mm, roof ${Math.round(R.width)} × ${Math.round(R.depth)} mm`);
  b.infoLine('Inside (W × D)', `${2 * (X - S)} × ${2 * (Y - S)} mm, ${Math.round(2 * (Y - S) - BENCH)} mm in front of the seat box`);
  b.infoLine('Height inside', `${p.frontHeight} mm at the front, ${Math.round(ZR - zF)} mm at the rear`);
  b.infoLine('Doorway (W × H)', `${k.dw} × ${Math.round(k.dh)} mm`);
  b.infoLine('Room for the container', `${HOLE.w + 230} mm wide, ${Math.round(k.free)} mm high under the bearers`);
  b.message('warning', 'Before you build: ask the environmental office (miljökontoret) of your municipality. A dry toilet, and above all composting or spreading the waste yourself, needs a notification or permit in most municipalities, and each has its own rules.', 'permit.toilet');
  b.message('info', 'Place: at least 20 m from a drinking-water well, yours or a neighbour\'s, never uphill of it, and not on ground that floods; municipalities ask for a tight container and often for more distance. Keep it away from the boundary and the neighbour\'s terrace: closer than 4.5 m needs their written consent.');
  b.message('info', 'No pit: everything stays in a tight container. Separated solids compost in a closed, animal-proof bin for at least a year without fresh additions. Lead urine to a can or to a place your municipality approves. Wash your hands: hang a water can and soap at the door.');
  reportPermit(b, { m2: (pW * D) / 1e6, ridge: R.zMax });
  b.message('info', 'Door: the bolt inside must be easy to open for a child and from outside in an emergency (a slot for a coin or a long nail). Lay a flat stone or step in front of it: the floor is 185 mm above the ground.');
  b.size('front', [-X - TB, 0, 0], [X + TB, 0, 0], 'h', 'lower', 0);
  b.size('front', [-k.dw / 2, -Y, zF], [k.dw / 2, -Y, zF], 'h', 'lower', 1);
  b.size('front', [-X - TB, -Y, zF], [-X - TB, -Y, zF + k.dh], 'v', 'left', 0);
  b.size('side', [0, -Y - TB, 0], [0, Y + TB, 0], 'h', 'lower', 0);
  b.size('side', [0, Y + TB, 0], [0, Y + TB, k.zR(Y)], 'v', 'right', 0);
  b.size('side', [0, -Y - TB, 0], [0, -Y - TB, R.zMax], 'v', 'left', 0);
  b.size('side', [0, Y - S - BENCH, zF], [0, Y - S - BENCH, zF + p.seatHeight], 'v', 'left', 1);
  b.step('Level the ground, cast four footings with ground anchors and lay slabs under the skids. Screw the joist frame together, fix it on the skids and lay the floor.');
  b.step('Build the front and rear frame flat on the floor with the tops planed along the roof slope. Stand them up, screw the side frames between them and check the diagonals.');
  b.step('Screw on the rafters and the blocking, then the boards from the inside: tongue and groove tight, the tops of the side boards cut along the roof. Fix the casings.');
  b.step('Screw down the råspont, nail fascias, bargeboards and drip edges, and lay the roofing felt from the low edge up. Staple insect mesh over the slits.');
  b.step('Build the seat box: legs and rails, bearers, the front boards from behind and the seat boards from below. Sand and oil the seat boards three times, also underneath.');
  b.step('Hang the door and the hatch, fit bolts and handles.');
  b.step('Drill the hole for the vent pipe under the seat, fix the pipe to the wall and seal the collar. Put in the container and test the draught with a smoking match: the smoke must go down through the seat.');
}
