// Garden house (friggebod): timber frame on concrete footings, gable roof, horizontal ytterpanel, outside door and windows with
// frames from door.js and window.js (through translated in moveTo.js).
//  - foundation: footings under two edge beams; floor joists between them (≤ 600 centres); floor 28 × 120
//  - walls: bottom rail, studs at 600 centres, top rail 45 × 95; at every opening full studs + cripple studs and a double
//    lintel 45 × 145 on edge; under a window a sill rail
//  - roof: trusses every 600 – two rafters with a tie beside them (triangle: no thrust on the walls), nail plate on the
//    ridge; råspont, underlay + shingles, drip edge, bargeboards and fascia
//  - cladding: horizontal ytterpanel 22 × 95 (tongue and groove: one screw per stud), corner boards on the corners; the side
//    gables run up to the roof (gable rails under the end trusses)
import { axes, distribution, clip, partsAlong, bevelledSurface } from '../blocks/basis.js';
import { translated } from '../blocks/moveTo.js';
import { buildDoor } from '../blocks/door.js';
import { buildWindow, glassParameter } from '../blocks/window.js';
import { dripEdge, roofBoarding, roofCovering, roofArticles, bargeboard } from '../blocks/roof.js';
import { rad, norm } from '../core/geo.js';
import { finishParameter, snowParameter, WIND_QP, windParameter } from '../blocks/parameters.js';
import { kskr, fits } from '../blocks/beam.js';
import { reportPermit } from '../blocks/permit.js';
import { boltsM10, CP, footingSide, GAMMA, GROUND, rafterLoad, snowShape, tieForce } from '../core/loads.js';
import { template } from '../language.js';

// positions (lower side) of rails/joists of width w between a0 and a1, at most c centres, the first and last at the edge
const spacing = (a0, a1, w, c = 600) => { const n = Math.max(1, Math.ceil((a1 - a0 - w) / c - 1e-9)), s = (a1 - a0 - w) / n; return Array.from({ length: n + 1 }, (_, i) => a0 + i * s); };
const G_ROOF = 0.35;                                             // own weight of the roof: shingles, råspont, rafters (kN/m²)
const modul = (a, c) => Array.from({ length: c - a + 1 }, (_, i) => a + i).map((m) => ({ value: String(m), label: `M${m} (${m * 100} mm)` }));

const gardenHouse = {
  id: 'gardenHouse', name: 'Garden shed (friggebod)', sv: 'Friggebod / trädgårdsstuga', category: 'Garden & patio', outside: true,
  description: 'Timber-framed garden house on concrete footings: gable roof with shingles, horizontal cladding, exterior door with frame and windows in the front and side walls. As standard 9 m² with a ridge below 3 m; in Sweden an outbuilding up to 30 m² and 4.0 m ridge height needs no building permit.',
  parameters: [
    { id: 'length', label: 'Length (front wall)', group: 'Dimensions', type: 'number', unit: 'mm', min: 2400, max: 5000, step: 100, defaultValue: 3600 },
    { id: 'depth', label: 'Depth', group: 'Dimensions', type: 'number', unit: 'mm', min: 1800, max: 3600, step: 100, defaultValue: 2500 },
    { id: 'wallHeight', label: 'Wall height (floor to top plate)', group: 'Dimensions', type: 'number', unit: 'mm', min: 2150, max: 2500, step: 10, defaultValue: 2150 },
    { id: 'roofPitch', label: 'Roof pitch', group: 'Dimensions', type: 'number', unit: '°', min: 14, max: 35, step: 1, defaultValue: 16, hint: 'shingles: at least 14°' },
    { id: 'overhang', label: 'Roof overhang (front and back)', group: 'Dimensions', type: 'number', unit: 'mm', min: 150, max: 500, step: 10, defaultValue: 300 },
    { id: 'doorPlace', label: 'Door in the front wall', group: 'Door and windows', type: 'choice', defaultValue: 'middle', options: [{ value: 'middle', label: 'middle' }, { value: 'left', label: 'left' }, { value: 'right', label: 'right' }] },
    { id: 'doorB', label: 'Door width (module)', group: 'Door and windows', type: 'choice', defaultValue: '9', options: modul(8, 10) },
    { id: 'doorType', label: 'Door leaf', group: 'Door and windows', type: 'choice', defaultValue: 'panel', options: [{ value: 'panel', label: 'frame and panel 45 mm (unheated)' }, { value: 'insulated', label: 'insulated 79 mm' }] },
    { id: 'swing', label: 'Door hinge side', group: 'Door and windows', type: 'choice', defaultValue: 'left', options: [{ value: 'left', label: 'left' }, { value: 'right', label: 'right' }] },
    { id: 'windowsFront', label: 'Windows in the front wall', group: 'Door and windows', type: 'choice', defaultValue: '2', options: [{ value: '0', label: 'none' }, { value: '1', label: '1 (next to the door)' }, { value: '2', label: '2 (on either side)' }] },
    { id: 'windowsSide', label: 'Window in the side walls', group: 'Door and windows', type: 'choice', defaultValue: 'none', options: [{ value: 'none', label: 'none' }, { value: 'left', label: 'left' }, { value: 'right', label: 'right' }, { value: 'both', label: 'both' }] },
    { id: 'windowB', label: 'Window width (module)', group: 'Door and windows', type: 'choice', defaultValue: '7', options: modul(5, 10) },
    { id: 'windowH', label: 'Window height (module)', group: 'Door and windows', type: 'choice', defaultValue: '8', options: modul(5, 10) },
    { id: 'windowType', label: 'Window type', group: 'Door and windows', type: 'choice', defaultValue: 'swinging', options: [{ value: 'swinging', label: 'opening' }, { value: 'stayOpen', label: 'top-hung window' }, { value: 'fixed', label: 'fixed' }] },
    glassParameter('double'),
    snowParameter(),
    windParameter(),
    finishParameter('woodOil'),
  ],
  groups: () => ['structural', 'pressureTreated', 'deckingBoards', 'panel', 'joinery', 'planed', 'batten'],
  fixMat: () => 'hotDipGalvanised',
  build(p, b) {
    const c = layout(p, b);
    foundation(c);
    walls(c);
    trusses(c);
    roof(c);
    facadeCladding(c);
    frames(c);
    strengthAndInfo(c);
  },
};

