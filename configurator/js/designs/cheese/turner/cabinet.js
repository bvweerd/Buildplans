// The cabinet round the rotor: a floor on a leg frame, side walls that carry the bearings (timber on timber down to the floor),
// a rear wall and a roof. Cooled: foam between the studs and a smooth lining; in a cellar: boards with gaps for air.
import { axes, distribution, layer, panel, slantedScrew } from '../../../blocks/basis.js';
import { legFrame } from '../../../blocks/legFrame.js';
import { boxShape } from '../../../blocks/roundShape.js';
import { climateHardware, driveHardware } from './drive.js';
import { MOTOR_DROP, PIR, R45 } from './sizes.js';

const S6 = 'structuralScrew6', S5 = 'structuralScrew5';
const FOAM = '#e8d9a0', LINING = '#f4f6f7';

export function cabinet(k) {
  const { b, s } = k, yc = (s.y0 + s.y1) / 2, X = s.Xi + R45, Y = (s.y1 - s.y0) / 2;
  b.begin('Stand', 'four legs with a ring of rails at the top and one low down');
  legFrame(axes(b, { o: [0, yc, 0] }), { X, Y, top: s.Zb, rails: [{ name: 'Top', z: s.Zb - 95, h: 95 }, { name: 'Low', z: 90, h: 70 }], remark: 'treat the foot with end-grain preservative; the floor of a cellar gets wet' });
  b.end();
  // floor boards from front to rear; their screws end up under the walls
  const F = axes(b, { u: [0, 1, 0], v: [-1, 0, 0] });
  k.floor = layer(F, { name: 'Floor board', size: '22x120', s: [s.y0, s.y1], r: [-X, X], surface: s.Zb, gap: 2, distribution: 'equal', fastening: 'outside', filter: /rail/, label: 'floor board–rail' }).distribution;
  for (const e of [-1, 1]) sideWall(k, e);
  rearWall(k);
  front(k);
  b.begin('Roof', 'boards from front to rear, screwed from below through the top plates');
  layer(F, { name: 'Roof board', size: '22x120', s: [s.y0 - 82, s.y1 + 32], r: [-s.Xo - 12, s.Xo + 12], surface: s.Zt, gap: 2, distribution: 'equal', filter: /Top plate \(rear\)|header/, visible: 'upper', label: 'roof board–top plate' });
  // the outer boards also on the side plates, between the posts
  for (const e of [-1, 1]) for (const f of [0.3, 0.5, 0.7]) b.screw({ pos: [e * (s.Xi + 30), s.y0 + f * (s.y1 - s.y0), s.Zt - R45], dir: [0, 0, 1], through: R45, receive: 22, insertion: 15, type: S5, label: 'side top plate–roof board (from below)' });
  b.end();
  if (k.cooled) insulation(k);
}

