// Shared construction of benches with a backrest (garden bench, lounge bench).
//  - the rear leg is vertical; a separate sloping back stile sits inside the seat rail, with carriage bolts through leg +
//    rail + stile
//  - seat rail bolted to front and rear leg
//  - seat boards on the seat rails, back boards in the sloping plane of the back
//  - long rails under the seat (front/rear) and a low rail between the front legs
//  - optional armrests on longer front legs
import { parseSize } from '../core/catalogue.js';
import { axes, cornerCleat, bevelledSurface } from '../blocks/basis.js';
import { knee } from '../blocks/brace.js';
import { rad, norm } from '../core/geo.js';
import { WOOD_OUTSIDE, finishParameter, fixMatParameter, speciesParameter } from '../blocks/parameters.js';


export function benchParameters(std) {
  return [
    { id: 'length', label: 'Length', group: 'Dimensions', type: 'number', unit: 'mm', min: 800, max: 2400, step: 50, defaultValue: std.length },
    { id: 'seatHeight', label: 'Seat height', group: 'Dimensions', type: 'number', unit: 'mm', min: 300, max: 480, step: 10, defaultValue: std.seatHeight },
    { id: 'seatDepth', label: 'Seat depth', group: 'Dimensions', type: 'number', unit: 'mm', min: 380, max: 700, step: 10, defaultValue: std.seatDepth },
    { id: 'backAngle', label: 'Back angle', group: 'Dimensions', type: 'number', unit: '°', min: 95, max: 120, step: 1, defaultValue: std.backAngle, hint: 'angle between seat and back; lounge ± 110°' },
    { id: 'backHeight', label: 'Backrest height', group: 'Dimensions', type: 'number', unit: 'mm', min: 250, max: 650, step: 10, defaultValue: std.backHeight, hint: 'measured along the back, from the seat' },
    { id: 'armrest', label: 'Armrests', group: 'Dimensions', type: 'tick', defaultValue: std.armrest },
    { id: 'cushions', label: 'Cushions', group: 'Dimensions', type: 'choice', defaultValue: std.cushions ?? 'none', options: [{ value: 'none', label: 'none (clear dimensions)' }, { value: 'ikea', label: 'IKEA FRÖSÖN/DUVHOLMEN 62 × 62 (+ back 62 × 44)' }], hint: 'length and seat depth are matched to the cushions' },
    speciesParameter(WOOD_OUTSIDE),
    { id: 'seatBoard', label: 'Seat and back boards', group: 'Material', type: 'choice', defaultValue: std.seatBoard, options: ['28x120', '28x145', '34x145', '45x95', '45x120', '45x145'].map((m) => ({ value: m, label: m.replace('x', ' × ') + ' mm' })) },
    { id: 'gap', label: 'Gap between boards', group: 'Material', type: 'number', unit: 'mm', min: 4, max: 15, step: 1, defaultValue: 8 },
    { id: 'frame', label: 'Legs and rails', group: 'Material', type: 'choice', defaultValue: '45x95', options: ['45x95', '45x120'].map((m) => ({ value: m, label: m.replace('x', ' × ') + ' mm' })) },
    { id: 'armBoard', label: 'Armrest', group: 'Material', type: 'choice', defaultValue: std.armBoard, isVisible: (p) => p.armrest, options: ['45x95', '45x145', '28x145', '34x145'].map((m) => ({ value: m, label: m.replace('x', ' × ') + ' mm' })) },
    fixMatParameter('stainless_a2'),
    finishParameter('woodOil'),
  ];
}

export const benchGroups = (p) => WOOD_OUTSIDE[p.material].groups;

// Standard cushions (IKEA FRÖSÖN/DUVHOLMEN, outdoors): seat 62 × 62 × ± 10, back 62 × 44 × ± 14 cm
export const CUSHION = { b: 620, d: 620, h: 100, backH: 440, backT: 140, clearance: 10 };