// The parts share their values through one object `c`.

/** Sizes, roof geometry and the openings (door, windows in front and at the sides), adjusted when something does not fit. */
function layout(p, b) {
  const L = p.length, D = p.depth, X = L / 2, Y = D / 2;
  const a = rad(p.roofPitch), ta = Math.tan(a), ca = Math.cos(a), sa = Math.sin(a);
  const ov = p.overhang, tP = 22, ts = 45, ws = 95;          // cladding, stud
  const spV = D - 2 * tP - 2 * ts, zB0 = 100, hV = spV <= 2500 ? 145 : spV <= 3000 ? 170 : 195, zV = zB0 + hV + 28;              // underside of the edge beam, floor joist, top of the floor
  const zTop = zV + p.wallHeight;                              // top of the top rail
  // rafter 45 × hS: by length, and higher when the snow (design value in kN/m on plan) asks for it
  const qRafter = rafterLoad({ sk: +p.snow, pitch: p.roofPitch, g: G_ROOF, spacing: 0.6 });
  const hS = [145, 170, 195, 220].find((h) => h >= (Y / ca > 1700 ? 195 : Y / ca > 1350 ? 170 : 145) && fits(h, ts, Y / ca, (qRafter * ca * ca) / GAMMA.q)) ?? 220;
  const yw = Y - tP;                                           // outside of the framing front/rear
  const zU = (y) => zTop + (yw - Math.abs(y)) * ta;           // underside of the rafters (through the outer upper corner of the wall)
  const zR = (y) => zU(y) + hS / ca;                           // top of the rafters = underside of the råspont
  const zRidge = zR(0) + 20 + 5;
  const group = (g) => ({ groups: g });
  const TREATED = group(['pressureTreated', 'structural']), KV = group(['structural']), PANEL = group(['panel']);

  // ---------------- openings ----------------
  // lintel: 2 × 45 × 95 on edge up to 1200 span, 2 × 45 × 145 above
  const lineLoad = (snowShape(p.roofPitch) * +p.snow + G_ROOF / ca) * 1e-3 * (Y + ov);   // N/mm on a lintel
  const hOv = (b0) => ((b0 + 2 * ts <= 1200 && fits(95, 2 * ts, b0 + 2 * ts, lineLoad)) || p.wallHeight - ts - 145 < 2000 ? 95 : 145);
  const dB = +p.doorB * 100, dH = p.wallHeight - ts - hOv(dB) >= 2100 ? 2100 : 2000;
  const rB = +p.windowB * 100;
  let rH = +p.windowH * 100;
  const rTop = p.wallHeight - ts - hOv(rB);                     // highest top of a window opening
  if (rTop - rH < 600) { rH = Math.max(500, Math.floor((rTop - 600) / 100) * 100); b.adjusted(`Window too high for this wall (sill min. 600 + header): window height M${rH / 100} used.`); }
  const apronRail = Math.max(600, Math.min(1000, Math.min(dH, rTop) - rH));   // top of the window flush with the top of the door
  const side = (vx) => ({ middle: 0, left: -1, right: 1 })[vx];
  const xd = side(p.doorPlace) * (X - tP - ws - 2 * ts - dB / 2 - 200);
  const front = [{ kind: 'door', u0: xd - dB / 2, u1: xd + dB / 2, z0: 0, z1: dH }];
  const nFront = +p.windowsFront;
  const freeL = [-X + tP + 2 * ts + 150, xd - dB / 2 - 2 * ts - 150], freeR = [xd + dB / 2 + 2 * ts + 150, X - tP - 2 * ts - 150];
  const windowsFront = [];
  for (const [v0, v1] of nFront === 2 ? [freeL, freeR] : nFront === 1 ? [p.doorPlace === 'right' ? freeL : freeR] : []) {
    if (v1 - v0 >= rB + 2 * ts) windowsFront.push((v0 + v1) / 2);
    else b.adjusted(`No room for a window of ${rB} mm next to the door: window omitted (shorter door or longer wall).`);
  }
  for (const xr of windowsFront) front.push({ kind: 'window', u0: xr - rB / 2, u1: xr + rB / 2, z0: apronRail, z1: apronRail + rH });
  const sideWindows = { none: [], left: [-1], right: [1], both: [-1, 1] }[p.windowsSide];
  if (sideWindows.length && D - 2 * tP - 2 * ws < rB + 2 * ts + 200) b.adjusted('Side wall too narrow for a window: side windows left out.');
  const sideHoles = (s) => (sideWindows.includes(s) && D - 2 * tP - 2 * ws >= rB + 2 * ts + 200 ? [{ kind: 'window', u0: -rB / 2, u1: rB / 2, z0: apronRail, z1: apronRail + rH }] : []);
  return {
    qRafter, p, b, L, D, X, Y, ta, ca, sa, ov, tP, ts, ws, spV, zB0, hV, zV, zTop, hS, yw, zU, zR, zRidge, group, TREATED, KV, PANEL,
    hOv, dB, dH, apronRail, xd, front, windowsFront, sideWindows, sideHoles,
  };
}

