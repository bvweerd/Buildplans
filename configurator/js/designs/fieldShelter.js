// Field shelter (ligghall) for sheep or goats: three closed walls and an open long side, posts on post bases, horizontal boards
// outside and thick kick boards inside. Everything an animal can gnaw is untreated spruce.
// Areas: SJVFS 2019:21 (sheep, as in the reprint SJVFS 2023:34) chapter 4 table 2 and SJVFS 2019:22 (goats, SJVFS 2023:35)
// table 1; three walls with the open long side to the south: general advice to chapter 6 section 7 (jordbruksverket.se, read 2026-12-26).
import { axes, bevelledSurface, distribution, fasten } from '../blocks/basis.js';
import { fits, maxField } from '../blocks/beam.js';
import { knee } from '../blocks/brace.js';
import { distributeBoards } from '../blocks/distribute.js';
import { finishParameter, number, snowParameter, WIND_QP, windParameter } from '../blocks/parameters.js';
import { reportPermit } from '../blocks/permit.js';
import { dripEdge, roofBoarding, roofCovering } from '../blocks/roof.js';
import { studs } from '../blocks/smallWall.js';
import { clip, inside, norm, rad } from '../core/geo.js';
import { ballast, CP, footingSide, snowShape, uplift } from '../core/loads.js';
import { bendingStrength, shopGrade } from '../core/strength.js';

/** Smallest area per animal (m²): only to lie down, and with hay or silage fed inside. */
export const ANIMALS = {
  sheep: { label: 'adult sheep up to 65 kg', lie: 0.85, feed: 1.2 },
  sheepLarge: { label: 'adult sheep over 65 kg', lie: 1, feed: 1.4 },
  ewe: { label: 'ewes in the last two months before lambing', lie: 1.2, feed: 1.7 },
  eweLambs: { label: 'ewes over 65 kg with young lambs', lie: 1.35, feed: 1.9 },
  goat: { label: 'adult goats (on deep litter)', lie: 1.2, feed: 1.2 },
};
const PW = 95, T = 45, BEAM = 90, CLAD = 22, KICK = 28, BT = 20, FRONT = 350, SIDE = 110, LOW = 60, HB2 = 145, STUD = 540;
const FRAME = { groups: ['structural'] };
const snowOn = (/** @type {number} */ h) => ({ grade: shopGrade(h, T, true), fmd: bendingStrength({ t: h, w: T, duration: 'medium', serviceClass: 3, outdoor: true }) });
const spread = (a, c, max) => { const n = Math.max(1, Math.ceil((c - a) / max - 1e-6)); return Array.from({ length: n + 1 }, (_, i) => a + (i * (c - a)) / n); };

/** All sizes; ok is false when the timber cannot carry the snow or the rear becomes too low. */
function measure(p) {
  const X = p.length / 2, D = p.depth, a = rad(p.pitch), tan = Math.tan(a), cos = Math.cos(a), hF = p.height, q = (snowShape(p.pitch) * Number(p.snow) + 0.35 / cos) * 1e-3;
  let s = 0, hR = 0;
  for (const c of [600, 500, 400]) { if (hR) break; s = (2 * X - T) / Math.ceil((2 * X - T) / c); hR = [120, 145, 170, 195].find((h) => fits(h, T, D - BEAM, q * s, 1.5, snowOn(h))) ?? 0; }
  const load = q * (D / 2 + FRONT + 50);
  let fields = 0, hB = 0;
  while (!hB && fields < 3) { fields++; hB = [145, 170, 195].find((h) => fits(h, BEAM, (2 * X - PW) / fields, load, 1.5, snowOn(h))) ?? 0; }
  const zF = hF + hB, zU = (/** @type {number} */ y) => zF + (BEAM - y) * tan, zR = zU(D), rearMax = Math.min(1700, maxField(HB2, BEAM, q * (D / 2 + 100)));
  return { X, D, tan, cos, sin: Math.sin(a), hF, hR, hv: hR / cos, hB, zF, zU, zR, q, s, load, fields, xf: spread(-X + PW / 2, X - PW / 2, (2 * X - PW) / fields + 1), xr: spread(-X + PW / 2, X - PW / 2, rearMax), strong: hR > 0 && hB > 0, rear: zR - HB2 };
}

