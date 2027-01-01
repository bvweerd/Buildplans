// Doors for sheds, storage and greenhouses (see the guards in CLAUDE.md):
//  - framedDoor:     upright boards with a frame of boards (stiles over the full height, rails between them, braces from
//                    corner to corner), screwed from the inside; T-hinges on every rail;
//  - framedPanelDoor: frame of battens (stiles, three rails, Z-braces) that takes the cladding (weatherboarding, multiwall
//                    sheet); the design adds butt hinges on the edge of the door stile.
// Both work in axes A (axes in basis.js): u along the width, v the depth (inwards), z up. Handle, latch and bolts differ per
// design and stay there; the block returns the sizes.
import { parseSize } from '../core/catalogue.js';
import { axes, distribution } from './basis.js';
import { brace } from './brace.js';
import { edgeRelief, slopedEdge, jambFrame, dripFlashing, masonry, GLASS, glazing } from './window.js';
import { partsFrom, shapesFrom } from '../core/model.js';
import { LAMBDA, uLayers, uWood, uWeighted, reportU, PSI } from './insulation.js';

/**
 * Framed door (Z door with frame): boards from v − t to v (t = thickness of `size`), the frame in front of them ('outside',
 * visible, v − 2t … v − t) or behind them ('inside', v … v + t).
 * u0/u1, z0/z1: the leaf (boards); planks: [[u0, u1], …] their distribution (the last one ripped if it is narrower)
 * frame extent in u and z: the leaf by default; 'inside' is often smaller, clear of stops and floor
 * ks: width of stiles and rails; above 1600 mm frame height there is a middle rail (three hinges)
 * hinge side: the brace runs from the bottom on the hinge side to the top on the lock side
 * hinge: T-hinges on every rail (long leaf over stile and rail); explanation for the shopping list
 * Returns { zK (bottom of every rail), ks, xi0, xi1 (inside of the stiles), yF (front face for hardware), yk }.
 */
export function framedDoor(A, {
  u0: xa, u1: xb, z0: zD0, z1: zD1, v: yv, size, boards, boardName = 'Door board', casing = 'outside',
  casingU = [xa, xb], casingZ = [zD0, zD1], ks = 95, hingeLeft = true, hinge = true, hingeExplanation = undefined,
}) {
  const b = A.b, { t, w } = parseSize(size), kInside = casing === 'inside', pl = boardName.toLowerCase();
  for (const [x0, x1] of boards) A.block(boardName, size, [x0, yv - t, zD0], [x1, yv, zD1], { rip: x1 - x0 < w - 0.01 ? x1 - x0 : undefined, ripCuts: 1 });
  const [kx0, kx1] = casingU, [kz0, kz1] = casingZ;
  const yk = kInside ? yv : yv - 2 * t, xi0 = kx0 + ks, xi1 = kx1 - ks, yF = kInside ? yv - t : yk;   // yF: front face for the hardware
  const yScrew = kInside ? yv + t : yv, what = kInside ? `frame–${pl} (from inside)` : `${pl}–frame (from inside)`;
  const tall = kz1 - kz0 > 1600;
  const zK = tall ? [kz0, Math.round((kz0 + kz1 - ks) / 2), kz1 - ks] : [kz0, kz1 - ks];
  const screw = (u, z, insertion, label) => b.screw({ pair: true, pos: A.p(u, yScrew, z), dir: A.d(0, -1, 0), through: t, receive: t, insertion, type: 'woodScrew', label });
  // fix the frame through every board: two screws per crossing where the board is wide enough
  const fixedThroughBoards = (lo0, hi0, zs) => {
    for (const [x0, x1] of boards) {
      const lo = Math.max(x0, lo0) + 12, hi = Math.min(x1, hi0) - 12;
      if (hi >= lo) for (const z of zs) for (const xm of hi - lo >= 30 ? [lo + 5, hi - 5] : [(lo + hi) / 2]) screw(xm, z, 13, what);
    }
  };
  for (const [x0, x1] of [[kx0, xi0], [xi1, kx1]]) {
    A.block('Door stile', size, [x0, yk, kz0], [x1, yk + t, kz1], { remark: 'frame: over the full height, round the edges' });
    const n = Math.max(2, Math.ceil((kz1 - kz0 - 200) / 450) + 1);
    fixedThroughBoards(x0, x1, Array.from({ length: n }, (_, i) => kz0 + 120 + (i * (kz1 - kz0 - 240)) / (n - 1)));
  }
  for (const z of zK) {
    A.block('Door rail', size, [xi0, yk, z], [xi1, yk + t, z + ks], { remark: 'frame: between the stiles, round the edges' });
    fixedThroughBoards(xi0, xi1, [z + ks / 2]);
  }
  // braces: each from the bottom on the hinge side to the top on the lock side (in compression), in the corners of the bay
  const xl = hingeLeft ? xi0 : xi1, xr = hingeLeft ? xi1 : xi0;
  for (let i = 0; i + 1 < zK.length; i++) {
    const z0 = zK[i] + ks, z1 = zK[i + 1];
    const { centre } = brace(A, { name: 'Door brace', size, u0: xl, v0: z0, u1: xr, v1: z1, surface: yk, remark: 'two saw cuts per end: along the rail and along the stile – fits exactly in the corner' });
    // from the inside through every board into the brace
    for (const [x0, x1] of boards) {
      const mg = Math.min(70, Math.abs(xr - xl) / 3), xm = Math.min(Math.max((x0 + x1) / 2, Math.min(xl, xr) + mg), Math.max(xl, xr) - mg), zc = centre(xm);
      if (xm > x0 + 10 && xm < x1 - 10) for (const dz of [-22, 22]) b.screw({ pos: A.p(xm, yScrew, zc + dz), dir: A.d(0, -1, 0), through: t, receive: t, insertion: kInside ? 13 : 16, type: 'woodScrew', label: kInside ? `brace–${pl} (from inside)` : `${pl}–brace (from inside)` });
    }
  }
  // T-hinges on every rail: long leaf over stile and rail, short leaf on the fixed stile next to the door
  if (hinge) {
    const xe = kInside ? (hingeLeft ? xa : xb) : hingeLeft ? kx0 : kx1, sgn = hingeLeft ? 1 : -1;
    for (const z of zK) b.hardware({ id: 'teeHinge', pos: A.p(xe + sgn * 150, yF, z + ks / 2), n: A.d(0, -1, 0), as: A.d(1, 0, 0), hingeAxis: A.d(0, 0, 1), pin: A.p(xe, yF, z + ks / 2), size: [300, 40, 3], label: 'T-hinge', explanation: hingeExplanation ?? (tall ? 'on the three rails, on stile or intermediate stile' : 'on the rails, on stile or intermediate stile') });
  }
  return { zK, ks, xi0, xi1, yF, yk, tall };
}

