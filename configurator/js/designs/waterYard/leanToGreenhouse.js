// Greenhouse against a house wall: a ledger on the wall, rafters down to a low front wall, two end walls (one with a door) and
// opening windows high in the roof, clad with 16 mm polycarbonate multiwall sheet. The sheet decides the spacing: 1050 wide
// with a 20 mm seam on a rafter, so rafters every 1070 or 535 mm. Built from the blocks of the free-standing greenhouse (sheet
// sizes, windows, door). The house roof above matters: snow that drifts or slides onto the glass is in the load (EN 1991-1-3
// 5.3.6, simplified).
// Axes: x = along the wall (0 … L), y = out from the front (0) to the house wall (B), z up.
import { knee } from '../../blocks/brace.js';
import { fits } from '../../blocks/beam.js';
import { greenhouseDoor } from '../../blocks/door.js';
import { finishParameter, fixMatParameter, number, snowParameter, speciesParameter, windParameter, WIND_QP } from '../../blocks/parameters.js';
import { reportPermit } from '../../blocks/permit.js';
import { CP, driftShape, footingSide, snowShape, uplift } from '../../core/loads.js';
import { bendingStrength } from '../../core/strength.js';
import { rad } from '../../core/geo.js';
import { template } from '../../language.js';
import { awningWindows } from '../greenhouse/roof.js';
import { CLAMP, greenhouseLength, PB, SEAM, SHEET, sheetAllowed, trussSpacing, endBay, kskr } from '../greenhouse/sizes.js';

const SW = 95, T = 45, SEAT = 50, OVF = 60, GD = 0.15, GLASS = { colour: '#d9ecf2', seeThrough: 0.35, kg: 0 };
const MAT = {
  douglas: { label: 'Douglas fir (untreated)', groups: ['douglas'] },
  treated: { label: 'Pressure-treated spruce (tryckimpregnerat)', groups: ['pressureTreated', 'panel'] },
};
const TRUSS = [95, 145, 170, 195];

/** Snow on the roof (kN/m²): the roof's own, or what drifts from the house roof above, plus what slides off it without guards. */
function snowOnRoof(p, B) {
  const sk = +p.snow, mu = snowShape(p.pitch);
  if (p.houseRoof === 'none') return { mu, sD: mu * sk };
  const drift = driftShape({ b1: 8, b2: B / 1000, h: p.drop / 1000, sk }), m = Math.max(mu, drift) + (p.houseRoof === 'open' ? 0.8 : 0);
  return { mu: m, sD: m * sk };
}

function layout(p, b) {
  const B = p.depth, H = p.frontHeight;
  const n = Math.min(5, Math.max(2, Math.round((p.length + 52) / (PB + SEAM)))), L = greenhouseLength(n);
  if (Math.abs(L - p.length) > 1) b.adjusted(`Length ${L} mm (instead of ${p.length}): ${n} whole multiwall sheets of ${PB} wide along the wall.`);
  const a = rad(p.pitch), ta = Math.tan(a), ca = Math.cos(a), sa = Math.sin(a);
  const { mu, sD } = snowOnRoof(p, B), qp = WIND_QP[p.wind] ?? 0.55, loadSheet = Math.max(sD, qp * 0.9), span = (B - SEAT) / ca;
  // widest rafter spacing the sheet carries, then the lowest rafter for it
  const rafter = (k) => TRUSS.find((h) => fits(h, T, span, ((sD * ca + GD) * ca * trussSpacing(k)) / 1000, 1.5, { grade: 'C24', fmd: bendingStrength({ t: h, w: T, duration: 'medium', serviceClass: 2 }) }));
  const k = sheetAllowed(trussSpacing(1) - T) >= loadSheet && rafter(1) ? 1 : 2, SD = rafter(k) ?? 195, spacing = trussSpacing(k);
  if (sheetAllowed(spacing - T) < loadSheet) b.message('error', `Multiwall sheet 16 mm does not carry ${loadSheet.toFixed(2)} kN/m² of snow, even with rafters every ${Math.round(spacing)} mm: build where no snow drifts or slides onto it, or fit snow guards on the house roof.`);
  const nV = n * k, e = endBay(k), xs = Array.from({ length: nV + 1 }, (_, i) => (i === 0 ? 0 : i === nV ? L - T : e + (i - 1) * spacing));
  const zu = (y) => H + (y - SEAT) * ta, zt = (y) => zu(y) + SD / ca;
  // the door sits as far towards the wall as it can: there the roof is highest
  const dr = B - 90, dl = dr - p.doorWidth - 4, z1 = Math.round(Math.min(1900, zu(dl - T) - 80));
  return { p, b, B, H, L, n, k, SD, S: `45x${SD}`, spacing, xs, nV, cs: xs.map((x) => x + 22.5), a, ta, ca, sa, mu, sD, qp, loadSheet, span, zu, zt, dl, dr, z1, doorEnd: p.doorSide === 'left' ? 0 : 1, KL: CLAMP[p.material], KLT: +CLAMP[p.material].lath.split('x')[0] };
}