export function buildBench(b, p) {
  if (p.cushions === 'ikea') p = cushionSizes(b, p);
  const { t: tz, w: wz } = parseSize(p.seatBoard);
  const { t: tf, w: wf } = parseSize(p.frame);
  const L = p.length, Hs = p.seatHeight, sp = p.gap;
  const beta = rad(p.backAngle - 90);                 // slope of the back from vertical
  const tb = Math.tan(beta), cb = Math.cos(beta), sb = Math.sin(beta);
  const X = L / 2;                                   // outside of the legs
  const xLeg = X - tf, xRail = X - 2 * tf;         // x layers: leg | seat rail
  const zRailTop = Hs - tz, zRailBottomZ = zRailTop - wf;
  if (zRailBottomZ < 150) { b.message('error', 'Seat height too low for these boards and rails.'); b.abort(); return; }

  // ---- seat (boards over the full length) ----
  const nz = Math.max(2, Math.round((p.seatDepth + sp) / (wz + sp)));
  const Dz = nz * wz + (nz - 1) * sp;
  const yV = -Dz / 2;                                // front of the seat
  const yA = yV + Dz;                                // rear of the seat
  // back stile (sloping, innermost layer): its front face stays (with 10 mm play) behind the seat
  const frontFace = (z) => yA + 10 + (z - zRailTop) * tb;   // y of the front face of the back stile at height z
  const wh = wf / cb;                                // horizontal width of the sloping stile
  const nr = Math.max(1, Math.floor((p.backHeight - 40 + sp) / (wz + sp)));   // number of back boards
  const backTop = Hs + (40 / cb + nr * (wz + sp) - sp) * cb;   // stile flush with the top back board
  const zArm = Hs + 220;                             // underside of the armrest
  const yLegV = yV + 30;                            // front leg 30 mm back
  const yEnd = frontFace(zRailTop) + wh;            // rear of the rear leg = end of the seat rail
  const yLegA = yEnd - wf;                         // the rear leg is vertical, behind the seat
  const zStile = zRailBottomZ;                          // stile ends flush with the underside of the seat rail (no stub)
  const xStile = X - 3 * tf;                         // inside of the seat rail

  for (const s of [1, -1]) {
    b.begin('Side frame', 'front leg, rear leg, seat rail and back stile with carriage bolts');
    const xp = s > 0 ? xLeg : -X;                    // legs (outer layer)
    const hFront = p.armrest ? zArm : zRailTop;
    b.block({ name: p.armrest ? 'Front leg (with arm support)' : 'Front leg', section: p.frame, min: [xp, yLegV, 0], max: [xp + tf, yLegV + wf, hFront] });
    b.block({ name: p.armrest ? 'Rear leg (with arm support)' : 'Rear leg', section: p.frame, min: [xp, yLegA, 0], max: [xp + tf, yEnd, p.armrest ? zArm : Hs] });
    // seat rail on the inside of the legs
    const xr = s > 0 ? xRail : -xRail - tf;
    b.block({ name: 'Seat rail', section: p.frame, min: [xr, yLegV, zRailBottomZ], max: [xr + tf, yEnd, zRailTop] });
    // sloping stile on the inside of the seat rail (parallelogram in the YZ plane)
    const xs = s > 0 ? xStile : -xStile - tf;
    // underside horizontal, top square (flush with the top back board)
    const poly = [[xs, frontFace(zStile), zStile], [xs, frontFace(zStile) + wh, zStile], [xs, frontFace(backTop) + wf * cb, backTop - wf * sb], [xs, frontFace(backTop), backTop]];
    b.part({ name: 'Back stile', section: p.frame, poly, n: [1, 0, 0], as: norm([0, tb, 1]), length: (backTop - zStile) / cb, angleA: +(p.backAngle - 90).toFixed(1), angleB: 0, remark: 'bottom angled (horizontal when installed), top square' });
    // carriage bolts: head on the outside of the leg
    const xHead = s > 0 ? X : -X;
    const zMid = (zRailTop + zRailBottomZ) / 2;
    b.bolt({ pos: [xHead, yLegV + wf / 2, zMid], dir: [-s, 0, 0], clamp: 2 * tf, label: 'front leg–seat rail' });
    // a leg on one bolt turns front to back: two screws from the inside on the diagonal, the upper one clear of the corner cleat
    for (const [y, z] of [[yLegV + 24, zRailBottomZ + 22], [yLegV + wf - 20, zRailTop - 40]]) b.screw({ pos: [s * xRail, y, z], dir: [s, 0, 0], through: tf, receive: tf, insertion: 35, type: 'structuralScrew6', label: 'seat rail–front leg (from inside)' });
    // one bolt in the middle through rear leg, seat rail and stile; plus two structural screws on the diagonal from the inside
    // through all three, so the leg does not turn on its bolts (the stile ends flush with the underside of the rail)
    {
      // two bolts side by side (same height), within the overlap of stile and leg
      const lo = Math.max(yLegA, frontFace(zMid)) + 24, hi = Math.min(yEnd - 42, frontFace(zMid) + wh - 24);   // 42: ≥ 4·d from the end of the seat rail
      for (const yb of hi - lo >= 30 ? [lo, hi] : [(lo + hi) / 2]) b.bolt({ pos: [xHead, yb, zMid], dir: [-s, 0, 0], clamp: 3 * tf, label: 'rear leg–seat rail–back stile' });
      const xIn = s > 0 ? xStile : -xStile;
      const za = zRailBottomZ + 22, zb = zRailTop - 22;
      for (const [y, z] of [[Math.max(frontFace(za), yLegA) + 20, za], [Math.min(frontFace(zb) + wh, yEnd) - 26, zb]]) b.screw({ pos: [xIn, y, z], dir: [s, 0, 0], through: 2 * tf, receive: tf, insertion: 30, type: 'structuralScrew6', label: 'back stile–seat rail–rear leg (from inside)' });
    }
    b.end();
  }

  const k = { Dz, Hs, L, X, cb, nr, nz, backTop, sb, sp, tf, tz, frontFace, wf, wz, xLeg, xRail, xStile, yA, yEnd, yLegA, yLegV, yV, zArm, zRailBottomZ, zRailTop };
  Object.assign(k, longRails(b, p, k));
  seatBoards(b, p, k);
  Object.assign(k, backBoards(b, p, k));
  armrests(b, p, k);
  cushions(b, p, k);
  strengthAndInfo(b, p, k);
}

