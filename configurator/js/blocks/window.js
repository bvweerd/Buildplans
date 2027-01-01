// Windows and frames (CLAUDE.md, Nordiska Fönster / Bauhaus / Hus AMA): frame with wedge pairs, frame screws, setting blocks
// (bärklossar), drevremsa and architraves; drip flashing and sill; glazing between glazing beads; the window with frame as a
// whole (buildWindow) – a design of its own (windowFrame.js) or built into a larger one through translated() (garden house).
// Front (outside) = −y; the wall lies in the xz plane.
import { uWood, uWeighted, reportU, PSI } from './insulation.js';

export const MASONRY = '#cfcfcf';

/** Frame in the opening; front = y < 0. Returns the inside sizes. */
export function jambFrame(b, { B, Hk, D, z0 = 0, sill = null, stopY, post = false, architraves = true, play = 10, basePlay = 0, screwZ = null, lowerArchitraves = false }) {
  const xi = B / 2 - 45, size = `45x${D}`;
  b.begin('Outer frame', 'stiles, sills and door stop; behind the door stop with frame screws into the wall', { together: post ? ['Head', sill?.name ?? '', 'Frame post'] : false });   // the dowels of the post: no room between a fixed head and sill
  for (const s of [1, -1]) b.block({ name: 'Frame jamb', section: size, min: [s > 0 ? xi : -B / 2, -D / 2, z0], max: [s > 0 ? B / 2 : -xi, D / 2, z0 + Hk] });
  b.block({ name: 'Head', section: size, min: [-xi, -D / 2, z0 + Hk - 45], max: [xi, D / 2, z0 + Hk] });
  // stile–sill: from outside through the stile (against the wall after fitting)
  for (const s of [1, -1]) for (const dy of [-D / 4, D / 4]) b.screw({ pos: [s * B / 2, dy, z0 + Hk - 22.5], dir: [-s, 0, 0], through: 45, receive: 400, insertion: 70, type: 'structuralScrew6', label: 'outer frame–head (top of frame) (outside, against the wall) + glue' });
  b.glue(2);
  let zBin = z0;
  if (sill) {
    const { h, fall } = sill, ya = -D / 2 + 45;     // the front part slopes outwards
    const P = (y, z) => [-xi, y, z0 + z];
    b.part({ name: sill.name, section: size, poly: [P(-D / 2, 0), P(D / 2, 0), P(D / 2, h), P(ya, h), P(-D / 2, h - fall)], n: [1, 0, 0], as: [0, 1, 0], translate: Array(5).fill([2 * xi - 45, 0, 0]), length: 2 * xi, remark: `planed from ${size.replace('x', ' × ')} to ${h} mm high; top at the front ${Math.round(fall)} mm fall to the outside; drip groove (6 × 6) in the underside, 15 mm behind the front` });
    // sill as a long part: its length is the width – section and length through part; screws through the stiles
    for (const s of [1, -1]) for (const dy of [-D / 4, D / 4]) b.screw({ pos: [s * B / 2, dy, z0 + h / 2], dir: [-s, 0, 0], through: 45, receive: 400, insertion: 70, type: 'structuralScrew6', label: 'outer frame–frame sill (outside, against the wall) + glue' });
    b.glue(2);
    zBin = z0 + h;
  }
  const zTop = z0 + Hk - 45;
  // middle post (window with 2 bays)
  if (post) {
    b.block({ name: 'Frame post', section: size, min: [-22.5, -D / 2, zBin], max: [22.5, D / 2, zTop] });
    for (const z of [zBin - 5, zTop + 5]) for (const dy of [-D / 4, D / 4]) b.hole({ pos: [0, dy, z < zTop ? z - 40 : z + 40], dir: [0, 0, z < zTop ? 1 : -1], d: 10, L: 80, label: 'dowel Ø10 + glue (frame post)' });
    b.glue(2);
  }
  // stop lath 15 × 27 all round (behind the leaf/window), with brads + glue
  const stops = [];
  const lath = (min, max, hole) => { stops.push(b.block({ name: 'Door stop', section: '15x27', groups: ['planed'], min, max })); b.hole(hole); };
  for (const s of [1, -1]) {
    const x0 = s > 0 ? xi - 15 : -xi;
    lath([x0, stopY, zBin + (sill ? 0 : 0)], [x0 + 15, stopY + 27, zTop], { pos: [s * (xi - 15), stopY + 13.5, (zBin + zTop) / 2], dir: [s, 0, 0], d: 1.6, L: 40, label: 'finishing nail + glue (door stop)' });
    if (post) {
      const xp = s > 0 ? 22.5 : -37.5;
      lath([xp, stopY, zBin], [xp + 15, stopY + 27, zTop], { pos: [s > 0 ? 37.5 : -37.5, stopY + 13.5, (zBin + zTop) / 2], dir: [-s, 0, 0], d: 1.6, L: 35, label: 'finishing nail + glue (door stop)' });
    }
  }
  const xl = xi - 15;
  const between = post ? [[-xl, -37.5], [37.5, xl]] : [[-xl, xl]];
  for (const [xa, xc] of between) {
    lath([xa, stopY, zTop - 15], [xc, stopY + 27, zTop], { pos: [(xa + xc) / 2, stopY + 13.5, zTop - 15], dir: [0, 0, 1], d: 1.6, L: 40, label: 'finishing nail + glue (door stop)' });
    if (sill) lath([xa, stopY, zBin], [xc, stopY + 27, zBin + 15], { pos: [(xa + xc) / 2, stopY + 13.5, zBin + 15], dir: [0, 0, -1], d: 1.6, L: 40, label: 'finishing nail + glue (door stop)' });
  }
  b.glue(stops.length);
  // frame screws behind the stop lath, each right next to a wedge pair (one wedge from inside, one from outside), so the frame
  // is not pulled out of square; positions per side (at heights {'-1': [z…], '1': [z…]}) or the default
  const tall = Hk > 1200 ? [0.12, 0.5, 0.88] : [0.2, 0.8];
  const zs = (s) => screwZ?.[s] ?? tall.map((f) => z0 + f * Hk);
  let nK = 0;
  // wedge pair in the joint on side s at height z: one wedge from outside and one from inside
  const wedgePair = (s2, z) => { for (const yk of [-D / 2 + 8, D / 2 - 48]) { b.cladding({ name: 'Pair of wedges', poly: [[s2 * B / 2, yk, z - 15], [s2 * B / 2, yk + 40, z - 15], [s2 * B / 2, yk + 40, z + 15], [s2 * B / 2, yk, z + 15]], n: [s2, 0, 0], as: [0, 1, 0], t: play, colour: '#c9a66b', kg: 0 }); nK += 2; } };
  for (const s of [1, -1]) for (const z of zs(s)) {
    b.hole({ pos: [s * (xi - 15), stopY + 13.5, z], dir: [s, 0, 0], d: 5, L: 15 + 45 + play + 50, label: 'frame screw (karmskruv) 5 × 100 (behind the door stop, right next to a pair of wedges)' });
    wedgePair(s, z + 30);
  }
  const upper = B > 1200 ? [0] : [];                    // wider than 1.2 m: also fix the top in the middle
  for (const x of upper) b.hole({ pos: [x, stopY + 13.5, zTop - 15], dir: [0, 0, 1], d: 5, L: 15 + 45 + play + 50, label: 'frame screw (karmskruv) 5 × 100 (head (top of frame), frame > 1200 wide)' });
  b.article('frameScrew', zs(1).length + zs(-1).length + upper.length, 'set and fix the frame');
  b.end();
  // joint all round: drevremsa (mineral wool) with airtight sealant on the inside, wedge pairs and (window) setting blocks
  const drev = (poly, n, as) => b.cladding({ name: 'Drevning (drevremsa)', poly, n, as, t: play, colour: '#ddd3b4', kg: 0 });
  for (const s of [1, -1]) drev([[s * B / 2, -D / 2 + 50, z0], [s * B / 2, D / 2 - 50, z0], [s * B / 2, D / 2 - 50, z0 + Hk + play], [s * B / 2, -D / 2 + 50, z0 + Hk + play]], [s, 0, 0], [0, 1, 0]);
  drev([[-B / 2, -D / 2 + 50, z0 + Hk], [B / 2, -D / 2 + 50, z0 + Hk], [B / 2, D / 2 - 50, z0 + Hk], [-B / 2, D / 2 - 50, z0 + Hk]], [0, 0, 1], [1, 0, 0]);
  if (basePlay) {
    const xsB = [-(B / 2 - 75), B / 2 - 75, ...(post ? [0] : [])];
    for (const x of xsB) b.cladding({ name: 'Bärkloss (stelblokje)', poly: [[x - 25, -30, z0 - basePlay], [x + 25, -30, z0 - basePlay], [x + 25, 30, z0 - basePlay], [x - 25, 30, z0 - basePlay]], n: [0, 0, 1], as: [1, 0, 0], t: basePlay, colour: '#555555', kg: 0 });
    b.article('bearerBlock', 1, `${xsB.length} setting blocks under the frame, 75 mm from the corners${post ? ' and under the centre post' : ''}`);
  }
  const outline = 2 * Hk + B + (basePlay ? B : 0);
  b.article('sealingStrip', Math.ceil((2 * outline) / 10000), 'gap all round, from inside and outside');
  b.article('sealant', 1, 'seal the joint vapour-tight on the inside (leave vapour-open on the outside)');
  const before = b.wedges ?? 0;
  b.wedges = before + nK;
  b.article('wedges', Math.ceil(b.wedges / 20) - Math.ceil(before / 20), 'a pair beside every frame screw, one from inside and one from outside');

  // call this last: architraves 12 × 70 on both sides (cover frame + joint), mitred, 5 mm back from the inside of the frame (clear of the leaf); in a wall thicker
  // than the frame only outside ('outside'): inside the reveal gets a lining
  const finish = () => {
    if (!architraves) return;
    for (const side of /** @type {any} */ (architraves) === 'outside' ? [-1] : [-1, 1]) {
      const y0 = side < 0 ? -D / 2 - 12 : D / 2, xa = xi + 5, xb = xa + 70, zt = zTop + 5, zb = zt + 70;
      for (const s of [1, -1]) {
        const X = (x) => s * x;
        const zv = sill && side < 0 ? z0 + sill.h : z0;   // outside: the architrave stands on the sill
        const lower = lowerArchitraves && side > 0, zt2 = zBin - 5, zb2 = zt2 - 70;   // window inside: architrave all round (at the bottom too)
        b.part({ name: 'Architrave', section: '12x70', groups: ['joinery'], poly: lower ? [[X(xa), y0, zt2], [X(xb), y0, zb2], [X(xb), y0, zb], [X(xa), y0, zt]] : [[X(xa), y0, zv], [X(xb), y0, zv], [X(xb), y0, zb], [X(xa), y0, zt]], n: [0, 1, 0], as: [0, 0, 1], length: zb - (lower ? zb2 : zv), angleA: lower ? 45 : 0, angleB: 45, remark: lower ? 'top and bottom 45° mitre' : 'top 45° mitre' });
        b.hole({ pos: [X(xa + 10), y0 + (side < 0 ? 0 : 12), (zv + zt) / 2], dir: [0, -side, 0], d: 1.6, L: 40, label: 'finishing nail (dyckert) + glue' });
      }
      b.part({ name: 'Top architrave', section: '12x70', groups: ['joinery'], poly: [[-xa, y0, zt], [xa, y0, zt], [xb, y0, zb], [-xb, y0, zb]], n: [0, 1, 0], as: [1, 0, 0], length: 2 * xb, angleA: 45, angleB: 45, remark: 'both ends 45° mitre' });
      b.hole({ pos: [0, y0 + (side < 0 ? 0 : 12), zt + 20], dir: [0, -side, 0], d: 1.6, L: 40, label: 'finishing nail (dyckert) + glue' });
      b.glueSeamLine([xa, y0, zt], [xb, y0, zb]); b.glueSeamLine([-xa, y0, zt], [-xb, y0, zb]);
      if (lowerArchitraves && side > 0) {
        const zt2 = zBin - 5, zb2 = zt2 - 70;
        b.part({ name: 'Bottom architrave', section: '12x70', groups: ['joinery'], poly: [[-xb, y0, zb2], [xb, y0, zb2], [xa, y0, zt2], [-xa, y0, zt2]], n: [0, 1, 0], as: [1, 0, 0], length: 2 * xb, angleA: 45, angleB: 45, remark: 'under the window (inside), both ends 45° mitre' });
        b.hole({ pos: [0, y0 + 12, zb2 + 20], dir: [0, -1, 0], d: 1.6, L: 40, label: 'finishing nail (dyckert) + glue' });
        b.glueSeamLine([xa, y0, zt2], [xb, y0, zb2]); b.glueSeamLine([-xa, y0, zt2], [-xb, y0, zb2]);
      }
    }
    b.article('panelPin', 1, 'architraves and door stops');
  };
  return { xi, zBin, zTop, finish };
}

