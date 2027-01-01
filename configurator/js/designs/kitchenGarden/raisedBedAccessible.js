// Kitchen garden bed for a wheelchair or for someone who cannot bend: a tray on leg frames. The bottom slopes, shallow above the knees
// and deep at the back (or in the middle, when both sides are used), so there is knee room and still depth for roots; it also drains
// away from the knees.
import { axes, clearOfBolts, cornerCleat, panel } from '../../blocks/basis.js';
import { distributeBoards } from '../../blocks/distribute.js';
import { WOOD_OUTSIDE, finishParameter, fixMatParameter, number, speciesParameter } from '../../blocks/parameters.js';

const T = 28, W = 145, CAP = 28, LEG = 45, LW = 70, MID = 145;    // boards, capping rim, legs (45 along the bed, 70 across; middle leg 145)
const BEAR = 95, UNDER = 50;                                      // bearer height; how far the end wall runs below the slats

export default {
  id: 'raisedBedAccessible', name: 'Garden bed at sitting height', sv: 'Odlingsbord i sitthöjd', category: 'Kitchen garden', outside: true,
  description: 'Vegetable bed you roll or sit up to: knee room under a tray with a sloping bottom, shallow in front and deep at the back. Or at standing height, so you do not have to bend. For one or two sides.',
  parameters: [
    { id: 'use', label: 'You work', group: 'Dimensions', type: 'choice', defaultValue: 'seated', options: [{ value: 'seated', label: 'seated (wheelchair or stool, knee room)' }, { value: 'standing', label: 'standing (no bending)' }] },
    { id: 'sides', label: 'Reached from', group: 'Dimensions', type: 'choice', defaultValue: 'one', options: [{ value: 'one', label: 'one side (against a wall or fence)' }, { value: 'two', label: 'two sides (free-standing)' }] },
    { id: 'places', label: 'Places side by side', group: 'Dimensions', type: 'number', min: 1, max: 3, step: 1, defaultValue: 2, hint: 'between two leg frames there is room for one person' },
    number('place', 'Width of a place', 900, 1100, 950, { hint: 'a wheelchair needs 750–800 mm between the legs' }),
    number('reach', 'Bed depth per side', 450, 600, 550, { hint: 'seated you reach about 450–600 mm' }),
    number('seatRim', 'Height of the rim', 820, 900, 860, { isVisible: (p) => p.use === 'seated', hint: 'at most about 860 for a wheelchair; higher gives more knee room' }),
    number('standRim', 'Height of the rim', 850, 1050, 950, { isVisible: (p) => p.use === 'standing', hint: 'about the height of your wrist' }),
    speciesParameter(WOOD_OUTSIDE), fixMatParameter('stainless_a2'), finishParameter('none'),
  ],
  groups: (p) => WOOD_OUTSIDE[p.material].groups,
  build(p, b) {
    const k = measures(p), A = axes(b);
    for (const [i, x] of k.frames.entries()) legFrame(b, k, x, i);
    walls(b, A, k);
    slats(b, k);
    liner(b, k);
    rim(b, A, k);
    checks(b, k);
  },
};

/**
 * Sizes. r is the distance from the inside of the front wall; Y(m, r) gives the world y on side m (−1 the front, +1 the other side of a
 * bed for two sides); under(r) is the underside of the slats.
 */
function measures(p) {
  const seated = p.use === 'seated', two = p.sides === 'two', D = p.reach, H = seated ? p.seatRim : p.standRim, zc = H - CAP;
  const X = (p.places * p.place) / 2, yf = two ? D : D / 2, hf = seated ? W : 2 * W, drop = seated ? W - UNDER : 0;
  const frames = Array.from({ length: p.places + 1 }, (_, i) => (i === 0 ? -X + LEG / 2 : i === p.places ? X - LEG / 2 : -X + i * p.place));
  const under = (r) => zc - hf - (drop * r) / D, Y = (m, r) => m * (yf - r);
  return { p, seated, two, D, H, zc, X, yf, hf, drop, frames, under, Y, halves: two ? [-1, 1] : [-1], angle: Math.atan2(drop, D), lap: two ? MID / 2 : LW };
}

