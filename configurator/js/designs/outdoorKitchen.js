// Covered outdoor kitchen: a pent roof on posts in concrete, a slatted screen at the back, a cabinet with a worktop and beside it
// an open bay for a bought grill, lined with fibre cement board. The distances round the grill are those of its maker.
import { axes, bevelledSurface, distribution, panel } from '../blocks/basis.js';
import { fits } from '../blocks/beam.js';
import { knee } from '../blocks/brace.js';
import { cementBoard } from '../blocks/cementBoard.js';
import { framedDoor } from '../blocks/door.js';
import { digIn, groundPost, postConcrete, windLoad } from '../blocks/groundPost.js';
import { finishParameter, fixMatParameter, number, snowParameter, WIND_QP, windParameter } from '../blocks/parameters.js';
import { reportPermit } from '../blocks/permit.js';
import { smallRoof } from '../blocks/postBox.js';
import { tailCut } from '../blocks/roof.js';
import { screenPanel, slatRows } from '../blocks/screen.js';
import { rad } from '../core/geo.js';
import { ballast, CP, uplift } from '../core/loads.js';
import { bendingStrength, GAMMA_D, shopGrade } from '../core/strength.js';

/** Options of fits(): the grade in the shop, snow outdoors. */
const snowOn = (t) => ({ grade: shopGrade(t, S, true), fmd: bendingStrength({ t, w: S, duration: 'medium', serviceClass: 3, outdoor: true }) });

const PW = 95, S = 45, ST = 22, PITCH = 7, FRONT = 350, SIDE = 200, KNEE = 400, DEEP = 620, WT = 34, SCREEN = 1500, FT = 28;

export default {
  id: 'outdoorKitchen', name: 'Outdoor kitchen with roof', sv: 'Utekök med tak', category: 'Yard & outdoor living', outside: true,
  description: 'Roofed kitchen for the garden: a cabinet with doors, shelf and worktop, and beside it a bay for your own grill, lined with non-combustible board. Posts in concrete; beams and rafters follow from your snow and wind.',
  parameters: [
    number('length', 'Length', 2200, 3800, 3000, { step: 50 }), number('depth', 'Depth between the outsides of the posts', 1600, 2400, 2000, { step: 50 }),
    number('grillWidth', 'Width of your grill', 500, 1600, 1100, { hint: 'with its side shelves folded out' }),
    number('clearance', 'Free space on each side of the grill', 100, 600, 250, { hint: 'at least what the manual of your grill asks to combustible material' }),
    number('workHeight', 'Height of the worktop', 850, 1000, 900),
    number('clearHeight', 'Clear height under the front beam', 2100, 2500, 2250),
    { id: 'doors', label: 'Doors in the cabinet', group: 'Layout', type: 'tick', defaultValue: true },
    snowParameter(), windParameter({ sheltered: true }), fixMatParameter('hotDipGalvanised'), finishParameter('woodOil'),
  ],
  groups: () => ['pressureTreated', 'deckingBoards'],
  build(p, b) {
    const bay = p.grillWidth + 2 * p.clearance;
    if (p.length - bay < 750) { b.adjusted(`Length ${p.length} → ${bay + 750} mm: the grill with its free space takes ${bay} mm, and the cabinet needs at least 750 mm.`); p = { ...p, length: bay + 750 }; }
    const k = layout(p, b, bay);
    frame(k); roof(k); cabinet(k); grillBay(k);
    k.doorW = doors(k);
    strength(k); texts(k);
  },
};