/**
 * How much the closing edge of a leaf has to slope back over its depth, so its inner corner passes the frame when it turns:
 * that corner swings on a radius √(W² + deep²), the gap is `play`. 0 = a square edge is free.
 */
export function edgeRelief(W, deep, play = 3) {
  const mm = Math.hypot(W, deep) - W - play + 1;
  return mm > 0 ? Math.ceil(mm) : 0;
}

/** Adds a remark to the one a part already has. */
const withRemark = (o, remark) => ({ ...o, remark: [remark, o.remark].filter(Boolean).join('; ') });

/** Shift of the corners of a part at the back, so the face at `edge` (along axis 0, 1 or 2) slopes back by mm towards dir. */
export const slopedEdge = (poly, axis, edge, dir, mm) => poly.map((p) => [0, 1, 2].map((i) => (i === axis && Math.abs(p[i] - edge) < 0.01 ? dir * mm : 0)));

/** Drip flashing: profile above the frame, pushed under the cladding, drip edge 30 mm in front of the architrave. */
export function dripFlashing(b, { B, D, z }) {
  const y0 = -D / 2 - 12 - 30, y1 = -D / 2 + 20, n = Math.hypot(y1 - y0, 8);
  b.cladding({ name: 'Droppbleck', poly: [[-B / 2 - 20, y0, z], [B / 2 + 20, y0, z], [B / 2 + 20, y1, z + 8], [-B / 2 - 20, y1, z + 8]], n: [0, -8 / n, (y1 - y0) / n], as: [1, 0, 0], t: 1, colour: '#4d4d4d', kg: 0.5 });
  b.article('dripFlashing', Math.ceil((B + 40) / 100) / 10, 'flashing above the frame, behind the wall cladding');
}

