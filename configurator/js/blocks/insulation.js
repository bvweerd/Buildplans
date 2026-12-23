// Insulation value (U, W/m²K) of windows, doors and frames – simplified after EN ISO 10077-1:
//   U = (Σ(A·U) + Σ(l·ψ)) / A_total, per layer U = 1 / (Rsi + Rse + Σ d/λ).
// Timber counts straight through the thickness; the 2D heat flow around the corners (EN ISO 10077-2) as a surcharge: × 1.1
// (frame), × 1.15 (window timber, door frame). The values are an estimate, not a measured or certified U-value.

/** λ in W/mK. */
export const LAMBDA = { wood: 0.13, multiplex: 0.13, hardboard: 0.14, pir: 0.022, eps: 0.037, pu: 0.03 };
const RS = 0.17;                // Rsi 0.13 + Rse 0.04
export const MAX_U = 1.1;       // Sweden: highest U of windows and outside doors (BFS 2026:9 annex 2 table 6, from 1 October 2026)
export const PSI = { glassEdge: 0.06, chink: 0.05 };   // W/mK: aluminium spacer; gap between leaf and frame with draught strip

/** U of a build-up: layers [thickness mm, λ] or {R} (air cavity). */
export function uLayers(layers) {
  return 1 / (RS + layers.reduce((t, l) => t + (Array.isArray(l) ? l[0] / 1000 / l[1] : l.R), 0));
}
/** Uf of solid timber over a heat path of d mm, with a surcharge for the 2D heat flow. */
export const uWood = (d, surcharge = 1.15) => surcharge * uLayers([[d, LAMBDA.wood]]);

/**
 * Weighted U from surfaces [{name, A (m²), U}] and edges [{l (m), psi}]: returns {U, parts}.
 * @param {{name: string, A: number, U: number}[]} surfaces
 * @param {{l: number, psi: number}[]} edges
 */
export function uWeighted(surfaces, edges = []) {
  const A = surfaces.reduce((t, v) => t + v.A, 0);
  const H = surfaces.reduce((t, v) => t + v.A * v.U, 0) + edges.reduce((t, r) => t + r.l * r.psi, 0);
  return { U: H / A, A, surfaces };
}

export const nlU = (u) => u.toFixed(u < 1 ? 2 : 1);

/** Info + message: U-value of a window or door, with its parts. */
export function reportU(b, { what, U, parts, heated = true }) {
  const label = `U-value ${what} (estimate)`;
  if (b.info.some((i) => i.label === label)) return;                // built in: several windows, one line
  b.infoLine(label, `${nlU(U)} W/m²K – ${parts.map(([n, u]) => `${n} ${nlU(u)}`).join(' · ')}`);
  if (heated && U > MAX_U) b.message('info', `Insulation: ${what} reaches U ≈ ${nlU(U)} W/m²K; the Swedish requirement (Boverket, BFS 2026:9) is ≤ ${nlU(MAX_U)} for a heated building from 50 m². For an unheated shed it does not matter.`, 'insulation');
}
