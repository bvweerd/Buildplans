// Rabbit hutch with a run under it: raised dry floor with a closed sleeping part and a mesh day part, a ramp down to a run on
// the ground and a roof that hinges open at the rear. All timber that rabbits can reach is untreated.
// Minimum sizes: SJVFS 2019:15 (Jordbruksverket, pets and hobby animals) chapter 8 sections 8–24 and annex 1 table 3
// (lagen.nu, read 2026-12-26). A proposal for much larger areas was withdrawn in 2025; new rules are being prepared.
import { axes, bevelledSurface, distribution } from '../blocks/basis.js';
import { hinge } from '../blocks/lid.js';
import { balance } from '../blocks/moving.js';
import { finishParameter, number, screwType } from '../blocks/parameters.js';
import { dripEdge, roofArticles, roofCovering } from '../blocks/roof.js';
import { uprightBoards } from '../blocks/smallWall.js';
import { rad } from '../core/geo.js';

/** Per adult weight: smallest area alone and per animal in a group (m²), shortest side and height (mm), nest box (mm). */
export const RABBITS = {
  dwarf: { label: 'up to 2 kg (dwarf rabbit)', alone: 0.5, each: 0.3, side: 500, height: 500, door: 180 },
  small: { label: '2–3.5 kg (small breeds)', alone: 0.7, each: 0.35, side: 600, height: 600, door: 200 },
  medium: { label: '3.5–4.5 kg (medium breeds)', alone: 0.8, each: 0.4, side: 700, height: 800, door: 220 },
  large: { label: '4.5–6 kg (large breeds)', alone: 0.9, each: 0.45, side: 700, height: 800, door: 250 },
  giant: { label: 'over 6 kg (giant breeds)', alone: 1, each: 0.5, side: 800, height: 900, door: 280 },
};
const S = 45, TB = 20, FT = 21, GAP = 3, SLOPE = 8, KV = { groups: ['structural'] }, PANEL = { groups: ['panel'] }, PINE = { groups: ['planed'] };
const MESH = { t: 1, colour: '#9aa0a4', seeThrough: 0.4 };

export default {
  id: 'rabbitHutch', name: 'Rabbit hutch with run', sv: 'Kaninbur med rastgård', category: 'Animals', outside: true,
  description: 'Raised rabbit hutch with a closed sleeping part, a light day part and a ramp to a run on the ground under it. Welded mesh keeps foxes and martens out, and the roof opens for cleaning.',
  parameters: [
    { id: 'rabbit', label: 'Rabbits (adult weight)', group: 'Dimensions', type: 'choice', defaultValue: 'small', options: Object.entries(RABBITS).map(([value, r]) => ({ value, label: r.label })) },
    { id: 'count', label: 'Number of rabbits', group: 'Dimensions', type: 'number', min: 1, max: 4, step: 1, defaultValue: 2, hint: 'rabbits want company: keep at least two that get along' },
    number('length', 'Length', 1500, 2200, 1900, { step: 50 }),
    number('depth', 'Depth', 700, 1000, 900, { step: 50 }),
    number('run', 'Clear height of the run', 450, 700, 550, { hint: 'also how high the hutch stands above the ground' }),
    finishParameter('linseedPaint'),
  ],
  groups: () => ['structural', 'panel', 'planed'],
  fixMat: () => 'hotDipGalvanised',
  build(p, b) {
    const r = RABBITS[p.rabbit] ?? RABBITS.small, D = Math.max(p.depth, r.side + 2 * S + 10);
    if (D > p.depth) b.adjusted(`Depth ${p.depth} → ${D} mm: the shortest side has to be ${r.side} mm inside for this weight.`);
    const X = p.length / 2, zF = p.run + S + 95, Hi = r.height + 50, ta = Math.tan(rad(SLOPE)), ca = Math.cos(rad(SLOPE)), sa = Math.sin(rad(SLOPE));
    const zr = (/** @type {number} */ y) => zF + Hi + (D - S - y) * ta;                                  // underside of the roof boards
    const ws = Math.min(800, Math.max(500, Math.round((2 * X - 3 * S) * 0.36))), xd = -X + S + ws, xr = xd + S + 450;
    const k = { b, p, r, X, D, zF, Hi, ta, ca, sa, zr, xd, xr, ztf: zr(S), A: axes(b, { o: [0, 0, 0] }) };
    frame(k); floor(k); innerWall(k); walls(k); front(k); doors(k); roof(k); bench(k); report(k);
  },
};

