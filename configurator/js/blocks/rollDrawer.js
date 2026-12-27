// Drawer on low castors that rolls under a bed (under-bed drawer, daybed): boards screwed from inside to corner posts,
// a plywood bottom on flat cleats, the castors under the end cleats and hidden behind the walls, a grip hole in the front
// and an optional loose lid on the corner posts. Axes A: u along the front, v from the front (0) to the back, z = 0 floor.
import { distribution } from './basis.js';

export const CASTOR = 55, FLOOR_GAP = 20;
const T = 21, CL = 21, CW = 43, P = 45, PLY = 9;

/** Inside height of a drawer with rim at Ht. */
export const insideHeight = (Ht, lid) => Ht - CASTOR - CL - PLY - (lid ? PLY : 0);

/** o: { L, D, Ht (top of the rim above the floor), lid }. Returns { inside: [length, depth, height] }. */
export function rollDrawer(b, A, o) {
  const { L, D, Ht, lid = false } = o, zc = CASTOR + CL, zb = zc + PLY, zp = lid ? Ht - PLY : Ht;
  b.begin('Under-bed drawer', 'boards screwed to four corner posts from inside, plywood bottom on cleats, four low castors');
  const rows = distribution(FLOOR_GAP, Ht, 118, 0, 'equal'), joined = rows.length > 1;
  for (const q of rows) {
    const rip = { rip: q.rip, ripCuts: q.rip ? 1 : 0, ...(joined ? { glued: true } : {}) };
    for (const [name, v0] of /** @type {[string, number][]} */ ([['Drawer front board', 0], ['Drawer back board', D - T]])) A.block(name, '21x118', [0, v0, q.a0], [L, v0 + T, q.a1], { ...rip, visible: v0 ? undefined : 'front' });
    for (const u of [0, L - T]) A.block('Drawer end board', '21x118', [u, T, q.a0], [u + T, D - T, q.a1], rip);
    // every board on every post: from inside through the post
    const lo = Math.max(q.a0, zb) + 12, hi = Math.min(q.a1, zp) - 12;
    if (hi < lo) continue;
    const zs = hi - lo >= 20 ? [lo, hi] : [(lo + hi) / 2];
    for (const z of zs) for (const [u, su] of [[T, -1], [L - T - P, 1]]) for (const [v, sv] of [[T, -1], [D - T - P, 1]]) {
      A.screw([u + P / 2, sv < 0 ? v + P : v, z], [0, sv, 0], { through: P, receive: T, insertion: 15, type: 'woodScrew', label: 'corner post–drawer board (from inside, + glue)' });
      A.screw([su < 0 ? u + P : u, v + P / 2, z + (z === zs[0] ? 8 : -8)], [su, 0, 0], { through: P, receive: T, insertion: 15, type: 'woodScrew', label: 'corner post–drawer end (from inside, + glue)' });
    }
  }
  if (joined) b.glue(4 * (rows.length - 1));
  // cleats under the bottom: the end ones run from wall to wall and carry the castors
  for (const u of [T, L - T - CW]) {
    A.block('Castor cleat', '21x43', [u, T, CASTOR], [u + CW, D - T, zc], { remark: 'flat; the castors go under it' });
    for (const f of [0.15, 0.5, 0.85]) A.screw([u < L / 2 ? u + CW : u, T + f * (D - 2 * T), CASTOR + CL / 2], [u < L / 2 ? -1 : 1, 0, 0], { through: CW, receive: T, insertion: 15, type: 'woodScrew', label: 'castor cleat–drawer end (+ glue)' });
  }
  const n = Math.max(2, Math.ceil((L - 2 * T - 2 * CW) / 300) + 1), x = (i) => T + CW + 25 + (i * (L - 2 * T - 2 * CW - 50)) / (n - 1);
  for (const v of [T, D - T - CW]) {
    A.block('Bottom cleat', '21x43', [T + CW, v, CASTOR], [L - T - CW, v + CW, zc], { remark: 'flat, under the bottom' });
    for (let i = 0; i < n; i++) A.screw([x(i), v < D / 2 ? v + CW : v, CASTOR + CL / 2], [0, v < D / 2 ? -1 : 1, 0], { through: CW, receive: T, insertion: 15, type: 'woodScrew', label: 'bottom cleat–drawer wall (+ glue)' });
  }
  const p0 = A.p(T, T, zc), p1 = A.p(L - T, D - T, zb);
  b.sheet({ name: 'Drawer bottom', kind: 'plywood', thickness: PLY, min: p0.map((q, i) => Math.min(q, p1[i])), max: p0.map((q, i) => Math.max(q, p1[i])) });
  const screw = (u, v) => A.screw([u, v, zb], [0, 0, -1], { through: PLY, receive: CL, insertion: 16, type: 'woodScrew', label: 'bottom–cleat (from above, + glue)' });
  for (const v of [T + CW / 2, D - T - CW / 2]) for (let i = 0; i < n; i++) screw(x(i), v);
  for (const u of [T + CW / 2, L - T - CW / 2]) for (const f of [0.3, 0.7]) screw(u + (u < L / 2 ? 10 : -10), T + f * (D - 2 * T));
  for (const u of [T, L - T - P]) for (const v of [T, D - T - P]) A.block('Corner post', '45x45', [u, v, zb], [u + P, v + P, zp]);
  b.glue(6);
  for (const u of [T + CW / 2, L - T - CW / 2]) for (const v of [T + P + 30, D - T - P - 30]) castor(b, A, [u, v, CASTOR]);
  // grip: a slot 30 × 100 near the top of the front
  A.hole([L / 2 - 35, 0, Ht - 38], [0, 1, 0], { d: 30, L: T, to: A.p(L / 2 + 35, 0, Ht - 38), outsideSize: true, label: 'hand hole 30 × 100 (2× Ø30, saw out between, round the edges)' });
  b.end();
  if (lid) {
    b.begin('Drawer lid', 'loose plywood lid on the corner posts');
    const q0 = A.p(T + 1, T + 1, zp), q1 = A.p(L - T - 1, D - T - 1, Ht);
    b.sheet({ name: 'Lid', kind: 'plywood', thickness: PLY, min: q0.map((q, i) => Math.min(q, q1[i])), max: q0.map((q, i) => Math.max(q, q1[i])), loose: 'on the four corner posts inside the rim' });
    A.hole([L / 2, T + 60, Ht], [0, 0, -1], { d: 30, L: PLY, label: 'hand hole Ø30 (finger hole in the lid)' });
    b.end();
  }
  return { inside: [L - 2 * T, D - 2 * T, zp - zb] };
}

function castor(b, A, [u, v, z]) {
  b.hardware({ id: 'castorLow', pos: A.p(u, v, z), n: [0, 0, -1], as: A.d(1, 0, 0), size: [40, 40, 4], colour: '#8a8d91', label: 'furniture castor 40 mm', explanation: 'swivel castor, 4 screws 4 × 16 into the cleat' });
  const r = 18, zc = r, poly = Array.from({ length: 12 }, (_, i) => A.p(u + r * Math.cos((i * Math.PI) / 6), v - 9, zc + r * Math.sin((i * Math.PI) / 6)));
  b.cladding({ name: 'wheel', poly, n: A.d(0, 1, 0), as: A.d(1, 0, 0), t: 18, colour: '#2b2b2b', kg: 0, hardware: { id: 'shape', label: 'wheel', shape: true } });
}

