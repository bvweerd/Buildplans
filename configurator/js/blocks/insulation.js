// Isolatiewaarde (U, W/m²K) van ramen, deuren en kozijnen – vereenvoudigd volgens EN ISO 10077-1:
//   U = Σ(A·U) + Σ(l·ψ)) / A_totaal, per laag U = 1 / (Rsi + Rse + Σ d/λ).
// Hout rekent recht door de dikte; de 2D-warmtestroom om de hoeken (EN ISO 10077-2) als toeslag: × 1,1 (kozijn),
// × 1,15 (raamhout, deurraamwerk). Waarden zijn een schatting, geen gemeten of gecertificeerde U-waarde.

/** λ in W/mK. */
export const LAMBDA = { wood: 0.13, multiplex: 0.13, hardboard: 0.14, pir: 0.022, eps: 0.037, pu: 0.03 };
const RS = 0.17;                // Rsi 0,13 + Rse 0,04
export const MAX_U = 1.1;       // Zweden: hoogste U van ramen en buitendeuren (BFS 2026:9 bijlage 2 tabel 6, sinds 1 oktober 2026)
export const PSI = { glassEdge: 0.06, chink: 0.05 };   // W/mK: aluminium afstandhouder; kier blad–kozijn met tochtstrip

/** U van een opbouw: lagen [dikte mm, λ] of {R} (luchtspouw). */
export function uLayers(layers) {
  return 1 / (RS + layers.reduce((t, l) => t + (Array.isArray(l) ? l[0] / 1000 / l[1] : l.R), 0));
}
/** Uf van massief hout over een warmteweg van d mm, met toeslag voor de 2D-warmtestroom. */
export const uWood = (d, surcharge = 1.15) => surcharge * uLayers([[d, LAMBDA.wood]]);

/**
 * Gewogen U uit vlakken [{naam, A (m²), U}] en randen [{l (m), psi}]: geeft {U, delen} terug.
 * @param {{name: string, A: number, U: number}[]} surfaces
 * @param {{l: number, psi: number}[]} edges
 */
export function uWeighted(surfaces, edges = []) {
  const A = surfaces.reduce((t, v) => t + v.A, 0);
  const H = surfaces.reduce((t, v) => t + v.A * v.U, 0) + edges.reduce((t, r) => t + r.l * r.psi, 0);
  return { U: H / A, A, surfaces };
}

export const nlU = (u) => u.toFixed(u < 1 ? 2 : 1);

/** Info + melding: U-waarde van een raam of deur, met de onderdelen erbij. */
export function reportU(b, { what, U, parts, heated = true }) {
  const label = `U-value ${what} (estimate)`;
  if (b.info.some((i) => i.label === label)) return;                // ingebouwd: meerdere ramen, één regel
  b.infoLine(label, `${nlU(U)} W/m²K – ${parts.map(([n, u]) => `${n} ${nlU(u)}`).join(' · ')}`);
  if (heated && U > MAX_U) b.message('info', `Insulation: ${what} reaches U ≈ ${nlU(U)} W/m²K; the Swedish requirement (Boverket, BFS 2026:9) is ≤ ${nlU(MAX_U)} for a heated building from 50 m². For an unheated shed it does not matter.`, 'insulation');
}
