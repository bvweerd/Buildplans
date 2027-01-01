// Walls of small buildings (dog house, playhouse): a frame of 45 × 45 and upright tongue-and-groove boards, screwed from the
// inside through the rails (no screw heads outside). In axes A (basis.js): u along the wall, v inwards (v = 0: outside of the
// frame), z up.
import { parseSize } from '../core/catalogue.js';
import { deg, inside } from '../core/geo.js';
import { clearOfBolts, distribution, fasten } from './basis.js';
import { kskr } from './beam.js';
import { screwType } from './parameters.js';

const S = 45, SLOPING = /^(Roof rafter|Sloping top rail)$/;

/** Positions (low side) of studs between a0 and a1, at most c centre to centre, the first and last at the ends. */
export const studs = (a0, a1, c = 600, w = S) => { const n = Math.max(1, Math.ceil((a1 - a0 - w) / c - 1e-9)); return Array.from({ length: n + 1 }, (_, i) => a0 + (i * (a1 - a0 - w)) / n); };

/**
 * Rectangular wall frame: bottom rail (interrupted at a door), top rail, studs at `at`, a nogging rail halfway when the boards
 * would span more than 700, and round every opening two studs, a header (45 × headerH on edge) and, under a window, a sill rail.
 * openings: [{ u0, u1, z0, z1, door? }] (clear size). floor: how much timber lies under the bottom rail (0: nothing, a loose panel).
 * bevel: how much higher the top rail is inside than outside (top planed along a lean-to roof; z1 = its highest edge).
 * topThrough: top rail above the studs is screwed from above (false when something already lies on it).
 */
export function smallFrame(A, { u0, u1, z0, z1, at, openings = [], headerH = 70, floor = 100, bevel = 0 }) {
  const b = A.b, G = { groups: ['structural'] };
  const up = (u, z, dir, label) => { for (const du of [-10, 10]) A.screw([u + S / 2 + du, S / 2, z], [0, 0, dir], { through: S, receive: 200, insertion: 50, type: 'structuralScrew5', label }); };
  // bottom rail, open at a door
  let rows = [[u0, u1]];
  for (const o of openings) if (o.door) rows = rows.flatMap(([p, q]) => (o.u0 > p && o.u1 < q ? [[p, o.u0], [o.u1, q]] : [[p, q]]));
  for (const [p, q] of rows) {
    A.block('Bottom rail', '45x45', [p, 0, z0], [q, S, z0 + S], G);
    const n = Math.max(2, Math.ceil((q - p) / 500) + 1), ins = Math.min(70, floor - 8);
    if (floor && q - p > 120) for (let i = 0; i < n; i++) A.screw([p + 60 + (i * (q - p - 120)) / (n - 1), S / 2, z0 + S], [0, 0, -1], { through: S, receive: floor, insertion: ins, type: kskr(S + ins), label: 'bottom rail–floor' });
  }
  if (bevel) { const zo = z1 - Math.max(0, bevel), up = [0, 0, bevel]; A.part('Top rail', '45x45', [[u0, 0, z1 - S], [u1, 0, z1 - S], [u1, 0, zo], [u0, 0, zo]], [0, 1, 0], [1, 0, 0], { ...G, w: S, translate: [[0, 0, 0], [0, 0, 0], up, up], remark: 'top planed along the roof slope' }); }
  else A.block('Top rail', '45x45', [u0, 0, z1 - S], [u1, S, z1], G);
  const free = (u) => openings.every((o) => u + S <= o.u0 - S - 30 || u >= o.u1 + S + 30);
  const main = [...at.filter(free), ...openings.flatMap((o) => [o.u0 - S, o.u1])].sort((x, y) => x - y);
  const cross = (name, size, p, q, za, zb) => {
    A.block(name, size, [p, 0, za], [q, S, zb], G);
    for (const [u, d] of [[p - S, 1], [q + S, -1]]) for (const dz of [-10, 10]) A.screw([u, S / 2 + dz / 2, (za + zb) / 2 + dz], [d, 0, 0], { through: S, receive: q - p, insertion: 50, type: 'structuralScrew5', label: `stud–${name.toLowerCase()}` });
  };
  const around = (o) => { cross('Header', `45x${headerH}`, o.u0, o.u1, o.z1, o.z1 + headerH); if (!o.door) cross('Sill rail', '45x45', o.u0, o.u1, o.z0 - S, o.z0); };
  // a stud close beside the opening leaves no room for a drill: header and sill rail then go between their studs first
  const tight = openings.some((o) => main.some((u) => (u < o.u0 - S - 1 && o.u0 - 2 * S - u < 100) || (u > o.u1 + 1 && u - o.u1 - S < 100)));
  if (tight) openings.forEach(around);
  for (const u of main) {
    A.block('Stud', '45x45', [u, 0, z0 + S], [u + S, S, z1 - S], G);
    up(u, z0, 1, 'bottom rail–stud (from below)'); up(u, z1 - Math.abs(bevel) / 2, -1, 'top rail–stud (from above)');
  }
  if (!tight) openings.forEach(around);
  // nogging rails halfway, so the upright boards are held every ≤ 700 mm
  const nZ = Math.ceil((z1 - z0) / 750);
  for (let k = 1; k < nZ; k++) {
    const zn = z0 + (k * (z1 - z0)) / nZ - S / 2;
    for (let i = 0; i + 1 < main.length; i++) {
      const p = main[i] + S, q = main[i + 1];
      if (q - p < 40 || openings.some((o) => Math.abs(o.u0 - p) < 1 && zn + S > (o.door ? z0 : o.z0 - S - 60) && zn < o.z1 + headerH + 60)) continue;
      A.block('Nogging', '45x45', [p, 0, zn + (i % 2 ? S : 0)], [q, S, zn + S + (i % 2 ? S : 0)], G);
      for (const [u, d] of [[p - S, 1], [q + S, -1]]) A.screw([u, S / 2, zn + S / 2 + (i % 2 ? S : 0)], [d, 0, 0], { through: S, receive: q - p, insertion: 50, type: 'structuralScrew5', label: 'stud–nogging' });
    }
  }
  return { main };
}