/** Front wall: flat rails, a stud under every rafter, knee braces in the end bays. */
function frontWall(c) {
  const { b, L, H, xs, nV } = c;
  b.begin('Front wall', 'bottom and top rail flat, a stud 45 × 95 under every rafter, braces in the end bays');
  b.block({ name: 'Sole plate', visible: 'upper', section: '45x95', min: [0, 0, 0], max: [L, SW, T] });
  b.block({ name: 'Top rail', section: '45x95', min: [0, 0, H - T], max: [L, SW, H] });
  for (const x of xs) {
    b.block({ name: 'Stud', section: '45x95', min: [x, 0, T], max: [x + T, SW, H - T] });
    for (const [z, d] of [[0, 1], [H, -1]]) b.screw({ pair: true, pos: [x + 22.5, SW / 2, z], dir: [0, 0, d], through: T, receive: 1000, insertion: 70, type: 'structuralScrew6', label: d > 0 ? 'sole plate–stud' : 'top rail–stud' });
  }
  const yb = SW - T, h45 = SW * Math.SQRT2;
  for (const [xF, du, k] of /** @type {[number, number, number][]} */ ([[xs[0] + T, 1, 0], [xs[nV], -1, nV - 1]])) {
    const r = Math.min(600, xs[k + 1] - xs[k] - T - 60);
    for (const [zc, dz] of [[T, 1], [H - T, -1]]) {
      knee(b, { name: 'Wind brace', size: '45x95', corner: [xF, yb, zc], post: [0, 0, dz], beam: [du, 0, 0], r, n: [0, 1, 0], remark: 'both ends 45°: flat against stud and rail' });
      b.screw({ pair: true, pos: [xF - du * T, yb + 22.5, zc + dz * (r - h45 + 30)], dir: [du, 0, 0], through: T, receive: 95, insertion: 40, type: 'structuralScrew5', label: 'stud–wind brace' });
      b.screw({ pair: true, pos: [xF + du * (r - h45 + 30), yb + 22.5, zc - dz * T], dir: [0, 0, dz], through: T, receive: 95, insertion: 40, type: 'structuralScrew5', label: 'rail–wind brace' });
    }
  }
  b.end();
}

/** Ledger on the house wall, its top ripped to the roof pitch; wall screws as close as the snow asks. */
function ledger(c) {
  const { b, L, B, zu, p, sD } = c, y0 = B - T, z0 = zu(y0) - 145, up = [0, 0, zu(B) - zu(y0)];
  b.begin('Ledger', 'on the house wall, top ripped to the roof pitch');
  b.part({ name: 'Ledger', section: '45x170', rip: Math.ceil(145 + up[2]), ripCuts: 1, poly: [[0, y0, z0], [L, y0, z0], [L, y0, zu(y0)], [0, y0, zu(y0)]], translate: [[0, 0, 0], [0, 0, 0], up, up], n: [0, 1, 0], as: [1, 0, 0], remark: `top ripped to the roof pitch (${p.pitch}°)` });
  b.end();
  const perM = ((1.5 * sD + 1.2 * GD) * B) / 2000 + 0.1, step = Math.floor(Math.min(600, 2000 / perM) / 10) * 10, count = Math.ceil((L - 120) / step) + 1;
  for (let i = 0; i < count; i++) b.hole({ pos: [60 + (i * (L - 120)) / (count - 1), y0, z0 + (i % 2 ? 100 : 50)], dir: [0, 1, 0], d: 10, L: T, label: 'wall screw 10 × 140 with washer (in the studs of the house)' });
  b.article('ledgerScrew', count, `ledger to the wall, every ${step} mm, two heights in turn`);
  return { step, count, perM };
}