/** Wall around the opening (only visible, not in the lists). */
export function masonry(b, { D, z0 = 0, opening, sides: [wl, wr] = [350, 350] }) {
  const [ob, oz0, oz1] = opening, hTo = Math.max(oz1 + 350, 2400);
  const block = (x0, x1, za, zc) => b.cladding({ name: 'Wall (for orientation)', poly: [[x0, -D / 2, za], [x1, -D / 2, za], [x1, -D / 2, zc], [x0, -D / 2, zc]], n: [0, 1, 0], as: [1, 0, 0], t: D, colour: MASONRY, kg: 0 });
  block(-ob / 2 - wl, -ob / 2, z0, hTo); block(ob / 2, ob / 2 + wr, z0, hTo);
  block(-ob / 2, ob / 2, oz1, hTo);
  if (oz0 > z0 + 1) block(-ob / 2, ob / 2, z0, oz0);
}

// glass: thickness, weight, Ug (W/m²K; energy glass: low-E + argon, as is common in Sweden) and window timber: laminations
// 45 × 70, with double and triple glazing two glued to 90 deep (deeper = better insulation and more stable)
export const GLASS = {
  single: { name: 'single glazing 4 mm', t: 4, kg: 10, article: 'singleGlazing', ram: '45x70', lam: 1, deep: 45, ug: 5.8 },
  double: { name: '2-pane 4-16-4 (24 mm)', t: 24, kg: 20, article: 'insulatedGlass', ram: '45x70', lam: 2, deep: 90, ug: 1.1 },
  triple: { name: '3-pane 4-12-4-12-4 (36 mm)', t: 36, kg: 30, article: 'insulatedGlass3', ram: '45x70', lam: 2, deep: 90, ug: 0.6 },
};
export const glassParameter = (defaultValue = 'double', options = ['single', 'double', 'triple']) => ({
  id: 'glass', label: 'Glass', group: 'Version', type: 'choice', defaultValue, options: options.map((k) => ({ value: k, label: GLASS[k].name })),
});

