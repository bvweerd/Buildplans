// Walk-in chicken run beside a hen house: four frames of treated 45 × 70 with braces, rafters and purlins with a roof of
// profiled sheet or mesh, welded mesh all round, a strip of mesh flat on the ground against digging, a door for a person and a
// low mesh passage to the run under the haystack chicken coop (design henHouse).
// Axes: x = length, from the hen house (near end, x = 0) to the door (x = length); y = width, the roof falls to the rear (+y);
// z = 0 is the ground, the frames stand on footings that are 50 mm proud.
// Sources: Commission implementing regulation (EU) 2020/464 (organic laying hens: at least 4 m² outdoor run per hen) as a
// guide for room; welded mesh, a ground apron and latches a fox cannot lift are the usual advice against predators.
import { axes, bevelledSurface } from '../blocks/basis.js';
import { brace } from '../blocks/brace.js';
import { framedPanelDoor } from '../blocks/door.js';
import { finishParameter, fixMatParameter, number, snowParameter, windParameter, WIND_QP } from '../blocks/parameters.js';
import { studs } from '../blocks/smallWall.js';
import { rad, norm } from '../core/geo.js';
import { bendingStrength } from '../core/strength.js';
import { template } from '../language.js';

const RAFTERS = [145, 170, 195], SLOPE = 8, Z0 = 50, S = 45, DEEP = 70, PH = 70, DOOR = 800, DOOR_TOP = 1800, PASS = 150, PASS_TOP = 405;
const WOOD = { groups: ['pressureTreated'] };

export default {
  id: 'chickenRun', name: 'Walk-in chicken run', sv: 'Hönsgård med tak', category: 'Animals', outside: true,
  description: 'Chicken run you can walk into, beside a hen house: braced frames with welded mesh, a roof of profiled sheet or mesh, a strip of mesh on the ground against foxes, a door with a latch and a low passage to the haystack chicken coop.',
  parameters: [
    number('length', 'Length (away from the hen house)', 2000, 4800, 3600, { step: 100 }),
    number('width', 'Width', 1500, 2400, 1800, { step: 50 }),
    number('height', 'Height under the roof at the low side', 1850, 2100, 1900),
    { id: 'roof', label: 'Roof', group: 'Roof', type: 'choice', defaultValue: 'sheet', options: [{ value: 'sheet', label: 'profiled sheet: dry run' }, { value: 'mesh', label: 'welded mesh: light and open' }] },
    { id: 'passage', label: 'Passage to the haystack chicken coop', group: 'Fittings', type: 'tick', defaultValue: true },
    number('overhang', 'Roof overhang of the hen house', 150, 300, 200, { group: 'Fittings', isVisible: (p) => p.passage, hint: 'the setting of the same name in the haystack chicken coop' }),
    fixMatParameter('hotDipGalvanised'),
    snowParameter('3.0'), windParameter(),
    finishParameter('none'),
  ],
  groups: () => ['pressureTreated'],
  build(p, b) {
    const L = p.length, h = p.width / 2, ta = Math.tan(rad(SLOPE)), ca = Math.cos(rad(SLOPE)), sa = Math.sin(rad(SLOPE));
    const zr = (y) => Z0 + p.height + (h - y) * ta;               // underside of the rafters = top of the wall rails
    const heavy = Number(p.snow) >= 4.5;                          // closer rafters and purlins in heavy snow
    const xs = studs(0, L, heavy ? (Number(p.snow) >= 5 ? 550 : 700) : 1000);
    const q = Number(p.snow) * 0.8 + 0.2;                         // snow on the roof (shape factor 0.8) + own weight, kN/m²
    // the lowest rafter that carries the roof
    const span = p.width - DEEP, bay = xs[1] - xs[0];
    const stress = (rh) => (1.5 * q * 1e-3 * bay * span * span * 6 * 1.25) / (8 * S * rh * rh);   // as b.bending does, from the same point load
    const RH = RAFTERS.find((rh) => stress(rh) <= bendingStrength({ t: rh, w: S, duration: 'medium', serviceClass: 3, outdoor: true })) ?? RAFTERS.at(-1);
    const k = { b, p, L, h, ta, ca, sa, zr, xs, q, RH, purlinMax: heavy ? 450 : 600, zn: Z0 + 950, hv: RH / ca };
    longWall(k, -1); longWall(k, 1); endWall(k, 0); endWall(k, 1); door(k); if (p.passage) passage(k); roof(k); netting(k); report(k);
  },
};

