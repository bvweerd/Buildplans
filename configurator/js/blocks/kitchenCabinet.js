// Block: kitchen cabinet (sheet carcass with overlay fronts), the way a kitchen maker builds it, but possible at home. Pocket
// holes are allowed here (CLAUDE.md): only in the hidden side of the carcass.
//  - carcass: sides over the full height, bottom (and a top on wall and tall cabinets) between them; base cabinets have a
//    front and rear rail at the top (the worktop goes on it). Joint: pocket holes + glue (Kreg jig, 15°, screws 32 mm) in
//    the invisible side – underside of the bottom, top of rails and top panel – or dowels Ø8 × 35 + glue (as a factory
//    does). The underside of a wall cabinet is visible: always dowels there;
//  - back panel MDF 6 mm in a groove, 16 mm from the wall (space for pipes), glued: squares the cabinet;
//  - loose shelves on shelf pins Ø5 in a 32 mm row of holes; above 800 mm wide a fixed divider;
//  - overlay fronts (they hide the carcass), 3 mm gaps: flush MDF 19 painted, or a frame front (shaker): stiles and rails
//    MDF 19 dowelled and glued, a panel MDF 6 in a groove;
//  - doors on cup hinges Ø35 with soft close (Blum CLIP top BLUMOTION), 2 … 5 per door depending on the height;
//  - drawers: Blum LEGRABOX (metal sides, full extension, soft close) with bottom and back MDF 16;
//  - base cabinets on levelling feet with a plinth on clips; wall cabinets on concealed hangers on a wall rail;
//  - built-in appliances: an open niche (oven) or a fridge front on the door of the fridge (sliding door hinge), with fixed
//    shelves above and below the niche and the back open behind the appliance (ventilation);
//  - flap (wall cabinet): Blum AVENTOS HK top with 2 CLIP top hinges on the top panel;
//  - corner cabinet: one door next to a blind front, where the cabinet of the other leg meets it.
// Axes: x along the width (middle 0), y in the depth (−: front of the carcass, +: wall), z up.
import { pull } from './pull.js';

/** Standard sizes (EN 1116 / common in Sweden and the Netherlands). */
export const KITCHEN = {
  widths: [300, 400, 450, 500, 600, 800, 900, 1000, 1200],
  lowerHeights: [720, 780], upperHeights: [360, 600, 720, 900], highHeights: [1950, 2100, 2250],
  lowerDeep: 560, upperDeep: 330, seam: 3, tF: 19,
};

/** Carcass sheet: MDF 19 (painted) or birch plywood 18 (visible edges, lacquered or oiled). */
export const CORPUS = {
  mdf19: { label: 'MDF 19 mm (painted, like a kitchen maker)', kind: 'mdf', t: 19 },
  birch18: { label: 'Birch plywood 18 mm (strong, nice edges)', kind: 'birchPlywood', t: 18 },
};

/** @type {[string, number, number][]} */
const DRAWER = [  // Legrabox side heights: [id, side height, smallest front height]
  ['legrabox_m', 90.5, 120], ['legrabox_k', 128.5, 170], ['legrabox_c', 177, 230], ['legrabox_f', 241, 300],
];

/** Height of the upright front rail under a sink or hob, and of the rail for the wall screws. */
export const CUT_RAIL = 36;
const WALL_RAIL = 80;

/** Niche heights of built-in fridges (EN/manufacturers) per height of the tall cabinet. */
export const FRIDGE_NICHE = { 1950: 1580, 2100: 1780, 2250: 1940 };

/** Hinges per door by height (Blum): ≤ 900: 2, ≤ 1600: 3, ≤ 2000: 4, higher: 5. */
export const countHinges = (h) => (h <= 900 ? 2 : h <= 1600 ? 3 : h <= 2000 ? 4 : 5);

/**
 * Kitchen cabinet. o: kind (base, wall or tall), B, H, D (carcass), z0 (underside of the carcass), corpus (key of CORPUS), front
 * (flush or frame), fronts from bottom to top (door, drawer, niche or flap; h: relative front height, or mm when fixed;
 * appliance: fridge), hinge side of a single door, number of shelves per door bay, connection (pocket holes or dowels),
 * door over part of the width (corner cabinet) and blind front.
 * cutout: a sink or hob comes in the worktop above it: both rails stand upright then, out of the way of the cut-out.
 * afterCarcass: called when the carcass is finished, before the fronts (legs, hangers and connectors go on then).
 * Returns { xs (inside of the sides), t, fronts (with z0, z1) }.
 */