/**
 * Door frame of battens: stiles over the full height, three rails between them (bottom, middle, top) with two screws + glue
 * per crossing, and in every bay a Z-brace from the bottom on the hinge side to the top on the lock side, with two screws
 * through the stile at both ends (halfway the contact face, also with a flat brace). The design adds the cladding.
 * u0/u1, z0/z1: the leaf; v: back of the frame (it lies from v to v + t); size: '45x70' …
 * screws(i): heights of the two screws in rail i from its middle, for a hinge bolted there (default: side by side in the middle).
 * Returns { rails: [[z0, z1], …], w (width of stile/rail), t } (the hinges belong at the height of the rails).
 */
export function framedPanelDoor(A, { u0: ua, u1: ub, z0, z1, v = 0, size, hingeLeft = true, screws = undefined }) {
  const b = A.b, { t, w } = parseSize(size), db = ub - ua, vm = v + t / 2;
  for (const [a, c] of [[ua, ua + w], [ub - w, ub]]) A.block('Door stile', size, [a, v, z0], [c, v + t, z1]);
  const zm = Math.round((z0 + z1) / 2 - w / 2);
  const rails = [[z0, z0 + w], [zm, zm + w], [z1 - w, z1]];
  for (const [i, [a, c]] of rails.entries()) {
    A.block('Door rail', size, [ua + w, v, a], [ub - w, v + t, c], { remark: 'over the full width between the door stiles' });
    for (const [s, d] of [[ua, 1], [ub, -1]]) for (const dz of screws?.(i) ?? [null]) b.screw({ pair: dz === null, pos: A.p(s, vm, (a + c) / 2 + (dz ?? 0)), dir: A.d(d, 0, 0), through: w, receive: db - 2 * w, insertion: 60, type: 'structuralScrew6', label: 'door stile–door rail (+ glue)' });
    b.glue(2);
  }
  const xl = hingeLeft ? ua + w : ub - w, xr = hingeLeft ? ub - w : ua + w;
  for (let j = 0; j + 1 < rails.length; j++) {
    brace(A, { name: 'Door brace', size, u0: xl, v0: rails[j][1], u1: xr, v1: rails[j + 1][0], surface: v });
    // the brace bears on the stile over (w/2)/cos φ above the rail: the screw in the middle of that
    const phi = Math.atan2(rails[j + 1][0] - rails[j][1], Math.abs(xr - xl)), dz = (w / 4) / Math.cos(phi);
    const zc1 = rails[j][1] + dz, zc2 = rails[j + 1][0] - dz;
    b.screw({ pair: true, pos: A.p(hingeLeft ? ua : ub, vm, zc1), dir: A.d(hingeLeft ? 1 : -1, 0, 0), through: w, receive: 60, insertion: 50, type: 'structuralScrew6', label: 'door stile–brace' });
    b.screw({ pair: true, pos: A.p(hingeLeft ? ub : ua, vm, zc2), dir: A.d(hingeLeft ? -1 : 1, 0, 0), through: w, receive: 60, insertion: 50, type: 'structuralScrew6', label: 'door stile–brace' });
  }
  return { rails, w, t };
}


/**
 * Greenhouse door (greenhouse, polytunnel): 45 × 70 door frame with Z-braces in the end gable (plane x = xOutside, outside
 * towards nx = ±1), cladding on the inside of the frame so the timber stays flat outside for hinges, handle and latch.
 * Butt hinges on the edge of the door stile (counter leaf on the gable's door post), hinge axis outside.
 * dl: left side of the doorway (y); door width; z0/z1: bottom and top of the leaf
 * cladding: { name, t, colour, seeThrough, mesh, side } – multiwall sheet, film, net …; side: words for where it goes
 * Returns { ua, ub, rails }.
 */