/** Matches length and seat depth to a row of standard cushions (with a yellow message when that changes something). */
function cushionSizes(b, p) {
  const { t: tf } = parseSize(p.frame), arm = p.armrest ? 2 * tf : 0;
  const n = Math.max(1, Math.round((p.length - arm - CUSHION.clearance) / CUSHION.b));
  const L = n * CUSHION.b + CUSHION.clearance + arm;
  const { w: wz } = parseSize(p.seatBoard), sp = p.gap;
  // seat at least as deep as the cushion (boards: whole numbers, see the bench builder below)
  let nz = Math.max(2, Math.round((p.seatDepth + sp) / (wz + sp)));
  while (nz * wz + (nz - 1) * sp < CUSHION.d + 5) nz++;
  const Dz = nz * wz + (nz - 1) * sp;
  const out = { ...p, length: L, seatDepth: Dz };
  if (Math.abs(L - p.length) > 1 || Math.abs(Dz - p.seatDepth) > (wz + sp) / 2) b.adjusted(`Matched to ${n} cushion${n > 1 ? 's' : ''} of 62 × 62 cm: length ${L} mm, seat depth ${Math.round(Dz)} mm.`);
  return out;
}

/** Long rails: front and rear, a low rail between the front legs, a middle rail in long benches. */
function longRails(b, p, k) {
  const { L, X, tf, frontFace, wf, xLeg, xRail, yLegV, zRailBottomZ, zRailTop } = k;
  const xi = xRail;                                   // inside of the seat rails
  const yLV = yLegV + wf;                             // front long rail right behind the front leg
  const yLA = frontFace(zRailBottomZ) - tf - 2;            // rear long rail just in front of the rear leg
  b.block({ name: 'Front long rail', section: p.frame, min: [-xi, yLV, zRailBottomZ], max: [xi, yLV + tf, zRailTop] });
  b.block({ name: 'Rear long rail', section: p.frame, min: [-xi, yLA, zRailBottomZ], max: [xi, yLA + tf, zRailTop] });
  for (const s of [1, -1]) for (const y of [yLV + tf / 2, yLA + tf / 2]) for (const dz of [-0.22, 0.22])
    b.screw({ pos: [s * (xi + tf), y, (zRailTop + zRailBottomZ) / 2 + dz * wf], dir: [-s, 0, 0], through: tf, receive: 80, type: 'structuralScrew6', label: 'seat rail–long rail' });
  // low rail between the front legs
  const zLayer = Math.min(120, zRailBottomZ - wf - 40);
  if (zLayer >= 40) {
  b.block({ name: 'Bottom rail', section: p.frame, min: [-xLeg, yLegV + (wf - tf) / 2, zLayer], max: [xLeg, yLegV + (wf + tf) / 2, zLayer + wf] });
  for (const s of [1, -1]) for (const dz of [-0.22, 0.22])
    b.screw({ pos: [s * X, yLegV + wf / 2, zLayer + wf / 2 + dz * wf], dir: [-s, 0, 0], through: tf, receive: 80, type: 'structuralScrew6', label: 'front leg–bottom rail' });
  }
  // middle rail under the seat in long benches
  const middle = L > 1400;
  if (middle) {
    b.block({ name: 'Seat middle rail', section: p.frame, min: [-tf / 2, yLV + tf, zRailBottomZ], max: [tf / 2, yLA, zRailTop] });
    for (const [y, d] of [[yLV, 1], [yLA + tf, -1]]) for (const dz of [-0.22, 0.22])
      b.screw({ pos: [0, y, (zRailTop + zRailBottomZ) / 2 + dz * wf], dir: [0, d, 0], through: tf, receive: yLA - yLV - tf, insertion: Math.min(80, yLA - yLV - tf - 8), type: 'structuralScrew6', label: 'long rail–middle rail' });
  }
  return { middle, yLA, yLV };
}