/** Two screws through a stud into the end of a rail or brace that butts against it. */
function butt(b, pos, dir, receive, label, dy = [-12, 12], through = S, insertion = 55) {
  for (const d of dy) b.screw({ pos: [pos[0], pos[1] + d, pos[2]], dir, through, receive, insertion, type: 'structuralScrew5', label });
}

/** Front (side = −1) or rear (+1) wall: bottom rail, studs under the rafters, top rail planed to the slope, rails and braces. */
function longWall(k, side) {
  const { b, L, h, xs, zr, zn } = k;
  const y0 = side < 0 ? -h : h - DEEP, yc = y0 + DEEP / 2, high = zr(y0), zb = high - S;      // bottom of the top rail
  k[side < 0 ? 'zbFront' : 'zbRear'] = zb;
  b.begin(side < 0 ? 'Front wall' : 'Rear wall', 'bottom rail, studs, a rail halfway, a top rail planed to the roof slope and braces in the end bays');
  b.block({ name: 'Bottom rail', section: '45x70', ...WOOD, min: [0, y0, Z0], max: [L, y0 + DEEP, Z0 + S] });
  xs.forEach((x) => {
    b.block({ name: 'Stud', section: '45x70', ...WOOD, min: [x, y0, Z0 + S], max: [x + S, y0 + DEEP, zb] });
    for (const d of [-18, 18]) b.screw({ pos: [x + S / 2, yc + d, Z0], dir: [0, 0, 1], through: S, receive: 300, insertion: 55, type: 'structuralScrew5', label: 'bottom rail–stud (from below)' });
  });
  const down = zr(y0) - zr(y0 + DEEP);
  b.part({ name: 'Top rail', section: '45x70', ...WOOD, poly: [[0, y0, zb], [L, y0, zb], [L, y0 + DEEP, zb], [0, y0 + DEEP, zb]].map(([x, y]) => [x, y, zb]), n: [0, 0, 1], as: [1, 0, 0], length: L,
    translate: [0, 1, 2, 3].map((i) => [0, 0, i >= 2 ? -down : 0]), remark: 'top planed to the slope of the roof' });
  // the wind lifts the roof: screws at an angle from the stud's face into the rail (screws into end grain do not hold a pull)
  for (const x of xs) for (const dx of [11, S - 11]) b.screw({ pos: [x + dx, side < 0 ? y0 + DEEP : y0, zb - 35], dir: norm([0, side, 1]), through: 50, receive: 60, insertion: 40, type: 'structuralScrew5', label: 'stud–top rail (at an angle)' });
  for (const x of xs) for (const d of [-16, 16]) b.screw({ pos: [x + S / 2, yc + d, zr(yc + d) - 1], dir: [0, 0, -1], through: zr(yc + d) - 1 - zb, receive: 300, insertion: 55, type: 'structuralScrew5', label: 'top rail–stud (from above)' });
  const A = axes(b, { o: [0, side < 0 ? -h : h, 0], u: [1, 0, 0], v: [0, -side, 0] });
  xs.slice(1).forEach((x1, i) => {
    const a = xs[i] + S, z = zn + (i % 2) * S, last = i === xs.length - 2;
    b.block({ name: 'Wall rail', section: '45x70', ...WOOD, min: [a, y0, z], max: [x1, y0 + DEEP, z + S] });
    butt(b, [a - S, yc, z + S / 2], [1, 0, 0], x1 - a, 'stud–wall rail');
    butt(b, [x1 + S, yc, z + S / 2], [-1, 0, 0], x1 - a, 'stud–wall rail');
    if (i === 0 || last) braces(k, A, i === 0 ? [a, x1] : [x1, a], z, zb);
  });
  anchors(k, side);
  b.end();
}

/** Two braces in one bay, from the outer stud below to the inner stud at the rail, and back up to the top. */
function braces(k, A, [outer, inner], z, zTop) {
  const { b } = k, w = S;
  for (const [u0, z0, u1, z1] of [[outer, Z0 + S, inner, z], [inner, z + S, outer, zTop]]) {
    brace(A, { name: 'Wall brace', size: '45x45', u0, v0: z0, u1, v1: z1, surface: 0, extra: WOOD });
    const phi = Math.atan2(z1 - z0, Math.abs(u1 - u0)), dz = (w / 4) / Math.cos(phi) + 4;
    for (const [u, zz, to] of [[u0, z0 + dz, Math.sign(u1 - u0)], [u1, z1 - dz, Math.sign(u0 - u1)]]) {
      butt(b, A.p(u - to * S, S / 2, zz), A.d(to, 0, 0), 40, 'stud–brace', [-10, 10], S, 30);
    }
  }
}