/** Loads, sections and the levels of the roof. zR(y): underside of the rafters. */
function layout(p, b, bay) {
  const X = p.length / 2, Y = p.depth / 2, tan = Math.tan(rad(PITCH)), xd = X - bay, sk = Number(p.snow), q = (0.8 * sk + 0.35) * 1e-3;
  const qb = q * (Y + FRONT), field = 2 * X - PW - 2 * KNEE;                // front beam: half the depth and the overhang
  let hb = [145, 195].find((h) => fits(h - 6, S, field, qb / 2, 1.5, snowOn(h))), third = false;
  if (!hb) { third = true; hb = 195; b.message('info', 'With this snow load the front beam gets a third post, between the cabinet and the grill.'); }
  let nR = Math.max(2, Math.ceil((2 * X + 2 * SIDE - S) / 600));
  const inside = 2 * X + 2 * SIDE - S, rafter = () => [145, 170, 195].find((h) => fits(h, S, 2 * Y - PW, (q * inside) / nR, 1.5, snowOn(h)));
  while (!rafter() && nR < 14) nR++;
  const hr = rafter() ?? 195, s = inside / nR, xr = Array.from({ length: nR + 1 }, (_, i) => -X - SIDE + S / 2 + i * s);
  // rear posts: at the ends and at the division; more of them, or a lower screen, when the wind asks for it
  const wind = windLoad(p.wind, 1), carries = (load, h) => (1.5 * wind * load * h * h) / 2 <= (0.99 * PW ** 3 / 6) * bendingStrength({ t: PW, w: PW, duration: 'instantaneous', serviceClass: 3, outdoor: true }) / GAMMA_D.high;
  const e = X - PW / 2, m = [1, 1], len = [xd + e, e - xd], share = () => Math.max((len[0] / m[0] + len[1] / m[1]) / 2, len[0] / m[0], len[1] / m[1]);
  let high = SCREEN;
  while (!carries(share(), high) && Math.max(len[0] / m[0], len[1] / m[1]) > 700) m[len[0] / m[0] > len[1] / m[1] ? 0 : 1]++;
  while (!carries(share(), high) && high > p.workHeight + 100) high -= 10;
  if (high < SCREEN) b.adjusted(`Height of the screen ${SCREEN} → ${high} mm: at this windy place the posts carry no more.`);
  const rear = [...Array.from({ length: m[0] }, (_, i) => -e + (i * len[0]) / m[0]), ...Array.from({ length: m[1] + 1 }, (_, i) => xd + (i * len[1]) / m[1])];
  const y0F = -Y + PW - 2 * S, y0R = Y - PW, zR = (y) => p.clearHeight + hb - (y - y0F) * tan, zbR = zR(y0R) - hb;
  // rear overhang of about 150 mm, so the last board of the roof is not a narrow strip
  const cosP = Math.cos(rad(PITCH)), rest = ((2 * Y + FRONT + 150 + 2 * FT) / cosP) % 95, REAR = 150 + (rest < 70 ? (70 - rest) * cosP : 0);
  // a wider hole where the wind under the roof pulls harder on the posts
  const roof = ((2 * X + 2 * SIDE + 60) * (2 * Y + FRONT + REAR + 2 * FT)) / 1e6, pull = uplift({ qp: WIND_QP[p.wind], cp: CP.canopy, area: roof, g: 0.35 }) / (rear.length + (third ? 3 : 2));
  return { hole: pull > 1.3 ? 150 : 125, REAR, p, b, X, Y, tan, xd, bay, q, qb, field: third ? Math.max(xd + X, X - xd) - 2 * KNEE : field, hb, third, nR, s, xr, hr, y0F, y0R, zR, zbF: p.clearHeight, zbR, ys: Y - PW - ST, dg: digIn(p.clearHeight), sk, rear, high, share: share() };
}