/** One frame across the bed: legs, sloping bearers beside them (on both sides of a middle frame) and a rail near the ground. */
function legFrame(b, k, x, i) {
  const { D, zc, under, Y, halves, two, frames, angle } = k, end = i === 0 || i === frames.length - 1, inward = i === 0 ? 1 : -1;
  b.begin(end ? 'End frame' : 'Middle frame', 'legs with sloping bearers bolted beside them and a rail near the ground');
  const leg = (name, size, ya, yb, top) => b.block({ name, section: size, min: [x - LEG / 2, Math.min(ya, yb), 0], max: [x + LEG / 2, Math.max(ya, yb), top] });
  for (const m of two ? [-1, 1] : [-1]) leg('Front leg', '45x70', Y(m, 0), Y(m, LW), zc);
  if (two) leg('Middle leg', '45x145', -MID / 2, MID / 2, end ? zc : under(D) - 3);
  else leg('Rear leg', '45x70', Y(-1, D), Y(-1, D - LW), zc);
  const at = end ? [inward] : [1, -1];
  for (const m of halves) {
    const e = two ? 1 : 2;
    for (const s of at) {
      const x0 = s > 0 ? x + LEG / 2 : x - LEG / 2 - 45;
      b.part({ name: 'Sloping bearer', section: '45x95', poly: [[2, 0], [D - e, 0], [D - e, BEAR / Math.cos(angle)], [2, BEAR / Math.cos(angle)]].map(([r, d]) => [x0, Y(m, r), under(r) - d]), n: [1, 0, 0], as: [0, -m * Math.cos(angle), -Math.sin(angle)], length: (D - 3) / Math.cos(angle) + BEAR * Math.sin(angle), angleA: (angle * 180) / Math.PI, angleB: (angle * 180) / Math.PI, remark: k.drop ? 'ends cut plumb' : undefined });
    }
    // two bolts per leg, one above the other: 4·d to the loaded top edge, 3·d to the lower edge
    // end frame: head let into the outside of the leg, because the end boards lie over it
    const s = at[0], head = end ? [x - s * (LEG / 2 - 6), s] : [x + s * (LEG / 2 + 45), -s];
    for (const [r, dz] of [[37, 36], [37, 69], ...(two ? [[D - 36, 44], [D - 50, 71]] : [[D - 38, 36], [D - 38, 69]])]) b.bolt({ pos: [head[0], Y(m, r), under(r) - dz], dir: [head[1], 0, 0], clamp: LEG + 45 * at.length - (end ? 6 : 0), d: 8, label: end ? 'leg–bearer (head let in flush)' : 'bearer–leg' });
  }
  const [ya, yb] = two ? [Y(-1, 0), Y(1, 0)] : [Y(-1, 0), Y(-1, D)], s = at[0];
  b.block({ name: 'Rail near the ground', section: '45x70', min: [s > 0 ? x + LEG / 2 : x - LEG / 2 - 45, ya, 80], max: [s > 0 ? x + LEG / 2 + 45 : x - LEG / 2, yb, 150], chamfer: [{ direction: [0, -1, 1], size: 20 }, { direction: [0, 1, 1], size: 20 }] });
  for (const y of two ? [ya + LW / 2, 0, yb - LW / 2] : [ya + LW / 2, yb - LW / 2]) for (const [dy, dz] of [[-18, 95], [18, 130]]) b.screw({ pos: [x + s * (LEG / 2 + 45), y + dy, dz], dir: [-s, 0, 0], through: 45, receive: LEG, insertion: 35, type: 'structuralScrew5', label: 'ground rail–leg' });
  b.end();
}

