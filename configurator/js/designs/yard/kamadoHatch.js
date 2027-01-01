// The hatch of the kamado hut: a boarded leaf that hangs from the front beam over the opening and swings up on two gas springs
// into an awning. Local axes: u along x, v outwards from the hinge line, w up; the leaf hangs in w = −L … 0 when it is shut.
import { axes, distribution } from '../../blocks/basis.js';
import { HATCH_SPRING, hatchSprings } from '../../blocks/gasSpring.js';
import { volume } from '../../core/geo.js';
import { OPEN, S } from './kamadoHutShell.js';
import { rod } from './kamadoLid.js';

const HT = 17, GAP = 3, LIGHT = { groups: ['structural'] };                      // light, dry timber: every kilo hangs on the springs
const FOOT = 732, STUD = 283, STAY = 352;                                          // ball studs and stay, along post and hatch from the hinge
const RAILS = [0, 215, 408];                                                        // tops of the upper rails, from the hinge down
/** Bar or board in the plane of the hatch: from [u, v, w] to [u, w], its thickness outwards along v. */
const bar = (A, name, size, [u0, v, w0], [u1, w1], extra) => A.part(name, size, [[u0, v, w0], [u1, v, w0], [u1, v, w1], [u0, v, w1]], [0, 1, 0], Math.abs(u1 - u0) > Math.abs(w1 - w0) ? [1, 0, 0] : [0, 0, 1], extra);
/** Gust in m/s the open hatch has to stand, and its pressure in N/mm² (cp 1.3, free canopy). */
export const GUST = 10, press = (v) => 1.3 * 0.625 * v * v * 1e-6;

export function hatch(b, h, open) {
  const { X, Xi, yf, zh, L, dark } = h, th = open ? OPEN : 0, c = Math.cos(th), n = Math.sin(th), from = b.parts.length;
  const A = axes(b, { o: [0, yf - GAP, zh], u: [1, 0, 0], v: [0, -c, n], w: [0, n, c] });
  b.newUnit();
  b.begin('Hatch', 'frame first, then the boards from inside; light timber, because every kilo hangs on the springs');
  for (const s of [-1, 1]) bar(A, 'Hatch stile', '45x45', [s < 0 ? -X : X - S, 0, -L], [s < 0 ? -X + S : X, 0], LIGHT);
  const tops = [...RAILS, (RAILS[2] + S + L - S) / 2 - S / 2, L - S];
  for (const t of tops) {
    bar(A, 'Hatch rail', '45x45', [-X + S, 0, -t - S], [X - S, -t], LIGHT);
    for (const s of [-1, 1]) for (const [dv, dw] of [[13, 15], [32, 30]]) A.screw([s * X, dv, -t - dw], [-s, 0, 0], { through: S, receive: 300, insertion: 55, type: 'structuralScrew5', label: 'stile–rail (hatch)' });
  }
  const hx = [-(Xi - 200), 0, Xi - 200];
  for (const x of hx) {
    bar(A, 'Hinge block', '45x45', [x - 22.5, 0, -RAILS[1]], [x + 22.5, -S], LIGHT);
    for (const [w, d, r] of [[0, -1, 1], [-RAILS[1] - S, 1, -1]]) for (const e of [-11, 11]) A.screw([x + e, 22 + e * r, w], [0, 0, d], { through: S, receive: 150, insertion: 50, type: 'structuralScrew5', label: 'rail–hinge block' });
  }
  for (const { a0, a1, rip } of distribution(-X, X, 95, 0, 'equal')) {
    bar(A, 'Hatch board', '17x95', [a0, S, -L], [a1, 0], { groups: ['panel'], rip, ripCuts: rip ? 1 : 0, visible: 'front', remark: 'tongue and groove, running down the open hatch', ...dark });
    for (const t of tops) for (const [u, dw] of [[a0 + 16, 14], [a1 - 16, 31]]) A.screw([Math.max(-X + 10, Math.min(X - 10, u)), 0, -t - dw], [0, 1, 0], { through: S, receive: HT, insertion: 11, type: 'structuralScrew5', label: 'rail–hatch board (from inside)' });
  }
  springBlocks(b, A, h);
  b.end();
  const body = gravity(b, from, A), g = hatchHardware(b, A, h, body, hx, open);
  return { ...g, kg: body.kg, area: (2 * X * L) / 1e6 };
}