/** Two screws through a post into the end of a rail; `flat`: side by side instead of above each other. */
const end = (b, pos, dir, flat, label, insertion = 50) => {
  for (const e of [-10, 10]) b.screw({ pos: [pos[0] + (flat && !dir[0] ? e : 0), pos[1] + (flat && !dir[1] ? e : 0), pos[2] + (flat ? 0 : e * 1.05)], dir, through: S, receive: 400, insertion, type: 'structuralScrew5', label });
};

/** Six posts with bottom, floor and top rails. */
function frame(k) {
  const { b, X, D, zF, zr, ztf, xd, ca, sa, ta } = k, xs = [-X, xd, X - S];
  for (const rear of [false, true]) {
    const y0 = rear ? D - S : 0, y1 = y0 + S, yo = rear ? D : 0, d = rear ? -1 : 1, hT = rear ? 95 : 45, zt = rear ? zr(D) : ztf;
    b.begin(rear ? 'Rear frame' : 'Front frame', 'posts with bottom rail, floor rail and top rail');
    for (const x of xs) {
      b.block({ name: rear ? 'Rear post' : 'Front post', section: '45x45', ...KV, min: [x, y0, 0], max: [x + S, y1, zt - hT] });
      for (const e of [-10, 10]) b.screw({ pos: [x + S / 2 + e, y0 + S / 2, zt], dir: [0, 0, -1], through: hT, receive: 400, insertion: hT > 45 ? 65 : 50, type: hT > 45 ? 'structuralScrew6' : 'structuralScrew5', label: 'top rail–post (from above)' });
    }
    b.block({ name: rear ? 'Rear top rail' : 'Front top rail', section: `45x${hT}`, ...KV, min: [-X, y0, zt - hT], max: [X, y1, zt] });
    for (const [i, [name, size, z, h]] of /** @type {[string, string, number, number][]} */ ([['Bottom rail', '45x45', 0, 45], ['Floor rail', '45x95', zF - 95, 95]]).entries()) {
      for (const [a, e, dir] of [[-X + S, xd, 1], [xd + S, X - S, -1]]) {
        b.block({ name, section: size, ...KV, min: [a, y0, z], max: [e, y1, z + h] });
        for (const dz of i ? [-15, 0] : [0]) end(b, [dir > 0 ? -X : X, y0 + S / 2, z + (i ? 62 : S / 2) + dz * 2], [dir, 0, 0], false, 'corner post–rail');
        // at the middle post at an angle, from the hidden side
        const xm = dir > 0 ? e : a;
        for (const dz of i ? [25, 70] : [14, 31]) b.screw({ pos: [xm - dir * 42, y0 + (rear ? 0 : S), z + dz], dir: [dir, -d * 0.3, 0], through: 44, receive: S, insertion: 32, type: 'structuralScrew5', label: 'rail–middle post (at an angle)' });
      }
    }
    void yo;
    b.end();
  }
  b.begin('End rails', 'between the front and rear frame');
  const yi = D - S, h = S / ca;
  for (const s of [-1, 1]) {
    const x = s > 0 ? X - S : -X;
    b.block({ name: 'End bottom rail', section: '45x45', ...KV, min: [x, S, 0], max: [x + S, yi, S] });
    b.part({ name: 'Sloping top rail', section: '45x45', ...KV, poly: [[x, S, zr(S) - h], [x, yi, zr(yi) - h], [x, yi, zr(yi)], [x, S, zr(S)]], n: [1, 0, 0], as: [0, ca, -sa], length: (yi - S) / ca + S * ta, angleA: SLOPE, angleB: SLOPE, remark: 'both ends plumb' });
    for (const [y, d] of [[0, 1], [D, -1]]) {
      end(b, [x + S / 2, y, S / 2], [0, d, 0], true, 'corner post–rail');
      end(b, [x + S / 2, y, d > 0 ? zr(S) - 26 : zr(yi) - 30], [0, d, 0], true, 'top rail–sloping rail');
    }
  }
  b.end();
}