/**
 * Glazing blocks (80 long) in the 3 mm play around the glass (edges gx0..gx1 × gz0..gz1, plane yg..yg+t) keep the sash square:
 * the glass works as a brace. sh = hinge side (−1 left, 1 right): setting blocks at the bottom on the hinge side and at the
 * top on the lock side, location blocks in the other two corners; sh = 0 (fixed, top hung, door): two setting blocks below.
 */
export function glazingBlocks(b, { gx0, gx1, gz0, gz1, yg, t, sh = 0 }) {
  const smallBlock = (xc, zb, kind) => b.cladding({ name: `Glazing block (${kind})`, poly: [[xc - 40, yg, zb], [xc + 40, yg, zb], [xc + 40, yg, zb + 3], [xc - 40, yg, zb + 3]], n: [0, 1, 0], as: [1, 0, 0], t, colour: '#3a3a3a', kg: 0 });
  const xs = { [-1]: gx0 + Math.min(80, (gx1 - gx0) / 4), [1]: gx1 - Math.min(80, (gx1 - gx0) / 4) };
  if (sh) {
    smallBlock(xs[sh], gz0 - 3, 'settingBlock'); smallBlock(xs[-sh], gz1, 'settingBlock');
    smallBlock(xs[-sh], gz0 - 3, 'spacerBlock'); smallBlock(xs[sh], gz1, 'spacerBlock');
  } else { smallBlock(xs[-1], gz0 - 3, 'settingBlock'); smallBlock(xs[1], gz0 - 3, 'settingBlock'); }
}

/**
 * Glass between beads 12 × 44 on both sides, in an opening gx0..gx1 × gz0..gz1 (plane y0..y0+deep); 3 mm play all round with
 * glazing blocks (sh = hinge side, see glazingBlocks).
 */
export function glazing(b, { gx0, gx1, gz0, gz1, y0, deep, glass, sh = 0 }) {
  // glass against the fixed outer bead (3 mm sealant), inner bead right behind it (in deep timber not flush with the back)
  const g = GLASS[glass], yg = y0 + 15, ylB = Math.min(y0 + deep - 12, yg + g.t + 3);
  const [hx0, hx1, hz0, hz1] = [gx0 + 3, gx1 - 3, gz0 + 3, gz1 - 3];
  b.cladding({ name: `Glass (${g.name})`, role: 'glass', poly: [[hx0, yg, hz0], [hx1, yg, hz0], [hx1, yg, hz1], [hx0, yg, hz1]], n: [0, 1, 0], as: [1, 0, 0], t: g.t, colour: '#a9cfe0', kg: ((hx1 - hx0) * (hz1 - hz0) * g.kg) / 1e6 });
  glazingBlocks(b, { gx0: hx0, gx1: hx1, gz0: hz0, gz1: hz1, yg, t: g.t, sh });
  // outer bead glued and nailed: forms the rebate (glasfals); inner bead with stainless screws, removable to replace the
  // glass. Glass on glazing blocks, sealant between glass and beads.
  for (const yl of [y0, ylB]) {
    const fixed = yl === y0;
    // beads mitred (45° in the corners), like a rebate all round
    const L = (name, pts, as, length, hole) => {
      b.part({ name: fixed ? 'Outer glazing bead (fixed)' : 'Inner glazing bead', section: '12x44', groups: ['joinery'], poly: pts.map(([x, z]) => [x, yl, z]), n: [0, 1, 0], as, length, angleA: 45, angleB: 45, remark: `${name}, both ends 45° mitre` });
      b.hole({ ...hole, label: fixed ? 'outside glazing bead: glue + stainless nail (fixed rebate)' : 'inner glazing bead: Small stainless screw 3 × 30, removable' });
    };
    const a = 44;
    L('left', [[gx0, gz0], [gx0 + a, gz0 + a], [gx0 + a, gz1 - a], [gx0, gz1]], [0, 0, 1], gz1 - gz0, { pos: [gx0 + a, yl + 6, (gz0 + gz1) / 2], dir: [-1, 0, 0], d: 1.6, L: 60 });
    L('right', [[gx1 - a, gz0 + a], [gx1, gz0], [gx1, gz1], [gx1 - a, gz1 - a]], [0, 0, 1], gz1 - gz0, { pos: [gx1 - a, yl + 6, (gz0 + gz1) / 2], dir: [1, 0, 0], d: 1.6, L: 60 });
    L('lower', [[gx0, gz0], [gx1, gz0], [gx1 - a, gz0 + a], [gx0 + a, gz0 + a]], [1, 0, 0], gx1 - gx0, { pos: [(gx0 + gx1) / 2, yl + 6, gz0 + a], dir: [0, 0, -1], d: 1.6, L: 60 });
    L('upper', [[gx0 + a, gz1 - a], [gx1 - a, gz1 - a], [gx1, gz1], [gx0, gz1]], [1, 0, 0], gx1 - gx0, { pos: [(gx0 + gx1) / 2, yl + 6, gz1 - a], dir: [0, 0, 1], d: 1.6, L: 60 });
  }
  return ((gx1 - gx0) * (gz1 - gz0)) / 1e6;
}

export const rebateParameter = (defaultValue = 'milled') => ({
  id: 'rebate', label: 'Glass rebate', group: 'Version', type: 'choice', defaultValue,
  options: [{ value: 'milled', label: 'routed in the sash timber (router or table saw), inner glazing bead' }, { value: 'surfaceMounted', label: 'applied: fixed outside glazing bead + inner glazing bead (without router)' }],
  hint: 'routed is the usual window profile; applied can be done without a router',
});