/** End wall at the hen house (0) or with the door (1): bottom rail, two studs round the opening, header, rails and braces. */
function endWall(k, far) {
  const { b, p, L, h, zr, zn } = k;
  const x0 = far ? L - DEEP : 0, xm = x0 + DEEP / 2, inner = h - DEEP;
  const half = far ? DOOR / 2 : PASS, head = far ? Z0 + DOOR_TOP : Z0 + PASS_TOP + S;
  const opening = far || p.passage;
  b.begin(far ? 'Far end wall' : 'Near end wall', far ? 'studs and a header round the door opening, rails and braces beside it' : 'studs round the passage opening, rails and braces beside it');
  b.block({ name: 'Bottom rail', section: '45x70', ...WOOD, min: [x0, -inner, Z0], max: [x0 + DEEP, inner, Z0 + S] });
  for (const s of [-1, 1]) butt(b, [xm, s * h, Z0 + S / 2], [0, -s, 0], 300, 'long wall–end rail', [0], DEEP);
  for (const s of [-1, 1]) {
    const ya = s < 0 ? -half - S : half, rise = zr(ya + S) - zr(ya);
    b.part({ name: far ? 'Door stud' : 'End stud', section: '45x70', ...WOOD, poly: [[x0, ya, Z0 + S], [x0 + DEEP, ya, Z0 + S], [x0 + DEEP, ya, zr(ya)], [x0, ya, zr(ya)]], n: [0, 1, 0], as: [0, 0, 1], length: zr(ya) - Z0 - S,
      translate: [[0, 0, 0], [0, 0, 0], [0, 0, rise], [0, 0, rise]], remark: 'top cut under the rafter' });
    for (const d of [-18, 18]) b.screw({ pos: [xm + d, ya + S / 2, Z0], dir: [0, 0, 1], through: S, receive: 300, insertion: 55, type: 'structuralScrew5', label: 'end rail–stud (from below)' });
    // halfway rail and brace between the long wall and the stud
    const bay = inner - half - S;
    if (bay < 120) continue;
    const a = s < 0 ? -inner : half + S, c = a + bay;
    b.block({ name: 'End wall rail', section: '45x70', ...WOOD, min: [x0, a, zn], max: [x0 + DEEP, c, zn + S] });
    butt(b, [xm, s * h, zn + S / 2], [0, -s, 0], bay, 'long wall–end wall rail', [0], DEEP);
    for (const d of [-20, 20]) b.screw({ pos: [xm + d, s * half, zn + S / 2], dir: [0, s, 0], through: S, receive: bay, insertion: 55, type: 'structuralScrew5', label: 'stud–end wall rail' });
  }
  if (opening) {
    b.block({ name: 'Header', section: '45x70', ...WOOD, min: [x0, -half, head], max: [x0 + DEEP, half, head + S] });
    for (const s of [-1, 1]) for (const d of [-20, 20]) b.screw({ pos: [xm + d, s * (half + S), head + S / 2], dir: [0, -s, 0], through: S, receive: 2 * half, insertion: 55, type: 'structuralScrew5', label: 'stud–header' });
  }
  b.end();
}