/** End wall: studs 95 deep under the end rafter, a door with two studs and a header in one of them. */
function endWall(c, end) {
  const { b, L, B, zu, dl, dr, z1 } = c, x0 = end ? L - SW : 0, x1 = x0 + SW, withDoor = end === c.doorEnd;
  b.begin(end ? 'Right end wall' : 'Left end wall', 'flat sole plate and upright studs 45 × 95, the end rafter closes it at the top');
  const rails = withDoor ? [[SW, dl], [dr, B]] : [[SW, B]];
  for (const [ya, yb] of rails) b.block({ name: 'End wall sole plate', visible: 'upper', section: '45x95', min: [x0, ya, 0], max: [x1, yb, T] });
  const fixed = withDoor ? [SW, dl - T, dr] : [SW, B - T], ys = [];
  for (let j = 0; j + 1 < fixed.length; j++) {
    const a = fixed[j], e = fixed[j + 1];
    ys.push(a);
    if (withDoor && j === 1) continue;                            // the doorway
    const n = Math.ceil((e - a) / 600 - 1e-9);
    for (let q = 1; q < n; q++) ys.push(a + (q * (e - a)) / n);
  }
  ys.push(fixed.at(-1));
  if (withDoor) ys.push(B - T);
  for (const y of ys) {
    const wall = y > B - T - 1, door = withDoor && (Math.abs(y - (dl - T)) < 1 || Math.abs(y - dr) < 1);
    // the stud against the house stops under the ledger
    const za = wall ? zu(B - T) - 145 : zu(y), ze = wall ? za : zu(y + T);
    b.part({ name: wall ? 'Wall stud' : door ? 'Door stud' : 'End wall stud', section: '45x95', poly: [[x0, y, T], [x1, y, T], [x1, y, za], [x0, y, za]], translate: [[0, 0, 0], [0, 0, 0], [0, 0, ze - za], [0, 0, ze - za]], n: [0, 1, 0], as: [0, 0, 1], length: Math.max(za, ze) - T, angleB: wall ? 0 : c.p.pitch, remark: wall ? 'against the house wall, under the ledger' : 'top cut to the roof pitch' });
    for (const dx of [-22, 22]) b.screw({ pos: [x0 + SW / 2 + dx, y + 22.5, 0], dir: [0, 0, 1], through: T, receive: 1000, insertion: 70, type: 'structuralScrew6', label: 'sole plate–end stud' });
    if (wall) for (const z of [300, za - 200]) b.hole({ pos: [x0 + SW / 2, y, z], dir: [0, 1, 0], d: 10, L: T, label: 'wall screw through the stud into the house' });
  }
  if (withDoor) {
    b.block({ name: 'Door header', section: '45x95', min: [x0, dl, z1 + 3], max: [x1, dr, z1 + 3 + T] });
    for (const [y, d] of [[dl - T, 1], [dr + T, -1]]) b.screw({ pair: true, pos: [x0 + SW / 2, y, z1 + 3 + 22.5], dir: [0, d, 0], through: T, receive: 400, insertion: 60, type: 'structuralScrew6', label: 'door stud–header' });
  }
  // the end wall to the front corner stud
  for (const z of [300, c.H - 300]) b.screw({ pos: [end ? L - 22.5 : 22.5, SW + T, z], dir: [0, -1, 0], through: T, receive: SW, insertion: 60, type: 'structuralScrew6', label: 'end stud–front stud' });
  b.end();
  return { ys, x0, withDoor };
}