/**
 * Window timber with a milled rebate (glasfals) on the inside: stiles and rails keep their full 70 mm over the outer lipD mm,
 * 55 mm inside that. Parts are convex, so the timber is split: stile and rail as timber (cut list, the rail runs 15 mm into
 * the rebate of the stile), the lip as a face in wood colour (3D and drawing only). Glass in the rebate, one mitred bead
 * 12 × 21 inside.
 */
function windowTimberMilled(b, { x0, x1, za, zc, y0, G, glass, sh = 0, sloped }) {
  const deep = G.deep, g = GLASS[glass], sB = 15, sD = g.t + 16, lipD = deep - sD, colour = '#efd6a4';
  const ops = `rebate ${sB} × ${sD} routed inside`;
  const beam = (name, [a0, c0], [a1, c1], as, remark) => { for (let i = 0; i < G.lam; i++) { const s = sloped([a0, y0 + 45 * i, c0], [a1, c1], i), text = withRemark(s, remark).remark; b.part({ name, section: G.ram, groups: ['joinery'], n: [0, 1, 0], as, ...(G.lam > 1 ? { glued: true } : {}), ...s, remark: G.lam > 1 ? `${text}; ${G.lam} laminations glued (${G.lam * 45} deep)` : text }); } };
  const lip = (a0, a1, c0, c1) => b.cladding({ name: 'Rebate lip (window timber)', poly: [[a0, y0, c0], [a1, y0, c0], [a1, y0, c1], [a0, y0, c1]], n: [0, 1, 0], as: [1, 0, 0], t: lipD, colour, kg: ((a1 - a0) * (c1 - c0) * lipD * 4.5e-7) });
  // the order of gluing: both rails first, then a stile on the dowels at either end
  const stile = (a) => beam('Sash stile', [a, za], [a + 55, zc], [0, 0, 1], `${ops} (70 wide, 55 up to the rebate)`);
  beam('Bottom sash rail', [x0 + 55, za], [x1 - 55, za + 55], [1, 0, 0], `${ops}; runs 15 mm into the rebate of the stiles`);
  beam('Top sash rail', [x0 + 55, zc - 55], [x1 - 55, zc], [1, 0, 0], `${ops}; runs 15 mm into the rebate of the stiles`);
  for (const a of [x0, x1 - 55]) stile(a);
  lip(x0 + 55, x0 + 70, za + 70, zc - 70); lip(x1 - 70, x1 - 55, za + 70, zc - 70);
  lip(x0 + 55, x1 - 55, za + 55, za + 70); lip(x0 + 55, x1 - 55, zc - 70, zc - 55);
  // glass in the rebate (3 mm play all round, sealant outside), bead inside against the rebate
  const gx0 = x0 + 58, gx1 = x1 - 58, gz0 = za + 58, gz1 = zc - 58, yg = y0 + lipD + 3;
  b.cladding({ name: `Glass (${g.name})`, role: 'glass', poly: [[gx0, yg, gz0], [gx1, yg, gz0], [gx1, yg, gz1], [gx0, yg, gz1]], n: [0, 1, 0], as: [1, 0, 0], t: g.t, colour: '#a9cfe0', kg: ((gx1 - gx0) * (gz1 - gz0) * g.kg) / 1e6 });
  glazingBlocks(b, { gx0, gx1, gz0, gz1, yg, t: g.t, sh });
  const yl = y0 + deep - 12, a = 21, sx0 = x0 + 55, sx1 = x1 - 55, sz0 = za + 55, sz1 = zc - 55;
  const L = (name, pts, as, length, hole) => {
    b.part({ name: 'Inner glazing bead', section: '12x21', groups: ['joinery'], poly: pts.map(([x, z]) => [x, yl, z]), n: [0, 1, 0], as, length, angleA: 45, angleB: 45, remark: `${name}, both ends 45° mitre` });
    b.hole({ ...hole, label: 'inner glazing bead: Stainless pin 1.6 × 30, removable' });
  };
  L('left', [[sx0, sz0], [sx0 + a, sz0 + a], [sx0 + a, sz1 - a], [sx0, sz1]], [0, 0, 1], sz1 - sz0, { pos: [sx0 + a, yl + 6, (sz0 + sz1) / 2], dir: [-1, 0, 0], d: 1.6, L: 30 });
  L('right', [[sx1 - a, sz0 + a], [sx1, sz0], [sx1, sz1], [sx1 - a, sz1 - a]], [0, 0, 1], sz1 - sz0, { pos: [sx1 - a, yl + 6, (sz0 + sz1) / 2], dir: [1, 0, 0], d: 1.6, L: 30 });
  L('lower', [[sx0, sz0], [sx1, sz0], [sx1 - a, sz0 + a], [sx0 + a, sz0 + a]], [1, 0, 0], sx1 - sx0, { pos: [(sx0 + sx1) / 2, yl + 6, sz0 + a], dir: [0, 0, -1], d: 1.6, L: 30 });
  L('upper', [[sx0 + a, sz1 - a], [sx1 - a, sz1 - a], [sx1, sz1], [sx0, sz1]], [1, 0, 0], sx1 - sx0, { pos: [(sx0 + sx1) / 2, yl + 6, sz1 - a], dir: [0, 0, 1], d: 1.6, L: 30 });
  return ((gx1 - gx0) * (gz1 - gz0)) / 1e6;
}

export const WINDOW_TYPES = {
  swinging: 'opening (hinges at the side, opens outwards)',
  stayOpen: 'top-hung window (hinges at the top, bottom outwards)',
  doubleCasement: 'double casement (2 sashes without mullion)',
  fixed: 'fixed window',
};

