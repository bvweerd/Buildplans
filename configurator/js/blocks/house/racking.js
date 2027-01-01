// Wind on a timber-framed building: crossed steel straps in closed walls, plywood screwed to the framing beside openings.
import { CP, GAMMA } from '../../core/loads.js';
import { norm } from '../../core/geo.js';
import { WIND_QP } from '../parameters.js';
import { template } from '../../language.js';

/** kN tension per strap 40 × 2. */
const STRAP = 8;
/** Design resistance of one screw 4.2 through 12 mm plywood into C24, × 1.2 for the edge of a sheet (kN; EN 1995-1-1 8.2.2 and 9.2.4.2). */
const SCREW = 0.55 * 1.2;
const T = 12, nl = (/** @type {number} */ v) => v.toFixed(1);

/** Full-height parts of a wall between the corner and the openings: [[u0, u1], …]. */
function piers(a, e, open) {
  const out = []; let at = a;
  // 22 mm clear of the opening: the architrave lies there
  for (const o of [...open].sort((p, q) => p.u0 - q.u0)) { if (o.u0 - at > 24) out.push([at, o.u0 - 22]); at = o.u1 + 22; }
  if (e - at > 1) out.push([at, e]);
  return out;
}

/** Divides one pier in sheets of at most 1200 with the joints on a stud. */
function divide([a, e], studs) {
  const out = []; let u = a;
  while (e - u > 60) {
    const next = e - u <= 1200 ? e : Math.max(...studs.filter((x) => x > u + 100 && x - u <= 1200), u + 1);
    if (next - u < 60) break;
    out.push([u, next]); u = next;
  }
  return out;
}

/** Resistance (kN) of sheets of height H with edge screws every s; narrower than h/4 does not count (EN 1995-1-1 9.2.4.2). */
const holds = (list, H, s) => list.reduce((t, [a, e]) => t + (e - a >= H / 4 ? SCREW * ((e - a) / s) * Math.min(1, (e - a) / (H / 2)) : 0), 0);

/** One plywood sheet from a to e; screws along all edges every `s` and on the studs between. */
function sheet(c, A, [a, e], s, studs, timber) {
  const { b, ws, zV, zTop } = c, H = zTop - zV, w = e - a, p0 = A.p(a, ws, zV), p1 = A.p(e, ws + T, zTop);
  b.sheet({ name: 'Bracing sheet', kind: 'plywood', thickness: T, min: p0.map((x, i) => Math.min(x, p1[i])), max: p0.map((x, i) => Math.max(x, p1[i])) });
  const at = (x, z) => timber.some((q) => !q.shallow && x > q.u0 + 4 && x < q.u1 - 4 && z > q.z0 + 4 && z < q.z1 - 4) && A.screw([x, ws + T, z], [0, -1, 0], { through: T, receive: ws, insertion: 30, type: 'deckScrew', label: 'bracing sheet–framing' });
  const nz = Math.ceil((H - 40) / s), nu = Math.max(1, Math.ceil((w - 60) / s));
  for (const x of [a + 11, e - 11]) for (let i = 0; i <= nz; i++) at(x, zV + 20 + (i * (H - 40)) / nz);
  for (const z of [zV + 20, zTop - 20]) for (let i = 1; i < nu; i++) at(a + 30 + (i * (w - 60)) / nu, z);
  for (const x of studs) if (x > a + 60 && x < e - 60) for (let i = 1; i * 300 < H - 100; i++) at(x, zV + i * 300);
}

/**
 * Braces every wall: `walls` = [{ name, A, u0, u1, open, wide }], wide = width of the building the wind blows against (mm), half of
 * it for this wall. A wall without openings gets crossed straps when those hold the wind, otherwise plywood. c.sheets: plywood on
 * every wall. Sets c.bracing: what each wall holds (kN).
 */
export function brace(c, walls) {
  const { p, b, ts, ws, zV, zTop, zRidge } = c, qp = WIND_QP[p.wind] ?? 0.55, h = (zTop - zV - 50) / 1000, lines = [];
  c.bracing = {};
  let m = 0, straps = 0;
  for (const { name, A, u0, u1, open, wide } of walls) {
    const F = (GAMMA.q * qp * CP.wall * (wide / 1000) * ((zTop - zV) / 2 + (zRidge - zTop))) / 2000;
    const L = (u1 - u0 - 40) / 1000, n = Math.max(1, Math.round(L / 3.2)), br = L / n, kap = (n * STRAP * br) / Math.hypot(br, h);
    let R = 0;
    if (!open.length && !c.sheets && kap >= F) {
      R = kap;
      for (let i = 0; i < n; i++) for (const [a, e] of [[i, i + 1], [i + 1, i]]) {
        const ua = u0 + 20 + a * br * 1000, ue = u0 + 20 + e * br * 1000, Ls = Math.hypot(br, h) * 1000;
        b.hardware({ id: 'bracing', count: 0, pos: A.p((ua + ue) / 2, ws, (zV + zTop) / 2), n: A.d(0, 1, 0), as: norm(A.d(ue - ua, 0, h * 1000)), size: [Ls, 40, 2], label: 'wind bracing strip', explanation: 'crosswise over studs and rails, pulled tight and nailed with anchor nails' });
        m += Ls / 1000; straps++;
      }
    } else {
      const timber = c.members.get(name), studs = timber.filter((q) => !q.h && q.z1 - q.z0 > (zTop - zV) / 2).map((q) => q.u0 + ts / 2);
      const list = piers(u0, u1, open).flatMap((q) => divide(q, studs)), s = [150, 100, 75, 50].find((q) => holds(list, zTop - zV, q) >= F) ?? 50;
      R = holds(list, zTop - zV, s);
      for (const q of list) sheet(c, A, q, s, studs, timber);
      lines.push([name, s]);
    }
    c.bracing[name] = R;
    if (F > R) b.message('warning', template('Wind bracing: the wall {name} must take {F} kN, its bracing holds {kap} kN. Choose a smaller opening or fewer windows in that wall, or let the structural engineer add steel bracing.', { name, F: nl(F), kap: nl(R) }), 'wind.racking');
    b.infoLine(`Wind on wall ${name}`, `${nl(F)} kN, bracing holds ${nl(R)} kN (${!open.length && straps && R === kap ? 'crossed straps 40 × 2' : `plywood 12 mm, screws every ${lines.at(-1)?.[1]} mm along the edges`})`);
  }
  if (straps) { b.article('bracing', Math.ceil(m / 10), `${straps} straps, ${nl(m)} m: crosswise on the inside of the closed walls`); b.article('anchorNail', 1, '± 10 ring-shank nails per strip end'); }
}