/** Bearers between the front and rear frame, floor boards along the hutch with the hole for the ramp. */
function floor(k) {
  const { b, X, D, zF, xd, xr } = k, zb = zF - TB, bearers = [-X, xd, xr, X - S], fill = (a, e) => { if (e - a - S > 620) bearers.push((a + S + e) / 2 - S / 2); };
  fill(-X, xd); fill(xr, X - S);
  bearers.sort((a, e) => a - e);
  b.begin('Floor', 'bearers between front and rear, tongue-and-groove boards with the hole for the ramp');
  for (const x of bearers) {
    b.block({ name: 'Floor bearer', section: '45x70', ...KV, min: [x, S, zb - 70], max: [x + S, D - S, zb] });
    for (const [y, d] of [[0, 1], [D, -1]]) for (const dz of [-1, 1]) b.screw({ pos: [x + S / 2 + dz * 9, y, zb - 35 + dz * 14], dir: [0, d, 0], through: S, receive: 400, insertion: 50, type: 'structuralScrew5', label: 'frame–floor bearer' });
  }
  // whole boards from the rear, so the hole is two whole boards deep
  const rows = distribution(S, D - S, 120, 0, 'full').map((q) => ({ a0: D - q.a1, a1: D - q.a0, rip: q.rip }));
  const yh = D - S - 240;
  for (const q of rows) for (const [a, e] of q.a0 > yh - 1 ? [[-X, xd + S], [xr, X]] : [[-X, X]]) {
    b.block({ name: 'Floor board', section: '20x120', ...PANEL, works: true, rip: q.rip, ripCuts: q.rip ? 1 : 0, min: [a, q.a0, zb], max: [e, q.a1, zF], remark: 'tongue and groove, planed side up; untreated' });
    for (const x of bearers) if (x + S > a + 1 && x < e - 1) for (const f of q.a1 - q.a0 >= 60 ? [0.27, 0.73] : [0.5]) b.screw({ pos: [x + S / 2 + (f > 0.5 ? 7 : -7), q.a0 + f * (q.a1 - q.a0), zF], dir: [0, 0, -1], through: TB, receive: 70, insertion: 33, type: 'deckScrew', label: 'floor board–bearer' });
  }
  b.end();
  k.hole = { x0: xd + S, x1: xr, y0: yh, y1: D - S };
  ramp(k);
}

/** Ramp of three laths side by side with cross laths, from the ground up to the bearer beside the hole. */
function ramp(k) {
  const { b, xr, D, zF } = k, a = rad(40), t = S, zt = zF - TB - 6, xa = xr, L = zt / Math.sin(a), w = 3 * S, ym = D - S - 120, y0 = ym - w / 2;
  const c = Math.cos(a), s = Math.sin(a), tv = t / c, x0 = xa - zt / Math.tan(a);                      // x0: where the top face meets the ground
  b.begin('Ramp', 'three laths side by side with a cross lath every 100 mm');
  for (const y of [y0, y0 + S, y0 + 2 * S]) {
    b.part({ name: 'Ramp beam', section: '45x45', ...KV, poly: [[x0, y, 0], [x0 + (tv * c) / s, y, 0], [xa, y, zt - tv], [xa, y, zt]], n: [0, 1, 0], as: [c, 0, s], length: L, angleA: 50, angleB: 40, remark: 'lower end flat on the ground, upper end plumb against the bearer' });
    for (const e of [-1, 1]) b.screw({ pos: [xa + S, y + S / 2 + e * 10, zt - 30 - e * 4], dir: [-1, 0, -0.25], through: S * 1.031, receive: 200, insertion: 50, type: 'structuralScrew5', label: 'floor bearer–ramp' });
  }
  const n = Math.floor((L - 160) / 100);
  for (let i = 0; i <= n; i++) {
    const m = 90 + (i * (L - 170)) / n, P = (dl, h, y = y0) => [x0 + (m + dl) * c - h * s, y, (m + dl) * s + h * c];
    b.part({ name: 'Ramp lath', section: '15x27', ...PINE, poly: [P(-13.5, 0), P(13.5, 0), P(13.5, 0, y0 + w), P(-13.5, 0, y0 + w)], n: [-s, 0, c], as: [0, 1, 0], length: w, remark: 'round the edges' });
    for (const dy of [-S, 0, S]) b.screw({ pos: [P(0, 15)[0], ym + dy, P(0, 15)[2]], dir: [s, 0, -c], through: 15, receive: t, insertion: 20, type: 'woodScrew', label: 'ramp lath–ramp beam' });
  }
  b.end();
}