/** Rafters on the front rail and the ledger, and the blocking that closes the front wall under the sheet. */
function rafters(c, ends) {
  const { b, B, H, S, SD, xs, zu, zt, ca, sa, ta, p, nV } = c;
  for (const [i, x] of xs.entries()) {
    b.begin(i === 0 || i === nV ? 'End rafter' : 'Rafter', 'birdsmouth on the front rail, resting on the ledger');
    b.part({ name: 'Rafter', section: S, poly: [[0, H], [SEAT, H], [B, zu(B)], [B, zt(B)], [0, zt(0)]].map(([y, z]) => [x, y, z]), n: [1, 0, 0], as: [0, ca, sa], length: B / ca + SD * ta, angleA: p.pitch, angleB: p.pitch, remark: `birdsmouth ${SEAT} mm on the front rail, both ends plumb` });
    b.end();
    const through = zt(SEAT / 2) - H;
    b.screw({ pos: [x + 22.5, SEAT / 2, zt(SEAT / 2)], dir: [0, 0, -1], through, receive: 45 + 200, insertion: 60, type: kskr(through + 60), label: 'rafter–front rail' });
    for (const y of [B - 30]) b.screw({ pos: [x + 22.5, y, zt(y)], dir: [0, 0, -1], through: SD / ca, receive: 145, insertion: 40, type: kskr(SD / ca + 40), label: 'rafter–ledger' });
  }
  // end studs under the end rafter: one screw from above
  for (const w of ends) for (const y of w.ys) {
    if (y > B - T - 1) continue;
    const x = w.x0 ? c.L - 22.5 : 22.5;
    b.screw({ pos: [x, y + 22.5, zt(y + 22.5)], dir: [0, 0, -1], through: SD / ca, receive: 300, insertion: 50, type: kskr(SD / ca + 50), label: 'end rafter–end stud' });
  }
  b.begin('Eaves rails', 'between the rafters on the front rail, top at the roof pitch');
  const h0 = zt(0) - H, h1 = h0 + T * ta;
  for (let k = 0; k < nV; k++) {
    const xa = xs[k] + T, xb = xs[k + 1];
    if (xb - xa < 50) continue;
    b.part({ name: 'Eaves rail', section: `45x${Math.max(95, TRUSS.find((h) => h >= h1) ?? 195)}`, rip: Math.ceil(h1), ripCuts: 1, poly: [[xa, 0, H], [xb, 0, H], [xb, 0, H + h0], [xa, 0, H + h0]], translate: [[0, 0, 0], [0, 0, 0], [0, 0, T * ta], [0, 0, T * ta]], n: [0, 1, 0], as: [1, 0, 0], length: xb - xa, remark: `top ${p.pitch}° angled (under the roof sheet)` });
    // a high rail: the head sunk in a wide hole, so an ordinary screw reaches the front rail
    const top = h0 + 22.5 * ta, through = Math.min(top, 80);
    for (const x of [xa + 40, xb - 40]) {
      if (top > through) b.hole({ pos: [x, 22.5, H + top], dir: [0, 0, -1], d: 16, L: top - through, label: 'wide hole for the screw head' });
      b.screw({ pos: [x, 22.5, H + through], dir: [0, 0, -1], through, receive: 45, insertion: 35, type: 'structuralScrew5', label: 'eaves rail–front rail' });
    }
  }
  b.end();
}

/** Plane of the roof for the greenhouse windows: s down the slope from the wall, h square outwards. */
function roofPlane(c) {
  const { B, zt, ca, sa } = c, zTop = zt(B);
  const P = (_, x, s, h) => [x, B - s * ca - h * sa, zTop - s * sa + h * ca];
  return { P, dS: () => [0, -ca, -sa], nD: () => [0, -sa, ca], sEave: (B + OVF) / ca, zTop };
}

/** Windows high in the roof: the block of the greenhouse, spread over the bays between the end bays. */
function windows(c) {
  const { p, b, nV, B, ca, SD } = c, r = roofPlane(c), sT = 220, Lv = Math.min(p.windowLength, Math.floor((B / ca - sT - 250) / 10) * 10);
  if (p.windows > 0 && Lv < p.windowLength) b.adjusted(`Opening window ${p.windowLength} → ${Lv} mm: the roof is not longer.`);
  const inside = Array.from({ length: Math.max(0, nV - 2) }, (_, i) => i + 1), count = Math.min(p.windows, inside.length);
  if (count < p.windows) b.adjusted(`${p.windows} windows do not fit between the end bays: ${count} used.`);
  const set = new Set(Array.from({ length: count }, (_, i) => inside[Math.floor(((i + 0.5) * inside.length) / count)]));
  const w = { p, b, SD, ca, yr: B, xs: c.xs, windows: { false: set, true: new Set() }, P: r.P, dS: r.dS, nD: r.nD, sT, sB: sT + Lv, Lv, nWindows: 0 };
  awningWindows(/** @type {any} */ (w));
  return { ...r, set, sT, sB: sT + Lv, Lv, count: w.nWindows };
}

