// Timber-framed house on footings with a gable roof (garden house, sauna building): the parts of designs/gardenHouse.js.
//   const c = houseLayout(p, b); foundation(c); walls(c); bracing(c); trusses(c); eavesBlocks(c); houseRoof(c); facadeCladding(c);
//   bargeboards(c); frames(c); houseStrength(c); the design adds info, sizes and steps.
// p: length, depth, wallHeight, roofPitch, overhang, doorPlace, doorB, doorType, swing, windowsFront, windowsSide, windowB,
// windowH, windowType, glass, snow, wind, finish (the parameters of the garden house).
import { translated } from './moveTo.js';
import { buildDoor } from './door.js';
import { buildWindow } from './window.js';
import { rad, norm } from '../core/geo.js';
import { WIND_QP } from './parameters.js';
import { fits } from './beam.js';
import { footings } from './footings.js';
import { reportPermit } from './permit.js';
import { CP, GAMMA, GROUND, rafterLoad, snowShape } from '../core/loads.js';
import { template } from '../language.js';
import { G_ROOF } from './house/common.js';
import { brace } from './house/racking.js';

// the parts themselves: also for larger and insulated buildings (options in house/common.js)
export { spacing } from './house/common.js';
export { joistFloor as foundation } from './house/foundation.js';
export { wall, walls } from './house/walls.js';
export { bargeboards, eavesBlocks, roof as houseRoof, STUD_ANCHORS, trusses } from './house/trusses.js';
export { facadeCladding } from './house/facade.js';

/** Sizes, roof geometry and the openings (door, windows in front and at the sides), adjusted when something does not fit. */
export function houseLayout(p, b) {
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
    eaves: true, tF: tP, zC0: zB0 + 20, openings: { front, rear: [], left: sideHoles(-1), right: sideHoles(1) },
    hOv, dB, dH, apronRail, xd, front, windowsFront, sideWindows, sideHoles,
  };
}

/** Door and windows, through translated(). */
export function frames(c) {
  const { p, b, X, Y, zV, dH, apronRail, xd, windowsFront, sideHoles } = c;
  const pDoor = { modulB: p.doorB, modulH: String(dH / 100), masonry: '120', doorType: p.doorType, glassDoor: 'none', swing: p.swing, dripFlashing: false, finish: p.finish };
  buildDoor(pDoor, translated(b, { o: [xd, -Y + 60, zV] }), { outside: true, loose: false });
  const pWindow = (surface) => ({ modulB: p.windowB, modulH: p.windowH, parapet: apronRail, masonry: '120', type: p.windowType, bays: 'auto', glass: p.glass, dripFlashing: surface !== 'front', finish: p.finish });
  for (const xr of windowsFront) buildWindow(pWindow('front'), translated(b, { o: [xr, -Y + 60, zV] }), { loose: false });
  if (sideHoles(-1).length) buildWindow(pWindow('side'), translated(b, { o: [-X + 60, 0, zV], rot: 270 }), { loose: false });
  if (sideHoles(1).length) buildWindow(pWindow('side'), translated(b, { o: [X - 60, 0, zV], rot: 90 }), { loose: false });
}

/**
 * Wind bracing, before the roof goes on: crossed steel straps on the inside of the walls without an opening (rear and the side
 * gables), plywood beside the window of a side wall. Cladding with one screw per stud and the studs themselves do not resist the wind.
 */
export function bracing(c) {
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
  const yi = yb - 12;
  brace(c, [-1, 1].filter((s) => !closed.includes(s)).map((s) => ({ name: s < 0 ? 'left' : 'right', A: s < 0 ? c.ALeft : c.ARight, u0: -yi, u1: yi, open: sideHoles(s), wide: L })));
  b.article('bracing', Math.ceil(m / 10), `${n} straps, ${nl(m)} m: crosswise on the inside of the closed walls`);
  b.article('anchorNail', 1, '± 10 ring-shank nails per strip end');
  b.infoLine('Wind bracing', `crossed straps 40 × 2 on the back wall and ${closed.length === 2 ? 'both side walls' : closed.length ? 'one side wall' : 'no side wall'}${closed.length < 2 ? ', plywood 12 mm beside the side windows' : ''}; wind ${nl(F(L) / 2)} kN per side wall, ${nl(F(D))} kN lengthwise`);
}

/** Strength of roof, floor and headers, permit and footings. */
export function houseStrength(c) {
  const { p, b, L, D, Y, ca, ov, ts, spV, hV, hS, zRidge, dB, windowsFront, qRafter, tension, nBolt } = c;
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
  const nFooting = 2 * c.nP, load = (qRoof * (L * (D + 2 * ov))) / 1e6 + 2.4 * m2 + (0.35 * 2 * (L + D) * p.wallHeight) / 1e6, N = load / (2 * Math.max(2, c.nP - 1)), { text: foot, cast } = footings(b, nFooting, { N, U: c.footLift });
  c.footCast = cast;
  b.infoLine('Footings', `${nFooting} pieces, ± ${nl(N)} kN per footing${c.footLift ? `, wind lifts up to ${nl(c.footLift)} kN` : ''}: ${foot} (bearing capacity of the ground ${GROUND} kN/m²)`);
}