/** Door for a person: braced frame of 45 × 70 with mesh, hung outside the door studs. */
function door(k) {
  const { b, L } = k;
  const A = axes(b, { o: [L + S, 0, 0], u: [0, 1, 0], v: [-1, 0, 0] });
  const u0 = -DOOR / 2 - 30, u1 = DOOR / 2 + 30, z0 = Z0 + 5, z1 = Z0 + DOOR_TOP + 30;
  b.begin('Door', 'braced frame with mesh on the outside, over the door studs, which are its stop');
  const { rails } = framedPanelDoor(A, { u0, u1, z0, z1, v: 0, size: '45x70' });
  for (const [r0, r1] of rails) b.hardware({ id: 'teeHinge', pos: A.p(u0 + 150, 0, (r0 + r1) / 2), n: [1, 0, 0], as: [0, 1, 0], hingeAxis: [0, 0, 1], pin: A.p(u0, 0, (r0 + r1) / 2), size: [300, 40, 3], label: 'T-hinge', explanation: 'door: short leaf round the corner onto the door stud' });
  b.hardware({ id: 'hasp', pos: A.p(u1 - 40, 0, 1100), n: [1, 0, 0], as: [0, 1, 0], size: [80, 40, 4], label: 'hasp', explanation: 'door closed with a carabiner' });
  b.hardware({ id: 'towerBolt', pos: A.p(u1 - 40, S, 1100), n: [-1, 0, 0], as: [0, 1, 0], size: [70, 30, 8], label: 'sliding bolt', explanation: 'on the inside, so the door stays shut while you are in the run' });
  b.hardware({ id: 'pullHandle', pos: A.p(u1 - 35, 0, 1000), n: [1, 0, 0], as: [0, 0, 1], size: [150, 25, 4], label: 'handle' });
  b.article('carabiner', 1, 'through the eye of the hasp: a fox or a marten does not lift it');
  b.end();
  k.door = { u0, u1, z0, z1 };
}

/** Low passage of battens with mesh, from the hen house's mesh to the end wall of the run. */
function passage(k) {
  const { b, p } = k;
  const len = p.overhang + 100 + 95;                             // past the roof overhang, to the mesh inside the posts
  b.begin('Passage', 'two side frames of battens with mesh, screwed to the end studs of the run');
  for (const s of [-1, 1]) {
    const y0 = s < 0 ? -PASS - S : PASS, ym = y0 + S / 2;
    b.block({ name: 'Passage rail', section: '45x45', ...WOOD, min: [-len, y0, Z0], max: [0, y0 + S, Z0 + S] });
    b.block({ name: 'Passage rail', section: '45x45', ...WOOD, min: [-len, y0, PASS_TOP], max: [0, y0 + S, PASS_TOP + S] });
    for (const x of [-len, -S]) {
      b.block({ name: 'Passage post', section: '45x45', ...WOOD, min: [x, y0, Z0 + S], max: [x + S, y0 + S, PASS_TOP] });
      for (const d of [-9, 9]) {
        b.screw({ pos: [x + S / 2 + d, ym, Z0], dir: [0, 0, 1], through: S, receive: 200, insertion: 50, type: 'structuralScrew5', label: 'passage rail–post' });
        b.screw({ pos: [x + S / 2 + d, ym, PASS_TOP + S], dir: [0, 0, -1], through: S, receive: 200, insertion: 50, type: 'structuralScrew5', label: 'passage rail–post' });
      }
    }
    for (const z of [Z0 + S / 2, PASS_TOP + S / 2]) for (const d of [-9, 9]) b.screw({ pos: [DEEP, ym + d, z], dir: [-1, 0, 0], through: DEEP, receive: len, insertion: 50, type: 'structuralScrew5', label: 'end stud–passage rail (from inside the run)' });
  }
  b.block({ name: 'Passage cross batten', section: '45x45', ...WOOD, min: [-len, -PASS, PASS_TOP], max: [-len + S, PASS, PASS_TOP + S] });
  for (const s of [-1, 1]) for (const d of [-9, 9]) b.screw({ pos: [-len + S / 2 + d, s * (PASS + S), PASS_TOP + S / 2], dir: [0, -s, 0], through: S, receive: 2 * PASS, insertion: 50, type: 'structuralScrew5', label: 'passage rail–cross batten' });
  for (const s of [-1, 1]) mesh(k, 'Passage mesh', [[-len, s * (PASS + S), Z0], [0, s * (PASS + S), Z0], [0, s * (PASS + S), PASS_TOP + S], [-len, s * (PASS + S), PASS_TOP + S]], [0, s, 0]);
  mesh(k, 'Passage mesh', [[-len, -PASS - S, PASS_TOP + S], [0, -PASS - S, PASS_TOP + S], [0, PASS + S, PASS_TOP + S], [-len, PASS + S, PASS_TOP + S]], [0, 0, 1]);
  b.end();
  k.len = len;
}