/** Wall between sleeping part and day part, with an opening at the front. */
function innerWall(k) {
  const { b, r, D, zF, zr, xd } = k, A = axes(b, { o: [xd, 0, 0], u: [0, 1, 0], v: [1, 0, 0] }), z1 = zr(D - S) - 55, yi = D - S, yo = S + r.door;
  const o = { u0: S, u1: yo, z0: zF, z1: zF + Math.min(r.door + 80, z1 - zF - 100) }, label = 'inner wall frame';
  b.begin('Inner wall', 'closes off the sleeping part; the opening is at the front');
  const up = (u, z, dir) => { for (const e of [-10, 10]) A.screw([u + S / 2 + e, S / 2, z], [0, 0, dir], { through: S, receive: 200, insertion: 50, type: 'structuralScrew5', label }); };
  A.block('Bottom rail', '45x45', [yo, 0, zF], [yi, S, zF + S], KV);
  for (const u of [yo + 70, (yo + yi) / 2, yi - 70]) A.screw([u, S / 2, zF + S], [0, 0, -1], { through: S, receive: 90, insertion: 65, type: 'structuralScrew5', label: 'bottom rail–floor' });
  A.block('Top rail', '45x45', [S, 0, z1 - S], [yi, S, z1], KV);
  for (const u of [yo, yi - S]) { A.block('Stud', '45x45', [u, 0, zF + S], [u + S, S, z1 - S], KV); up(u, zF, 1); up(u, z1, -1); }
  A.block('Header', '45x45', [S, 0, o.z1], [yo, S, o.z1 + S], KV);
  end(b, [xd + S / 2, yo + S, o.z1 + S / 2], [0, -1, 0], true, label);
  for (const [y, d, z] of [[0, 1, o.z1 + S / 2], [0, 1, z1 - S / 2], [D, -1, zF + 120], [D, -1, z1 - 90]]) end(b, [xd + S / 2, y, z], [0, d, 0], true, 'middle post–inner wall', 35);
  uprightBoards(A, { name: 'Inner wall board', size: '20x120', u0: S + 2, u1: yi - 2, z0: zF, top: () => z1, openings: [{ ...o, u0: S + 2 }] });
  b.end();
  k.pass = o;
}

/** Closed walls: rear and left from top to bottom, right only at the hutch. */
function walls(k) {
  const { b, X, D, zF, zr, ca } = k, clad = { size: '20x120' };
  b.begin('Rear wall boards', 'from the ground to the roof: shelter for the run too');
  uprightBoards(axes(b, { o: [0, D, 0], u: [-1, 0, 0], v: [0, -1, 0] }), { ...clad, u0: -X - TB, u1: X + TB, z0: 10, top: () => zr(D + TB) });
  b.end();
  for (const s of [-1, 1]) {
    b.begin(s < 0 ? 'Left end boards' : 'Right end boards', s < 0 ? 'from the ground to the roof' : 'only at the hutch, the run stays open under them');
    uprightBoards(axes(b, { o: [s * X, 0, 0], u: [0, 1, 0], v: [-s, 0, 0] }), { ...clad, u0: 0, u1: D, z0: s < 0 ? 10 : zF - 50, top: zr, under: S / ca });
    b.end();
  }
}

/** Facing lath or board on the frame, screwed from the outside every ± 300 mm. A: v inwards. */
function face(A, name, size, u0, u1, z0, z1, { rip = undefined, keep = 25, remark = undefined, label = 'facing lath–frame' } = {}) {
  const lying = u1 - u0 > z1 - z0, L = lying ? u1 - u0 : z1 - z0, w = lying ? z1 - z0 : u1 - u0, n = Math.max(1, Math.ceil((L - 2 * keep) / 320));
  A.block(name, size, [u0, -FT, z0], [u1, 0, z1], { ...PINE, rip, ripCuts: rip ? 1 : 0, remark });
  for (let i = 0; i <= n; i++) for (const e of w >= 60 ? [-w / 2 + 16, w / 2 - 16] : [0]) {
    const l = keep + (i * (L - 2 * keep)) / n + (w >= 60 ? (e > 0 ? 4 : -4) : 0);
    A.screw(lying ? [u0 + l, -FT, (z0 + z1) / 2 + e] : [(u0 + u1) / 2 + e, -FT, z0 + l], [0, 1, 0], { through: FT, receive: S, insertion: 28, type: 'deckScrew', label });
  }
}
/** Mesh in the plane of the frame. */
function mesh(k, A, u0, u1, z0, z1) {
  k.m2 = (k.m2 ?? 0) + ((u1 - u0 + 60) * (z1 - z0 + 60)) / 1e6;
  k.b.cladding({ name: 'Welded mesh 13 × 13', poly: [[u0, 0, z0], [u1, 0, z0], [u1, 0, z1], [u0, 0, z1]].map((q) => A.p(...q)), n: A.d(0, -1, 0), as: A.d(1, 0, 0), ...MESH, kg: ((u1 - u0) * (z1 - z0) * 1.2) / 1e6 });
}