/** Foundation: edge beams on concrete footings, floor joists between them, floor boards on top. */
function foundation(c) {
  const { b, L, X, tP, ts, yw, zB0, hV, zV, group, TREATED } = c;
  b.begin('Foundation and joists', 'edge beams on concrete footings, floor joists between them');
  const xVB = spacing(-X + tP, X - tP, ts);   // positions of the floor joists
  const nP = Math.max(2, Math.ceil((L - 2 * tP) / 1500) + 1);
  for (const s of [-1, 1]) {
    const y0 = s < 0 ? -yw : yw - ts;
    b.block({ name: 'Edge beam', section: `45x${hV}`, ...TREATED, min: [-X + tP, y0, zB0], max: [X - tP, y0 + ts, zB0 + hV] });
    for (let i = 0; i < nP; i++) {
      const x = -X + tP + 100 + (i * (L - 2 * tP - 200)) / (nP - 1);
      b.cladding({ name: 'Concrete footing ø200', poly: [[x - 100, y0 + 22.5 - 100, 0], [x + 100, y0 + 22.5 - 100, 0], [x + 100, y0 + 22.5 + 100, 0], [x - 100, y0 + 22.5 + 100, 0]], n: [0, 0, 1], as: [1, 0, 0], t: zB0, colour: '#9a9a9a', kg: 0 });
      b.angleBracket({ c: [x, s < 0 ? y0 + ts : y0, zB0], nA: [0, 0, 1], nB: [0, -s, 0], explanation: 'edge beam on the concrete footing (expansion bolt)' });
    }
  }
  c.nP = nP;
  b.article('concreteFooting', 2 * nP, 'footings under the edge beams, dug in below frost depth, on a base plate (size in the info)');
  for (const x of xVB) {
    b.block({ name: 'Floor joist', section: `45x${hV}`, ...TREATED, min: [x, -yw + ts, zB0], max: [x + ts, yw - ts, zB0 + hV] });
    for (const s of [-1, 1]) for (const dz of [-35, 35]) b.screw({ pos: [x + 22.5, s * yw, zB0 + hV / 2 + dz], dir: [0, -s, 0], through: ts, receive: 100, insertion: 80, type: 'structuralScrew6', label: 'edge beam–floor joist' });
  }
  b.end();
  // floor: boards along x, over the floor joists
  const floorMid = [];
  for (const q of distribution(-yw, yw, 120, 4, 'full')) {
    floorMid.push((q.a0 + q.a1) / 2);
    b.block({ name: 'Floorboard', section: '28x120', ...group(['deckingBoards', 'pressureTreated']), rip: q.rip, ripCuts: q.rip ? 1 : 0, min: [-X + tP, q.a0, zV - 28], max: [X - tP, q.a1, zV] });
    const bw = q.a1 - q.a0;
    for (const x of xVB) for (const f of bw >= 70 ? [0.27, 0.73] : [0.5]) b.screw({ pos: [x + 22.5, q.a0 + f * bw, zV], dir: [0, 0, -1], through: 28, receive: hV, insertion: 40, type: 'deckScrew', label: 'floor board–beam' });
  }
  c.floorMid = floorMid;
}

/**
 * One wall (assembly) in local axes: u along the wall, v inwards (v = 0: outside of the framing), z up. Bottom rail (interrupted
 * at the door), studs at 600 centres, top rail; framing around the openings.
 */
function wall(c, name, A, u0, u1, open) {
  const { b, ts, ws, hV, zV, zTop, hOv, floorMid, KV, members } = c;
  const ld = []; members.set(name, ld);
  b.begin(`Wall ${name}`, 'bottom plate, studs c/c 600, top rail; framing round the openings');
  const zs0 = zV, zs1 = zV + ts, zb0 = zTop - ts;
  const doors = open.filter((o) => o.kind === 'door');
  // bottom rail: interrupted at the door
  const solePlate = [[u0, u1]];
  for (const d of doors) { const i = solePlate.findIndex(([s0, s1]) => s0 < d.u0 && s1 > d.u1); if (i >= 0) { const [s0, s1] = solePlate[i]; solePlate.splice(i, 1, [s0, d.u0 - 2 * ts], [d.u1 + 2 * ts, s1]); } }
  const atBoard = (u) => (A.d(1, 0, 0)[1] ? floorMid.reduce((m, c2) => (Math.abs(c2 - u) < Math.abs(m - u) ? c2 : m)) : u);
  for (const [s0, s1] of solePlate) {
    A.block('Bottom rail', '45x95', [s0, 0, zs0], [s1, ws, zs1], KV);
    ld.push({ h: true, u0: s0, u1: s1, z0: zs0, z1: zs1 });
    const n = Math.max(2, Math.ceil((s1 - s0) / 600));
    for (let i = 0; i < n; i++) A.screw([atBoard(s0 + 150 + (i * (s1 - s0 - 300)) / Math.max(1, n - 1)), 22.5, zs1], [0, 0, -1], { through: ts, receive: 28 + hV, insertion: 70, type: 'structuralScrew6', label: 'bottom rail–floor/joist', pair: true });
  }
  A.block('Top rail', '45x95', [u0, 0, zb0], [u1, ws, zTop], KV);
  ld.push({ h: true, u0, u1, z0: zb0, z1: zTop });
  // studs
  const stud = (name2, su, za, zc, opts = {}) => {
    A.block(name2, '45x95', [su, 0, za], [su + ts, ws, zc], KV);
    ld.push({ u0: su, u1: su + ts, z0: za, z1: zc });
    if (opts.lower !== false) for (const dv of [-25, 25]) A.screw([su + 22.5, 47.5 + dv, za - (opts.lowerThrough ?? ts)], [0, 0, 1], { through: opts.lowerThrough ?? ts, receive: zc - za, insertion: 60, type: kskr((opts.lowerThrough ?? ts) + 60), label: `${name2.toLowerCase()}–${opts.lowerName ?? 'bottom rail'} (from below)` });
    if (opts.upper !== false) for (const dv of [-25, 25]) A.screw([su + 22.5, 47.5 + dv, zc + (opts.upperThrough ?? ts)], [0, 0, -1], { through: opts.upperThrough ?? ts, receive: zc - za, insertion: 60, type: kskr((opts.upperThrough ?? ts) + 60), label: `${opts.upperName ?? 'top rail'}–${name2.toLowerCase()}` });
  };
  const free = (su) => open.every((o) => su + ts <= o.u0 - 2 * ts - 5 || su >= o.u1 + 2 * ts + 5);
  const regPos = spacing(u0, u1, ts);
  for (const su of regPos) if (free(su)) stud('Stud', su, zs1, zb0);
  for (const o of open) {
    const hO = hOv(o.u1 - o.u0), zLow0 = zV + o.z0, zLow1 = zV + o.z1, zh1 = zLow1 + hO;
    // full studs and cripple studs (up to the lintel)
    for (const [su, sk] of [[o.u0 - 2 * ts, o.u0 - ts], [o.u1 + ts, o.u1]]) {
      stud('King stud', su, o.kind === 'door' ? zV : zs1, zb0, o.kind === 'door' ? { lowerThrough: 28, lowerName: 'floor' } : {});
      stud('Jack stud', sk, o.kind === 'door' ? zV : zs1, zLow1, { upper: false, ...(o.kind === 'door' ? { lowerThrough: 28, lowerName: 'floor' } : {}) });
      for (const dz of [-400, 0, 400]) A.screw([su === o.u0 - 2 * ts ? su : su + ts, 47.5, (zs1 + zLow1) / 2 + dz], [su === o.u0 - 2 * ts ? 1 : -1, 0, 0], { through: ts, receive: ts, insertion: 35, type: 'structuralScrew5', label: 'king stud–jack stud', pair: true });
    }
    // double lintel on edge, over the cripple studs (2 × 45 = 90 wide in a wall of 95)
    for (const [v0, v1] of [[2.5, 2.5 + ts], [2.5 + ts, 2.5 + 2 * ts]]) {
      A.block('Header', `45x${hO}`, [o.u0 - ts, v0, zLow1], [o.u1 + ts, v1, zh1], KV);
      for (const [ue, d] of [[o.u0 - 2 * ts, 1], [o.u1 + 2 * ts, -1]]) for (const dz of [-hO / 4, hO / 4]) A.screw([ue, (v0 + v1) / 2, zLow1 + hO / 2 + dz], [d, 0, 0], { through: ts, receive: o.u1 - o.u0, insertion: 70, type: 'structuralScrew6', label: 'king stud–header' });
    }
    ld.push({ h: true, u0: o.u0 - ts, u1: o.u1 + ts, z0: zLow1, z1: zh1 });
    // noggings above the lintel up to the top rail
    for (const su of regPos) if (su > o.u0 - ts + 5 && su + ts < o.u1 + ts - 5 && zb0 - zh1 > 60) stud('Upper cripple', su, zh1, zb0, { lowerThrough: hO, lowerName: 'header' });
    if (o.kind === 'window') {
      // sill rail under the window and noggings below it
      A.block('Sill rail', '45x95', [o.u0, 0, zLow0 - ts], [o.u1, ws, zLow0], KV);
      ld.push({ h: true, u0: o.u0, u1: o.u1, z0: zLow0 - ts, z1: zLow0 });
      for (const [ue, d] of [[o.u0 - ts, 1], [o.u1 + ts, -1]]) for (const dv of [-25, 25]) A.screw([ue, 47.5 + dv, zLow0 - 22.5], [d, 0, 0], { through: ts, receive: o.u1 - o.u0, insertion: 70, type: 'structuralScrew6', label: 'jack stud–sill rail' });
      for (const su of regPos) if (su > o.u0 + 5 && su + ts < o.u1 - 5) stud('Lower cripple', su, zs1, zLow0 - ts, { upperName: 'sill rail' });
    }
  }
  b.end();
}