/** Posts on post bases, double beams on top, knee braces in the front corners. */
function frame(c) {
  const { b, X, D, hF, hB, zF, zR, xf, xr } = c;
  const row = (rear, h, top, posts) => {
    const y0 = rear ? D - BEAM : 0, yp = rear ? D - PW : 0, H = top - h;
    for (const y of [y0, y0 + T]) b.block({ name: rear ? 'Rear beam' : 'Front beam', section: `45x${h}`, ...FRAME, min: [-X, y, top - h], max: [X, y + T, top], remark: 'two planks screwed together, crown upwards' });
    for (const x of spread(-X + 90, X - 90, 420)) for (const [i, z] of [35, h - 35].entries()) b.screw({ pos: [x + (i ? 25 : -25), y0, top - z], dir: [0, 1, 0], through: T, receive: T, insertion: 35, type: 'structuralScrew5', label: 'beam planks together' });
    for (const x of posts) {
      const middle = Math.abs(x) < X - PW;
      b.block({ name: rear ? (middle ? 'Middle rear post' : 'Rear post') : middle ? 'Middle front post' : 'Front post', section: '95x95', ...FRAME, min: [x - PW / 2, yp, 0], max: [x + PW / 2, yp + PW, H], remark: 'untreated: animals gnaw on it; seal the lower end with end-grain oil' });
      b.hardware({ id: 'postShoe96', pos: [x, yp + PW / 2, 0], n: [0, 0, -1], as: [1, 0, 0], size: [95, 95, 6], colour: '#555', label: 'post base', explanation: 'cast in the concrete footing, 50 mm above ground' });
      if (middle) for (const s of [-1, 1]) b.screw({ pos: [x + (s * PW) / 2, yp + (rear ? 27 : 68), H - 45], dir: [-s * 0.42, 0, 1], through: 49, receive: h, insertion: 57, type: 'structuralScrew5', label: 'post–beam (at an angle)' });
      for (const s of [-1, 1]) if (Math.abs(x + s * 60) < X) b.angleBracket({ c: [x + (s * PW) / 2, rear ? D - 25 : 22, H], nA: [s, 0, 0], nB: [0, 0, -1], explanation: 'post to beam; anchor screws 5 × 35' });
    }
  };
  b.begin('Front frame', 'posts with a double beam on top and two knee braces');
  row(false, hB, zF, xf);
  for (const s of [-1, 1]) knee(b, {
    name: 'Knee brace', size: '45x95', corner: [s * (X - PW), 47, hF], post: [0, 0, -1], beam: [-s, 0, 0], r: 480, n: [0, 1, 0], extra: FRAME,
    fastening: { a: 55, k: 45, spread: [-10, 8], post: { receive: 90, insertion: 55, type: 'structuralScrew5', label: 'knee brace–post' }, beam: { receive: 140, insertion: 55, type: 'structuralScrew5', label: 'knee brace–beam' } },
  });
  b.end();
  b.begin('Rear frame', 'low posts with a double beam on top');
  row(true, HB2, zR, xr);
  b.end();
}

