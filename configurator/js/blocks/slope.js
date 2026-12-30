// Boards in a plane that slopes across x: hopper pans, guide panels and chutes. s runs up or down the slope from point o
// (y, z), h along the normal. Straight boards along the axes are b.block; this is for everything in between.

/**
 * o: [y, z] of the origin; angle: slope in degrees from the direction `side` (+1 or −1 along y), positive = up.
 * Returns point(x, s, h), d and n (directions of s and h) and two ways to make a board of `size`:
 *   along(name, size, [x0, x1], [s0, s1], h0): the length lies along x; h0 = underside, it is ripped to s1 − s0
 *   down(name, size, [x0, x1], [s0, s1], h0): the length lies along the slope; `plumb`: both ends cut plumb
 *   edge(name, size, x0, [s0, s1], [h0, h1]): stands on edge along the slope from x0 (thickness along x), ends cut plumb
 * @param {any} b @param {{ o: number[], angle: number, side?: number }} g
 */
export function slope(b, { o, angle, side = 1 }) {
  const a = (angle * Math.PI) / 180, c = Math.cos(a), q = Math.sin(a);
  const d = [0, side * c, q], n = [0, -side * q, c], lead = q / c;           // lead: shift along s that keeps an end plumb
  const point = (x, s, h = 0) => [x, o[0] + s * d[1] + h * n[1], o[1] + s * d[2] + h * n[2]];
  const width = (size) => Number(size.split('x')[1]), thick = (size) => Number(size.split('x')[0]);
  const ripped = (size, w) => (w < width(size) - 0.01 ? { rip: w, ripCuts: 1 } : {});
  return {
    d, n, point, lead,
    along: (name, size, [x0, x1], [s0, s1], h0, extra = {}) => b.part({ name, section: size, poly: [point(x0, s0, h0), point(x1, s0, h0), point(x1, s1, h0), point(x0, s1, h0)], n, as: [1, 0, 0], ...ripped(size, s1 - s0), ...extra }),
    down: (name, size, [x0, x1], [s0, s1], h0, { plumb = false, ...extra } = /** @type {Record<string, any>} */ ({})) => {
      const k = plumb ? lead : 0, shift = d.map((v) => v * k * thick(size)), a0 = s0 + k * h0, a1 = s1 + k * h0;
      return b.part({ name, section: size, poly: [point(x0, a0, h0), point(x1, a0, h0), point(x1, a1, h0), point(x0, a1, h0)], translate: plumb ? [shift, shift, shift, shift] : undefined, n, as: d, ...ripped(size, x1 - x0), ...(plumb ? { angleA: angle, angleB: angle } : {}), ...extra });
    },
    edge: (name, size, x0, [s0, s1], [h0, h1], extra = {}) => b.part({ name, section: size, poly: [point(x0, s0 + lead * h0, h0), point(x0, s1 + lead * h0, h0), point(x0, s1 + lead * h1, h1), point(x0, s0 + lead * h1, h1)], n: [1, 0, 0], as: d, ...ripped(size, h1 - h0), angleA: angle, angleB: angle, ...extra }),
    screw: (x, s, h, dir, o2) => b.screw({ pos: point(x, s, h), dir, ...o2 }),
  };
}
