// Storage shed against a wall (väggförråd): shallow timber-framed cabinet with shiplap boards, Z-doors in front and a lean-to roof (high
// against the wall, low in front) of råspont with underlay and shingles.
// Axes: x = width, y = depth (front −, wall +), z = height.
import { dripEdge, roofBoarding, roofCovering, bargeboard, tailCut } from '../blocks/roof.js';
import { balance, carryInfo } from '../blocks/moving.js';
import { rad, norm } from '../core/geo.js';
import { axes, bevelledSurface } from '../blocks/basis.js';
import { finishParameter, fixMatParameter, snowParameter } from '../blocks/parameters.js';
import { reportPermit } from '../blocks/permit.js';
import { driftShape, snowShape } from '../core/loads.js';
import { bendingStrength } from '../core/strength.js';
import { framedDoor } from '../blocks/door.js';
import { glazing } from '../blocks/window.js';
import { translated } from '../blocks/moveTo.js';
import { screwsAcross } from '../blocks/distribute.js';

const GROUPS = ['pressureTreated', 'panel', 'deckingBoards', 'joinery'];   // framing pressure-treated, cladding ytterpanel, floor decking

export const shed = { // variant of #26: storage against the garage
  id: 'shed', name: 'Lean-to storage shed', sv: 'Väggförråd / redskapsskåp', category: 'Outbuildings', outside: true,
  description: 'Shallow storage against the side wall of a garage or house: stud framing with vertical weatherboards, one or two Z-doors, shelves inside and a mono-pitch roof with shingles sloping forward away from the wall.',
  parameters: [
    { id: 'width', label: 'Width', group: 'Dimensions', type: 'number', unit: 'mm', min: 800, max: 4000, step: 10, defaultValue: 1500 },
    { id: 'depth', label: 'Depth (framing)', group: 'Dimensions', type: 'number', unit: 'mm', min: 400, max: 900, step: 10, defaultValue: 500 },
    { id: 'height', label: 'Front height (top of roof edge)', group: 'Dimensions', type: 'number', unit: 'mm', min: 1850, max: 2300, step: 10, defaultValue: 2000 },
    { id: 'roofPitch', label: 'Roof pitch', group: 'Dimensions', type: 'number', unit: '°', min: 14, max: 30, step: 1, defaultValue: 18, hint: 'shingles: at least 14°' },
    { id: 'doors', label: 'Doors', group: 'Layout', type: 'choice', defaultValue: '2', options: [{ value: '1', label: '1 door' }, { value: '2', label: '2 doors (double)' }, { value: '3', label: '3 doors (double + single, intermediate stud)' }, { value: '4', label: '4 doors (2 × double, intermediate stud)' }], hint: 'per door 350–1000 mm wide; otherwise the nearest suitable number is chosen' },
    { id: 'doorCasing', label: 'Door frame', group: 'Layout', type: 'choice', defaultValue: 'outside', options: [{ value: 'outside', label: 'outdoor (visible frame with braces)' }, { value: 'inside', label: 'inside (flat boards outside)' }], hint: 'studs, rails and braces on the outside or inside of the doors' },
    { id: 'shelves', label: 'Shelves', group: 'Layout', type: 'number', min: 0, max: 5, step: 1, defaultValue: 3 },
    { id: 'window', label: 'Window in the side', group: 'Layout', type: 'choice', defaultValue: 'none', options: [{ value: 'none', label: 'none' }, { value: 'right', label: 'right' }, { value: 'left', label: 'left' }, { value: 'both', label: 'both sides' }], hint: 'fixed window between the studs, from ± 550 mm depth' },
    { id: 'backWall', label: 'Own back wall', group: 'Layout', type: 'tick', defaultValue: true, hint: 'recommended: wall stays dry and ventilated' },
    fixMatParameter('hotDipGalvanised'),
    snowParameter(),
    finishParameter('linseedPaint'),
  ],
  groups: () => GROUPS,
  build(p, b) {
    const c = layout(p, b);
    if (!c) return;
    foundation(c);
    framing(c);
    rafters(c);
    walls(c);
    roof(c);
    front(c);
    doors(c);
    shelves(c);
    strengthAndInfo(c);
  },
};

// The parts share their values through one object `c` (see the layout function).

/** Divide a width over boards of 95 with gap g. */
const slats = (x0, x1, g = 3) => {
  const n = Math.ceil((x1 - x0 + g) / (95 + g) - 1e-6), w = (x1 - x0 - (n - 1) * g) / n;
  return Array.from({ length: n }, (_, i) => [x0 + i * (w + g), x0 + i * (w + g) + w]);
};