/** Posts, double beams with splice boards and knee braces, and the screens between the rear posts. */
function frame(k) {
  const { b, X, Y, xd, hb, y0F, y0R, zR, zbF, zbR, third, dg, tan, rear, high } = k, xe = X - PW / 2;
  for (const [y0, yp, zb, side, xs, name] of /** @type {[number, number, number, number, number[], string][]} */ ([[y0F, -Y, zbF, 1, third ? [-xe, xd, xe] : [-xe, xe], 'Front beam'], [y0R, Y - PW, zbR, -1, rear, 'Rear beam']])) {
    b.begin(name, 'two planks screwed together, tops ripped to the roof pitch');
    for (const i of [0, 1]) {
      const y = y0 + i * S, h = zR(y) - zb, up = [0, 0, -S * tan], L = X + SIDE;
      b.part({ name: 'Beam plank', section: `45x${hb}`, poly: [[-L, y, zb], [L, y, zb], [L, y, zb + h], [-L, y, zb + h]], translate: [[0, 0, 0], [0, 0, 0], up, up], n: [0, 1, 0], as: [1, 0, 0], w: h, rip: h < hb - 0.5 ? h : undefined, ripCuts: 1, remark: `top ripped to the roof pitch (${PITCH}°)` });
    }
    const n = Math.ceil((2 * X + 2 * SIDE - 160) / 500);
    for (let i = 0; i <= n; i++) for (const z of [32, hb - 42]) b.screw({ pos: [-X - SIDE + 80 + (i * (2 * X + 2 * SIDE - 160)) / n, side > 0 ? y0 : y0 + 2 * S, zb + z], dir: [0, side, 0], through: S, receive: S, insertion: 35, type: 'structuralScrew5', label: 'beam plank–beam plank' });
    b.end();
    for (const x of xs) {
      groundPost(b, { x, y0: yp, top: zb, dg, r: k.hole, name: 'Post', remark: `${dg} mm in the ground; sawn level under the beam` });
      // splice board on the inside, where post and beam lie flush: holds the beam down in the wind
      const yi = side > 0 ? yp + PW : yp, ya = side > 0 ? yi : yi - S, face = side > 0 ? ya + S : ya;
      b.block({ name: 'Splice board', section: '45x95', min: [x - PW / 2, ya, zb - 230], max: [x + PW / 2, ya + S, zb + hb - 25], chamfer: { direction: [0, 0, -1], size: 20 }, remark: 'joins beam and post' });
      for (const z of [-185, -110, -40, 35, hb / 2, hb - 60]) for (const d of [-25, 25]) b.screw({ pos: [x + d, face, zb + z + (d > 0 ? 9 : 0)], dir: [0, -side, 0], through: S, receive: 90, insertion: S, type: 'structuralScrew5', label: 'splice board–post and beam' });
    }
    for (const [x, e] of [[-X + PW, 1], [X - PW, -1]]) {
      // rear: above the screen and short of the next post; with a post close by the screen itself braces the row
      const room = Math.abs(e > 0 ? xs[1] - xs[0] : xs.at(-1) - xs.at(-2)) - PW - 10, r = side > 0 ? KNEE : Math.min(KNEE, zbR - high - 15, room);
      if (r >= 250) knee(b, { size: '45x95', corner: [x, y0 + S / 2, zb], post: [0, 0, -1], beam: [e, 0, 0], r, n: [0, 1, 0], remark: 'both ends 45°, against post and beam',
      fastening: { a: 60, k: 45, spread: [-10, 10], post: { receive: PW, insertion: 45, type: 'structuralScrew5', label: 'knee brace–post' }, beam: { receive: 90, insertion: 45, type: 'structuralScrew5', label: 'knee brace–beam' } } });
    }
  }
  const A = axes(b, { o: [0, Y - PW, 0], u: [1, 0, 0], v: [0, -1, 0] });
  for (let i = 0; i + 1 < rear.length; i++) {
    const [a, c] = [rear[i], rear[i + 1]], end = i + 2 === rear.length;
    screenPanel(A, { size: '22x95', u: [a + PW / 2, c - PW / 2], ends: [i ? a : -X, end ? X : c], z: [80, high], max: 800 });
  }
}

