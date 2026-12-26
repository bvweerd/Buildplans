// Boards with tongue and groove indoors (wainscoting, floor, door leaf): fixed out of sight through the tongue, one fastener
// per board and support, so every board can move on its own. And a door leaf from a flat frame with such boards behind it.
import { parseSize } from '../core/catalogue.js';
import { distribution } from './basis.js';
import { brace } from './brace.js';

/**
 * Surface of tongue-and-groove boards in axes A: side by side along u, long along z, back on the plane v, front at v + t.
 * supports: centres (z) of the battens or joists behind it; depth: how much timber they have; L: length of the screw through
 * the tongue at 45°. The outer edges get a nail in the face at `edge` mm, hidden by edgeLabel.
 */
export function tongueBoards(A, { name, size, u: [u0, u1], s: [s0, s1], v, supports, depth, L, visible = 'front', edge = 12, edgeLabel, remark = undefined }) {
  const b = A.b, { t, w } = parseSize(size), rows = distribution(u0, u1, w, 0, 'full'), up = Math.min(t * 0.6, t - 4);
  for (const [i, q] of rows.entries()) {
    A.block(name, size, [q.a0, v, s0], [q.a1, v + t, s1], { groups: ['tongueGroove'], rip: q.rip, ripCuts: q.rip ? 1 : 0, visible, works: true, remark });
    const last = i === rows.length - 1;
    for (const z of supports) {
      if (!last) b.screw({ pos: A.p(q.a1 - 0.5, v + up, z), dir: A.d(-1, -1, 0), through: Math.round(up * Math.SQRT2), receive: depth * Math.SQRT2, insertion: L - Math.round(up * Math.SQRT2), type: 'woodScrew', label: `${name.toLowerCase()}: at 45° through the tongue (hidden)` });
      for (const u of [i === 0 ? q.a0 + edge : null, last ? q.a1 - edge : null]) if (u !== null) b.hole({ pos: A.p(u, v + t, z), dir: A.d(0, -1, 0), d: 1.6, L: t + Math.min(depth - 3, 22), label: `finishing nail in the edge board, ${edgeLabel}` });
    }
  }
  return rows;
}

/**
 * Door leaf 33 mm: flat frame 21 mm (stiles, three rails, optional braces) with pocket-hole screws and glue at the back, and
 * tongue-and-groove boards 12 × 85 behind it, which cover those screws. A: u across, v into the wall, z up; v = front.
 * mid: height of the middle rail (null: none). Returns { rails: [[z0, z1], …], w, back (v of the back), kg }.
 */
export function boardedLeaf(A, { u0, u1, z0, z1, v = 0, size = '21x95', mid = null, braces = false, hingeLeft = true }) {
  const b = A.b, { t, w } = parseSize(size), rem = 'round over the edges (r 3)';
  for (const [a, c] of [[u0, u0 + w], [u1 - w, u1]]) A.block('Door stile', size, [a, v, z0], [c, v + t, z1], { visible: 'front', remark: rem });
  const rails = [[z0, z0 + w], ...(mid === null ? [] : [[mid - w / 2, mid + w / 2]]), [z1 - w, z1]], m = v + t / 2;
  const pocketScrew = (pos, dir, label) => b.screw({ pos: A.p(...pos), dir: A.d(...dir), through: 12, receive: w, insertion: 20, type: 'skewScrew', label: `${label} (pocket hole at the back, + glue)` });
  for (const [a, c] of rails) {
    A.block('Door rail', size, [u0 + w, v, a], [u1 - w, v + t, c], { visible: 'front', remark: rem });
    for (const [u, s] of [[u0 + w, 1], [u1 - w, -1]]) for (const f of [0.25, 0.75]) pocketScrew([u + s * 12, m, a + f * (c - a)], [-s, 0, 0], 'door rail–door stile');
    b.glue(2);
  }
  if (braces) for (let i = 0; i + 1 < rails.length; i++) {
    const lo = rails[i][1], hi = rails[i + 1][0], ul = hingeLeft ? u0 + w : u1 - w, ur = hingeLeft ? u1 - w : u0 + w, s = Math.sign(ur - ul);
    brace(A, { name: 'Door brace', size, u0: ul, v0: lo, u1: ur, v1: hi, surface: v, extra: { visible: 'front' } });
    const phi = Math.atan2(hi - lo, Math.abs(ur - ul)), du = w / 4 / Math.sin(phi), dz = w / 4 / Math.cos(phi);
    pocketScrew([ul + s * du, m, lo + 12], [0, 0, -1], 'door brace–door rail'); pocketScrew([ul + s * 12, m, lo + dz], [-s, 0, 0], 'door brace–door stile');
    pocketScrew([ur - s * du, m, hi - 12], [0, 0, 1], 'door brace–door rail'); pocketScrew([ur - s * 12, m, hi - dz], [s, 0, 0], 'door brace–door stile');
    b.glue(2);
  }
  tongueBoards(A, { name: 'Door board', size: '12x85', u: [u0, u1], s: [z0, z1], v: v + t, supports: rails.map(([a, c]) => (a + c) / 2), depth: t, L: 25, visible: undefined, edgeLabel: 'filled', remark: 'smooth side to the back; do not glue: the boards have to move' });
  const area = ((u1 - u0) * (z1 - z0)) / 1e6, frame = (2 * (z1 - z0) + rails.length * (u1 - u0)) * w / 1e6;
  return { rails, w, back: v + t + 12, kg: 480 * (area * 0.012 + frame * 0.021 * (braces ? 1.25 : 1)) };
}