export function greenhouseDoor(b, { xOutside, nx, dl, doorTop, z0, z1, cladding, clamp = null, name = 'Greenhouse door' }) {
  const A = axes(b, { o: [xOutside, 0, 0], u: [0, 1, 0], v: [-nx, 0, 0] });   // v = inwards
  const ua = dl + 1, ub = ua + doorTop;                                      // gap 1 mm at the hinge side, 3 mm at the lock side
  b.begin(`${name} ${doorTop} × ${Math.round(z1 - z0)}`, `frame 45 × 70 with Z-braces, ${cladding.wording} ${cladding.side ?? 'on the outside of the frame'}`);
  const { rails } = framedPanelDoor(A, { u0: ua, u1: ub, z0, z1, v: 0, size: '45x70', hingeLeft: true });
  // cladding on the inside of the door frame: outside the timber stays flat (hinges, handle, latch)
  const xIn = xOutside - nx * 45;
  b.cladding({ name: cladding.name, poly: [[xIn, ua, z0], [xIn, ub, z0], [xIn, ub, z1], [xIn, ua, z1]], n: [-nx, 0, 0], as: [0, 1, 0], t: cladding.t, colour: cladding.colour, seeThrough: cladding.seeThrough, mesh: cladding.mesh, kg: ((ub - ua) * (z1 - z0) * (cladding.kgM2 ?? 2.7)) / 1e6 });
  // butt hinges on the edge of the door stile (counter leaf on the gable's door post), hinge axis on the outside
  for (const [r0, r1] of rails) b.hardware({ id: 'exteriorHinge', pos: A.p(ua, 22.5, (r0 + r1) / 2), n: A.d(-1, 0, 0), as: A.d(0, 0, 1), hingeAxis: [0, 0, 1], pin: A.p(ua, 0, (r0 + r1) / 2), size: [100, 40, 3], label: 'lift-off hinge (door hinge)', explanation: 'on the edge of the door stile, at the height of the door rails; striking leaf on the gable door post' });
  b.hardware({ id: 'pullHandle', pos: A.p(ub - 35, 0, 1000), n: A.d(0, -1, 0), as: A.d(0, 0, 1), size: [150, 25, 4], label: 'door handle' });
  b.hardware({ id: 'hasp', pos: A.p(ub + 1.5, 0, 1150), n: A.d(0, -1, 0), as: A.d(1, 0, 0), size: [110, 35, 4], label: 'hasp', explanation: 'with hook or padlock, on door stile and gable door post' });
  clamp?.({ ua, ub, z0, z1, xIn });                     // e.g. clamping laths over film (polytunnel)
  b.end();
  return { ua, ub, rails };
}

// ---------- doors with a frame (inside door, outside door; also built into the garden house) ----------

/** Stile-and-rail door leaf between x0..x1, z0..z1, front at y0, 45 thick. */
export function doorLeaf(b, { x0, x1, z0, z1, y0, glass, outside, also }) {
  const asm = b.begin('Door leaf', 'frame-and-panel door 45 mm: dowels + glue, panels between beads');
  const xs0 = x0 + 95, xs1 = x1 - 95;                       // inside of the stiles
  for (const [a, c] of [[x0, xs0], [xs1, x1]]) b.block({ name: 'Door stile', role: 'stileFrame', section: '45x95', groups: ['joinery'], min: [a, y0, z0], max: [c, y0 + 45, z1] });
  const zLower = [z0, z0 + 145], zMid = [Math.max(z0 + 600, 1000 - (outside ? 0 : 0) - 60), 0]; zMid[1] = zMid[0] + 120;
  const zUpper = [z1 - 95, z1];
  for (const [name, [za, zc], m] of [['Bottom rail', zLower, '45x145'], ['Middle rail', zMid, '45x120'], ['Top rail', zUpper, '45x95']]) {
    b.block({ name, role: 'stileFrame', section: m, groups: ['joinery'], min: [xs0, y0, za], max: [xs1, y0 + 45, zc] });
    // 2 blind dowels Ø10 per end (50 into the rail, 40 into the stile)
    for (const [xe, dir] of [[xs0 + 50, -1], [xs1 - 50, 1]]) for (const f of [0.3, 0.7]) b.hole({ pos: [xe, y0 + 22.5, za + f * (zc - za)], dir: [dir, 0, 0], d: 10, L: 90, label: 'dowel Ø10 × 90 + glue' });
    b.glue(2);
  }
  b.article('woodDowel', 12, 'door leaf');
  // panels: glued boards 15 × 95 (upright) in the middle, laths 15 × 27 on both sides
  for (const [za, zc, isGlass] of [[zLower[1], zMid[0], false], [zMid[1], zUpper[0], glass]]) {
    if (isGlass) {
      b.cladding({ name: 'Glass 4 mm', role: 'glass', poly: [[xs0 + 3, y0 + 20.5, za + 3], [xs1 - 3, y0 + 20.5, za + 3], [xs1 - 3, y0 + 20.5, zc - 3], [xs0 + 3, y0 + 20.5, zc - 3]], n: [0, 1, 0], as: [1, 0, 0], t: 4, colour: '#a9cfe0', kg: ((xs1 - xs0) * (zc - za) * 4 * 2.5) / 1e6 });
      b.article(outside ? 'insulatedGlass' : 'singleGlazing', Math.ceil(((xs1 - xs0) * (zc - za)) / 1e5) / 10, 'glass in the upper panel');
    } else {
      for (const q of distribution(xs0 + 5, xs1 - 5, 95, 0, 'full')) b.block({ name: 'Panel board', section: '15x95', groups: ['planed'], glued: true, rip: q.rip, ripCuts: q.rip ? 1 : 0, min: [q.a0, y0 + 15, za + 5], max: [q.a1, y0 + 30, zc - 5], remark: 'glued panel, floating between the beads with 5 mm play all round (do not glue: wood moves)' });
    }
    for (const yl of [y0, y0 + 30]) {
      const L = (name, min, max, hole) => { b.block({ name, section: '15x27', groups: ['planed'], min, max }); b.hole(hole); };
      L('Panel bead', [xs0, yl, za], [xs0 + 27, yl + 15, zc], { pos: [xs0 + 27, yl + 7.5, (za + zc) / 2], dir: [-1, 0, 0], d: 1.6, L: 45, label: 'finishing nail + glue (bead to stile)' });
      L('Panel bead', [xs1 - 27, yl, za], [xs1, yl + 15, zc], { pos: [xs1 - 27, yl + 7.5, (za + zc) / 2], dir: [1, 0, 0], d: 1.6, L: 45, label: 'finishing nail + glue (bead to stile)' });
      L('Panel bead', [xs0 + 27, yl, za], [xs1 - 27, yl + 15, za + 27], { pos: [(xs0 + xs1) / 2, yl + 7.5, za + 27], dir: [0, 0, -1], d: 1.6, L: 45, label: 'finishing nail + glue (bead to rail)' });
      L('Panel bead', [xs0 + 27, yl, zc - 27], [xs1 - 27, yl + 15, zc], { pos: [(xs0 + xs1) / 2, yl + 7.5, zc - 27], dir: [0, 0, 1], d: 1.6, L: 45, label: 'finishing nail + glue (bead to rail)' });
    }
    b.glue(4);
  }
  also?.();
  b.end();
  return { zMid, asm };
}

