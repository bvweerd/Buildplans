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
  for (const u of main) {
    A.block('Stud', '45x45', [u, 0, z0 + S], [u + S, S, z1 - S], G);
    up(u, z0, 1, 'bottom rail–stud (from below)'); up(u, z1 - Math.abs(bevel) / 2, -1, 'top rail–stud (from above)');
  }
  const cross = (name, size, p, q, za, zb) => {
    A.block(name, size, [p, 0, za], [q, S, zb], G);
    for (const [u, d] of [[p - S, 1], [q + S, -1]]) for (const dz of [-10, 10]) A.screw([u, S / 2 + dz / 2, (za + zb) / 2 + dz], [d, 0, 0], { through: S, receive: q - p, insertion: 50, type: 'structuralScrew5', label: `stud–${name.toLowerCase()}` });
  };
  for (const o of openings) {
    cross('Header', `45x${headerH}`, o.u0, o.u1, o.z1, o.z1 + headerH);
    if (!o.door) cross('Sill rail', '45x45', o.u0, o.u1, o.z0 - S, o.z0);
  }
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

/**
 * Upright boards on the frame, from v = −t to 0: whole boards per stretch (left of an opening, above and below it, right of it),
 * the last one ripped. top(u): height of the upper end, straight between the `breaks` (e.g. the ridge); the boards end under the
 * slope, `under` = vertical height of the sloping timber behind them (rafter, rail). Screwed from the inside into every rail they cross.
 */
export function uprightBoards(A, { name = 'Wall board', size, u0, u1, z0, top, breaks = [], openings = [], under = 0, groups = ['panel'], boardsMeet = false }) {
  const other = boardsMeet ? `|${name}$` : '';                             // at a corner: no screws into the boards of the next wall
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
        const screw = (s, u, d) => {
          const [, far] = A.extent(d, 'v'), ins = t - 6;
          if (far >= 10 && far <= 80) A.screw([u, far, s + clearOfBolts(A.b, (k) => A.p(u, far, s + k), A.d(0, -1, 0), far + ins)], [0, -1, 0], { through: far, receive: t, insertion: ins, type: screwType(far + ins, true), label: 'wall board (from inside)' });
        };
        // sloping timber: one screw at each edge of the board, in the middle of the timber (the slope differs per edge)
        if (under) {
          const hits = (r.a1 - r.a0 >= 45 ? [r.a0 + 13, r.a1 - 13] : [(r.a0 + r.a1) / 2]).map((u) => ({ u, s: zAt(u) - under / 2 }))
            .map((h) => ({ ...h, d: A.b.parts.find((x) => SLOPING.test(x.name) && inside(x, A.p(h.u, 6, h.s))) })).filter((h) => h.d && h.s > za + 10);
          for (const h of hits) for (const e of hits.length === 1 ? [-11, 11] : [0]) screw(h.s + e, h.u, h.d);
        }
        fasten(A.b, { filter: under ? new RegExp(`^(?!Roof rafter$|Sloping top rail$|(Floor|Deck) board$${other})`) : new RegExp(`^(?!(Floor|Deck) board$${other})`),   // edge of a floor or deck board: too far to screw through
          r0: r.a0, r1: r.a1, s0: za, s1: Math.max(zl, zr), rear: (s, u) => A.p(u, 6, s), rOf: A.uOf, except: parts,
          place: (s, u, d) => { for (const e of r.a1 - r.a0 < 70 && inside(d, A.p(u, 6, s - 19)) && inside(d, A.p(u, 6, s + 19)) ? [-11, 11] : [0]) screw(s + e, u, d); } });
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
