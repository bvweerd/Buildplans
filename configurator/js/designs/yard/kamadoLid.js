// The big lid of the kamado cart: frames of uprights and rafters, walls of tongue-and-groove boards, a flat roof with EPDM, and
// two gas springs. It turns 90° backwards on a low fixed back: then its rear wall is a shelf, its roof a screen and its front wall a
// short canopy. The hinge lies UPS above the worktop: so the centre of gravity stays close above it, and the open lid does not fall
// back hard. Local coordinates from the hinge line: u along x, v from the hinge to the front, w up (lid closed); worktop w = −UPS.
import { axes, bevelledSurface, distribution, panel } from '../../blocks/basis.js';
import { gasSprings } from '../../blocks/gasSpring.js';
import { openDome } from '../../blocks/kamadoUnit.js';
import { smallRoof } from '../../blocks/postBox.js';
import { boundsOf, norm, volume } from '../../core/geo.js';

const S = 45, G = 25, WT = 17, HANG = 40, TAN = 0.07, RAFT = 70, UP = 25, CLEAR = 60, UPS = 120;
const P = { groups: ['structural'] };                                                 // lighter than treated timber, and dry in use

/** Sizes of the lid: everything follows from the worktop and the top of the kamado. */
export function lidSizes(k) {
  const { yF, xe, m, e, sides } = k, yH = k.yR + S, zH = k.H + UPS, D = yH - yF, C = Math.hypot(1, TAN), zT = (v) => m.up + CLEAR - UPS + (yH - v) * TAN, zU = (v) => zT(v) - RAFT * C;   // the rafters lie beside the dome, not above it
  const [u0, u1] = [xe[0] - G, xe[1] + G], s = sides[0].s;
  // middle frame beside the kamado, clear of its hinge and handle; a second one when the cabinet is wide
  const mid = [s > 0 ? e : -e - S], far = s > 0 ? u1 - e : -e - u0;
  if (far > 900) mid.push(s * (e + far / 2) - S / 2);
  return { D, yH, zH, zU, zT, C, u0, u1, mid: mid.sort((a, b) => a - b), vF: D + G, s };
}

/** Local axes of the lid, closed or open. */
export const lidAxes = (b, q, open) => axes(b, { o: [0, q.yH, q.zH], u: [1, 0, 0], v: open ? [0, 0, 1] : [0, -1, 0], w: open ? [0, 1, 0] : [0, 0, 1] });

export function buildLid(b, k, q, A) {
  const from = b.parts.length, other = b.otherShapes?.length ?? 0;
  b.newUnit();
  b.begin('Lid', 'frames first, then the walls and the roof; light timber, because every kilo counts');
  frames(b, A, q); walls(b, A, q); roof(b, A, q);
  shield(b, A, k, q);
  b.end();
  let kg = 6, cv = 6 * q.D / 2, cw = 6 * 200;                                     // drip edges, hinges, handles and screws
  const add = (d, g) => { const c = [0, 1, 2].map((i) => { const x = boundsOf(d)[i]; return (x[0] + x[1]) / 2; }); kg += g; cv += g * A.vOf(c); cw += g * A.zOf(c); };
  for (const d of b.parts.slice(from)) add(d, volume(d) * 1e-9 * b.cat.density(d.group));
  for (const d of b.otherShapes.slice(other)) if (d.kg) add(d, d.kg);
  return { kg, cv: cv / kg, cw: cw / kg };
}