/** Sills between the posts and studs on them, as deep as the posts. */
function wallFrame(c) {
  const { b, p, X, D, zU, zR, xr } = c, zs = LOW + T;
  const put = (A, u, top, slope) => {
    A.block('Wall stud', '45x95', [u, 0, zs], [u + T, PW, Math.min(top(u), top(u + T))], { ...FRAME, remark: slope ? `top sawn to the roof pitch (${p.pitch}°), against the rafter` : undefined });
    for (const v of [28, 67]) A.screw([u + T / 2, v, LOW], [0, 0, 1], { through: T, receive: 400, insertion: 70, type: 'structuralScrew5', label: 'sill–stud (from below)' });
    const zt = Math.min(top(u), top(u + T));
    for (const d of [-1, 1]) A.screw([u + T / 2 + (d * T) / 2, T / 2, zt - 42], [-d * 0.42, 0, 1], { through: 46, receive: 90, insertion: 44, type: 'structuralScrew5', label: 'stud–timber above (at an angle)' });
  };
  for (const s of [-1, 1]) {
    const A = axes(b, { o: [s * X, 0, 0], u: [0, 1, 0], v: [-s, 0, 0] });
    b.begin('Side wall frame', 'sill between the posts, studs up to the rafter');
    A.block('Sill', '45x95', [PW, 0, LOW], [D - PW, PW, zs], FRAME);
    for (const [u, d] of [[0, 1], [D, -1]]) for (const v of [30, 65]) A.screw([u, v, LOW + 14], [d, 0, 0], { through: PW, receive: 400, insertion: 65, type: 'structuralScrew6', label: 'post–sill' });
    c.side = studs(PW, D - PW, STUD).slice(1);
    for (const u of c.side) put(A, u, zU, true);
    b.end();
  }
  const R = axes(b, { o: [0, D, 0], u: [1, 0, 0], v: [0, -1, 0] });
  b.begin('Rear wall frame', 'sills between the posts, studs up to the beam');
  xr.slice(1).forEach((x1, i) => {
    const a = xr[i] + PW / 2, e = x1 - PW / 2, first = i === 0, last = i === xr.length - 2, at = studs(a + (first ? KICK : 0), e - (last ? KICK : 0), STUD);
    R.block('Sill', '45x95', [a, 0, LOW], [e, PW, zs], FRAME);
    for (const [u, d, outer] of /** @type {[number, number, boolean][]} */ ([[a, 1, first], [e, -1, last]])) for (const v of [30, 65]) {
      if (outer) R.screw([u - d * PW, v, LOW + 31], [d, 0, 0], { through: PW, receive: 400, insertion: 65, type: 'structuralScrew6', label: 'post–sill' });
      else R.screw([u + d * 40, v, zs], [-d, 0, -0.55], { through: 46, receive: PW, insertion: 34, type: 'structuralScrew5', label: 'sill–middle post (at an angle)' });
    }
    for (const u of at.slice(first ? 0 : 1, last ? undefined : -1)) put(R, u, () => zR - HB2, false);
  });
  b.end();
}

/** Rafters on sawn wedges, with closing boards between them above the rear beam. */
function rafters(c) {
  const { b, p, X, D, tan, cos, hR, hv, zU, zF, zR, s } = c, y0 = -FRONT, y1 = D + CLAD + 60, n = Math.round((2 * X - T) / s);
  c.rx = Array.from({ length: n + 1 }, (_, i) => -X + T / 2 + i * s); c.y0 = y0; c.y1 = y1;
  b.begin('Rafters', 'each on two sawn wedges, square on the beams');
  for (const [i, x] of c.rx.entries()) {
    const P = (y, z) => [x - T / 2, y, z];
    b.part({ name: 'Rafter', section: `45x${hR}`, ...FRAME, poly: [P(y0, zU(y0)), P(y1, zU(y1)), P(y1, zU(y1) + hv), P(y0, zU(y0) + hv)], n: [1, 0, 0], as: norm([0, 1, -tan]), length: (y1 - y0) / cos + hR * tan, angleA: p.pitch, angleB: p.pitch, remark: 'both ends vertical' });
    for (const [ya, z] of [[0, zF], [D - BEAM, zR]]) {
      b.part({ name: 'Rafter wedge', section: '45x45', ...FRAME, poly: [P(ya, z), P(ya + BEAM, z), P(ya, z + BEAM * tan)], n: [1, 0, 0], as: [0, 1, 0], length: BEAM, w: BEAM * tan, rip: BEAM * tan, ripCuts: 1, angleB: 90 - p.pitch, remark: 'sawn to the roof pitch from one long piece' });
      const side = i === 0 ? 1 : i === n ? -1 : i % 2 ? 1 : -1, ym = ya + 38;
      b.angleBracket({ c: [x + (side * T) / 2, ya + 45, z], nA: [side, 0, 0], nB: [0, 0, 1], explanation: 'rafter to beam against uplift, over the wedge; anchor screws 5 × 35' });
      for (const dy of [-22, 22]) { const h = zU(ym + dy) - z + 25; b.screw({ pos: [x - (side * T) / 2, ym + dy, z + h], dir: [side * 0.42, 0, -1], through: Math.hypot(0.42, 1) * h, receive: 100, insertion: 45, type: 'structuralScrew5', label: 'rafter through the wedge into the beam (at an angle)' }); }
    }
  }
  c.rx.slice(1).forEach((x, i) => {
    const a = c.rx[i] + T / 2, e = x - T / 2;
    b.block({ name: 'Closing board', section: `45x${hR}`, ...FRAME, min: [a, D - T, zR], max: [e, D, zR + hR], remark: 'above the rear beam; the gap above it airs the roof' });
    for (const v of [a + 60, e - 60]) b.screw({ pos: [v, D - T, zR + 45], dir: [0, 0.42, -1], through: 49, receive: 140, insertion: 50, type: 'structuralScrew5', label: 'closing board–rear beam (at an angle)' });
  });
  b.end();
}