/** Facing of the front frame, mesh beside the ramp and mesh in the right end of the run. */
function front(k) {
  const { b, A, X, D, zF, ztf, xd } = k, xi = xd + S;
  b.begin('Front facing', 'laths over the edges of the mesh and the joints of the frame');
  mesh(k, A, -X + S, xd, S, zF - 95);
  for (const s of [-1, 1]) face(A, 'Corner lath', '21x69', s < 0 ? -X - TB : X - S, s < 0 ? -X + S : X + TB, 10, ztf - 2, { rip: S + TB, remark: 'covers the end grain of the side boards' });
  face(A, 'Middle lath', '21x43', xd + 1, xi - 1, 10, ztf - 2);
  for (const [a, e] of [[-X + S, xd + 1], [xi - 1, X - S]]) {
    face(A, 'Bottom rail lath', '21x43', a, e, 1, 44); face(A, 'Top rail lath', '21x43', a, e, ztf - 45, ztf - 2);
    face(A, 'Front board', '21x95', a, e, zF - 95, zF, { label: 'front board–floor rail' });
  }
  b.end();
  const R = axes(b, { o: [X, 0, 0], u: [0, 1, 0], v: [-1, 0, 0] }), zb = zF - 50;
  b.begin('Mesh of the right end', 'mesh clamped under laths');
  mesh(k, R, S, D - S, S, zF - 90);
  for (const [a, e] of [[0, 43], [D - 43, D]]) face(R, 'Clamping lath', '21x43', a, e, 1, zb, { label: 'clamping lath–frame' });
  face(R, 'Clamping lath', '21x43', 43, D - 43, 1, 44, { label: 'clamping lath–frame' }); face(R, 'Clamping lath', '21x43', 43, D - 43, zb - 43, zb, { label: 'clamping lath–frame' });
  b.end();
}

/** One door leaf between u0/u1 and z0/z1, flush with the frame: 45 × 45 with mesh under laths or with boards. */
function leaf(k, { name, u0, u1, z0, z1, left, boards, low = false }) {
  const { b, A } = k;
  b.begin(name, boards ? 'frame 45 × 45, boards screwed from the inside' : 'frame 45 × 45, mesh clamped under laths');
  for (const [a, e] of [[u0, u0 + S], [u1 - S, u1]]) A.block('Door stile', '45x45', [a, 0, z0], [e, S, z1], KV);
  for (const z of [z0, z1 - S]) {
    A.block('Door rail', '45x45', [u0 + S, 0, z], [u1 - S, S, z + S], KV);
    for (const [u, d] of [[u0, 1], [u1, -1]]) for (const e of [-10, 10]) A.screw([u, S / 2 + e * 0.6, z + S / 2 + e], [d, 0, 0], { through: S, receive: 400, insertion: 50, type: 'structuralScrew5', label: 'door stile–door rail (+ glue)' });
    b.glue(2);
  }
  if (boards) uprightBoards(A, { name: 'Door board', size: '20x120', u0, u1, z0, top: () => z1 });
  else {
    mesh(k, A, u0 + S, u1 - S, z0 + S, z1 - S);
    for (const [a, e] of [[u0, u0 + 43], [u1 - 43, u1]]) face(A, 'Door lath', '21x43', a, e, z0, z1, { label: 'door lath–door frame' });
    for (const z of [z0, z1 - 43]) face(A, 'Door lath', '21x43', u0 + 43, u1 - 43, z, z + 43, { label: 'door lath–door frame' });
  }
  const yv = boards ? -TB : -FT, s = left ? 1 : -1, ue = left ? u0 : u1, ul = left ? u1 : u0;
  for (const z of [z0 + 21.5, z1 - 21.5]) b.hardware({ id: 'teeHinge', pos: [ue + s * 150, yv, z], n: [0, -1, 0], as: [1, 0, 0], hingeAxis: [0, 0, 1], pin: [ue, yv, z], size: [300, 40, 3], label: 'T-hinge', explanation: 'long leaf on the door rail, short leaf on the lath of the post' });
  b.hardware({ id: 'hasp', pos: [ul - s * 13, -FT, low ? z0 + 21 : z1 - 21], n: [0, -1, 0], as: [1, 0, 0], size: [110, 35, 4], label: 'hasp', explanation: 'close it with a snap hook: a fox or marten opens a loose hook' });
  b.hardware({ id: 'pullHandle', pos: [ul - s * 22, yv, (z0 + z1) / 2], n: [0, -1, 0], as: [0, 0, 1], size: [150, 25, 4], label: 'door handle' });
  b.article('carabiner', 1, 'through the hasp');
  b.end();
}