/** The four walls (front with door and windows, side with window) and the corner joints. */
function walls(c) {
  const { b, X, tP, ts, ws, yw, zV, zTop, front, sideHoles } = c;
  c.members = new Map();                                        // per wall the framing (for the cladding)
  const YFront = axes(b, { o: [0, -yw, 0], u: [1, 0, 0], v: [0, 1, 0] });
  const YBack = axes(b, { o: [0, yw, 0], u: [1, 0, 0], v: [0, -1, 0] });
  const yz = yw - ws;                                          // side walls between front and rear wall
  const ALeft = axes(b, { o: [-X + tP, 0, 0], u: [0, 1, 0], v: [1, 0, 0] });
  const ARight = axes(b, { o: [X - tP, 0, 0], u: [0, 1, 0], v: [-1, 0, 0] });
  wall(c, 'front', YFront, -X + tP, X - tP, front);
  wall(c, 'rear', YBack, -X + tP, X - tP, []);
  wall(c, 'left', ALeft, -yz, yz, sideHoles(-1));
  wall(c, 'right', ARight, -yz, yz, sideHoles(1));
  // corners: side wall to front/rear wall (2 structural screws at 3 heights)
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const z of [zV + 300, (zV + zTop) / 2, zTop - 300]) b.screw({ pair: true, pos: [sx * (X - tP - 22.5), sy * (yz - ts), z], dir: [0, sy, 0], through: ts, receive: ws, insertion: 80, type: 'structuralScrew6', label: 'corner: side panel–front/back wall' });
  Object.assign(c, { YFront, YBack, ALeft, ARight });
}