/** Sizes, roof geometry, number of doors and openings, door lintel by snow load; null (with an error) when not possible. */
function layout(p, b) {
  const B = p.width, D = p.depth, X = B / 2, yv = -D / 2, ya = D / 2;
  const a = rad(p.roofPitch), ta = Math.tan(a), ca = Math.cos(a), sa = Math.sin(a);
  const st = '45x70', solePlate = '45x95', ball = '45x95', clad = '22x95', floor = '28x120', rasp = '20x95';
  const ov = 150;                                     // roof overhang in front (above the doors)
  const zS = 95, zV = zS + 28;                        // top of the foundation / floor
  const tRoof = 20 + 5;                                // råspont + underlay/shingles
  // the underside of the rafter passes through the front upper corner of the door lintel (y = yv, z = zF)
  const zF = Math.round(p.height - (-ov * ta + (95 + tRoof) / ca));
  const zU = (y) => zF + (y - yv) * ta;              // underside of the rafters
  const zT = (y) => zU(y) + 95 / ca;                  // top of the rafters
  const yAch = ya + (p.backWall ? 22 : 0);          // rear (against the wall)
  // door beam and back rail are bevelled at the top, so the rafters lie on their whole thickness: highest edge of both
  const slant = 45 * ta, zA = zF + slant, zB = zU(ya);
  // openings: 1 or 2 doors per opening, middle studs between them. Number of doors: 350–850 mm per door; when the choice does not fit, take
  // the nearest number that does
  let nDoor = +p.doors;
  // door width after the stop boards (2 × 98 on the outside, 145 per middle stud) and gaps
  const doorB = (n) => (B - 196 - (Math.ceil(n / 2) - 1) * 145 - 6 * n) / n;
  // frame inside: the frame also has to stay clear of the door stops, so slightly wider doors are needed
  const bMin = p.doorCasing === 'inside' ? 420 : 350;
  const fits = (n) => doorB(n) >= bMin && doorB(n) <= 1000;
  if (!fits(nDoor)) {
    const candidates = [1, 2, 3, 4].filter(fits);
    const fresh = candidates.length ? candidates.reduce((a2, c2) => (Math.abs(c2 - nDoor) < Math.abs(a2 - nDoor) ? c2 : a2)) : (B / 4 > 1000 ? 4 : 1);
    b.adjusted(`${nDoor} ${nDoor === 1 ? 'door becomes' : 'doors become'} ${Math.round(doorB(nDoor))} mm wide (${bMin}–1000 mm is right): ${fresh} ${fresh === 1 ? 'door' : 'doors'} used.`);
    nDoor = fresh;
  }
  const m = Math.ceil(nDoor / 2);
  // middle studs: openings in proportion to the number of doors (double = 2, single = 1) → all doors equally wide
  const perOpening = Array.from({ length: m }, (_, k) => (nDoor % 2 === 1 && k === m - 1 ? 1 : 2));
  const xc = Array.from({ length: m - 1 }, (_, j) => -X + (B * perOpening.slice(0, j + 1).reduce((a2, c2) => a2 + c2, 0)) / nDoor);
  const opening = (k) => [k === 0 ? -X + 45 : xc[k - 1] + 22.5, k === m - 1 ? X - 45 : xc[k] - 22.5];
  const oMax = Math.max(...Array.from({ length: m }, (_, k) => opening(k)[1] - opening(k)[0]));
  // snow on the roof: against a taller building snow drifts (shape factor up to 4, EN 1991-1-3 5.3.6; assumption: house 10 m deep, 3 m
  // higher); plus own weight of the roof 0.3 kN/m² (γ 1.2/1.5)
  const muSnow = Math.max(snowShape(p.roofPitch), driftShape({ b2: (yAch - yv + ov) / 1000, h: 3, sk: +p.snow })), qRoof = (muSnow * +p.snow + 0.24) * 1e-3;
  // door lintel: smallest height that carries the snow load on half the roof depth, at its lowest edge along the bevel (too little
  // left of a graded beam counts as ungraded timber)
  const qS = qRoof * ((ya + (p.backWall ? 22 : 0) - (yv - ov)) / 2) * 1.5;
  const sig = (h) => 1.5 * (0.625 * qS * (oMax + 45) * (oMax + 45) / 4) / (45 * h * h / 6);
  const hDb = [145, 170, 195, 220].find((h) => sig(h - slant) <= bendingStrength({ t: h - slant, w: 45, duration: 'medium', serviceClass: 2, outdoor: true })) ?? 220;
  const lath = `45x${hDb}`;
  const zDb = zA - hDb;                               // underside of the door lintel
  if (zDb - zV < 1400) { b.message('error', `Doorway too low (${Math.round(zDb - zV)} mm): raise the front.`); b.abort(); return null; }
  if (D < 400) { b.message('error', 'Too shallow.'); b.abort(); return null; }
  // x positions of rafters, floor joists and rear studs: max. 600 centres
  const nV = Math.max(1, Math.ceil((B - 45) / 600));
  const xs = Array.from({ length: nV + 1 }, (_, i) => -X + (i * (B - 45)) / nV);   // left side of every stud
  return {
    p, b, B, D, X, yv, ya, ta, ca, sa, st, solePlate, ball, clad, floor, rasp, ov, zS, zV, tRoof, zF, zU, zT, yAch, zB,
    qRoof, muSnow, nDoor, m, xc, opening, oMax, hDb, lath, zDb, slant, zA, nV, xs,
  };
}

/** Foundation (front and rear beam), floor joists and floor boards. */
function foundation(c) {
  const { b, D, X, yv, ya, solePlate, floor, zS, zV, xs } = c;
  for (const [name, y0] of [['Front foundation', yv], ['Rear foundation', ya - 45]]) {
    b.block({ name, section: solePlate, min: [-X, y0, 0], max: [X, y0 + 45, zS] });
  }
  for (const x0 of xs) {
    b.block({ name: 'Floor joist', section: solePlate, min: [x0, yv + 45, 0], max: [x0 + 45, ya - 45, zS] });
    for (const [y, d] of [[yv, 1], [ya, -1]]) b.screw({ pair: true, pos: [x0 + 22.5, y, zS / 2], dir: [0, d, 0], through: 45, receive: D - 90, insertion: 80, type: 'structuralScrew6', label: 'foundation–floor joist' });
  }
  {
    const g = 5, n = Math.ceil((D + g) / (120 + g) - 1e-6), bw = (D - (n - 1) * g) / n;
    for (let i = 0; i < n; i++) {
      const y0 = yv + i * (bw + g);
      b.block({ name: 'Floor board', section: floor, rip: bw < 119.99 ? bw : undefined, ripCuts: 1, min: [-X, y0, zS], max: [X, y0 + bw, zV] });
      // the outer boards lie on the beam as well: one screw in the beam, two in the joist
      for (const x0 of xs) for (const yy of bw >= 60 ? [y0 + bw * 0.27, y0 + bw * 0.73] : [y0 + bw / 2]) {
        const mixed = (i === 0 || i === n - 1) && yy > yv + 45 && yy < ya - 45;
        for (const dx of mixed ? [-11, 11] : [0]) b.screw({ pos: [x0 + 22.5 + dx, yy, zV], dir: [0, 0, -1], through: 28, receive: 95, insertion: 27, type: 'deckScrew', label: 'floor board–beam' });
      }
    }
  }
  b.message('info', 'Foundation: set the floor joists on concrete slabs or plinth blocks (frost-proof enough for a light shed), level, with gravel underneath. Keep 20 mm between the back wall and the house wall for ventilation.');
}