export function kitchenCabinet(b, o) {
  const { kind, B, H, D, z0 = 0, front = 'casing', fronts, hinge = 'left', shelves = 1, connection = 'pocket', door: doorX, blind, cutout = false } = o;
  const pl = CORPUS[o.corpus ?? 'mdf19'], t = pl.t, X = B / 2, yv = -D / 2, ya = D / 2, N = KITCHEN.seam, tF = KITCHEN.tF;
  const z1 = z0 + H, xi = X - t;                           // inside of the sides: ±xi
  const yA = ya - 16, tA = 6;                              // back panel: 16 mm from the wall
  const sheet = (name, min, max, extra = {}) => b.sheet({ name, kind: pl.kind, thickness: t, min, max, ...extra });
  let nDowel = 0;
  // dowels Ø8 × 35 (12 in the face, 23 in the end grain) along a seam, every ± 150, at least 2
  const dowels = (from, to, dir, label) => {
    const L = Math.hypot(...to.map((v, i) => v - from[i])), n = Math.max(2, Math.round(L / 150) + 1);
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n, p = from.map((v, k) => v + f * (to[k] - v));
      b.hole({ pos: p.map((v, k) => v - dir[k] * 12), dir, d: 8, L: 35, label: `dowel Ø8 × 35 + glue (${label})` });
    }
    b.glueSeamLine(from, to); b.glue(1); nDowel += n;
  };
  // pocket holes (15°) in the hidden side of the attached part; dir points from the receiving part into the attached part (as
  // with dowels). Screw 32 mm: ± 20 in the attached part, 12 in the receiving one.
  const tan = Math.tan(Math.PI / 12);
  let nPocket = 0;
  const pockets = (from, to, dir, label, side, tOnt = t) => {
    const L = Math.hypot(...to.map((v, i) => v - from[i])), n = Math.max(2, Math.round(L / 200) + 1);
    const d0 = dir.map((v, k) => -v - side[k] * tan), ld = Math.hypot(...d0), d = d0.map((v) => v / ld);
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n, p = from.map((v, k) => v + f * (to[k] - v));
      b.screw({ pos: p.map((v, k) => v + dir[k] * 19 + side[k] * 19 * tan), dir: d, through: 19 / Math.cos(Math.PI / 12), receive: tOnt, insertion: Math.min(12, tOnt - 6), type: 'skewScrew', label: `pocket hole + glue (${label})` });
    }
    b.glueSeamLine(from, to); b.glue(1); nPocket += n;
  };
  const pocket = connection === 'pocket';
  const connect = (from, to, dir, label, side, tOnt) => (pocket && side ? pockets(from, to, dir, label, side, tOnt) : dowels(from, to, dir, label));
  const LOWER = [0, 0, -1], UPPER = [0, 0, 1];

  const k = { cutout, B, UPPER, D, N, LOWER, X, blind, doorX, dowels, front, fronts, shelves, pl, sheet, pocket, hinge, kind, t, tA, tF, connect, xi, yA, ya, yv, z0, z1 };
  Object.assign(k, corpus(b, o, k));
  Object.assign(k, frontHeights(b, o, k));
  o.afterCarcass?.();
  Object.assign(k, makeFronts(b, o, k));
  const { shelfCounter, nHinge, out, zIn0, zIn1 } = k;
  if (nDowel) b.article('woodDowel', nDowel, 'dowels Ø8 × 35 (fluted) with wood glue: carcass');
  if (nPocket) b.message('info', `Pocket holes: ${nPocket} holes with a pocket-hole jig (Kreg, set to 19 mm) in the hidden side – ${kind === 'upper' ? 'top of the top panel; the bottom gets dowels, since a pocket hole would show there' : 'underside of the bottom, top of rails/top panel'} – with glue in the joint.`);
  return { t, xi, zIn0, zIn1, fronts: out, nHinge, shelves: shelfCounter };
}