/** Trusses (two rafters + tie, nail plate on the ridge) and gable rails under the end trusses. */
function trusses(c) {
  const { p, b, X, Y, ta, ca, sa, ov, tP, ts, yw, zTop, hS, zU, zR, zRidge, KV } = c;
  const xSp = spacing(-X + tP, X - tP, ts);
  // thrust (design value): 2 or 3 carriage bolts M10 per end; the first 8·d from the end of the tie
  const tension = tieForce({ q: c.qRafter, span: (2 * yw) / 1000, rise: (yw * ta) / 1000 });
  const dy2 = Math.min(185, Math.max(130, 85 / ta)), holds = (n) => boltsM10(n, dy2 - 80);   // steep roof: closer together, ≥ 2·d from the edge
  const nBolt = tension > holds(2) && 290 * ta < 85 ? 3 : 2;
  Object.assign(c, { tension, nBolt, holds: holds(nBolt) });
  const yE = Y + ov;                                           // end of the rafter (plumb cut)
  for (const [i, xs] of xSp.entries()) {
    const end = i === 0 ? -1 : i === xSp.length - 1 ? 1 : 0;
    const xb = end === 1 ? xs - ts : xs + ts;                 // tie beside the rafter, inwards
    b.begin('Rafter', 'two rafters with a tie beam next to them (carriage bolts), nail plate at the ridge');
    for (const s of [-1, 1]) {
      const P = (y, z) => [xs, y, z];
      b.part({ name: 'Roof rafter', section: `45x${hS}`, ...KV, poly: [P(s * yE, zU(yE)), P(0, zU(0)), P(0, zR(0)), P(s * yE, zR(yE))], n: [1, 0, 0], as: norm([0, -s * ca, sa]), length: yE / ca + hS * ta, angleA: p.roofPitch, angleB: 90 - p.roofPitch, remark: 'both ends perpendicular (vertical in place); rafter foot on the top plate' });
    }
    b.block({ name: 'Tie beam', section: '45x145', ...KV, min: [xb, -yw, zTop], max: [xb + ts, yw, zTop + 145] });
    for (const s of [-1, 1]) {
      for (const dy of [80, dy2, 2 * dy2 - 80].slice(0, nBolt)) { const y = s * (yw - dy), zc = Math.min(zTop + 110, (zU(y) + zTop + 145) / 2 + 15); b.bolt({ pos: [end === 1 ? xs - ts : xs, y, Math.max(zc, zU(y) + 30)], dir: [1, 0, 0], clamp: 90, d: 10, label: 'rafter–tie beam (carriage bolt)' }); }
      for (const dx of [12, 33]) b.screw({ pos: [xb + dx, s * (yw - 47.5), zTop + 145], dir: [0, 0, -1], through: 145, receive: 45, insertion: 40, type: 'structuralScrew8', label: 'tie beam–top rail' });
    }
    for (const sxp of [-1, 1]) b.hardware({ id: 'nailPlate', pos: [sxp < 0 ? xs : xs + ts, 0, (zU(0) + zR(0)) / 2], n: [sxp, 0, 0], as: [0, 1, 0], size: [160, 100, 1.5], label: 'nail plate (ridge)', explanation: 'rafters at the ridge, on both sides' });
    b.end();
  }
  // gable rails under the end trusses (between the wall studs), for the cladding
  const facadeMembers = { left: [], right: [] };
  for (const [sx, xs, nm] of [[-1, xSp[0], 'left'], [1, xSp[xSp.length - 1], 'right']]) {
    // gable rails every ≤ 600, only where they get at least 120 high (at the eaves the rafter is right above)
    const yMax = yw - 120 / ta - 22.5, nG = Math.max(1, Math.ceil((2 * yMax) / 600));
    const yList = nG % 2 ? Array.from({ length: nG + 1 }, (_, i) => -yMax + (i * 2 * yMax) / nG).filter((y) => Math.abs(y) <= yMax + 1) : Array.from({ length: nG + 1 }, (_, i) => -yMax + (i * 2 * yMax) / nG);
    for (const yc of yList) {
      const y0 = yc - 22.5, y1 = yc + 22.5;
      let poly = [[y0, zTop], [y1, zTop], [y1, zRidge], [y0, zRidge]];
      poly = clip(poly, [ta, 1], zTop + yw * ta); poly = clip(poly, [-ta, 1], zTop + yw * ta);   // z ≤ zU(y)
      b.part({ name: 'Gable rail', section: '45x95', ...KV, poly: poly.map(([y, z]) => [xs + (sx < 0 ? 0 : ts), y, z]).map((q) => [sx < 0 ? xs : xs, q[1], q[2]]), n: [1, 0, 0], as: [0, 0, 1], length: Math.max(...poly.map((q) => q[1])) - zTop, remark: 'top angled under the rafter' });
      facadeMembers[nm].push({ u0: y0, u1: y1, z0: zTop, z1: Math.max(...poly.map((q) => q[1])) });
      for (const dy of [-12, 12]) b.screw({ pos: [xs + 22.5, yc + dy, zTop - ts], dir: [0, 0, 1], through: ts, receive: 300, insertion: 60, type: 'structuralScrew6', label: 'top rail–gable rail (from below)' });
      b.screw({ pos: [xs + 22.5, yc, zR(yc)], dir: [0, 0, -1], through: hS / ca, receive: 200, insertion: 60, type: 'structuralScrew8', label: 'rafter–gable rail (from above)' });
    }
  }
  Object.assign(c, { xSp, yE, facadeMembers });
}