/** Seat boards on corner cleats against the seat rails. */
function seatBoards(b, p, k) {
  const { Hs, X, middle, nz, sp, tf, tz, wz, xRail, yLA, yLV, yLegV, yV, zRailTop } = k;
  const Xz = p.armrest ? X - tf : X;
  const AY = axes(b, { u: [0, 1, 0], v: [1, 0, 0] });   // u = y, v = x
  const battens = [];
  for (const s of [1, -1]) for (const [u0, u1] of [[yLegV, yLV], [yLV + tf, yLA]]) if (u1 - u0 >= 60)
    battens.push({ u0, u1, hb: cornerCleat(AY, { name: 'Seat rail corner cleat', u0, u1, v: s * xRail, side: -s, z: zRailTop, receive: tf, label: 'corner cleat–seat rail (+ glue)' }) });
  if (middle) battens.push({ u0: yLV + tf, u1: yLA, hb: cornerCleat(AY, { name: 'Middle rail corner cleat', u0: yLV + tf, u1: yLA, v: tf / 2, side: 1, z: zRailTop, receive: tf, label: 'corner cleat–middle rail (+ glue)' }) });
  // behind the rear long rail (between the back stiles): for the boards there
  const xA = xRail - tf - 2, bA = cornerCleat(axes(b), { name: 'Long rail corner cleat', u0: -xA, u1: xA, v: yLA + tf, side: 1, z: zRailTop, receive: tf, label: 'corner cleat–long rail (+ glue)' });
  for (let i = 0; i < nz; i++) {
    const y0 = yV + i * (wz + sp);
    b.block({ name: 'Seat board', visible: 'upper', section: p.seatBoard, min: [-Xz, y0, zRailTop], max: [Xz, y0 + wz, Hs] });
    // per cleat 2 screws under the board (1 with a narrow overlap)
    for (const { u0, u1, hb } of battens) {
      const a = Math.max(y0 + 8, u0 + 10), c = Math.min(y0 + wz - 8, u1 - 10);
      if (c < a) continue;
      for (const y of c - a >= 20 ? [a, c] : [(a + c) / 2]) hb.lower(y, { receive: tz, label: 'seat board–corner cleat (from below)' });
    }
    // over the cleat behind the long rail: 2 screws at the ends (and one in the middle of a long bench)
    const yb = yLA + tf + bA.b / 2;
    if (yb > y0 + 8 && yb < y0 + wz - 8) for (const x of middle ? [-xA + 30, 0 + 40, xA - 30] : [-xA + 30, xA - 30]) bA.lower(x, { receive: tz, label: 'seat board–corner cleat (from below)' });
  }
}

