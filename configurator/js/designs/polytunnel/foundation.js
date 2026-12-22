import { BX, PC_B } from './structure.js';
import { SY, parts, nl } from './helpers.js';

// syll (langs beide zijden, op zijn kant), naden midden in een vak met een lasplaat
// de syll eindigt gelijk met de buitenkant van de eindbogen (geen stompje); daar geen bout (te dicht bij de kopse
// kant): de eindboog en het eind van de syll staan elk met een eigen hoekanker op de poer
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

// fundering: poeren onder de syll, om de ± 2 m
// de syll (45 × 145 op zijn kant) loopt door over de poeren; de boogvoeten ertussen drukken erop (verticaal: sterke
// as, spatkracht: zwakke as). Doorlopende ligger, de voeten als verdeelde last q = F / hoh: M ≈ q·Ls² / 10; tweeassige buiging met km 0,7. Eén anker
// per poer (syll + boogvoet); de andere voeten zitten met twee slotbouten aan de syll vast.
export function foundation(b, p, k) {
  const { B, L, h, spacing, nB, check, xs } = k;
  const solePlateOk = (st) => { const Ls = st * spacing, m = (F) => ((F / spacing) * Ls * Ls) / 10; return st === 1 || check.feet.every((v) => { const sy = m(v.V) / ((45 * 145 * 145) / 6), sz = m(v.H) / ((145 * 45 * 45) / 6); return Math.max(sy + 0.7 * sz, 0.7 * sy + sz) <= v.fmd; }); };   // EN 1995 6.1.6, km 0,7
  // of een doorlopende betonband rondom (keuze): de syll ligt overal op, elke boogvoet met een hoekanker op de band
  const band = p.foundation === 'band', atF = band ? 'band' : 'footing';
  const stFooting = band ? 1 : [4, 3, 2, 1].find((st) => st === 1 || (st * spacing <= PC_B + 10 + 1 && solePlateOk(st)));
  const footingX = new Set([...xs.filter((_, i) => i % stFooting === 0), xs[nB]]);
  const footingText = band ? 'concrete kerb all round' : stFooting === 1 ? 'under every arch foot' : `every ${stFooting} arches (${nl((stFooting * spacing) / 1000, 2)} m)`;
  // betonband 400 hoog (bovenkant = onderkant syll), onder de syll en de boogvoet (25 mm rand), dwars onder de voetregels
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