/**
 * Flush inside door 40 mm: frame 34 × 70, lock block, hardboard 3 mm glued on both sides. Filling: ribs 34 × 35 every
 * ≤ 200 mm, or EPS/PIR 30 mm between ribs every ≤ 600 mm, glued with foaming PU adhesive (fills the 2 mm on each side).
 * No honeycomb needed.
 */
export const FILLING = {
  ribs: { name: 'ribs every 200 mm', hole: 200 },
  eps: { name: 'EPS insulation S80 30 mm', hole: 600, article: 'eps30', colour: '#f4f4f0', kg: 20 },
  pir: { name: 'PIR insulation 30 mm', hole: 600, article: 'pir30', colour: '#e9e3b8', kg: 32 },
};
function doorSurface(b, { x0, x1, z0, z1, y0, lockSide, filling = 'ribs', also }) {
  const V = FILLING[filling] ?? FILLING.ribs, foam = !!V.article;
  const asm = b.begin('Door leaf (flush)', foam
    ? `frame 34 × 70, ribs every ≤ 600 mm, ${V.name} with PU glue, lock block, hardboard 3 mm glued on both sides`
    : 'frame 34 × 70 with ribs (max. 200 mm apart) and lock block, hardboard 3 mm glued on both sides');
  const yf = y0 + 3;                                       // frame between the sheets
  const L = (name, a, c, za, zc, extra = {}) => b.block({ name, role: 'stileFrame', section: '34x70', groups: ['structural'], min: [a, yf, za], max: [c, yf + 34, zc], ...extra });
  L('Door stile', x0, x0 + 70, z0, z1); L('Door stile', x1 - 70, x1, z0, z1);
  // bottom and top rail 34 × 70; between them ribs 34 × 35 (34 × 70 sawn in two) with at most 200 mm between them, so the
  // hardboard dents nowhere – without honeycomb filling
  const lockZone = [930 - 150, 1050 + 150];
  L('Bottom rail', x0 + 70, x1 - 70, z0, z0 + 70); L('Top rail', x0 + 70, x1 - 70, z1 - 70, z1);
  for (const [z, dir] of [[z0, 0], [z1 - 70, 0]]) for (const [xe, d] of [[x0 + 70 + 30, -1], [x1 - 70 - 30, 1]]) b.hole({ pos: [xe, yf + 17, z + 35 + dir], dir: [d, 0, 0], d: 8, L: 60, label: 'dowel Ø8 + glue' });
  const free0 = z0 + 70, free1 = z1 - 70, nR = Math.max(0, Math.ceil((free1 - free0 - V.hole) / (V.hole + 35)));
  const railZ = [[z0, free0]];
  const betw = (free1 - free0 - nR * 35) / (nR + 1);
  for (let i = 0; i < nR; i++) {
    const z = free0 + betw + i * (betw + 35);
    // at the lock the rib stops against the lock block (70 wide next to the lock stile)
    const atLock = z + 35 > lockZone[0] && z < lockZone[1];
    const ra = x0 + 70 + (atLock && lockSide < 0 ? 70 : 0), rc = x1 - 70 - (atLock && lockSide > 0 ? 70 : 0);
    railZ.push([z, z + 35]);
    L('Rib', ra, rc, z, z + 35, { rip: 35, ripCuts: 1, remark: '34 × 70 ripped in half lengthwise' });
    for (const [xe, d] of [[ra + 25, -1], [rc - 25, 1]]) b.hole({ pos: [xe, yf + 17, z + 17.5], dir: [d, 0, 0], d: 3, L: 25 + 35, label: 'rib: 1 screw 3.5 × 60 through the stile + glue' });
  }
  void lockZone;
  // lock block next to the lock stile (to let in the lock)
  const xs = lockSide > 0 ? x1 - 70 - 70 : x0 + 70, zMid = [930, 1050];
  L('Lock block', xs, xs + 70, zMid[0] - 150, zMid[1] + 150, { remark: 'rout the lock in here' });
  b.hole({ pos: [xs + 35, yf + 17, zMid[0] - 150 + 20], dir: [0, 0, 1], d: 8, L: 1, label: 'lock block: glue on both skins' });
  if (foam) {
    // foam in every bay between the rails/ribs, narrower next to the lock block
    railZ.push([free1, z1]);
    let m2 = 0;
    const block = (a, c, za, zc) => {
      if (c - a < 5 || zc - za < 5) return;
      b.cladding({ name: `Filling ${V.name}`, poly: [[a, yf + 2, za], [c, yf + 2, za], [c, yf + 2, zc], [a, yf + 2, zc]], n: [0, 1, 0], as: [1, 0, 0], t: 30, colour: V.colour, kg: (c - a) * (zc - za) * 30 * V.kg * 1e-9 });
      m2 += ((c - a) * (zc - za)) / 1e6;
    };
    const k0 = zMid[0] - 150, k1 = zMid[1] + 150, xa = x0 + 70, xc = x1 - 70;
    const ka = lockSide > 0 ? xc - 70 : xa + 70, kc = lockSide > 0 ? xc : xa;   // free side next to the lock block
    for (let i = 0; i + 1 < railZ.length; i++) {
      const za = railZ[i][1], zc = railZ[i + 1][0];
      const parts = [[za, Math.min(zc, k0), false], [Math.max(za, k0), Math.min(zc, k1), true], [Math.max(za, k1), zc, false]];
      for (const [p, q, besideCleat] of parts) if (q - p > 1) {
        if (!besideCleat) block(xa, xc, p, q);
        else if (lockSide > 0) block(xa, ka, p, q); else block(kc + 70, xc, p, q);
      }
    }
    b.article(V.article, Math.ceil(m2 * 1.15 * 10) / 10, 'flush door panel (sheet 1200 × 600, with cutting waste)');
    b.article('puGlue', 1, 'expanding PU adhesive: foam boards on the hardboard');
  }
  for (const yb of [y0, y0 + 37]) { const d = b.sheet({ name: 'Door skin', role: 'sheathing', kind: 'hardFibreboard', thickness: 3, min: [x0, yb, z0], max: [x1, yb + 3, z1] }); if (d) d.glued = true; }
  b.glueSeamLine([x0, y0 + 3, z0], [x0, y0 + 3, z1]); b.glueSeamLine([x1, y0 + 37, z0], [x1, y0 + 37, z1]);
  b.glue(6);
  b.article('woodDowel', 8, 'flush door frame');
  also?.();
  b.end();
  return { zMid, asm };
}