function roof(c) {
  const { b, X, D, cos, sin, hv, zU, rx, y0, y1 } = c, dir = [0, cos, -sin], nrm = [0, sin, cos];
  const Q = bevelledSurface([0, y0, zU(y0) + hv], dir, nrm), L = (y1 - y0) / cos, x0 = -X - SIDE, x1 = X + SIDE;
  b.begin('Roof boarding', 'råspont over the rafters, joints tight');
  roofBoarding(b, Q, { rows: distributeBoards(0, L, 120, 0, 40), x0, x1, n: nrm, part: { name: 'Roof boarding', section: '20x120', groups: ['panel'] },
    attach: (sm) => { for (const x of rx) b.screw({ pair: true, pos: Q(sm, x, BT), dir: nrm.map((v) => -v), through: BT, receive: 100, insertion: 40, type: 'structuralScrew5', label: 'roof boarding–rafter' }); } });
  b.end();
  dripEdge(b, Q, { s0: 0, s1: L, x0, x1, hTop: BT + 3, flap: 45, edges: ['begin', 'end', 'left', 'right'], dir });
  c.m2 = roofCovering(b, Q, { kind: 'capSheet', s0: -10, s1: L + 10, x0: x0 - 10, x1: x1 + 10, h: BT, n: nrm, articles: true });
  b.bending({ name: 'Rafter (snow)', L: D - BEAM, t: c.hR, w: T, P: 0.625 * c.q * c.s * (D - BEAM), duration: 'medium', consequence: 'high' });
  b.bending({ name: 'Front beam (half the roof with snow)', L: (2 * X - PW) / c.fields, t: c.hB, w: T, n: 2, P: (0.625 * c.load * (2 * X - PW)) / c.fields, duration: 'medium', consequence: 'high' });
  b.bending({ name: 'Rear beam (half the roof with snow)', L: c.xr[1] - c.xr[0], t: HB2, w: T, n: 2, P: 0.625 * c.q * (D / 2 + 100) * (c.xr[1] - c.xr[0]), duration: 'medium', consequence: 'high' });
}