/** Window with frame; loose = false: built into a larger design (through translated()). */
export function buildWindow(p, b, { loose = true } = {}) {
    // modul = hole in the wall; frame 20 smaller (10 mm joint all round), on setting blocks 10 mm above the bottom of the hole
    const B = +p.modulB * 100 - 20, Hk = +p.modulH * 100 - 20, D = +p.masonry, z0 = p.parapet + 10, type = p.type ?? 'swinging';
    const G = GLASS[p.glass ?? 'double'], deep = G.deep, milled = (p.rebate ?? 'milled') === 'milled';
    let n = type === 'doubleCasement' ? 2 : p.bays === 'auto' ? (B >= 1190 ? 2 : 1) : +p.bays;
    if (n === 2 && B < 990) { b.adjusted(`At M${p.modulB} a window with two ${type === 'doubleCasement' ? 'wings' : 'bays'} is too narrow (sashes < 400 mm): 1 ${type === 'doubleCasement' ? 'opening window' : 'bay'} used.`); n = 1; }
    const doubleCasement = type === 'doubleCasement' && n === 2, post = n === 2 && !doubleCasement;
    const stopY = -D / 2 + deep;
    if (loose) masonry(b, { D, opening: [+p.modulB * 100, p.parapet, p.parapet + +p.modulH * 100] });
    const { xi, zBin, zTop, finish } = jambFrame(b, { B, Hk, D, z0, sill: { name: 'Frame sill', h: 45, fall: 20 }, stopY, post, architraves: p.architraves, basePlay: 10, lowerArchitraves: true });
    // sill: ± 17° fall, 40 mm past the architrave (Hus AMA), upstands at the sides
    const ns = Math.hypot(82, 25);
    b.cladding({ name: 'Window sill (fönsterbleck)', poly: [[-B / 2 - 40, -D / 2 - 52, z0 - 12], [B / 2 + 40, -D / 2 - 52, z0 - 12], [B / 2 + 40, -D / 2 + 30, z0 + 13], [-B / 2 - 40, -D / 2 + 30, z0 + 13]], n: [0, -25 / ns, 82 / ns], as: [1, 0, 0], t: 1, colour: '#4d4d4d', kg: 1 });
    b.article('sillFlashing', Math.ceil((B + 80) / 100) / 10, 'sill flashing bent to size, ± 17° fall, 40 mm beyond the architrave, with drip edge');
    if (p.dripFlashing !== false) dripFlashing(b, { B: 2 * xi + 140, D, z: zTop + 5 + 70 });
    const bays = post ? [[-xi, -22.5], [22.5, xi]] : doubleCasement ? [[-xi, -1.5], [1.5, xi]] : [[-xi, xi]];
    let relief = 0, glassM2 = 0, vlA = 0, vlL = 0, visibleA = 0, visibleL = 0;   // sashes, visible glass (m², m) for the U-value
    for (const [k, [xa, xc]] of bays.entries()) {
      const nameR = type === 'fixed' ? 'Fixed window' : type === 'stayOpen' ? 'Top-hung window' : doubleCasement ? `Meeting sash ${k === 0 ? 'left (fixed)' : 'right (opening)'}` : 'Opening window';
      b.begin(nameR, `stiles and rails ${G.lam > 1 ? `${G.lam} × 45 × 70 glued` : G.ram.replace('x', ' × ')} with dowels + glue, ${G.name} ${milled ? 'in the milled rebate, glazing bead 12 × 21 inside' : 'between glazing beads 12 × 44'}`);
      const x0 = xa + (doubleCasement && k === 1 ? 0 : 3), x1 = xc - (doubleCasement && k === 0 ? 0 : 3), za = zBin + 3, zc = zTop - 3, y0 = -D / 2;
      if (x1 - x0 < 300 || zc - za < 300) { b.message('error', 'Window bay too small.'); b.abort(); b.end(); return; }
      const lamNote = G.lam > 1 ? { glued: true, remark: `${G.lam} laminations 45 × 70 glued (${deep} deep)` } : {};
      // the edge that closes last slopes back towards the inside, otherwise its inner corner jams in the frame (or the other sash)
      const sash = type !== 'stayOpen' ? { axis: 0, ...(xa < -1 ? { edge: x1, dir: -1 } : { edge: x0, dir: 1 }), W: x1 - x0 } : { axis: 2, edge: za, dir: 1, W: zc - za };
      const back = type === 'fixed' || (doubleCasement && k === 0) ? 0 : edgeRelief(sash.W, deep);
      relief = Math.max(relief, back);
      const sloped = ([a0, y, c0], [a1, c1], i) => {
        const poly = [[a0, y, c0], [a1, y, c0], [a1, y, c1], [a0, y, c1]], { axis, edge, dir } = sash, mm = back / G.lam;
        if (!back || !poly.some((q) => Math.abs(q[axis] - edge) < 0.01)) return { poly };
        const translate = slopedEdge(poly, axis, edge, dir, mm);
        return { poly: poly.map((q, j) => q.map((v, m) => v + translate[j][m] * i)), translate, w: 70, remark: `closing edge planed off ${back} mm towards the inside` };
      };
      const stile = (a) => { for (let i = 0; i < G.lam; i++) b.part({ name: 'Sash stile', section: G.ram, groups: ['joinery'], n: [0, 1, 0], as: [0, 0, 1], ...lamNote, ...withRemark(sloped([a, y0 + 45 * i, za], [a + 70, zc], i), lamNote.remark) }); };
      if (milled) glassM2 += windowTimberMilled(b, { sloped, x0, x1, za, zc, y0, G, glass: p.glass ?? 'double', sh: type === 'swinging' || type === 'doubleCasement' ? (xa < -1 ? -1 : 1) : 0 });
      for (const [name, zr0] of /** @type {[string, number][]} */ ([['Bottom sash rail', za], ['Top sash rail', zc - 70]])) {
        if (!milled) for (let i = 0; i < G.lam; i++) b.part({ name, section: G.ram, groups: ['joinery'], n: [0, 1, 0], as: [1, 0, 0], ...lamNote, ...withRemark(sloped([x0 + 70, y0 + 45 * i, zr0], [x1 - 70, zr0 + 70], i), lamNote.remark) });
        // one dowel per lamination at each end
        for (const [xe, dir] of [[x0 + 70 + 40, -1], [x1 - 70 - 40, 1]]) for (let i = 0; i < G.lam; i++) b.hole({ pos: [xe, y0 + 22.5 + 45 * i, zr0 + 35], dir: [dir, 0, 0], d: 10, L: 80, label: 'dowel Ø10 × 80 + glue' });
        b.glue(2);
      }
      if (!milled) for (const a of [x0, x1 - 70]) stile(a);
      if (!milled) glassM2 += glazing(b, { gx0: x0 + 70, gx1: x1 - 70, gz0: za + 70, gz1: zc - 70, y0, deep, glass: p.glass ?? 'double', sh: type === 'swinging' || type === 'doubleCasement' ? (xa < -1 ? -1 : 1) : 0 });
      { const r = milled ? 70 : 70 + 44, w = (x1 - x0 - 2 * r) / 1000, h = (zc - za - 2 * r) / 1000;
        vlA += ((x1 - x0) * (zc - za)) / 1e6; vlL += (2 * (x1 - x0 + zc - za)) / 1000; visibleA += w * h; visibleL += 2 * (w + h); }
      const xm = (x0 + x1) / 2, grp = `window ${k + 1}`;
      if (type === 'fixed') {
        for (const [x, z, d] of /** @type {[number, number, number[]][]} */ ([[x0, (za + zc) / 2, [-1, 0, 0]], [x1, (za + zc) / 2, [1, 0, 0]], [xm, za, [0, 0, -1]], [xm, zc, [0, 0, 1]]])) b.hole({ pos: [x - d[0] * 20, y0 + 22.5, z - d[2] * 20], dir: d, d: 4, L: 20 + 45 + 30, label: 'screw sash–outer frame (fixed window), countersunk' });
      } else if (type === 'stayOpen') {
        // hinges at the top (axis along x), stay and latch at the bottom in the middle
        for (const x of [x0 + 150, x1 - 150]) b.hardware({ id: 'windowHinge', count: 0.5, pos: [x, y0 + deep / 2, zc], n: [0, 0, 1], as: [1, 0, 0], hingeAxis: [1, 0, 0], pin: [x, y0, zc], group: grp, size: [80, 25, 3], label: 'window hinge (top)', explanation: '1 pair per window' });
        b.hardware({ id: 'cabinHook', pos: [x0 + 200, y0 + deep, za + 35], n: [0, 1, 0], as: [1, 0, 0], size: [250, 15, 3], label: 'stay', explanation: 'stay (casement stay) per window: lies close along the bottom rail, hooks into an eye on the frame' });
        b.hardware({ id: 'espagnolette', pos: [xm, y0 + deep, za + 35], n: [0, 1, 0], as: [1, 0, 0], size: [140, 30, 6], label: 'window catch', explanation: 'per window' });
      } else {
        // side hung: hinges on the outside of the bay, axis on the outside face (the sash opens outwards); French casement: the left fixed with edge bolts, the right opens with a latch
        const sh = xa < -1 ? -1 : 1, xe = sh < 0 ? x0 : x1, xo = sh < 0 ? x1 - 35 : x0 + 35;
        for (const z of [za + 150, zc - 150]) b.hardware({ id: 'windowHinge', count: 0.5, pos: [xe, y0 + 15, z], n: [sh, 0, 0], as: [0, 0, 1], hingeAxis: [0, 0, 1], pin: [xe, y0, z], group: grp, size: [80, 25, 3], label: 'window hinge', explanation: '1 pair per window' });
        if (doubleCasement && k === 0) for (const z of [za + 40, zc - 40]) b.hardware({ id: 'flushBolt', pos: [x1 - 10, y0 + deep, z], n: [0, 1, 0], as: [0, 0, 1], size: [120, 20, 3], label: 'flush bolt', explanation: 'fixed double-casement sash at top and bottom' });
        else b.hardware({ id: 'espagnolette', pos: [xo, y0 + deep, (za + zc) / 2], n: [0, 1, 0], as: [0, 0, 1], size: [140, 30, 6], label: 'window catch', explanation: 'per window' });
        b.hardware({ id: 'cabinHook', pos: [xm, y0 + deep, za + 35], n: [0, 1, 0], as: [1, 0, 0], size: [200, 15, 3], label: 'casement stay', explanation: 'per window' });
        if (doubleCasement && k === 1) {
          // cover strip: outside on the opening sash, covers the seam
          b.block({ name: 'Meeting-stile strip', section: '12x44', groups: ['joinery'], min: [-22, y0 - 12, za], max: [22, y0, zc], remark: 'fix to the right-hand sash only' });
          b.hole({ pos: [10, y0 - 12, (za + zc) / 2], dir: [0, 1, 0], d: 1.6, L: 40, label: 'meeting-stile strip: stainless screw + glue (right-hand sash)' });
        }
      }
      b.end();
      b.bending({ name: 'Sash rail', L: x1 - x0 - 140, t: 70, w: deep, n: 1, P: 200 });
    }
    finish();
    b.article(G.article, Math.ceil(glassM2 * 10) / 10, `${n} pane(s) to size`);
    // insulation value: frame (heat through the wall thickness D), window timber (through the depth), glass and glass edge
    { const Aw = (B * Hk) / 1e6, Ufk = uWood(D, 1.1), Ufv = uWood(deep);
      const { U } = uWeighted([{ name: 'door frame', A: Aw - vlA, U: Ufk }, { name: 'window timber', A: vlA - visibleA, U: Ufv }, { name: 'glass', A: visibleA, U: G.ug }], [{ l: visibleL, psi: G.t > 4 ? PSI.glassEdge : 0 }, { l: vlL, psi: type === 'fixed' ? 0 : PSI.chink }]);
      reportU(b, { what: 'window', U, parts: [['frame Uf', Ufk], ['window timber Uf', Ufv], [`glass Ug (${G.t > 4 ? 'low-energy glass, assumed' : 'single'})`, G.ug]] }); }
    b.article('woodDowel', 4 * n * G.lam + (post ? 4 : 0), 'windows and mullion');
    if (G.lam > 1) b.glue(4 * n);
    b.article('sealStrip', Math.ceil((n * 2 * ((xi * 2) / n + (zTop - zBin))) / 6000), 'draught strip between window and stop');
    b.article('glassBlocks', 1, 'set the glass on blocks (glazing blocks)');
    if (loose) b.message('info', 'In Sweden windows open outwards. Fill the joint all round with sealing strip (no expanding foam: then you can no longer adjust), seal vapour-tight inside, vapour-open outside.');
    if (loose) b.size('front', [-B / 2, 0, z0], [B / 2, 0, z0], 'h', 'lower', 0);
    if (loose) b.size('front', [-B / 2, 0, z0], [-B / 2, 0, z0 + Hk], 'v', 'left', 0);
    if (loose) b.size('front', [B / 2, 0, 0], [B / 2, 0, z0], 'v', 'right', 0);
    if (loose) b.size('side', [0, -D / 2, z0 + Hk], [0, D / 2, z0 + Hk], 'h', 'upper', 0);
    if (loose) b.infoLine('Wall opening (module)', `M${p.modulB} × ${p.modulH}: ${+p.modulB * 100} × ${+p.modulH * 100} mm, bottom at ${z0} mm`);
    if (loose) b.infoLine('Frame outside dimension', `${B} × ${Hk} mm, ${D} mm deep`);
    if (loose) b.infoLine('Window', `${WINDOW_TYPES[type]}, ${n} ${doubleCasement ? 'wings' : n > 1 ? 'bays' : 'bay'}; window timber ${G.lam > 1 ? `${G.lam} × 45 × 70 glued (${deep} deep)` : G.ram.replace('x', ' × ')}`);
    if (loose) b.infoLine('Glass', `${G.name}, together ${glassM2.toFixed(2)} m² (± ${Math.round(glassM2 * G.kg)} kg)`);
    if (loose) b.step('Cut frame and sash timber (cut-list). Frame sill: chamfer the top at the front (fall outwards) and rout a drip groove in the underside.');
    if (loose && G.lam > 1) b.step(`For each piece of sash timber glue two laminations 45 × 70 together (waterproof glue D3/D4, clamps every 20 cm), let dry for 24 hours and plane flat: ${deep} mm deep. That sash timber insulates better and warps less than one thin piece.`);
    if (loose && milled) b.step(`Rout the rebate (glass rebate) ${15} × ${GLASS[p.glass ?? 'double'].t + 16} mm on the inside of stiles and rails (router with rebate bit, or two saw cuts on the table saw). The rails are 2 × 15 mm longer than the clear opening: they run into the rebate of the stiles.`);
    if (loose) b.step('Glue and dowel the windows; let the glue dry and check for square. ' + (relief ? `Plane the closing edge of ${n > 1 && !doubleCasement ? 'each' : 'the'} opening sash off towards the inside, ${relief} mm over its depth: otherwise the inside corner jams when you open it. ` : '') + 'Paint everything before the glass (also the rebates).');
    if (loose) b.step('Lay the setting blocks (bärklossar) level in the opening (75 mm from the corners' + (post ? ', and under the centre post' : '') + '), put the frame on them (± 10 mm joint all round), set it plumb with pairs of wedges, equal diagonals, and screw the frame screws behind the stop laths right next to the wedges. Fill the joint with drevremsa, seal vapour-tight on the inside.');
    if (loose) b.step(type === 'fixed' ? (milled ? 'Fit the glass from inside in the rebate on glazing blocks, sealant between glass and rebate; nail the inside glazing bead.' : 'Fit the glass on glazing blocks, with sealant; nail the glazing beads.') + ' Fix the window in the frame with 4 countersunk screws.' : (milled ? 'Fit the glass from inside in the rebate on glazing blocks (support blocks at the bottom on the hinge side and at the top on the lock side: this way the glass keeps the sash square), sealant between glass and rebate; nail the inside glazing bead. ' : 'Fit the glass on glazing blocks (support blocks at the bottom on the hinge side and at the top on the lock side: this way the glass keeps the sash square), with sealant between glass and glazing beads; nail the beads. ') + 'Hang the windows, fit the catch and ' + (type === 'stayOpen' ? 'stay' : 'casement stay') + '' + (doubleCasement ? '; meeting-stile strip on the right-hand sash, flush bolts on the left.' : '.'));
    if (loose) b.step('Slide the sill flashing under the sill and fix it (40 mm beyond the architrave, drip edge). Drip flashing above the frame. Architraves 12 × 70 inside and outside, inside also under the window.');
}