/** Roof: råspont, underlay + shingles, drip edge, fascia; bargeboards with packing rail on the side gables. */
function roof(c) {
  const { p, b, X, Y, ca, sa, tP, hS, zU, zR, xSp, yE, PANEL } = c;
  const xD0 = -X - 30, xD1 = X + 30, Lsl = yE / ca;           // råspont along x; slope length ridge → end
  for (const s of [-1, 1]) {
    const d = [0, s * ca, -sa], nD = [0, s * sa, ca];
    const Q = bevelledSurface([0, 0, zR(0)], d, nD);
    roofBoarding(b, Q, { rows: distribution(0, Lsl, 95, 0, 'full'), x0: xD0, x1: xD1, n: nD, part: { name: 'Roof boarding (råspont)', section: '20x95', ...PANEL, works: true, remark: 'tongue and groove' },
      attach: (um) => { for (const xs of xSp) b.screw({ pos: Q(um, xs + 22.5, 20), dir: nD.map((v) => -v), through: 20, receive: hS, insertion: 40, type: 'deckScrew', label: 'tongue-and-groove boarding–rafter' }); } });
    roofCovering(b, Q, { kind: 'shingles', s0: -30, s1: Lsl + 10, x0: xD0 - 10, x1: xD1 + 10, h: 20, n: nD });
    dripEdge(b, Q, { s0: 0, s1: Lsl, x0: xD0 - 10, x1: xD1 + 10, hTop: 25, flap: 50, edges: ['end', 'left', 'right'], dir: d });
    // fascia on the rafter ends
    const zb = zU(yE), yb = s * yE;
    b.block({ name: 'Fascia', section: '22x145', ...PANEL, min: [-X, s < 0 ? yb - 22 : yb, zb], max: [X, s < 0 ? yb : yb + 22, zb + 145], remark: 'on the plumb rafter ends, between the bargeboards' });
    for (const xs of xSp) for (const dz of [-30, 30]) b.screw({ pos: [xs + 22.5, s * (yE + 22), zb + 72.5 + dz], dir: [0, -s, 0], through: 22, receive: hS, insertion: 50, type: 'deckScrew', label: 'fascia–rafter' });
  }
  const m2roof = (2 * Lsl * (xD1 - xD0)) / 1e6;
  roofArticles(b, 'shingles', m2roof);
  // bargeboards on the side gables, under the råspont overhang: over the gable cladding, and in the overhang a packing rail between
  // bargeboard and end rafter
  for (const sx of [-1, 1]) for (const s of [-1, 1]) {
    const yA = s * (yE + 22), zt = (y) => zR(y);
    bargeboard(b, { x: sx < 0 ? -X - 22 : X, y0: 0, y1: yA, zTop: zt, h: 145 / ca, section: '22x145', extra: PANEL, length: (yE + 22) / ca, angleA: 90 - p.roofPitch, angleB: 90 - p.roofPitch, remark: 'mitred at the ridge with the other bargeboard; bottom plumb, flush with the fascia' });
    const xf = sx < 0 ? -X : X - 22, F = (y, z) => [xf, y, z], yf0 = s * (Y - tP), yf1 = s * yE;
    b.part({ name: 'Bargeboard filler rail', section: '22x95', ...PANEL, poly: [F(yf0, zt(yf0) - 95 / ca), F(yf1, zt(yf1) - 95 / ca), F(yf1, zt(yf1)), F(yf0, zt(yf0))], n: [1, 0, 0], as: norm([0, s * ca, -sa]), length: (yE - Y + tP) / ca, remark: 'in the roof overhang against the end rafter, as thick as the wall cladding' });
    for (const f of [0.25, 0.75]) { const y = yf0 + f * (yf1 - yf0); b.screw({ pos: [sx * X, y, zt(y) - 47 / ca], dir: [-sx, 0, 0], through: 22, receive: 45, insertion: 30, type: 'deckScrew', label: 'filler rail–end rafter' }); }
    const yS = []; for (let y = 300; y < yE - 60; y += 500) yS.push(y);
    for (const y of yS) b.screw({ pos: [sx * (X + 22), s * y, zt(s * y) - 50 / ca], dir: [-sx, 0, 0], through: 22 + 22, receive: 45, insertion: 30, type: 'deckScrew', label: 'bargeboard–end rafter (through gable/filler rail)' });
  }
}

/**
 * Cladding of one side: horizontal ytterpanel 22 × 95, interrupted at the openings; the gable runs up to the råspont. Every board
 * is screwed into the timber that is really behind it.
 */
function clothe(c, A, u0, u1, open, facade = null) {
  const { b, ta, tP, yw, zV, zTop, hS, ca, zU, zRidge, zB0, Y, PANEL } = c;
  const zC0 = zB0 + 20, zCtop = zU(Y) - 1;                     // front/rear: up to the rafters
  const zMax = facade ? zRidge : zCtop;
  for (const q of distribution(zC0, zMax, 95, 0, 'full')) {
    const za = q.a0, zb = q.a1;
    // width of the row (side gable: up to the rafters)
    let row = [[u0, za], [u1, za], [u1, zb], [u0, zb]];
    if (facade) { row = clip(row, [ta, 1], zTop + yw * ta + hS / ca); row = clip(row, [-ta, 1], zTop + yw * ta + hS / ca); }   // gable: up to the råspont
    if (row.length < 3) continue;
    const ru0 = Math.min(...row.map((r) => r[0])), ru1 = Math.max(...row.map((r) => r[0]));
    if (ru1 - ru0 < 60) continue;
    // interrupt at openings
    let pieces = [[ru0, ru1]];
    for (const o of open) {
      const oz0 = zV + o.z0, oz1 = zV + o.z1;
      if (zb <= oz0 || za >= oz1) continue;
      pieces = pieces.flatMap(([s0, s1]) => (s1 <= o.u0 || s0 >= o.u1 ? [[s0, s1]] : [[s0, o.u0], [o.u1, s1]].filter(([c0, c1]) => c1 - c0 > 40)));
    }
    for (const [s0, s1] of pieces) {
      const poly = clip(clip(row, [-1, 0], -s0), [1, 0], s1);
      if (poly.length < 3 || Math.max(...poly.map((q2) => q2[1])) - Math.min(...poly.map((q2) => q2[1])) < 40) continue;   // slivers in the ridge: the bargeboard covers those
      A.part('Cladding board', '22x95', poly.map(([u, z]) => [u, -tP, z]), [0, 1, 0], [1, 0, 0], { ...PANEL, rip: q.rip, ripCuts: q.rip ? 1 : 0, works: true, length: s1 - s0, remark: 'horizontal cladding, tongue up' });
      const zs = poly.map((q2) => q2[1]), zc = (Math.min(...zs) + Math.max(...zs)) / 2;   // centre of this piece (sloping gable!)
      // screws into what is behind the board: one per stud/rail, every ± 400 in a horizontal beam; search at the centre of the board, or
      // a little above/below when that falls exactly on a seam between two rails
      const search = (zz) => {
        const at = partsAlong(b, A.p(s0, 12, zz), A.p(s1, 12, zz), [], /^(?!Roof boarding|Bargeboard)/);
        let run = null; const runs = [];
        for (let u = s0 + 15; u <= s1 - 15; u += 5) {
          const strip = clip(clip(poly, [1, 0], u + 12), [-1, 0], -(u - 12));
          const inBoard = strip.some(([, z]) => z >= zz + 12) && strip.some(([, z]) => z <= zz - 12);
          const d = inBoard ? at(A.p(u, 12, zz)) : null;
          if (d && run && run.d === d) run.u1 = u; else { if (run) runs.push(run); run = d ? { d, u0: u, u1: u } : null; }
        }
        if (run) runs.push(run);
        return runs.filter((r) => r.u1 - r.u0 >= 20);
      };
      let zz = zc, runs = [];
      for (const dz of [0, 10, -10, 18, -18]) { runs = search(zc + dz); zz = zc + dz; if (runs.length) break; }
      for (const r of runs) {
        const n = Math.max(1, Math.round((r.u1 - r.u0) / 400));
        for (let i = 0; i < n; i++) A.screw([r.u0 + ((i + 0.5) * (r.u1 - r.u0)) / n, -tP, zz], [0, 1, 0], { through: tP, receive: 40, insertion: 30, type: 'deckScrew', label: 'cladding board–rail (countersunk)' });
      }
    }
  }
}