/** Rafters on the beams, råspont with EPDM in one piece, and a fascia at the front and rear. */
function roof(k) {
  const { b, X, Y, tan, xr, hr, y0F, y0R, zR, REAR } = k, C = Math.cos(rad(PITCH)), Sn = Math.sin(rad(PITCH)), hv = hr / C, ya = -Y - FRONT, yb = Y + REAR;                                              // rear overhang: see layout
  // underside of the tails cut to the height of the fascia (145), so it covers the whole rafter end
  const zF = [zR(ya) + hv, zR(yb + FT) + hv], front = tailCut({ yE: ya, yW: -Y, zU: zR, zF: zF[0] - 145 }), rear = tailCut({ yE: yb, yW: Y, zU: zR, zF: zF[1] - 145 }), cut = front.length + rear.length > 2;
  for (const x of xr) {
    const x0 = x - S / 2;
    b.part({ name: 'Rafter', section: `45x${hr}`, poly: [...front, ...rear.toReversed(), [yb, zR(yb) + hv], [ya, zR(ya) + hv]].map(([y, z]) => [x0, y, z]), n: [1, 0, 0], as: [0, 1, -tan], angleA: PITCH, angleB: PITCH, remark: cut ? 'both ends plumb; underside of the tails cut to the height of the fascia' : 'both ends plumb' });
    for (const y0 of [y0F, y0R]) for (const [dx, y] of [[-8, y0 + S / 2], [8, y0 + 1.5 * S]]) b.screw({ pos: [x + dx, y, zR(y) + hv], dir: [0, 0, -1], through: hv, receive: 140, insertion: 60, type: 'structuralScrew8', label: 'rafter–beam (countersunk head)' });
  }
  for (const [y, d, z] of [[ya - FT, 1, zF[0]], [yb, -1, zF[1]]]) {
    b.block({ name: 'Fascia', section: '28x145', min: [xr[0] - S / 2, y, z - 145], max: [xr.at(-1) + S / 2, y + FT, z] });
    for (const x of xr) for (const [dx, e] of [[-9, 35], [9, 100]]) b.screw({ pos: [x + dx, d > 0 ? y : y + FT, z - e], dir: [0, d, 0], through: FT, receive: 400, insertion: 47, type: 'deckScrew', label: 'fascia–rafter' });
  }
  const yTop = ya - FT, Q = bevelledSurface([0, yTop, zR(yTop) + hv], [0, C, -Sn], [0, Sn, C]), Ls = (yb + FT - yTop) / C;
  b.begin('Roof', 'råspont, EPDM in one piece and drip edges');
  smallRoof(b, Q, { Ls, x0: -X - SIDE - 30, x1: X + SIDE + 30, n: [0, Sn, C], dir: [0, C, -Sn], supports: xr, from: FT / C, to: Ls - FT / C });
  b.end();
  k.top = zR(yTop) + hv + 25; k.m2 = ((2 * X + 2 * SIDE + 60) * Ls) / 1e6; k.zRear = zR(yb) + hv;
}

/** Cabinet: frames of two legs with rails, end walls of upright boards, a shelf, the worktop and doors between the legs. */
function cabinet(k) {
  const { b, p, X, xd, ys, high } = k, Hw = p.workHeight, y0 = ys - DEEP, zT = Hw - WT, a = -X + ST, c = xd - ST, n = Math.max(1, Math.ceil((c - a - PW) / 760)), pitch = (c - a - PW) / n;
  const legs = Array.from({ length: n + 1 }, (_, i) => a + i * pitch), rows = slatRows(80, high, 95, 10).z.map((z) => z + 47.5).filter((z) => z < zT - 100 && z > 180), rail = legs.map((x, i) => (i === 0 ? x : i === n ? x + PW - S : x + 25));
  b.begin('Cabinet', 'frames of legs and rails, shelf, end walls and worktop; screwed from inside and below');
  for (const [i, x] of legs.entries()) {
    const xr = rail[i];
    for (const y of [y0, ys - S]) b.block({ name: 'Cabinet leg', section: '45x95', min: [x, y, 0], max: [x + PW, y + S, zT], remark: 'on a paving slab, not in the soil' });
    for (const [z, name] of /** @type {[number, string][]} */ ([[80, 'shelf rail'], [zT - 70, 'worktop rail']])) {
      b.block({ name: 'Cabinet rail', section: '45x70', min: [xr, y0 + S, z], max: [xr + S, ys - S, z + 70] });
      // at a slant through the end of the rail into the leg: no heads on the front
      for (const [y, d] of [[y0 + S + 30, -1], [ys - S - 30, 1]]) for (const [e, dz] of [[-1, 22], [1, 48]]) b.screw({ pos: [e < 0 ? xr : xr + S, y, z + dz], dir: [-e * 0.5, d * 0.866, 0], through: 35, receive: S, insertion: 30, type: 'structuralScrew5', label: `${name}–leg (at a slant, from inside)` });
    }
    // into the screen, clear of the seam between two panels (behind a rear post)
    const c0 = x + (i === 0 ? 70 : i === n ? 25 : PW / 2), seam = k.rear.find((v) => Math.abs(v - c0) < 32), cm = seam === undefined ? c0 : seam < x + PW / 2 ? seam + 28 : seam - 28;
    for (const z of [rows[0], rows[Math.floor(rows.length / 2)], rows.at(-1)]) for (const d of [-20, 20]) b.screw({ pos: [seam === undefined ? cm + d : cm, ys - S, seam === undefined ? z : z + d], dir: [0, 1, 0], through: S, receive: ST, insertion: 15, type: 'structuralScrew5', label: 'cabinet leg–screen (from inside)' });
  }
  const up = (name, size, x0, x1, ya, yb, z, t, label, extra, gap) => {
    for (const q of distribution(ya, yb, Number(size.split('x')[1]), gap, 'full')) {
      b.block({ name, section: size, min: [x0, q.a0, z], max: [x1, q.a1, z + t], rip: q.rip, ripCuts: q.rip ? 1 : 0, ...extra });
      const lo = Math.max(q.a0, y0 + S) + 12, hi = Math.min(q.a1, ys - S) - 12, wide = hi - lo >= 24;
      for (const xr of rail) for (const d of [-1, 1]) b.screw({ pos: [xr + S / 2 + (wide ? 0 : d * 11), wide ? (d < 0 ? lo : hi) : Math.max(lo, Math.min(hi, (lo + hi) / 2)), z - 70], dir: [0, 0, 1], through: 70, receive: t, insertion: t - 9, type: 'structuralScrew5', label });
    }
  };
  up('Shelf board', '22x95', a, c, y0 + S + 3, ys - S, 150, 22, 'shelf rail–shelf board (from below)', {}, 8);
  for (const [x, s] of [[a, -1], [c, 1]]) panel(axes(b, { o: [x, 0, 0], u: [0, 1, 0], v: [s, 0, 0] }), { name: 'End board', size: '22x95', s: [60, zT], r: [y0, ys], surface: 0, side: 1, direction: 'upright', distribution: 'equal', gap: 5, filter: /rail$/, label: 'cabinet rail–end board', outside: true, visible: 'front' });
  up('Worktop board', '34x145', -X - 20, xd + 12, y0 - 35, ys, zT, WT, 'worktop rail–worktop board (from below)', { visible: 'upper', remark: 'planed smooth, edges rounded; 5 mm gaps for the rain' }, 5);
  b.end();
  Object.assign(k, { y0, legs, n, zT });
}

