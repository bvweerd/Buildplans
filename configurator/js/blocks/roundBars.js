// Round bars (rod Ø27) let into two rails and glued: gate, cot, playpen. No nail or screw that can come loose.
export const BAR = 27, LET_IN = 22;

/** Number of bars and the equal gap between them over a width w, with gaps of at most `max`. */
export function barSpacing(/** @type {number} */ w, /** @type {number} */ max) {
  const n = Math.ceil((w - max) / (BAR + max) - 1e-6);
  return { n, g: (w - n * BAR) / (n + 1) };
}

/**
 * Bars from u0 on, n with a gap g, between the top of the lower rail (zb) and the underside of the upper rail (zt); v = 0 is
 * the middle of the rails.
 * @param {any} A @param {{ u0: number, n: number, g: number, zb: number, zt: number }} o
 */
export function roundBars(A, { u0, n, g, zb, zt }) {
  const b = A.b, r = BAR / 2;
  for (let i = 0; i < n; i++) {
    const m = u0 + g + r + i * (BAR + g);
    A.part('Bar (round rod Ø27)', '27x27', [[m - r, -r, zb], [m + r, -r, zb], [m + r, -r, zt], [m - r, -r, zt]], [0, 1, 0], [0, 0, 1], { groups: ['dowelRod'], length: zt - zb + 2 * LET_IN, remark: `goes ${LET_IN} mm into both rails, glued` });
    for (const [z, d] of [[zb, -1], [zt, 1]]) {
      A.hole([m, 0, z - d * 5], [0, 0, d], { d: 6, L: LET_IN + 5, label: `centre line of the hole Ø${BAR}, ${LET_IN} deep (+ glue)` });
      b.glueSeamLine(A.p(m - r, 0, z), A.p(m + r, 0, z));
    }
  }
  b.glue(Math.ceil(n / 2));
}