/** Framing: front studs with side rail, middle studs, rear studs, door lintel and rear rail. */
function framing(c) {
  const { p, b, B, D, X, yv, ya, st, ball, zV, zU, zB, xc, hDb, lath, zDb, slant, xs } = c, zv = zU(yv + 22.5), zr = zU(ya - 22.5);
  const beamScrew = zv - zDb > 140 ? 'structuralScrew8' : 'structuralScrew6';        // 6 mm is sold up to 200 long
  // stud on the floor: 2 angled structural screws (20°) from the outside through floor and foundation (the cladding covers the heads) – no
  // angle brackets (bracket lesson 2)
  const bevelled = (xm, yFace, towardInside) => { for (const dx of [-11, 11]) b.screw({ pos: [xm + dx, yFace, zV + 35], dir: [0, towardInside * 0.342, -0.94], through: 37, receive: 120, insertion: 63, type: 'structuralScrew5', label: 'stud–floor–foundation (angled)' }); };
  for (const s of [1, -1]) {
    const x0 = s > 0 ? X - 45 : -X;
    b.block({ name: 'Front stud', section: st, min: [x0, yv, zV], max: [x0 + 45, yv + 70, zDb] });
    bevelled(x0 + 22.5, yv, 1);
    // side rail halfway (nailing rail for the cladding)
    const zm = Math.round((zV + zDb) / 2);
    b.block({ name: 'Side rail', section: st, min: [x0, yv + 70, zm], max: [x0 + 45, ya - 70, zm + 70] });
    for (const [y, d] of [[yv, 1], [ya, -1]]) for (const dz of [-15, 15]) b.screw({ pos: [x0 + 22.5, y, zm + 35 + dz], dir: [0, d, 0], through: 70, receive: D - 140, insertion: 80, type: 'structuralScrew6', label: 'stud–side rail' });
  }
  for (const x of xc) {
    b.block({ name: 'Front intermediate stud', section: st, min: [x - 22.5, yv, zV], max: [x + 22.5, yv + 70, zDb] });
    bevelled(x, yv, 1);
    b.screw({ pos: [x, yv + 22.5, zv], dir: [0, 0, -1], through: zv - zDb, receive: 400, insertion: 80, type: beamScrew, label: 'door beam–intermediate stud' });
  }
  for (const x0 of xs) {
    b.block({ name: 'Rear stud', section: st, min: [x0, ya - 70, zV], max: [x0 + 45, ya, zB - 95] });
    bevelled(x0 + 22.5, ya, -1);
  }
  // door lintel (front, on edge) and rear rail
  const bevelledBeam = (name, section, y, z0, h, extra = {}) => b.part({ ...extra,
    name, section, poly: [[X, y, z0], [-X, y, z0], [-X, y, z0 + h - slant], [X, y, z0 + h - slant]], n: [0, 1, 0], as: [-1, 0, 0], length: B,
    translate: [[0, 0, 0], [0, 0, 0], [0, 0, slant], [0, 0, slant]], remark: `top bevelled at ${p.roofPitch}° to the roof pitch: ${Math.round(slant)} mm lower at the front` });
  bevelledBeam('Door beam', lath, yv, zDb, hDb, hDb > 195 ? { groups: ['structural'] } : {});      // 220 is not sold treated; it stays dry behind the cladding
  for (const s of [1, -1]) b.screw({ pos: [s * (X - 22.5), yv + 22.5, zv], dir: [0, 0, -1], through: zv - zDb, receive: 400, insertion: 80, type: beamScrew, label: 'door beam–stud' });
  bevelledBeam('Back rail', ball, ya - 45, zB - 95, 95);
  for (const x0 of xs) b.screw({ pos: [x0 + 22.5, ya - 22.5, zr], dir: [0, 0, -1], through: zr - zB + 95, receive: 400, insertion: 80, type: 'structuralScrew6', label: 'back rail–stud' });
}

/** Rafters on door beam and back rail, with storm anchors and blocking between them. */
function rafters(c) {
  const { p, b, yv, ya, ta, ca, sa, ball, ov, zU, zT, yAch, xs } = c;
  const yf = yv - ov;                                 // front of the rafters (plumb cut)
  const low = tailCut({ yE: yf, yW: yv - 22, zU, zF: zT(yf) - 95 });   // steep roof: the fascia of 95 covers the whole end
  for (const x0 of xs) {
    const poly = [...low.map(([y, z]) => [x0, y, z]), [x0, yAch, zU(yAch)], [x0, yAch, zT(yAch)], [x0, yf, zT(yf)]];
    b.part({ name: 'Rafter', section: ball, poly, n: [1, 0, 0], as: norm([0, 1, ta]), length: (yAch - yf) / ca + 95 * ta, angleA: p.roofPitch, angleB: p.roofPitch, remark: low.length > 1 ? 'both ends vertical in place; underside of the tail cut to the height of the fascia' : 'ends square (vertical in place)' });
    // bracket on the shed side (the last rafter on its left: not outside the side wall)
    const final = x0 === Math.max(...xs);
    for (const y of [yv + 22.5, ya - 22.5]) b.angleBracket({ c: [final ? x0 : x0 + 45, y, zU(y)], nA: [0, -sa, ca], nB: [final ? -1 : 1, 0, 0], explanation: 'hurricane tie (takstolsankare): rafters on door beam and back rail' });
  }
  eavesBlocks(c);
  c.yf = yf;
}

