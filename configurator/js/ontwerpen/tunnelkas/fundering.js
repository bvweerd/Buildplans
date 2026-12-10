import { BX, PC_B } from './constructie.js';
import { SY, delen, nl } from './hulp.js';

// syll (langs beide zijden, op zijn kant), naden midden in een vak met een lasplaat
// de syll eindigt gelijk met de buitenkant van de eindbogen (geen stompje); daar geen bout (te dicht bij de kopse
// kant): de eindboog en het eind van de syll staan elk met een eigen hoekanker op de poer
export function syll(b, p, k) {
  const { B, L, hoh, xs } = k;
  const midden = xs.slice(0, -1).map((x) => x + BX + (hoh - BX) / 2), SO = 0;
  const Lp = Math.min(600, Math.floor(hoh - BX - 40));
  for (const kant of [-1, 1]) {
    const y0 = kant < 0 ? 0 : B - 45;
    const stukken = delen(-SO, L + SO, midden, kant < 0 ? 0 : 900);
    for (const [a, c] of stukken) b.blok({ naam: 'Syll', doorsnede: SY, min: [a, y0, 0], max: [c, y0 + 45, 145], opmerking: stukken.length > 1 ? 'naad midden in een vak, lasplaat aan de binnenkant; gelijk met de buitenkant van de eindboog' : 'op poeren of een betonband, waterpas; gelijk met de buitenkant van de eindboog' });
    for (const [, c] of stukken.slice(0, -1)) {
      b.blok({ naam: 'Lasplaat syll', doorsnede: SY, min: [c - Lp / 2, kant < 0 ? 45 : B - 90, 0], max: [c + Lp / 2, kant < 0 ? 90 : B - 45, 145], opmerking: 'tegen de binnenkant van de syll over de naad' });
      for (const dx of [-Lp / 4, Lp / 4]) for (const z of [45, 100]) b.bout({ pos: [c + dx, kant < 0 ? 0 : B, z], dir: [0, -kant, 0], klem: 90, d: 10, label: 'syll–lasplaat' });
    }
  }
  return { midden };
}

// fundering: poeren onder de syll, om de ± 2 m
// de syll (45 × 145 op zijn kant) loopt door over de poeren; de boogvoeten ertussen drukken erop (verticaal: sterke
// as, spatkracht: zwakke as). Doorlopende ligger, de voeten als verdeelde last q = F / hoh: M ≈ q·Ls² / 10; tweeassige buiging met km 0,7. Eén anker
// per poer (syll + boogvoet); de andere voeten zitten met twee slotbouten aan de syll vast.
export function fundering(b, p, k) {
  const { B, L, h, hoh, nB, toets, xs } = k;
  const syllOk = (st) => { const Ls = st * hoh, m = (F) => ((F / hoh) * Ls * Ls) / 10; return st === 1 || toets.voeten.every((v) => { const sy = m(v.V) / ((45 * 145 * 145) / 6), sz = m(v.H) / ((145 * 45 * 45) / 6); return Math.max(sy + 0.7 * sz, 0.7 * sy + sz) <= v.fmd; }); };   // EN 1995 6.1.6, km 0,7
  // of een doorlopende betonband rondom (keuze): de syll ligt overal op, elke boogvoet met een hoekanker op de band
  const band = p.fundering === 'band', opF = band ? 'band' : 'poer';
  const stPoer = band ? 1 : [4, 3, 2, 1].find((st) => st === 1 || (st * hoh <= PC_B + 10 + 1 && syllOk(st)));
  const poerX = new Set([...xs.filter((_, i) => i % stPoer === 0), xs[nB]]);
  const poerTekst = band ? 'betonband rondom' : stPoer === 1 ? 'onder elke boogvoet' : `om de ${stPoer} bogen (${nl((stPoer * hoh) / 1000, 2)} m)`;
  // betonband 400 hoog (bovenkant = onderkant syll), onder de syll en de boogvoet (25 mm rand), dwars onder de voetregels
  const BH = 400, bW = Math.max(200, Math.ceil((45 + h + 50) / 10) * 10), bWk = 200;
  let bandM3 = 0, bandL = 0;
  if (band) {
    const vak = (naam, x0, x1, y0, y1) => {
      b.bekleding({ naam, poly: [[x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0]], n: [0, 0, -1], as: [1, 0, 0], t: BH, kleur: '#a7a9ab', kg: 0 });
      bandM3 += ((x1 - x0) * (y1 - y0) * BH) / 1e9; bandL += Math.max(x1 - x0, y1 - y0);
    };
    for (const kant of [-1, 1]) vak('Betonband zijkant', -25, L + 25, kant < 0 ? -25 : B - bW + 25, kant < 0 ? bW - 25 : B + 25);
    for (const x0 of [-25, L + 25 - bWk]) vak('Betonband kopgevel', x0, x0 + bWk, bW - 25, B - bW + 25);
  }
  return { BH, bW, bWk, band, bandL, bandM3, opF, poerTekst, poerX };
}