/** Side wall e (−1 left, 1 right with the drive): the bearing rail stands on jacks beside the posts. */
function sideWall(k, e) {
  const { b, s, gap } = k, A = axes(b, { o: [e * s.Xi, 0, 0], u: [0, 1, 0], v: [e, 0, 0] });
  const zp = s.Zd + R45, zq = s.Zt - R45, zb = s.Za - 72.5, u0 = s.y0, u1 = s.y1, W = 70;
  b.begin(e < 0 ? 'Side wall' : 'Drive side wall', 'plates, posts and the bearing rail on jacks; boards screwed on from inside');
  A.block('Bottom plate', '45x45', [u0, 0, s.Zd], [u1, R45, zp]);
  A.block('Side top plate', '45x45', [u0, 0, zq], [u1, R45, s.Zt]);
  for (const d of [0, 1]) {
    const a = d ? u1 - W : u0, sg = d ? -1 : 1, jack = d ? a - R45 : a + W;
    A.block('Cabinet post', '45x70', [a, 0, zp], [a + W, R45, zq]);
    for (const du of [20, 50]) {
      A.screw([a + du, 22.5, s.Zd], [0, 0, 1], { through: R45, receive: 300, insertion: 55, type: S5, label: 'bottom plate–post (from below)' });
      A.screw([a + du, 22.5, s.Zt], [0, 0, -1], { through: R45, receive: 300, insertion: 55, type: S5, label: 'top plate–post (from above)' });
    }
    A.block('Jack under the bearing rail', '45x45', [jack, 0, zp], [jack + R45, R45, zb], { remark: 'carries the rotor: cut it to a tight fit' });
    const inner = d ? jack : jack + R45;
    for (const f of [0.12, 0.88]) A.screw([inner, 22.5, zp + f * (zb - zp)], [0, -sg, 0].map((_, i) => (i === 0 ? -sg : 0)), { through: R45, receive: W, insertion: 45, type: S5, label: 'jack–post' });
    for (const dz of [35, 110]) A.screw([d ? u1 : u0, 22.5, zb + dz], [sg, 0, 0], { through: W, receive: 300, insertion: 50, type: S6, label: 'post–bearing rail' });
    if (e > 0) for (const dz of [-40, 40]) A.screw([d ? jack + R45 : jack, 22.5, s.Za - MOTOR_DROP + dz], [sg, 0, 0], { through: R45, receive: 300, insertion: 55, type: S5, label: 'jack–motor rail (before the jack is fixed)' });
  }
  A.block('Bearing rail', '45x145', [u0 + W, 0, zb], [u1 - W, R45, zb + 145], { remark: 'rests on the two jacks' });
  if (e > 0) {
    const a = u0 + W + R45, c = u1 - W - R45, z = s.Za - MOTOR_DROP;
    // it stays below the bearing rail
    A.block('Motor rail', '45x95', [a, 0, z - 47.5], [c, R45, z + 47.5], { remark: 'behind the motor' });
    stops(k, A);
  }
  b.hardware({ id: 'flangeBearing25', pos: A.p(0, 0, s.Za), n: [-e, 0, 0], as: [0, 1, 0], size: [130, 68, 34], label: 'flange bearing 25 mm', explanation: 'on the inside of the bearing rail; food-grade grease', colour: '#5c6469' });
  k.sideBoards = distribution(u0, u1 + 22, 95, gap, 'equal');
  panel(A, { name: 'Side board', size: '22x95', s: [s.Zb, s.Zt], r: [u0, u1 + 22], surface: R45, direction: 'upright', distribution: 'equal', gap, visible: 'front', filter: /plate|rail/, label: 'side board' });
  b.hole({ pos: A.p(0, 0, s.Za), dir: [e, 0, 0], d: 32, L: e > 0 ? R45 + 22 : R45, label: 'hole for the shaft' });
  if (e > 0) driveHardware(k);
  b.end();
}

/** Two stop blocks on the bearing rail: the pin on the rotor ends its half turn against them; a limit switch on each. */
function stops({ b, s }, A) {
  for (const d of [-1, 1]) {
    const u = d > 0 ? s.yr : -s.yr - R45, z0 = s.Za + 24.5;
    A.part('Stop block', '45x70', [[u, 0, z0], [u, -70, z0], [u, -70, z0 + 47], [u, 0, z0 + 47]], [1, 0, 0], [0, 0, 1], { remark: 'grain upright; 2 mm of rubber under it' });
    for (const [du, dz] of [[14, 12], [31, 35]]) A.screw([u + du, R45, z0 + dz], [0, -1, 0], { through: R45, receive: 70, insertion: 45, type: S5, label: 'bearing rail–stop block (from outside, + glue)' });
    b.glue(1);
    b.hardware({ id: 'limitSwitch', pos: A.p(d > 0 ? u + R45 : u, -45, z0 + 24), n: [0, d, 0], as: [0, 0, 1], size: [40, 30, 18], label: 'limit switch', explanation: 'one per end position; its roller touches the pin 2 mm before the stop', colour: '#2f5d8a' });
  }
}

