// Garden house (friggebod): timber frame on concrete footings, gable roof, horizontal ytterpanel, outside door and windows with
// frames from door.js and window.js (through translated in moveTo.js).
//  - foundation: footings under two edge beams; floor joists between them (≤ 600 centres); floor 28 × 120
//  - walls: bottom rail, studs at 600 centres, top rail 45 × 95; at every opening full studs + cripple studs and a double
//    lintel 45 × 145 on edge; under a window a sill rail
//  - roof: trusses every 600 – two rafters with a tie beside them (triangle: no thrust on the walls), nail plate on the
//    ridge; råspont, underlay + shingles, drip edge, bargeboards and fascia
//  - cladding: horizontal ytterpanel 22 × 95 (tongue and groove: one screw per stud), corner boards on the corners; the side
//    gables run up to the roof (gable rails under the end trusses)
import { translated } from '../blocks/moveTo.js';
import { buildDoor } from '../blocks/door.js';
import { buildWindow, glassParameter } from '../blocks/window.js';
import { G_ROOF } from '../blocks/house/common.js';
import { facadeCladding } from '../blocks/house/facade.js';
import { joistFloor } from '../blocks/house/foundation.js';
import { roof, trusses } from '../blocks/house/trusses.js';
import { walls } from '../blocks/house/walls.js';
import { rad, norm } from '../core/geo.js';
import { finishParameter, snowParameter, WIND_QP, windParameter } from '../blocks/parameters.js';
import { fits } from '../blocks/beam.js';
import { reportPermit } from '../blocks/permit.js';
import { CP, footingSide, GAMMA, GROUND, rafterLoad, snowShape } from '../core/loads.js';
import { template } from '../language.js';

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
    joistFloor(c);
    walls(c);
    trusses(c);
    roof(c);
    facadeCladding(c);
    frames(c);
    strengthAndInfo(c);
  },
};

// The parts (blocks/house/) share their values through one object `c`.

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
    tF: tP, zC0: zB0 + 20, openings: { front, rear: [], left: sideHoles(-1), right: sideHoles(1) },
    hOv, dB, dH, apronRail, xd, front, windowsFront, sideWindows, sideHoles,
  };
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