/** Multiwall sheet on roof, front and end walls, flashing at the house and the sheet articles. */
function sheets(c, r) {
  const { b, L, B, nV, cs, zt, ca, doorEnd, dl, dr, z1, ta } = c, { P, nD, set, sT, sB, sEave } = r;
  let m2 = 0;
  const sheet = (name, poly, n, as, area) => { b.cladding({ name, poly, n, as, t: SHEET, ...GLASS }); m2 += area / 1e6; };
  for (let i = 0; i < nV; i++) {
    const xa = i === 0 ? -SHEET : cs[i] + 10, xb = i === nV - 1 ? L + SHEET : cs[i + 1] - 10;
    for (const [s0, s1] of set.has(i) ? [[0, sT - 48], [sB + 2, sEave]] : [[0, sEave]]) sheet('Multiwall sheet roof', [P(false, xa, s0, 0), P(false, xb, s0, 0), P(false, xb, s1, 0), P(false, xa, s1, 0)], nD(), [1, 0, 0], (xb - xa) * (s1 - s0));
    sheet('Multiwall sheet wall', [[xa, 0, 0], [xb, 0, 0], [xb, 0, zt(0)], [xa, 0, zt(0)]], [0, -1, 0], [1, 0, 0], (xb - xa) * zt(0));
  }
  for (const end of [0, 1]) {
    const x = end ? L : 0, n = [end ? 1 : -1, 0, 0];
    const piece = (pts, area) => sheet('Multiwall sheet end wall', pts.map(([y, z]) => [x, y, z]), n, [0, 1, 0], area);
    const trap = (ya, yb, z0 = 0) => piece([[ya, z0], [yb, z0], [yb, zt(yb)], [ya, zt(ya)]], (yb - ya) * ((zt(ya) + zt(yb)) / 2 - z0));
    if (end === doorEnd) { trap(0, dl - 22); trap(dr + 22, B); trap(dl - 22, dr + 22, z1 + 25); } else trap(0, B);
  }
  b.cladding({ name: 'Wall flashing', poly: [P(false, -SHEET, 0, 40), P(false, L + SHEET, 0, 40), P(false, L + SHEET, 180, 40), P(false, -SHEET, 180, 40)], n: nD(), as: [1, 0, 0], t: 1.5, colour: '#2b2d30', kg: 2 });
  b.article('dripFlashing', Math.ceil(L / 100) / 10 + 0.2, 'flashing over the joint with the house, upstand behind its cladding');
  b.article('multiwall16', Math.ceil(m2 * 1.1), `${m2.toFixed(1)} m² roof and walls + 10 % cutting waste (sheets 1050 wide)`);
  b.article('channelProfile', Math.ceil((2 * L + 4 * sEave + 4 * zt(0)) / 1000), 'U-profiles with anti-dust tape on the free edges of the sheets');
  b.article('sheetScrew', Math.ceil((m2 * 6) / 100), '± 6 screws per m², pre-drill hole 2 mm larger (set out)');
  void ca; void ta; void B;
  return m2;
}

/** Spacer and clamping battens over the sheet seams on rafters and front studs. */
function battens(c, r) {
  const { b, ca, nV, cs, KL, KLT, zt, SD } = c, { P, dS, nD, sEave, set, sT, sB, Lv } = r;
  let metres = 0;
  const run = (name, section, x0, x1, s0, s1, h, extra = {}) => b.part({ name, section, poly: [P(false, x0, s0, h), P(false, x1, s0, h), P(false, x1, s1, h), P(false, x0, s1, h)], n: nD(), as: dS(), length: s1 - s0, ...(x1 - x0 < 44.5 ? { rip: Math.round(x1 - x0), ripCuts: 1 } : {}), ...extra });
  for (let i = 1; i < nV; i++) {
    const x = cs[i], left = set.has(i - 1), right = set.has(i);
    // beside a window the batten only reaches to the sash
    for (const [s0, s1, at] of left || right ? [[200, sB + 2, true], [sB + 2, sEave, false]] : [[200, sEave, false]]) {
      const lo = at && left ? x - 2.5 : x - 22.5, hi = at && right ? x + 2.5 : x + 22.5;
      if (hi - lo < 12) continue;
      run('Spacer batten', KL.between, Math.max(x - 10, lo), Math.min(x + 10, hi), s0, s1, 0);
      run('Clamping batten', KL.lath, lo, hi, s0, s1, KL.tt, { remark: 'EPDM strip underneath; top rounded' });
      metres += (s1 - s0) / 1000;
      const sMax = Math.min(s1 - 25, c.B / ca - 60), sMin = s0 + 25, m = Math.max(1, Math.ceil((sMax - sMin) / 450));
      const xm = (Math.max(x - 10, lo) + Math.min(x + 10, hi)) / 2;
      for (let j = 0; j <= m && sMax > sMin; j++) b.screw({ pos: P(false, xm, sMin + (j * (sMax - sMin)) / m, KL.tt + KLT), dir: nD().map((v) => -v), through: KLT + KL.tt, receive: SD, insertion: 45, type: kskr(KLT + KL.tt + 45), label: 'clamping batten + spacer batten–rafter' });
    }
    const top = zt(-(KL.tt + KLT)) - 2;
    b.block({ name: 'Spacer batten', section: KL.between, rip: 20, ripCuts: 1, min: [x - 10, -KL.tt, 0], max: [x + 10, 0, top] });
    b.block({ name: 'Clamping batten', section: KL.lath, min: [x - 22.5, -KL.tt - KLT, 0], max: [x + 22.5, -KL.tt, top], remark: 'EPDM strip underneath' });
    metres += top / 1000;
    for (let z = 150; z < top - 100; z += 450) b.screw({ pos: [x, -KL.tt - KLT, z], dir: [0, 1, 0], through: KLT + KL.tt, receive: SW, insertion: 45, type: kskr(KLT + KL.tt + 45), label: 'clamping batten + spacer batten–stud' });
  }
  b.article('sealStrip', Math.ceil((metres * 2) / 6), `EPDM strip under the clamping battens (2 strips, ${metres.toFixed(1)} m slat)`);
  void Lv;
}