/** Front: flush MDF 19, or a frame (stiles + rails MDF 19, dowelled) with a panel MDF 6 in a groove. */
export function frontPanel(b, { x0, x1, z0, z1, y0, front, rail = 70, drawer = false, extra = {} }) {
  const tF = KITCHEN.tF, W = x1 - x0, H = z1 - z0, st = Math.min(70, W / 4);
  const casing = front === 'casing' && H - 2 * rail >= 40 && W - 2 * st >= 60;
  if (!casing) {
    b.sheet({ name: drawer ? 'Drawer front' : 'Door', kind: 'mdf', thickness: tF, min: [x0, y0, z0], max: [x1, y0 + tF, z1], visible: 'front', ...extra, remark: front === 'casing' ? 'flat (too low for a frame), edges R2, painted' : 'edges R2, painted' });
    return { casing: false, rail };
  }
  const name = drawer ? 'Drawer front' : 'Door';
  for (const [xa, xb] of [[x0, x0 + st], [x1 - st, x1]]) b.sheet({ name: `${name} stile`, kind: 'mdf', thickness: tF, min: [xa, y0, z0], max: [xb, y0 + tF, z1], visible: 'front', ...extra, remark: 'groove 6 × 10 on the inside, inner edge profile (quarter round R6)' });
  for (const [za, zb] of [[z0, z0 + rail], [z1 - rail, z1]]) {
    b.sheet({ name: `${name} rail`, kind: 'mdf', thickness: tF, min: [x0 + st, y0, za], max: [x1 - st, y0 + tF, zb], visible: 'front', remark: 'groove 6 × 10, with 2 dowels per end in the stiles' });
    for (const s of [-1, 1]) {
      const xs = s < 0 ? x0 + st : x1 - st;
      for (const dz of [rail * 0.3, rail * 0.7]) b.hole({ pos: [xs + s * 12, y0 + tF / 2, za + dz], dir: [-s, 0, 0], d: 8, L: 35, label: 'dowel Ø8 × 35 + glue (stile–rail)' });
      b.glueSeamLine([xs, y0 + tF / 2, za + 3], [xs, y0 + tF / 2, zb - 3]);
    }
  }
  b.glue(4);
  // panel: 6 mm, 6.5 mm back from the front (recessed), glued in the groove
  b.sheet({ name: `${name} panel`, kind: 'mdf', thickness: 6, min: [x0 + st, y0 + 6.5, z0 + rail], max: [x1 - st, y0 + 12.5, z1 - rail], visible: 'front', remark: 'in the groove of stiles and rails (+ 2 × 10 mm), glued' });
  b.glueSeamLine([x0 + st, y0 + 9.5, z0 + rail + 5], [x0 + st, y0 + 9.5, z1 - rail - 5]);
  b.article('woodDowel', 8, 'dowels Ø8 × 35 in the framed front');
  return { casing: true, rail };
}

/** Levelling feet under the bottom (4, 6 when > 600 wide); returns { xs, yPlinth } for the plinth on clips, 60 mm behind the fronts. */
export function levelFeet(b, { B, D, hP }) {
  const X = B / 2, yv = -D / 2, ya = D / 2;
  const xs = B > 600 ? [-X + 50, 0, X - 50] : [-X + 50, X - 50];
  const yPlinth = yv - KITCHEN.tF + 60;                     // front of the plinth
  for (const x of xs) for (const y of [yPlinth + 16 + 40, ya - 60]) b.hardware({ id: 'levelFoot', pos: [x, y, hP], n: [0, 0, -1], as: [1, 0, 0], size: [50, 50, hP], colour: '#2f2f2f', label: 'adjustable leg', explanation: `adjustable in height (${hP} mm), screwed under the bottom` });
  return { xs, yPlinth };
}

/** Plinth MDF 16 (front, or as: 'y' along the side) on clips on the levelling feet. */
export function plinthPiece(b, { x0, x1, y0, hP, clips, ventGrille = false, name = 'Plinth', as = 'x' }) {
  b.begin(name, `MDF 16 painted, on plinth clips on the levelling feet${as === 'x' ? ', 60 mm behind the fronts' : ''}`);
  const min = as === 'x' ? [x0, y0, 2] : [y0, x0, 2], max = as === 'x' ? [x1, y0 + 16, hP] : [y0 + 16, x1, hP];
  b.sheet({ name, kind: 'mdf', thickness: 16, min, max, visible: as === 'x' ? 'front' : undefined, remark: as === 'x' ? 'bottom 2 mm above the floor (plinth seal underneath)' : 'side plinth: runs round the corner up to the wall, mitred with the front plinth' });
  for (const c of clips) b.hole({ pos: as === 'x' ? [c, y0 + 16 + 0.5, hP / 2] : [y0 + 16 + 0.5, c, hP / 2], dir: as === 'x' ? [0, -1, 0] : [-1, 0, 0], d: 5, L: 8, label: 'plinth clip (clips onto the adjustable leg)' });
  if (ventGrille) b.hardware({ id: 'plinthGrille', pos: [(x0 + x1) / 2, y0 + 2.5, hP / 2], n: [0, -1, 0], as: [1, 0, 0], size: [Math.min(500, x1 - x0 - 100), Math.min(80, hP - 20), 5], colour: '#b8bcc0', label: 'ventilation grille', explanation: 'cut-out in the plinth, air supply for the appliance' });
  b.end();
}