function frames(b, A, { zT, zU, C, u0, u1, mid, vF, s }) {
  const low = UP - UPS, zTop = (v) => zT(v) - 1, lap = { through: S, receive: S, insertion: 35, type: 'structuralScrew5', label: 'rafter–upright' };
  // every frame: [low face of the upright, its width, low face of the rafter]
  const list = /** @type {[number, number, number][]} */ ([[u0, 70, u0 + 70], ...mid.map((x) => [x, S, s > 0 ? x + S : x - S]), [u1 - 70, 70, u1 - 70 - S]]);
  for (const [i, [x, w, r]] of list.entries()) {
    const size = `45x${w}`, end = i === 0 || i === list.length - 1;
    // [v, foot, name, low face, width]: at the ends the rear upright stands on the inside of the rafter, above a stud of the fixed back
    const out = r > x ? 1 : -1, studs = /** @type {[number, number, string, number, number][]} */ ([[vF - S, low, 'Lid upright', x, w], end ? [WT, 5, 'Lid upright', r + out * S, S] : [WT, 5, 'Lid upright', x, w], ...(end ? [[330, 57 - UPS, 'Side stud', x, w]] : [])]);
    for (const [v, w0, name, xs, ws] of studs) {
      A.block(name, ws === S ? '45x45' : size, [xs, v, w0], [xs + ws, v + S, zTop(v + S)], { ...P, remark: 'top level with the rafter' });
      const dir = xs < r ? -1 : 1, face = dir < 0 ? r + S : r;
      for (const [dv, dz] of [[14, 18], [31, 48]]) A.screw([face, v + dv, zT(v + S) - dz], [dir, 0, 0], lap);
    }
    A.part('Lid rafter', '45x70', [[r, WT, zT(WT) - RAFT * C], [r, vF, zT(vF) - RAFT * C], [r, vF, zT(vF)], [r, WT, zT(WT)]], [1, 0, 0], [0, 1, -TAN], { ...P, remark: 'both ends plumb' });
  }
  // lath behind the front: stiffens it and carries the rubber buffers on the worktop
  A.block('Front lath', '45x45', [u0, vF - 2 * S, low], [u1, vF - S, low + S], P);
  for (const [x, w] of list) {
    for (const d of [12, w - 12]) A.screw([x + d, vF - 2 * S, low + 22], [0, 1, 0], { through: S, receive: S, insertion: 35, type: 'structuralScrew5', label: 'front lath–upright' });
  }
  // corners at the rear: a lath, and a cleat along the side wall for the ball stud of the gas spring
  for (const [x, xc, d] of [[u0, u0, 1], [u1 - S, u1 - 70, -1]]) {
    A.block('Corner lath', '45x45', [x, WT, 5], [x + S, WT + S, zTop(WT + S)], P);
    const w0 = springStud(zU)[1] - S / 2;
    A.block('Spring cleat', '45x70', [xc, WT + S, w0], [xc + 70, 330, w0 + S], P);
    for (const t of [15, 50]) A.screw([xc + (d > 0 ? t : 70 - t), 330 + S, w0 + 22], [0, -1, 0], { through: S, receive: 200, insertion: 55, type: 'structuralScrew5', label: 'side stud–spring cleat' });
    for (const dw of [14, 31]) A.screw([x + S / 2, WT, w0 + dw], [0, 1, 0], { through: S, receive: 200, insertion: 55, type: 'structuralScrew5', label: 'corner lath–spring cleat' });
  }
  const xb = [u0 + 170, u1 - 170];
  for (const x of xb) b.hardware({ id: 'lidBuffer', pos: A.p(x, vF - 1.5 * S, low), n: A.d(0, 0, -1), as: A.d(1, 0, 0), size: [35, 35, UP - 1], label: 'rubber buffer (lid)', explanation: 'under the front lath; the lid rests on it, with 25 mm of room for fingers' });
}