/** Is there room for the head and a short drill behind a wall board at (u, far, s)? Looks at the parts that already stand. */
const reachable = (A, d, u, s, far, from) => [3, 25, 70].every((k) => { const q = A.p(u, far + k, s); return !A.b.parts.some((x, i) => i >= from && x !== d && inside(x, q, -0.5)); });

/**
 * The screws of one upright board, from the inside: each as near to the asked place as a drill reaches. Where a post or stud closes the
 * back of the timber: none when another screw holds the board at about that height, or a
 * timber beside it holds it above and below; otherwise one at an angle from beside the post.
 */
function driveFromInside(A, { wanted, r, t, zAt, from }) {
  const before = A.b.fastening.length;
  const ins = t - 6, placed = [], closed = [], offsets = Array.from({ length: 20 }, (_, i) => 6 * i);
  for (const w of wanted) {
    const { s, u, d, back } = w, sloping = SLOPING.test(d.name), sAt = (x) => (sloping ? s + zAt(x) - zAt(u) : s);
    // through a stud or rail of 45 no length ends 6 mm below the face: the head goes 4 mm into the timber
    const sink = back === S && ins === 14 ? 4 : 0, far = back - sink;
    const free = (x, z) => x >= r.a0 + 12 && x <= r.a1 - 12 && inside(d, A.p(x, 15, z), -8) && !placed.some((q) => q.d === d && Math.hypot(q.s - z, q.u - x) < 20);
    const at = [0, -22, 22].flatMap((h) => [...offsets.flatMap((k) => (k ? [u - k, u + k] : [u])), ...wanted.filter((q) => q.d === d).map((q) => q.u)].map((x) => [x, sAt(x) + h])).find(([x, z]) => (x === u && z === s || free(x, z)) && reachable(A, d, x, z, far, from));
    if (!at) { closed.push({ ...w, sink, far }); continue; }
    placed.push({ d, u: at[0], s: at[1] });
    straight(at[0], at[1], far, sink);
  }
  for (const w of closed) {
    const beside = placed.filter((q) => q.d !== w.d && !q.closed);
    if (placed.some((q) => Math.abs(q.s - w.s) < 150) || beside.some((q) => q.s < w.s && beside.some((o) => o.d === q.d && o.s > w.s))) continue;
    placed.push({ ...w, closed: true });
    // no drill gets there from inside at all: from outside
    if (!slanting(w)) A.screw([w.u, -t, w.s], [0, 1, 0], { through: t, receive: w.back, insertion: Math.min(30, w.back - 5), type: 'deckScrew', label: 'narrow wall board (from outside)' });
  }
  // a timber where only one of its screws found room: leave that one out too, when enough others hold the board
  for (const d of new Set(closed.map((w) => w.d))) {
    const own = A.b.fastening.filter((f, k) => k >= before && inside(d, f.pos.map((v, m) => v + 3 * f.dir[m]), 0.3));
    if (own.length === 1 && A.b.fastening.length > before + 4) A.b.removeScrew(own[0]);
  }
  function straight(u, s, far, sink) {
    A.screw([u, far, s + clearOfBolts(A.b, (k) => A.p(u, far, s + k), A.d(0, -1, 0), far + ins)], [0, -1, 0], { through: far, receive: t, insertion: ins, type: screwType(far + ins, true), label: `wall board (from inside${sink ? `; head ${sink} mm countersunk` : ''})` });
  }
  function slanting({ d, s, back }) {
    for (const k of offsets) for (const side of [-1, 1]) {
      const edge = side < 0 ? r.a0 : r.a1, u = edge + side * k, run = k + 14, c = back / Math.hypot(back, run);
      if (run > 1.15 * back || !inside(d, A.p(u, back - 2, s), -0.5) || !reachable(A, d, u, s, back, from)) continue;
      const dir = [(-side * run) / back * c, -c, 0], clear = [3, 25, 70, 120].every((q) => !A.b.parts.some((x) => inside(x, A.p(u - dir[0] * q, back + c * q, s), 1)));
      if (!clear) continue;
      const most = (back + ins) / c, L = [...A.b.cat.fix.screws.structuralScrew5.lengths].reverse().find((l) => l <= most) ?? 0, sink = Math.ceil(Math.min(most, back / c + 16) - L), h = Math.max(0, sink);
      A.screw([u + dir[0] * h, back + dir[1] * h, s], dir, { through: back / c - h, receive: t / c, insertion: L - back / c + h, type: 'structuralScrew5', label: 'wall board (from inside, at an angle beside the post)' });
      return true;
    }
    return false;
  }
}

