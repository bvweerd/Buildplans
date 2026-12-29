// Round shapes for display only: cheeses, shafts, sprockets, pails. Not sawn, counted or checked.

/**
 * Cylinder from point p along the world axis `axis` (0 = x, 1 = y, 2 = z), radius r, length L.
 * @param {any} b @param {string} name @param {number[]} p @param {0 | 1 | 2} axis @param {number} r @param {number} L
 * @param {string} colour
 */
export function roundShape(b, name, p, axis, r, L, colour, extra = {}) {
  const u = (axis + 1) % 3, v = (axis + 2) % 3, n = [0, 0, 0], as = [0, 0, 0];
  n[axis] = 1; as[u] = 1;
  const poly = Array.from({ length: 24 }, (_, i) => {
    const q = [...p], a = (i * Math.PI) / 12;
    q[u] += r * Math.cos(a); q[v] += r * Math.sin(a);
    return q;
  });
  return b.cladding({ name, poly, n, as, t: L, colour, kg: 0, ...extra });
}

/** Rectangular shape between two corners (display only). */
export function boxShape(b, name, lo, hi, colour, extra = {}) {
  return b.cladding({ name, poly: [[lo[0], lo[1], lo[2]], [hi[0], lo[1], lo[2]], [hi[0], hi[1], lo[2]], [lo[0], hi[1], lo[2]]], n: [0, 0, 1], as: [1, 0, 0], t: hi[2] - lo[2], colour, kg: 0, ...extra });
}