/** Back boards in the sloping plane, from behind through the corner cleat along the back stile. */
function backBoards(b, p, k) {
  const { Hs, X, cb, nr, backTop, sb, sp, tf, tz, frontFace, wz, xStile } = k;
  const d = [0, sb, cb];                                // up along the back
  const nFront = [0, -cb, sb];                           // normal to the front
  const sStart = 40 / cb;                         // start 40 mm above the seat
  const z0 = Hs;
  // corner cleat along the inside of each back stile, flush with its front (in the plane behind the boards)
  const AR = axes(b, { o: [0, frontFace(z0), z0], u: d, v: [1, 0, 0], w: nFront });   // u along the back, w to the front
  const sEnd = sStart + nr * (wz + sp) - sp;
  const backBattens = [1, -1].map((s) => cornerCleat(AR, { name: 'Back stile corner cleat', u0: sStart, u1: sEnd, v: s * xStile, side: -s, z: 0, receive: tf, label: 'corner cleat–back stile (+ glue)' }));
  for (let i = 0; i < nr; i++) {
    const sa = sStart + i * (wz + sp), sbE = sa + wz;
    const P = (s2, x) => [x, frontFace(z0) + s2 * d[1], z0 + s2 * d[2]];
    const Xr = p.armrest ? X - tf : X;              // with armrests: between the rear legs
    const poly = [P(sa, -Xr), P(sa, Xr), P(sbE, Xr), P(sbE, -Xr)].map((q) => [q[0], q[1] - tz * nFront[1] * 0, q[2]]);
    // the board lies in front of the plane: move the underside of the profile forward by the thickness
    const polyV = poly.map((q) => [q[0], q[1] + nFront[1] * tz, q[2] + nFront[2] * tz]);
    b.part({ name: 'Back board', visible: 'front', section: p.seatBoard, poly: polyV, n: [0, -nFront[1], -nFront[2]], as: [1, 0, 0], length: 2 * Xr });
    // from behind through the corner cleat on the inside of the stile (no screw head in front)
    for (const hb of backBattens) for (const f of wz >= 95 ? [-0.22, 0.22] : [0]) hb.lower((sa + sbE) / 2 + f * wz, { receive: tz, label: 'back board–corner cleat (from behind)' });
  }
  const backUpper = z0 + (sStart + nr * (wz + sp) - sp) * cb;
  if (backUpper > backTop + 1) b.message('error', 'Back boards stick out above the back stiles.');
  return { d, nFront, z0 };
}