/** Boards round the tray, screwed from the inside through the legs; corner trims over the end grain; stretcher along the bed. */
function walls(b, A, k) {
  const { X, D, zc, yf, hf, two, seated, Y } = k, legs = / leg$/;
  b.begin('Walls', 'long walls and end walls screwed from the inside through the legs');
  const long = { size: '28x145', s: /** @type {[number, number]} */ ([-X - T, X + T]), gap: 0, visible: 'front', filter: legs, outside: true };
  panel(A, { ...long, name: 'Front board', r: [zc - hf, zc], surface: -yf, side: -1 });
  panel(A, { ...long, name: two ? 'Front board' : 'Rear board', r: [zc - (two ? hf : 2 * W), zc], surface: yf, side: 1 });
  for (const e of [-1, 1]) {
    const E = axes(b, { u: [0, 1, 0], v: [1, 0, 0] });
    panel(E, { name: 'End board', size: '28x145', s: [-yf, yf], r: [zc - (seated ? W : 2 * W), zc], surface: e * X, side: e, gap: 0, visible: 'front', filter: legs, outside: true });
    if (seated) taperedEnd(b, k, e);
    trims(b, k, e);
  }
  // along the bed, clear of the feet
  const y = two ? MID / 2 : yf;
  b.block({ name: 'Stretcher', section: '28x120', min: [-X, y, 260], max: [X, y + T, 380] });
  for (const x of k.frames) for (const [dx, z] of [[-9, 290], [9, 350]]) {
    if (two) b.screw({ pos: [x + dx, y + T, z], dir: [0, -1, 0], through: T, receive: MID, insertion: 40, type: 'structuralScrew5', label: 'stretcher–leg' });
    else b.screw({ pos: [x + dx, y - LW, z], dir: [0, 1, 0], through: LW, receive: T, insertion: 20, type: 'structuralScrew5', label: 'leg–stretcher (from inside)' });
  }
  b.end();
}

/** Lowest end board: its underside runs parallel to the sloping bottom. */
function taperedEnd(b, k, e) {
  const { X, D, zc, two, Y, drop } = k, x = e > 0 ? X : -X - T, low = (r) => zc - W - UNDER - (drop * r) / D;
  const pts = two ? [[Y(-1, 0), zc - W], [Y(1, 0), zc - W], [Y(1, 0), low(0)], [0, low(D)], [Y(-1, 0), low(0)]] : [[Y(-1, 0), zc - W], [Y(-1, D), zc - W], [Y(-1, D), low(D)], [Y(-1, 0), low(0)]];
  b.part({ name: 'Lower end board', visible: 'front', section: '28x145', poly: pts.map(([y, z]) => [x, y, z]), n: [1, 0, 0], as: [0, 1, 0], length: Math.abs(Y(-1, 0) - Y(1, two ? 0 : 0)), remark: 'underside cut parallel to the bottom' });
  const spots = two ? [[Y(-1, 25), 28], [Y(-1, 50), 28], [-40, 40], [40, 40], [-20, 72], [20, 72], [Y(1, 25), 28], [Y(1, 50), 28]] : [[Y(-1, 25), 28], [Y(-1, 50), 28], [Y(-1, D - 35), 35], [Y(-1, D - 35), 72]];
  // in front the bearer, already bolted on, runs beside the leg: the screw goes through both; at the deep side it stays above the bearer
  for (const [y, d] of spots) { const own = d === 28 ? 45 : 0; b.screw({ pos: [e * (X - LEG - own), y, zc - W - d], dir: [e, 0, 0], through: LEG + own, receive: T, insertion: 20, type: 'structuralScrew5', label: own ? 'bearer + leg–lower end board (from inside)' : 'leg–lower end board (from inside)' }); }
}

/** Trims over the end grain of the long boards, down to the underside of the end wall. */
function trims(b, k, e) {
  const { X, D, zc, two, seated, yf } = k, shallow = zc - (seated ? W + UNDER : 2 * W);
  for (const s of [-1, 1]) {
    const z0 = s < 0 || two ? shallow : zc - 2 * W, y = s * (yf + T);
    b.block({ name: 'Corner trim', section: '28x45', groups: ['pressureTreated', 'batten'], visible: 'front', min: [e > 0 ? X + T : -X - 2 * T, Math.min(y, y - s * 45), z0], max: [e > 0 ? X + 2 * T : -X - T, Math.max(y, y - s * 45), zc], remark: 'glue and screw; covers the end grain of the long boards' });
    const low = Math.max(z0 + 25, k.under(s < 0 || two ? 9 : D - 9) + 15);      // above the bearer, which is already there
    for (const z of [low, (low + zc - 40) / 2, zc - 40]) b.screw({ pos: [e * (X - LEG), s * (yf - 9), z], dir: [e, 0, 0], through: LEG + T, receive: T, insertion: 17, type: 'structuralScrew5', label: 'leg–corner trim (from inside, + glue)' });
  }
  b.glue(2);
}