/** Footings and angle anchors under the front studs, the door studs and the end walls. */
function footings(c, ends) {
  const { b, L, B, xs, dl, dr } = c;
  const spots = [];
  for (const x of xs) spots.push({ pos: [x + 22.5, SW, T], n: [0, 1, 0], at: [x + 22.5, SW / 2 + 50] });
  for (const w of ends) {
    const xi = w.x0 ? L - SW : SW, d = w.x0 ? -1 : 1, door = (y) => w.withDoor && (Math.abs(y - (dl - T)) < 1 || Math.abs(y - dr) < 1);
    let last = SW / 2;
    w.ys.forEach((y, i) => {
      if (y < SW + 1 || (y > B - T - 1 && !w.withDoor)) return;
      const next = i + 1 < w.ys.length ? w.ys[i + 1] : B;
      if (!door(y) && next - last <= 1200) return;
      if (y > B - T - 1) return;
      spots.push({ pos: [xi, y + 22.5, T], n: [d, 0, 0], at: [(w.x0 ? L - SW / 2 : SW / 2) + d * 50, y + 22.5] });
      last = y;
    });
  }
  for (const s of spots) {
    b.hardware({ id: 'footingAnchor40', pos: s.pos, n: s.n, as: [0, 0, 1], size: [90, 40, 2.5], label: 'anchor on footing', explanation: 'angle anchor on the inside of stud and sole plate: 4 anchor screws 5 × 35 in the wood, 1 concrete screw 10 × 80 in the footing' });
    const poly = Array.from({ length: 8 }, (_, q) => [s.at[0] + 100 * Math.cos((q + 0.5) * Math.PI / 4), s.at[1] + 100 * Math.sin((q + 0.5) * Math.PI / 4), 0]);
    b.cladding({ name: 'Concrete footing (top, rest in the ground)', poly, n: [0, 0, -1], as: [1, 0, 0], t: 100, colour: '#a7a9ab', kg: 0 });
  }
  b.article('concreteFooting', spots.length, `${spots.length} footings ø200 under the front studs and the end walls, to below frost depth`);
  b.article('concreteScrew', spots.length, 'one per angle anchor in the footing (pre-drill hole Ø8)');
  b.article('anchorBolt', Math.ceil((4 * spots.length) / 100), `${4 * spots.length} pieces: 4 per angle anchor`);
  return spots.length;
}

function strength(c) {
  const { b, p, H, S, SD, ca, sD, qp, span, spacing } = c, q = ((sD * ca + GD) * ca * spacing) / 1000;
  b.bending({ name: `Rafter ${S.replace('x', ' × ')} every ${Math.round(spacing)} mm (snow ${sD.toFixed(2)} kN/m² on the roof)`, L: span, t: SD, w: T, P: 0.625 * q * span, grade: 'C24', duration: 'medium', serviceClass: 2, consequence: 'high' });
  b.bending({ name: `Front stud for wind (qp ${qp.toFixed(2)} kN/m²)`, L: H - 90, t: SW, w: T, P: 0.625 * ((qp * CP.wall * spacing) / 1000) * (H - 90), grade: 'C24', serviceClass: 2, consequence: 'high' });
  b.bending({ name: 'End wall stud for wind', L: c.zu(c.dl) - 90, t: SW, w: T, P: 0.625 * ((qp * CP.wall * 600) / 1000) * (c.zu(c.dl) - 90), grade: 'C24', serviceClass: 2, consequence: 'high' });
  void p;
}