/** Blocks inside the hatch, bolted to two rails, that carry the ball stud of the spring and the end of the stay. */
function springBlocks(b, A, { Xi }) {
  for (const s of [-1, 1]) {
    const xo = s * (Xi - 35), xi = xo - s * S;
    bar(A, 'Spring block (hatch)', '45x45', [Math.min(xo, xi), -S, -RAILS[2] - S - 25], [Math.max(xo, xi), -RAILS[1] + 25], LIGHT);
    for (const t of [RAILS[1], RAILS[2]]) b.bolt({ pos: A.p(s * (Xi - 57), -S, -t - 22), dir: A.d(0, 1, 0), clamp: 2 * S, d: 8, label: 'spring block–hatch rail' });
  }
}

/** Weight of the hatch and its centre of gravity from the hinge line when shut: [inwards, up]. */
function gravity(b, from, A) {
  let kg = 4, v = 4 * 20, w = -4 * 250;                                           // hinges, screws, handle and strap
  for (const d of b.parts.slice(from)) {
    const m = volume(d) * 1e-9 * b.cat.density(d.group), mid = (as) => { const [x, y] = A.extent(d, as); return (x + y) / 2; };
    kg += m; v += m * mid('v'); w += m * mid('z');
  }
  return { kg, cg: [-v / kg, w / kg] };
}

/** Hinges, springs, locking stays, handle and hasps. Returns the forces. */
function hatchHardware(b, A, { X, Xi, yf, zh, L }, { kg, cg }, hx, open) {
  for (const x of hx) b.hardware({ id: 'teeHinge', pos: A.p(x, 0, -118), n: A.d(0, -1, 0), as: A.d(0, 0, 1), hingeAxis: [1, 0, 0], pin: [x, yf - GAP, zh], leaf: { dir: [0, 0, 1], n: [0, -1, 0] }, group: 'hatch', size: [220, 40, 3], label: 'T-hinge (hatch)', explanation: 'long leaf on the inside of the hatch, short leaf on the front beam above it: hidden and out of the rain' });
  const F = axes(b, { o: [0, yf - GAP, zh], v: [0, -1, 0] }), foot = [-(GAP + 45), -FOOT], ball = [-23, -STUD], sF = [-(GAP + 45), -STAY], sH = [-23, -STAY];
  const g = hatchSprings({ kg, cg, a: [-foot[0], foot[1]], l: [-ball[0], ball[1]], arm: L - 60, open: OPEN });
  for (const s of [-1, 1]) {
    const put = (R, x, /** @type {number[]} */ [v, w], id, label, explanation) => b.hardware({ id, pos: R.p(s * x, v, w), n: [-s * (R === F ? 1 : -1), 0, 0], as: R.d(0, 0, 1), size: [40, 30, 4], label, explanation });
    put(F, Xi, foot, 'gasSpring785', 'gas spring, foot with ball stud', `gas spring ${g.F} N, ${HATCH_SPRING.out} mm between the ball studs, stroke ${HATCH_SPRING.stroke} mm; thin rod down when the hatch is shut`);
    put(A, Xi - 35, ball, 'ballStud', 'ball stud of the gas spring (hatch)', 'plate with 2 bolts M6 through the spring block');
    const pF = F.p(s * (Xi - 23), ...foot), pA = A.p(s * (Xi - 23), ...ball);
    rod(b, pF, pA, 10, '#c4c7ca', 'Gas spring (rod)'); rod(b, pA, pF, 23, '#2b2d30', 'Gas spring', 400);
    put(F, Xi, sF, 'lockStay', 'locking stay (foot)', 'locks by itself when the hatch is open; one on each side, bolted with M6');
    if (open) rod(b, F.p(s * (Xi - 7), ...sF), A.p(s * (Xi - 7), ...sH), 18, '#8a8d91', 'Locking stay', undefined, 5);
    b.hardware({ id: 'hasp', pos: A.p(s * X, 0, -L + 190), n: [s, 0, 0], as: A.d(0, 1, 0), size: [80, 35, 3], label: 'hasp with padlock (hatch–post)', explanation: 'on both sides: keeps the shut hatch down in a storm' });
  }
  b.hardware({ id: 'pullHandle', pos: A.p(0, S + HT, -L + 60), n: A.d(0, 1, 0), as: [1, 0, 0], size: [150, 30, 3], label: 'handle (hatch)' });
  const len = 2 * STAY * Math.sin(OPEN / 2), lever = STAY * Math.cos(OPEN / 2);
  const wind = (press(GUST) * 2 * X * L * L) / 2, dead = kg * 9.81 * Math.abs(cg[1]) * Math.sin(OPEN);     // Nmm
  return { ...g, stayL: len, stay: Math.max(wind, dead) / lever / 2, edge: zh - L * Math.cos(OPEN), out: L * Math.sin(OPEN) };
}