/** Horizontal boards on the outside, thick kick boards on the inside of posts and studs. */
function boards(c) {
  const { b, p, X, D, zU, hv, xr } = c;
  const outside = (A, name, u0, u1, top) => {
    b.begin(name, 'horizontal tongue-and-groove boards on posts and studs, tongue up');
    const zTop = Math.max(top(u0), top(u1)), slope = (top(u1) - top(u0)) / (u1 - u0);
    for (const q of distribution(LOW - 20, zTop, 95, 0, 'full')) {
      let poly = [[u0, q.a0], [u1, q.a0], [u1, q.a1], [u0, q.a1]];
      if (slope) poly = clip(poly, [-slope, 1], top(u0) - slope * u0);
      const us = poly.map((v) => v[0]), a = Math.min(...us), e = Math.max(...us);
      // a sliver along the slope: the rafter behind it closes the wall
      if (poly.length < 3 || e - a < 150 || Math.max(...poly.map((v) => v[1])) - q.a0 < 45) continue;
      const part = A.part('Wall board', '22x95', poly.map(([u, z]) => [u, -CLAD, z]), [0, 1, 0], [1, 0, 0], { groups: ['panel'], rip: q.rip, ripCuts: q.rip ? 1 : 0, works: true, length: e - a, remark: 'horizontal, tongue up' });
      const seen = new Set();
      fasten(b, { r0: q.a0, r1: q.a1, s0: a, s1: e, rear: (s, z) => A.p(s, 5, z), rOf: A.zOf, except: [part],
        place: (s, z, d) => {
          if (inside(d, A.p(s, 12, z + 11), -8)) z += 11;            // ± 25 mm above the lower edge
          const key = `${b.parts.indexOf(d)} ${Math.round(s / 60)}`;
          if (seen.has(key) || !clipInside(poly, s, z)) return;
          seen.add(key);
          A.screw([s, -CLAD, z], [0, 1, 0], { through: CLAD, receive: T, insertion: 33, type: 'deckScrew', label: 'wall board–post, stud or rafter' });
        } });
      // a pointed end piece that no stud reaches: into the rafter along its upper edge
      for (let s = a + 30, n = 0; !seen.size && n < 2 && s < e - 20; s += 10) {
        const at = Math.min(top(s) - 24, q.a1 - 14);
        if (!clipInside(poly, s, at) || !b.parts.some((d) => d !== part && inside(d, A.p(s, 12, at), -8))) continue;
        n++; A.screw([s, -CLAD, at], [0, 1, 0], { through: CLAD, receive: T, insertion: 33, type: 'deckScrew', label: 'wall board–post, stud or rafter' }); s += 80;
      }
    }
    b.end();
  };
  const kick = (A, name, u0, u1, lines) => {
    b.begin(name, 'thick boards up to where the animals push and gnaw');
    for (const q of distributeBoards(LOW, p.kick, 120, 5, 60)) {
      A.block('Kick board', '28x120', [u0, PW, q.a0], [u1, PW + KICK, q.a1], { groups: ['deckingBoards_spruce'], rip: q.rip, ripCuts: q.rip ? 1 : 0, remark: 'untreated; round the edges, screw heads below the surface' });
      // the lowest board lies half on the sill: two screws side by side in the sill and two in the stud above it
      const low = q.a0 < LOW + 1, w = q.a1 - q.a0;
      for (const [u, post] of lines) for (const [du, z] of low && !post ? [[-14, 24], [14, 24], [-9, 68], [9, w - 18]] : [[-7, 0.22 * w], [7, 0.78 * w]]) A.screw([u + du, PW + KICK, q.a0 + z], [0, -1, 0], { through: KICK, receive: 95, insertion: 42, type: 'structuralScrew5', label: 'kick board–post or stud' });
    }
    b.end();
  };
  for (const s of [-1, 1]) {
    const A = axes(b, { o: [s * X, 0, 0], u: [0, 1, 0], v: [-s, 0, 0] });
    outside(A, 'Side wall boards', 0, D + CLAD, (u) => zU(u) + hv - 4);
    kick(A, 'Side kick boards', 0, D - PW, [[PW / 2, true], ...c.side.map((u) => [u + T / 2, false])]);
  }
  const R = axes(b, { o: [0, D, 0], u: [1, 0, 0], v: [0, -1, 0] }), lines = [];
  xr.slice(1).forEach((x1, i) => {
    const a = xr[i] + PW / 2, e = x1 - PW / 2, first = i === 0, last = i === xr.length - 2;
    lines.push(...studs(a + (first ? KICK : 0), e - (last ? KICK : 0), STUD).slice(first ? 0 : 1, last ? undefined : -1).map((u) => [u + T / 2, false]), ...(last ? [] : [[x1, true]]));
  });
  outside(R, 'Rear wall boards', -X, X, () => zU(D + CLAD) - 3);
  kick(R, 'Rear kick boards', -X + PW + KICK, X - PW - KICK, lines);
}
/** Is (u, z) at least 8 mm inside the convex outline? */
const clipInside = (poly, u, z) => poly.every(([a, c], i) => { const [e, f] = poly[(i + 1) % poly.length], L = Math.hypot(e - a, f - c); return L < 0.1 || ((e - a) * (z - c) - (f - c) * (u - a)) / L > 8; });