/** Roof boarding (råspont), underlay + shingles, drip edge, fascia and bargeboards. */
function roof(c) {
  const { p, b, X, yv, ya, ca, sa, clad, rasp, zT, yAch, yf, xs } = c;
  const dS = [0, ca, sa], nD = [0, -sa, ca];            // up along the roof / normal upwards
  const P0 = [0, yf, zT(yf)];
  const Ls = (yAch - yf) / ca;
  const xD = X + 22 + 30;                               // over cladding/bargeboard + 30 mm
  const nR = Math.ceil(Ls / 95 - 1e-6), bR = Ls / nR;
  const Q = bevelledSurface(P0, dS, nD);
  const rows = Array.from({ length: nR }, (_, i) => ({ a0: i * bR, a1: i * bR + bR, rip: bR < 94.99 ? bR : undefined }));
  roofBoarding(b, Q, { rows, x0: -xD, x1: xD, n: nD, part: { name: 'Roof boarding (råspont)', section: rasp },
    attach: (sm) => { for (const x0 of xs) b.screw({ pair: true, pos: Q(sm, x0 + 22.5, 20), dir: [0, sa, -ca], through: 20, receive: 95, insertion: 30, type: 'woodScrew', label: 'tongue-and-groove boarding–rafter' }); } });
  // underlay + shingles (± 11 kg/m²) with 10 mm overhang in front/at the sides
  const roofM2 = roofCovering(b, Q, { kind: 'shingles', s0: -10 / ca, s1: Ls, x0: -xD - 10, x1: xD + 10, h: 20, n: nD, m2: ((2 * xD + 20) * (Ls + 10)) / 1e6, articles: true });
  // drip edge over the front (low side, above the fascia) and along the sides (over the bargeboard)
  dripEdge(b, Q, { s0: 0, s1: Ls, x0: -xD - 10, x1: xD + 10, hTop: 25, flap: 50, edges: ['begin', 'left', 'right'], dir: dS });
  // fascia in front on the rafter ends
  b.block({ name: 'Fascia', section: clad, min: [-xD + 30, yf - 22, zT(yf) - 95], max: [xD - 30, yf, zT(yf)] });
  for (const x0 of xs) b.screw({ pair: true, pos: [x0 + 22.5, yf - 22, zT(yf) - 47.5], dir: [0, 1, 0], through: 22, receive: 300, insertion: 40, type: 'woodScrew', label: 'fascia–rafter' });
  // bargeboards over the top of the side cladding, under the roof boarding, in the plane of the cladding directly on the rafter
  for (const s of [1, -1]) {
    bargeboard(b, { x: s > 0 ? X : -X - 22, y0: yf, y1: yAch, zTop: zT, h: 95, section: clad, length: (yAch - yf) / ca, angleA: p.roofPitch, angleB: p.roofPitch, remark: 'ends square' });
    for (const yy of [yv + 60, ya - 60]) b.screw({ pos: [s * (X + 22), yy, zT(yy) - 40], dir: [-s, 0, 0], through: 22, receive: 45, insertion: 30, type: 'woodScrew', label: 'bargeboard–rafter' });
  }
  Object.assign(c, { xD, roofM2 });
}

/**
 * Closes the openings between the rafters above the door beam and the back rail: a block 45 × 70 square to the roof on the bevelled
 * timber, and insect mesh over the slit that stays open above it (the ventilation of the roof). Without a back wall the rear stays
 * open to the house wall.
 */
function eavesBlocks(c) {
  const { p, b, yv, ya, ca, sa, st, zU, xs, xc } = c, H = 70, final = xs.length - 1, up = [0, ca, sa], out = [0, -sa, ca];
  let area = 0;
  for (const [y, rear, on] of /** @type {[number, boolean, string][]} */ ([[yv, false, 'door beam'], ...(p.backWall ? [[ya - 45 * ca, true, 'back rail']] : [])])) {
    const P = (x, s, h) => [x, y + s * ca - h * sa, zU(y) + s * sa + h * ca], f = rear ? 45 : 0;       // s up the slope, h square to it; f: outer face
    for (let i = 0; i < final; i++) {
      const a = xs[i] + 45, e = xs[i + 1];                               // a hurricane tie stands at a, in the last bay also at e
      b.part({ name: 'Eaves blocking', section: st, poly: [P(a, 0, 0), P(e, 0, 0), P(e, 0, H), P(a, 0, H)], n: up, as: [1, 0, 0], length: e - a, remark: `between the rafters on the ${on}; recess the underside and the end 4 mm over the hurricane tie` });
      for (const g of [0.25, 0.75]) {
        let x = a + g * (e - a); if (xc.some((q) => Math.abs(q - x) < 14)) x += 28;   // clear of the screw into an intermediate stud
        b.screw({ pos: P(x, 15, H), dir: out.map((v) => -v), through: H, receive: 95, insertion: 45, type: 'structuralScrew5', label: `blocking–${on}` });
      }
      b.cladding({ name: 'Insect mesh', poly: [P(a, f, H - 15), P(e, f, H - 15), P(e, f, 94), P(a, f, 94)], n: rear ? up : up.map((v) => -v), as: [1, 0, 0], t: 1, colour: '#8b8f92', kg: 0 });
      area += (e - a) * (95 - H + 40);
    }
  }
  b.article('insectMesh', Math.ceil(area / 1e5) / 10, 'over the slits above the eaves blocking, stapled on');
}

/**
 * Fixed window in a side wall: window rail high in the framing, frame 45 × 70 (70 = framing + cladding) on the side rail, glass 4 mm between
 * glazing beads 12 × 44, sill flashing below; cladding above the window starts on the frame.
 */
