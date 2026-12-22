import { BX, PC_B } from './structure.js';
import { SY, parts, nl } from './helpers.js';

// Sill (along both sides, on edge), joints in the middle of a bay with a splice plate. The sill ends flush with the outside of the end
// arches (no stub); no bolt there (too close to the end): the end arch and the end of the sill each have their own bracket on the footing.
export function solePlate(b, p, k) {
  const { B, L, spacing, xs } = k;
  const middle = xs.slice(0, -1).map((x) => x + BX + (spacing - BX) / 2), SO = 0;
  const Lp = Math.min(600, Math.floor(spacing - BX - 40));
  for (const side of [-1, 1]) {
    const y0 = side < 0 ? 0 : B - 45;
    const pieces = parts(-SO, L + SO, middle, side < 0 ? 0 : 900);
    for (const [a, c] of pieces) b.block({ name: 'Sill', section: SY, min: [a, y0, 0], max: [c, y0 + 45, 145], remark: pieces.length > 1 ? 'joint in the middle of a bay, splice plate on the inside; flush with the outside of the end arch' : 'on footings or a concrete strip footing, level; flush with the outside of the end arch' });
    for (const [, c] of pieces.slice(0, -1)) {
      b.block({ name: 'Sill splice plate', section: SY, min: [c - Lp / 2, side < 0 ? 45 : B - 90, 0], max: [c + Lp / 2, side < 0 ? 90 : B - 45, 145], remark: 'against the inside of the sill over the joint' });
      for (const dx of [-Lp / 4, Lp / 4]) for (const z of [45, 100]) b.bolt({ pos: [c + dx, side < 0 ? 0 : B, z], dir: [0, -side, 0], clamp: 90, d: 10, label: 'sill–splice plate' });
    }
  }
  return { middle };
}

// foundation: footings under the sill, every ± 2 m. The sill (45 × 145 on edge) runs over the footings; the arch feet between them press on
// it (vertical: strong axis, thrust: weak axis). Continuous beam, the feet as a uniform load q = F / spacing: M ≈ q·Ls² / 10; biaxial
// bending with km 0.7. One anchor per footing (sill + arch foot); the other feet are fixed to the sill with two carriage bolts.
export function foundation(b, p, k) {
  const { B, L, h, spacing, nB, check, xs } = k;
  const solePlateOk = (st) => { const Ls = st * spacing, m = (F) => ((F / spacing) * Ls * Ls) / 10; return st === 1 || check.feet.every((v) => { const sy = m(v.V) / ((45 * 145 * 145) / 6), sz = m(v.H) / ((145 * 45 * 45) / 6); return Math.max(sy + 0.7 * sz, 0.7 * sy + sz) <= v.fmd; }); };   // EN 1995 6.1.6, km 0.7
  // or a continuous concrete strip all round (choice): the sill is supported everywhere, every arch foot with a bracket on the strip
  const band = p.foundation === 'band', atF = band ? 'band' : 'footing';
  const stFooting = band ? 1 : [4, 3, 2, 1].find((st) => st === 1 || (st * spacing <= PC_B + 10 + 1 && solePlateOk(st)));
  const footingX = new Set([...xs.filter((_, i) => i % stFooting === 0), xs[nB]]);
  const footingText = band ? 'concrete kerb all round' : stFooting === 1 ? 'under every arch foot' : `every ${stFooting} arches (${nl((stFooting * spacing) / 1000, 2)} m)`;
  // concrete strip 400 high (top = underside of the sill), under the sill and the arch foot (25 mm edge), across under the bottom rails
  const BH = 400, bW = Math.max(200, Math.ceil((45 + h + 50) / 10) * 10), bWk = 200;
  let bandM3 = 0, bandL = 0;
  if (band) {
    const bay = (name, x0, x1, y0, y1) => {
      b.cladding({ name, poly: [[x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0]], n: [0, 0, -1], as: [1, 0, 0], t: BH, colour: '#a7a9ab', kg: 0 });
      bandM3 += ((x1 - x0) * (y1 - y0) * BH) / 1e9; bandL += Math.max(x1 - x0, y1 - y0);
    };
    for (const side of [-1, 1]) bay('Concrete kerb side', -25, L + 25, side < 0 ? -25 : B - bW + 25, side < 0 ? bW - 25 : B + 25);
    for (const x0 of [-25, L + 25 - bWk]) bay('Concrete kerb end wall', x0, x0 + bWk, bW - 25, B - bW + 25);
  }
  return { BH, bW, bWk, band, bandL, bandM3, atF, footingText, footingX };
}