/** Wall cabinet: two concealed hangers at the top rear (on the sides) and a rail on the wall. */
export function cabinetHangers(b, { B, D, z1, t }) {
  const xi = B / 2 - t, ya = D / 2;
  for (const s of [-1, 1]) b.hardware({ id: 'cabinetHanger', pos: [s * xi, ya - 16 - 6 - 40, z1 - t - 60], n: [-s, 0, 0], as: [0, 1, 0], size: [60, 70, 15], label: 'cabinet hanger', explanation: 'concealed in the rear corner, hooks into the rail on the wall; height and depth adjustable' });
  b.article('hangingRail', Math.ceil(B / 2000), 'hanging rail on the wall, with plugs every 300 mm in the wall');
}

const WIDE = 800;                                          // above it a cabinet with doors gets a partition

/** Carcass: sides, bottom, rails, shelves. */
function corpus(b, o, k) {
  const { B, UPPER, LOWER, X, pl, sheet, pocket, kind, t, tA, yA, cutout, connect, xi, ya, yv, z0, z1 } = k;
  b.begin(kind === 'upper' ? 'Wall cabinet carcass' : kind === 'tall' ? 'Tall cabinet carcass' : 'Base cabinet carcass', `${pl.label.replace(/ \(.*/, '')}: side panels, base${kind === 'lower' ? ', front and rear rail' : ', top'}, back in a groove; ${pocket ? 'pocket holes' : 'dowels'} + glue`, { together: !pocket || B > WIDE });
  for (const s of [-1, 1]) sheet('Side panel', [s < 0 ? -X : xi, yv, z0], [s < 0 ? -xi : X, ya, z1], { remark: `groove 6 × 8 for the back, 16 mm from the rear edge; row of holes Ø5 (system 32) for the shelf pins${kind === 'lower' ? '' : ''}` });
  sheet('Bottom', [-xi, yv, z0], [xi, ya, z0 + t], { visible: 'upper' });
  for (const s of [-1, 1]) connect([s * xi, yv + 30, z0 + t / 2], [s * xi, ya - 30, z0 + t / 2], [-s, 0, 0], 'side panel–bottom', kind === 'upper' ? null : LOWER);
  let zTop;                                               // underside of the top panel or rails
  const BACK = [0, 1, 0];                                  // hidden side of an upright rail
  if (cutout) {
    zTop = z1 - CUT_RAIL;
    sheet('Front rail', [-xi, yv, zTop], [xi, yv + t, z1], { remark: 'upright, so the cut-out in the worktop stays clear of it' });
    for (const s of [-1, 1]) connect([s * xi, yv + t / 2, zTop + 1], [s * xi, yv + t / 2, z1 - 1], [-s, 0, 0], 'side panel–rail', BACK);
  } else if (kind === 'lower') {
    zTop = z1 - t;
    sheet('Front rail', [-xi, yv, zTop], [xi, yv + 100, z1], { remark: 'flat, the worktop is screwed to it from below' });
    sheet('Rear rail', [-xi, ya - 100, zTop], [xi, ya, z1]);
    for (const s of [-1, 1]) for (const [y0, y1] of [[yv, yv + 100], [ya - 100, ya]]) connect([s * xi, y0 + 25, zTop + t / 2], [s * xi, y1 - 25, zTop + t / 2], [-s, 0, 0], 'side panel–rail', UPPER);
  } else {
    zTop = z1 - t;
    sheet('Top', [-xi, yv, zTop], [xi, ya, z1]);
    for (const s of [-1, 1]) connect([s * xi, yv + 30, zTop + t / 2], [s * xi, ya - 30, zTop + t / 2], [-s, 0, 0], 'side panel–top', UPPER);
  }
  // through this rail the cabinet is screwed to the wall: an open drawer with pans, or a child on it, tips it otherwise
  if (kind !== 'upper') {
    const zw = (cutout ? z1 : zTop) - WALL_RAIL, zu = cutout ? z1 : zTop, yr = yA - tA;
    sheet('Wall rail', [-xi, yr - t, zw], [xi, yr, zu], { remark: 'against the back panel; carries the wall screws' });
    for (const s of [-1, 1]) connect([s * xi, yr - t / 2, zw + 8], [s * xi, yr - t / 2, zu - 8], [-s, 0, 0], 'side panel–wall rail', BACK);
    b.sheet({ name: 'Wall filler', kind: 'mdf', thickness: 16, min: [-xi, yA, zw], max: [xi, ya, zTop], remark: 'fills the space between back panel and wall behind the wall rail; glued on' });
    b.glueSeamLine([-xi + 20, yA, (zw + zTop) / 2], [xi - 20, yA, (zw + zTop) / 2]); b.glue(1);
    for (const s of [-1, 1]) b.hole({ pos: [s * (xi - 60), yr - t, zw + 26], dir: [0, 1, 0], d: 6, L: t + tA + 16, label: 'wall: screw 6 × 100 in a stud or a plug' });
  }
  return { zTop };
}