function sideWindow(c, s, { y0, y1, z0, z1 }) {
  const { b, D, X, yv, ya, st } = c;
  b.begin('Side window', 'frame 45 × 70 with glass between glazing beads; window rail in the framing above');
  const x0 = s > 0 ? X - 45 : -X, xk0 = s > 0 ? X - 45 : -X - 25, xk1 = xk0 + 70;   // framing | frame (to the outside of the cladding)
  b.block({ name: 'Sash rail', section: st, min: [x0, yv + 70, z1 + 70], max: [x0 + 45, ya - 70, z1 + 140] });
  for (const [y, d] of [[yv, 1], [ya, -1]]) for (const dz of [-15, 15]) b.screw({ pos: [x0 + 22.5, y, z1 + 105 + dz], dir: [0, d, 0], through: 70, receive: D - 140, insertion: 80, type: 'structuralScrew6', label: 'stud–window rail' });
  // frame: stiles over the full height, head and sill between them; it sits between side rail and window rail
  const kz0 = z0, kz1 = z1 + 70;
  for (const [a, c2] of [[y0, y0 + 45], [y1 - 45, y1]]) b.block({ name: 'Window frame jamb', section: '45x70', groups: ['joinery'], min: [xk0, a, kz0], max: [xk1, c2, kz1] });
  for (const [name, za] of [['Window frame bottom', kz0], ['Window frame top', kz1 - 45]]) {
    b.block({ name, section: '45x70', groups: ['joinery'], min: [xk0, y0 + 45, za], max: [xk1, y1 - 45, za + 45], remark: name.endsWith('bottom') ? 'top 5° fall outwards' : '' });
    for (const [y, d] of [[y0, 1], [y1, -1]]) b.screw({ pos: [xk0 + 35, y, za + 22.5], dir: [0, d, 0], through: 45, receive: 45, insertion: 35, type: 'structuralScrew5', label: 'frame jamb–sill (+ glue)' });
    b.glue(2);
    b.hole({ pos: [(xk0 + xk1) / 2 - s * 12, (y0 + y1) / 2, name.endsWith('bottom') ? za + 45 : za], dir: [0, 0, name.endsWith('bottom') ? -1 : 1], d: 5, L: 45 + 50, label: 'frame screw (karmskruv) 5 × 100 (in side rail / window rail)' });
  }
  b.article('frameScrew', 2, 'window in the side wall');
  // glass + glazing beads on both sides (block glazing from window.js: a fixed rebate outside, removable inside); glazing draws in the xz
  // plane with the outside at −y, translated turns that to the side wall
  const gy0 = y0 + 45, gy1 = y1 - 45, gz0 = kz0 + 45, gz1 = kz1 - 45;
  const Bz = translated(b, { rot: s > 0 ? 90 : 270 });
  glazing(Bz, { gx0: s > 0 ? gy0 : -gy1, gx1: s > 0 ? gy1 : -gy0, gz0, gz1, y0: s > 0 ? -xk1 : xk0, deep: 70, glass: 'single' });
  b.article('singleGlazing', Math.ceil(((gy1 - gy0) * (gz1 - gz0)) / 1e5) / 10, 'storage shed window (toughened glass or polycarbonate)');
  const xw = s > 0 ? X + 25 : -X - 25;
  b.cladding({ name: 'Window sill', poly: [[xw, y0 - 20, kz0 + 5], [xw, y1 + 20, kz0 + 5], [xw + s * 40, y1 + 20, kz0 - 10], [xw + s * 40, y0 - 20, kz0 - 10]], n: [0, 0, 1], as: [0, 1, 0], t: 1, colour: '#4d4d4d', kg: 0.5 });
  b.article('sillFlashing', Math.ceil((y1 - y0 + 40) / 100) / 10, 'window sill flashing below the window');
  b.end();
}

/**
 * Cladding (vertical shiplap boards) of the rear and side walls, then the brackets to the house wall: once the shed is in its place
 * nobody can reach the rear any more.
 */
function walls(c) {
  const { p, b, X, yv, ya, clad, zS, zV, zU, zT, yAch, zB, zDb, xs } = c;
  if (p.backWall) {
    b.begin('Back wall', 'cladding of the rear, before the shed goes to its place')
    for (const [x0, x1] of slats(-X, X)) {
      b.block({ name: 'Back cladding', section: clad, rip: x1 - x0 < 94.99 ? x1 - x0 : undefined, ripCuts: 1, min: [x0, ya, 30], max: [x1, yAch, zU(ya) - 2] });
    }
    for (const [x0, x1] of slats(-X, X)) {
      const stud = xs.find((q) => q + 45 > x0 + 8 && q < x1 - 8);
      const xm = stud === undefined ? (x0 + x1) / 2 : Math.min(x1 - 6, Math.max(x0 + 6, stud + 22.5));
      for (const z of [zS / 2, zB - 50]) if (stud !== undefined || z === zS / 2) b.screw({ pair: true, pos: [xm, yAch, z], dir: [0, -1, 0], through: 22, receive: 45, insertion: 25, type: 'woodScrew', label: 'back cladding–framing' });
    }
    b.end();
  }
  carryInfo(b, balance(b), 'Moving to its place');
  b.begin('Walls', 'cladding of the sides, then the brackets to the house');
  // sides: the top follows the roof slope (up to the underside of the bargeboard)
  for (const s of [1, -1]) {
    const xb = s > 0 ? X : -X - 22;
    const pl = slats(yv - 22, yAch);
    // fixed window: opening over whole boards between front and rear stud, on the side rail
    const wantWindow = p.window === 'both' || (p.window === 'right' && s > 0) || (p.window === 'left' && s < 0);
    const inside2 = pl.filter(([y0, y1]) => y0 >= yv + 70 + 5 && y1 <= ya - 70 - 5);
    let window = null;
    if (wantWindow) {
      const zLow0 = Math.round((zV + zDb) / 2) + 70, zLow1 = Math.min(zLow0 + 600, zDb - 120);
      if (inside2.length < 3 || zLow1 - zLow0 < 300) b.adjusted(`No window ${s > 0 ? 'right' : 'left'}: the side is too shallow or too low (at least 3 boards between the studs needed, depth ± 550 mm).`);
      else window = { y0: inside2[0][0], y1: inside2[inside2.length - 1][1], z0: zLow0, z1: zLow1 };
    }
    if (window) sideWindow(c, s, window);
    for (const [y0, y1] of pl) {
      const w = y1 - y0;
      if (window && y0 >= window.y0 - 0.1 && y1 <= window.y1 + 0.1) {
        // board interrupted by the window: a piece below and a piece above
        b.block({ name: 'Side cladding below window', section: clad, rip: w < 94.99 ? w : undefined, ripCuts: 1, min: [xb, y0, 30], max: [xb + 22, y1, window.z0] });
        b.part({ name: 'Side cladding above window', section: clad, poly: [[xb, y0, window.z1 + 70], [xb, y1, window.z1 + 70], [xb, y1, zT(y1) - 95], [xb, y0, zT(y0) - 95]], n: [1, 0, 0], as: [0, 0, 1], length: zT(y1) - 95 - window.z1 - 70, angleB: p.roofPitch, rip: w < 94.99 ? w : undefined, ripCuts: 1, remark: `top ${p.roofPitch}° angled` });
        const ym = (y0 + y1) / 2;
        for (const z of [45, window.z0 - 35, window.z1 + 105]) b.screw({ pair: true, pos: [s * (X + 22), ym, z], dir: [-s, 0, 0], through: 22, receive: 45, insertion: 25, type: 'woodScrew', label: 'cladding–framing' });
        continue;
      }
      b.part({ name: 'Side cladding', section: clad, poly: [[xb, y0, 30], [xb, y1, 30], [xb, y1, zT(y1) - 95], [xb, y0, zT(y0) - 95]], n: [1, 0, 0], as: [0, 0, 1], length: zT(y1) - 95 - 30, angleB: p.roofPitch, rip: w < 94.99 ? w : undefined, ripCuts: 1, remark: `top ${p.roofPitch}° angled` });
      const ym = (y0 + y1) / 2;
      const zm = Math.round((zV + zDb) / 2) + 35;
      if (ym > yv + 70 && ym < ya - 70) {
        for (const z of [45, 80, zm]) b.screw({ pair: true, pos: [s * (X + 22), ym, z], dir: [-s, 0, 0], through: 22, receive: 45, insertion: 25, type: 'woodScrew', label: 'cladding–framing' });
      } else if (ym > yv && ym < ya) for (const z of [45, 80, zm, zDb - 40]) b.screw({ pos: [s * (X + 22), ym, z], dir: [-s, 0, 0], through: 22, receive: 45, insertion: 25, type: 'woodScrew', label: 'cladding–stud' });
    }
  }
  // to the house wall: angle brackets on the rear of both side walls, high and low (with plugs in the wall)
  for (const s of [1, -1]) for (const z of [zV + 250, zB - 250]) b.angleBracket({ c: [s * (X + 22), yAch, z], nA: [s, 0, 0], nB: [0, -1, 0], baseB: 'own', explanation: 'fix the shed to the facade with two wall screws 8 × 100 and plugs' });
  b.article('wallScrew8', 8, 'the angle brackets to the facade, two each; in a timber facade straight into the studs');
  b.end();
}