/** Bottom slats along the bed on the bearers: short ones between the legs, long ones between them. */
function slats(b, k) {
  const { X, D, under, Y, halves, two, frames, angle, lap } = k, c = Math.cos(angle), sn = Math.sin(angle), back = 3 + T * sn;      // back: the slats lean towards the deep side
  b.begin('Bottom', 'slats along the bed on the sloping bearers');
  const slat = (m, x0, x1, q) => {
    const P = (x, r) => [x, Y(m, r), under(r)];
    b.part({ name: 'Bottom slat', section: '28x120', rip: q.a1 - q.a0 < 119.9 ? (q.a1 - q.a0) / c : 120, ripCuts: 1, poly: [P(x0, q.a0), P(x1, q.a0), P(x1, q.a1), P(x0, q.a1)], n: [0, -m * sn, c], as: [1, 0, 0], length: x1 - x0 });
    const rs = q.a1 - q.a0 < 70 ? [(q.a0 + q.a1) / 2] : [q.a0 + 0.22 * (q.a1 - q.a0), q.a1 - 0.22 * (q.a1 - q.a0)];
    for (const [i, x] of frames.entries()) for (const s of i === 0 ? [1] : i === frames.length - 1 ? [-1] : [-1, 1]) {
      const xs = x + s * (LEG / 2 + 22.5);
      if (xs < x0 + 10 || xs > x1 - 10) continue;
      for (const r of rs) {
        const from = (k) => [xs, Y(m, r + k) - m * sn * T, under(r + k) + c * T];
        b.screw({ pos: from(clearOfBolts(b, from, [0, m * sn, -c], 75)), dir: [0, m * sn, -c], through: T, receive: BEAR, insertion: 32, type: 'deckScrew', label: 'bottom slat–bearer' });
      }
    }
  };
  for (const m of halves) {
    const strips = two ? [{ a0: 6, a1: LW - back }] : [{ a0: 6, a1: LW - back }, { a0: D - LW + 6, a1: D - back }];
    for (let i = 0; i + 1 < frames.length; i++) for (const q of strips) slat(m, frames[i] + LEG / 2 + 2, frames[i + 1] - LEG / 2 - 2, q);
    for (const q of distributeBoards(LW + 6, D - lap - back, 120 * c, 8, 50)) slat(m, -X + 2, X - 2, q);
    if (two) slat(m, -X + LEG + 2, X - LEG - 2, { a0: D - lap + 5, a1: D - 2 - back });
  }
  b.end();
}