/**
 * Insulated outside door 79 mm: frame 45 × 95 with PIR 45, outside upright boards 22 × 95 (screwed from the inside through
 * the frame), inside plywood 12 mm; optional double or triple glazing in the top bay.
 */
function doorInsulated(b, { x0, x1, z0, z1, y0, glass, lockSide, also }) {
  const asm = b.begin('Door leaf (insulated)', 'frame 45 × 95 + PIR, boards outside, plywood inside; glass between glazing beads');
  const yf = y0 + 22, yb = yf + 45;                        // boards | frame | plywood
  const L = (name, a, c, za, zc) => b.block({ name, role: 'stileFrame', section: '45x95', groups: ['joinery'], min: [a, yf, za], max: [c, yf + 45, zc] });
  const xs0 = x0 + 95, xs1 = x1 - 95;
  // the lock edge slopes back towards the inside, otherwise the inner corner jams in the frame when the door turns
  const back = edgeRelief(x1 - x0, 79), yA = (22 * back) / 79, slope = (45 * back) / 79, e = lockSide > 0 ? x1 : x0;
  for (const [a, c] of [[x0, xs0], [xs1, x1]]) {
    if (!back || (a !== e && c !== e)) { L('Door stile', a, c, z0, z1); continue; }
    const q = (x) => (x === e ? x - lockSide * yA : x), poly = [[q(a), yf, z0], [q(c), yf, z0], [q(c), yf, z1], [q(a), yf, z1]];
    b.part({ name: 'Door stile', role: 'stileFrame', section: '45x95', w: 95, groups: ['joinery'], poly, n: [0, 1, 0], as: [0, 0, 1], translate: slopedEdge(poly, 0, q(e), -lockSide, slope), remark: `lock edge of the finished leaf planed off ${back} mm towards the inside` });
  }
  const zMid = [Math.max(z0 + 700, 940), 0]; zMid[1] = zMid[0] + 95;
  const rails = [[z0, z0 + 95, 'Bottom rail'], [zMid[0], zMid[1], 'Middle rail'], [z1 - 95, z1, 'Top rail']];
  for (const [za, zc, name] of rails) {
    L(name, xs0, xs1, za, zc);
    for (const [xe, dir] of [[xs0 + 40, -1], [xs1 - 40, 1]]) for (const dz of [-30, 30]) b.hole({ pos: [xe, yf + 22.5, (za + zc) / 2 + dz], dir: [dir, 0, 0], d: 10, L: 85, label: 'dowel Ø10 + glue' });
    b.glue(2);
  }
  // opening for glass (top bay) or insulation
  const having = glass && glass !== 'none', ox0 = xs0, ox1 = xs1, oz0 = zMid[1], oz1 = z1 - 95;
  const bay = (za, zc) => b.cladding({ name: 'Insulation PIR 45', poly: [[xs0, yf, za], [xs1, yf, za], [xs1, yf, zc], [xs0, yf, zc]], n: [0, 1, 0], as: [1, 0, 0], t: 45, colour: '#e9e3b8', kg: ((xs1 - xs0) * (zc - za) * 45 * 3e-8) });
  bay(z0 + 95, zMid[0]); if (!having) bay(oz0, oz1);
  b.article('pir45', Math.ceil(((xs1 - xs0) * ((zMid[0] - z0 - 95) + (having ? 0 : oz1 - oz0))) / 1e5) / 10, 'insulation in the door leaf');
  // outer boards (upright, tongue and groove), sawn around the glass opening
  for (const q of distribution(x0, x1, 95, 0, 'full')) {
    const P = (a, c, za, zc) => {
      const d = b.block({ name: 'Outer door board', section: '22x95', groups: ['panel'], rip: c - a < 94.99 ? c - a : undefined, ripCuts: 1, min: [a, y0, za], max: [c, y0 + 22, zc], remark: 'tongue and groove, bottom angled (drip edge)' });
      const xm = (a + c) / 2, byDowel = Math.min(Math.abs(xm - xs0), Math.abs(xm - xs1)) < 50;   // between the two dowels there
      for (const [zr0, zr1] of rails.map(([za2, zc2]) => [za2, zc2])) if (zr0 >= za - 1 && zr1 <= zc + 1) for (const dz of byDowel ? [-15, 15] : [-25, 25]) b.screw({ fromRear: true, pos: [xm, y0, (zr0 + zr1) / 2 + dz], dir: [0, 1, 0], through: 22, receive: 45, insertion: 30, type: 'woodScrew', label: 'door board–frame (from inside)' });
      return d;
    };
    if (!having || q.a1 <= ox0 || q.a0 >= ox1) P(q.a0, q.a1, z0, z1);
    else {
      if (q.a0 < ox0) P(q.a0, ox0, z0, z1);
      if (q.a1 > ox1) P(ox1, q.a1, z0, z1);
      const a = Math.max(q.a0, ox0), c = Math.min(q.a1, ox1);
      if (c - a > 5) { P(a, c, z0, oz0); P(a, c, oz1, z1); }
    }
  }
  // inside: plywood 9 mm, around the glass opening
  const ply = (a, c, za, zc) => { const d = b.sheet({ name: 'Inner skin', role: 'sheathing', kind: 'plywood', thickness: 12, min: [a, yb, za], max: [c, yb + 12, zc] }); if (d) d.glued = true; b.glueSeamLine([a, yb, za], [c, yb, za]); };
  const p0 = lockSide < 0 ? x0 + back : x0, p1 = lockSide > 0 ? x1 - back : x1;
  if (!having) ply(p0, p1, z0, z1);
  else { ply(p0, p1, z0, oz0); ply(p0, p1, oz1, z1); ply(p0, ox0, oz0, oz1); ply(ox1, p1, oz0, oz1); }
  b.glue(2);
  if (having) b.article(GLASS[glass].article, Math.ceil(((ox1 - ox0) * (oz1 - oz0)) / 1e5) / 10, 'glass in the upper panel of the door');
  if (having) glazing(b, { gx0: ox0, gx1: ox1, gz0: oz0, gz1: oz1, y0, deep: 79, glass });
  b.article('woodDowel', 12, 'exterior door frame');
  also?.();
  b.end();
  return { zMid, asm };
}

