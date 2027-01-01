// Base of a working table or stand: four legs 70 × 70 inside a ring of rails; the long rails run outside the legs and are
// bolted to them, the end rails close the ring.

/** Leg (square) and thickness of the rails. */
export const LEG = 70, RAIL = 45;

/**
 * A: axes (u = length, v = depth, z up), the frame is 2X × 2Y outside; top: top of the legs; rails: rings of rails, each
 * { name, z (underside), h (95 or 70), open (no rail at the front) }.
 * @param {any} A
 * @param {{ X: number, Y: number, top: number, rails: { name: string, z: number, h: number, open?: boolean }[], remark?: string }} o
 */
export function legFrame(A, { X, Y, top, rails, remark }) {
  const yi = Y - RAIL, legU = X - RAIL - LEG;
  for (const e of [-1, 1]) for (const d of [-1, 1]) A.block('Leg', '70x70', [e < 0 ? -legU - LEG : legU, d < 0 ? -yi : yi - LEG, 0], [e < 0 ? -legU : legU + LEG, d < 0 ? -yi + LEG : yi, top], { remark });
  for (const r of rails) ring(A, { X, Y, yi, legU }, r);
}

/** Two rails along the front and rear and two across the ends, at height z (underside); the legs stand inside them. */
function ring(A, { X, Y, yi, legU }, { name, z, h, open = false }) {
  const { b } = A, section = h > 70 ? '45x95' : '45x70';
  for (const d of open ? [1] : [-1, 1]) {
    const v0 = d < 0 ? -Y : yi;
    A.block(`${name} rail`, section, [-X, v0, z], [X, v0 + RAIL, z + h]);
    for (const e of [-1, 1]) {
      const u = e * (legU + LEG / 2), zs = h > 70 ? [z + 23, z + 53] : [z + 22, z + 48];
      for (const [i, zb] of zs.entries()) b.bolt({ pos: A.p(u + (h > 70 ? 0 : i ? 14 : -14), d * Y, zb), dir: A.d(0, -d, 0), clamp: RAIL + LEG, d: 8, label: 'rail–leg' });
    }
  }
  for (const e of [-1, 1]) {
    A.block(`${name} end rail`, section, [e < 0 ? -X : X - RAIL, -yi, z], [e < 0 ? -X + RAIL : X, yi, z + h]);
    // the screws pass between the carriage bolts of the long rails: diagonally in a high rail, side by side in a low one
    for (const d of [-1, 1]) for (const [dv, zb] of h > 70 ? [[15, z + 38], [-15, z + 70]] : [[-15, z + 35], [15, z + 35]]) A.screw([e * X, d * (yi - LEG / 2) + dv, zb], [-e, 0, 0], { through: RAIL, receive: LEG, insertion: 50, type: 'structuralScrew5', label: 'end rail–leg' });
  }
}