function doors(k) {
  const { X, zF, ztf, xd } = k, l = { u0: -X + S + 1, u1: xd - GAP }, r = { u0: xd + S + GAP, u1: X - S - 1 }, up = { z0: zF + GAP, z1: ztf - S - GAP };
  leaf(k, { name: 'Door of the sleeping part', ...l, ...up, left: true, boards: true });
  leaf(k, { name: 'Mesh door of the day part', ...r, ...up, left: false, boards: false, low: true });
  leaf(k, { name: 'Mesh door of the run', ...r, z0: S + GAP, z1: zF - 95 - GAP, left: false, boards: false });
  k.doorW = r.u1 - r.u0;
}

/** Roof in one piece: boards down the slope on laths, hinged on the rear wall. */
function roof(k) {
  const { b, X, D, ca, sa, zr } = k, ya = -FT - 130, ye = D + TB + 90, L = (ye - ya) / ca, d = [0, ca, -sa], n = [0, sa, ca];
  const Q = bevelledSurface([0, ya, zr(ya)], d, n), x1 = X + TB + 60, sOf = (y) => (y - ya) / ca;
  b.begin('Hinged roof', 'one piece: boards on laths outside the front and rear wall and inside the end walls');
  const lath = (name, s0) => b.part({ name, section: '45x45', ...KV, poly: [Q(s0, -x1 + 5, -S), Q(s0, x1 - 5, -S), Q(s0 + S, x1 - 5, -S), Q(s0 + S, -x1 + 5, -S)], n, as: [1, 0, 0], length: 2 * x1 - 10 });
  const s1 = sOf(-FT) - 6 - S, s2 = sOf(D + TB) + 3 + S * (sa / ca);
  lath('Front roof lath', s1); lath('Rear roof lath', s2);
  const inner = [], sa0 = sOf(S) + 12, sa1 = sOf(D - S) - 35;      // clear of the rear top rail when the roof turns up
  for (const x0 of [-X + S + 32, X - 2 * S - 32]) {
    inner.push(x0);
    b.part({ name: 'Inner roof lath', section: '45x45', ...KV, poly: [Q(sa0, x0, -S), Q(sa0, x0 + S, -S), Q(sa1, x0 + S, -S), Q(sa1, x0, -S)], n, as: d, length: sa1 - sa0, remark: 'keeps the roof square and in place' });
  }
  const up = (s, x) => b.screw({ pos: Q(s, x, -S), dir: n, through: S, receive: TB, insertion: 13, type: screwType(58, true), label: 'roof lath–roof board (from below)' });
  for (const q of distribution(-x1, x1, 120, 0, 'full')) {
    b.part({ name: 'Roof boarding (råspont)', section: '20x120', ...PANEL, works: true, rip: q.rip, ripCuts: q.rip ? 1 : 0, poly: [Q(0, q.a0), Q(0, q.a1), Q(L, q.a1), Q(L, q.a0)], n, as: d, length: L, remark: 'tongue and groove, down the slope' });
    const lo = Math.max(q.a0, -x1 + 5) + 10, hi = Math.min(q.a1, x1 - 5) - 10;
    for (const s0 of [s1, s2]) for (const x of hi - lo > 40 ? [lo + 8, hi - 8] : [(lo + hi) / 2]) up(s0 + S / 2, x);
    for (const x0 of inner) {
      const a = Math.max(q.a0, x0) + 8, c = Math.min(q.a1, x0 + S) - 8;
      if (c - a >= 0) for (const f of [0.12, 0.5, 0.88]) up(sa0 + f * (sa1 - sa0), (a + c) / 2);
    }
  }
  roofCovering(b, Q, { kind: 'capSheet', s0: -5, s1: L + 5, x0: -x1 - 5, x1: x1 + 5, h: TB, n });
  roofArticles(b, 'capSheet', (2 * x1 * L) / 1e6);
  dripEdge(b, Q, { s0: -5, s1: L + 5, x0: -x1 - 5, x1: x1 + 5, hTop: TB + 3, flap: 40, edges: ['begin', 'end', 'left', 'right'], dir: d });
  const zb = Q(s2, 0, -S)[2];
  for (const x of [-X + 180, 0, X - 180]) hinge(b, { kind: 'hinge75', pos: [x, D + TB, zb - 19], n: [0, 1, 0], as: [1, 0, 0], hingeAxis: [1, 0, 0], group: 'roof', explanation: 'one leaf on the rear wall, the other under the rear roof lath' });
  for (const s of [-1, 1]) b.hardware({ id: 'lidStay', count: s > 0 ? 1 : 0, pos: [s * (X - S), D / 2, zr(D / 2) - 23], n: [-s, 0, 0], as: [0, ca, -sa], size: [140, 25, 4], label: 'lid stay (gas strut)', explanation: 'holds the roof open' });
  for (const s of [-1, 1]) b.hardware({ id: 'cabinHook', pos: [s * (X - 12), -FT, k.ztf - 62], n: [0, -1, 0], as: [0, 0, 1], size: [90, 20, 3], label: 'casement stay (holds the roof)', explanation: 'eye under the front roof lath, hook on the corner lath: wind and foxes do not lift the roof' });
  b.end();
  Object.assign(k, { x1, ya, ye, zTop: Q(0, 0, TB)[2], kg: ((2 * x1 * L) / 1e6) * (TB * 0.48 + 4) + 8 * x1 * 0.001 + 4 });
}