/** Armrests. */
function armrests(b, p, k) {
  const { Hs, X, tf, wf, yEnd, yLegA, yLegV, zArm } = k;
  if (p.armrest) {
    const { t: ta, w: wa } = parseSize(p.armBoard);
    const yA0 = yLegV - 40, yA1 = yEnd + 30;
    for (const s of [1, -1]) {
      // inside of the armrest flush with the inside of the legs; it sticks out on the outside
      const x0 = s > 0 ? X - tf : -X + tf - wa;
      b.block({ name: 'Armrest', visible: 'upper', section: p.armBoard, chamfer: { direction: [0, -1, 0], size: 20 }, min: [x0, yA0, zArm], max: [x0 + wa, yA1, zArm + ta] });
      // under the overhanging armrest, on the outside of the leg: a knee brace 45 × 45 for a wide arm (screwed through the brace,
      // as on an Adirondack chair), a support with a bevelled underside for a narrow arm
      const ov = wa - tf;
      for (const y0 of [yLegV, yLegA]) {
        if (ov >= 80) {
          const r = ov - 10, yk = y0 + (wf - 45) / 2;
          knee(b, { name: 'Arm support', size: '45x45', corner: [s > 0 ? X : -X, yk, zArm], post: [0, 0, -1], beam: [s, 0, 0], r, n: [0, 1, 0], remark: 'both ends 45°, round the angled edge',
            fastening: { a: 32, k: 24, post: { receive: tf, insertion: 35, type: 'deckScrew', label: 'arm support–leg (through the arm support)' }, beam: { receive: ta, insertion: ta - 8, type: 'deckScrew', label: 'arm support–armrest (from below)' } } });
          continue;
        }
        // narrow arm: support from 45 × 70 with a bevelled underside (45°), not a square block
        const xP = s > 0 ? X : -X, yk = y0 + (wf - 45) / 2, Q = (dx, z) => [xP + s * dx, yk, z];
        const pts = [Q(0, zArm), Q(45, zArm), Q(45, zArm - 25), Q(0, zArm - 70)];
        b.part({ name: 'Arm support', section: '45x70', poly: s > 0 ? pts : [...pts].reverse(), n: [0, 1, 0], as: [0, 0, 1], length: 70, angleB: 45, remark: 'bottom 45° angled (from 70 to 25 mm), round the edges' });
        for (const dy of [12, 33]) {
          b.screw({ pos: [xP + s * 45, yk + dy, zArm - 13], dir: [-s, 0, 0], through: 45, receive: tf, insertion: 35, type: 'deckScrew', label: 'arm support–leg' });
          b.screw({ pos: [xP + s * 14, yk + dy, zArm - 56], dir: [0, 0, 1], through: 56, receive: ta, insertion: ta - 8, type: 'deckScrew', label: 'arm support–armrest (from below)' });
        }
      }
    }
    b.infoLine('Armrest', `${zArm + ta - Hs} mm above the seat`);
  }
}

/** Cushions (only in 3D and in the shopping list). */
function cushions(b, p, k) {
  const { Hs, X, cb, d, nFront, tf, tz, frontFace, yA, yV, z0 } = k;
  if (p.cushions === 'ikea') {
    const Xk = p.armrest ? X - tf : X, nK = Math.round((2 * Xk - CUSHION.clearance) / CUSHION.b);
    const zz = Hs, yKA = Math.min(yA, yV + CUSHION.d);
    for (let i = 0; i < nK; i++) {
      const x0 = -Xk + CUSHION.clearance / 2 + i * CUSHION.b + 3, x1 = x0 + CUSHION.b - 6;
      b.cladding({ name: 'Seat cushion', poly: [[x0, yV, zz], [x1, yV, zz], [x1, yKA, zz], [x0, yKA, zz]], n: [0, 0, 1], as: [1, 0, 0], t: CUSHION.h, colour: '#c9c1ad', kg: 1.5 });
      // back cushion against the back boards, above the seat cushion
      const sa = (CUSHION.h + 20) / cb, se = sa + CUSHION.backH;
      const Q = bevelledSurface([0, frontFace(z0), z0], d, nFront), R = (s2, x) => Q(s2, x, tz);
      b.cladding({ name: 'Back cushion', poly: [R(sa, x0), R(sa, x1), R(se, x1), R(se, x0)], n: nFront, as: [1, 0, 0], t: CUSHION.backT, colour: '#bfb7a2', kg: 1.0 });
    }
    b.article('ikea_seatCushion', nK, 'FRÖSÖN cover + DUVHOLMEN inner cushion');
    b.article('ikea_backCushion', nK, 'FRÖSÖN cover + DUVHOLMEN inner cushion');
    b.infoLine('Cushions', `${nK}× seat cushion 62 × 62 + ${nK}× back cushion 62 × 44 (IKEA FRÖSÖN/DUVHOLMEN)`);
  }
}