function walls(b, A, { zT, u0, u1, vF }) {
  const o = { size: '17x95', gap: 0, narrow: 40, outside: true, filter: /^(Lid upright|Side stud|Corner lath|Spring cleat)$/, extra: { groups: ['panel'], remark: 'tongue and groove, tongue up' } };
  const low = -UPS - HANG, inner = (v, d) => axes(b, { o: A.p(0, v, 0), u: A.d(1, 0, 0), v: A.d(0, d, 0), w: A.d(0, 0, 1) });
  panel(inner(vF, 1), { ...o, name: 'Lid board (front)', s: [u0 - WT, u1 + WT], r: [low, zT(vF + WT)], surface: 0, side: 1, visible: 'front', label: 'upright–front board' });
  panel(inner(WT, -1), { ...o, name: 'Lid board (rear)', s: [u0, u1], r: [5, zT(WT)], surface: 0, side: 1, label: 'upright–rear board' });
  for (const [x, d] of [[u0, -1], [u1, 1]]) {
    const B = axes(b, { o: A.p(x, 0, 0), u: A.d(0, 1, 0), v: A.d(d, 0, 0), w: A.d(0, 0, 1) }), wT = zT(0) - 95;
    panel(B, { ...o, name: 'Lid board (side)', s: [0, vF], r: [low, wT], surface: 0, side: 1, visible: 'front', label: 'upright–side board' });
    B.part('Lid board (side, top)', '17x95', [[0, 0, wT], [vF, 0, wT], [vF, 0, zT(vF)], [0, 0, zT(0)]], [0, 1, 0], [1, 0, 0], { ...o.extra, visible: 'front', remark: 'top sawn to the slope of the roof' });
    for (const [v, t] of [[WT, S], [330, 70], [vF - S, 70]]) for (const [dv, f] of [[12, 0.3], [33, 0.7]]) B.screw([v + dv, -t, wT + f * (zT(v + S) - wT)], [0, 1, 0], { through: t, receive: WT, insertion: 10, type: 'structuralScrew5', label: 'upright–side board (from inside)' });
  }
}

function roof(b, A, { zT, C, u0, u1, mid, vF, s }) {
  // the last board has to reach the rafters: a little more overhang at the rear when it would be too narrow
  const rest = ((vF + WT + 8) * C) % 95, v0 = -8 - Math.max(0, 47 - rest) / C, front = Math.min(25, 94 - Math.max(47, rest));
  const dir = norm(A.d(0, 1, -TAN)), n = norm(A.d(0, TAN, 1)), Q = bevelledSurface(A.p(0, v0, zT(v0)), dir, n), supports = [u0 + 70 + S / 2, ...mid.map((x) => (s > 0 ? x + 1.5 * S : x - S / 2)), u1 - 70 - S / 2];
  smallRoof(b, Q, { Ls: (vF + WT + front - v0) * C, x0: u0 - WT - 20, x1: u1 + WT + 20, n, dir, supports, from: (WT - v0) * C, to: (vF - v0) * C, flap: 30, label: 'roof boarding–lid rafter' });
}

/** Aluminium sheet on washers in front of the rear wall: with the lid open it lies right behind the open dome. */
function shield(b, A, k, { zU, u0, u1, mid, s }) {
  const a = s > 0 ? u0 + 165 : mid.at(-1) + S + 5, c = s > 0 ? mid[0] - 5 : u1 - 165, h = Math.min(420, zU(0) - 60), kg = ((c - a) * h * 2.7) / 1e6;
  b.cladding({ name: 'Heat shield (aluminium)', poly: [A.p(a, WT + 10, 40), A.p(c, WT + 10, 40), A.p(c, WT + 10, 40 + h), A.p(a, WT + 10, 40 + h)], n: A.d(0, 1, 0), as: A.d(1, 0, 0), t: 1, kg, colour: '#d5d8da' });
  b.article('aluSheet1', Math.ceil(((c - a) * h * 1.05) / 1e5) / 10, 'heat shield in the lid behind the kamado, on 10 mm of washers so air flows behind it');
}

/** Ball stud of the gas spring on the lid [v, w]; lower in a low lid, clear of the rafter. */
const springStud = (zU) => [115, Math.min(168, zU(115) - 25)];