/** Cladding on all four sides and corner boards on the corners. */
function facadeCladding(c) {
  const { b, X, Y, tP, ws, zV, zTop, ts, zU, zB0, front, sideHoles, facadeMembers, YFront, YBack, ALeft, ARight, PANEL } = c;
  clothe(c, YFront, -X + tP, X - tP, front);
  clothe(c, YBack, -X + tP, X - tP, []);
  clothe(c, ALeft, -Y + tP, Y - tP, sideHoles(-1), facadeMembers.left);
  clothe(c, ARight, -Y + tP, Y - tP, sideHoles(1), facadeMembers.right);
  // corner boards (knutbrädor) 22 × 95 and 22 × 120 against each other: cover the end grain of the cladding
  const zC0 = zB0 + 20;
  const zHk = zU(Y + 22) - 2;                                  // corner boards: up to the rafters and bargeboard
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const xv = sx * X, yv2 = sy * Y;
    b.block({ name: 'Front corner board', section: '22x95', ...PANEL, min: [sx < 0 ? xv : xv - 95, sy < 0 ? yv2 - 22 : yv2, zC0], max: [sx < 0 ? xv + 95 : xv, sy < 0 ? yv2 : yv2 + 22, zHk] });
    b.block({ name: 'Side corner board', section: '22x120', ...PANEL, min: [sx < 0 ? xv - 22 : xv, sy < 0 ? yv2 - 22 : yv2 - 98, zC0], max: [sx < 0 ? xv : xv + 22, sy < 0 ? yv2 + 98 : yv2 + 22, zHk] });
    for (const z of [zV + ts + 150, (zV + zHk) / 2, zTop - ts - 150]) {   // into the corner stud (between bottom and top rail)
      b.screw({ pair: true, pos: [sx * (X - 47.5), sy * (Y + 22), z], dir: [0, -sy, 0], through: 22 + 22, receive: ws, insertion: 35, type: 'deckScrew', label: 'corner board–corner stud' });
      b.screw({ pair: true, pos: [sx * (X + 22), sy * (Y - 60), z], dir: [-sx, 0, 0], through: 22 + 22, receive: ws, insertion: 35, type: 'deckScrew', label: 'corner board–corner stud' });
    }
  }
}

/** Door and windows, through translated(). */
function frames(c) {
  const { p, b, X, Y, zV, dH, apronRail, xd, windowsFront, sideHoles } = c;
  const pDoor = { modulB: p.doorB, modulH: String(dH / 100), masonry: '120', doorType: p.doorType, glassDoor: 'none', swing: p.swing, dripFlashing: false, finish: p.finish };
  buildDoor(pDoor, translated(b, { o: [xd, -Y + 60, zV] }), { outside: true, loose: false });
  const pWindow = (surface) => ({ modulB: p.windowB, modulH: p.windowH, parapet: apronRail, masonry: '120', type: p.windowType, bays: 'auto', glass: p.glass, dripFlashing: surface !== 'front', finish: p.finish });
  for (const xr of windowsFront) buildWindow(pWindow('front'), translated(b, { o: [xr, -Y + 60, zV] }), { loose: false });
  if (sideHoles(-1).length) buildWindow(pWindow('side'), translated(b, { o: [-X + 60, 0, zV], rot: 270 }), { loose: false });
  if (sideHoles(1).length) buildWindow(pWindow('side'), translated(b, { o: [X - 60, 0, zV], rot: 90 }), { loose: false });
}

/**
 * Wind bracing: crossed steel straps on the inside of the walls without an opening (rear and the side gables). Cladding with one
 * screw per stud and the studs themselves do not resist the wind.
 */
function bracing(c) {
  const { p, b, L, D, X, tP, ws, yw, zV, zTop, zRidge, sideHoles } = c;
  const nl = (v) => v.toFixed(1), qp = WIND_QP[p.wind] ?? 0.55, KAP = 8;   // capacity: kN tension per strap 40 × 2
  const z0 = zV + 25, z1 = zTop - 25, h = (z1 - z0) / 1000;
  const F = (wide) => (GAMMA.q * qp * CP.wall * (wide / 1000) * ((zTop - zV) / 2 + (zRidge - zTop))) / 1000;   // kN at the top of the walls
  let m = 0, n = 0;
  const crossing = (name, a, e, nrm, Fw) => {
    const br = Math.hypot(e[0] - a[0], e[1] - a[1]) / 1000, Ls = Math.hypot(br, h) * 1000, kap = (KAP * br) / Math.hypot(br, h);
    for (const [p0, p1] of [[a, e], [e, a]]) {
      const d = norm([p1[0] - p0[0], p1[1] - p0[1], z1 - z0]);
      b.hardware({ id: 'bracing', count: 0, pos: [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (z0 + z1) / 2], n: nrm, as: d, size: [Ls, 40, 2], label: 'wind bracing strip', explanation: 'crosswise over studs and rails, pulled tight and nailed with anchor nails' });
      m += Ls / 1000; n += 1;
    }
    if (Fw > kap) b.message('warning', template('Wind bracing: {name} must take {F} kN, the crossed straps hold {kap} kN. Add a 12 mm plywood or OSB sheet, nailed every 100 mm along all edges.', { name, F: nl(Fw), kap: nl(kap) }), 'wind.racking');
  };
  const yb = yw - ws, xb = X - tP - ws;
  crossing('the back wall', [-xb + 20, yb], [xb - 20, yb], [0, -1, 0], F(D));
  const closed = [-1, 1].filter((s) => !sideHoles(s).length);
  for (const s of closed) crossing('each side wall', [s * xb, -yb + 20], [s * xb, yb - 20], [-s, 0, 0], F(L) / 2);
  if (closed.length < 2) b.message('warning', template('Wind bracing: a side wall with a window has no room for crossed straps and must take {F} kN of wind. Put a 12 mm plywood or OSB sheet over the full wall height on both sides of the window, nailed every 100 mm along all edges.', { F: nl(F(L) / 2) }), 'wind.racking');
  b.article('bracing', Math.ceil(m / 10), `${n} straps, ${nl(m)} m: crosswise on the inside of the closed walls`);
  b.article('anchorNail', 1, '± 10 ring-shank nails per strip end');
  b.infoLine('Wind bracing', `crossed straps 40 × 2 on the back wall and ${closed.length === 2 ? 'both side walls' : closed.length ? 'one side wall' : 'no side wall'}; wind ${nl(F(L) / 2)} kN per side wall, ${nl(F(D))} kN lengthwise`);
}