/** Cladding of the front above the doors. */
function front(c) {
  const { b, X, yv, clad, zF, zU, hDb } = c;
  const zDoorTop = zF - hDb + 60;                      // the door overlaps the lintel (stop) and stays below the fascia
  for (const [x0, x1] of slats(-X, X)) {
    b.block({ name: 'Front cladding top', section: clad, rip: x1 - x0 < 94.99 ? x1 - x0 : undefined, ripCuts: 1, min: [x0, yv - 22, zDoorTop + 4], max: [x1, yv, zU(yv - 22) - 2] });
    b.screw({ pair: true, pos: [(x0 + x1) / 2, yv - 22, (zDoorTop + zF) / 2], dir: [0, 1, 0], through: 22, receive: 45, insertion: 25, type: 'woodScrew', label: 'front cladding–door beam' });
  }
  c.zDoorTop = zDoorTop;
}

/** Doors: stop boards and door stops, then the framed doors (Z-doors) with handle, latch and bolts. */
function doors(c) {
  const { p, b, X, yv, clad, zS, zV, zDb, nDoor, m, xc, opening, zDoorTop } = c;
  const zD0 = zS - 40, hole = 3;
  const pages = [];                                  // [xa, xb, hinge on the left?]
  for (let k = 0; k < m; k++) {
    // next to every door a stop board for the short leaf of the hinges: 98 on the outer sides, 145 wide over a middle stud (hinges of two doors
    // side by side)
    const sa = k === 0 ? -X + 98 + hole : xc[k - 1] + 72.5 + hole, sb = k === m - 1 ? X - 98 - hole : xc[k] - 72.5 - hole;
    const two = !(nDoor % 2 === 1 && k === m - 1);
    if (two) { const w = (sb - sa - hole) / 2; pages.push([sa, sa + w, true, true, k], [sb - w, sb, false, true, k]); }
    else pages.push([sa, sb, true, false, k]);
  }
  const kInside = p.doorCasing === 'inside';
  // stop boards: upright boards on the front/middle studs, in the plane of the hinges (frame outside: 2 layers, frame inside: 1 layer); the
  // short leaf of every T-hinge is screwed to them. Behind them a door stop (lath in the opening) that the closed door rests against.
  const zA0 = zD0, zA1 = zDoorTop, stops = [];
  for (const s2 of [-1, 1]) stops.push({ xa: s2 < 0 ? -X + 3 : X - 98, xb: s2 < 0 ? -X + 98 : X - 3, xv: s2 < 0 ? [-X - 22, -X + 98] : [X - 98, X + 22], xs: s2 * (X - 22.5), lath: s2 < 0 ? [[-X + 45, -X + 140]] : [[X - 140, X - 45]] });
  for (const x of xc) stops.push({ xa: x - 72.5, xb: x + 72.5, xv: [x - 72.5, x + 72.5], xs: x, lath: [[x - 117.5, x - 22.5], [x + 22.5, x + 117.5]] });
  const nA = Math.max(3, Math.ceil((zA1 - zA0) / 500) + 1), zsA = Array.from({ length: nA }, (_, i) => zA0 + 80 + (i * (zA1 - zA0 - 160)) / (nA - 1));
  for (const a2 of stops) {
    b.block({ name: 'Door stop stile', section: a2.xb - a2.xa > 100 ? '22x145' : clad, min: [a2.xa, yv - 22, zA0], max: [a2.xb, yv, zA1], remark: 'hinge board: short leaf of the T-hinges' });
    if (!kInside) {
      b.block({ name: 'Front door stop stile', section: a2.xv[1] - a2.xv[0] > 130 ? '22x145' : '22x120', min: [a2.xv[0], yv - 44, zA0], max: [a2.xv[1], yv - 22, zA1], remark: 'second coat (same plane as the door frame), glued onto the first' });
      b.glueSeamLine([a2.xa, yv - 22, zA0], [a2.xa, yv - 22, zA1]);
    }
    for (const z of zsA) b.screw({ pair: true, pos: [a2.xs, kInside ? yv - 22 : yv - 44, z], dir: [0, 1, 0], through: kInside ? 22 : 44, receive: 70, insertion: 40, type: 'woodScrew', label: `stop stile–${a2.xs === 0 || xc.includes(a2.xs) ? 'intermediate stud' : 'front stud'}` });
    for (const [l0, l1] of a2.lath) {
      b.block({ name: 'Door stop', section: clad, min: [l0, yv, zV + 80], max: [l1, yv + 22, zDb], remark: 'batten in the opening: the closed door rests against this' });
      for (const z of [zV + 200, (zV + zDb) / 2, zDb - 120]) b.screw({ pair: true, pos: [(l0 + l1) / 2 + (l0 < a2.xs ? 10 : -10), yv + 22, z], dir: [0, -1, 0], through: 22, receive: 22, insertion: 13, type: 'woodScrew', label: 'door stop–door stop stile (from inside)' });
    }
  }
  b.glue(stops.length);
  const lathEnd = stops.flatMap((a2) => a2.lath);
  for (const [xa, xb, hingeLeft, pair, k] of pages) {
    b.begin(`Door (hinge ${hingeLeft ? 'left' : 'right'}, ${Math.round(xb - xa)} wide)`, `framed door: boards with stiles, rails and braces on the ${kInside ? 'inside' : 'outside'}`);
    // frame on the outside (visible, as on Swedish sheds) or inside the doorway (clear of studs, floor and lintel); every hinge is on a rail (one
    // plane, one axis)
    const ks = 95, [o0, o1] = opening(k);
    const freeL = Math.max(o0 + 5, ...lathEnd.filter(([l0, l1]) => l0 < xa + 50 && l1 > xa).map(([, l1]) => l1 + 3));
    const freeR = Math.min(o1 - 5, ...lathEnd.filter(([l0, l1]) => l1 > xb - 50 && l0 < xb).map(([l0]) => l0 - 3));
    const { yF, xi1 } = framedDoor(axes(b), {
      u0: xa, u1: xb, z0: zD0, z1: zDoorTop, v: yv, size: clad, boards: slats(xa, xb, 2), casing: p.doorCasing, ks, hingeLeft,
      casingU: kInside ? [Math.max(xa, freeL), Math.min(xb, freeR)] : [xa, xb], casingZ: kInside ? [zV + 5, zDb - 5] : [zD0, zDoorTop],
    });
    b.hardware({ id: 'pullHandle', pos: [hingeLeft ? xb - ks / 2 : xa + ks / 2, yF, zD0 + 1000], n: [0, -1, 0], as: [0, 0, 1], size: [150, 25, 4], label: 'door handle' });
    // hasp on the lock side (of a pair: on the right door, over the seam); the fixed door of a pair gets two barrel bolts inside (top and bottom)
    if (!pair || !hingeLeft) b.hardware({ id: 'hasp', pos: [hingeLeft ? xb : xa, yF, zD0 + 1150], n: [0, -1, 0], as: [1, 0, 0], size: [180, 40, 4], label: 'hasp', explanation: 'with padlock, one per opening' });
    if (pair && hingeLeft) for (const z of [zD0 + 120, zDoorTop - 120]) b.hardware({ id: 'towerBolt', pos: [xb - 40, kInside && xb - 40 > xi1 ? yv + 22 : yv, z], n: [0, 1, 0], as: [0, 0, 1], size: [100, 30, 3], label: 'sliding bolt', explanation: 'fix the fixed door of each pair top and bottom' });
    b.end();
  }
}