/** Low fixed back on the worktop, on studs that run down to the base beam: the lid hinges on their top. */
export function fixedBack(b, k, q) {
  const { yi, H, yR } = k, { yH, zH, u0, u1, mid } = q, z0 = k.z0, xs = [u0 + 102, ...mid.map((x) => x - 12), u1 - 172];
  b.begin('Packing blocks', 'on the base beam, before the back studs cover their screws');
  for (const x of xs) {
    b.block({ name: 'Packing block', section: '45x70', min: [x + 12, yi + S, z0], max: [x + 57, yR, z0 + 95], remark: 'between base beam and stud' });
    for (const dz of [20, 72]) b.screw({ pos: [x + 24, yR, z0 + dz + 6], dir: [0, -1, 0], through: 70, receive: S, insertion: 30, type: 'structuralScrew6', label: 'packing block–base beam' });
  }
  b.end();
  b.begin('Fixed back', 'studs behind the worktop, down to the base beam, with boards screwed from behind');
  for (const x of xs) {
    b.block({ name: 'Back stud', section: '45x70', min: [x, yR, z0], max: [x + 70, yH, zH - 5], remark: 'carries a hinge of the lid' });
    const screw = (dx, z, label) => b.screw({ pos: [x + dx, yH, z], dir: [0, -1, 0], through: S, receive: 70, insertion: 55, type: 'structuralScrew6', label });
    for (const dz of [20, 72]) screw(44, z0 + dz, 'back stud–packing block');
    for (const dx of [20, 50]) screw(dx, H - 34 - 22, 'back stud–hinge beam');
  }
  panel(axes(b, { o: [0, yR, 0], v: [0, -1, 0] }), { name: 'Back board (fixed back)', size: '22x120', s: k.xe, r: [H + 1, zH - 5], surface: 0, side: 1, gap: 0, distribution: 'equal', outside: true, filter: /^Back stud$/, visible: 'front', extra: { groups: ['panel'] }, label: 'back stud–board' });
  b.end();
  const a = -k.e + 30, c = k.e - 30, y = yR - 33;
  b.cladding({ name: 'Heat shield (aluminium)', poly: [[a, y, H + 8], [c, y, H + 8], [c, y, zH - 12], [a, y, zH - 12]], n: [0, 1, 0], as: [1, 0, 0], t: 1, kg: 0.3, colour: '#d5d8da' });
  b.article('aluSheet1', Math.ceil(((c - a) * (UPS - 20) * 1.05) / 1e5) / 10, 'heat shield behind the kamado, on 10 mm of washers');
}