/**
 * Insulation value of an outside door: leaf (frame, filling and glass, areas from the parts of the leaf), frame all round
 * (heat through the wall thickness) and the gap between leaf and frame (draught strip).
 */
function doorU(b, { topAsm, type, filling, glass, x0, x1, z0, z1, B, Hk, D }) {
  const surface = (d) => { const P = [...d.lower, ...d.upper]; const xs = P.map((q) => q[0]), zs = P.map((q) => q[2]); return [Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)]; };
  const Ab = ((x1 - x0) * (z1 - z0)) / 1e6;
  const woodA = partsFrom(b, topAsm).filter((d) => d.role === 'stileFrame').reduce((t, d) => { const [w, h] = surface(d); return t + (w * h) / 1e6; }, 0);
  const glasses = shapesFrom(b, topAsm).filter((d) => d.role === 'glass').map(surface);
  const glassA = glasses.reduce((t, [w, h]) => t + (w * h) / 1e6, 0), glassL = glasses.reduce((t, [w, h]) => t + (2 * (w + h)) / 1000, 0);
  const { wood, pir, eps, multiplex, hardboard, pu } = LAMBDA;
  const [uFill, uWindow, fillName] = type === 'insulated' ? [uLayers([[22, wood], [45, pir], [12, multiplex]]), uWood(79), 'PIR filling']
    : type === 'surface' ? [uLayers(filling === 'pir' ? [[3, hardboard], [30, pir], [4, pu], [3, hardboard]] : filling === 'eps' ? [[3, hardboard], [30, eps], [4, pu], [3, hardboard]] : [[3, hardboard], { R: 0.18 }, [3, hardboard]]), uWood(40), filling === 'ribs' ? 'airGap' : `${filling.toUpperCase()}-filling`]
      : [uLayers([[15, wood]]), uWood(45), 'panel 15 mm'];
  const ug = glass && GLASS[glass] ? GLASS[glass].ug : GLASS.double.ug, uK = uWood(D, 1.1);
  const { U } = uWeighted([{ name: 'door frame', A: (B * Hk) / 1e6 - Ab, U: uK }, { name: 'frame', A: woodA, U: uWindow }, { name: 'panel', A: Ab - woodA - glassA, U: uFill }, { name: 'glass', A: glassA, U: ug }],
    [{ l: (2 * (x1 - x0 + z1 - z0)) / 1000, psi: PSI.chink }, { l: glassL, psi: PSI.glassEdge }]);
  reportU(b, { what: 'door', U, parts: [['frame Uf', uK], ['stile frame', uWindow], [fillName, uFill], ...(glassA > 0 ? [['glass Ug', ug]] : [])] });
}

/**
 * Door with frame (frame, leaf, hardware). loose = true: a design of its own (wall, sizes, info, steps); loose = false:
 * built into a larger design (garden house), put in place through translated().
 */