/** Capping rim with mitred corners, screwed from below through a cleat inside the walls. */
function rim(b, A, k) {
  const { X, D, zc, yf, frames, two } = k, ov = 20, Xo = X + 2 * T + ov, Yo = yf + T + ov, wr = 120, Xi = Xo - wr, Yi = Yo - wr;
  b.begin('Capping rim', 'mitred boards, screwed from below through cleats inside the walls');
  const capping = (name, pts, as, length) => b.part({ name, visible: 'upper', section: '28x120', poly: pts.map(([x, y]) => [x, y, zc]), n: [0, 0, 1], as, length, angleA: 45, angleB: 45, remark: 'mitre 45°, round over the edges' });
  const cleat = (/** @type {any} */ F, u0, u1, v, side) => {
    const c = cornerCleat(F, { name: 'Rim cleat', u0, u1, v, side, z: zc, receive: T, label: 'rim cleat–wall (+ glue)', remark: 'over the liner, top flush with the wall; glue and screw' });
    const n = Math.max(2, Math.round((u1 - u0) / 300) + 1);
    for (let i = 0; i < n; i++) c.lower(u0 + 40 + (i * (u1 - u0 - 80)) / (n - 1), { receive: CAP, label: 'capping rim–cleat (from below)' });
  };
  for (const s of [-1, 1]) for (let i = 0; i + 1 < frames.length; i++) cleat(A, frames[i] + LEG / 2 + 5, frames[i + 1] - LEG / 2 - 5, s * yf, -s);
  const E = axes(b, { u: [0, 1, 0], v: [1, 0, 0] }), spans = two ? [[-yf + LW + 5, -MID / 2 - 5], [MID / 2 + 5, yf - LW - 5]] : [[-yf + LW + 5, -yf + D - LW - 5]];
  for (const e of [-1, 1]) for (const [u0, u1] of spans) cleat(E, u0, u1, e * X, -e);
  for (const s of [-1, 1]) {
    capping('Long capping board', [[-Xo, s * Yo], [Xo, s * Yo], [Xi, s * Yi], [-Xi, s * Yi]], [1, 0, 0], 2 * Xo);
    capping('Short capping board', [[s * Xo, -Yo], [s * Xo, Yo], [s * Xi, Yi], [s * Xi, -Yi]], [0, 1, 0], 2 * Yo);
  }
  b.glue(4);
  b.end();
}

/** EPDM in one piece over bottom and walls; drain holes only along the lowest line, away from the knees. */
function liner(b, k) {
  const { X, D, zc, yf, two, under, Y, halves, angle, seated, lap } = k, up = T / Math.cos(angle) + 1, colour = '#2a2a2a', E = { t: 1.2, colour, kg: 0 };
  const inner = (r) => under(r) + up;
  for (const m of halves) b.cladding({ name: 'EPDM liner (bottom)', poly: [[-X, Y(m, 0), inner(0)], [X, Y(m, 0), inner(0)], [X, Y(m, D), inner(D)], [-X, Y(m, D), inner(D)]], n: [0, -m * Math.sin(angle), Math.cos(angle)], as: [1, 0, 0], ...E });
  for (const s of [-1, 1]) {
    const z0 = inner(s < 0 || two ? 0 : D);
    b.cladding({ name: 'EPDM liner (wall)', poly: [[-X, s * yf, z0], [X, s * yf, z0], [X, s * yf, zc], [-X, s * yf, zc]], n: [0, -s, 0], as: [1, 0, 0], ...E });
    for (const x of [-X / 2, X / 2]) b.hole({ pos: [x, s * (yf + T / 2), zc + 1], dir: [0, 0, -1], d: 3, L: 20, label: 'roofing nail (pappspik) 2.8 × 20 every 150 mm (EPDM on the wall, under the capping rim)' });
  }
  const low = two ? D - 2 : D - lap + 2, n = Math.max(3, Math.round((2 * X) / 250));
  for (let i = 0; i < n; i++) b.hole({ pos: [-X + 120 + (i * (2 * X - 240)) / (n - 1), Y(-1, low), inner(low)], dir: [0, 0, -1], d: 10, L: 30, label: 'drainage hole Ø10 in the EPDM (in the gap between the slats)' });
  const deep = zc - inner(D), l = 2 * X + 2 * (deep + 45), w = (two ? 2 : 1) * (D / Math.cos(angle)) + 2 * deep + 90;
  b.article('epdm', Math.ceil((l * w) / 1e5) / 10, 'bed liner, 1 piece to size');
  b.article('roofingNail', 1, 'EPDM on the walls, every 150 mm');
  b.infoLine('Liner', `EPDM 1.14 mm in 1 piece ${Math.round(l)} × ${Math.round(w)} mm, corners folded, holes Ø10 only along the lowest line${seated ? ', so nothing drips on your knees' : ''}`);
}