/** Shelves: support lath on the rear studs, shelf rail between the studs per opening, boards in the depth. */
function shelves(c) {
  const { p, b, X, yv, ya, st, clad, zV, zDb, m, opening, oMax, xs } = c;
  const nL = p.shelves;
  if (nL > 0) {
    const z0 = zV + 450, z1 = zDb - 300;
    const zs = nL === 1 ? [Math.round((z0 + z1) / 2)] : Array.from({ length: nL }, (_, i) => Math.round(z0 + (i * (z1 - z0)) / (nL - 1)));
    for (const z of zs) {
      b.block({ name: 'Rear cleat', section: '45x45', min: [-X + 45, ya - 70 - 45, z - 45], max: [X - 45, ya - 70, z] });
      for (const x0 of xs) if (x0 + 22.5 > -X + 45 && x0 + 22.5 < X - 45) b.screw({ pos: [x0 + 22.5, ya - 115, z - 22.5], dir: [0, 1, 0], through: 45, receive: 70, insertion: 40, type: 'structuralScrew5', label: 'support batten–stud' });
      for (let k = 0; k < m; k++) {
        const [o0, o1] = opening(k);
        b.block({ name: 'Front shelf rail', section: st, min: [o0, yv + 25, z - 70], max: [o1, yv + 70, z] });
        // from the back of the rail at an angle into the stud: the cladding, or the rail of the next opening, closes the other side of the stud
        for (const [x, d, dz] of [[o0 + 30, -1, 55], [o0 + 30, -1, 25], [o1 - 30, 1, 43], [o1 - 30, 1, 13]]) b.screw({ pos: [x, yv + 70, z - dz], dir: [d * 0.707, -0.707, 0], through: 42, receive: 60, insertion: 38, type: 'structuralScrew5', label: 'shelf rail–stud (at an angle, from inside)' });
        const ly0 = yv + 25, ly1 = ya - 70;
        for (const [x0, x1] of slats(o0, o1, 10)) {
          b.block({ name: 'Shelf', visible: 'upper', section: clad, rip: x1 - x0 < 94.99 ? x1 - x0 : undefined, ripCuts: 1, min: [x0, ly0, z], max: [x1, ly1, z + 22] });
          for (const y of [ly0 + 22, ly1 - 22]) for (const x of screwsAcross(x0, x1)) b.screw({ fromRear: true, pos: [x, y, z + 22], dir: [0, 0, -1], through: 22, receive: 45, insertion: 25, type: 'structuralScrew5', label: 'shelf–rail' });
        }
      }
    }
    b.bending({ name: 'Shelf rail (paint, tools 30 kg/m)', L: oMax, t: 70, w: 45, n: 1, P: 0.625 * 0.15 * oMax * 1.5, duration: 'long', serviceClass: 2 });
  }
}