export function buildDoor(p, b, { outside, loose = true }) {
    // modul = hole in the wall (hålmått); frame 20 narrower (10 mm joint left and right) and 10 lower (joint at the top)
    const B = +p.modulB * 100 - 20, Hk = +p.modulH * 100 - 10, D = +p.masonry;
    const tr = outside ? { name: 'Threshold', h: 30, fall: 8 } : null;
    const type = p.doorType ?? (outside ? 'insulated' : 'panel'), thickness = type === 'insulated' ? 79 : type === 'surface' ? 40 : 45;
    const stopY = -D / 2 + thickness;                      // leaf flush with the front of the frame
    if (loose) masonry(b, { D, opening: [+p.modulB * 100, 0, +p.modulH * 100] });
    // frame screws + wedge pairs: hinge side at the hinges, lock side at the top, at the strike plate and at the bottom
    const skK = p.swing === 'right' ? 1 : -1, zT0 = Hk - 45, zB0 = tr ? tr.h + 5 : 10;
    const screwZ = { [skK]: [zT0 - 3 - 200, (zB0 + zT0) / 2 + 100, zB0 + 200], [-skK]: [zT0 - 150, 960, 200] };
    const { xi, zBin, zTop, finish } = jambFrame(b, { B, Hk, D, sill: tr, stopY, architraves: p.architraves, screwZ });
    const x0 = -xi + 3, x1 = xi - 3, z0 = (outside ? zBin + 5 : 10), z1 = zTop - 3;
    const sk0 = p.swing === 'right' ? 1 : -1;
    // rain bar at the bottom of the outside of the leaf: turns with it
    const also = outside ? () => {
      b.block({ name: 'Weather bar', section: '21x43', groups: ['planed'], min: [x0 + 20, -D / 2 - 21, z0 + 8], max: [x1 - 20, -D / 2, z0 + 51], chamfer: { direction: [0, -1, 1], size: 12 }, remark: 'top planed at an angle, underside drip groove' });
      b.hole({ pos: [0, -D / 2 - 21, z0 + 30], dir: [0, 1, 0], d: 1.6, L: 21 + 25, label: 'stainless screw 3.5 × 45 + glue (weather bar)' });
    } : undefined;
    const { zMid, asm: topAsm } = type === 'surface' ? doorSurface(b, { x0, x1, z0, z1, y0: -D / 2, lockSide: -sk0, filling: p.filling, also })
      : type === 'insulated' ? doorInsulated(b, { x0, x1, z0, z1, y0: -D / 2, glass: p.glassDoor, lockSide: -sk0, also })
        : doorLeaf(b, { x0, x1, z0, z1, y0: -D / 2, glass: outside ? false : p.glass, outside, also });
    if (outside) doorU(b, { topAsm, type, filling: p.filling, glass: p.glassDoor, x0, x1, z0, z1, B, Hk, D });
    // hardware: 3 hinges on the hinge side, lock + lever at ± 1000 mm on the other side
    const sk = p.swing === 'right' ? 1 : -1;
    // hinges on the edge of the leaf (in the gap with the frame), axis on the face it opens to: 200 mm from top and bottom + middle
    for (const z of [z1 - 200, (z0 + z1) / 2 + 100, z0 + 200]) b.hardware({ id: 'exteriorHinge', leafId: topAsm, pos: [sk > 0 ? x1 : x0, -D / 2 + 16, z], hingeAxis: [0, 0, 1], pin: [sk > 0 ? x1 : x0, -D / 2, z], group: 'door', n: [sk, 0, 0], as: [0, 0, 1], size: [100, 30, 3], label: 'door hinge', explanation: 'hinges 200 mm from top and bottom + middle' });
    // mortise lock (låshus/låskista) as a cassette in the lock edge of the leaf, backset 50 mm
    const zk = (zMid[0] + zMid[1]) / 2, xe = -sk * x1, xk = -sk * (x1 - 50), ym = -D / 2 + thickness / 2;
    const lot = outside ? 'rimLock' : 'mortiseLock', zc = zk - 45;   // cassette 180 high: 45 above the lever, 135 below
    b.hole({ pos: [xe, ym, zc], dir: [sk, 0, 0], d: 16, L: 82, label: 'lock mortise 180 × 16, 82 deep: drill a row of holes Ø16 and chisel out; let in faceplate 235 × 24 × 3' });
    b.hardware({ id: lot, count: 0, shape: false, pos: [xe + sk * 3, ym, zc], n: [sk, 0, 0], as: [0, 0, 1], size: [180, 16, 77], colour: '#8a8a8a', label: 'lock mortise 180 × 16, 82 deep (mortise case)', explanation: 'lock case in the mortise' });
    b.hardware({ id: lot, count: 0, shape: false, pos: [xe + sk * 3, ym, zc], n: [-sk, 0, 0], as: [0, 0, 1], size: [235, 24, 3], colour: '#b8b8b8', label: 'lock faceplate 235 × 24, 3 mm let in', explanation: 'front plate let in 3 mm' });
    b.hole({ pos: [xk, -D / 2, zk], dir: [0, 1, 0], d: 20, L: thickness, label: 'hole Ø20 for the handle spindle (through the lock case)' });
    if (outside) b.hole({ pos: [xk, -D / 2, zk - 72], dir: [0, 1, 0], d: 22, L: thickness, label: 'hole for the euro cylinder (Ø22 + slot), centre 72 below the handle' });
    b.hardware({ id: lot, pos: [xk + sk * 8, -D / 2, zk - 24], n: [0, -1, 0], as: [0, 0, 1], size: [200, 45, 8], label: 'handle + long backplate', explanation: outside ? 'lock case (låskista) + cylinder + handle, handle at ± 1000 mm' : 'lock case (låshus) + handle, handle at ± 1000 mm' });
    b.hardware({ id: lot, pos: [xk + sk * 8, -D / 2 + thickness, zk - 24], n: [0, 1, 0], as: [0, 0, 1], size: [200, 45, 8], count: 0, label: 'handle + long backplate (other side)', explanation: 'handle on both sides' });
    // strike plate in the frame, with a recess for the latch (and the deadbolt on an outside door)
    b.hardware({ id: lot, count: 0, shape: false, pos: [-sk * (xi + 2), ym, zc], n: [sk, 0, 0], as: [0, 0, 1], size: [200, 24, 2], colour: '#b8b8b8', label: 'strike plate', explanation: 'strike plate let in 2 mm in the frame' });
    b.hole({ pos: [-sk * xi, ym, zk], dir: [-sk, 0, 0], d: 20, L: 15, label: 'outer frame: recess for the latch behind the strike plate' });
    if (outside) b.hole({ pos: [-sk * xi, ym, zk - 72], dir: [-sk, 0, 0], d: 20, L: 25, label: 'outer frame: hole for the deadlock' });
    if (outside) {
      // draught strip all round in the stop lath
      b.article('sealStrip', Math.ceil((2 * Hk + B) / 6000), 'draught strip in the rebate of the door stop');
      if (loose) b.message('info', 'In Sweden exterior doors open outwards: the leaf sits on the outside of the frame, the door stop behind it. Paint all sides (also top and bottom of the leaf). Without roof overhang: drip flashing above the frame.');
      if (p.dripFlashing !== false) dripFlashing(b, { B: 2 * xi + 140, D, z: zTop + 5 + 70 });
    }
    finish();
    b.bending({ name: 'Middle rail (someone leans against the door)', L: x1 - x0 - 190, t: 45, w: 120, n: 1, P: 500 });
    if (loose) b.size('front', [-B / 2, 0, 0], [B / 2, 0, 0], 'h', 'lower', 0);
    if (loose) b.size('front', [-xi, 0, Hk], [xi, 0, Hk], 'h', 'upper', 0);
    if (loose) b.size('front', [-B / 2, 0, 0], [-B / 2, 0, Hk], 'v', 'left', 0);
    if (loose) b.size('front', [xi, 0, z0], [xi, 0, z1], 'v', 'right', 0);
    if (loose) b.size('side', [0, -D / 2, Hk], [0, D / 2, Hk], 'h', 'upper', 0);
    if (loose) b.infoLine('Wall opening (module)', `M${p.modulB} × ${p.modulH}: ${+p.modulB * 100} × ${+p.modulH * 100} mm`);
    if (loose) b.infoLine('Frame outside dimension', `${B} × ${Hk} mm (frame outside dimension (karmyttermått)), ${D} mm deep`);
    if (loose) b.infoLine('Clear opening', `${Math.round(2 * xi)} × ${Math.round(zTop - zBin)} mm`);
    if (loose) b.infoLine('Door leaf', `${Math.round(x1 - x0)} × ${Math.round(z1 - z0)} × ${thickness} mm (${type === 'surface' ? 'flush, square-edged' : type === 'insulated' ? 'insulated' : 'frame and panel'})${outside ? ', opens outwards' : ''}`);
    if (loose) b.step('Cut the frame parts and the door leaf (cut-list). Drill the dowel holes with a dowel jig; glue and clamp the door leaf, check for square (diagonals).');
    if (loose && type === 'insulated') b.step(`Screw the outer boards on the frame from the inside, lay the insulation in the bays and glue the inner skin on.${edgeRelief(x1 - x0, 79) ? ` Plane the lock edge ${edgeRelief(x1 - x0, 79)} mm off towards the inside: otherwise the inside corner jams in the frame.` : ''}`);
    if (loose && type === 'panel') b.step('Panels: glue the boards into a panel, sand it, and fit it floating between the beads (glue and nail the beads to stiles/rails, not to the panel).');
    if (loose) b.step(`Frame: glue and screw the ${outside ? 'threshold and the head' : 'head'} between the jambs. Take out the leaf, put the frame in the opening (± 10 mm joint all round) and check ${outside ? 'that the threshold (tröskel) is level' : 'the floor'}. Pairs of wedges (one from inside, one from outside) in the corners, bottom first; hinge side plumb, equal diagonals. Screw the frame screws right next to each pair of wedges (hinge side at the hinges, lock side also at the strike plate) – not so tight that the frame bows.`);
    if (loose) b.step('Hang the leaf on 3 hinges (2 mm clearance all round, 10 mm at the bottom' + (outside ? ' – 5 mm above the threshold' : '') + '). Lock: mark the lock case on the lock edge (centre of the handle at ± 1000 mm), drill a row of holes Ø16, 82 deep, and chisel out the mortise; let in the front plate 3 mm. Drill the handle hole Ø20' + (outside ? ' and the cylinder hole 72 mm below it' : '') + ' straight through the leaf. Fix the strike plate in the frame at the same height, with a recess for the latch' + (outside ? ' and the dead bolt' : '') + '.');
    if (loose) b.step('Glue and nail the stop laths against the closed leaf' + (outside ? ', fit the draught strip' : '') + '. Saw the wedges flush with the frame; fill the gap from inside and outside with a mineral wool strip (not too tight, or the frame bows), seal vapour-tight on the inside. Finish with architraves 12 × 70 (mitred) on both sides.');
}
