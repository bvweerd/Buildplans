// Perforated steel straps crosswise on the inside of framed walls: they keep a wall of upright boards square in the wind.

/**
 * A cross of two straps per panel; adds the strap and its nails to the shopping list. Call once per design.
 * @param {any} b
 * @param {{ a: number[], c: number[], z0: number, za: number, zc?: number, n: number[] }[]} panels a and c: the two lower corners
 * [x, y] on the face of the timber, z0: their height, za and zc: the height of the upper corners above a and c, n: towards the room
 */
export function strapCrosses(b, panels) {
  let m = 0;
  for (const { a, c, z0, za, zc = za, n } of panels) for (const [p, q, z] of /** @type {[number[], number[], number][]} */ ([[a, c, zc], [c, a, za]])) {
    const v = [q[0] - p[0], q[1] - p[1], z - z0], L = Math.hypot(...v);
    b.hardware({ id: 'bracing', count: 0, pos: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (z0 + z) / 2], n, as: v.map((x) => x / L), size: [L, 40, 2], label: 'wind bracing strip', explanation: 'crosswise over the frame, pulled tight and nailed with anchor nails' });
    m += L / 1000;
  }
  b.article('bracing', Math.ceil((m * 1.1) / 10), `${m.toFixed(1)} m of strap`);
  b.article('anchorNail', Math.ceil(panels.length / 6), `10 ring-shank nails per strip end, ${4 * panels.length} ends`);
}