/** Front heights, fixed shelves at an appliance niche, back panel and divider. */
function frontHeights(b, o, k) {
  const { B, N, LOWER, doorX, fronts, pl, kind, t, tA, connect, xi, yA, yv, z0, z1, zTop } = k;
  let zf = kind === 'lower' ? z0 : z0 + N / 2;
  const out = [];
  const zL = (kind === 'lower' ? z1 - N : z1 - N / 2);
  const sumFixed = fronts.reduce((s, f) => s + (f.fixed ? f.h : 0), 0), sum = fronts.reduce((s, f) => s + (f.fixed ? 0 : f.h), 0);
  const scale = sum ? (zL - zf - (fronts.length - 1) * N - sumFixed) / sum : 1;
  for (const f of fronts) { const h = f.fixed ? f.h : f.h * scale; out.push({ ...f, z0: zf, z1: zf + h }); zf += h + N; }
  const zIn0 = z0 + t, zIn1 = zTop;

  // fixed shelves below and above an appliance niche (open niche or fridge): the appliance stands on the lower one
  const fixedOnes = [];
  for (const f of out) {
    if (f.kind !== 'niche' && f.appliance !== 'fridge') continue;
    if (f.z0 - t > zIn0 + 1) fixedOnes.push({ z0: f.z0 - t, z1: f.z0, name: 'Fixed shelf (below the appliance)', vent: 0 });
    if (f.z1 + t < zIn1 - 1) fixedOnes.push({ z0: f.z1, z1: f.z1 + t, name: 'Fixed shelf (above the appliance)', vent: f.appliance === 'fridge' ? 50 : 0 });
  }
  if (fixedOnes.length) {
    for (const v of fixedOnes) {
      b.sheet({ name: v.name, kind: pl.kind, thickness: t, min: [-xi, yv, v.z0], max: [xi, yA - tA - v.vent, v.z1], remark: v.vent ? `${v.vent} mm shorter than the shelves: ventilation gap at the back (fridge)` : 'carries the appliance (± 40 kg)' });
      for (const s of [-1, 1]) connect([s * xi, yv + 30, (v.z0 + v.z1) / 2], [s * xi, yA - tA - v.vent - 30, (v.z0 + v.z1) / 2], [-s, 0, 0], 'side panel–fixed shelf', LOWER);
    }
  }
  const boardLower = (f) => Math.max(zIn0, f.z0, ...fixedOnes.filter((v) => v.z1 <= f.z0 + t + 1).map((v) => v.z1));
  const boardUpper = (f) => Math.min(zIn1, f.z1, ...fixedOnes.filter((v) => v.z0 >= f.z1 - t - 1).map((v) => v.z0));

  // fixed divider in wide cabinets with doors, behind the seam (otherwise the shelves sag); dowelled at both ends, so glued with the carcass
  const doorBay = fronts.some((f) => f.kind === 'door' && !f.appliance);
  const between = !doorX && doorBay && B > WIDE && fronts.every((f) => f.kind === 'door' || f === fronts[fronts.length - 1]);
  if (between) for (const f of out) if (f.kind === 'door' && !f.appliance) partition(b, f, { ...k, zIn0, zIn1 });

  // back panel: in the groove, glued; open behind an appliance (ventilation, plug)
  const open = out.filter((f) => f.kind === 'niche' || f.appliance === 'fridge').map((f) => [f.z0 - t / 2, f.z1 + t / 2]);
  let pieces = [[z0 + t, zTop]];
  for (const [a, c] of open) pieces = pieces.flatMap(([p, q]) => [[p, Math.min(q, a)], [Math.max(p, c), q]]).filter(([p, q]) => q - p > 40);
  for (const [p, q] of pieces) {
    b.sheet({ name: 'Back panel', kind: 'mdf', thickness: tA, min: [-xi, yA - tA, p], max: [xi, yA, q], remark: open.length ? 'in the groove of the side panels (8 deep), glued; open behind the appliance' : 'in the groove of sides, bottom and top (8 deep), glued: squares up the cabinet' });
    for (const s of [-1, 1]) b.glueSeamLine([s * xi, yA - tA / 2, p + 20], [s * xi, yA - tA / 2, q - 20]);
    if (p <= z0 + t + 1) b.glueSeamLine([-xi + 20, yA - tA / 2, z0 + t], [xi - 20, yA - tA / 2, z0 + t]);
    b.glue(2);
  }
  b.end();                                                // carcass
  return { boardUpper, boardLower, between, out, zIn0, zIn1 };
}

