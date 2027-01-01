// Box of lying boards with posts inside the corners: food box, worm tray, brooder, incubator. Screwed from the inside through
// the posts, so no screw head shows; the bottom boards lie under the walls. And a lid that lifts off.
import { parseSize } from '../core/catalogue.js';
import { distribution } from './basis.js';
import { lid } from './lid.js';
import { screwType } from './parameters.js';

const P = 45;                                             // posts 45 × 45

/**
 * Which boards something for the shed, the cellar or the harvest is made of: furniture boards or the much cheaper baspanel of the
 * same width (118 → 120, 95 → 95). parseSize gives t; planed: where the planed side goes.
 */
export const boxBoards = (planed = 'turn the planed side inwards and sand it', w = 118) => ({
  id: 'board', label: 'Boards', group: 'Material', type: 'choice', defaultValue: `21x${w}`, hint: `baspanel costs about a third; ${planed}`,
  options: [{ value: `21x${w}`, label: `21 × ${w} planed pine` }, w === 95 ? { value: '22x95', label: '22 × 95 baspanel (rough)' } : { value: '22x120', label: '22 × 120 baspanel (rough)' }],
});

/**
 * Box of 2X × 2Y outside in axes A (u length, v depth, z up), H high above the bottom, from z0.
 * bottom: boards under the walls (false: open below); drain: gap between them; mid: extra posts in the long walls;
 * legs: the posts run this far down below the walls (then without bottom); ends: which ends are closed [−u, +u];
 * flush: the posts of an open end stand at its very edge, for a front frame;
 * low: the posts stop this far under the rim (room for the ledges of a lid); outside: screws for outdoors.
 * Returns { zb (inside of the bottom), top, xi, yi (inside of the walls), t }.
 * @param {any} A
 * @param {{ X: number, Y: number, z0: number, H: number, size?: string, bottom?: boolean, drain?: number, mid?: number, low?: number, legs?: number, ends?: boolean[], flush?: boolean, outside?: boolean, name?: string, extra?: Record<string, any> }} o
 */
export function boardBox(A, { X, Y, z0, H, size = '21x118', bottom = true, drain = 0, mid = 0, low = 0, legs = 0, ends = [true, true], flush = false, outside = false, name = 'Box', extra = {} }) {
  const { t, w } = parseSize(size), zb = z0 + (bottom ? t : 0), top = zb + H, xi = X - t, yi = Y - t, rows = distribution(zb, top, w, 0, 'equal');
  const G = { groups: ['structural'] }, wall = { visible: 'front', ...extra };
  const us = [flush && !ends[0] ? -X : -xi, ...Array.from({ length: mid }, (_, i) => -P / 2 + (i + 1 - (mid + 1) / 2) * ((2 * xi - P) / (mid + 1))), flush && !ends[1] ? X - P : xi - P];
  for (const [i, u] of us.entries()) for (const d of [-1, 1]) A.block(i === 0 || i === us.length - 1 ? `${name} corner post` : `${name} post`, '45x45', [u, d * yi, zb - legs], [u + P, d * (yi - P), top - low], G);
  for (const q of rows) {
    const h = q.a1 - q.a0, R = { rip: q.rip, ripCuts: q.rip ? 1 : 0, ...wall };
    // the posts end lower for a lid: keep both screws in the post
    const zs = (f) => (h < 70 ? [0] : [-f * h, f * h]).map((dz) => Math.min((q.a0 + q.a1) / 2 + dz, top - low - 14));
    const drive = (pos, dir, label) => A.screw(pos, dir, { through: P, receive: t, insertion: t - 6, type: screwType(P + t - 6, outside), label });
    for (const d of [-1, 1]) {
      A.block(`${name} long side`, size, [-X, d * Y, q.a0], [X, d * yi, q.a1], R);
      for (const u of us) for (const z of zs(0.32)) drive([u + P / 2 + 8, d * (yi - P), z], [0, d, 0], 'post–box side (from inside)');
      if (!ends[d < 0 ? 0 : 1]) continue;
      A.block(`${name} end`, size, [d * X, -yi, q.a0], [d * xi, yi, q.a1], R);
      for (const e of [-1, 1]) for (const z of zs(0.17)) drive([d * (xi - P), e * (yi - P / 2 - 8), z], [d, 0, 0], 'post–box end (from inside)');
    }
  }
  if (bottom) for (const q of distribution(-X, X, w, drain, 'equal')) {
    A.block(`${name} bottom board`, size, [q.a0, -Y, z0], [q.a1, Y, zb], { rip: q.rip, ripCuts: q.rip ? 1 : 0, ...extra });
    for (const d of [-1, 1]) for (const f of q.a1 - q.a0 < 70 ? [0.5] : [0.2, 0.8]) A.screw([q.a0 + f * (q.a1 - q.a0), d * (Y - t / 2), z0], [0, 0, 1], { through: t, receive: rows[0].a1 - rows[0].a0, insertion: 28, type: screwType(t + 28, outside), label: 'bottom board–box side (from below)' });
  }
  return { zb, top, xi, yi, t };
}