/** Inset doors between the legs; they close against the front edge of the shelf. */
function doors(/** @type {any} */ { b, p, legs, n, zT, y0 }) {
  if (!p.doors) return 0;
  const A = axes(b);
  for (let i = 0; i < n; i++) {
    const u0 = legs[i] + PW + 4, u1 = legs[i + 1] - 4, z1 = zT - 6, left = i % 2 === 0, m = Math.max(2, Math.ceil((u1 - u0) / 95)), w = (u1 - u0) / m;
    b.newUnit();
    b.begin('Cabinet door', 'boards on a frame with a brace, screwed from inside');
    const { zK } = framedDoor(A, { u0, u1, z0: 60, z1, v: y0 + 2 * ST, size: '22x95', boards: Array.from({ length: m }, (_, j) => [u0 + j * w, u0 + (j + 1) * w]), casing: 'outside', ks: 95, hingeLeft: left, hingeExplanation: 'long leaf on the rail of the door, short leaf on the leg' });
    b.hardware({ id: 'pullHandle', pos: [left ? u1 - 47 : u0 + 47, y0, zK[1] - 120], n: [0, -1, 0], as: [0, 0, 1], size: [150, 30, 3], label: 'handle (cabinet door)' });
    b.hardware({ id: 'cabinHook', pos: [left ? u1 - 20 : u0 + 20, y0, zK[1] + 47], n: [0, -1, 0], as: [1, 0, 0], size: [80, 12, 5], label: 'hook (cabinet door–leg)' });
    b.end();
  }
  return legs[1] - legs[0] - PW - 8;
}