/** Strength, permit, info, sizes and steps. */
function strengthAndInfo(c) {
  const { p, b, L, D, X, Y, ca, ov, tP, ts, spV, hV, zTop, hS, zRidge, dB, dH, windowsFront, sideWindows, qRafter, tension, nBolt } = c;
  const nl = (v, n = 1) => v.toFixed(n);
  const qRoof = snowShape(p.roofPitch) * +p.snow + G_ROOF / ca;   // snow + roof on plan (kN/m²)
  b.bending({ name: 'Roof rafter (roof + snow)', L: Y / ca, t: hS, w: ts, n: 1, P: (0.625 * qRafter * ca * Y) / GAMMA.q, grade: 'C24', duration: 'medium', serviceClass: 2, consequence: 'high' });
  b.bending({ name: 'Floor joist (2 kN/m² + floor)', L: spV, t: hV, w: ts, n: 1, P: 0.625 * 2.4e-3 * 600 * spV, grade: 'C24', duration: 'medium', serviceClass: 2, consequence: 'high' });
  const bO = Math.max(dB, windowsFront.length ? +p.windowB * 100 : 0);
  b.bending({ name: 'Header over door and windows (roof + snow)', L: bO + 2 * ts, t: c.hOv(bO), w: 2 * ts, n: 1, P: 0.625 * qRoof * 1e-3 * (Y + ov) * (bO + 2 * ts), grade: 'C24', duration: 'medium', serviceClass: 2, consequence: 'high' });
  const m2 = (L * D) / 1e6;
  reportPermit(b, { m2, ridge: zRidge });
  if (tension > c.holds) b.message('error', template('Thrust: the snow pushes the rafters apart with {tension} kN, {n} M10 carriage bolts per end of the tie hold {holds} kN. Choose a steeper roof or a less deep house.', { tension: nl(tension), n: nBolt, holds: nl(c.holds) }), 'strength.failure');
  // foundation: roof, floor (2 + 0.4 kN/m²) and walls (0.35 kN/m²) on the footings (all loads characteristic); a footing
  // between two others carries a whole field of the edge beam, those at the ends half
  const nFooting = 2 * c.nP, load = (qRoof * (L * (D + 2 * ov))) / 1e6 + 2.4 * m2 + (0.35 * 2 * (L + D) * p.wallHeight) / 1e6, N = load / (2 * Math.max(2, c.nP - 1)), foot = footingSide(N);
  b.infoLine('Footings', `${nFooting} pieces, ± ${nl(N)} kN per footing: base plate at least ${foot} × ${foot} mm (bearing capacity of the ground ${GROUND} kN/m²)`);
  bracing(c);
  b.infoLine('Outside dimension', `${L} × ${D} mm (${m2.toFixed(1)} m²), ridge at ${Math.round(zRidge)} mm`);
  b.infoLine('Walls', `studwork 45 × 95 c/c 600, wall height ${p.wallHeight} mm, horizontal cladding 22 × 95`);
  b.infoLine('Roof', `gable roof ${p.roofPitch}°, rafters 45 × ${hS} every ± 600 with tie beam, overhang ${ov} mm, shingles`);
  b.infoLine('Door and windows', `door M${p.doorB} × ${dH / 100}${windowsFront.length ? `, ${windowsFront.length} window(s) at the front` : ''}${sideWindows.length ? `, side windows: ${p.windowsSide}` : ''} (M${p.windowB} × ${p.windowH})`);
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [-X, 0, 0], [-X, 0, zRidge], 'v', 'left', 0);
  b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
  b.size('side', [0, -Y, 0], [0, -Y, zTop], 'v', 'left', 0);
  b.step('Footings: dig the holes to frost-free depth, lay a base plate under each footing (size in the info), set the form tubes level at height (equal diagonals) and fill them with concrete. Lay the edge beams on them and fix them with angle brackets and expansion bolts.');
  b.step('Joists: floor joists c/c ≤ 600 between the edge beams (2 structural screws per end), check for square; screw the floorboards on.');
  b.step('Make the walls flat on the floor: bottom rail, studs, top rail; round door and windows king and jack studs with a double header. Raise the walls, plumb them and screw them together. Nail the bracing straps crosswise and tight on the inside of the closed walls; brace temporarily until the roof is closed.');
  b.step('Make the trusses on the ground (two rafters + tie beam, carriage bolts, nail plate at the ridge), set them every 600 on the top plates and screw them on. Gable rails under the end trusses.');
  b.step('Roof boarding on the rafters, underlay over it (from bottom to top, 10 cm overlap), drip edge along the edges, shingles and ridge strips. Fascia and bargeboards.');
  b.step('Gable: horizontal cladding from bottom to top (tongue up), one countersunk screw per stud; corner boards on the corners.');
  b.step('Frames: set the door and windows in the openings with folding wedges, frame screws, sealing strip and architraves (see the separate door/window designs). Paint or oil everything.');
}

export default gardenHouse;