function report(c, r, l, nFooting, m2) {
  const { p, b, L, B, H, zt, mu, sD, loadSheet, spacing, k, S, dr, dl, z1, zu } = c;
  const floor = (L * B) / 1e6, windowM2 = (r.count * r.Lv * (spacing - 4)) / 1e6, top = zt(B) + SHEET + 30;
  const up = uplift({ qp: c.qp, cp: CP.roof, area: floor, g: 0.15 });
  b.infoLine('Outside dimension (W × D × H)', `${Math.round(L + 2 * SHEET)} × ${B + OVF} × ${Math.round(top)} mm; front wall ${H} mm`);
  b.infoLine('Rafters', `${c.xs.length} × ${S.replace('x', ' × ')} every ${Math.round(spacing)} mm (${k === 1 ? 'a whole' : 'a half'} multiwall sheet of 1050 per bay)`);
  b.infoLine('Snow on the roof', `${sD.toFixed(2)} kN/m² (shape factor ${mu.toFixed(1)}); the sheet carries ± ${sheetAllowed(spacing - T).toFixed(2)} kN/m², required ${loadSheet.toFixed(2)} kN/m²`);
  b.infoLine('Ledger on the wall', `${l.count} screws 10 × 140, every ${l.step} mm: about ${l.perM.toFixed(1)} kN per metre`);
  b.infoLine('Door', `${p.doorWidth} × ${Math.round(z1 - 55)} mm in the ${c.doorEnd ? 'right' : 'left'} end wall`);
  b.infoLine('Opening windows', r.count ? `${r.count} × ${Math.round(spacing - 4)} × ${r.Lv} mm (${windowM2.toFixed(1)} m² = ${Math.round((windowM2 / floor) * 100)} % of the floor), ${p.opener === 'automatic' ? 'automatic openers' : 'casement stays'}` : 'none');
  b.infoLine('Footings', `${nFooting} footings ø200, base at least ${footingSide((sD * floor) / 2 / Math.max(2, c.xs.length))} mm square on firm ground; wind lifts ${up.toFixed(1)} kN`);
  if (r.count && windowM2 / floor < 0.1) b.message('info', `Ventilation: the opening windows together are ${Math.round((windowM2 / floor) * 100)} % of the floor area. For a cool greenhouse in summer ± 15–20 % is common (windows + doors open).`);
  if (!r.count) b.message('info', 'Without roof windows a greenhouse against a sunny wall gets very hot: keep the door open in summer.');
  if (p.houseRoof === 'guard') b.message('info', 'Snow sliding from the house roof breaks a roof of multiwall sheet: snow guards (snörasskydd) on the house roof over the whole length of the greenhouse, fixed in its rafters or battens, are part of this design.', 'snow.slide');
  if (p.houseRoof === 'open') b.message('warning', 'Snow sliding from the house roof hits this greenhouse: the load is an estimate and a falling slab or ice can still go through the sheet. Fit snow guards (snörasskydd) on the house roof.', 'snow.slide');
  b.message('info', 'House wall: fix the ledger in load-bearing studs or in masonry, never only in the cladding; on wooden cladding put the screws through into the studs. The flashing goes behind the cladding, so no water runs behind the ledger. Keep vents, windows and escape routes of the house free, and no heat source in the greenhouse against the wooden wall.');
  b.message('info', 'Polycarbonate sheet: UV side facing out, channels in the direction of fall (vertical); seal the top with anti-dust tape, the bottom with perforated tape. Pre-drill holes 2 mm larger.');
  reportPermit(b, { m2: floor, ridge: top, extension: true });
  b.size('front', [0, 0, 0], [L, 0, 0], 'h', 'lower', 0);
  b.size('front', [0, 0, 0], [0, 0, H], 'v', 'left', 0);
  b.size('side', [0, 0, 0], [0, B, 0], 'h', 'lower', 0);
  b.size('side', [0, 0, 0], [0, 0, zt(0)], 'v', 'left', 0);
  b.size('side', [0, B, 0], [0, B, zt(B)], 'v', 'right', 0);
  b.size('side', [0, dl, 55], [0, dr, 55], 'h', 'lower', 1);
  for (let i = 1; i < c.xs.length; i++) b.size('upper', [c.cs[i - 1], -150, 0], [c.cs[i], -150, 0], 'h', 'lower', 0);
  b.text('side', [0, B * 0.4, zu(B * 0.4) + 300], `${p.pitch}°`);
  b.step('Check the wall: find the studs or the masonry, and whether pipes or cables run there. Draw the level line of the ledger and set out the front footings square to it.');
  b.step('Cast the footings to below frost depth, tops level.');
  b.step('Make the front wall flat on the ground with its braces, and the end walls. Rip the top of the ledger and screw it to the house, level.');
  b.step('Stand up the front wall and the end walls on their footings with a damp-proof strip, anchor them and screw the corners.');
  b.step('Lay the rafters on front rail and ledger, screw them down, screw the end studs to the end rafters and fit the eaves rails.');
  if (r.count) b.step(`Opening windows: put the trimmer rails between the rafters, the fixed head rail above them, and make the window frame 45 × 45 with multiwall sheet. Hang the window with two window hinges on the head rail and fit the ${p.opener === 'automatic' ? 'automatic opener.' : 'casement stay.'}`);
  b.step('Clad the walls and roof with the sheets, U-profile and tape on the edges; clamp every seam with spacer and clamping batten over an EPDM strip. Fit the flashing against the house.');
  b.step('Make the door: frame 45 × 70 with Z-braces, multiwall sheet on it; hang it with three hinges and fit the handle and hasp.');
  void m2; void template;
}