/** Rafters over the studs, purlins across them, and the roof sheet or mesh. */
function roof(k) {
  const { b, p, L, h, ta, ca, sa, zr, xs, hv, RH } = k;
  const front = 150, rear = 200, y0 = -h - front, y1 = h + rear;
  const near = p.passage ? 40 : 100, x0 = -near, x1 = L + 100;
  b.begin('Rafters', 'one over every pair of studs, down to the rear');
  for (const x of xs) {
    const P = (y, z) => [x, y, z];
    b.part({ name: 'Rafter', section: `45x${RH}`, ...WOOD, poly: [P(y0, zr(y0)), P(y1, zr(y1)), P(y1, zr(y1) + hv), P(y0, zr(y0) + hv)], n: [1, 0, 0], as: norm([0, 1, -ta]), length: (y1 - y0) / ca + RH * ta, angleA: SLOPE, angleB: SLOPE, remark: 'both ends plumb' });
    for (const y of [-h + DEEP / 2, h - DEEP / 2]) for (const s of [-1, 1]) b.screw({ pos: [x + (s < 0 ? 0 : S), y, zr(y) + 30], dir: norm([-s * 0.42, 0, -1]), through: 33, receive: 60, insertion: 45, type: 'structuralScrew5', label: 'rafter–top rail (at an angle)' });
  }
  b.end();
  const d = [0, ca, -sa], n = [0, sa, ca], Q = bevelledSurface([0, y0, zr(y0) + hv], d, n), len = (y1 - y0) / ca;
  const count = Math.ceil((len - S) / k.purlinMax) + 1, ss = Array.from({ length: count }, (_, i) => (i * (len - S)) / (count - 1));
  b.begin('Purlins', 'across the rafters, on edge');
  for (const s of ss) {
    b.part({ name: 'Purlin', section: `45x${PH}`, ...WOOD, poly: [Q(s, x0), Q(s, x1), Q(s, x1, PH), Q(s, x0, PH)], n: d, as: [1, 0, 0], length: x1 - x0, remark: 'on edge' });
    for (const x of xs) for (const e of [1, -1]) b.screw({ pos: Q(e > 0 ? s : s + S, x + S / 2, 30), dir: norm(d.map((v, i) => v * 0.42 * e - n[i])), through: 33, receive: 80, insertion: 45, type: 'structuralScrew5', label: 'purlin–rafter (at an angle)' });
  }
  b.end();
  const m2 = ((x1 - x0) * len) / 1e6, sheet = p.roof === 'sheet';
  const poly = [Q(-30, x0 - 10, PH), Q(-30, x1 + 10, PH), Q(len + 30, x1 + 10, PH), Q(len + 30, x0 - 10, PH)];
  if (sheet) {
    b.cladding({ name: 'Profiled roof sheet', poly, n, as: [1, 0, 0], t: 20, colour: '#55595e', kg: m2 * 5 });
    b.article('roofSheet', Math.ceil(m2 * 1.15 * 10) / 10, 'on the purlins, profiles down the slope, side overlap one profile');
    b.article('roofSheetScrew', Math.ceil((m2 * 7) / 100), 'with sealing washer, through the crest into the purlins');
  } else {
    b.cladding({ name: 'Roof mesh', poly, n, as: [1, 0, 0], t: 1, colour: '#8c9196', kg: m2 * 1.2, seeThrough: 0.6, mesh: true });
    k.meshM2 = (k.meshM2 ?? 0) + m2 * 1.1;
  }
  Object.assign(k, { y0, y1, x0, x1, m2, len, Q, purlinGap: ss[1] - ss[0] });
}

function mesh(k, name, poly, n) {
  const len = (a, c) => Math.hypot(...a.map((v, i) => v - c[i]));
  const area = (len(poly[0], poly[1]) * len(poly[1], poly[2])) / 1e6;
  k.meshM2 = (k.meshM2 ?? 0) + area * 1.1;
  k.b.cladding({ name, poly: poly.map((q) => q.map((v, i) => v + n[i])), n, as: norm(poly[1].map((v, i) => v - poly[0][i])), t: 1, colour: '#8c9196', kg: area * 1.2, seeThrough: 0.6, mesh: true });
}