function checks(b, k) {
  const { p, X, D, H, zc, yf, hf, two, seated, under, frames } = k, sides = two ? 2 : 1;
  const front = zc - under(0) - T, deep = zc - under(D) - T, soil = 2 * X * D * sides * ((front + deep) / 2 - 20) / 1e9 * 1600, bay = frames[1] - frames[0];
  const free = Math.min(...frames.slice(1).map((x, i) => x - frames[i])) - LEG - 90;
  const q = 1600 * 9.81 * deep * 1e-9;                                             // N/mm², wet soil at the deepest point
  b.bending({ name: 'Bottom slat under wet soil', L: bay - 90, t: T, w: 120, P: 0.625 * q * 120 * (bay - 90), duration: 'long', limit: 100 });
  b.bending({ name: 'Sloping bearer under wet soil', L: D - LW, t: BEAR, w: 45, n: frames.length > 2 ? 2 : 1, P: 0.625 * ((q * (front + deep)) / (2 * deep)) * bay * (frames.length > 2 ? 1 : 0.5) * D, duration: 'long' });
  b.bending({ name: 'Front board pushed out by the soil', L: bay, t: T, w: W, P: 0.625 * 0.5 * 1600 * 9.81e-9 * hf * W * bay, duration: 'long' });
  b.bending({ name: 'Capping rim and front board (someone leans on it)', L: bay, t: W, w: T, P: 800 });
  b.tilt({ name: 'someone pulls themselves up on the rim (bed filled)', P: 250, armLoad: H, armWeight: yf, extraKg: Math.round(soil * 0.7) });
  b.infoLine('Outside dimension (L × W × H)', `${Math.round(2 * X + 4 * T + 40)} × ${Math.round(2 * yf + 2 * T + 40)} × ${H} mm`);
  b.infoLine('Soil', `${Math.round(front)} mm deep in front, ${Math.round(deep)} mm ${two ? 'in the middle' : 'at the back'}; ± ${Math.round(soil / 1.6)} litres, ± ${Math.round(soil)} kg when wet`);
  if (seated) {
    b.infoLine('Knee room', `${Math.round(zc - hf)} mm high at the front, ${Math.round(free)} mm wide between the frames`);
    if (zc - hf < 670) b.message('info', 'Less than 670 mm of knee room: measure the height of your knees and armrests in the chair first. A higher rim gives more room.');
    b.message('info', 'Keep a level, firm strip of at least 1500 mm in front of the bed to turn a wheelchair, and 1200 mm along the other sides.');
  }
  b.article('pavingSlab300', frames.length * (two ? 3 : 2), 'under every leg, level');
  b.message('info', 'A bed full of wet soil is heavy: stand every leg on a paving slab of 300 × 300 mm on firm ground, level in both directions.');
  b.message('info', 'Shallow soil dries out quickly: use light potting soil, not garden soil, and water often or lay a drip hose. Lettuce, herbs, radishes and strawberries grow in front; carrots, beans and tomatoes need the deep part.');
  if (!two) b.message('info', 'Stands against a wall or fence: leave 50 mm of air behind it.');
  if (p.places === 1) b.message('info', 'With one place the bed is short: fix it to the wall or fence behind it when children may climb on it.');
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 1);
  b.size('front', [-X, 0, 0], [-X, 0, zc - hf], 'v', 'left', 0);
  b.size('side', [0, -yf - T - 20, 0], [0, yf + T + 20, 0], 'h', 'lower', 0);
  b.size('side', [0, -yf, 0], [0, -yf, zc - hf], 'v', 'left', 0);
  b.step('Make the leg frames flat on the floor: lay the legs side by side on a pattern of the first frame, so the bearers all have the same slope. Bolt the bearers and screw the ground rail on. At the end frames let the bolt heads into the outside of the legs: the end boards lie over them.');
  b.step('Stand the frames up, screw the long boards on from the inside and check the diagonals. Then the end boards, the corner trims and the stretcher.');
  b.step('Screw the bottom slats on the bearers: the short ones between the legs, the long ones over the whole length.');
  b.step('Lay the EPDM in one piece in the tray, fold the corners flat (do not cut) and nail it on top of the walls every 150 mm. Punch the drain holes only along the lowest line, in the gap between two slats.');
  b.step('Screw the rim cleats over the liner on the inside of the walls, then the capping rim from below. Round over the edge you lean on.');
}