/**
 * Upright boards on the frame, from v = −t to 0: whole boards per stretch (left of an opening, above and below it, right of it),
 * the last one ripped. top(u): height of the upper end, straight between the `breaks` (e.g. the ridge); the boards end under the
 * slope, `under` = vertical height of the sloping timber behind them (rafter, rail). Screwed from the inside into every rail they cross,
 * beside a post or stud that stands behind the rail. notInto: name of a timber whose back is closed (no screw there).
 * from: index in b.parts of the first part of a wall that gets its boards flat on the ground: what stands before it is not in the way.
 */
export function uprightBoards(A, { name = 'Wall board', size, u0, u1, z0, top, breaks = [], openings = [], under = 0, groups = ['panel'], boardsMeet = false, notInto = '', from = 0 }) {
  const other = (boardsMeet ? `|${name}$` : '') + (notInto ? `|${notInto}$` : '');                             // at a corner: no screws into the boards of the next wall
  const { t, w } = parseSize(size), parts = [];
  const cuts = [...new Set([u0, u1, ...breaks, ...openings.flatMap((o) => [o.u0, o.u1])])].filter((u) => u >= u0 && u <= u1).sort((x, y) => x - y);
  for (let i = 0; i + 1 < cuts.length; i++) {
    const [p, q] = [cuts[i], cuts[i + 1]], o = openings.find((x) => x.u0 < (p + q) / 2 && x.u1 > (p + q) / 2);
    for (const r of distribution(p, q, w, 0, 'full')) {
      const ta = top(r.a0 + 0.001), tb = top(r.a1 - 0.001);
      const pieces = o ? [[z0, o.z0, o.z0], [o.z1, ta, tb]] : [[z0, ta, tb]];
      for (const [za, zl, zr] of pieces) {
        if (Math.max(zl, zr) - za < 30) continue;
        const slope = zr !== zl, corner = slope ? +Math.abs(deg(Math.atan2(zr - zl, r.a1 - r.a0))).toFixed(1) : 0;
        const part = A.part(name, size, [[r.a0, -t, za], [r.a1, -t, za], [r.a1, -t, zr], [r.a0, -t, zl]], [0, 1, 0], [0, 0, 1], { groups, works: true, rip: r.rip, ripCuts: r.rip ? 1 : 0, length: Math.max(zl, zr) - za, angleB: corner, remark: slope ? 'tongue and groove; top cut under the roof slope' : 'tongue and groove' });
        parts.push(part);
        const zAt = (u) => zl + ((u - r.a0) / (r.a1 - r.a0)) * (zr - zl);
        const wanted = [], screw = (s, u, d) => { const [, back] = A.extent(d, 'v'); if (back >= 10 && back <= 80) wanted.push({ s, u, d, back }); };
        // sloping timber: one screw at each edge of the board, in the middle of the timber (the slope differs per edge)
        if (under) {
          const hits = (r.a1 - r.a0 >= 45 ? [r.a0 + 13, r.a1 - 13] : [(r.a0 + r.a1) / 2]).map((u) => ({ u, s: zAt(u) - under / 2 }))
            .map((h) => ({ ...h, d: A.b.parts.find((x) => SLOPING.test(x.name) && inside(x, A.p(h.u, 6, h.s))) })).filter((h) => h.d && h.s > za + 10);
          for (const h of hits) for (const e of hits.length === 1 ? [-11, 11] : [0]) screw(h.s + e, h.u, h.d);
        }
        fasten(A.b, { filter: under ? new RegExp(`^(?!Roof rafter$|Sloping top rail$|(Floor|Deck) board$${other})`) : new RegExp(`^(?!(Floor|Deck) board$${other})`),   // edge of a floor or deck board: too far to screw through
          r0: r.a0, r1: r.a1, s0: za, s1: Math.max(zl, zr), rear: (s, u) => A.p(u, 6, s), rOf: A.uOf, except: parts,
          place: (s, u, d) => { for (const e of r.a1 - r.a0 < 70 && inside(d, A.p(u, 6, s - 19)) && inside(d, A.p(u, 6, s + 19)) ? [-11, 11] : [0]) screw(s + e, u, d); } });
        driveFromInside(A, { wanted, r, t, zAt, from });
      }
    }
  }
  return parts;
}