/** Strength, stability, sizes, info and steps. */
function strengthAndInfo(b, p, k) {
  const { Dz, Hs, L, X, cb, middle, nr, nz, backTop, sp, tf, tz, frontFace, wf, wz, xRail, xStile, yA, yEnd, yLegV, yV } = k;
  const field = middle ? xRail + tf / 2 : 2 * (xRail + tf / 2);
  b.bending({ name: 'Seat boards (1 person in the middle)', L: field, t: tz, w: wz, n: 2, P: 1000 });
  if (!p.armrest) b.bending({ name: 'Seat board end (person on the edge)', L: X - xRail - tf / 2, t: tz, w: wz, n: 2, P: 1000, kind: 'cantilever' });
  b.bending({ name: 'Back board (leaning back)', L: 2 * (xStile + tf / 2), t: tz, w: wz, n: 2, P: 400 });
  const yFoot = yEnd;                               // rear of the rear leg on the floor
  b.tilt({ name: 'leaning back (20 kg horizontally against the back, with a person of 80 kg)', P: 200, armLoad: backTop, armWeight: Math.max(1, yFoot), extraKg: 80, advice: 'Smaller back angle, lower back or deeper seat (rear legs further back).' });

  // ---- sizes ----
  const yMin = Math.min(yV, yLegV, p.armrest ? yLegV - 40 : yV), yMax = Math.max(frontFace(backTop) + wf * cb, yEnd + (p.armrest ? 30 : 0));
  b.size('front', [-X, 0, Hs], [X, 0, Hs], 'h', 'lower', 0);
  b.size('front', [-X, 0, 0], [-X, 0, Hs], 'v', 'left', 0);
  b.size('side', [0, yV, Hs], [0, yA, Hs], 'h', 'upper', 0);
  b.size('side', [0, yMin, 0], [0, yMax, 0], 'h', 'lower', 0);
  b.size('side', [0, yMax, 0], [0, yMax, backTop], 'v', 'right', 0);
  b.size('side', [0, yMax, 0], [0, yMax, Hs], 'v', 'right', 1);
  b.text('side', [0, frontFace(Hs) + 60, Hs + 90], `${p.backAngle}°`);

  b.infoLine('Outside dimension (L × D × H)', `${L} × ${Math.round(yMax - yMin)} × ${Math.round(backTop)} mm`);
  b.infoLine('Seats', `${Math.max(1, Math.floor(L / 550))}`);
  b.infoLine('Seat', `${nz} boards, ${Math.round(Dz)} mm deep · back ${nr} boards`);

  b.step('Cut all parts (cut-list). Back stiles: cut the bottom at the back angle (becomes horizontal), top square – cut one first, use it as a template for the others.');
  b.step('Make a frame for each side: front leg and vertical rear leg on the floor, seat rail on the inside, the angled back stile again inside against it. Check seat height and back angle and drill Ø11 for the carriage bolts (at the back through the leg, rail and back stile). Then drive two structural screws per leg from the inside, on the diagonal beside the bolts: on bolts alone the bench would lean to and fro.');
  b.step('Stand both side frames up and join them with the long rails front and back (2 structural screws per end) and the bottom rail between the front legs.' + (middle ? ' Place the middle rail under the seat.' : ''));
  b.step(`Glue and screw the corner cleats against the rails, tops flush, and screw the seat boards on from below through them (gap ${sp} mm, start at the front with an even overhang).`);
  b.step('Glue and screw the corner cleats against the back stiles and screw the back boards on from behind through them, from bottom to top, with spacers for the gap.');
  if (p.armrest) {
    const ovA = parseSize(p.armBoard).w - parseSize(p.frame).t;
    b.step(ovA >= 80
      ? 'For each leg cut an arm support from 45 × 45 (both ends 45°, round the angled edge) and screw it against the outside of the leg. Lay the armrest on it (inside flush with the legs) and screw it from below through the arm supports.'
      : 'For each leg cut an arm support from 45 × 70 with an angled bottom (45°) and screw it against the outside of the leg. Lay the armrest on it (inside flush with the legs) and screw it from below through the arm supports.');
  }
  b.step('Round over all edges, sand and finish. Retighten the bolts after a few weeks.');
}