/** Hinges, handles, gas springs and the stays that lock the open lid. Returns what gasSprings() worked out. */
export function lidHardware(b, k, q, A, body, open) {
  const { D, u0, u1, mid, vF, zU, yH, zH } = q, F = axes(b, { o: [0, yH, zH], v: [0, -1, 0] });
  for (const x of [u0 + 137, ...mid.map((x) => x + S / 2), u1 - 137]) b.hardware({ id: 'teeHinge', pos: A.p(x, 0, 118), n: A.d(0, -1, 0), as: A.d(0, 0, 1), hingeAxis: [1, 0, 0], pin: [x, yH, zH], leaf: { dir: [0, 0, -1], n: [0, 1, 0] }, group: 'lid', size: [220, 40, 3], label: 'T-hinge (lid)', explanation: 'long leaf on the rear wall and through it into the upright, short leaf on the back stud' });
  // block on the worktop at both ends: fixed ball stud in front, foot of the stay behind it
  const wA = 22 - UPS, a = [320, wA], l = springStud(zU), sA = [255, wA], sL = [352, 20];
  const g = gasSprings({ ...body, a, l, arm: D });
  // bolts beside a seam between two worktop boards (150 apart), not in it
  const clear = (v, d) => { let x = v; for (let t; (t = (yH - x + k.yi) % 150) < 18 || t > 126;) x += d; return x; };
  for (const s of [-1, 1]) {
    const xo = s < 0 ? u0 + G + 12 : u1 - G - 12, xi = xo - s * S, n = [-s, 0, 0];
    F.block('Spring block', '45x45', [xo, 215, -UPS], [xi, 400, S - UPS], { ...P, chamfer: { direction: [0, 0, 1], size: 10 }, remark: 'bolted through the worktop' });
    for (const v of [clear(280, 1), clear(352, 1)]) b.bolt({ pos: F.p(xo - s * 22, v, S - UPS), dir: [0, 0, -1], clamp: S + 34, d: 8, label: 'spring block–worktop' });
    const stud = (R, /** @type {number[]} */ [v, w], id, label, explanation) => b.hardware({ id, pos: R.p(R === F ? xi : xi + s * 12, v, w), n, as: R.d(0, 0, 1), size: [40, 30, 4], label, explanation });
    stud(F, a, 'gasSpring540', 'gas spring, foot with ball stud', `gas spring ${g.F} N, 540 mm between the ball studs, stroke 230 mm; thin rod down when the lid is shut; plate with 2 bolts M6 through the block`);
    stud(A, l, 'ballStud', 'ball stud of the gas spring (lid)', 'plate with 2 bolts M6 through the spring cleat');
    const pA = F.p(xi - s * 24, ...a), pL = A.p(xi - s * 24, ...l);
    rod(b, pA, pL, 9, '#c4c7ca', 'Gas spring (rod)'); rod(b, pL, pA, 20, '#2b2d30', 'Gas spring', 270);
    stud(F, sA, 'lockStay', 'locking stay (foot)', 'locks by itself when the lid is open; one on each side, bolted with M6');
    const tA = F.p(xi - s * 6, ...sA), tL = A.p(xi - s * 6, ...sL);
    if (open) rod(b, tA, tL, 18, '#8a8d91', 'Locking stay', undefined, 5);
    b.hardware({ id: 'pullHandle', pos: A.p(s < 0 ? u0 - WT : u1 + WT, vF - 24, 170 - UPS), n: A.d(s, 0, 0), as: A.d(0, 0, 1), size: [150, 30, 3], label: 'handle (lid)' });
  }
  return { ...g, stay: stayForce(body, sA, sL), stayL: Math.hypot(sA[0] + sL[1], sL[0] - sA[1]), heat: k.e + S + 75 - 12 - S - 34 - k.R };
}

/** Moment in Nm that the open lid lays on the stays, their lever in mm and the force per stay for an extra moment M (Nm). */
function stayForce({ kg, cw }, sA, sL) {
  const L = Math.hypot(sA[0] + sL[1], sL[0] - sA[1]), lever = Math.abs(-sA[0] * sL[0] - sA[1] * sL[1]) / L;
  return (M) => ((((kg * 9.81 * cw) / 1000 + M) / lever) * 1000) / 2;
}

/** Bar between two points in a plane of constant x (display). len: only the first part of it. */
export function rod(b, p, q, w, colour, name, len = undefined, t = w) {
  const d = [0, q[1] - p[1], q[2] - p[2]], L = Math.hypot(...d), e = d.map((x) => x / L), m = [0, -e[2] * w / 2, e[1] * w / 2], E = p.map((x, i) => x + e[i] * Math.min(L, len ?? L));
  const at = (c, f) => [c[0] - t / 2, c[1] + f * m[1], c[2] + f * m[2]];
  b.cladding({ name, poly: [at(p, -1), at(E, -1), at(E, 1), at(p, 1)], n: [1, 0, 0], as: e, t, colour });
}

/** Room round the kamado: closed above the cap, open between the dome and the screen and canopy. */
export function lidClearance(k, q) {
  const o = openDome(k.m), vent = Math.hypot(q.yH - UPS - HANG, q.D + UPS - k.m.up);
  return { cap: Math.round(q.zT(q.yH + 60) + UPS - k.m.up), screen: Math.round(q.zT(k.m.D) - Math.max(0, o.back - q.yH)), canopy: Math.round(q.vF - 2 * S - o.high), vent: Math.round(vent) };
}