/** Casing boards around an opening, on the cladding: covers the board ends and carries the hinges beside the door. heights: fixing points of the uprights. */
export function casingBoards(A, o, isDoor, { TB = 20, heights = [0.12, 0.37, 0.63, 0.88] } = {}) {
  const w = 95, v0 = -2 * TB, z0 = isDoor ? o.z0 : o.z0 - w, C = { groups: ['panel'], remark: 'round the edges' };
  // screwed from the front through the wall board into stud, header or sill rail 
  const off = isDoor ? 42 : 38;
  const fix = (u, z, du, dz) => { for (const e of [-1, 1]) A.screw([u + e * du, v0, z + e * dz], [0, 1, 0], { through: 2 * TB, receive: S, insertion: 25, type: screwType(65, true), label: 'casing–frame (from outside)' }); };
  for (const [a, c, u] of [[o.u0 - w, o.u0, o.u0 - (isDoor ? 12 : off)], [o.u1, o.u1 + w, o.u1 + (isDoor ? 12 : off)]]) {
    A.block('Casing', '20x95', [a, v0, z0], [c, -TB, o.z1 + w], C);
    for (const f of heights) fix(u, z0 + f * (o.z1 + w - z0), 0, 22);
  }
  for (const [za, zb, z] of isDoor ? [[o.z1, o.z1 + w, o.z1 + 20]] : [[o.z1, o.z1 + w, o.z1 + off], [o.z0 - w, o.z0, o.z0 - off]]) {
    A.block('Casing', '20x95', [o.u0, v0, za], [o.u1, -TB, zb], C);
    for (const f of [0.12, 0.5, 0.88]) fix(o.u0 + f * (o.u1 - o.u0), z, 0, 10);
  }
}