/** Loose bench in the day part: the shelf that the rules ask for, to sit on and to hide under. */
function bench(k) {
  const { b, X, D, zF } = k, x1 = X - S - 12, x0 = x1 - 240, L = Math.min(500, D - 2 * S - 60), y0 = 2 * S, y1 = y0 + L, zt = zF + 260;
  b.newUnit();
  b.begin('Bench', 'loose in the day part: to sit on and to hide under');
  const ys = [[y0, 1], [y1, -1]];
  for (const i of [0, 1]) {
    const a = x0 + i * 120, e = a + 120;
    b.block({ name: 'Bench board', section: '20x120', ...PANEL, works: true, min: [a, y0, zt - TB], max: [e, y1, zt], remark: 'sand the edges' });
    for (const [y, d] of ys) {
      b.block({ name: 'Bench leg board', section: '20x120', ...PANEL, works: true, min: [a, Math.min(y, y + d * TB), zF], max: [e, Math.max(y, y + d * TB), zt - TB] });
      const ym = y + d * (TB + S / 2);
      for (const dx of [30, 90]) {
        b.screw({ pos: [a + dx, ym, zt - TB - S], dir: [0, 0, 1], through: S, receive: TB, insertion: 13, type: screwType(58, true), label: 'bench rail–board (from below)' });
        b.screw({ pos: [a + dx + 8, y + d * (TB + S), zt - TB - S / 2 - 4], dir: [0, -d, 0], through: S, receive: TB, insertion: 13, type: screwType(58, true), label: 'bench rail–leg (from inside)' });
      }
    }
  }
  for (const [y, d] of ys) b.block({ name: 'Bench rail', section: '45x45', ...KV, min: [x0, Math.min(y + d * TB, y + d * (TB + S)), zt - TB - S], max: [x1, Math.max(y + d * TB, y + d * (TB + S)), zt - TB] });
  b.end();
}