/** Mesh on the outside of the frames and the door, and the apron flat on the ground. */
function netting(k) {
  const { b, p, L, h, zr, door: dr } = k;
  for (const s of [-1, 1]) mesh(k, 'Wall mesh', [[0, s * h, Z0], [L, s * h, Z0], [L, s * h, zr(s * h)], [0, s * h, zr(s * h)]], [0, s, 0]);
  for (const [x, far] of [[0, 0], [L, 1]]) {
    const n = [far ? 1 : -1, 0, 0], half = far ? DOOR / 2 : p.passage ? PASS + S : 0, top = far ? dr.z1 - 30 : PASS_TOP + S;
    const piece = (ya, yc, za, zc = null) => mesh(k, 'End mesh', [[x, ya, za], [x, yc, za], [x, yc, zc ?? zr(yc)], [x, ya, zc ?? zr(ya)]], n);
    if (!half) { piece(-h, h, Z0); continue; }
    piece(-h, -half, Z0); piece(half, h, Z0); piece(-half, half, top);
  }
  mesh(k, 'Door mesh', [[L + S, dr.u0, dr.z0], [L + S, dr.u1, dr.z0], [L + S, dr.u1, dr.z1], [L + S, dr.u0, dr.z1]], [1, 0, 0]);
  eavesMesh(k);
  const R = 500;
  for (const [a, c] of [[[0, -h - R], [L + R, -h]], [[0, h], [L + R, h + R]], [[L, -h], [L + R, h]]]) mesh(k, 'Ground apron (mesh flat on the ground)', [[a[0], a[1], 1], [c[0], a[1], 1], [c[0], c[1], 1], [a[0], c[1], 1]], [0, 0, 1]);
  b.article('weldedMesh', Math.ceil(k.meshM2 * 10) / 10, 'frames, door, apron and passage, with overlaps');
  b.article('meshStaples', Math.ceil(k.meshM2 / 12), 'every 5 cm along the edges of each frame');
  b.article('meshPin', Math.ceil((2 * L + 2 * h) / 500), 'hold the apron on the ground until grass grows through it');
}

/** Close the gaps under the roof: between the rafters over the long walls, and between the purlins over the end walls. */
function eavesMesh(k) {
  const { b, L, h, zr, xs, hv, ca } = k;
  const roof = (y) => zr(y) + hv + PH / ca;                     // underside of the roof sheet or mesh
  for (const s of [-1, 1]) xs.slice(1).forEach((x1, i) => {
    const a = xs[i] + S, y = s * h;
    mesh(k, 'Eaves mesh', [[a, y, zr(y)], [x1, y, zr(y)], [x1, y, roof(y)], [a, y, roof(y)]], [0, s, 0]);
  });
  for (const [x, dir] of [[0, -1], [L, 1]]) mesh(k, 'Eaves mesh', [[x, -h, zr(-h) + hv], [x, h, zr(h) + hv], [x, h, roof(h)], [x, -h, roof(-h)]], [dir, 0, 0]);
  b.message('info', 'Under the roof: close the space between the rafters over the long walls, and between the purlins over the end walls, with strips of the same mesh stapled all round: a marten gets through a gap of a few centimetres.');
}

/**
 * A flat post iron on every stud of a long wall, over the bottom rail, cast into the footing: the wind lifts a roof. Four anchor
 * screws 5 × 35 into the stud (15 mm from its edges, at least 75 mm above its foot) carry some 4 kN in design, more than twice
 * the largest uplift this design accepts (1.8 kN per footing); a bolt through the lowest hole holds the iron in the concrete.
 */
function anchors(k, side) {
  const { b, h, xs } = k;
  for (const x of xs) b.hardware({ id: 'postIron', pos: [x + S / 2, side * h, Z0 + 105], n: [0, side, 0], as: [0, 0, 1], size: [210, 40, 8], colour: '#555', label: 'ground anchor', explanation: 'on the outside of every stud under the mesh, with 4 anchor screws in the stud at least 75 mm above its foot and a bolt through the lowest hole, 290 mm down in the concrete' });
  b.article('ironBolt', xs.length, 'one through the lowest hole of every ground anchor, in the concrete');
  if (side < 0) b.article('anchorBolt', 1, 'the ground anchors on the studs');
}