export default {
  id: 'leanToGreenhouse', name: 'Lean-to greenhouse against a wall', sv: 'Väggväxthus', category: 'Kitchen garden', outside: true,
  description: 'Greenhouse against the house wall with a timber frame and 16 mm polycarbonate multiwall sheet: ledger on the wall, low front wall, a door in one end and opening windows high in the roof. Calculated for snow from the house roof above.',
  parameters: [
    number('length', 'Length along the wall', greenhouseLength(2), greenhouseLength(5), greenhouseLength(3), { step: PB + SEAM, hint: `in whole polycarbonate sheets of ${PB} wide (joint on a rafter): ${PB + SEAM} mm per sheet` }),
    number('depth', 'Depth from the wall', 1400, 2400, 1800),
    number('frontHeight', 'Front height (top of top plate)', 1700, 2100, 1850),
    { id: 'pitch', label: 'Roof pitch', group: 'Dimensions', type: 'number', unit: '°', min: 20, max: 40, step: 1, defaultValue: 25 },
    { id: 'doorSide', label: 'Door in', group: 'Door and windows', type: 'choice', defaultValue: 'left', options: [{ value: 'left', label: 'left end wall' }, { value: 'right', label: 'right end wall' }] },
    { id: 'doorWidth', label: 'Door leaf width', group: 'Door and windows', type: 'number', unit: 'mm', min: 600, max: 900, step: 10, defaultValue: 750 },
    { id: 'windows', label: 'Opening windows in the roof', group: 'Door and windows', type: 'number', min: 0, max: 3, step: 1, defaultValue: 2 },
    { id: 'windowLength', label: 'Opening window length (along the roof)', group: 'Door and windows', type: 'number', unit: 'mm', min: 500, max: 1000, step: 10, defaultValue: 700, isVisible: (p) => p.windows > 0 },
    { id: 'opener', label: 'Window stay', group: 'Door and windows', type: 'choice', defaultValue: 'automatic', options: [{ value: 'automatic', label: 'automatic opener (wax cylinder)' }, { value: 'cabinHook', label: 'casement stay (by hand)' }], isVisible: (p) => p.windows > 0 },
    { id: 'houseRoof', label: 'Above the greenhouse', group: 'Load', type: 'choice', defaultValue: 'guard', options: [{ value: 'none', label: 'no roof above (gable wall)' }, { value: 'guard', label: 'eaves of the house, with snow guards' }, { value: 'open', label: 'eaves of the house, no snow guards' }] },
    number('drop', 'House roof edge above the greenhouse roof', 200, 4000, 800, { step: 100, group: 'Load', isVisible: (p) => p.houseRoof !== 'none' }),
    snowParameter(), windParameter(), speciesParameter(MAT, 'douglas'), fixMatParameter('stainless_a2'), finishParameter('none'),
  ],
  groups: (p) => MAT[p.material].groups,
  build(p, b) {
    const c = layout(p, b);
    frontWall(c);
    const l = ledger(c), ends = [endWall(c, 0), endWall(c, 1)];
    rafters(c, ends);
    const r = windows(c);
    greenhouseDoor(b, { xOutside: c.doorEnd ? c.L : 0, nx: c.doorEnd ? 1 : -1, dl: c.dl, doorTop: p.doorWidth, z0: 55, z1: c.z1, name: 'Greenhouse door', cladding: { name: 'Multiwall sheet door', wording: 'polycarbonate sheet 16 mm', t: SHEET, colour: '#d9ecf2', seeThrough: 0.35 } });
    const m2 = sheets(c, r);
    battens(c, r);
    const nFooting = footings(c, ends);
    strength(c);
    report(c, r, l, nFooting, m2);
  },
};