export default {
  id: 'fieldShelter', name: 'Field shelter for sheep or goats', sv: 'Ligghall för får och getter', category: 'Garden & patio', outside: true,
  description: 'Open shelter for animals that stay outside: three closed walls, the open long side to the south, kick boards of thick untreated spruce and a roof calculated for snow and wind.',
  parameters: [
    { id: 'animal', label: 'Animals', group: 'Dimensions', type: 'choice', defaultValue: 'ewe', options: Object.entries(ANIMALS).map(([value, a]) => ({ value, label: a.label })) },
    { id: 'count', label: 'Number of animals', group: 'Dimensions', type: 'number', min: 2, max: 14, step: 1, defaultValue: 6 },
    { id: 'feed', label: 'Hay is fed inside', group: 'Dimensions', type: 'tick', defaultValue: false, hint: 'then every animal needs more room' },
    number('length', 'Length', 2400, 5100, 3900, { step: 100 }),
    number('depth', 'Depth', 2000, 3200, 2700, { step: 100 }),
    number('height', 'Clear height at the front', 1900, 2400, 2100, { hint: 'room to walk in with a wheelbarrow and to clean out' }),
    { id: 'pitch', label: 'Roof pitch', group: 'Dimensions', type: 'number', unit: '°', min: 5, max: 11, step: 1, defaultValue: 8 },
    number('kick', 'Height of the kick boards', 800, 1400, 1200, { hint: 'sheep: 1000 or more; goats stand up against the wall: 1400' }),
    snowParameter(), windParameter(), finishParameter('linseedPaint'),
  ],
  groups: () => ['structural', 'panel', 'deckingBoards_spruce'],
  fixMat: () => 'hotDipGalvanised',
  build(p, b) {
    const asked = p.pitch, wanted = p.length, deep = p.depth;
    let m = measure(p);
    while (!m.strong && p.depth > 2000) m = measure(p = { ...p, depth: p.depth - 100 });
    while (!m.strong && p.length > 2400) m = measure(p = { ...p, length: p.length - 100 });
    while (m.rear < 1450 && p.pitch > 5) m = measure(p = { ...p, pitch: p.pitch - 1 });
    if (p.depth < deep) b.adjusted(`Depth ${deep} → ${p.depth} mm: with this snow load the rafters cannot span more.`);
    if (p.length < wanted) b.adjusted(`Length ${wanted} → ${p.length} mm: with this snow load the front beam cannot span more.`);
    if (p.pitch < asked) b.adjusted(`Roof pitch ${asked}° → ${p.pitch}°: steeper leaves too little height at the rear.`);
    if (!m.strong || m.rear < 1400) { b.message('error', 'This does not fit: choose a higher front or less depth.'); b.abort(); return; }
    const c = { ...m, b, p };
    frame(c); wallFrame(c); rafters(c); roof(c); boards(c); report(c);
  },
};