function report(k) {
  const { b, p, L, h, zr, xs, q, m2, purlinGap, x1, RH } = k;
  const span = 2 * h - DEEP, bay = xs[1] - xs[0], sheet = p.roof === 'sheet';
  const strength = { duration: 'medium', serviceClass: 3, consequence: 'high' };
  b.bending({ name: 'Rafter (snow on the roof)', L: span, t: RH, w: S, P: 0.625 * q * 1e-3 * bay * span, ...strength });
  b.bending({ name: 'Purlin (snow on the roof)', L: bay - S, t: PH, w: S, P: 0.625 * q * 1e-3 * purlinGap * bay, ...strength });
  // wind under an open roof: net uplift coefficient 1.3 for sheet, a mesh roof catches a quarter of it
  const up = Math.max(0, WIND_QP[p.wind] * 1.3 * (sheet ? 1 : 0.25) * m2 * 1.5 - 0.9 * 1.2), each = Math.round((up * 100) / (2 * xs.length));
  if (each > 180) b.message('error', 'The wind lifts this roof more than the footings hold: choose a smaller run, a more sheltered place or a mesh roof.');
  // one footing Ø200 × 600 with the soil on it holds about 90 kg; more: a wider one with twice the concrete
  const wide = each > 90;
  b.article('concreteFooting', (wide ? 4 : 2) * xs.length, wide ? 'two sets of concrete per stud: footings Ø300, top 50 mm above the ground' : 'under every stud of the long walls, top 50 mm above the ground');
  const area = (L * 2 * h) / 1e6, snow = Math.round((Number(p.snow) * 0.8 * m2 * 100) / 10) * 10;
  b.infoLine('Outside dimension (L × W × H)', `${x1 - k.x0} × ${Math.round(k.y1 - k.y0)} × ${Math.round(zr(k.y0) + k.hv + PH + 20)} mm (frames ${L} × ${2 * h} mm)`);
  b.infoLine('Run', template('{m2} m², {h} mm high at the low side', { m2: area.toFixed(1), h: p.height }));
  b.infoLine('Room', template('hens at 4 m² each: {n}, or {m} with the run under the hen house', { n: Math.floor(area / 4), m: Math.floor((area + 2.6) / 4) }));
  b.infoLine('Snow on the roof', template('{sk} kN/m² on the ground, shape factor 0.8: about {kg} kg on {m2} m²', { sk: p.snow, kg: snow, m2: m2.toFixed(1) }));
  b.infoLine('Wind', template('up to {kg} kg of lift per footing: make footings of Ø{d} mm, 600 mm deep', { kg: each, d: wide ? 300 : 200 }));
  b.message('info', 'Snow: rafters and purlins are calculated for the chosen snow load, also under a mesh roof, where wet snow sticks and freezes. Brush heavy snow off in a hard winter.');
  b.message('info', 'Against fox, marten and hawk: welded mesh, never thin hexagonal chicken netting, stapled all round; lay the ground strip flat outside and pin it; close door and hatch every evening.');
  b.message('info', 'Room: EU rules for organic eggs ask 4 m² of outdoor run per hen; that is a guide, not a rule for a hobby flock. Every keeping of poultry must be registered with Jordbruksverket, and hens may have to stay under a tight roof during bird flu: choose the sheet roof for that.');
  if (p.passage) b.message('info', 'Passage: cut the mesh of the run under the haystack chicken coop, between its posts, to the inside of the passage, fold the edges back and staple them to the battens. The coop floor must be at least 650 mm high; set the end of the run so far from the posts that the passage reaches the mesh.');
  b.size('front', [0, 0, 0], [L, 0, 0], 'h', 'lower', 0);
  b.size('front', [L, 0, 0], [L, 0, zr(0)], 'v', 'right', 0);
  b.size('side', [0, -h, 0], [0, h, 0], 'h', 'lower', 0);
  b.size('side', [0, -h, 0], [0, -h, zr(-h)], 'v', 'left', 0);
  b.size('side', [0, h, 0], [0, h, zr(h)], 'v', 'right', 0);
  b.text('side', [0, 0, zr(0) + 300], `${SLOPE}°`);
  b.step('Mark out the run beside the hen house (equal diagonals) and dig the holes for the footings below the frost line.');
  b.step('Make the two long walls flat on the ground: rails, studs, halfway rails and braces. Screw a ground anchor with a bolt through its lowest hole to the outside of every stud, staple the mesh on and stand the walls over the holes on temporary struts.');
  b.step('Fit the two end walls between them, check for square and level, then fill the holes with concrete round the ground anchors and let it harden for a week.');
  b.step('Lay the rafters over the studs, the purlins across them, then the roof sheet or mesh.');
  b.step('Staple the mesh on the end walls, lay the ground strip flat outside and pin it, hang the door and fit hasp, bolt and handle.');
  if (p.passage) b.step('Build the passage, push it between the posts of the hen house to its mesh and screw it to the end studs of the run.');
}
