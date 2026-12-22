// Shared sizes and small helpers of the polytunnel.
import { MAXL } from '../../blocks/beam.js';

export const SY = '45x145', RG = '45x70';
export const FILM_B = [4000, 5000, 6000, 7000, 8000, 9000, 10000, 12000, 14000]; // common roll widths of växthusplast (greenhouse film)
export const PC_L = [2000, 3000, 4000, 5000, 6000, 7000];                         // multiwall sheet 10 mm: lengths (DIY store)
export const kN = (v) => v.toFixed(1);
export const nl = (v, d = 2) => v.toFixed(d);

/** Pieces up to MAXL along x with the joint at one of the given positions (staggered with `shift`). */
export function parts(x0, x1, spots, translate = 0) {
  const out = []; let s = x0;
  while (x1 - s > MAXL - translate) { const c = spots.filter((c2) => c2 > s + 600 && c2 - s <= MAXL - translate).pop(); if (c === undefined) break; out.push([s, c]); s = c; }
  out.push([s, x1]);
  return out;
}