/** Fixed divider behind the seam of two doors. */
function partition(b, f, { pl, kind, t, tA, dowels, yA, yv, zIn0, zIn1 }) {
  const zt0 = Math.max(zIn0, f.z0), zt1 = Math.min(zIn1, f.z1), ys = [yv + 30, yA - tA - 30];
  b.sheet({ name: 'Partition', kind: pl.kind, thickness: t, min: [-t / 2, yv, zt0], max: [t / 2, yA - tA - (kind === 'upper' ? 0 : t), zt1], remark: 'fixed: keeps the shelves short and the cabinet straight' });
  dowels([0, ys[0], zt0], [0, ys[1], zt0], [0, 0, 1], 'bottom–partition');
  if (zt1 >= zIn1 - 1) dowels([0, ys[0], zt1], [0, ys[1], zt1], [0, 0, -1], kind === 'lower' ? 'rail–partition' : 'top–partition');
}

/** Fronts: doors, drawers and blind front. */
function makeFronts(b, o, k) {
  const { B, UPPER, D, N, LOWER, X, blind, doorX, dowels, front, shelves, pl, boardUpper, boardLower, pocket, hinge, kind, t, tA, tF, between, out, connect, xi, yA, yv, z0, zIn0, zIn1, zTop } = k;
  const yF1 = yv, yF0 = yv - tF;                           // fronts against the front of the carcass
  const xF0 = -X + N / 2, xF1 = X - N / 2;
  let nHinge = 0, shelfCounter = 0;
  // blind front (corner cabinet): flush, over the full front height, fixed from the inside
  if (blind) {
    b.begin('Blind front', 'flat MDF 19 for the blind part of the corner cabinet; the cabinet in the other leg butts against it');
    b.sheet({ name: 'Blind front', kind: 'mdf', thickness: tF, min: [blind.x0, yF0, out[0].z0], max: [blind.x1, yF1, out[out.length - 1].z1], visible: 'front', remark: 'painted like the fronts; the visible part next to the door is the filler strip' });
    const xa = Math.max(blind.x0, -xi) + 30, xb = Math.min(blind.x1, xi) - 30;
    connect([xa, yv, z0 + t / 2], [xb, yv, z0 + t / 2], [0, 1, 0], 'bottom–blind front', pocket ? LOWER : null, tF);
    connect([xa, yv, zTop + t / 2], [xb, yv, zTop + t / 2], [0, 1, 0], 'rail–blind front', pocket ? UPPER : null, tF);
    b.end();
  }
  const shelvesIn = (za, zb2, nL, bays) => {
    for (let k = 1; k <= nL; k++) {
      const z = za + (k * (zb2 - za)) / (nL + 1) - t / 2;
      for (const [xa, xb] of bays) {
        const lp = b.sheet({ name: 'Shelf', kind: pl.kind, thickness: t, min: [xa + 1, yv + 3, z], max: [xb - 1, yA - tA - 2, z + t], visible: 'upper', remark: 'loose on 4 shelf supports Ø5; front 3 mm set back' });
        lp.loose = 'on shelf pins';
        for (const xs2 of [xa, xb]) for (const y of [yv + 50, yA - tA - 50]) {
          const sx = xs2 === xa ? 1 : -1;
          b.hole({ pos: [xs2 - sx * 0.5, y, z - 6], dir: [-sx, 0, 0], d: 5, L: 12, label: 'hole row Ø5 × 12 (32 system)' });
          b.hardware({ id: 'shelfPin', pos: [xs2, y, z - 3], n: [sx, 0, 0], as: [0, 1, 0], size: [16, 6, 6], label: 'shelf support Ø5' });
        }
        // long shelf (> 900): front lath 40 high glued under the front edge to stiffen it
        if (xb - xa > 900) {
          b.sheet({ name: 'Shelf front strip', kind: pl.kind, thickness: t, min: [xa + 1, yv + 3, z - 40], max: [xb - 1, yv + 3 + t, z], remark: 'glued under the front of the shelf (+ 3 pocket holes or dowels)' });
          b.glueSeamLine([xa + 20, yv + 3 + t / 2, z], [xb - 20, yv + 3 + t / 2, z]); b.glue(1);
        }
        shelfCounter++;
      }
      const Lv = bays[0][1] - bays[0][0], w = D - 30;
      // with front lath: equivalent thickness from I = w·t³/12 + t·(t + 40)³/12
      const tEq = Lv > 900 ? Math.cbrt(t ** 3 + (t * (t + 40) ** 3) / w) : t;
      b.bending({ name: Lv > 900 ? 'Shelf with front strip (plates, pans)' : 'Shelf (plates, pans)', L: Lv, t: tEq, w, P: 0.625 * 0.5 * Lv, E: pl.kind === 'mdf' ? 3500 : 8000, fmd: pl.kind === 'mdf' ? 8 : 20, duration: 'long' });
    }
  };
  for (const [i, f] of out.entries()) {
    const hF = f.z1 - f.z0;
    if (f.kind === 'niche') continue;                       // open niche: the appliance has its own front
    if (f.kind === 'door' && f.appliance === 'fridge') {
      // fridge front: on the door of the built-in fridge (sliding guides), no hinges of its own
      b.begin(`Fridge front ${Math.round(xF1 - xF0)} × ${Math.round(hF)}`, 'front on the door of the built-in fridge, with the supplied sliding-door guides');
      frontPanel(b, { x0: xF0, x1: xF1, z0: f.z0, z1: f.z1, y0: yF0, front, rail: 70, extra: { loose: 'on the fridge door (sliding door guides)' } });
      for (const z of [f.z0 + hF * 0.25, f.z0 + hF * 0.75]) b.hardware({ id: 'slidingDoorHardware', count: z < f.z0 + hF / 2 ? 1 : 0, pos: [xF1 - 60, yF1, z], n: [0, 1, 0], as: [0, 0, 1], size: [200, 30, 8], label: 'sliding-door guide', explanation: 'on the back of the front, slides in the guide on the fridge door' });
      const xg = hinge === 'left' ? xF1 - 40 : xF0 + 40;
      pull(b, { pos: [xg, yF0, f.z1 - Math.min(400, hF / 3)], n: [0, -1, 0], as: [0, 0, 1], long: true });
      b.end();
      continue;
    }
    if (f.kind === 'flap') {
      const asmK = b.begin(`Flap ${Math.round(xF1 - xF0)} × ${Math.round(hF)}`, 'flap opens upwards: Blum AVENTOS HK top (2 lift fittings) + 2 CLIP top hinges on the top panel');
      const fr = frontPanel(b, { x0: xF0, x1: xF1, z0: f.z0, z1: f.z1, y0: yF0, front, rail: hF > 300 ? 70 : 50 });
      for (const x of [-X + 100, X - 100]) {
        b.hole({ pos: [x, yF1, f.z1 - 22.5], dir: [0, -1, 0], d: 35, L: 13, label: 'cup hole Ø35 × 13 (hinge)' });
        b.hardware({ id: 'cupHinge', leafId: asmK, pos: [x, yv + 37, zTop], n: [0, 0, -1], as: [0, 1, 0], hingeAxis: [1, 0, 0], pin: [0, yF0, f.z1], size: [50, 40, 12], label: 'hinge CLIP top 120° (flap)', explanation: 'mounting plate under the top panel, 37 mm from the front' });
        nHinge++;
      }
      for (const s of [-1, 1]) b.hardware({ id: 'aventos_hk', count: s < 0 ? 1 : 0, pos: [s * xi, yv + 70, zTop - 110], n: [-s, 0, 0], as: [0, 0, 1], size: [180, 70, 25], colour: '#d8d8d8', label: 'AVENTOS HK top', explanation: 'power unit on the side panel, arm on the flap (stays in any position)' });
      pull(b, { pos: [0, yF0, fr.casing ? f.z0 + fr.rail / 2 : f.z0 + 50], n: [0, -1, 0], as: [1, 0, 0], long: xF1 - xF0 > 700, pair: xF1 - xF0 > 700, steel: { label: 'handle (at the bottom of the flap)' } });
      b.end();
      shelvesIn(boardLower(f), boardUpper(f), f.shelves ?? 0, [[-xi, xi]]);
      continue;
    }
    if (f.kind === 'door') {
      const two = !doorX && B > 600;
      const pages = doorX ? [[doorX.x0, doorX.x1, doorX.side]] : two ? [[xF0, -N / 2, 'left'], [N / 2, xF1, 'right']] : [[xF0, xF1, hinge]];
      for (const [xa, xb, side] of pages) {
        const asmD = b.begin(`Door ${Math.round(xb - xa)} × ${Math.round(hF)}`, front === 'casing' ? 'framed front: stiles and rails MDF 19 with dowels, panel MDF 6 in a groove' : 'flat front MDF 19, painted');
        frontPanel(b, { x0: xa, x1: xb, z0: f.z0, z1: f.z1, y0: yF0, front, rail: hF > 300 ? 70 : 50 });
        // cup hinges: cup Ø35 in the door (22.5 from the edge), mounting plate on the side (37 from the front)
        const left = side === 'left', xs = left ? -xi : xi, xKom = left ? xa + 22.5 : xb - 22.5;
        const n = countHinges(hF), dz = Math.min(100, hF / 4);
        const zs = Array.from({ length: n }, (_, k) => f.z0 + dz + (k * (hF - 2 * dz)) / (n - 1));
        for (const z of zs) {
          b.hole({ pos: [xKom, yF1, z], dir: [0, -1, 0], d: 35, L: 13, label: 'cup hole Ø35 × 13 (hinge)' });
          b.hardware({ id: 'cupHinge', leafId: asmD, pos: [xs, yv + 37, z], n: [left ? 1 : -1, 0, 0], as: [0, 1, 0], hingeAxis: [0, 0, 1], pin: [left ? xa : xb, yF0, 0], size: [50, 40, 12], label: 'hinge CLIP top BLUMOTION', explanation: `door ${side}: mounting plate on the side panel, 37 mm from the front` });
          nHinge++;
        }
        // handle: vertical on the lock side, at ± 1/4 from the top (base cabinet) or bottom (wall cabinet)
        const xg = left ? xb - 40 : xa + 40, lang = hF > 1200;
        const zg = kind === 'upper' || (kind === 'tall' && f.z0 > z0 + 900) ? f.z0 + Math.min(120, hF / 3) : f.z1 - Math.min(120, hF / 3);
        pull(b, { pos: [xg, yF0, zg], n: [0, -1, 0], as: [0, 0, 1], long: lang });
        b.end();
      }
      // loose shelves on shelf pins, evenly divided over the door bay
      shelvesIn(boardLower(f), boardUpper(f), f.shelves ?? shelves, two && between ? [[-xi, -t / 2], [t / 2, xi]] : [[-xi, xi]]);
    } else {
      // drawer: front + Legrabox (sides with runners) + bottom and back MDF 16
      const tb = 16, zBottom = i === 0 ? zIn0 + 5 : Math.max(f.z0 + 12, boardLower(f) + 5), top = Math.min(f.z1 - 5, boardUpper(f) - 5);
      const [id, hz] = (DRAWER.filter(([, h2, m]) => hF >= m && zBottom + h2 <= top).pop() ?? DRAWER[0]);
      b.begin(`Drawer ${Math.round(xF1 - xF0)} × ${Math.round(hF)}`, `LEGRABOX ${id.slice(-1).toUpperCase()} (side ${hz} high), base and back MDF 16; front ${front === 'casing' ? 'frame' : 'flush'}`);
      const fr = frontPanel(b, { x0: xF0, x1: xF1, z0: f.z0, z1: f.z1, y0: yF0, front, rail: hF > 300 ? 70 : 50, drawer: true });
      const NL = Math.min(500, Math.floor((yA - tA - yv - 10) / 50) * 50);   // nominal drawer length
      const xb0 = -xi + 17.5, xb1 = xi - 17.5;
      b.sheet({ name: 'Drawer bottom', kind: 'mdf', thickness: tb, min: [xb0, yv, zBottom], max: [xb1, yv + NL, zBottom + tb], remark: `${Math.round(xb1 - xb0)} wide (clear width − 35), screwed into the LEGRABOX sides` });
      const zAch1 = Math.min(zBottom + tb + hz - 20, top);
      b.sheet({ name: 'Drawer back', kind: 'mdf', thickness: tb, min: [xb0, yv + NL - tb, zBottom + tb], max: [xb1, yv + NL, zAch1], remark: 'on the bottom, screwed to the rear corners of the sides' });
      for (const x of [xb0 + 40, (xb0 + xb1) / 2, xb1 - 40]) b.screw({ pos: [x, yv + NL - tb / 2, zBottom], dir: [0, 0, 1], through: tb, receive: zAch1 - zBottom - tb, insertion: 25, type: 'woodScrew', label: 'drawer bottom–back panel (from below)' });
      for (const s of [-1, 1]) b.hardware({ id, count: s < 0 ? 1 : 0, pos: [s * xi, yv + NL / 2, zBottom + hz / 2], n: [-s, 0, 0], as: [0, 1, 0], size: [NL, hz, 13], colour: '#8a8d91', label: `LEGRABOX ${id.slice(-1).toUpperCase()} side + runner`, explanation: 'runner on the side panel (32 system), side clips onto it' });
      // front on the LEGRABOX front fixing: 2 holes Ø10 per side in the back of the front
      for (const s of [-1, 1]) for (const dz of [hz * 0.3, hz * 0.7]) b.hole({ pos: [s * (xi - 25), yF1 + 1, zBottom + dz], dir: [0, -1, 0], d: 10, L: 12, label: 'front fixing Ø10 × 12 (LEGRABOX)' });
      const lang = xF1 - xF0 > 700;
      pull(b, { pos: [0, yF0, fr.casing ? f.z1 - fr.rail / 2 : hF < 200 ? (f.z0 + f.z1) / 2 : f.z1 - 50], n: [0, -1, 0], as: [1, 0, 0], long: lang, pair: lang });
      b.end();
    }
  }
  return { shelfCounter, nHinge };
}