function rearWall(k) {
  const { b, s, gap } = k;
  const A = axes(b, { o: [0, s.Yi, 0] }), zp = s.Zd + R45, zq = s.Zt - R45;
  b.begin('Rear wall', 'plates and studs between the side walls; boards screwed on from behind');
  for (const [name, z] of /** @type {[string, number][]} */ ([['Bottom plate (rear)', s.Zd], ['Top plate (rear)', zq]])) {
    A.block(name, '45x45', [-s.Xi, 0, z], [s.Xi, R45, z + R45]);
    for (const e of [-1, 1]) for (const dz of [12, 33]) slantedScrew(A, [e * s.Xi, 0, z + dz], e, 1, 'rear plate–side wall');
  }
  const n = Math.max(1, Math.ceil((2 * s.Xi) / 600) - 1);
  for (let i = 1; i <= n; i++) {
    const x = -s.Xi + (i * 2 * s.Xi) / (n + 1);
    A.block('Rear stud', '45x45', [x - 22.5, 0, zp], [x + 22.5, R45, zq]);
    for (const [z, d] of [[s.Zd, 1], [s.Zt, -1]]) for (const du of [-10, 10]) A.screw([x + du, 22.5, z], [0, 0, d], { through: R45, receive: 300, insertion: 45, type: S5, label: 'plate–stud' });
  }
  const X = s.Xi + R45;
  panel(A, { name: 'Rear board', size: '22x95', s: [-X, X], r: [s.Zb, s.Zt], surface: R45, distribution: 'equal', gap, fastening: 'rear', filter: /stud|post|plate/, label: 'rear board', pairFrom: 30 });
  climateHardware(k);
  b.end();
  fixPlate(k, s.Yi + 22.5, 'rear plate–floor');
  for (const e of [-1, 1]) for (let i = 0; i < 3; i++) b.screw({ pos: [e * (s.Xi + 22.5), s.y0 + 120 + (i * (s.y1 - s.y0 - 240)) / 2, s.Zd + R45], dir: [0, 0, -1], through: R45, receive: 22 + 90, insertion: 65, type: S5, label: 'bottom plate–floor' });
}

/** Screws down through a bottom plate along x into the rail under the floor, in the middle of every second floor board. */
function fixPlate({ b, s, floor }, y, label) {
  const xs = floor.map((q) => -(q.a0 + q.a1) / 2).filter((x) => Math.abs(x) < s.Xi - 30);
  xs.forEach((x, i) => { if (i % 2 && i < xs.length - 1) return; b.screw({ pos: [x, y, s.Zd + R45], dir: [0, 0, -1], through: R45, receive: 22 + 90, insertion: 65, type: S5, label }); });
}

/** Sill and header between the side walls; the doors close against them. */
function front(k) {
  const { b, s } = k;
  for (const [name, z] of /** @type {[string, number][]} */ ([['Door sill', s.Zd], ['Door header', s.Zt - R45]])) {
    b.block({ name, section: '45x45', min: [-s.Xi, s.y0, z], max: [s.Xi, s.y0 + R45, z + R45] });
    for (const e of [-1, 1]) for (const dz of [12, 33]) slantedScrew(axes(b), [e * s.Xi, s.y0 + R45, z + dz], e, -1, 'sill or header–side wall');
  }
  fixPlate(k, s.y0 + 22.5, 'door sill–floor');
}

/** Foam between the timber and the lining on the inside (display); quantities for the shopping list. */
function insulation({ b, s }) {
  const zp = s.Zd + R45, zq = s.Zt - R45, zb = s.Za - 72.5, x = (e, a, c) => [Math.min(e * a, e * c), Math.max(e * a, e * c)];
  const foam = (lo, hi) => { if (hi.every((v, i) => v - lo[i] > 20)) boxShape(b, 'PIR insulation', lo, hi, FOAM); };
  for (const e of [-1, 1]) {
    const [x0, x1] = x(e, s.Xi + R45 - PIR, s.Xi + R45), ya = s.y0 + 70, yc = s.y1 - 70;
    if (e < 0) foam([x0, ya + R45, zp], [x1, yc - R45, zb]);
    else { foam([x0, ya + R45, zp], [x1, yc - R45, s.Za - MOTOR_DROP - 47.5]); foam([x0, ya + R45, s.Za - MOTOR_DROP + 47.5], [x1, yc - R45, zb]); }
    foam([x0, ya, zb + 145], [x1, yc, zq]);
  }
  const n = Math.max(1, Math.ceil((2 * s.Xi) / 600) - 1), w = (2 * s.Xi) / (n + 1);
  for (let i = 0; i <= n; i++) foam([-s.Xi + i * w + (i ? 22.5 : 0), s.Yi + R45 - PIR, zp], [-s.Xi + (i + 1) * w - (i < n ? 22.5 : 0), s.Yi + R45, zq]);
  foam([-s.Xi, s.y0 + R45, s.Zt - PIR], [s.Xi, s.Yi, s.Zt]);
  boxShape(b, 'Lining (rear)', [-s.Xi, s.Yi - 3, zp], [s.Xi, s.Yi, zq], LINING);
  boxShape(b, 'Lining (floor)', [-s.Xi, s.y0 + R45, s.Zd], [s.Xi, s.Yi, s.Zd + 3], LINING);
}