/** Bay for the grill: fibre cement board on laths against the screen and the end of the cabinet, slabs on the ground. */
function grillBay(k) {
  const { b, p, X, xd, ys, y0, high } = k, t = 8, L = 28, zT = p.workHeight - WT - 10, C = { colour: '#c9c8c2', t }, G = { groups: ['pressureTreated'] };
  const rows = slatRows(80, high, 95, 10).z.map((z) => z + 47.5), x0 = xd + L + t, n = Math.max(1, Math.ceil((X - 45 - x0) / 500));
  for (let i = 0; i <= n; i++) {
    const x = x0 + (i * (X - 45 - x0)) / n;
    b.block({ name: 'Spacer lath', section: '28x45', ...G, min: [x, ys - L, 80], max: [x + 45, ys, high], remark: 'keeps 28 mm of air behind the board' });
    for (const [j, z] of rows.entries()) if (j % 3 === 0 || j === rows.length - 1) for (const dz of [-24, 24]) b.screw({ pos: [x + 22.5, ys - L, z + dz], dir: [0, 1, 0], through: L, receive: ST, insertion: 14, type: 'deckScrew', label: 'spacer lath–screen' });
  }
  const nb = distribution(y0, ys, 95, 5, 'equal');                                    // end boards: a lath in the middle of a board
  for (const y of [nb[0], nb[Math.floor(nb.length / 2) - 1], nb.at(-2)].map((q) => (q.a0 + q.a1) / 2 - 22.5)) {
    b.block({ name: 'Spacer lath', section: '28x45', ...G, min: [xd, y, 80], max: [xd + L, y + 45, zT], remark: 'keeps 28 mm of air behind the board' });
    for (const z of [130, zT / 2 + 40, zT - 50]) b.screw({ pos: [xd + L, y + 22.5, z], dir: [-1, 0, 0], through: L, receive: ST, insertion: 14, type: 'deckScrew', label: 'spacer lath–end board' });
  }
  const yw = ys - L - t;
  b.cladding({ name: 'Fibre cement board', poly: [[xd + L, yw, 60], [X, yw, 60], [X, yw, high], [xd + L, yw, high]], n: [0, 1, 0], as: [1, 0, 0], kg: ((X - xd) * high * t * 1.6) / 1e6, ...C });
  b.cladding({ name: 'Fibre cement board', poly: [[xd + L, y0, 60], [xd + L, yw, 60], [xd + L, yw, zT], [xd + L, y0, zT]], n: [1, 0, 0], as: [0, 1, 0], kg: (DEEP * zT * t * 1.6) / 1e6, ...C });
  cementBoard(b, Math.ceil((((X - xd) * high + DEEP * zT) / 1e6) * 11) / 10, 'non-combustible lining of the grill bay on spacer laths; screws with 5 mm oversize holes');
  // the grill itself (bought): a stand-in for the sizes
  const xg = xd + k.bay / 2, w = p.grillWidth / 2, yg = yw - 150, box = (x1, d, z0, z1, colour, y = yg) => b.cladding({ name: 'Grill (bought)', poly: [[xg - x1, y - d, z0], [xg + x1, y - d, z0], [xg + x1, y, z0], [xg - x1, y, z0]], n: [0, 0, 1], as: [1, 0, 0], t: z1 - z0, colour });
  box(w * 0.62, 520, 90, 800, '#3a3d40'); box(w, 520, 830, 870, '#6d7276'); box(w * 0.62, 520, 870, 1130, '#26282a');
  const ya = y0 - 550;
  b.cladding({ name: 'Paving slabs', poly: [[-X, ya, -50], [X, ya, -50], [X, ys, -50], [-X, ys, -50]], n: [0, 0, 1], as: [1, 0, 0], t: 49, colour: '#bdbab3' });
  b.article('pavingSlab', Math.ceil((2 * X * (ys - ya)) / 160000), 'under the cabinet, the grill and where you stand');
}

function strength(k) {
  const { b, p, X, Y, q, qb, field, hb, hr, s, bay, third, high } = k, span = 2 * Y - PW, wind = windLoad(p.wind, 1), n = k.rear.length + (third ? 3 : 2);
  b.bending({ name: 'Rafter (snow)', L: span, t: hr, w: S, P: 0.625 * q * s * span, duration: 'medium', consequence: 'high' });
  b.bending({ name: 'Front beam (snow)', L: field, t: hb, w: S, n: 2, P: 0.625 * qb * field * (hb / (hb - 6)) ** 2, duration: 'medium', consequence: 'high' });
  b.bending({ name: 'Worktop board (100 kg leaning on it)', L: Math.max(300, (2 * X - bay - 2 * ST - PW) / k.n - S), t: WT, w: 145, P: 1000 });
  b.bending({ name: 'Posts (wind on the screen)', L: high / 2, t: PW, w: PW, P: wind * k.share * high, kind: 'cantilever', duration: 'instantaneous', consequence: 'high' });
  const U = uplift({ qp: WIND_QP[p.wind], cp: CP.canopy, area: k.m2, g: 0.35 }) / n;
  b.infoLine('Snow and wind', `${(q * 1000).toFixed(1)} kN/m² on the roof; the storm lifts each post with up to ${U.toFixed(1)} kN: the footing with the earth round it has to weigh ${ballast(U)} kg`);
  postConcrete(b, n, { dg: k.dg, r: k.hole });
  b.infoLine('Beams and rafters', `2 × 45 × ${hb} mm and 45 × ${hr} mm, c/c ${Math.round(s)} mm (chosen for the snow)`);
}