/** Strength, anchoring to the house wall, finish (only what you see), sizes, info and steps. */
function strengthAndInfo(c) {
  const { qRoof, muSnow, p, b, B, D, X, zV, tRoof, zT, yAch, nDoor, m, opening, oMax, hDb, lath, zDb, slant, nV, yf, xD, roofM2 } = c;
  // ================= strength, stability =================
  // snow (drifted against the house wall) on half the roof depth → door lintel
  const q = qRoof * ((yAch - yf) / 2) * 1.5;          // N/mm
  b.bending({ name: 'Door beam (snow)', L: oMax + 45, t: hDb - slant, w: 45, n: 1, P: 0.625 * q * (oMax + 45), duration: 'medium', serviceClass: 2, consequence: 'high' });
  const field = (B - 45) / nV;
  b.bending({ name: 'Tongue-and-groove roof boarding (råspont) (snow + person during maintenance)', L: field, t: 20, w: 95, n: 1, P: 0.625 * qRoof * 95 * field, duration: 'medium', serviceClass: 2, consequence: 'high' });
  b.message('warning', 'Fix the shed to the house wall (angle brackets with wall plugs) – it is tall and shallow, wind can push it over.');
  b.infoLine('Snow on the roof', `${(muSnow * +p.snow).toFixed(1)} kN/m² (sk ${String(p.snow)} × ${muSnow.toFixed(1)}: snow drifted against the facade)`);
  b.message('warning', 'Snow sliding off the roof of the house is not included: do not place the shed below a roof without a snow guard.');
  reportPermit(b, { extension: true });

  // ================= finish: paint only what you see =================
  const outerSide = { 'Side cladding': 0.6, 'Back cladding': 0.6, 'Front cladding top': 0.6, Fascia: 0.6, Bargeboard: 0.6, 'Door board': 1, 'Door stile': 1, 'Door rail': 1, 'Door brace': 1 };
  for (const d of b.parts) { if (d.name in outerSide) d.applyFinishFactor = outerSide[d.name]; else d.finishing = false; }
  b.infoLine('Painting', 'cladding (outside + end grain), doors, fascia and bargeboards; framing and floor pressure-treated/untreated');

  // ================= sizes =================
  b.size('front', [-xD, 0, p.height], [xD, 0, p.height], 'h', 'upper', 0);
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [-xD, 0, 0], [-xD, 0, p.height], 'v', 'left', 0);
  b.size('front', [-X + 45, 0, zV], [-X + 45, 0, zDb], 'v', 'left', 1);
  b.size('side', [0, yf - 22, 0], [0, yAch, 0], 'h', 'lower', 0);
  b.size('side', [0, yAch, 0], [0, yAch, zT(yAch) + tRoof], 'v', 'right', 0);
  b.text('side', [0, 0, zT(0) + 120], `${p.roofPitch}°`);

  const Hach = Math.round(zT(yAch) + tRoof);
  b.infoLine('Outside dimension (W × D × H)', `${Math.round(2 * xD)} × ${Math.round(yAch - yf + 22)} × ${Hach} mm (front ${p.height}, back ${Hach})`);
  b.infoLine('Doors', `${nDoor} × ± ${Math.round(B / nDoor)} mm wide`);
  b.infoLine('Door beam', `${lath.replace('x', ' × ')} (chosen for snow load)`);
  b.infoLine('Door opening', `${Array.from({ length: m }, (_, k) => Math.round(opening(k)[1] - opening(k)[0])).join(' + ')} × ${Math.round(zDb - zV)} mm (${nDoor} ${nDoor === 1 ? 'door' : 'doors'}${m > 1 ? `, ${m - 1} intermediate stud${m > 2 ? 's' : ''}` : ''})`);
  b.infoLine('Roof', `${roofM2.toFixed(1)} m², ${p.roofPitch}°, tongue-and-groove boarding + underlay YAP 2200 + shingles`);
  b.infoLine('Interior space', `${Math.round(B - 90)} × ${Math.round(D - 70 - 25)} mm deep`);

  b.step('Lay concrete slabs or plinth blocks level on gravel, 20 mm from the wall. Make the foundation: front and rear beam with floor joists between (max. 600 c/c), check the diagonals. Screw the floor boards on.');
  b.step(`Stand the studs on the floor: 2 angled structural screws per stud from outside through floor and foundation. Bevel the top of the door beam and back rail at ${p.roofPitch}° (circular saw tilted), place them on the studs and screw down from above. Fit the side rails between the front and rear studs.`);
  b.step(`Cut the rafters with both ends square (${p.roofPitch}°), lay them on the door beam and back rail and fix them with hurricane ties (takstolsankare, on the inside). Screw a block between every two rafters on the door beam${p.backWall ? ' and the back rail' : ''} and staple insect mesh over the slit above it.`);
  if (p.backWall) b.step('Clad the back wall with vertical weatherboards (3 mm gap, bottom 30 mm above the ground): against the house you cannot reach it any more.');
  b.step('Slide the shed on two planks to its place, 20 mm from the house wall, while it is still light (see Moving to its place), and level it. Clad the sides, top along the roof slope; leave the last 95 mm free for the bargeboard. Then fix the shed to the wall with the angle brackets.');
  b.step('Screw the roof boarding (råspont) onto the rafters, with the tongue facing up (ridge). Fit the fascia and bargeboards.');
  b.step('Roof: drip edge along the front and sides, underlay (YAP 2200) parallel to the front edge with 10 cm overlap, nailed down. Shingles: start with a starter row along the front edge, then row by row upwards, 4 nails per strip. Finish the top against the wall with a strip of underlay running 10 cm up the wall, covered with a wall trim.');
  b.step('Clad the front above the doors with short boards.');
  b.step(`Make the ${nDoor === 1 ? 'door' : 'doors'}: boards with a frame on the outside: two stiles over the full height, rails between them (three for a tall door: bottom, middle, top) and in every bay a brace from the bottom at the hinge side to the top at the lock side, at each end fitting with two saw cuts in the corner between rail and stile (mark on the door); screw from inside through the boards into the ledges. Paint the Z in a contrasting colour (white) if you like. Hang them with T-hinges, fit the handle, hasp${nDoor >= 2 ? ' and slide bolts on the fixed door of each pair' : ''}.`);
  if (p.shelves > 0) b.step('Inside, for each shelf screw a rail between the front and intermediate studs and a cleat on the rear studs, and lay the shelves on them (boards across the depth).');
  b.step('Paint everything with Falu red or linseed-oil paint, 2 coats; end grain extra.');
}

// Example: wide shed with 4 doors (2 × double, a middle stud in the centre)
export const shedWide = {
  ...shed, id: 'wideShed', name: 'Wide lean-to shed (4 doors)', sv: 'Väggförråd, 4 dörrar',
  description: 'Wide lean-to shed against the garage: two double Z-doors with an intermediate stud, shelves behind each opening, mono-pitch roof with shingles.',
  parameters: shed.parameters.map((q) => (q.id === 'width' ? { ...q, defaultValue: 3000 } : q.id === 'doors' ? { ...q, defaultValue: '4' } : q)),
};

export const designs = [shed, shedWide];
