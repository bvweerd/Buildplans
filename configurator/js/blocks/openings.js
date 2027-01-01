// Openings a child can get stuck in, measured on the finished model: the parts of one side (frame, slats, rails) are laid flat
// on a fine grid and the widest square that fits in every closed opening is found. Limits after EN 71-8 and EN 1176-1: below
// 89 mm a small body cannot pass, above 230 mm the head passes too; in between the body slips through and the head stays behind.

export const BODY = 89, HEAD = 230;
const STEP = 2;

/** Convex hull (counter-clockwise) of flat points. */
function hull(points) {
  const q = [...points].sort((a, c) => a[0] - c[0] || a[1] - c[1]), side = (o, a, c) => (a[0] - o[0]) * (c[1] - o[1]) - (a[1] - o[1]) * (c[0] - o[0]);
  const half = (list) => { const h = []; for (const p of list) { while (h.length > 1 && side(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } return h.slice(0, -1); };
  return [...half(q), ...half(q.reverse())];
}

/**
 * Widest square in every closed opening of one side, in mm (± 2), largest first. An opening that reaches the top of the field is
 * open and does not count; the floor and the sides of the field close it.
 * @param {any[]} parts  the parts that lie in this side
 * @param {{ axis: 0 | 1, from: [number, number], to: [number, number] }} field  horizontal axis (0 = x, 1 = y); corners [horizontal, z]
 * @returns {{ size: number, at: [number, number] }[]}
 */
export function openingsIn(parts, { axis, from, to }) {
  const nu = Math.round((to[0] - from[0]) / STEP), nz = Math.round((to[1] - from[1]) / STEP);
  const shut = new Uint8Array(nu * nz);
  for (const d of parts) {
    const h = hull([...d.lower, ...d.upper].map((q) => [q[axis], q[2]]));
    if (h.length < 3) continue;
    for (let j = 0; j < nz; j++) {                          // per row: the stretch of the row inside the convex outline
      const z = from[1] + (j + 0.5) * STEP, cut = [];
      h.forEach((a, i) => { const c = h[(i + 1) % h.length]; if ((a[1] > z) !== (c[1] > z)) cut.push(a[0] + ((z - a[1]) * (c[0] - a[0])) / (c[1] - a[1])); });
      if (cut.length < 2) continue;
      const i0 = Math.max(0, Math.ceil((Math.min(...cut) - from[0]) / STEP - 0.5)), i1 = Math.min(nu - 1, Math.floor((Math.max(...cut) - from[0]) / STEP - 0.5));
      for (let i = i0; i <= i1; i++) shut[j * nu + i] = 1;
    }
  }
  const square = new Uint16Array(nu * nz), seen = new Uint8Array(nu * nz), out = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nu; i++) {
    const k = j * nu + i;
    if (!shut[k]) square[k] = i && j ? 1 + Math.min(square[k - 1], square[k - nu], square[k - nu - 1]) : 1;
  }
  for (let start = 0; start < nu * nz; start++) {
    if (shut[start] || seen[start]) continue;
    const todo = [start]; let best = start, open = false;
    seen[start] = 1;
    while (todo.length) {
      const k = todo.pop(), i = k % nu, j = (k - i) / nu;
      if (square[k] > square[best]) best = k;
      if (j === nz - 1) open = true;
      for (const [q, ok] of /** @type {[number, boolean][]} */ ([[k - 1, i > 0], [k + 1, i < nu - 1], [k - nu, j > 0], [k + nu, j < nz - 1]])) if (ok && !shut[q] && !seen[q]) { seen[q] = 1; todo.push(q); }
    }
    const i = best % nu, j = (best - i) / nu, half = square[best] / 2;
    if (!open && square[best] * STEP > 5) out.push({ size: square[best] * STEP, at: [from[0] + (i + 1 - half) * STEP, from[1] + (j + 1 - half) * STEP] });
  }
  return out.sort((a, c) => c.size - a.size);
}

/** The openings of `list` in which a body passes and a head does not. */
export const trapping = (list) => list.filter((o) => o.size >= BODY && o.size < HEAD);
