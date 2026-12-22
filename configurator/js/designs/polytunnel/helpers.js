// Gedeelde maten en kleine hulpfuncties van de tunnelkas.
import { MAXL } from '../../blocks/beam.js';

export const SY = '45x145', RG = '45x70';
export const FILM_B = [4000, 5000, 6000, 7000, 8000, 9000, 10000, 12000, 14000]; // gangbare rolbreedtes växthusplast
export const PC_L = [2000, 3000, 4000, 5000, 6000, 7000];                         // kanaalplaat 10 mm: lengtes (bouwmarkt)
export const kN = (v) => v.toFixed(1);
export const nl = (v, d = 2) => v.toFixed(d);

/** Stukken tot MAXL langs x met de naad op een van de gegeven plekken (verspringend met `verschuif`). */
export function parts(x0, x1, spots, translate = 0) {
  const out = []; let s = x0;
  while (x1 - s > MAXL - translate) { const c = spots.filter((c2) => c2 > s + 600 && c2 - s <= MAXL - translate).pop(); if (c === undefined) break; out.push([s, c]); s = c; }
  out.push([s, x1]);
  return out;
}

