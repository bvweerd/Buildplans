// Strength of welded steel frames in furniture, after EN 1993-1-1 (elastic, γM0 = 1.0). Hand calculations: tests/steel.test.mjs.
// Indicative, like strength.js: for a building a structural engineer decides.
import { GAMMA_D } from './strength.js';

export const E_STEEL = 210000;
/** Yield strength (N/mm²). S195: tube from the DIY store; without any grade on the label do not count on more. */
export const FY = { S195: 195, S235: 235 };

/** Area, second moment of area and section modulus of a square tube '40x40x2' (rounded corners left out). */
export function tubeSection(size) {
  const [t, w, s] = size.split('x').map(Number);
  const I = (w * t ** 3 - (w - 2 * s) * (t - 2 * s) ** 3) / 12;
  return { A: t * w - (t - 2 * s) * (w - 2 * s), I, W: (2 * I) / t };
}

/**
 * Sway of a frame without braces: a push H at the top, on `frames` equal frames of two legs with height h and a stiff beam of
 * length L between them, all of the same tube. Feet are hinges (they only stand on the floor); `floorRail`: closed at the bottom,
 * so half the height bends each way.
 */
export function sway({ name, H, h, L, frames = 2, tube, fy, floorRail = false }) {
  const V = H / (2 * frames), l = floorRail ? h / 2 : h, M = V * l;
  // leg as a cantilever from the corner + turning of the corner by the beam bending in an S (θ = M·L / 6EI)
  const half = (V * l ** 3) / (3 * E_STEEL * tube.I) + ((M * L) / (6 * E_STEEL * tube.I)) * l;
  const deflection = floorRail ? 2 * half : half, sigma = (1.5 * GAMMA_D.low * M) / tube.W, max = h / 200;
  return { name, L: h, kind: 'sway', P: H, n: frames, deflection, max, sigma, fmd: fy, ok: sigma <= fy && deflection <= max };
}

/**
 * Post under compression N (N, characteristic), hinged at both ends, height h, with the load `e` mm off centre: buckling after
 * EN 1993-1-1 6.3.1 (curve c, cold-formed tube) plus the bending of that eccentricity. sigma ≤ fy means safe.
 */
export function column({ name, N, h, tube, fy, e = 10 }) {
  const i = Math.sqrt(tube.I / tube.A), slender = h / (i * Math.PI * Math.sqrt(E_STEEL / fy)), phi = 0.5 * (1 + 0.49 * (slender - 0.2) + slender ** 2);
  const chi = Math.min(1, 1 / (phi + Math.sqrt(phi ** 2 - slender ** 2)));
  const sigma = 1.5 * GAMMA_D.high * (N / (chi * tube.A) + (N * e) / tube.W);
  return { name, L: h, kind: 'column', P: N, n: 1, deflection: 0, max: 1, sigma, fmd: fy, ok: sigma <= fy, chi };
}