/**
 * Lid that lifts off: boards along u over the rim at z, on ledges that drop inside the walls and keep it in place. over: how
 * far it overhangs; clear: play inside. The box needs `low` ≥ 45 under it.
 */
export function liftLid(A, { X, Y, xi, yi, z, size = '21x118', over = 15, clear = 4, name = 'Lid', ledges = 2, handle = true }) {
  const { t } = parseSize(size), v = yi - clear, b = A.b;
  const us = Array.from({ length: ledges }, (_, i) => -xi + 30 + (i * (2 * xi - 60 - 43)) / (ledges - 1));
  b.begin(name, 'boards screwed on the ledges from below; the ledges drop inside the walls');
  lid(A, { name: `${name} board`, size, s: [-X - over, X + over], boards: distribution(-Y - over, Y + over, parseSize(size).w, 0, 'equal'), surface: z, ledges: us, kv: [-v, v], ledgeName: `${name} ledge`, ledgeSize: '21x43', flat: true, ledgeExtra: { groups: ['planed'] } });
  if (handle) b.hardware({ id: 'pullHandle', pos: A.p(0, 0, z + t), n: A.d(0, 0, 1), as: A.d(1, 0, 0), size: [150, 30, 30], label: 'lid handle' });
  b.end();
  return { top: z + t };
}

/** Lid: a frame of flat laths with mesh under it and two guide laths inside the walls. mesh: its article. */
export function meshLid(A, { X, Y, z, xi, yi, name = 'Mesh lid', mesh = 'chickenWire', play = 5, handle = true }) {
  const b = A.b, LW = 43, LT = 21, t = z + LT, W = 69;
  b.begin(name, 'flat frame with half-hidden mesh; two laths inside the walls keep it in place');
  for (const d of [-1, 1]) {
    A.block('Lid stile', '21x69', [-X, d * Y, z + LT], [X, d * (Y - W), z + 2 * LT], { visible: 'upper' });
    // cross pieces under the stiles, inside the walls: they also keep the lid in place
    const u0 = d < 0 ? -xi + play : xi - play - W;
    A.block('Lid cross piece', '21x69', [u0, -yi + play, z], [u0 + W, yi - play, t], {});
    for (const e of [-1, 1]) for (const [du, dv] of [[16, 12], [53, 32]]) A.screw([u0 + du, e * (yi - 5 - dv), z], [0, 0, 1], { through: LT, receive: LT, insertion: 14, type: 'woodScrew', label: 'cross piece–lid stile (from below, + glue)' });
    b.glue(2);
  }
  // rests on the rim: laths along the ends over the end boards
  for (const d of [-1, 1]) {
    A.block('Lid end lath', '21x43', [d * X, -(Y - W), z + LT], [d * (X - LW), Y - W, z + 2 * LT], { visible: 'upper' });
  }
  for (const d of [-1, 1]) for (const e of [-1, 1]) A.screw([d * (X - 21 - 5 - 8), e * (Y - W - 30), z], [0, 0, 1], { through: LT, receive: LT, insertion: 14, type: 'woodScrew', label: 'cross piece–lid end lath (from below, + glue)' });
  b.cladding({ name: 'Mesh', poly: [[-X + LW, -Y + W, z + LT + 1], [X - LW, -Y + W, z + LT + 1], [X - LW, Y - W, z + LT + 1], [-X + LW, Y - W, z + LT + 1]], n: [0, 0, 1], as: [1, 0, 0], t: 1, colour: '#9a9ea3', mesh: true, seeThrough: 0.3, kg: 0.6 });
  if (handle) b.hardware({ id: 'pullHandle', pos: A.p(0, -Y + W / 2, z + 2 * LT), n: A.d(0, 0, 1), as: A.d(1, 0, 0), size: [150, 30, 30], label: 'lid handle' });
  b.article(mesh, Math.ceil((4 * X * Y) / 1e5) / 10, 'lid, stapled on from below');
  b.article('meshStaples', 1, 'mesh lid: every 50 mm');
  b.end();
  return z + 2 * LT;
}