function texts(k) {
  const { b, p, X, Y, xd, bay, y0, ys, top, dg, doorW, zbR } = k;
  b.infoLine('Outside dimension (L × D × H)', `${2 * X + 2 * SIDE + 60} × ${Math.round(2 * Y + FRONT + k.REAR + 2 * FT)} × ${Math.round(top)} mm`);
  b.infoLine('Grill bay', `${bay} mm wide: grill ${p.grillWidth} mm with ${p.clearance} mm free on each side; ${Math.round(k.zR(y0) - 1150)} mm between a lid at 1150 mm and the rafters`);
  if (doorW) b.infoLine('Doors', `${k.n} × ${Math.round(doorW)} mm`);
  if (p.clearance < 200) b.message('warning', `Only ${p.clearance} mm free beside the grill: many makers ask 200 to 600 mm to combustible material. Check the manual of your grill before you build.`);
  b.message('warning', 'Fire: use only a grill whose maker allows it under a roof with open sides, and keep the distances of its manual to the sides, the back and the roof. Never leave it alone when it burns; keep an extinguisher or a hose within reach. No open fire or fire bowl under this roof.');
  b.message('info', 'Gas: keep the bottle upright, outside the grill bay, in a bay of the cabinet with gaps at the bottom, so leaking gas can flow out. Carbon monoxide: never close the open sides with cloths while the grill burns.');
  b.message('info', 'The fibre cement board shields the timber from heat only because air flows behind it: keep the 28 mm behind it open at the bottom and the top.');
  b.message('info', 'Food never directly on pressure-treated timber: use a cutting board, or cover a part of the worktop with stone or stainless steel. A tap or sockets: let a plumber and an electrician install them, and drain the water before the frost.');
  b.message('info', 'Footings below the frost line (Värmland ± 1 m) in clay or silt. The roof drains to the back: fit a gutter there, or lay a strip of crushed stone. Keep 4 m to other buildings, or ask your municipality about fire protection.');
  reportPermit(b, { m2: (4 * X * Y) / 1e6, ridge: top });
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 1);
  b.size('front', [-X, 0, 0], [xd, 0, 0], 'h', 'lower', 0); b.size('front', [xd, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [-X, 0, 0], [-X, 0, p.clearHeight], 'v', 'left', 1); b.size('front', [-X, 0, 0], [-X, 0, p.workHeight], 'v', 'left', 0);
  b.size('front', [X, 0, -dg], [X, 0, 0], 'v', 'right', 0);
  b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 1); b.size('side', [0, y0, 0], [0, ys, 0], 'h', 'lower', 0);
  b.size('side', [0, Y, 0], [0, Y, zbR], 'v', 'right', 0);
  b.step(`Mark out the posts (equal diagonals) and dig the holes ${dg + 100} mm deep with 100 mm of gravel. Assemble the screen panels, set the rear posts with the panels between them, then the front posts, and pour the concrete.`);
  b.step('Saw the posts level under the beams, screw the beam planks together with their tops ripped to 7°, lay them on the posts and fix them with the splice boards and knee braces.');
  b.step('Screw the rafters to both beams from above, then the fascias, and lay the råspont with its joints on a rafter. Lay the EPDM in one piece and fix it under the drip edges.');
  b.step('Lay the slabs level. Assemble the frames of the cabinet, screw them to the screen, then the shelf, the end walls and the worktop from below.');
  if (doorW) b.step('Assemble the doors flat, hang them between the legs with 4 mm all round and fit the handles.');
  b.step('Screw the spacer laths in the grill bay and the fibre cement board on them, with oversize holes and 5 mm at the joints. Set the grill in the middle of the bay and measure the distances again.');
}