function report(c) {
  const { b, p, X, D, hF, hv, zU, zR, xf, xr, y0, y1, m2, fields } = c, top = zU(y0) + hv + BT, a = ANIMALS[p.animal] ?? ANIMALS.ewe;
  const area = ((2 * X - 2 * PW - 2 * KICK) * (D - PW - KICK)) / 1e6, each = p.feed ? a.feed : a.lie, room = Math.floor(area / each + 1e-6);
  if (room < p.count) b.message('error', `Too small: ${p.count} animals need ${(p.count * each).toFixed(1)} m² and the shelter has ${area.toFixed(1)} m². Make it longer or deeper, or keep fewer animals.`);
  const share = (((2 * X + 2 * SIDE) / fields) * (D / 2 + FRONT)) / 1e6 / (fields === 1 ? 2 : 1), up = uplift({ qp: WIND_QP[p.wind], cp: CP.canopy, area: share, g: 0.25 });
  const N = (c.load * 2 * X) / 1000 / (fields === 1 ? 2 : fields), side = footingSide(N);
  b.article('concreteFooting', xf.length + xr.length, `one per post, below the frost line; bottom at least ${side} × ${side} mm`);
  const Lk = Math.max(...studs(PW, D - PW, STUD).map((u, i, l) => (i ? u - l[i - 1] : 0)));
  b.bending({ name: 'Kick board (two sheep push, 100 kg)', L: Lk, t: KICK, w: 120, P: 1000 });
  b.infoLine('Outside dimension (L × D × H)', `${2 * X + 2 * SIDE} × ${Math.round(y1 - y0)} × ${Math.round(top)} mm (floor plan ${2 * X} × ${D} mm)`);
  b.infoLine('Room', `${area.toFixed(1)} m² between the kick boards: ${room} animals at ${each} m² each (needed for ${p.count}: ${(p.count * each).toFixed(1)} m²)`);
  b.infoLine('Clear height', `${hF} mm at the front, ${Math.round(zR - HB2)} mm at the rear`);
  b.infoLine('Snow', `${p.snow} kN/m² on the ground: ${m2.toFixed(1)} m² of roof, up to ${N.toFixed(1)} kN on a front footing`);
  b.infoLine('Uplift', `wind blows in at the front and lifts the roof: ${up.toFixed(1)} kN on a front post, so its footing with the soil on it weighs at least ${ballast(up)} kg`);
  b.message('info', 'Rules: animals that stay outside in the cold season need a shelter (ligghall) with a dry, clean place to lie, for sheep and goats advised as three walls and a roof with the open long side to the south. Areas per animal after SJVFS 2019:21 (sheep) and the rules for goats in SJVFS 2023:35, read 2026-12-26.');
  b.message('info', 'Height: the rules for sheep and goats that we read give no smallest height for a shelter. We chose one you can work in; deep litter takes 300 mm of it by spring.');
  b.message('info', 'No pressure-treated timber: goats and sheep gnaw on it. Untreated posts stay dry on their post bases; keep litter and manure away from them and check them every year. Paint only the outside, and not within reach of goats.');
  b.message('info', 'Place it on high, drained ground and lay gravel in front of the opening. Put hay and water outside or along the side wall, so no animal blocks the opening for the others.');
  b.message('info', 'On a farm in an area without a detailed plan other rules can apply to a building for agriculture (ekonomibyggnad): ask the municipality. Within shore protection (strandskydd) you may need an exemption.', 'permit.info');
  reportPermit(b, { m2: (2 * X * D) / 1e6, ridge: top + 50 });
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [X, 0, 0], [X, 0, hF], 'v', 'right', 0);
  b.size('front', [-X, 0, 0], [-X, 0, p.kick], 'v', 'left', 0);
  b.size('side', [0, 0, 0], [0, D, 0], 'h', 'lower', 0);
  b.size('side', [0, y0, 0], [0, y0, zU(y0) + hv + BT], 'v', 'left', 0);
  b.size('side', [0, D, 0], [0, D, zR], 'v', 'right', 0);
  b.text('side', [0, D / 2, zU(D / 2) + hv + 120], `${p.pitch}°`);
  b.step('Mark out the footings (equal diagonals), dig them to below the frost line and pour them with the post bases in the wet concrete, all at one level.');
  b.step('Screw the beam planks together. Set the posts plumb with temporary braces, lay the beams on top and fix them with the angle brackets, then the knee braces at the front.');
  b.step('Saw the wedges to the roof pitch. Set every rafter on its wedges, fix it with a bracket on one side and two screws at an angle on the other; then the closing boards above the rear beam.');
  b.step('Screw the sills between the posts and set the studs on them, up to the rafter or the beam.');
  b.step('Screw the råspont on the rafters from the low side, nail the drip edges on and lay the roofing felt over them.');
  b.step('Screw the wall boards on from the bottom up, tongue up: first the rear, then the sides over its ends. One screw per stud, 25 mm above the lower edge.');
  b.step('Screw the kick boards on the inside, first the sides, then the rear between them. Countersink every screw and round the edges.');
}