function report(k) {
  const { b, p, r, X, D, zF, hole, xd, xr } = k;
  const area = ((2 * X - 3 * S) * (D - 2 * S) - (hole.x1 - hole.x0) * (hole.y1 - hole.y0)) / 1e6, need = p.count === 1 ? r.alone : Math.max(r.alone, p.count * r.each), runM2 = ((2 * X - 2 * S) * (D - 2 * S)) / 1e6;
  if (area < need) b.message('error', `Too small: ${p.count} rabbits of this weight need ${need.toFixed(2)} m² of floor and the hutch has ${area.toFixed(2)} m². Make it longer or deeper.`);
  k.b.cladding({ name: 'Welded mesh 13 × 13', poly: [[-X, 0, 0], [X, 0, 0], [X, D, 0], [-X, D, 0]], n: [0, 0, -1], as: [1, 0, 0], ...MESH, kg: 2 });
  k.m2 += (2 * X * D) / 1e6 + 0.1;
  b.article('chickenWire', Math.ceil(k.m2 * 11) / 10, 'doors, run and under the whole run (10 % overlap)');
  b.article('meshStaples', 1, 'mesh to the frame every 50 mm, before the laths go on');
  b.bending({ name: 'Floor boards (a child kneels in the hutch)', L: Math.max(xr - xd, X - S - xr) - S, t: TB, w: 120, n: 2, P: 400 });
  b.bending({ name: 'Roof boards (snow 2.5 kN/m²)', L: D, t: TB, w: 1000, P: 0.625 * 2.2e-3 * 1000 * D, duration: 'medium' });
  b.infoLine('Outside dimension (W × D × H)', `${Math.round(2 * k.x1 + 10)} × ${Math.round(k.ye - k.ya)} × ${Math.round(k.zTop)} mm`);
  b.infoLine('Floor of the hutch', `${area.toFixed(2)} m² (needed: ${need.toFixed(2)} m² for ${p.count}, SJVFS 2019:15), at least ${r.height} mm high`);
  b.infoLine('Run', `${runM2.toFixed(2)} m² on the ground, ${p.run} mm high`);
  b.infoLine('Sleeping part', `${xd + X - S} × ${D - 2 * S} mm, opening ${k.pass.u1 - k.pass.u0} × ${Math.round(k.pass.z1 - zF)} mm`);
  b.infoLine('Roof', `approx. ${Math.round(k.kg)} kg, hinged: you lift half of it at the front`);
  b.message('info', 'Rules: the floor area is the minimum of SJVFS 2019:15 (read 2026-12-26). Rabbits need far more room to run: let them out into a larger pen every day. New rules for pets are being prepared; check jordbruksverket.se before you build.');
  b.message('info', 'Lay straw on the floor, more in the sleeping part. Give hay all day and branches to gnaw. Below 0 °C outdoors: water that does not freeze, or fresh lukewarm water at least twice a day.');
  b.message('info', `Choose the place with care: at ± ${Math.round(balance(b).kg)} kg this hutch is not made to be moved. The grass in the run is gone after a few weeks; cover the soil with straw or wood chips and replace it when it is dirty.`);
  b.message('info', 'Rabbits gnaw on everything: all timber is untreated. Paint only the outside and let it dry well; keep paint, felt and foam out of their reach.');
  b.message('info', 'Set the hutch level on paving slabs, in the shade in summer and with the closed rear wall to the wind. The mesh under the run stops digging, both ways; cover it with 50 mm of sand or turf.');
  sizes(k); steps(k);
}

function sizes({ b, X, D, zF, zTop, ztf, xd, ye, zr, x1 }) {
  b.size('front', [-X - TB, 0, 0], [X + TB, 0, 0], 'h', 'lower', 0);
  b.size('front', [-X, 0, zF], [xd, 0, zF], 'h', 'lower', 1);
  b.size('front', [xd + S, 0, zF], [X - S, 0, zF], 'h', 'lower', 1);
  b.size('front', [x1, 0, 0], [x1, 0, zF], 'v', 'right', 0);
  b.size('front', [x1, 0, zF], [x1, 0, ztf], 'v', 'right', 0);
  b.size('front', [-x1, 0, 0], [-x1, 0, zTop], 'v', 'left', 0);
  b.size('side', [0, 0, 0], [0, D + TB, 0], 'h', 'lower', 0);
  b.size('side', [0, ye, 0], [0, ye, zr(D)], 'v', 'right', 0);
}

function steps({ b }) {
  b.step('Build the front and rear frame flat on the ground: posts, bottom rails, floor rails, then the top rail over the posts. Check the diagonals.');
  b.step('Stand both frames up and join them with the end rails and the floor bearers. Screw the floor boards on, the short ones beside the hole at the rear.');
  b.step('Set the inner wall on the floor and screw it through the middle posts and into the floor bearer.');
  b.step('Screw the wall boards on from the inside: first the ends, then the rear over their edges.');
  b.step('Lay the hutch on its back. Staple the mesh over the openings of the run and under the whole bottom, then screw the laths over its edges.');
  b.step('Screw the laths on the ramp and fix it to the bearer beside the hole.');
  b.step('Make the doors 3 mm smaller than their openings on every side (1 mm at the hinges), staple mesh or screw boards on and hang them on two hinges each.');
  b.step('Build the roof upside down on a flat floor, nail on the roofing felt and drip edges, and hinge it to the rear wall with someone to hold it.');
  b.step('Paint the outside. Put the bench in the day part and straw on the floor.');
}
